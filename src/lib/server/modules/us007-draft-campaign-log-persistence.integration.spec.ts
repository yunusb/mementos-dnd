import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { drizzle } from 'drizzle-orm/pglite';

import {
	draftCampaignLogMaterial,
	type DraftCampaignLogSections
} from '$lib/modules/campaign-record/core/domain/entities';
import {
	campaignId,
	campaignSessionId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import { createCampaignRecordServiceApi } from '$lib/modules/campaign-record/core/service';
import {
	denyAllCampaignRecordSpi,
	type DraftCampaignLogMaterialWriter,
	type SessionMaterialReader
} from '$lib/modules/campaign-record/core/spi';
import * as schema from '$lib/server/db/schema';
import { FakeCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/fake-session-material-repository';
import { DrizzleCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/repo-drizzle';

describe('US-007 draft campaign-log persistence adapters', () => {
	it('applies US-007 migration with explicit Campaign Record campaign-log tables', async () => {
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
				'campaign_record_draft_campaign_logs',
				'campaign_record_draft_campaign_log_sections',
				'campaign_record_draft_campaign_log_section_items'
			])
		);

		const sectionColumns = await client.query<{ column_name: string }>(
			`
				select column_name
				from information_schema.columns
				where table_schema = 'public'
					and table_name = 'campaign_record_draft_campaign_log_sections'
				order by ordinal_position
			`
		);

		expect(sectionColumns.rows.map((row) => row.column_name)).toStrictEqual([
			'campaign_id',
			'session_id',
			'section_key',
			'section_index',
			'title',
			'description',
			'confidence',
			'source_references',
			'created_at'
		]);
	});

	it.each(repositoryFactories)(
		'%s repository stores structured campaign logs with all MVP sections',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const { reader, writer } = await createRepository(ids);
			const service = createCampaignRecordServiceApi({
				...denyAllCampaignRecordSpi,
				draftCampaignLogs: writer
			});
			const campaignLog = draftCampaignLogMaterial({
				schemaVersion: 'campaign_log.v1',
				title: 'The ambush at dawn',
				language: 'fr',
				updatedAt: '2026-06-12T16:00:00.000Z',
				sourceTranscriptReferenceId: 'transcript-draft-001',
				sections: campaignLogSections(),
				uncertainties: [
					{
						description: 'The transcript does not identify who sent the raven warning.',
						confidence: 'low',
						sourceReferences: [{ transcriptSegmentId: 'segment-003' }]
					}
				]
			}).campaignLog;

			await expect(
				service.storeDraftCampaignLog({
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					campaignLog
				})
			).resolves.toStrictEqual({ ok: true });

			const session = await reader.getSessionMaterials(ids);
			const material = session?.materials.find(
				(candidate) => candidate.materialType === 'draft_campaign_log'
			);

			expect(material).toMatchObject({
				materialType: 'draft_campaign_log',
				campaignLog: {
					title: 'The ambush at dawn',
					content: expect.stringContaining('Next-session hooks'),
					updatedAt: '2026-06-12T16:00:00.000Z',
					schemaVersion: 'campaign_log.v1',
					language: 'fr',
					sourceTranscriptReferenceId: 'transcript-draft-001',
					isOfficial: false,
					sections: {
						recap: {
							description: 'The party crossed the old bridge before dawn.',
							confidence: 'high',
							sourceReferences: [{ transcriptSegmentId: 'segment-001' }]
						},
						keyEvents: [
							{
								title: 'Ravens above the road',
								description: 'The ravens circled while the party approached the bridge.',
								confidence: 'medium',
								sourceReferences: [
									{
										transcriptSegmentId: 'segment-002',
										startOffsetSeconds: 12,
										endOffsetSeconds: 18
									}
								]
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
						lootRewards: [
							{
								title: 'Silver key',
								description: 'Recovered from the raven-marked satchel.',
								confidence: 'medium'
							}
						],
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
					uncertainties: [
						{
							description: 'The transcript does not identify who sent the raven warning.',
							confidence: 'low',
							sourceReferences: [{ transcriptSegmentId: 'segment-003' }]
						}
					]
				}
			});
		}
	);

	it.each(repositoryFactories)(
		'%s repository preserves explicit empty sections and overwrites duplicate drafts',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const { reader, writer } = await createRepository(ids);
			const service = createCampaignRecordServiceApi({
				...denyAllCampaignRecordSpi,
				draftCampaignLogs: writer
			});

			await service.storeDraftCampaignLog({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				campaignLog: draftCampaignLogMaterial({
					schemaVersion: 'campaign_log.v1',
					language: 'fr',
					sections: campaignLogSections(),
					uncertainties: []
				}).campaignLog
			});
			await service.storeDraftCampaignLog({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				campaignLog: draftCampaignLogMaterial({
					schemaVersion: 'campaign_log.v1',
					language: 'fr',
					updatedAt: '2026-06-12T17:00:00.000Z',
					sections: {
						...campaignLogSections(),
						lootRewards: []
					},
					uncertainties: [
						{
							description: 'Loot may have been discussed out of order.',
							confidence: 'low'
						}
					]
				}).campaignLog
			});

			const session = await reader.getSessionMaterials(ids);
			const material = session?.materials.find(
				(candidate) => candidate.materialType === 'draft_campaign_log'
			);

			expect(material).toMatchObject({
				materialType: 'draft_campaign_log',
				campaignLog: {
					updatedAt: '2026-06-12T17:00:00.000Z',
					sections: {
						lootRewards: []
					},
					uncertainties: [
						{
							description: 'Loot may have been discussed out of order.',
							confidence: 'low'
						}
					]
				}
			});
			expect(JSON.stringify(material)).not.toContain('Silver key');
		}
	);

	it('keeps legacy simple campaign-log material readable when no structured rows exist', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const { db } = await createMigratedDatabase();
		await seedSession(db, ids);
		await db.insert(schema.campaignRecordSessionMaterials).values({
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			materialType: 'draft_campaign_log',
			campaignLogTitle: 'The bridge',
			campaignLogContent: 'The party crossed the old bridge.',
			campaignLogUpdatedAt: '2026-06-06T19:00:00.000Z'
		});
		const repository = new DrizzleCampaignSessionMaterialRepository(db);

		const session = await repository.getSessionMaterials(ids);

		expect(session?.materials).toStrictEqual([
			{
				materialType: 'draft_campaign_log',
				campaignLog: {
					title: 'The bridge',
					content: 'The party crossed the old bridge.',
					updatedAt: '2026-06-06T19:00:00.000Z'
				}
			}
		]);
	});

	it('does not write campaign-log or transcript content into operational records', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const { client, db } = await createMigratedDatabase();
		await seedSession(db, ids);
		const repository = new DrizzleCampaignSessionMaterialRepository(db);
		const service = createCampaignRecordServiceApi({
			...denyAllCampaignRecordSpi,
			draftCampaignLogs: repository
		});

		await service.storeDraftCampaignLog({
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			campaignLog: draftCampaignLogMaterial({
				schemaVersion: 'campaign_log.v1',
				language: 'fr',
				sections: campaignLogSections(),
				uncertainties: [
					{
						description: 'The transcript does not identify who sent the raven warning.'
					}
				]
			}).campaignLog
		});

		const uploadOperationalRows = await client.query(
			`
				select * from campaign_record_upload_operational_records
			`
		);
		const accessDenialRows = await client.query(
			`
				select * from campaign_record_access_denial_events
			`
		);
		const serializedRows = JSON.stringify([
			...uploadOperationalRows.rows,
			...accessDenialRows.rows
		]);

		expect(serializedRows).not.toContain('The party crossed the old bridge');
		expect(serializedRows).not.toContain('The ravens circled');
		expect(serializedRows).not.toContain('transcript does not identify');
	});
});

type DraftCampaignLogRepository = SessionMaterialReader & DraftCampaignLogMaterialWriter;
type TestDatabase = ReturnType<typeof drizzle<typeof schema>>;

const repositoryFactories: [
	string,
	(ids: ReturnType<typeof testIds>) => Promise<{
		reader: SessionMaterialReader;
		writer: DraftCampaignLogMaterialWriter;
	}>
][] = [
	[
		'Drizzle',
		async (ids) => {
			const { db } = await createMigratedDatabase();
			await seedSession(db, ids);
			const repository = new DrizzleCampaignSessionMaterialRepository(db);

			return { reader: repository, writer: repository };
		}
	],
	[
		'Fake',
		async (ids) => {
			const repository: DraftCampaignLogRepository = new FakeCampaignSessionMaterialRepository([
				{
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					title: 'Session 1',
					materials: []
				}
			]);

			return { reader: repository, writer: repository };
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

function testIds() {
	return {
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
	};
}

function campaignLogSections(): DraftCampaignLogSections {
	return {
		recap: {
			description: 'The party crossed the old bridge before dawn.',
			confidence: 'high',
			sourceReferences: [{ transcriptSegmentId: 'segment-001' }]
		},
		keyEvents: [
			{
				title: 'Ravens above the road',
				description: 'The ravens circled while the party approached the bridge.',
				confidence: 'medium',
				sourceReferences: [
					{
						transcriptSegmentId: 'segment-002',
						startOffsetSeconds: 12,
						endOffsetSeconds: 18
					}
				]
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
		lootRewards: [
			{
				title: 'Silver key',
				description: 'Recovered from the raven-marked satchel.',
				confidence: 'medium'
			}
		],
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
	};
}
