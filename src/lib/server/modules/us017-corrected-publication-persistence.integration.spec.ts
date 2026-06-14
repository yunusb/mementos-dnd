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
	DraftTranscriptMaterialWriter,
	LatestPublishedSessionRecordReader,
	SessionCorrectedPublicationRepository,
	SessionCorrectionDraftRepository,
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

describe('US-017 corrected publication persistence adapters', () => {
	it('applies US-017 migration with explicit corrected-publication source metadata', async () => {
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

		expect(columns.rows.map((row) => row.column_name)).toEqual(
			expect.arrayContaining([
				'correction_source_draft_revision_id',
				'correction_source_published_record_id'
			])
		);
	});

	it.each(repositoryFactories)(
		'%s repository publishes a saved correction draft as an append-only official version',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids);
			const service = createService(repository, {
				draftRevisionIds: [
					ids.startedCorrectionRevisionId,
					ids.savedCorrectionRevisionId,
					campaignLogDraftRevisionId('draft-campaign-log-revision-unused')
				],
				publishedRecordIds: [
					ids.correctedPublishedRecordId,
					publishedSessionRecordId('published-session-record-unused')
				]
			});
			await seedDraftTranscript(repository.writer, ids, '2026-06-14T17:00:00.000Z');
			await seedMutableDraft(repository.writer, ids, 'Mutable draft text that is not the source.');

			const started = await service.startSessionCorrectionDraft({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				sourcePublishedRecordId: ids.sourcePublishedRecordId
			});
			expect(started).toMatchObject({
				ok: true,
				status: 'started',
				correctionDraft: {
					draftRevision: { revisionId: ids.startedCorrectionRevisionId },
					sourceOfficialRecord: { recordId: ids.sourcePublishedRecordId }
				}
			});

			const savedCorrection = await service.saveCampaignLogDraftRevision({
				person: authenticatedPerson(ids.otherMemberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				baseRevisionId: ids.startedCorrectionRevisionId,
				campaignLog: campaignLog('Corrected official record', 'Corrected official recap.')
			});
			expect(savedCorrection).toMatchObject({
				ok: true,
				draftRevision: { revisionId: ids.savedCorrectionRevisionId, origin: 'member_saved' }
			});

			const published = await service.publishCorrectedSessionRecord({
				person: authenticatedPerson(ids.otherMemberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				sourceCorrectionDraftRevisionId: ids.savedCorrectionRevisionId,
				sourcePublishedRecordId: ids.sourcePublishedRecordId
			});

			expect(published).toStrictEqual({
				ok: true,
				record: {
					recordId: ids.correctedPublishedRecordId,
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					versionNumber: campaignRecordVersionNumber(3),
					title: 'Corrected official record',
					body: campaignLog('Corrected official record', 'Corrected official recap.').content,
					isOfficial: true,
					publishedAt: '2026-06-14T19:10:00.000Z',
					publishedBy: ids.otherMemberId,
					sourceDraftRevisionId: ids.savedCorrectionRevisionId,
					supportingTranscriptSnapshotReferenceId: 'draft-transcript-session-001',
					correctionSource: {
						correctionDraftRevisionId: ids.savedCorrectionRevisionId,
						sourceOfficialRecord: {
							recordId: ids.sourcePublishedRecordId,
							campaignId: ids.campaignId,
							sessionId: ids.sessionId,
							versionNumber: campaignRecordVersionNumber(2),
							title: 'Official record two',
							publishedAt: '2026-06-13T18:20:00.000Z',
							isOfficial: true
						}
					}
				}
			});

			await expect(
				service.readSessionCorrectedPublicationReadiness({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toStrictEqual({
				ok: false,
				reason: 'no_active_correction_draft'
			});
			await expect(
				service.publishCorrectedSessionRecord({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					sourceCorrectionDraftRevisionId: ids.savedCorrectionRevisionId,
					sourcePublishedRecordId: ids.sourcePublishedRecordId
				})
			).resolves.toStrictEqual({
				ok: false,
				reason: 'no_active_correction_draft'
			});

			const history = await service.readSessionRecordVersionHistory({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			});
			expect(history).toMatchObject({
				ok: true,
				history: {
					versions: [
						{
							recordId: ids.correctedPublishedRecordId,
							versionNumber: campaignRecordVersionNumber(3),
							body: campaignLog('Corrected official record', 'Corrected official recap.').content,
							current: true,
							correctionSource: {
								correctionDraftRevisionId: ids.savedCorrectionRevisionId,
								sourceOfficialRecord: {
									recordId: ids.sourcePublishedRecordId,
									versionNumber: campaignRecordVersionNumber(2)
								}
							}
						},
						{
							recordId: ids.sourcePublishedRecordId,
							versionNumber: campaignRecordVersionNumber(2),
							body: 'Published recap version two.',
							current: false
						},
						{
							recordId: ids.olderPublishedRecordId,
							versionNumber: campaignRecordVersionNumber(1),
							body: 'Published recap version one.',
							current: false
						}
					]
				}
			});
			expect(JSON.stringify(published)).not.toContain('Mutable draft text');
			expect(JSON.stringify(published)).not.toContain('raw-audio-session-001');

			if (repository.database !== undefined) {
				const rows = await repository.database.client.query<{
					id: string;
					version_number: number;
					body: string;
					correction_source_draft_revision_id: string | null;
					correction_source_published_record_id: string | null;
				}>(
					`
						select
							id,
							version_number,
							body,
							correction_source_draft_revision_id,
							correction_source_published_record_id
						from campaign_record_published_session_records
						order by version_number
					`
				);
				const correctionDraftRows = await repository.database.client.query<{ count: string }>(
					`
						select count(*)::text as count
						from campaign_record_session_correction_drafts
					`
				);
				const sections = await repository.database.client.query<{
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

				expect(rows.rows).toStrictEqual([
					{
						id: 'published-session-record-001',
						version_number: 1,
						body: 'Published recap version one.',
						correction_source_draft_revision_id: null,
						correction_source_published_record_id: null
					},
					{
						id: 'published-session-record-002',
						version_number: 2,
						body: 'Published recap version two.',
						correction_source_draft_revision_id: null,
						correction_source_published_record_id: null
					},
					{
						id: 'published-session-record-003',
						version_number: 3,
						body: campaignLog('Corrected official record', 'Corrected official recap.').content,
						correction_source_draft_revision_id: 'draft-campaign-log-revision-correction-002',
						correction_source_published_record_id: 'published-session-record-002'
					}
				]);
				expect(correctionDraftRows.rows).toStrictEqual([{ count: '0' }]);
				expect(sections.rows).toStrictEqual([
					{
						record_id: 'published-session-record-001',
						description: 'Published recap version one.'
					},
					{
						record_id: 'published-session-record-002',
						description: 'Published recap version two.'
					},
					{
						record_id: 'published-session-record-003',
						description: 'Corrected official recap.'
					}
				]);
			}
		}
	);

	it.each(repositoryFactories)(
		'%s repository rejects corrected publication after the source official record changed',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids);
			const service = createService(repository, {
				draftRevisionIds: [ids.startedCorrectionRevisionId, ids.savedCorrectionRevisionId],
				publishedRecordIds: [
					publishedSessionRecordId('published-session-record-003'),
					ids.correctedPublishedRecordId
				]
			});
			await seedDraftTranscript(repository.writer, ids, '2026-06-14T17:00:00.000Z');

			await service.startSessionCorrectionDraft({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				sourcePublishedRecordId: ids.sourcePublishedRecordId
			});
			await service.saveCampaignLogDraftRevision({
				person: authenticatedPerson(ids.otherMemberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				baseRevisionId: ids.startedCorrectionRevisionId,
				campaignLog: campaignLog('Corrected official record', 'Corrected official recap.')
			});
			await service.publishSessionRecord({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				sourceDraftRevisionId: ids.savedCorrectionRevisionId
			});

			const result = await service.publishCorrectedSessionRecord({
				person: authenticatedPerson(ids.otherMemberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				sourceCorrectionDraftRevisionId: ids.savedCorrectionRevisionId,
				sourcePublishedRecordId: ids.sourcePublishedRecordId
			});

			expect(result).toStrictEqual({
				ok: false,
				reason: 'source_published_record_changed',
				latestOfficialRecord: {
					recordId: publishedSessionRecordId('published-session-record-003'),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					versionNumber: campaignRecordVersionNumber(3),
					title: 'Corrected official record',
					publishedAt: '2026-06-14T19:10:00.000Z',
					isOfficial: true
				}
			});
			expect(JSON.stringify(result)).not.toContain('Corrected official recap.');

			if (repository.database !== undefined) {
				const correctedRows = await repository.database.client.query<{ count: string }>(
					`
						select count(*)::text as count
						from campaign_record_published_session_records
						where correction_source_published_record_id is not null
					`
				);
				const correctionDraftRows = await repository.database.client.query<{ count: string }>(
					`
						select count(*)::text as count
						from campaign_record_session_correction_drafts
					`
				);

				expect(correctedRows.rows).toStrictEqual([{ count: '0' }]);
				expect(correctionDraftRows.rows).toStrictEqual([{ count: '1' }]);
			}
		}
	);
});

type CorrectedPublicationRepository = SessionMaterialReader &
	LatestPublishedSessionRecordReader &
	DraftCampaignLogMaterialWriter &
	DraftTranscriptMaterialWriter &
	DraftCampaignLogRevisionRepository &
	SessionPublicationRepository &
	SessionCorrectionDraftRepository &
	SessionCorrectedPublicationRepository;
type TestDatabase = ReturnType<typeof drizzle<typeof schema>>;
type TestIds = ReturnType<typeof testIds>;
type RepositoryFactoryResult = {
	reader: SessionMaterialReader;
	writer: DraftCampaignLogMaterialWriter & DraftTranscriptMaterialWriter;
	publishedRecords: LatestPublishedSessionRecordReader;
	revisions: DraftCampaignLogRevisionRepository;
	publications: SessionPublicationRepository;
	corrections: SessionCorrectionDraftRepository;
	correctedPublications: SessionCorrectedPublicationRepository;
	database?: {
		client: PGlite;
		db: TestDatabase;
	};
};
type RepositoryFactory = readonly [string, (ids: TestIds) => Promise<RepositoryFactoryResult>];

const repositoryFactories: readonly RepositoryFactory[] = [
	[
		'Drizzle',
		async (ids) => {
			const { client, db } = await createMigratedDatabase();
			await seedSession(db, ids);
			await seedRawAudioMaterial(db, ids);
			await seedPublishedSnapshotRecord(db, ids, publishedVersionFor(ids, 1));
			await seedPublishedSnapshotRecord(db, ids, publishedVersionFor(ids, 2));
			const repository = new DrizzleCampaignSessionMaterialRepository(
				db
			) as unknown as CorrectedPublicationRepository;

			return {
				reader: repository,
				writer: repository,
				publishedRecords: repository,
				revisions: repository,
				publications: repository,
				corrections: repository,
				correctedPublications: repository,
				database: { client, db }
			};
		}
	],
	[
		'Fake',
		async (ids) => {
			const publishedRecords = [publishedVersionFor(ids, 1), publishedVersionFor(ids, 2)];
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
								materialType: 'draft_transcript',
								transcript: draftTranscriptMaterial({
									language: 'fr',
									updatedAt: '2026-06-14T17:00:00.000Z',
									sourceRawAudioReferenceId: 'raw-audio-session-001',
									segments: [
										{
											text: 'Stable transcript supporting the corrected record.',
											startOffsetSeconds: 12,
											endOffsetSeconds: 18,
											speakerLabel: { kind: 'placeholder', label: 'Speaker 1' }
										}
									]
								}).transcript
							},
							{
								materialType: 'published_session_record',
								publishedRecord: publishedRecords[1]!
							}
						]
					}
				],
				publishedRecords
			) as unknown as CorrectedPublicationRepository;

			return {
				reader: repository,
				writer: repository,
				publishedRecords: repository,
				revisions: repository,
				publications: repository,
				corrections: repository,
				correctedPublications: repository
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
		publishedRecordIds?: ReturnType<typeof publishedSessionRecordId>[];
	} = {}
) {
	const draftRevisionIds = [
		...(options.draftRevisionIds ?? [testIds().startedCorrectionRevisionId])
	];
	const publishedRecordIds = [
		...(options.publishedRecordIds ?? [testIds().correctedPublishedRecordId])
	];

	return createCampaignRecordServiceApi({
		access: new AllowCampaignRecordAccessPort(),
		sessionMaterials: repository.reader,
		publishedRecords: repository.publishedRecords,
		draftCampaignLogRevisions: repository.revisions,
		sessionPublications: repository.publications,
		sessionCorrectionDrafts: repository.corrections,
		sessionCorrectedPublications: repository.correctedPublications,
		ids: {
			nextSessionAudioUploadAttemptId: () => sessionAudioUploadAttemptId('upload-unused'),
			nextCampaignVocabularyHintId: () => campaignVocabularyHintId('vocabulary-hint-unused'),
			nextCampaignLogDraftRevisionId: () => draftRevisionIds.shift() ?? draftRevisionIds[0]!,
			nextPublishedSessionRecordId: () => publishedRecordIds.shift() ?? publishedRecordIds[0]!
		},
		clock: { now: () => '2026-06-14T19:10:00.000Z' }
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
					text: 'Stable transcript supporting the corrected record.',
					startOffsetSeconds: 12,
					endOffsetSeconds: 18,
					speakerLabel: { kind: 'placeholder', label: 'Speaker 1' }
				}
			]
		}).transcript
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
		campaignLog: campaignLog('Mutable draft', recap)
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
			campaignLog: campaignLog(record.title, record.body)
		})
	);
	await db.insert(schema.campaignRecordPublishedSessionRecordSectionItems).values(
		campaignLogSectionItemRows({
			recordId: record.recordId,
			campaignLog: campaignLog(record.title, record.body)
		})
	);
}

function publishedVersionFor(ids: TestIds, version: 1 | 2): PublishedSessionRecordVersion {
	return {
		recordId: version === 1 ? ids.olderPublishedRecordId : ids.sourcePublishedRecordId,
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

function testIds() {
	return {
		memberId: authenticatedPersonId('person-member-001'),
		otherMemberId: authenticatedPersonId('person-member-002'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		olderPublishedRecordId: publishedSessionRecordId('published-session-record-001'),
		sourcePublishedRecordId: publishedSessionRecordId('published-session-record-002'),
		correctedPublishedRecordId: publishedSessionRecordId('published-session-record-003'),
		startedCorrectionRevisionId: campaignLogDraftRevisionId(
			'draft-campaign-log-revision-correction-001'
		),
		savedCorrectionRevisionId: campaignLogDraftRevisionId(
			'draft-campaign-log-revision-correction-002'
		)
	};
}

function campaignLog(title: string, recap: string) {
	return draftCampaignLogMaterial({
		schemaVersion: 'campaign_log.v1',
		title,
		language: 'fr',
		updatedAt: '2026-06-14T18:50:00.000Z',
		sourceTranscriptReferenceId: 'draft-transcript-session-001',
		sections: {
			recap: {
				description: recap,
				confidence: 'high',
				sourceReferences: [{ transcriptSegmentId: 'segment-001' }]
			},
			keyEvents: [
				{
					title: 'Corrected event',
					description: 'The corrected official event.',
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
