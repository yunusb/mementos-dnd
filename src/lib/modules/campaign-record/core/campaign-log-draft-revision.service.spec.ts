import { describe, expect, it } from 'vitest';

import { createCampaignRecordServiceApi } from './service';
import {
	authenticatedPerson,
	draftCampaignLogMaterial,
	type CampaignSessionSummary,
	type StructuredDraftCampaignLog
} from './domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignLogDraftRevisionId,
	campaignSessionId,
	campaignVocabularyHintId,
	sessionAudioUploadAttemptId
} from './domain/value-objects';
import type {
	CampaignMaterialReadAuthorization,
	CampaignRecordAccessDecision,
	CampaignRecordAccessPort,
	CampaignSessionReadAuthorization,
	DraftCampaignLogRevisionReadRecord,
	DraftCampaignLogRevisionRepository,
	DraftCampaignLogRevisionSave,
	DraftCampaignLogRevisionSaveResult,
	SessionMaterialsLookup,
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

class FakeDraftCampaignLogRevisionRepository implements DraftCampaignLogRevisionRepository {
	readonly lookups: SessionMaterialsLookup[] = [];
	readonly saveAttempts: DraftCampaignLogRevisionSave[] = [];

	constructor(private record: DraftCampaignLogRevisionReadRecord) {}

	async getLatestDraftCampaignLogRevision(
		lookup: SessionMaterialsLookup
	): Promise<DraftCampaignLogRevisionReadRecord> {
		this.lookups.push(lookup);
		return this.record;
	}

	async saveDraftCampaignLogRevision(
		save: DraftCampaignLogRevisionSave
	): Promise<DraftCampaignLogRevisionSaveResult> {
		this.saveAttempts.push(save);

		if (this.record.status !== 'found') {
			return this.record;
		}

		if (save.baseRevisionId !== this.record.revision.revisionId) {
			return {
				status: 'stale_conflict',
				latestRevision: this.record.revision
			};
		}

		const revision = {
			campaignId: save.campaignId,
			sessionId: save.sessionId,
			revisionId: save.revisionId,
			origin: 'member_saved' as const,
			createdBy: save.savedBy,
			createdAt: save.savedAt,
			campaignLog: save.campaignLog
		};
		this.record = {
			status: 'found',
			revision,
			revisionHistory: [revision, ...this.record.revisionHistory]
		};

		return this.record;
	}
}

class FixedClock implements ClockPort {
	constructor(private readonly timestamp: string) {}

	now(): string {
		return this.timestamp;
	}
}

describe('Campaign Record campaign-log draft revision core', () => {
	it('lets a member read the latest saved draft revision context', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const access = new FakeCampaignRecordAccessPort();
		const revisions = new FakeDraftCampaignLogRevisionRepository(foundInitialRevision());
		const service = createCampaignRecordServiceApi({
			access,
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			draftCampaignLogRevisions: revisions
		});

		const result = await service.readLatestCampaignLogDraftRevision({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		const initialRevision = foundInitialRevision();
		expect(result).toStrictEqual({
			ok: true,
			draftRevision: initialRevision.revision,
			revisionHistory: revisionHistoryMetadata(initialRevision)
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
		expect(revisions.lookups).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			}
		]);
	});

	it('lets a member save edited sections as a new latest draft revision', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const revisions = new FakeDraftCampaignLogRevisionRepository(foundInitialRevision());
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			draftCampaignLogRevisions: revisions,
			ids: fixedIdPort(),
			clock: new FixedClock('2026-06-14T12:00:00.000Z')
		});
		const editedCampaignLog = campaignLog({
			recap: 'The party crossed the old bridge after correcting the raven clue.'
		});

		const result = await service.saveCampaignLogDraftRevision({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			baseRevisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-001'),
			campaignLog: editedCampaignLog
		});

		expect(result).toStrictEqual({
			ok: true,
			draftRevision: {
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002'),
				origin: 'member_saved',
				createdBy: ids.memberId,
				createdAt: '2026-06-14T12:00:00.000Z',
				campaignLog: editedCampaignLog
			},
			revisionHistory: [
				{
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002'),
					origin: 'member_saved',
					createdBy: ids.memberId,
					createdAt: '2026-06-14T12:00:00.000Z'
				},
				revisionMetadata(foundInitialRevision().revision)
			]
		});
		if (result.ok) {
			expect(JSON.stringify(result.revisionHistory)).not.toContain('The party crossed');
		}
		expect(revisions.saveAttempts).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				baseRevisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-001'),
				revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002'),
				campaignLog: editedCampaignLog,
				savedBy: ids.memberId,
				savedAt: '2026-06-14T12:00:00.000Z'
			}
		]);

		await expect(
			service.readLatestCampaignLogDraftRevision({
				person: authenticatedPerson(ids.otherMemberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			})
		).resolves.toMatchObject({
			ok: true,
			draftRevision: {
				revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002'),
				campaignLog: editedCampaignLog
			}
		});
	});

	it('rejects invalid revision saves before authorization or persistence', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const access = new FakeCampaignRecordAccessPort();
		const revisions = new FakeDraftCampaignLogRevisionRepository(foundInitialRevision());
		const service = createCampaignRecordServiceApi({
			access,
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			draftCampaignLogRevisions: revisions
		});

		const result = await service.saveCampaignLogDraftRevision({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			baseRevisionId: '' as ReturnType<typeof campaignLogDraftRevisionId>,
			campaignLog: {
				...campaignLog({ recap: 'Valid recap before invalid section.' }),
				sections: {
					...campaignLog({ recap: 'Valid recap before invalid section.' }).sections,
					recap: { description: '   ' }
				}
			}
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'invalid_campaign_log_draft_revision'
		});
		expect(access.materialChecks).toStrictEqual([]);
		expect(revisions.saveAttempts).toStrictEqual([]);
	});

	it('rejects stale saves without exposing submitted campaign-log content', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const revisions = new FakeDraftCampaignLogRevisionRepository(foundSavedRevision());
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			draftCampaignLogRevisions: revisions,
			ids: fixedIdPort(),
			clock: new FixedClock('2026-06-14T12:30:00.000Z')
		});

		const result = await service.saveCampaignLogDraftRevision({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			baseRevisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-001'),
			campaignLog: campaignLog({
				recap: 'Secret local edit that must stay out of the stale conflict result.'
			})
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'stale_draft_revision',
			latestRevision: {
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002'),
				origin: 'member_saved',
				createdBy: ids.otherMemberId,
				createdAt: '2026-06-14T11:00:00.000Z'
			}
		});
		expect(JSON.stringify(result)).not.toContain('Secret local edit');
		expect(JSON.stringify(result)).not.toContain('Another member saved');
	});

	it('denies non-members without loading or saving private campaign-log content', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const revisions = new FakeDraftCampaignLogRevisionRepository(foundInitialRevision());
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
			draftCampaignLogRevisions: revisions
		});

		const result = await service.saveCampaignLogDraftRevision({
			person: authenticatedPerson(ids.nonMemberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			baseRevisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-001'),
			campaignLog: campaignLog({ recap: 'Secret non-member edit.' })
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(revisions.lookups).toStrictEqual([]);
		expect(revisions.saveAttempts).toStrictEqual([]);
		expect(JSON.stringify(result)).not.toContain('Secret non-member edit');
	});

	it.each([
		['missing session', { status: 'session_not_found' }, { ok: false, reason: 'not_found' }],
		[
			'missing draft campaign log',
			{ status: 'draft_campaign_log_unavailable' },
			{ ok: false, reason: 'draft_campaign_log_unavailable' }
		]
	] satisfies readonly [string, DraftCampaignLogRevisionReadRecord, unknown][])(
		'returns a UI-safe result when the draft revision target is %s',
		async (_name, record, expected) => {
			expect.hasAssertions();

			const ids = testIds();
			const revisions = new FakeDraftCampaignLogRevisionRepository(record);
			const service = createCampaignRecordServiceApi({
				access: new FakeCampaignRecordAccessPort(),
				sessionMaterials: {
					getSessionMaterials: async () => null,
					listCampaignSessions: async () => []
				},
				publishedRecords: { getLatestPublishedSessionRecord: async () => null },
				draftCampaignLogRevisions: revisions
			});

			await expect(
				service.readLatestCampaignLogDraftRevision({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toStrictEqual(expected);
		}
	);
});

function testIds() {
	return {
		memberId: authenticatedPersonId('person-member-001'),
		otherMemberId: authenticatedPersonId('person-member-002'),
		nonMemberId: authenticatedPersonId('person-non-member-001'),
		campaignId: campaignId('campaign-001'),
		sessionId: campaignSessionId('session-001')
	};
}

function fixedIdPort() {
	return {
		nextSessionAudioUploadAttemptId: () => sessionAudioUploadAttemptId('upload-unused'),
		nextCampaignVocabularyHintId: () => campaignVocabularyHintId('vocabulary-hint-unused'),
		nextCampaignLogDraftRevisionId: () =>
			campaignLogDraftRevisionId('draft-campaign-log-revision-002')
	};
}

function foundInitialRevision(): DraftCampaignLogRevisionReadRecord & { status: 'found' } {
	const ids = testIds();
	const revision = {
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-001'),
		origin: 'generated' as const,
		createdAt: '2026-06-12T16:00:00.000Z',
		campaignLog: campaignLog({ recap: 'The party crossed the old bridge before dawn.' })
	};

	return {
		status: 'found',
		revision,
		revisionHistory: [revision]
	};
}

function foundSavedRevision(): DraftCampaignLogRevisionReadRecord & { status: 'found' } {
	const ids = testIds();
	const initial = foundInitialRevision().revision;
	const revision = {
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002'),
		origin: 'member_saved' as const,
		createdBy: ids.otherMemberId,
		createdAt: '2026-06-14T11:00:00.000Z',
		campaignLog: campaignLog({ recap: 'Another member saved the latest bridge correction.' })
	};

	return {
		status: 'found',
		revision,
		revisionHistory: [revision, initial]
	};
}

function revisionHistoryMetadata(record: DraftCampaignLogRevisionReadRecord & { status: 'found' }) {
	return record.revisionHistory.map(revisionMetadata);
}

function revisionMetadata(
	revision: (DraftCampaignLogRevisionReadRecord & { status: 'found' })['revision']
) {
	return {
		campaignId: revision.campaignId,
		sessionId: revision.sessionId,
		revisionId: revision.revisionId,
		origin: revision.origin,
		createdAt: revision.createdAt,
		...(revision.createdBy === undefined ? {} : { createdBy: revision.createdBy })
	};
}

function campaignLog(input: { recap: string }): StructuredDraftCampaignLog {
	return draftCampaignLogMaterial({
		schemaVersion: 'campaign_log.v1',
		language: 'fr',
		updatedAt: '2026-06-12T16:00:00.000Z',
		sourceTranscriptReferenceId: 'draft-transcript-001',
		sections: {
			recap: {
				description: input.recap,
				confidence: 'high',
				sourceReferences: [{ transcriptSegmentId: 'segment-001' }]
			},
			keyEvents: [
				{
					title: 'Ravens above the road',
					description: 'The ravens circled while the party approached the bridge.',
					confidence: 'medium',
					sourceReferences: [{ transcriptSegmentId: 'segment-002' }]
				}
			],
			npcsEncountered: [
				{
					name: 'Ireena',
					description: 'Helped the party interpret the warning.',
					confidence: 'high'
				}
			],
			locationsVisited: [
				{
					name: 'Old bridge',
					description: 'A crossing marked by worn pillar runes.',
					confidence: 'high'
				}
			],
			questUpdates: [
				{
					title: 'Find the relic',
					description: 'The runes pointed toward the chapel.',
					confidence: 'medium'
				}
			],
			lootRewards: [],
			characterMoments: [
				{
					title: 'Nadia refused the bargain',
					description: 'Nadia chose not to trade the relic map.',
					involvedNames: ['Nadia'],
					confidence: 'high'
				}
			],
			unresolvedQuestions: [
				{
					title: 'Raven warning',
					description: 'The sender of the warning remains unknown.',
					confidence: 'low'
				}
			],
			nextSessionHooks: [
				{
					title: 'Return to the chapel',
					description: 'Follow the rune clue before nightfall.',
					confidence: 'medium'
				}
			]
		},
		uncertainties: []
	}).campaignLog;
}
