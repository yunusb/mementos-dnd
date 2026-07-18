import { describe, expect, it } from 'vitest';

import { createCampaignRecordServiceApi } from './service';
import {
	authenticatedPerson,
	type CampaignSessionSummary,
	type UnpublishedSessionDeletionMaterialClass
} from './domain/entities';
import { authenticatedPersonId, campaignId, campaignSessionId } from './domain/value-objects';
import type {
	CampaignRecordAccessDecision,
	CampaignRecordAccessPort,
	CampaignSessionReadAuthorization,
	DeleteUnpublishedSessionDraftRequest,
	DeleteUnpublishedSessionDraftResultRecord,
	SessionProcessingAbandonmentPort,
	SessionProcessingAbandonmentRequest,
	SessionUnpublishedDraftDeletionReadinessRecord,
	SessionUnpublishedDraftDeletionRepository,
	SessionMaterialsLookup,
	VisibleCampaignSessionsAuthorization
} from './spi';
import type { ClockPort } from './spi';

class FakeCampaignRecordAccessPort implements CampaignRecordAccessPort {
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

	async authorizeMaterialRead(): Promise<CampaignRecordAccessDecision> {
		throw new Error('material authorization should not be used for unpublished deletion');
	}

	async filterVisibleSessions(
		query: VisibleCampaignSessionsAuthorization
	): Promise<{ visibleSessions: CampaignSessionSummary[] }> {
		return {
			visibleSessions: this.decision.allowed ? [...query.sessions] : []
		};
	}
}

class FakeSessionUnpublishedDraftDeletionRepository implements SessionUnpublishedDraftDeletionRepository {
	readonly readinessLookups: SessionMaterialsLookup[] = [];
	readonly deleteRequests: DeleteUnpublishedSessionDraftRequest[] = [];

	constructor(
		private readiness: SessionUnpublishedDraftDeletionReadinessRecord = deletionReadyRecord(),
		private deleteResult: DeleteUnpublishedSessionDraftResultRecord = deletedRecord()
	) {}

	async getUnpublishedSessionDeletionReadiness(
		lookup: SessionMaterialsLookup
	): Promise<SessionUnpublishedDraftDeletionReadinessRecord> {
		this.readinessLookups.push(lookup);
		return this.readiness;
	}

	async deleteUnpublishedSessionDraft(
		request: DeleteUnpublishedSessionDraftRequest
	): Promise<DeleteUnpublishedSessionDraftResultRecord> {
		this.deleteRequests.push(request);
		return this.deleteResult;
	}
}

class FakeSessionProcessingAbandonmentPort implements SessionProcessingAbandonmentPort {
	readonly requests: SessionProcessingAbandonmentRequest[] = [];

	async abandonActiveSessionProcessing(
		request: SessionProcessingAbandonmentRequest
	): Promise<void> {
		this.requests.push(request);
	}
}

class FixedClock implements ClockPort {
	constructor(private readonly timestamp: string) {}

	now(): string {
		return this.timestamp;
	}
}

describe('Campaign Record unpublished session draft deletion core', () => {
	it('lets a member read deletion readiness for an unpublished non-active session', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const access = new FakeCampaignRecordAccessPort();
		const deletions = new FakeSessionUnpublishedDraftDeletionRepository(deletionReadyRecord());
		const service = createCampaignRecordServiceApi({
			access,
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionUnpublishedDraftDeletions: deletions
		});

		const result = await service.readUnpublishedSessionDeletionReadiness({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: true,
			readiness: {
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				title: 'Private side conversation',
				productAccessibleMaterials: [
					'raw_audio',
					'draft_transcript',
					'draft_campaign_log',
					'draft_revision'
				]
			}
		});
		expect(access.sessionChecks).toStrictEqual([
			{
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				action: 'read'
			}
		]);
		expect(deletions.readinessLookups).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			}
		]);
	});

	it('deletes a confirmed unpublished draft with actor and time but without content payloads', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const deletions = new FakeSessionUnpublishedDraftDeletionRepository(
			deletionReadyRecord(),
			deletedRecord()
		);
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionUnpublishedDraftDeletions: deletions,
			clock: new FixedClock('2026-06-14T20:15:00.000Z')
		});

		const result = await service.deleteUnpublishedSessionDraft({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: true,
			deletion: {
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				deletedAt: '2026-06-14T20:15:00.000Z',
				deletedBy: ids.memberId
			}
		});
		expect(deletions.deleteRequests).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				deletedAt: '2026-06-14T20:15:00.000Z',
				deletedBy: ids.memberId
			}
		]);
		expect(JSON.stringify(deletions.deleteRequests)).not.toContain('Private side transcript');
		expect(JSON.stringify(deletions.deleteRequests)).not.toContain('Secret campaign log');
	});

	it('defers published-record deletion without deleting official versions', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const deletions = new FakeSessionUnpublishedDraftDeletionRepository(
			{ status: 'published_record_exists' },
			{ status: 'published_record_exists' }
		);
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionUnpublishedDraftDeletions: deletions,
			clock: new FixedClock('2026-06-14T20:15:00.000Z')
		});

		const result = await service.deleteUnpublishedSessionDraft({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'published_record_deletion_deferred'
		});
		expect(JSON.stringify(result)).not.toContain('Official body');
	});

	it('keeps active-processing deletion out of the non-active draft flow', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const deletions = new FakeSessionUnpublishedDraftDeletionRepository(
			{ status: 'active_processing' },
			{ status: 'active_processing' }
		);
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionUnpublishedDraftDeletions: deletions,
			clock: new FixedClock('2026-06-14T20:15:00.000Z')
		});

		const result = await service.deleteUnpublishedSessionDraft({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'active_processing_deletion_unavailable'
		});
	});

	it('deletes an unpublished active-processing draft by requesting job abandonment without exposing job details', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const abandonment = new FakeSessionProcessingAbandonmentPort();
		const deletions = new FakeSessionUnpublishedDraftDeletionRepository(
			deletionReadyRecord({
				activeProcessing: {
					jobId: 'processing-job-active-001',
					activeStep: 'transcription'
				}
			}),
			deletedRecord({
				deletion: {},
				abandonedProcessing: {
					jobId: 'processing-job-active-001',
					activeStep: 'transcription'
				}
			})
		);
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionUnpublishedDraftDeletions: deletions,
			sessionProcessingAbandonment: abandonment,
			clock: new FixedClock('2026-06-14T20:15:00.000Z')
		});

		const readiness = await service.readUnpublishedSessionDeletionReadiness({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});
		const result = await service.deleteUnpublishedSessionDraft({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(readiness).toStrictEqual({
			ok: true,
			readiness: {
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				title: 'Private side conversation',
				productAccessibleMaterials: [
					'raw_audio',
					'draft_transcript',
					'draft_campaign_log',
					'draft_revision'
				],
				activeProcessing: {
					activeStep: 'transcription'
				}
			}
		});
		expect(result).toStrictEqual({
			ok: true,
			deletion: {
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				deletedAt: '2026-06-14T20:15:00.000Z',
				deletedBy: ids.memberId,
				abandonedProcessing: {
					activeStep: 'transcription'
				}
			}
		});
		expect(abandonment.requests).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				jobId: 'processing-job-active-001',
				activeStep: 'transcription',
				abandonedAt: '2026-06-14T20:15:00.000Z',
				abandonedBy: ids.memberId
			}
		]);
		expect(JSON.stringify(readiness)).not.toContain('processing-job-active-001');
		expect(JSON.stringify(result)).not.toContain('processing-job-active-001');
		expect(JSON.stringify(result)).not.toContain('Private side transcript');
		expect(JSON.stringify(result)).not.toContain('Secret campaign log');
	});

	it('exposes active-processing deletion readiness for campaign-log generation without job details', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const deletions = new FakeSessionUnpublishedDraftDeletionRepository(
			deletionReadyRecord({
				activeProcessing: {
					jobId: 'processing-job-active-002',
					activeStep: 'campaign_log_generation'
				}
			})
		);
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionUnpublishedDraftDeletions: deletions
		});

		const readiness = await service.readUnpublishedSessionDeletionReadiness({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(readiness).toStrictEqual({
			ok: true,
			readiness: {
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				title: 'Private side conversation',
				productAccessibleMaterials: [
					'raw_audio',
					'draft_transcript',
					'draft_campaign_log',
					'draft_revision'
				],
				activeProcessing: {
					activeStep: 'campaign_log_generation'
				}
			}
		});
		expect(JSON.stringify(readiness)).not.toContain('processing-job-active-002');
	});

	it('returns already-deleted without exposing deleted artifact details', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const deletions = new FakeSessionUnpublishedDraftDeletionRepository(
			{ status: 'already_deleted' },
			{ status: 'already_deleted' }
		);
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionUnpublishedDraftDeletions: deletions,
			clock: new FixedClock('2026-06-14T20:15:00.000Z')
		});

		const result = await service.deleteUnpublishedSessionDraft({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'session_already_deleted'
		});
		expect(JSON.stringify(result)).not.toContain('Private side transcript');
		expect(JSON.stringify(result)).not.toContain('Secret campaign log');
	});

	it('retries processing abandonment when deletion already committed before the cross-context call', async () => {
		const ids = testIds();
		const abandonment = new FakeSessionProcessingAbandonmentPort();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionUnpublishedDraftDeletions: new FakeSessionUnpublishedDraftDeletionRepository(
				{ status: 'already_deleted' },
				{ status: 'already_deleted' }
			),
			processingStatuses: {
				getLatestProcessingStatus: async () => ({
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					jobId: 'processing-job-active-001',
					status: 'transcribing',
					updatedAt: '2026-06-14T20:14:00.000Z'
				})
			},
			sessionProcessingAbandonment: abandonment,
			clock: new FixedClock('2026-06-14T20:15:00.000Z')
		});

		await expect(
			service.deleteUnpublishedSessionDraft({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			})
		).resolves.toStrictEqual({ ok: false, reason: 'session_already_deleted' });
		expect(abandonment.requests).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				jobId: 'processing-job-active-001',
				activeStep: 'transcription',
				abandonedAt: '2026-06-14T20:15:00.000Z',
				abandonedBy: ids.memberId
			}
		]);
	});

	it('conceals deletion readiness from non-members before loading private material', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const deletions = new FakeSessionUnpublishedDraftDeletionRepository(deletionReadyRecord());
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
			sessionUnpublishedDraftDeletions: deletions
		});

		const result = await service.readUnpublishedSessionDeletionReadiness({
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
		expect(deletions.readinessLookups).toStrictEqual([]);
		expect(JSON.stringify(result)).not.toContain('Private side transcript');
		expect(JSON.stringify(result)).not.toContain('Secret campaign log');
	});

	it('conceals delete confirmation from non-members before mutating private material', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const deletions = new FakeSessionUnpublishedDraftDeletionRepository(
			deletionReadyRecord(),
			deletedRecord()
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
			sessionUnpublishedDraftDeletions: deletions
		});

		const result = await service.deleteUnpublishedSessionDraft({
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
		expect(deletions.deleteRequests).toStrictEqual([]);
		expect(JSON.stringify(result)).not.toContain('Private side transcript');
		expect(JSON.stringify(result)).not.toContain('Secret campaign log');
	});

	it('rejects invalid delete input before mutation', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const deletions = new FakeSessionUnpublishedDraftDeletionRepository();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			sessionUnpublishedDraftDeletions: deletions
		});

		const result = await service.deleteUnpublishedSessionDraft({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: '' as ReturnType<typeof campaignSessionId>
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'invalid_unpublished_session_deletion'
		});
		expect(deletions.deleteRequests).toStrictEqual([]);
	});
});

function testIds() {
	return {
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-private-side-talk'),
		memberId: authenticatedPersonId('person-member'),
		nonMemberId: authenticatedPersonId('person-non-member')
	};
}

function deletionReadyRecord(
	overrides: Partial<
		Extract<SessionUnpublishedDraftDeletionReadinessRecord, { status: 'ready' }>
	> = {}
): SessionUnpublishedDraftDeletionReadinessRecord {
	return {
		status: 'ready',
		campaignId: testIds().campaignId,
		sessionId: testIds().sessionId,
		title: 'Private side conversation',
		productAccessibleMaterials: deletionMaterialClasses(),
		...overrides
	};
}

function deletedRecord(
	overrides: {
		deletion?: Partial<
			Extract<DeleteUnpublishedSessionDraftResultRecord, { status: 'deleted' }>['deletion']
		>;
		abandonedProcessing?: Extract<
			DeleteUnpublishedSessionDraftResultRecord,
			{ status: 'deleted' }
		>['abandonedProcessing'];
	} = {}
): DeleteUnpublishedSessionDraftResultRecord {
	return {
		status: 'deleted',
		deletion: {
			campaignId: testIds().campaignId,
			sessionId: testIds().sessionId,
			deletedAt: '2026-06-14T20:15:00.000Z',
			deletedBy: testIds().memberId,
			...overrides.deletion
		},
		...(overrides.abandonedProcessing === undefined
			? {}
			: { abandonedProcessing: overrides.abandonedProcessing })
	};
}

function deletionMaterialClasses(): readonly UnpublishedSessionDeletionMaterialClass[] {
	return ['raw_audio', 'draft_transcript', 'draft_campaign_log', 'draft_revision'];
}
