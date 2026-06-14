import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { drizzle } from 'drizzle-orm/pglite';

import {
	authenticatedPerson,
	draftCampaignLogMaterial,
	draftTranscriptMaterial,
	type CampaignSessionSummary,
	type PublishedSessionRecord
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
	DraftTranscriptMaterialWriter,
	LatestPublishedSessionRecordReader,
	SessionMaterialReader,
	SessionPublicationRepository,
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

describe('US-015 publication persistence adapters', () => {
	it('applies US-015 migration with publication snapshot metadata', async () => {
		expect.hasAssertions();

		const { client } = await createMigratedDatabase();

		const columns = await client.query<{ column_name: string }>(
			`
				select column_name
				from information_schema.columns
				where table_schema = 'public'
				and table_name = 'campaign_record_published_session_records'
				order by column_name
			`
		);
		const tables = await client.query<{ table_name: string }>(
			`
				select table_name
				from information_schema.tables
				where table_schema = 'public'
				order by table_name
			`
		);

		expect(columns.rows.map((row) => row.column_name)).toEqual(
			expect.arrayContaining([
				'published_by',
				'source_draft_revision_id',
				'supporting_transcript_snapshot_reference_id',
				'schema_version',
				'language',
				'source_transcript_reference_id',
				'is_official',
				'uncertainties'
			])
		);
		expect(tables.rows.map((row) => row.table_name)).toEqual(
			expect.arrayContaining([
				'campaign_record_published_session_record_sections',
				'campaign_record_published_session_record_section_items'
			])
		);
	});

	it.each(repositoryFactories)(
		'%s repository reads publication readiness for the latest saved draft',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids);
			const service = createService(repository);
			await seedDraftTranscript(repository.writer, ids, '2026-06-12T15:30:00.000Z');
			await seedDraftCampaignLog(repository.writer, ids, 'Generated draft before review.');
			await saveDraftRevision(service, ids, 'Latest saved draft for publication.');

			await expect(
				service.readSessionPublicationReadiness({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toStrictEqual({
				ok: true,
				readiness: {
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					latestDraftRevision: {
						campaignId: ids.campaignId,
						sessionId: ids.sessionId,
						revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002'),
						origin: 'member_saved',
						createdBy: ids.memberId,
						createdAt: '2026-06-14T13:00:00.000Z'
					},
					latestOfficialRecord: {
						recordId: publishedSessionRecordId('published-session-record-001'),
						campaignId: ids.campaignId,
						sessionId: ids.sessionId,
						versionNumber: campaignRecordVersionNumber(1),
						title: 'Official session record',
						publishedAt: '2026-06-06T19:30:00.000Z',
						isOfficial: true
					},
					nextVersionNumber: campaignRecordVersionNumber(2),
					supportingTranscriptSnapshotReferenceId: transcriptSnapshotReferenceId(ids)
				}
			});
		}
	);

	it.each(repositoryFactories)(
		'%s repository publishes the confirmed saved draft as the next latest official version',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids);
			const service = createService(repository);
			await seedDraftTranscript(repository.writer, ids, '2026-06-12T15:30:00.000Z');
			await seedDraftCampaignLog(repository.writer, ids, 'Generated draft before review.');
			await saveDraftRevision(service, ids, 'Latest saved draft for publication.');

			const result = await service.publishSessionRecord({
				person: authenticatedPerson(ids.otherMemberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				sourceDraftRevisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002')
			});

			expect(result).toStrictEqual({
				ok: true,
				record: {
					recordId: publishedSessionRecordId('published-session-record-002'),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					versionNumber: campaignRecordVersionNumber(2),
					title: 'The bridge',
					body: campaignLog('Latest saved draft for publication.').content,
					isOfficial: true,
					publishedAt: '2026-06-14T13:00:00.000Z',
					publishedBy: ids.otherMemberId,
					sourceDraftRevisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002'),
					supportingTranscriptSnapshotReferenceId: transcriptSnapshotReferenceId(ids)
				}
			});

			await expect(
				service.readLatestPublishedSessionRecord({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toStrictEqual({
				ok: true,
				record: {
					recordId: publishedSessionRecordId('published-session-record-002'),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					versionNumber: campaignRecordVersionNumber(2),
					title: 'The bridge',
					publishedAt: '2026-06-14T13:00:00.000Z',
					isOfficial: true
				}
			});

			const materials = await repository.reader.getSessionMaterials(ids);
			expect(
				materials?.materials.find((material) => material.materialType === 'raw_audio')
			).toBeDefined();
			expect(
				materials?.materials.find(
					(material) => material.materialType === 'published_session_record'
				)
			).toMatchObject({
				materialType: 'published_session_record',
				publishedRecord: {
					recordId: publishedSessionRecordId('published-session-record-002'),
					body: campaignLog('Latest saved draft for publication.').content
				}
			});
			expect(JSON.stringify(result)).not.toContain('raw-audio-session-001');
			expect(JSON.stringify(result)).not.toContain('storageKey');
		}
	);

	it('Drizzle repository stores publication metadata and structured snapshot rows', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const { client, db } = await createMigratedDatabase();
		await seedSession(db, ids);
		await seedRawAudioMaterial(db, ids);
		await seedPublishedRecord(db, ids);
		const repository = new DrizzleCampaignSessionMaterialRepository(db) as PublicationRepository;
		const service = createService({
			reader: repository,
			writer: repository,
			publishedRecords: repository,
			revisions: repository,
			publications: repository
		});
		await seedDraftTranscript(repository, ids, '2026-06-12T15:30:00.000Z');
		await seedDraftCampaignLog(repository, ids, 'Generated draft before review.');
		await saveDraftRevision(service, ids, 'Latest saved draft for publication.');

		await service.publishSessionRecord({
			person: authenticatedPerson(ids.otherMemberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			sourceDraftRevisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002')
		});

		const records = await client.query<{
			id: string;
			published_by: string;
			source_draft_revision_id: string;
			supporting_transcript_snapshot_reference_id: string;
			schema_version: string;
			language: string;
			source_transcript_reference_id: string;
			is_official: boolean;
			uncertainties: string;
		}>(
			`
				select
					id,
					published_by,
					source_draft_revision_id,
					supporting_transcript_snapshot_reference_id,
					schema_version,
					language,
					source_transcript_reference_id,
					is_official,
					uncertainties::text
				from campaign_record_published_session_records
				where id = 'published-session-record-002'
			`
		);
		const sections = await client.query<{
			section_key: string;
			section_index: number;
			description: string | null;
			confidence: string | null;
			source_references: string;
		}>(
			`
				select
					section_key,
					section_index,
					description,
					confidence,
					source_references::text
				from campaign_record_published_session_record_sections
				where record_id = 'published-session-record-002'
				order by section_index
			`
		);
		const items = await client.query<{
			section_key: string;
			item_index: number;
			title: string | null;
			description: string;
			confidence: string | null;
		}>(
			`
				select section_key, item_index, title, description, confidence
				from campaign_record_published_session_record_section_items
				where record_id = 'published-session-record-002'
				order by section_key, item_index
			`
		);
		const publishedColumns = await client.query<{ column_name: string }>(
			`
				select column_name
				from information_schema.columns
				where table_schema = 'public'
				and table_name = 'campaign_record_published_session_records'
			`
		);

		expect(records.rows).toStrictEqual([
			{
				id: 'published-session-record-002',
				published_by: ids.otherMemberId,
				source_draft_revision_id: 'draft-campaign-log-revision-002',
				supporting_transcript_snapshot_reference_id: transcriptSnapshotReferenceId(ids),
				schema_version: 'campaign_log.v1',
				language: 'fr',
				source_transcript_reference_id: 'draft-transcript-001',
				is_official: true,
				uncertainties: '[]'
			}
		]);
		expect(sections.rows).toHaveLength(9);
		expect(sections.rows[0]).toStrictEqual({
			section_key: 'recap',
			section_index: 0,
			description: 'Latest saved draft for publication.',
			confidence: 'high',
			source_references: '[{"transcriptSegmentId": "segment-001"}]'
		});
		expect(items.rows).toContainEqual({
			section_key: 'key_events',
			item_index: 0,
			title: 'Old bridge crossing',
			description: 'The party crossed the old bridge before dawn.',
			confidence: 'medium'
		});
		expect(publishedColumns.rows.map((row) => row.column_name)).not.toEqual(
			expect.arrayContaining([
				'raw_audio_reference_id',
				'raw_audio_file_name',
				'raw_audio_content_type',
				'raw_audio_duration_seconds'
			])
		);
	});

	it.each(repositoryFactories)(
		'%s repository rejects changed source drafts without inserting a published version',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids);
			const service = createService(repository, {
				draftRevisionIds: [
					campaignLogDraftRevisionId('draft-campaign-log-revision-002'),
					campaignLogDraftRevisionId('draft-campaign-log-revision-003')
				]
			});
			await seedDraftTranscript(repository.writer, ids, '2026-06-12T15:30:00.000Z');
			await seedDraftCampaignLog(repository.writer, ids, 'Generated draft before review.');
			await saveDraftRevision(service, ids, 'First saved draft.');
			await saveDraftRevision(
				service,
				ids,
				'Newer saved draft that requires a fresh confirmation.',
				campaignLogDraftRevisionId('draft-campaign-log-revision-002')
			);

			const result = await service.publishSessionRecord({
				person: authenticatedPerson(ids.otherMemberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				sourceDraftRevisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002')
			});

			expect(result).toStrictEqual({
				ok: false,
				reason: 'source_draft_changed',
				latestDraftRevision: {
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-003'),
					origin: 'member_saved',
					createdBy: ids.memberId,
					createdAt: '2026-06-14T13:00:00.000Z'
				}
			});
			expect(JSON.stringify(result)).not.toContain('Newer saved draft');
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
		}
	);

	it.each(repositoryFactories)(
		'%s repository keeps a published snapshot stable after later draft and transcript edits',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids);
			const service = createService(repository, {
				draftRevisionIds: [
					campaignLogDraftRevisionId('draft-campaign-log-revision-002'),
					campaignLogDraftRevisionId('draft-campaign-log-revision-003')
				]
			});
			await seedDraftTranscript(repository.writer, ids, '2026-06-12T15:30:00.000Z');
			await seedDraftCampaignLog(repository.writer, ids, 'Generated draft before review.');
			await saveDraftRevision(service, ids, 'Published snapshot text.');
			await service.publishSessionRecord({
				person: authenticatedPerson(ids.otherMemberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				sourceDraftRevisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002')
			});
			await seedDraftTranscript(repository.writer, ids, '2026-06-14T14:00:00.000Z');
			await saveDraftRevision(
				service,
				ids,
				'Later draft text that must not mutate the published version.',
				campaignLogDraftRevisionId('draft-campaign-log-revision-002')
			);

			await expect(
				service.readLatestPublishedSessionRecord({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toStrictEqual({
				ok: true,
				record: {
					recordId: publishedSessionRecordId('published-session-record-002'),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					versionNumber: campaignRecordVersionNumber(2),
					title: 'The bridge',
					publishedAt: '2026-06-14T13:00:00.000Z',
					isOfficial: true
				}
			});
			const materials = await repository.reader.getSessionMaterials(ids);
			expect(
				materials?.materials.find(
					(material) => material.materialType === 'published_session_record'
				)
			).toMatchObject({
				materialType: 'published_session_record',
				publishedRecord: {
					body: campaignLog('Published snapshot text.').content
				}
			});
		}
	);

	it.each(repositoryFactories)(
		'%s repository rejects publication when supporting transcript state is unavailable',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids);
			const service = createService(repository);
			await seedDraftCampaignLog(repository.writer, ids, 'Generated draft before review.');
			await saveDraftRevision(service, ids, 'Latest saved draft without transcript.');

			await expect(
				service.publishSessionRecord({
					person: authenticatedPerson(ids.otherMemberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					sourceDraftRevisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002')
				})
			).resolves.toStrictEqual({
				ok: false,
				reason: 'supporting_transcript_unavailable'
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
		}
	);
});

type PublicationRepository = SessionMaterialReader &
	LatestPublishedSessionRecordReader &
	DraftCampaignLogMaterialWriter &
	DraftTranscriptMaterialWriter &
	DraftCampaignLogRevisionRepository &
	SessionPublicationRepository;
type TestDatabase = ReturnType<typeof drizzle<typeof schema>>;
type TestIds = ReturnType<typeof testIds>;
type RepositoryFactoryResult = {
	reader: SessionMaterialReader;
	writer: DraftCampaignLogMaterialWriter & DraftTranscriptMaterialWriter;
	publishedRecords: LatestPublishedSessionRecordReader;
	revisions: DraftCampaignLogRevisionRepository;
	publications: SessionPublicationRepository;
};
type RepositoryFactory = readonly [string, (ids: TestIds) => Promise<RepositoryFactoryResult>];

const repositoryFactories: readonly RepositoryFactory[] = [
	[
		'Drizzle',
		async (ids) => {
			const { db } = await createMigratedDatabase();
			await seedSession(db, ids);
			await seedRawAudioMaterial(db, ids);
			await seedPublishedRecord(db, ids);
			const repository = new DrizzleCampaignSessionMaterialRepository(db) as PublicationRepository;

			return {
				reader: repository,
				writer: repository,
				publishedRecords: repository,
				revisions: repository,
				publications: repository
			};
		}
	],
	[
		'Fake',
		async (ids) => {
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
									durationSeconds: 5400
								}
							},
							{
								materialType: 'published_session_record',
								publishedRecord
							}
						]
					}
				],
				[publishedRecord]
			) as PublicationRepository;

			return {
				reader: repository,
				writer: repository,
				publishedRecords: repository,
				revisions: repository,
				publications: repository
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
		...(options.draftRevisionIds ?? [campaignLogDraftRevisionId('draft-campaign-log-revision-002')])
	];

	return createCampaignRecordServiceApi({
		access: new AllowCampaignRecordAccessPort(),
		sessionMaterials: repository.reader,
		publishedRecords: repository.publishedRecords,
		draftCampaignLogRevisions: repository.revisions,
		sessionPublications: repository.publications,
		ids: {
			nextSessionAudioUploadAttemptId: () => sessionAudioUploadAttemptId('upload-unused'),
			nextCampaignVocabularyHintId: () => campaignVocabularyHintId('vocabulary-hint-unused'),
			nextCampaignLogDraftRevisionId: () => draftRevisionIds.shift() ?? draftRevisionIds[0]!,
			nextPublishedSessionRecordId: () => publishedSessionRecordId('published-session-record-002')
		},
		clock: { now: () => '2026-06-14T13:00:00.000Z' }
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
		publishedAt: '2026-06-06T19:30:00.000Z'
	});
}

async function seedDraftTranscript(
	writer: DraftTranscriptMaterialWriter,
	ids: TestIds,
	updatedAt: string
) {
	await writer.saveDraftTranscriptMaterial({
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		transcript: draftTranscriptMaterial({
			language: 'fr',
			updatedAt,
			sourceRawAudioReferenceId: 'raw-audio-session-001',
			segments: [
				{
					text: 'Stable transcript supporting the draft campaign log.',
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
	recap: string,
	baseRevisionId = initialRevisionId(ids)
) {
	const result = await service.saveCampaignLogDraftRevision({
		person: authenticatedPerson(ids.memberId),
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		baseRevisionId,
		campaignLog: campaignLog(recap)
	});
	expect(result.ok).toBe(true);
}

function publishedRecordFor(ids: TestIds): PublishedSessionRecord {
	return {
		recordId: publishedSessionRecordId('published-session-record-001'),
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		versionNumber: campaignRecordVersionNumber(1),
		title: 'Official session record',
		body: 'Stable official record.',
		publishedAt: '2026-06-06T19:30:00.000Z'
	};
}

function testIds() {
	return {
		memberId: authenticatedPersonId('person-member-001'),
		otherMemberId: authenticatedPersonId('person-member-002'),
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
