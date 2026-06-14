import { describe, expect, it } from 'vitest';

import { createCampaignRecordServiceApi } from './service';
import { authenticatedPerson, type CampaignSessionSummary } from './domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignLogDraftRevisionId,
	campaignRecordVersionNumber,
	campaignSessionId,
	publishedSessionRecordId,
	type PublishedSessionRecordId
} from './domain/value-objects';
import type {
	CampaignMaterialReadAuthorization,
	CampaignRecordAccessDecision,
	CampaignRecordAccessPort,
	CampaignSessionReadAuthorization,
	SessionCorrectionDraftReadinessRecord,
	SessionCorrectionDraftRepository,
	SessionMaterialsLookup,
	StartSessionCorrectionDraftRequest,
	StartSessionCorrectionDraftResultRecord,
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

class FakeSessionCorrectionDraftRepository implements SessionCorrectionDraftRepository {
	readonly readinessLookups: SessionMaterialsLookup[] = [];
	readonly startRequests: StartSessionCorrectionDraftRequest[] = [];

	constructor(
		private readiness: SessionCorrectionDraftReadinessRecord,
		private startResult: StartSessionCorrectionDraftResultRecord = correctionDraftStartedRecord()
	) {}

	async getSessionCorrectionDraftReadiness(
		lookup: SessionMaterialsLookup
	): Promise<SessionCorrectionDraftReadinessRecord> {
		this.readinessLookups.push(lookup);
		return this.readiness;
	}

	async startSessionCorrectionDraft(
		request: StartSessionCorrectionDraftRequest
	): Promise<StartSessionCorrectionDraftResultRecord> {
		this.startRequests.push(request);
		return this.startResult;
	}
}

class FixedClock implements ClockPort {
	constructor(private readonly timestamp: string) {}

	now(): string {
		return this.timestamp;
	}
}

describe('Campaign Record session correction draft core', () => {
	it('lets a member read correction readiness for the latest official version', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const access = new FakeCampaignRecordAccessPort();
		const corrections = new FakeSessionCorrectionDraftRepository(correctionReadyRecord());
		const service = createCampaignRecordServiceApi({
			access,
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionCorrectionDrafts: corrections
		});

		const result = await service.readSessionCorrectionDraftReadiness({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: true,
			readiness: {
				status: 'ready_to_start',
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				latestOfficialRecord: officialVersionView(),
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
		expect(corrections.readinessLookups).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			}
		]);
	});

	it('starts a correction draft from the confirmed latest official version', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const corrections = new FakeSessionCorrectionDraftRepository(
			correctionReadyRecord(),
			correctionDraftStartedRecord()
		);
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionCorrectionDrafts: corrections,
			ids: {
				nextSessionAudioUploadAttemptId: () => {
					throw new Error('unused');
				},
				nextCampaignVocabularyHintId: () => {
					throw new Error('unused');
				},
				nextCampaignLogDraftRevisionId: () => ids.correctionRevisionId
			},
			clock: new FixedClock('2026-06-14T18:35:00.000Z')
		});

		const result = await service.startSessionCorrectionDraft({
			person: authenticatedPerson(ids.otherMemberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			sourcePublishedRecordId: ids.latestPublishedRecordId
		});

		expect(result).toStrictEqual({
			ok: true,
			status: 'started',
			correctionDraft: correctionDraftView('started')
		});
		expect(corrections.startRequests).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				sourcePublishedRecordId: ids.latestPublishedRecordId,
				draftRevisionId: ids.correctionRevisionId,
				startedBy: ids.otherMemberId,
				startedAt: '2026-06-14T18:35:00.000Z'
			}
		]);
		expect(JSON.stringify(corrections.startRequests)).not.toContain('Official recap');
	});

	it('returns an active correction draft without creating duplicate visible work', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const corrections = new FakeSessionCorrectionDraftRepository({
			status: 'active',
			correctionDraft: correctionDraftRecord('active')
		});
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionCorrectionDrafts: corrections
		});

		const result = await service.readSessionCorrectionDraftReadiness({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: true,
			readiness: {
				status: 'active',
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				latestOfficialRecord: officialVersionView(),
				supportingTranscriptSnapshotReferenceId: 'draft-transcript-session-001',
				correctionDraft: correctionDraftView('active')
			}
		});
		expect(corrections.startRequests).toStrictEqual([]);
	});

	it('returns source-version-changed without exposing copied draft content', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const corrections = new FakeSessionCorrectionDraftRepository(correctionReadyRecord(), {
			status: 'source_published_record_changed',
			latestPublishedRecord: {
				...officialVersionRecord(),
				recordId: publishedSessionRecordId('published-session-record-004'),
				versionNumber: campaignRecordVersionNumber(4),
				publishedAt: '2026-06-14T18:40:00.000Z'
			}
		});
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionCorrectionDrafts: corrections,
			ids: {
				nextSessionAudioUploadAttemptId: () => {
					throw new Error('unused');
				},
				nextCampaignVocabularyHintId: () => {
					throw new Error('unused');
				},
				nextCampaignLogDraftRevisionId: () => ids.correctionRevisionId
			},
			clock: new FixedClock('2026-06-14T18:35:00.000Z')
		});

		const result = await service.startSessionCorrectionDraft({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			sourcePublishedRecordId: ids.latestPublishedRecordId
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'source_published_record_changed',
			latestOfficialRecord: {
				recordId: publishedSessionRecordId('published-session-record-004'),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				versionNumber: campaignRecordVersionNumber(4),
				title: 'The ambush at dawn',
				publishedAt: '2026-06-14T18:40:00.000Z',
				isOfficial: true
			}
		});
		expect(JSON.stringify(result)).not.toContain('Official correction seed');
	});

	it.each([
		[
			'no official record',
			{ status: 'no_published_session_record' } as const,
			'no_published_session_record'
		],
		[
			'incomplete published snapshot',
			{ status: 'source_snapshot_unavailable' } as const,
			'source_snapshot_unavailable'
		],
		['missing session', { status: 'session_not_found' } as const, 'not_found']
	])('returns a UI-safe %s correction readiness result', async (_label, readiness, reason) => {
		expect.hasAssertions();

		const ids = testIds();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionCorrectionDrafts: new FakeSessionCorrectionDraftRepository(readiness)
		});

		const result = await service.readSessionCorrectionDraftReadiness({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: false,
			reason
		});
		expect(JSON.stringify(result)).not.toContain('Official correction seed');
		expect(JSON.stringify(result)).not.toContain('published-session-record-002');
	});

	it('rejects an invalid correction source before creating a draft', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const corrections = new FakeSessionCorrectionDraftRepository(correctionReadyRecord());
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionCorrectionDrafts: corrections
		});

		const result = await service.startSessionCorrectionDraft({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			sourcePublishedRecordId: '' as PublishedSessionRecordId
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'invalid_correction_source'
		});
		expect(corrections.startRequests).toStrictEqual([]);
	});

	it('conceals correction draft readiness from non-members before loading official content', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const corrections = new FakeSessionCorrectionDraftRepository(correctionReadyRecord());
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
			sessionCorrectionDrafts: corrections
		});

		const result = await service.readSessionCorrectionDraftReadiness({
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
		expect(corrections.readinessLookups).toStrictEqual([]);
		expect(JSON.stringify(result)).not.toContain('published-session-record-002');
		expect(JSON.stringify(result)).not.toContain('Official correction seed');
	});

	it('conceals correction draft start from non-members before creating draft work', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const corrections = new FakeSessionCorrectionDraftRepository(correctionReadyRecord());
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
			sessionCorrectionDrafts: corrections
		});

		const result = await service.startSessionCorrectionDraft({
			person: authenticatedPerson(ids.nonMemberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			sourcePublishedRecordId: ids.latestPublishedRecordId
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(corrections.startRequests).toStrictEqual([]);
		expect(JSON.stringify(result)).not.toContain('published-session-record-002');
		expect(JSON.stringify(result)).not.toContain('Official correction seed');
	});
});

function testIds() {
	return {
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		memberId: authenticatedPersonId('person-member'),
		otherMemberId: authenticatedPersonId('person-other-member'),
		nonMemberId: authenticatedPersonId('person-non-member'),
		latestPublishedRecordId: publishedSessionRecordId('published-session-record-002'),
		correctionRevisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-correction-001')
	};
}

function officialVersionRecord() {
	const ids = testIds();

	return {
		recordId: ids.latestPublishedRecordId,
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		versionNumber: campaignRecordVersionNumber(2),
		title: 'The ambush at dawn',
		body: 'Official correction seed from the published snapshot.',
		publishedAt: '2026-06-13T18:20:00.000Z',
		publishedBy: ids.memberId,
		sourceDraftRevisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-003'),
		supportingTranscriptSnapshotReferenceId: 'draft-transcript-session-001'
	};
}

function officialVersionView() {
	return {
		...officialVersionRecord(),
		isOfficial: true as const
	};
}

function correctionDraftRecord(status: 'started' | 'active') {
	const ids = testIds();

	return {
		status,
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		sourcePublishedRecord: officialVersionRecord(),
		supportingTranscriptSnapshotReferenceId: 'draft-transcript-session-001',
		draftRevision: {
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			revisionId: ids.correctionRevisionId,
			origin: 'correction_started' as const,
			createdAt: '2026-06-14T18:35:00.000Z',
			createdBy: ids.otherMemberId,
			campaignLog: campaignLog('Official correction seed from the published snapshot.')
		}
	};
}

function correctionDraftView(status: 'started' | 'active') {
	const record = correctionDraftRecord(status);

	return {
		status,
		campaignId: record.campaignId,
		sessionId: record.sessionId,
		sourceOfficialRecord: officialVersionView(),
		supportingTranscriptSnapshotReferenceId: record.supportingTranscriptSnapshotReferenceId,
		draftRevision: {
			...record.draftRevision,
			campaignLog: record.draftRevision.campaignLog
		}
	};
}

function correctionReadyRecord(): SessionCorrectionDraftReadinessRecord {
	return {
		status: 'ready_to_start',
		latestPublishedRecord: officialVersionRecord(),
		supportingTranscriptSnapshotReferenceId: 'draft-transcript-session-001'
	};
}

function correctionDraftStartedRecord(): StartSessionCorrectionDraftResultRecord {
	return correctionDraftRecord('started');
}

function campaignLog(description: string) {
	return {
		title: 'The ambush at dawn',
		content: description,
		updatedAt: '2026-06-14T18:35:00.000Z',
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
