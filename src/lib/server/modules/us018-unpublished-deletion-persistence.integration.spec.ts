import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { and, eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';

import {
	authenticatedPerson,
	draftCampaignLogMaterial,
	draftTranscriptMaterial,
	type CampaignSessionSummary,
	type PublishedSessionRecordVersion
} from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignLogDraftRevisionId,
	campaignRecordVersionNumber,
	campaignSessionId,
	campaignVocabularyHintId,
	publishedSessionRecordId,
	sessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import { createCampaignRecordServiceApi } from '$lib/modules/campaign-record/core/service';
import type {
	CampaignRecordAccessDecision,
	CampaignRecordAccessPort,
	DraftCampaignLogMaterialWriter,
	DraftCampaignLogRevisionRepository,
	DraftTranscriptMaterialWriter,
	LatestPublishedSessionRecordReader,
	SessionProcessingAbandonmentPort,
	SessionProcessingAbandonmentRequest,
	SessionMaterialReader,
	SessionMaterialsLookup,
	SessionProcessingStatusReader,
	SessionProcessingStatusSnapshot,
	SessionUnpublishedDraftDeletionRepository,
	VisibleCampaignSessionsAuthorization
} from '$lib/modules/campaign-record/core/spi';
import * as schema from '$lib/server/db/schema';
import { FakeCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/fake-session-material-repository';
import { DrizzleCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/repo-drizzle';

class AllowCampaignRecordAccessPort implements CampaignRecordAccessPort {
	async authorizeSessionRead(): Promise<CampaignRecordAccessDecision> {
		return { allowed: true, reason: 'campaign_member' };
	}

	async authorizeMaterialRead(): Promise<CampaignRecordAccessDecision> {
		return { allowed: true, reason: 'campaign_member' };
	}

	async filterVisibleSessions(
		query: VisibleCampaignSessionsAuthorization
	): Promise<{ visibleSessions: CampaignSessionSummary[] }> {
		return { visibleSessions: [...query.sessions] };
	}
}

class FakeSessionProcessingStatusReader implements SessionProcessingStatusReader {
	constructor(
		private readonly ids: TestIds,
		private readonly status:
			| 'transcribing'
			| 'generating_campaign_log'
			| 'ready_for_review'
			| 'failed'
			| undefined,
		private readonly jobId?: string
	) {}

	async getLatestProcessingStatus(): Promise<SessionProcessingStatusSnapshot | null> {
		if (this.status === undefined) {
			return null;
		}

		return {
			campaignId: this.ids.campaignId,
			sessionId: this.ids.sessionId,
			...(this.jobId === undefined ? {} : { jobId: this.jobId }),
			status: this.status,
			updatedAt: '2026-06-14T13:59:00.000Z'
		};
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

describe('US-018 unpublished draft deletion persistence adapters', () => {
	it('applies US-018 migration with deletion tombstones and raw-audio cleanup intents', async () => {
		expect.hasAssertions();

		const { client } = await createMigratedDatabase();

		const tables = await client.query<{ table_name: string }>(
			`
				select table_name
				from information_schema.tables
				where table_schema = 'public'
				order by table_name
			`
		);

		expect(tables.rows.map((row) => row.table_name)).toEqual(
			expect.arrayContaining([
				'campaign_record_unpublished_session_deletions',
				'campaign_record_raw_audio_cleanup_intents'
			])
		);
	});

	it.each(repositoryFactories)(
		'%s repository deletes an eligible unpublished session from product-accessible reads',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids);
			const service = createService(repository);
			await seedDraftTranscript(repository.writer, ids);
			await seedDraftCampaignLog(repository.writer, ids, 'Generated draft before deletion.');
			await saveDraftRevision(service, ids, 'Saved draft before deletion.');

			await expect(
				service.readUnpublishedSessionDeletionReadiness({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toStrictEqual({
				ok: true,
				readiness: {
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					title: 'Session 1',
					productAccessibleMaterials: [
						'raw_audio',
						'draft_transcript',
						'draft_campaign_log',
						'draft_revision'
					]
				}
			});

			const deleteResult = await service.deleteUnpublishedSessionDraft({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			});

			expect(deleteResult).toStrictEqual({
				ok: true,
				deletion: {
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					deletedBy: ids.memberId,
					deletedAt: '2026-06-14T14:00:00.000Z'
				}
			});
			expect(JSON.stringify(deleteResult)).not.toContain('raw-audio-session-001');
			expect(JSON.stringify(deleteResult)).not.toContain('private/raw-audio');
			expect(JSON.stringify(deleteResult)).not.toContain('Stable transcript');
			expect(JSON.stringify(deleteResult)).not.toContain('Saved draft before deletion');

			await expect(repository.reader.getSessionMaterials(ids)).resolves.toBeNull();
			await expect(repository.reader.listCampaignSessions(ids)).resolves.toStrictEqual([]);
			await expect(
				service.readLatestCampaignLogDraftRevision({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toStrictEqual({ ok: false, reason: 'not_found' });
			await expect(
				service.readUnpublishedSessionDeletionReadiness({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toStrictEqual({ ok: false, reason: 'session_already_deleted' });
			await expect(
				service.deleteUnpublishedSessionDraft({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toStrictEqual({ ok: false, reason: 'session_already_deleted' });

			expect(await repository.rawAudioCleanupIntentCount()).toBe(1);
		}
	);

	it.each(repositoryFactories)(
		'%s repository blocks deletion when a published record exists',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids, { published: true });
			const service = createService(repository);
			await seedDraftTranscript(repository.writer, ids);
			await seedDraftCampaignLog(repository.writer, ids, 'Draft kept beside official record.');

			await expect(
				service.deleteUnpublishedSessionDraft({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toStrictEqual({
				ok: false,
				reason: 'published_record_deletion_deferred'
			});
			await expect(repository.reader.getSessionMaterials(ids)).resolves.toMatchObject({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				materials: expect.arrayContaining([
					expect.objectContaining({ materialType: 'published_session_record' }),
					expect.objectContaining({ materialType: 'draft_campaign_log' })
				])
			});
			await expect(
				service.readLatestPublishedSessionRecord({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toMatchObject({
				ok: true,
				record: {
					recordId: publishedSessionRecordId('published-session-record-001'),
					versionNumber: campaignRecordVersionNumber(1)
				}
			});
			expect(await repository.rawAudioCleanupIntentCount()).toBe(0);
		}
	);

	it.each(repositoryFactories)(
		'%s repository blocks unpublished deletion while processing is active',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids, { processingStatus: 'transcribing' });
			const service = createService(repository);
			await seedDraftTranscript(repository.writer, ids);
			await seedDraftCampaignLog(repository.writer, ids, 'Draft still being processed.');

			await expect(
				service.deleteUnpublishedSessionDraft({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toStrictEqual({
				ok: false,
				reason: 'active_processing_deletion_unavailable'
			});
			await expect(repository.reader.getSessionMaterials(ids)).resolves.toMatchObject({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				materials: expect.arrayContaining([
					expect.objectContaining({ materialType: 'raw_audio' }),
					expect.objectContaining({ materialType: 'draft_transcript' }),
					expect.objectContaining({ materialType: 'draft_campaign_log' })
				])
			});
			expect(await repository.rawAudioCleanupIntentCount()).toBe(0);
		}
	);

	it.each(activeProcessingDeletionCases)(
		'%s repository deletes an active %s unpublished session and returns an abandonment reference',
		async (_, processingStatus, activeStep, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids, {
				processingStatus,
				processingJobId: 'processing-job-active-001'
			});
			const abandonment = new FakeSessionProcessingAbandonmentPort();
			const service = createService(repository, abandonment);
			await seedDraftTranscript(repository.writer, ids);
			await seedDraftCampaignLog(repository.writer, ids, 'Draft being processed before deletion.');
			await saveDraftRevision(service, ids, 'Saved draft before active deletion.');

			await expect(
				service.readUnpublishedSessionDeletionReadiness({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toStrictEqual({
				ok: true,
				readiness: {
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					title: 'Session 1',
					productAccessibleMaterials: [
						'raw_audio',
						'draft_transcript',
						'draft_campaign_log',
						'draft_revision'
					],
					activeProcessing: {
						activeStep
					}
				}
			});

			const deleteResult = await service.deleteUnpublishedSessionDraft({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			});

			expect(deleteResult).toStrictEqual({
				ok: true,
				deletion: {
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					deletedBy: ids.memberId,
					deletedAt: '2026-06-14T14:00:00.000Z',
					abandonedProcessing: {
						activeStep
					}
				}
			});
			expect(abandonment.requests).toStrictEqual([
				{
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					jobId: 'processing-job-active-001',
					activeStep,
					abandonedAt: '2026-06-14T14:00:00.000Z',
					abandonedBy: ids.memberId
				}
			]);
			expect(JSON.stringify(deleteResult)).not.toContain('processing-job-active-001');
			expect(JSON.stringify(deleteResult)).not.toContain('private/raw-audio');
			expect(JSON.stringify(deleteResult)).not.toContain('Stable transcript');
			expect(JSON.stringify(deleteResult)).not.toContain('Saved draft before active deletion');

			await expect(repository.reader.getSessionMaterials(ids)).resolves.toBeNull();
			await expect(repository.reader.listCampaignSessions(ids)).resolves.toStrictEqual([]);
			expect(await repository.rawAudioCleanupIntentCount()).toBe(1);
			expect(await repository.draftTranscriptStorageCount()).toBe(0);
			expect(await repository.draftCampaignLogStorageCount()).toBe(0);

			await seedDraftTranscript(repository.writer, ids, 'Late transcript content.');
			await seedDraftCampaignLog(repository.writer, ids, 'Late campaign log content.');

			await expect(repository.reader.getSessionMaterials(ids)).resolves.toBeNull();
			expect(await repository.draftTranscriptStorageCount()).toBe(0);
			expect(await repository.draftCampaignLogStorageCount()).toBe(0);
		}
	);
});

type DeletionRepository = SessionMaterialReader &
	LatestPublishedSessionRecordReader &
	DraftCampaignLogMaterialWriter &
	DraftTranscriptMaterialWriter &
	DraftCampaignLogRevisionRepository &
	SessionUnpublishedDraftDeletionRepository;
type TestDatabase = ReturnType<typeof drizzle<typeof schema>>;
type TestIds = ReturnType<typeof testIds>;
type RepositoryFactoryResult = {
	reader: SessionMaterialReader;
	writer: DraftCampaignLogMaterialWriter & DraftTranscriptMaterialWriter;
	publishedRecords: LatestPublishedSessionRecordReader;
	revisions: DraftCampaignLogRevisionRepository;
	deletions: SessionUnpublishedDraftDeletionRepository;
	rawAudioCleanupIntentCount: () => Promise<number>;
	draftTranscriptStorageCount: () => Promise<number>;
	draftCampaignLogStorageCount: () => Promise<number>;
};
type RepositoryFactoryOptions = {
	published?: boolean;
	processingStatus?: 'transcribing' | 'generating_campaign_log' | 'ready_for_review' | 'failed';
	processingJobId?: string;
};
type RepositoryFactory = readonly [
	string,
	(ids: TestIds, options?: RepositoryFactoryOptions) => Promise<RepositoryFactoryResult>
];

const repositoryFactories: readonly RepositoryFactory[] = [
	[
		'Drizzle',
		async (ids, options = {}) => {
			const { db } = await createMigratedDatabase();
			await seedSession(db, ids);
			await seedRawAudioMaterial(db, ids);
			await seedRetainedRawAudioReference(db, ids);
			if (options.published === true) {
				await seedPublishedRecord(db, ids);
			}
			const repository = new DrizzleCampaignSessionMaterialRepository(db, {
				processingStatuses: new FakeSessionProcessingStatusReader(
					ids,
					options.processingStatus,
					options.processingJobId
				)
			}) as DeletionRepository;

			return {
				reader: repository,
				writer: repository,
				publishedRecords: repository,
				revisions: repository,
				deletions: repository,
				rawAudioCleanupIntentCount: async () =>
					(
						await db
							.select({ referenceId: schema.campaignRecordRawAudioCleanupIntents.referenceId })
							.from(schema.campaignRecordRawAudioCleanupIntents)
							.where(
								and(
									eq(schema.campaignRecordRawAudioCleanupIntents.campaignId, ids.campaignId),
									eq(schema.campaignRecordRawAudioCleanupIntents.sessionId, ids.sessionId)
								)
							)
					).length,
				draftTranscriptStorageCount: async () =>
					(
						await db
							.select({ campaignId: schema.campaignRecordDraftTranscripts.campaignId })
							.from(schema.campaignRecordDraftTranscripts)
							.where(
								and(
									eq(schema.campaignRecordDraftTranscripts.campaignId, ids.campaignId),
									eq(schema.campaignRecordDraftTranscripts.sessionId, ids.sessionId)
								)
							)
					).length,
				draftCampaignLogStorageCount: async () =>
					(
						await db
							.select({ campaignId: schema.campaignRecordDraftCampaignLogs.campaignId })
							.from(schema.campaignRecordDraftCampaignLogs)
							.where(
								and(
									eq(schema.campaignRecordDraftCampaignLogs.campaignId, ids.campaignId),
									eq(schema.campaignRecordDraftCampaignLogs.sessionId, ids.sessionId)
								)
							)
					).length
			};
		}
	],
	[
		'Fake',
		async (ids, options = {}) => {
			const publishedRecord = publishedRecordFor(ids);
			const repository = new FakeCampaignSessionMaterialRepository(
				[
					{
						campaignId: ids.campaignId,
						sessionId: ids.sessionId,
						title: 'Session 1',
						materials: [
							{
								materialType: 'raw_audio',
								rawAudio: {
									referenceId: 'raw-audio-session-001',
									fileName: 'session-001.webm',
									contentType: 'audio/webm',
									durationSeconds: 5400,
									storageKey: 'private/raw-audio/campaign-m001/session-001.webm'
								}
							},
							...(options.published === true
								? [
										{
											materialType: 'published_session_record' as const,
											publishedRecord
										}
									]
								: [])
						]
					}
				],
				options.published === true ? [publishedRecord] : [],
				{
					processingStatuses: new FakeSessionProcessingStatusReader(
						ids,
						options.processingStatus,
						options.processingJobId
					)
				}
			) as DeletionRepository & {
				rawAudioCleanupIntentCount(): Promise<number>;
				draftTranscriptStorageCount(lookup: SessionMaterialsLookup): Promise<number>;
				draftCampaignLogStorageCount(lookup: SessionMaterialsLookup): Promise<number>;
			};

			return {
				reader: repository,
				writer: repository,
				publishedRecords: repository,
				revisions: repository,
				deletions: repository,
				rawAudioCleanupIntentCount: () => repository.rawAudioCleanupIntentCount(),
				draftTranscriptStorageCount: () => repository.draftTranscriptStorageCount(ids),
				draftCampaignLogStorageCount: () => repository.draftCampaignLogStorageCount(ids)
			};
		}
	]
];

function createService(
	repository: RepositoryFactoryResult,
	abandonment: SessionProcessingAbandonmentPort = new FakeSessionProcessingAbandonmentPort()
) {
	return createCampaignRecordServiceApi({
		access: new AllowCampaignRecordAccessPort(),
		sessionMaterials: repository.reader,
		publishedRecords: repository.publishedRecords,
		draftCampaignLogRevisions: repository.revisions,
		sessionUnpublishedDraftDeletions: repository.deletions,
		sessionProcessingAbandonment: abandonment,
		ids: {
			nextSessionAudioUploadAttemptId: () => sessionAudioUploadAttemptId('upload-unused'),
			nextCampaignVocabularyHintId: () => campaignVocabularyHintId('vocabulary-hint-unused'),
			nextCampaignLogDraftRevisionId: () =>
				campaignLogDraftRevisionId('draft-campaign-log-revision-002'),
			nextPublishedSessionRecordId: () => publishedSessionRecordId('published-unused')
		},
		clock: { now: () => '2026-06-14T14:00:00.000Z' }
	});
}

const activeProcessingDeletionCases = repositoryFactories.flatMap(
	([repositoryName, createRepository]) =>
		[
			[repositoryName, 'transcribing', 'transcription', createRepository],
			[repositoryName, 'generating_campaign_log', 'campaign_log_generation', createRepository]
		] as const
);

async function createMigratedDatabase() {
	const client = new PGlite();
	const db = drizzle(client, { schema });
	const migrationFiles = [
		'../db/migrations/0001_us001_access_materials.sql',
		'../db/migrations/0002_campaign_record_access_denial_events.sql',
		'../db/migrations/0003_us002_uploads.sql',
		'../db/migrations/0004_us003_vocabulary_hints.sql',
		'../db/migrations/0005_us005_processing_status.sql',
		'../db/migrations/0006_us006_draft_transcripts.sql',
		'../db/migrations/0007_us007_draft_campaign_logs.sql',
		'../db/migrations/0008_us013_campaign_log_draft_revisions.sql',
		'../db/migrations/0009_us015_publication_snapshots.sql',
		'../db/migrations/0010_us016_correction_drafts.sql',
		'../db/migrations/0011_us017_corrected_publications.sql',
		'../db/migrations/0012_us018_unpublished_session_deletions.sql',
		'../db/migrations/0013_us019_abandoned_processing_state.sql',
		'../db/migrations/0014_us019_abandoned_processing_columns.sql'
	];

	for (const migrationFile of migrationFiles) {
		const migrationSql = await readFile(
			fileURLToPath(new URL(migrationFile, import.meta.url)),
			'utf8'
		);
		await client.exec(migrationSql);
	}

	return { client, db };
}

async function seedSession(db: TestDatabase, ids: TestIds) {
	await db.insert(schema.campaignRecordCampaigns).values({
		id: ids.campaignId,
		title: 'M001 Campaign'
	});
	await db.insert(schema.campaignRecordSessions).values({
		campaignId: ids.campaignId,
		id: ids.sessionId,
		title: 'Session 1'
	});
}

async function seedRawAudioMaterial(db: TestDatabase, ids: TestIds) {
	await db.insert(schema.campaignRecordSessionMaterials).values({
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		materialType: 'raw_audio',
		rawAudioReferenceId: 'raw-audio-session-001',
		rawAudioFileName: 'session-001.webm',
		rawAudioContentType: 'audio/webm',
		rawAudioDurationSeconds: 5400
	});
}

async function seedRetainedRawAudioReference(db: TestDatabase, ids: TestIds) {
	await db.insert(schema.campaignRecordRetainedRawAudioReferences).values({
		referenceId: 'raw-audio-session-001',
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		uploadAttemptId: 'upload-attempt-001',
		storageKey: 'private/raw-audio/campaign-m001/session-001.webm',
		fileName: 'session-001.webm',
		contentType: 'audio/webm',
		sizeBytes: 1024,
		durationSeconds: 5400,
		retainedAt: '2026-06-12T15:00:00.000Z'
	});
}

async function seedPublishedRecord(db: TestDatabase, ids: TestIds) {
	await db.insert(schema.campaignRecordSessionMaterials).values({
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		materialType: 'published_session_record'
	});
	await db.insert(schema.campaignRecordPublishedSessionRecords).values({
		id: publishedSessionRecordId('published-session-record-001'),
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		versionNumber: 1,
		title: 'Official session record',
		body: 'Stable official record.',
		publishedBy: ids.memberId,
		sourceDraftRevisionId: initialRevisionId(ids),
		supportingTranscriptSnapshotReferenceId: transcriptSnapshotReferenceId(ids),
		publishedAt: '2026-06-06T19:30:00.000Z'
	});
}

async function seedDraftTranscript(
	writer: DraftTranscriptMaterialWriter,
	ids: TestIds,
	text = 'Stable transcript supporting the draft campaign log.'
) {
	await writer.saveDraftTranscriptMaterial({
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		transcript: draftTranscriptMaterial({
			language: 'fr',
			updatedAt: '2026-06-12T15:30:00.000Z',
			sourceRawAudioReferenceId: 'raw-audio-session-001',
			segments: [
				{
					text,
					startOffsetSeconds: 12,
					endOffsetSeconds: 18,
					speakerLabel: { kind: 'placeholder', label: 'Speaker 1' }
				}
			]
		}).transcript
	});
}

async function seedDraftCampaignLog(
	writer: DraftCampaignLogMaterialWriter,
	ids: TestIds,
	recap: string
) {
	await writer.saveDraftCampaignLogMaterial({
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		campaignLog: campaignLog(recap)
	});
}

async function saveDraftRevision(
	service: ReturnType<typeof createService>,
	ids: TestIds,
	recap: string
) {
	const result = await service.saveCampaignLogDraftRevision({
		person: authenticatedPerson(ids.memberId),
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		baseRevisionId: initialRevisionId(ids),
		campaignLog: campaignLog(recap)
	});
	expect(result.ok).toBe(true);
}

function publishedRecordFor(ids: TestIds): PublishedSessionRecordVersion {
	return {
		recordId: publishedSessionRecordId('published-session-record-001'),
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		versionNumber: campaignRecordVersionNumber(1),
		title: 'Official session record',
		body: 'Stable official record.',
		publishedBy: ids.memberId,
		sourceDraftRevisionId: initialRevisionId(ids),
		supportingTranscriptSnapshotReferenceId: transcriptSnapshotReferenceId(ids),
		publishedAt: '2026-06-06T19:30:00.000Z'
	};
}

function testIds() {
	return {
		memberId: authenticatedPersonId('person-member-001'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
	};
}

function initialRevisionId(ids: TestIds) {
	return campaignLogDraftRevisionId(
		`draft-campaign-log-revision-generated-${ids.campaignId}-${ids.sessionId}`
	);
}

function transcriptSnapshotReferenceId(ids: TestIds) {
	return `draft-transcript-snapshot-${ids.campaignId}-${ids.sessionId}-2026-06-12T15:30:00.000Z`;
}

function campaignLog(recap: string) {
	return draftCampaignLogMaterial({
		schemaVersion: 'campaign_log.v1',
		title: 'The bridge',
		language: 'fr',
		updatedAt: '2026-06-12T16:00:00.000Z',
		sourceTranscriptReferenceId: 'draft-transcript-001',
		sections: {
			recap: {
				description: recap,
				confidence: 'high',
				sourceReferences: [{ transcriptSegmentId: 'segment-001' }]
			},
			keyEvents: [
				{
					title: 'Old bridge crossing',
					description: 'The party crossed the old bridge before dawn.',
					confidence: 'medium'
				}
			],
			npcsEncountered: [],
			locationsVisited: [],
			questUpdates: [],
			lootRewards: [],
			characterMoments: [],
			unresolvedQuestions: [],
			nextSessionHooks: []
		},
		uncertainties: []
	}).campaignLog;
}
