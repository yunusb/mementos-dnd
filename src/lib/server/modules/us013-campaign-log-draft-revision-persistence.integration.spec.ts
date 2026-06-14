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

describe('US-013 campaign-log draft revision persistence adapters', () => {
	it('applies US-013 migration with explicit Campaign Record draft revision tables', async () => {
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
				'campaign_record_campaign_log_draft_revisions',
				'campaign_record_campaign_log_draft_revision_sections',
				'campaign_record_campaign_log_draft_revision_section_items',
				'campaign_record_campaign_log_draft_latest_revisions'
			])
		);
	});

	it.each(repositoryFactories)(
		'%s repository reads a current generated campaign log as the initial latest draft revision',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids);
			await seedDraftCampaignLog(repository.writer, ids, 'The party crossed the old bridge.');
			const service = createCampaignRecordServiceApi({
				access: new AllowCampaignRecordAccessPort(),
				sessionMaterials: repository.reader,
				publishedRecords: repository.publishedRecords,
				draftCampaignLogRevisions: repository.revisions
			});

			const result = await service.readLatestCampaignLogDraftRevision({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			});

			expect(result).toMatchObject({
				ok: true,
				draftRevision: {
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					revisionId: initialRevisionId(ids),
					origin: 'generated',
					createdAt: '2026-06-12T16:00:00.000Z',
					campaignLog: {
						sections: {
							recap: {
								description: 'The party crossed the old bridge.'
							}
						}
					}
				},
				revisionHistory: [
					{
						campaignId: ids.campaignId,
						sessionId: ids.sessionId,
						revisionId: initialRevisionId(ids),
						origin: 'generated',
						createdAt: '2026-06-12T16:00:00.000Z'
					}
				]
			});
		}
	);

	it.each(repositoryFactories)(
		'%s repository saves a new revision, advances latest, and keeps published records stable',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids);
			await seedDraftCampaignLog(repository.writer, ids, 'The party crossed the old bridge.');
			const service = createCampaignRecordServiceApi({
				access: new AllowCampaignRecordAccessPort(),
				sessionMaterials: repository.reader,
				publishedRecords: repository.publishedRecords,
				draftCampaignLogRevisions: repository.revisions,
				ids: fixedIdPort(),
				clock: { now: () => '2026-06-14T12:00:00.000Z' }
			});

			await expect(
				service.saveCampaignLogDraftRevision({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					baseRevisionId: initialRevisionId(ids),
					campaignLog: campaignLog('Corrected latest draft for the table.')
				})
			).resolves.toStrictEqual({
				ok: true,
				draftRevision: {
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002'),
					origin: 'member_saved',
					createdBy: ids.memberId,
					createdAt: '2026-06-14T12:00:00.000Z',
					campaignLog: campaignLog('Corrected latest draft for the table.')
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
					{
						campaignId: ids.campaignId,
						sessionId: ids.sessionId,
						revisionId: initialRevisionId(ids),
						origin: 'generated',
						createdAt: '2026-06-12T16:00:00.000Z'
					}
				]
			});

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
					campaignLog: {
						sections: {
							recap: {
								description: 'Corrected latest draft for the table.'
							}
						}
					}
				}
			});

			const session = await repository.reader.getSessionMaterials(ids);
			const draftMaterial = session?.materials.find(
				(material) => material.materialType === 'draft_campaign_log'
			);
			expect(draftMaterial).toMatchObject({
				materialType: 'draft_campaign_log',
				campaignLog: {
					sections: {
						recap: {
							description: 'Corrected latest draft for the table.'
						}
					}
				}
			});

			await seedDraftCampaignLog(
				repository.writer,
				ids,
				'Stale compatibility row that must not hide the saved revision.'
			);
			const sessionAfterCompatibilityWrite = await repository.reader.getSessionMaterials(ids);
			const visibleDraftMaterial = sessionAfterCompatibilityWrite?.materials.find(
				(material) => material.materialType === 'draft_campaign_log'
			);
			expect(visibleDraftMaterial).toMatchObject({
				materialType: 'draft_campaign_log',
				campaignLog: {
					sections: {
						recap: {
							description: 'Corrected latest draft for the table.'
						}
					}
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
					recordId: publishedSessionRecordId('published-session-record-001'),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					versionNumber: campaignRecordVersionNumber(1),
					title: 'Official session record',
					publishedAt: '2026-06-06T19:30:00.000Z',
					isOfficial: true
				}
			});
		}
	);

	it.each(repositoryFactories)(
		'%s repository rejects stale base revisions without advancing latest',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids);
			await seedDraftCampaignLog(repository.writer, ids, 'The party crossed the old bridge.');
			await seedDraftTranscript(repository.writer, ids);
			const service = createCampaignRecordServiceApi({
				access: new AllowCampaignRecordAccessPort(),
				sessionMaterials: repository.reader,
				publishedRecords: repository.publishedRecords,
				draftCampaignLogRevisions: repository.revisions,
				ids: fixedIdPort(),
				clock: { now: () => '2026-06-14T12:00:00.000Z' }
			});

			await service.saveCampaignLogDraftRevision({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				baseRevisionId: initialRevisionId(ids),
				campaignLog: campaignLog('First saved correction.')
			});

			const staleResult = await service.saveCampaignLogDraftRevision({
				person: authenticatedPerson(ids.otherMemberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				baseRevisionId: initialRevisionId(ids),
				campaignLog: campaignLog('Secret stale edit that should not be saved.')
			});

			expect(staleResult).toStrictEqual({
				ok: false,
				reason: 'stale_draft_revision',
				latestRevision: {
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002'),
					origin: 'member_saved',
					createdBy: ids.memberId,
					createdAt: '2026-06-14T12:00:00.000Z'
				}
			});
			expect(JSON.stringify(staleResult)).not.toContain('Secret stale edit');

			const latestAfterStale = await service.readLatestCampaignLogDraftRevision({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			});
			expect(latestAfterStale).toMatchObject({
				ok: true,
				draftRevision: {
					revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002'),
					campaignLog: {
						sections: {
							recap: {
								description: 'First saved correction.'
							}
						}
					}
				}
			});
			if (latestAfterStale.ok) {
				expect(latestAfterStale.revisionHistory).toStrictEqual([
					{
						campaignId: ids.campaignId,
						sessionId: ids.sessionId,
						revisionId: campaignLogDraftRevisionId('draft-campaign-log-revision-002'),
						origin: 'member_saved',
						createdBy: ids.memberId,
						createdAt: '2026-06-14T12:00:00.000Z'
					},
					{
						campaignId: ids.campaignId,
						sessionId: ids.sessionId,
						revisionId: initialRevisionId(ids),
						origin: 'generated',
						createdAt: '2026-06-12T16:00:00.000Z'
					}
				]);
				expect(JSON.stringify(latestAfterStale)).not.toContain('Secret stale edit');
			}

			const sessionAfterStale = await repository.reader.getSessionMaterials(ids);
			const materialsAfterStale = sessionAfterStale?.materials ?? [];
			expect(
				materialsAfterStale.find((material) => material.materialType === 'raw_audio')
			).toMatchObject({
				materialType: 'raw_audio',
				rawAudio: {
					referenceId: 'raw-audio-session-001',
					fileName: 'session-001.webm',
					contentType: 'audio/webm',
					durationSeconds: 5400
				}
			});
			expect(
				materialsAfterStale.find((material) => material.materialType === 'draft_transcript')
			).toMatchObject({
				materialType: 'draft_transcript',
				transcript: {
					content: 'Stable transcript supporting the draft campaign log.',
					sourceRawAudioReferenceId: 'raw-audio-session-001'
				}
			});
			expect(
				materialsAfterStale.find((material) => material.materialType === 'draft_campaign_log')
			).toMatchObject({
				materialType: 'draft_campaign_log',
				campaignLog: {
					sections: {
						recap: {
							description: 'First saved correction.'
						}
					}
				}
			});
			expect(
				materialsAfterStale.find((material) => material.materialType === 'published_session_record')
			).toMatchObject({
				materialType: 'published_session_record',
				publishedRecord: {
					recordId: publishedSessionRecordId('published-session-record-001'),
					body: 'Stable official record.'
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
					recordId: publishedSessionRecordId('published-session-record-001'),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					versionNumber: campaignRecordVersionNumber(1),
					title: 'Official session record',
					publishedAt: '2026-06-06T19:30:00.000Z',
					isOfficial: true
				}
			});
		}
	);
});

type RevisionRepository = SessionMaterialReader &
	LatestPublishedSessionRecordReader &
	DraftCampaignLogMaterialWriter &
	DraftTranscriptMaterialWriter &
	DraftCampaignLogRevisionRepository;
type TestDatabase = ReturnType<typeof drizzle<typeof schema>>;
type TestIds = ReturnType<typeof testIds>;
type RepositoryFactoryResult = {
	reader: SessionMaterialReader;
	writer: DraftCampaignLogMaterialWriter & DraftTranscriptMaterialWriter;
	publishedRecords: LatestPublishedSessionRecordReader;
	revisions: DraftCampaignLogRevisionRepository;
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
			const repository: RevisionRepository = new DrizzleCampaignSessionMaterialRepository(db);

			return {
				reader: repository,
				writer: repository,
				publishedRecords: repository,
				revisions: repository
			};
		}
	],
	[
		'Fake',
		async (ids) => {
			const publishedRecord = publishedRecordFor(ids);
			const repository: RevisionRepository = new FakeCampaignSessionMaterialRepository(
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
			);

			return {
				reader: repository,
				writer: repository,
				publishedRecords: repository,
				revisions: repository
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

async function seedSession(db: TestDatabase, ids: ReturnType<typeof testIds>) {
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

async function seedRawAudioMaterial(db: TestDatabase, ids: ReturnType<typeof testIds>) {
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

async function seedPublishedRecord(db: TestDatabase, ids: ReturnType<typeof testIds>) {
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
	ids: ReturnType<typeof testIds>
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
	ids: ReturnType<typeof testIds>,
	recap: string
) {
	await writer.saveDraftCampaignLogMaterial({
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		campaignLog: campaignLog(recap)
	});
}

function publishedRecordFor(ids: ReturnType<typeof testIds>): PublishedSessionRecord {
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

function fixedIdPort() {
	return {
		nextSessionAudioUploadAttemptId: () => sessionAudioUploadAttemptId('upload-unused'),
		nextCampaignVocabularyHintId: () => campaignVocabularyHintId('vocabulary-hint-unused'),
		nextCampaignLogDraftRevisionId: () =>
			campaignLogDraftRevisionId('draft-campaign-log-revision-002')
	};
}

function initialRevisionId(ids: ReturnType<typeof testIds>) {
	return campaignLogDraftRevisionId(
		`draft-campaign-log-revision-generated-${ids.campaignId}-${ids.sessionId}`
	);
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
