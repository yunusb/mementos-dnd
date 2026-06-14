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
	type CampaignLogDraftRevisionId
} from './domain/value-objects';
import type {
	CampaignMaterialReadAuthorization,
	CampaignRecordAccessDecision,
	CampaignRecordAccessPort,
	CampaignSessionReadAuthorization,
	PublishSessionRecordRequest,
	PublishSessionRecordResultRecord,
	SessionMaterialsLookup,
	SessionPublicationReadinessRecord,
	SessionPublicationRepository,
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

class FakeSessionPublicationRepository implements SessionPublicationRepository {
	readonly readinessLookups: SessionMaterialsLookup[] = [];
	readonly publishRequests: PublishSessionRecordRequest[] = [];

	constructor(
		private readiness: SessionPublicationReadinessRecord,
		private publishResult: PublishSessionRecordResultRecord = publishedRecordResult()
	) {}

	async getSessionPublicationReadiness(
		lookup: SessionMaterialsLookup
	): Promise<SessionPublicationReadinessRecord> {
		this.readinessLookups.push(lookup);
		return this.readiness;
	}

	async publishSessionRecord(
		request: PublishSessionRecordRequest
	): Promise<PublishSessionRecordResultRecord> {
		this.publishRequests.push(request);
		return this.publishResult;
	}
}

class FixedClock implements ClockPort {
	constructor(private readonly timestamp: string) {}

	now(): string {
		return this.timestamp;
	}
}

describe('Campaign Record session record publication core', () => {
	it('lets a member read publication readiness for the latest saved draft', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const access = new FakeCampaignRecordAccessPort();
		const publications = new FakeSessionPublicationRepository(publicationReadyRecord());
		const service = createCampaignRecordServiceApi({
			access,
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionPublications: publications
		});

		const result = await service.readSessionPublicationReadiness({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: true,
			readiness: {
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				latestDraftRevision: revisionMetadata(),
				latestOfficialRecord: officialRecordSummary(),
				nextVersionNumber: campaignRecordVersionNumber(3),
				supportingTranscriptSnapshotReferenceId: 'draft-transcript-session-001'
			}
		});
		expect(access.materialChecks).toStrictEqual([
			{
				person: authenticatedPerson(ids.memberId),
				material: {
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					materialType: 'draft_campaign_log'
				},
				action: 'read'
			}
		]);
		expect(publications.readinessLookups).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			}
		]);
	});

	it('publishes the confirmed latest saved draft without accepting campaign-log content from the client', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const publications = new FakeSessionPublicationRepository(
			publicationReadyRecord(),
			publishedRecordResult()
		);
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionPublications: publications,
			ids: {
				nextSessionAudioUploadAttemptId: () => {
					throw new Error('unused');
				},
				nextCampaignVocabularyHintId: () => {
					throw new Error('unused');
				},
				nextPublishedSessionRecordId: () => ids.publishedRecordId
			},
			clock: new FixedClock('2026-06-14T18:20:00.000Z')
		});

		const result = await service.publishSessionRecord({
			person: authenticatedPerson(ids.otherMemberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			sourceDraftRevisionId: ids.latestRevisionId
		});

		expect(result).toStrictEqual({
			ok: true,
			record: {
				recordId: ids.publishedRecordId,
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				versionNumber: campaignRecordVersionNumber(3),
				title: 'The ambush at dawn',
				body: 'Official recap from the latest saved draft.',
				isOfficial: true,
				publishedAt: '2026-06-14T18:20:00.000Z',
				publishedBy: ids.otherMemberId,
				sourceDraftRevisionId: ids.latestRevisionId,
				supportingTranscriptSnapshotReferenceId: 'draft-transcript-session-001'
			}
		});
		expect(publications.publishRequests).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				recordId: ids.publishedRecordId,
				sourceDraftRevisionId: ids.latestRevisionId,
				publishedBy: ids.otherMemberId,
				publishedAt: '2026-06-14T18:20:00.000Z'
			}
		]);
		expect(JSON.stringify(publications.publishRequests)).not.toContain('Official recap');
	});

	it('returns a source-changed result without publishing a different draft', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const publications = new FakeSessionPublicationRepository(publicationReadyRecord(), {
			status: 'source_draft_changed',
			latestDraftRevision: {
				...revisionMetadata(),
				revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-004'),
				createdAt: '2026-06-14T18:05:00.000Z',
				createdBy: ids.otherMemberId
			}
		});
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionPublications: publications,
			ids: {
				nextSessionAudioUploadAttemptId: () => {
					throw new Error('unused');
				},
				nextCampaignVocabularyHintId: () => {
					throw new Error('unused');
				},
				nextPublishedSessionRecordId: () => ids.publishedRecordId
			},
			clock: new FixedClock('2026-06-14T18:20:00.000Z')
		});

		const result = await service.publishSessionRecord({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			sourceDraftRevisionId: ids.latestRevisionId
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'source_draft_changed',
			latestDraftRevision: {
				...revisionMetadata(),
				revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-004'),
				createdAt: '2026-06-14T18:05:00.000Z',
				createdBy: ids.otherMemberId
			}
		});
		expect(JSON.stringify(result)).not.toContain('Official recap');
	});

	it('rejects publication when supporting transcript state is unavailable', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionPublications: new FakeSessionPublicationRepository({
				status: 'supporting_transcript_unavailable'
			})
		});

		const result = await service.readSessionPublicationReadiness({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'supporting_transcript_unavailable'
		});
	});

	it.each([
		['missing session', { status: 'session_not_found' } as const, 'not_found'],
		[
			'missing saved draft',
			{ status: 'draft_campaign_log_unavailable' } as const,
			'draft_campaign_log_unavailable'
		]
	])('returns a UI-safe %s publication readiness result', async (_label, readiness, reason) => {
		expect.hasAssertions();

		const ids = testIds();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionPublications: new FakeSessionPublicationRepository(readiness)
		});

		const result = await service.readSessionPublicationReadiness({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: false,
			reason
		});
		expect(JSON.stringify(result)).not.toContain('draft-campaign-log-revision-003');
		expect(JSON.stringify(result)).not.toContain('Official recap');
	});

	it('rejects an invalid publication source before creating a published version', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const publications = new FakeSessionPublicationRepository(publicationReadyRecord());
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionPublications: publications
		});

		const result = await service.publishSessionRecord({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			sourceDraftRevisionId: '' as CampaignLogDraftRevisionId
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'invalid_publication_source'
		});
		expect(publications.publishRequests).toStrictEqual([]);
	});

	it('conceals publication readiness from non-members before loading private draft metadata', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const publications = new FakeSessionPublicationRepository(publicationReadyRecord());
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
			sessionPublications: publications
		});

		const result = await service.readSessionPublicationReadiness({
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
		expect(publications.readinessLookups).toStrictEqual([]);
		expect(JSON.stringify(result)).not.toContain('draft-campaign-log-revision-003');
		expect(JSON.stringify(result)).not.toContain('Official recap');
	});

	it('conceals publication confirmation from non-members before creating a published version', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const publications = new FakeSessionPublicationRepository(publicationReadyRecord());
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
			sessionPublications: publications
		});

		const result = await service.publishSessionRecord({
			person: authenticatedPerson(ids.nonMemberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			sourceDraftRevisionId: ids.latestRevisionId
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(publications.publishRequests).toStrictEqual([]);
		expect(JSON.stringify(result)).not.toContain('draft-campaign-log-revision-003');
		expect(JSON.stringify(result)).not.toContain('Official recap');
	});
});

function testIds() {
	return {
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		memberId: authenticatedPersonId('person-member'),
		otherMemberId: authenticatedPersonId('person-other-member'),
		nonMemberId: authenticatedPersonId('person-non-member'),
		latestRevisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-003'),
		publishedRecordId: publishedSessionRecordId('published-session-record-003')
	};
}

function revisionMetadata() {
	const ids = testIds();

	return {
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		revisionId: ids.latestRevisionId,
		origin: 'member_saved' as const,
		createdAt: '2026-06-14T18:00:00.000Z',
		createdBy: ids.memberId
	};
}

function officialRecordSummary() {
	const ids = testIds();

	return {
		recordId: publishedSessionRecordId('published-session-record-002'),
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		versionNumber: campaignRecordVersionNumber(2),
		title: 'The ambush at dawn',
		publishedAt: '2026-06-13T18:20:00.000Z',
		isOfficial: true as const
	};
}

function publicationReadyRecord(): SessionPublicationReadinessRecord {
	return {
		status: 'found',
		latestDraftRevision: revisionMetadata(),
		latestPublishedRecord: {
			...officialRecordSummary(),
			body: 'Previous stable official recap.'
		},
		nextVersionNumber: campaignRecordVersionNumber(3),
		supportingTranscriptSnapshotReferenceId: 'draft-transcript-session-001'
	};
}

function publishedRecordResult(): PublishSessionRecordResultRecord {
	const ids = testIds();

	return {
		status: 'published',
		record: {
			recordId: ids.publishedRecordId,
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			versionNumber: campaignRecordVersionNumber(3),
			title: 'The ambush at dawn',
			body: 'Official recap from the latest saved draft.',
			publishedAt: '2026-06-14T18:20:00.000Z',
			publishedBy: ids.otherMemberId,
			sourceDraftRevisionId: ids.latestRevisionId,
			supportingTranscriptSnapshotReferenceId: 'draft-transcript-session-001'
		}
	};
}
