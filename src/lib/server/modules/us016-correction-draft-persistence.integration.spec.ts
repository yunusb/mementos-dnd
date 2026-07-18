import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { drizzle } from 'drizzle-orm/pglite';

import {
	authenticatedPerson,
	draftCampaignLogMaterial,
	type CampaignSessionSummary,
	type PublishedSessionRecord,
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
	CampaignMaterialReadAuthorization,
	CampaignRecordAccessDecision,
	CampaignRecordAccessPort,
	CampaignSessionReadAuthorization,
	DraftCampaignLogMaterialWriter,
	DraftCampaignLogRevisionRepository,
	LatestPublishedSessionRecordReader,
	SessionCorrectionDraftRepository,
	SessionMaterialReader,
	VisibleCampaignSessionsAuthorization
} from '$lib/modules/campaign-record/core/spi';
import * as schema from '$lib/server/db/schema';
import { FakeCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/fake-session-material-repository';
import { DrizzleCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/repo-drizzle';

class AllowCampaignRecordAccessPort implements CampaignRecordAccessPort {
	readonly materialChecks: CampaignMaterialReadAuthorization[] = [];
	readonly sessionChecks: CampaignSessionReadAuthorization[] = [];

	async authorizeSessionRead(
		query: CampaignSessionReadAuthorization
	): Promise<CampaignRecordAccessDecision> {
		this.sessionChecks.push(query);
		return { allowed: true, reason: 'campaign_member' };
	}

	async authorizeMaterialRead(
		query: CampaignMaterialReadAuthorization
	): Promise<CampaignRecordAccessDecision> {
		this.materialChecks.push(query);
		return { allowed: true, reason: 'campaign_member' };
	}

	async filterVisibleSessions(
		query: VisibleCampaignSessionsAuthorization
	): Promise<{ visibleSessions: CampaignSessionSummary[] }> {
		return { visibleSessions: [...query.sessions] };
	}
}

describe('US-016 correction draft persistence adapters', () => {
	it('applies US-016 migration with correction draft metadata and correction revision origin', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const { client, db } = await createMigratedDatabase();
		await seedSession(db, ids);

		const tables = await client.query<{ table_name: string }>(
			`
				select table_name
				from information_schema.tables
				where table_schema = 'public'
				order by table_name
			`
		);
		const correctionDraftColumns = await client.query<{ column_name: string }>(
			`
				select column_name
				from information_schema.columns
				where table_schema = 'public'
				and table_name = 'campaign_record_session_correction_drafts'
				order by column_name
			`
		);

		await client.query(
			`
				insert into campaign_record_campaign_log_draft_revisions (
					campaign_id,
					session_id,
					revision_id,
					origin,
					created_by,
					created_at,
					title,
					content,
					schema_version,
					language,
					source_transcript_reference_id,
					is_official,
					uncertainties,
					updated_at
				) values (
					'campaign-m001',
					'session-001',
					'draft-campaign-log-revision-correction-001',
					'correction_started',
					'person-member-001',
					'2026-06-14T18:35:00.000Z',
					'Official record two',
					'Copied correction draft.',
					'campaign_log.v1',
					'fr',
					'draft-transcript-session-001',
					false,
					'[]'::jsonb,
					'2026-06-14T18:35:00.000Z'
				)
			`
		);

		expect(tables.rows.map((row) => row.table_name)).toEqual(
			expect.arrayContaining(['campaign_record_session_correction_drafts'])
		);
		expect(correctionDraftColumns.rows.map((row) => row.column_name)).toEqual(
			expect.arrayContaining([
				'campaign_id',
				'session_id',
				'source_published_record_id',
				'source_version_number',
				'source_published_at',
				'source_published_by',
				'supporting_transcript_snapshot_reference_id',
				'active_revision_id',
				'started_by',
				'started_at'
			])
		);
	});

	it.each(repositoryFactories)(
		'%s repository starts a correction draft from the latest official snapshot once',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids, 'two-published-versions');
			await seedMutableDraft(repository.writer, ids, 'Mutable draft text that must not be copied.');
			const service = createService(repository, {
				draftRevisionIds: [
					campaignLogDraftRevisionId('draft-campaign-log-revision-correction-001'),
					campaignLogDraftRevisionId('draft-campaign-log-revision-correction-unused'),
					campaignLogDraftRevisionId('draft-campaign-log-revision-correction-002')
				]
			});

			await expect(
				service.readSessionCorrectionDraftReadiness({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toMatchObject({
				ok: true,
				readiness: {
					status: 'ready_to_start',
					latestOfficialRecord: {
						recordId: ids.latestPublishedRecordId,
						versionNumber: campaignRecordVersionNumber(2),
						body: 'Published recap version two.'
					},
					supportingTranscriptSnapshotReferenceId: 'draft-transcript-session-001'
				}
			});

			const firstStart = await service.startSessionCorrectionDraft({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				sourcePublishedRecordId: ids.latestPublishedRecordId
			});
			const duplicateStart = await service.startSessionCorrectionDraft({
				person: authenticatedPerson(ids.otherMemberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				sourcePublishedRecordId: ids.latestPublishedRecordId
			});

			expect(firstStart).toMatchObject({
				ok: true,
				status: 'started',
				correctionDraft: {
					sourceOfficialRecord: {
						recordId: ids.latestPublishedRecordId,
						versionNumber: campaignRecordVersionNumber(2),
						publishedBy: ids.memberId
					},
					supportingTranscriptSnapshotReferenceId: 'draft-transcript-session-001',
					draftRevision: {
						revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-correction-001'),
						origin: 'correction_started',
						createdBy: ids.memberId,
						campaignLog: {
							content: 'Published recap version two.',
							sections: {
								recap: {
									description: 'Published recap version two.'
								}
							}
						}
					}
				}
			});
			expect(duplicateStart).toMatchObject({
				ok: true,
				status: 'active',
				correctionDraft: {
					draftRevision: {
						revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-correction-001')
					}
				}
			});
			expect(JSON.stringify(firstStart)).not.toContain('Mutable draft text');
			expect(JSON.stringify(firstStart)).not.toContain('raw-audio-session-001');

			const latestDraft = await service.readLatestCampaignLogDraftRevision({
				person: authenticatedPerson(ids.otherMemberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			});
			expect(latestDraft).toMatchObject({
				ok: true,
				draftRevision: {
					revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-correction-001'),
					origin: 'correction_started',
					campaignLog: {
						content: 'Published recap version two.'
					}
				}
			});
			if (latestDraft.ok) {
				expect(
					latestDraft.revisionHistory.filter((revision) => revision.origin === 'correction_started')
				).toHaveLength(1);
			}

			const savedCorrectionDraft = await service.saveCampaignLogDraftRevision({
				person: authenticatedPerson(ids.otherMemberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				baseRevisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-correction-001'),
				campaignLog: campaignLog(
					'Correction draft save',
					'Saved correction draft text that must not mutate the official record.',
					'Saved correction event'
				)
			});
			expect(savedCorrectionDraft).toMatchObject({
				ok: true,
				draftRevision: {
					revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-correction-002'),
					origin: 'member_saved'
				}
			});
			await expect(
				service.readSessionCorrectionDraftReadiness({
					person: authenticatedPerson(ids.otherMemberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toMatchObject({
				ok: true,
				readiness: {
					status: 'active',
					correctionDraft: {
						draftRevision: {
							revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-correction-002'),
							campaignLog: {
								sections: {
									recap: {
										description:
											'Saved correction draft text that must not mutate the official record.'
									}
								}
							}
						}
					}
				}
			});

			const materialsAfterCorrectionSave = await repository.reader.getSessionMaterials(ids);
			expect(
				materialsAfterCorrectionSave?.materials.find(
					(material) => material.materialType === 'published_session_record'
				)
			).toMatchObject({
				materialType: 'published_session_record',
				publishedRecord: {
					recordId: ids.latestPublishedRecordId,
					body: 'Published recap version two.'
				}
			});

			if (repository.database !== undefined) {
				const correctionRows = await repository.database.client.query<{
					source_published_record_id: string;
					source_version_number: number;
					source_published_at: string;
					source_published_by: string;
					supporting_transcript_snapshot_reference_id: string;
					active_revision_id: string;
					started_by: string;
				}>(
					`
						select
							source_published_record_id,
							source_version_number,
							source_published_at,
							source_published_by,
							supporting_transcript_snapshot_reference_id,
							active_revision_id,
							started_by
						from campaign_record_session_correction_drafts
					`
				);
				const correctionRevisionCount = await repository.database.client.query<{ count: string }>(
					`
						select count(*)::text as count
						from campaign_record_campaign_log_draft_revisions
						where origin = 'correction_started'
					`
				);
				const publishedRecords = await repository.database.client.query<{
					id: string;
					body: string;
				}>(
					`
						select id, body
						from campaign_record_published_session_records
						order by version_number
					`
				);
				const publishedSections = await repository.database.client.query<{
					record_id: string;
					description: string | null;
				}>(
					`
						select record_id, description
						from campaign_record_published_session_record_sections
						where section_key = 'recap'
						order by record_id
					`
				);

				expect(correctionRows.rows).toStrictEqual([
					{
						source_published_record_id: ids.latestPublishedRecordId,
						source_version_number: 2,
						source_published_at: '2026-06-13T18:20:00.000Z',
						source_published_by: ids.memberId,
						supporting_transcript_snapshot_reference_id: 'draft-transcript-session-001',
						active_revision_id: 'draft-campaign-log-revision-correction-002',
						started_by: ids.memberId
					}
				]);
				expect(correctionRevisionCount.rows).toStrictEqual([{ count: '1' }]);
				expect(publishedRecords.rows).toStrictEqual([
					{ id: 'published-session-record-001', body: 'Published recap version one.' },
					{ id: 'published-session-record-002', body: 'Published recap version two.' }
				]);
				expect(publishedSections.rows).toStrictEqual([
					{
						record_id: 'published-session-record-001',
						description: 'Published recap version one.'
					},
					{
						record_id: 'published-session-record-002',
						description: 'Published recap version two.'
					}
				]);
			}
		}
	);

	it.each(repositoryFactories)(
		'%s repository rejects stale source confirmation without creating correction rows',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids, 'two-published-versions');
			const service = createService(repository);

			const result = await service.startSessionCorrectionDraft({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				sourcePublishedRecordId: ids.olderPublishedRecordId
			});

			expect(result).toStrictEqual({
				ok: false,
				reason: 'source_published_record_changed',
				latestOfficialRecord: {
					recordId: ids.latestPublishedRecordId,
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					versionNumber: campaignRecordVersionNumber(2),
					title: 'Official record two',
					publishedAt: '2026-06-13T18:20:00.000Z',
					isOfficial: true
				}
			});
			expect(JSON.stringify(result)).not.toContain('Published recap version two.');

			if (repository.database !== undefined) {
				const correctionRows = await repository.database.client.query<{ count: string }>(
					`
						select count(*)::text as count
						from campaign_record_session_correction_drafts
					`
				);
				const correctionRevisionRows = await repository.database.client.query<{ count: string }>(
					`
						select count(*)::text as count
						from campaign_record_campaign_log_draft_revisions
						where origin = 'correction_started'
					`
				);
				expect(correctionRows.rows).toStrictEqual([{ count: '0' }]);
				expect(correctionRevisionRows.rows).toStrictEqual([{ count: '0' }]);
			}
		}
	);

	it.each(repositoryFactories)(
		'%s repository returns UI-safe unavailable states before correction creation',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const noOfficialRepository = await createRepository(ids, 'no-published-record');
			const incompleteRepository = await createRepository(ids, 'incomplete-published-snapshot');
			const noOfficialService = createService(noOfficialRepository);
			const incompleteService = createService(incompleteRepository);

			await expect(
				noOfficialService.readSessionCorrectionDraftReadiness({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toStrictEqual({
				ok: false,
				reason: 'no_published_session_record'
			});
			await expect(
				incompleteService.readSessionCorrectionDraftReadiness({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toStrictEqual({
				ok: false,
				reason: 'source_snapshot_unavailable'
			});
			await expect(
				incompleteService.startSessionCorrectionDraft({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					sourcePublishedRecordId: ids.olderPublishedRecordId
				})
			).resolves.toStrictEqual({
				ok: false,
				reason: 'source_snapshot_unavailable'
			});
		}
	);
});

type CorrectionRepository = SessionMaterialReader &
	LatestPublishedSessionRecordReader &
	DraftCampaignLogMaterialWriter &
	DraftCampaignLogRevisionRepository &
	SessionCorrectionDraftRepository;
type TestDatabase = ReturnType<typeof drizzle<typeof schema>>;
type TestIds = ReturnType<typeof testIds>;
type PublishedSeedMode =
	| 'two-published-versions'
	| 'no-published-record'
	| 'incomplete-published-snapshot';
type RepositoryFactoryResult = {
	reader: SessionMaterialReader;
	writer: DraftCampaignLogMaterialWriter;
	publishedRecords: LatestPublishedSessionRecordReader;
	revisions: DraftCampaignLogRevisionRepository;
	corrections: SessionCorrectionDraftRepository;
	database?: {
		client: PGlite;
		db: TestDatabase;
	};
};
type RepositoryFactory = readonly [
	string,
	(ids: TestIds, mode: PublishedSeedMode) => Promise<RepositoryFactoryResult>
];

const repositoryFactories: readonly RepositoryFactory[] = [
	[
		'Drizzle',
		async (ids, mode) => {
			const { client, db } = await createMigratedDatabase();
			await seedSession(db, ids);
			await seedRawAudioMaterial(db, ids);
			if (mode === 'two-published-versions') {
				await seedPublishedSnapshotRecord(db, ids, publishedVersionFor(ids, 1));
				await seedPublishedSnapshotRecord(db, ids, publishedVersionFor(ids, 2));
			}
			if (mode === 'incomplete-published-snapshot') {
				await seedLegacyPublishedRecord(db, ids);
			}
			const repository = new DrizzleCampaignSessionMaterialRepository(
				db
			) as unknown as CorrectionRepository;

			return {
				reader: repository,
				writer: repository,
				publishedRecords: repository,
				revisions: repository,
				corrections: repository,
				database: { client, db }
			};
		}
	],
	[
		'Fake',
		async (ids, mode) => {
			const publishedRecords =
				mode === 'two-published-versions'
					? [publishedVersionFor(ids, 1), publishedVersionFor(ids, 2)]
					: mode === 'incomplete-published-snapshot'
						? [legacyPublishedRecordFor(ids)]
						: [];
			const latestPublishedRecord = publishedRecords.toSorted(
				(left, right) => Number(right.versionNumber) - Number(left.versionNumber)
			)[0];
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
									durationSeconds: 5400
								}
							},
							...(latestPublishedRecord === undefined
								? []
								: [
										{
											materialType: 'published_session_record' as const,
											publishedRecord: latestPublishedRecord
										}
									])
						]
					}
				],
				publishedRecords
			) as unknown as CorrectionRepository;

			return {
				reader: repository,
				writer: repository,
				publishedRecords: repository,
				revisions: repository,
				corrections: repository
			};
		}
	]
];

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

function createService(
	repository: RepositoryFactoryResult,
	options: {
		draftRevisionIds?: ReturnType<typeof campaignLogDraftRevisionId>[];
	} = {}
) {
	const draftRevisionIds = [
		...(options.draftRevisionIds ?? [
			campaignLogDraftRevisionId('draft-campaign-log-revision-correction-001')
		])
	];

	return createCampaignRecordServiceApi({
		access: new AllowCampaignRecordAccessPort(),
		sessionMaterials: repository.reader,
		publishedRecords: repository.publishedRecords,
		draftCampaignLogRevisions: repository.revisions,
		sessionCorrectionDrafts: repository.corrections,
		ids: {
			nextSessionAudioUploadAttemptId: () => sessionAudioUploadAttemptId('upload-unused'),
			nextCampaignVocabularyHintId: () => campaignVocabularyHintId('vocabulary-hint-unused'),
			nextCampaignLogDraftRevisionId: () => draftRevisionIds.shift() ?? draftRevisionIds[0]!
		},
		clock: { now: () => '2026-06-14T18:35:00.000Z' }
	});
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

async function seedMutableDraft(
	writer: DraftCampaignLogMaterialWriter,
	ids: TestIds,
	recap: string
) {
	await writer.saveDraftCampaignLogMaterial({
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		campaignLog: campaignLog('Mutable draft', recap, 'Mutable event')
	});
}

async function seedPublishedSnapshotRecord(
	db: TestDatabase,
	ids: TestIds,
	record: PublishedSessionRecordVersion
) {
	await db
		.insert(schema.campaignRecordSessionMaterials)
		.values({
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			materialType: 'published_session_record'
		})
		.onConflictDoNothing();
	await db.insert(schema.campaignRecordPublishedSessionRecords).values({
		id: record.recordId,
		campaignId: record.campaignId,
		sessionId: record.sessionId,
		versionNumber: Number(record.versionNumber),
		title: record.title,
		body: record.body,
		publishedBy: record.publishedBy,
		sourceDraftRevisionId: record.sourceDraftRevisionId,
		supportingTranscriptSnapshotReferenceId: record.supportingTranscriptSnapshotReferenceId,
		schemaVersion: 'campaign_log.v1',
		language: 'fr',
		sourceTranscriptReferenceId: 'draft-transcript-session-001',
		isOfficial: true,
		uncertainties: [],
		publishedAt: record.publishedAt
	});
	await db.insert(schema.campaignRecordPublishedSessionRecordSections).values(
		campaignLogSectionRows({
			recordId: record.recordId,
			campaignLog: campaignLog(
				record.title,
				record.body,
				`Version ${Number(record.versionNumber)} event`
			)
		})
	);
	await db.insert(schema.campaignRecordPublishedSessionRecordSectionItems).values(
		campaignLogSectionItemRows({
			recordId: record.recordId,
			campaignLog: campaignLog(
				record.title,
				record.body,
				`Version ${Number(record.versionNumber)} event`
			)
		})
	);
}

async function seedLegacyPublishedRecord(db: TestDatabase, ids: TestIds) {
	await db.insert(schema.campaignRecordSessionMaterials).values({
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		materialType: 'published_session_record'
	});
	await db.insert(schema.campaignRecordPublishedSessionRecords).values({
		id: ids.olderPublishedRecordId,
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		versionNumber: 1,
		title: 'Legacy official record',
		body: 'Legacy official body.',
		publishedAt: '2026-06-06T19:30:00.000Z'
	});
}

function campaignLog(title: string, recap: string, keyEventTitle: string) {
	return draftCampaignLogMaterial({
		schemaVersion: 'campaign_log.v1',
		title,
		language: 'fr',
		updatedAt: '2026-06-13T18:20:00.000Z',
		sourceTranscriptReferenceId: 'draft-transcript-session-001',
		sections: {
			recap: {
				description: recap,
				confidence: 'high',
				sourceReferences: [{ transcriptSegmentId: 'segment-001' }]
			},
			keyEvents: [
				{
					title: keyEventTitle,
					description:
						keyEventTitle === 'Version 2 event'
							? 'The official second version event.'
							: 'The official first version event.',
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

function campaignLogSectionRows(input: {
	recordId: PublishedSessionRecordVersion['recordId'];
	campaignLog: ReturnType<typeof campaignLog>;
}) {
	return [
		{
			recordId: input.recordId,
			sectionKey: 'recap',
			sectionIndex: 0,
			title: input.campaignLog.sections.recap.title ?? null,
			description: input.campaignLog.sections.recap.description,
			confidence: input.campaignLog.sections.recap.confidence ?? null,
			sourceReferences: input.campaignLog.sections.recap.sourceReferences ?? []
		},
		{
			recordId: input.recordId,
			sectionKey: 'key_events',
			sectionIndex: 1,
			title: null,
			description: null,
			confidence: null,
			sourceReferences: []
		},
		...[
			'npcs_encountered',
			'locations_visited',
			'quest_updates',
			'loot_rewards',
			'character_moments',
			'unresolved_questions',
			'next_session_hooks'
		].map((sectionKey, sectionIndex) => ({
			recordId: input.recordId,
			sectionKey,
			sectionIndex: sectionIndex + 2,
			title: null,
			description: null,
			confidence: null,
			sourceReferences: []
		}))
	];
}

function campaignLogSectionItemRows(input: {
	recordId: PublishedSessionRecordVersion['recordId'];
	campaignLog: ReturnType<typeof campaignLog>;
}) {
	return input.campaignLog.sections.keyEvents.map((item, itemIndex) => ({
		recordId: input.recordId,
		sectionKey: 'key_events',
		itemIndex,
		title: item.title ?? null,
		name: item.name ?? null,
		description: item.description,
		involvedNames: item.involvedNames ?? [],
		confidence: item.confidence ?? null,
		sourceReferences: item.sourceReferences ?? []
	}));
}

function publishedVersionFor(ids: TestIds, version: 1 | 2): PublishedSessionRecordVersion {
	return {
		recordId: version === 1 ? ids.olderPublishedRecordId : ids.latestPublishedRecordId,
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		versionNumber: campaignRecordVersionNumber(version),
		title: version === 1 ? 'Official record one' : 'Official record two',
		body: version === 1 ? 'Published recap version one.' : 'Published recap version two.',
		publishedAt: version === 1 ? '2026-06-06T19:30:00.000Z' : '2026-06-13T18:20:00.000Z',
		publishedBy: ids.memberId,
		sourceDraftRevisionId: campaignLogDraftRevisionId(
			version === 1
				? 'draft-campaign-log-revision-published-001'
				: 'draft-campaign-log-revision-published-002'
		),
		supportingTranscriptSnapshotReferenceId: 'draft-transcript-session-001'
	};
}

function legacyPublishedRecordFor(ids: TestIds): PublishedSessionRecord {
	return {
		recordId: ids.olderPublishedRecordId,
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		versionNumber: campaignRecordVersionNumber(1),
		title: 'Legacy official record',
		body: 'Legacy official body.',
		publishedAt: '2026-06-06T19:30:00.000Z'
	};
}

function testIds() {
	return {
		memberId: authenticatedPersonId('person-member-001'),
		otherMemberId: authenticatedPersonId('person-member-002'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		olderPublishedRecordId: publishedSessionRecordId('published-session-record-001'),
		latestPublishedRecordId: publishedSessionRecordId('published-session-record-002')
	};
}
