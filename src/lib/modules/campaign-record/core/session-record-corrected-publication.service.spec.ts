import { describe, expect, it } from 'vitest';

import { createCampaignRecordServiceApi } from './service';
import { authenticatedPerson, type CampaignSessionSummary } from './domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignLogDraftRevisionId,
	campaignRecordVersionNumber,
	campaignSessionId,
	publishedSessionRecordId
} from './domain/value-objects';
import type {
	CampaignMaterialReadAuthorization,
	CampaignRecordAccessDecision,
	CampaignRecordAccessPort,
	CampaignSessionReadAuthorization,
	PublishCorrectedSessionRecordRequest,
	PublishCorrectedSessionRecordResultRecord,
	SessionCorrectedPublicationReadinessRecord,
	SessionCorrectedPublicationRepository,
	SessionMaterialsLookup,
	SessionRecordVersionHistoryRecord,
	VisibleCampaignSessionsAuthorization
} from './spi';
import type { ClockPort } from './spi';

class FakeCampaignRecordAccessPort implements CampaignRecordAccessPort {
	readonly materialChecks: CampaignMaterialReadAuthorization[] = [];
	readonly sessionChecks: CampaignSessionReadAuthorization[] = [];

	constructor(
		private readonly decision: CampaignRecordAccessDecision = {
			allowed: true,
			reason: 'campaign_member'
		}
	) {}

	async authorizeSessionRead(
		query: CampaignSessionReadAuthorization
	): Promise<CampaignRecordAccessDecision> {
		this.sessionChecks.push(query);
		return this.decision;
	}

	async authorizeMaterialRead(
		query: CampaignMaterialReadAuthorization
	): Promise<CampaignRecordAccessDecision> {
		this.materialChecks.push(query);
		return this.decision;
	}

	async filterVisibleSessions(
		query: VisibleCampaignSessionsAuthorization
	): Promise<{ visibleSessions: CampaignSessionSummary[] }> {
		return {
			visibleSessions: this.decision.allowed ? [...query.sessions] : []
		};
	}
}

class FakeSessionCorrectedPublicationRepository implements SessionCorrectedPublicationRepository {
	readonly readinessLookups: SessionMaterialsLookup[] = [];
	readonly publishRequests: PublishCorrectedSessionRecordRequest[] = [];
	readonly historyLookups: SessionMaterialsLookup[] = [];

	constructor(
		private readiness: SessionCorrectedPublicationReadinessRecord,
		private publishResult: PublishCorrectedSessionRecordResultRecord = correctedPublishedRecord(),
		private history: SessionRecordVersionHistoryRecord = versionHistoryRecord()
	) {}

	async getSessionCorrectedPublicationReadiness(
		lookup: SessionMaterialsLookup
	): Promise<SessionCorrectedPublicationReadinessRecord> {
		this.readinessLookups.push(lookup);
		return this.readiness;
	}

	async publishCorrectedSessionRecord(
		request: PublishCorrectedSessionRecordRequest
	): Promise<PublishCorrectedSessionRecordResultRecord> {
		this.publishRequests.push(request);
		return this.publishResult;
	}

	async getSessionRecordVersionHistory(
		lookup: SessionMaterialsLookup
	): Promise<SessionRecordVersionHistoryRecord> {
		this.historyLookups.push(lookup);
		return this.history;
	}
}

class FixedClock implements ClockPort {
	constructor(private readonly timestamp: string) {}

	now(): string {
		return this.timestamp;
	}
}

describe('Campaign Record corrected publication core', () => {
	it('lets a member read corrected-publication readiness for an active correction draft', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const access = new FakeCampaignRecordAccessPort();
		const correctedPublications = new FakeSessionCorrectedPublicationRepository(
			correctedPublicationReady()
		);
		const service = createCampaignRecordServiceApi({
			access,
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionCorrectedPublications: correctedPublications
		});

		const result = await service.readSessionCorrectedPublicationReadiness({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: true,
			readiness: {
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				correctionDraft: correctionDraftView(),
				latestOfficialRecord: officialVersionView('latest'),
				nextVersionNumber: campaignRecordVersionNumber(4),
				supportingTranscriptSnapshotReferenceId: 'draft-transcript-session-001'
			}
		});
		expect(access.materialChecks).toStrictEqual([
			{
				person: authenticatedPerson(ids.memberId),
				material: {
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					materialType: 'published_session_record'
				},
				action: 'read'
			}
		]);
		expect(correctedPublications.readinessLookups).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			}
		]);
	});

	it('publishes a confirmed correction draft as the next official version without client content', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const correctedPublications = new FakeSessionCorrectedPublicationRepository(
			correctedPublicationReady(),
			correctedPublishedRecord()
		);
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionCorrectedPublications: correctedPublications,
			ids: {
				nextSessionAudioUploadAttemptId: () => {
					throw new Error('unused');
				},
				nextCampaignVocabularyHintId: () => {
					throw new Error('unused');
				},
				nextPublishedSessionRecordId: () => ids.correctedPublishedRecordId
			},
			clock: new FixedClock('2026-06-14T19:10:00.000Z')
		});

		const result = await service.publishCorrectedSessionRecord({
			person: authenticatedPerson(ids.otherMemberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			sourceCorrectionDraftRevisionId: ids.correctionRevisionId,
			sourcePublishedRecordId: ids.sourcePublishedRecordId
		});

		expect(result).toStrictEqual({
			ok: true,
			record: correctedPublishedVersionView()
		});
		expect(correctedPublications.publishRequests).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				recordId: ids.correctedPublishedRecordId,
				sourceCorrectionDraftRevisionId: ids.correctionRevisionId,
				sourcePublishedRecordId: ids.sourcePublishedRecordId,
				publishedBy: ids.otherMemberId,
				publishedAt: '2026-06-14T19:10:00.000Z'
			}
		]);
		expect(JSON.stringify(correctedPublications.publishRequests)).not.toContain(
			'Corrected official recap'
		);
	});

	it('lets a member read version history with current and older official snapshots', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const correctedPublications = new FakeSessionCorrectedPublicationRepository(
			correctedPublicationReady(),
			correctedPublishedRecord(),
			versionHistoryRecord()
		);
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionCorrectedPublications: correctedPublications
		});

		const result = await service.readSessionRecordVersionHistory({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: true,
			history: {
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				versions: [
					{
						...correctedPublishedVersionView(),
						current: true
					},
					{
						...officialVersionView('source'),
						current: false
					}
				]
			}
		});
		expect(correctedPublications.historyLookups).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			}
		]);
	});

	it('returns source-official-changed without exposing correction draft content', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const correctedPublications = new FakeSessionCorrectedPublicationRepository(
			correctedPublicationReady(),
			{
				status: 'source_published_record_changed',
				latestPublishedRecord: {
					...officialVersionRecord('newer-latest'),
					body: 'Newer official content that is safe after authorization.'
				}
			}
		);
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionCorrectedPublications: correctedPublications,
			ids: {
				nextSessionAudioUploadAttemptId: () => {
					throw new Error('unused');
				},
				nextCampaignVocabularyHintId: () => {
					throw new Error('unused');
				},
				nextPublishedSessionRecordId: () => ids.correctedPublishedRecordId
			},
			clock: new FixedClock('2026-06-14T19:10:00.000Z')
		});

		const result = await service.publishCorrectedSessionRecord({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			sourceCorrectionDraftRevisionId: ids.correctionRevisionId,
			sourcePublishedRecordId: ids.sourcePublishedRecordId
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'source_published_record_changed',
			latestOfficialRecord: officialVersionSummary('newer-latest')
		});
		expect(JSON.stringify(result)).not.toContain('Corrected official recap');
	});

	it('conceals corrected publication readiness from non-members before loading private material', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const correctedPublications = new FakeSessionCorrectedPublicationRepository(
			correctedPublicationReady()
		);
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort({
				allowed: false,
				reason: 'not_campaign_member',
				denialBehavior: 'conceal_resource'
			}),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionCorrectedPublications: correctedPublications
		});

		const result = await service.readSessionCorrectedPublicationReadiness({
			person: authenticatedPerson(ids.nonMemberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(correctedPublications.readinessLookups).toStrictEqual([]);
		expect(JSON.stringify(result)).not.toContain('published-session-record-002');
		expect(JSON.stringify(result)).not.toContain('Corrected official recap');
	});
});

function testIds() {
	return {
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		memberId: authenticatedPersonId('person-member'),
		otherMemberId: authenticatedPersonId('person-other-member'),
		nonMemberId: authenticatedPersonId('person-non-member'),
		sourcePublishedRecordId: publishedSessionRecordId('published-session-record-002'),
		correctedPublishedRecordId: publishedSessionRecordId('published-session-record-004'),
		correctionRevisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-correction-002')
	};
}

function correctedPublicationReady(): SessionCorrectedPublicationReadinessRecord {
	return {
		status: 'found',
		correctionDraft: correctionDraftRecord(),
		latestPublishedRecord: officialVersionRecord('latest'),
		nextVersionNumber: campaignRecordVersionNumber(4),
		supportingTranscriptSnapshotReferenceId: 'draft-transcript-session-001'
	};
}

function correctedPublishedRecord(): PublishCorrectedSessionRecordResultRecord {
	return {
		status: 'published',
		record: {
			...publishedVersionRecord(),
			correctionSource: {
				correctionDraftRevisionId: testIds().correctionRevisionId,
				sourcePublishedRecord: officialVersionRecord('source')
			}
		}
	};
}

function versionHistoryRecord(): SessionRecordVersionHistoryRecord {
	const ids = testIds();

	return {
		status: 'found',
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		versions: [
			{
				...publishedVersionRecord(),
				correctionSource: {
					correctionDraftRevisionId: testIds().correctionRevisionId,
					sourcePublishedRecord: officialVersionRecord('source')
				}
			},
			officialVersionRecord('source')
		]
	};
}

function correctionDraftRecord() {
	const ids = testIds();

	return {
		status: 'active' as const,
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		sourcePublishedRecord: officialVersionRecord('source'),
		supportingTranscriptSnapshotReferenceId: 'draft-transcript-session-001',
		draftRevision: {
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			revisionId: ids.correctionRevisionId,
			origin: 'member_saved' as const,
			createdAt: '2026-06-14T18:55:00.000Z',
			createdBy: ids.otherMemberId,
			campaignLog: campaignLog('Corrected official recap from the saved correction draft.')
		}
	};
}

function correctionDraftView() {
	const record = correctionDraftRecord();

	return {
		status: 'active' as const,
		campaignId: record.campaignId,
		sessionId: record.sessionId,
		sourceOfficialRecord: officialVersionView('source'),
		supportingTranscriptSnapshotReferenceId: record.supportingTranscriptSnapshotReferenceId,
		draftRevision: {
			...record.draftRevision,
			campaignLog: record.draftRevision.campaignLog
		}
	};
}

function officialVersionRecord(kind: 'source' | 'latest' | 'newer-latest') {
	const ids = testIds();
	const versionNumber = kind === 'newer-latest' ? 4 : kind === 'latest' ? 3 : 2;
	const recordId =
		kind === 'newer-latest'
			? publishedSessionRecordId('published-session-record-004')
			: kind === 'latest'
				? publishedSessionRecordId('published-session-record-003')
				: ids.sourcePublishedRecordId;

	return {
		recordId,
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		versionNumber: campaignRecordVersionNumber(versionNumber),
		title: 'The ambush at dawn',
		body:
			kind === 'source'
				? 'Older official recap before correction.'
				: 'Latest official recap before corrected publication.',
		publishedAt: kind === 'source' ? '2026-06-13T18:20:00.000Z' : '2026-06-14T18:40:00.000Z',
		publishedBy: ids.memberId,
		sourceDraftRevisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-003'),
		supportingTranscriptSnapshotReferenceId: 'draft-transcript-session-001'
	};
}

function officialVersionSummary(kind: 'source' | 'latest' | 'newer-latest') {
	const record = officialVersionRecord(kind);

	return {
		recordId: record.recordId,
		campaignId: record.campaignId,
		sessionId: record.sessionId,
		versionNumber: record.versionNumber,
		title: record.title,
		publishedAt: record.publishedAt,
		isOfficial: true as const
	};
}

function officialVersionView(kind: 'source' | 'latest' | 'newer-latest') {
	return {
		...officialVersionRecord(kind),
		isOfficial: true as const
	};
}

function publishedVersionRecord() {
	const ids = testIds();

	return {
		recordId: ids.correctedPublishedRecordId,
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		versionNumber: campaignRecordVersionNumber(4),
		title: 'The ambush at dawn',
		body: 'Corrected official recap from the saved correction draft.',
		publishedAt: '2026-06-14T19:10:00.000Z',
		publishedBy: ids.otherMemberId,
		sourceDraftRevisionId: ids.correctionRevisionId,
		supportingTranscriptSnapshotReferenceId: 'draft-transcript-session-001'
	};
}

function correctedPublishedVersionView() {
	return {
		...publishedVersionRecord(),
		isOfficial: true as const,
		correctionSource: {
			correctionDraftRevisionId: testIds().correctionRevisionId,
			sourceOfficialRecord: officialVersionSummary('source')
		}
	};
}

function campaignLog(description: string) {
	return {
		title: 'The ambush at dawn',
		content: description,
		updatedAt: '2026-06-14T18:55:00.000Z',
		schemaVersion: 'campaign_log.v1' as const,
		language: 'fr',
		sourceTranscriptReferenceId: 'draft-transcript-session-001',
		isOfficial: false as const,
		sections: {
			recap: {
				title: 'The ambush at dawn',
				description
			},
			keyEvents: [],
			npcsEncountered: [],
			locationsVisited: [],
			questUpdates: [],
			lootRewards: [],
			characterMoments: [],
			unresolvedQuestions: [],
			nextSessionHooks: []
		},
		uncertainties: []
	};
}
