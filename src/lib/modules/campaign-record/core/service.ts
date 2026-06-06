import type { CampaignRecordServiceApi } from './api';
import type { CampaignRecordMaterial, PublishedSessionRecord } from './domain/entities';
import { campaignMaterial } from './domain/entities';
import type {
	ListVisibleCampaignSessionsQuery,
	OpenCampaignSessionQuery,
	ReadLatestPublishedSessionRecordQuery
} from './queries';
import type {
	CampaignRecordAccessDeniedResult,
	ListVisibleCampaignSessionsResult,
	OpenCampaignSessionResult,
	ReadLatestPublishedSessionRecordResult
} from './results';
import type { CampaignRecordAccessDeniedDecision, CampaignRecordSpi } from './spi';
import { denyAllCampaignRecordSpi, noopCampaignRecordObservabilityPort } from './spi';
import type {
	CampaignSessionMaterialView,
	OfficialPublishedSessionRecordSummaryView
} from './views';

export function createCampaignRecordServiceApi(
	spi: CampaignRecordSpi = denyAllCampaignRecordSpi
): CampaignRecordServiceApi {
	return {
		openCampaignSession: async (query) => openCampaignSession(spi, query),
		listVisibleCampaignSessions: async (query) => listVisibleCampaignSessions(spi, query),
		readLatestPublishedSessionRecord: async (query) => readLatestPublishedSessionRecord(spi, query)
	};
}

async function openCampaignSession(
	spi: CampaignRecordSpi,
	query: OpenCampaignSessionQuery
): Promise<OpenCampaignSessionResult> {
	const sessionDecision = await spi.access.authorizeSessionRead({
		person: query.person,
		campaignId: query.campaignId,
		sessionId: query.sessionId,
		action: 'read'
	});

	if (!sessionDecision.allowed) {
		await recordSessionAccessDenied(spi, query, sessionDecision);
		return accessDeniedResult(sessionDecision);
	}

	const sessionMaterials = await spi.sessionMaterials.getSessionMaterials({
		campaignId: query.campaignId,
		sessionId: query.sessionId
	});

	if (sessionMaterials === null) {
		return {
			ok: false,
			reason: 'not_found'
		};
	}

	const materialViews: CampaignSessionMaterialView[] = [];

	for (const material of sessionMaterials.materials) {
		const materialDecision = await spi.access.authorizeMaterialRead({
			person: query.person,
			material: campaignMaterial({
				campaignId: sessionMaterials.campaignId,
				sessionId: sessionMaterials.sessionId,
				materialType: material.materialType
			}),
			action: 'read'
		});

		if (!materialDecision.allowed) {
			await recordMaterialAccessDenied(spi, query, material.materialType, materialDecision);
			return accessDeniedResult(materialDecision);
		}

		materialViews.push(toMaterialView(material));
	}

	return {
		ok: true,
		session: {
			campaignId: sessionMaterials.campaignId,
			sessionId: sessionMaterials.sessionId,
			title: sessionMaterials.title,
			materials: materialViews
		}
	};
}

async function listVisibleCampaignSessions(
	spi: CampaignRecordSpi,
	query: ListVisibleCampaignSessionsQuery
): Promise<ListVisibleCampaignSessionsResult> {
	const sessions = await spi.sessionMaterials.listCampaignSessions({
		campaignId: query.campaignId
	});
	const visible = await spi.access.filterVisibleSessions({
		person: query.person,
		campaignId: query.campaignId,
		sessions
	});

	return {
		sessions: await Promise.all(
			visible.visibleSessions.map(async (session) => {
				const latestPublishedRecord = await spi.publishedRecords.getLatestPublishedSessionRecord({
					campaignId: session.campaignId,
					sessionId: session.sessionId
				});

				return {
					campaignId: session.campaignId,
					sessionId: session.sessionId,
					title: session.title,
					latestPublishedRecord: toOfficialPublishedRecordSummary(latestPublishedRecord)
				};
			})
		)
	};
}

async function readLatestPublishedSessionRecord(
	spi: CampaignRecordSpi,
	query: ReadLatestPublishedSessionRecordQuery
): Promise<ReadLatestPublishedSessionRecordResult> {
	const decision = await spi.access.authorizeMaterialRead({
		person: query.person,
		material: campaignMaterial({
			campaignId: query.campaignId,
			sessionId: query.sessionId,
			materialType: 'published_session_record'
		}),
		action: 'read'
	});

	if (!decision.allowed) {
		await recordMaterialAccessDenied(spi, query, 'published_session_record', decision);
		return accessDeniedResult(decision);
	}

	const record = await spi.publishedRecords.getLatestPublishedSessionRecord({
		campaignId: query.campaignId,
		sessionId: query.sessionId
	});

	return {
		ok: true,
		record: toOfficialPublishedRecordSummary(record)
	};
}

async function recordSessionAccessDenied(
	spi: CampaignRecordSpi,
	query: OpenCampaignSessionQuery,
	decision: CampaignRecordAccessDeniedDecision
): Promise<void> {
	await (spi.observability ?? noopCampaignRecordObservabilityPort).recordAccessDenied({
		personId: query.person?.personId ?? null,
		campaignId: query.campaignId,
		sessionId: query.sessionId,
		targetType: 'campaign_session',
		action: 'read',
		accessReason: decision.reason,
		denialBehavior: decision.denialBehavior,
		failureClass: 'authorization_denied'
	});
}

async function recordMaterialAccessDenied(
	spi: CampaignRecordSpi,
	query: OpenCampaignSessionQuery | ReadLatestPublishedSessionRecordQuery,
	materialType: CampaignRecordMaterial['materialType'],
	decision: CampaignRecordAccessDeniedDecision
): Promise<void> {
	await (spi.observability ?? noopCampaignRecordObservabilityPort).recordAccessDenied({
		personId: query.person?.personId ?? null,
		campaignId: query.campaignId,
		sessionId: query.sessionId,
		targetType: 'campaign_material',
		materialType,
		action: 'read',
		accessReason: decision.reason,
		denialBehavior: decision.denialBehavior,
		failureClass: 'authorization_denied'
	});
}

function accessDeniedResult(
	decision: CampaignRecordAccessDeniedDecision
): CampaignRecordAccessDeniedResult {
	return {
		ok: false,
		reason: 'access_denied',
		accessReason: decision.reason,
		denialBehavior: decision.denialBehavior
	};
}

function toMaterialView(material: CampaignRecordMaterial): CampaignSessionMaterialView {
	switch (material.materialType) {
		case 'raw_audio':
			return {
				materialType: 'raw_audio',
				rawAudio: { ...material.rawAudio }
			};
		case 'draft_transcript':
			return {
				materialType: 'draft_transcript',
				transcript: { ...material.transcript }
			};
		case 'draft_campaign_log':
			return {
				materialType: 'draft_campaign_log',
				campaignLog: { ...material.campaignLog }
			};
		case 'published_session_record':
			return {
				materialType: 'published_session_record',
				publishedRecord: {
					...toRequiredOfficialPublishedRecordSummary(material.publishedRecord),
					body: material.publishedRecord.body
				}
			};
	}
}

function toOfficialPublishedRecordSummary(
	record: PublishedSessionRecord | null
): OfficialPublishedSessionRecordSummaryView | null {
	if (record === null) {
		return null;
	}

	return {
		...toRequiredOfficialPublishedRecordSummary(record)
	};
}

function toRequiredOfficialPublishedRecordSummary(
	record: PublishedSessionRecord
): OfficialPublishedSessionRecordSummaryView {
	return {
		recordId: record.recordId,
		campaignId: record.campaignId,
		sessionId: record.sessionId,
		versionNumber: record.versionNumber,
		title: record.title,
		publishedAt: record.publishedAt,
		isOfficial: true
	};
}
