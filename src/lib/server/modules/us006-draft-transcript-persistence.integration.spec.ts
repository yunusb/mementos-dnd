import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { drizzle } from 'drizzle-orm/pglite';

import { draftTranscriptMaterial } from '$lib/modules/campaign-record/core/domain/entities';
import {
	campaignId,
	campaignSessionId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import { createCampaignRecordServiceApi } from '$lib/modules/campaign-record/core/service';
import {
	denyAllCampaignRecordSpi,
	type DraftTranscriptMaterialWriter,
	type SessionMaterialReader
} from '$lib/modules/campaign-record/core/spi';
import * as schema from '$lib/server/db/schema';
import { FakeCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/fake-session-material-repository';
import { DrizzleCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/repo-drizzle';

describe('US-006 draft transcript persistence adapters', () => {
	it('applies US-006 migration with explicit Campaign Record transcript tables', async () => {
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
				'campaign_record_draft_transcripts',
				'campaign_record_draft_transcript_segments'
			])
		);

		const segmentColumns = await client.query<{ column_name: string }>(
			`
				select column_name
				from information_schema.columns
				where table_schema = 'public'
					and table_name = 'campaign_record_draft_transcript_segments'
				order by ordinal_position
			`
		);

		expect(segmentColumns.rows.map((row) => row.column_name)).toStrictEqual([
			'campaign_id',
			'session_id',
			'segment_index',
			'segment_text',
			'start_offset_milliseconds',
			'end_offset_milliseconds',
			'speaker_label_kind',
			'speaker_label',
			'created_at'
		]);
	});

	it.each(repositoryFactories)(
		'%s repository stores named, placeholder, and unavailable speaker labels',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const { reader, writer } = await createRepository(ids);
			const service = createCampaignRecordServiceApi({
				...denyAllCampaignRecordSpi,
				draftTranscripts: writer
			});
			const labeledTranscript = draftTranscriptMaterial({
				language: 'fr',
				sourceRawAudioReferenceId: 'raw-audio-001',
				updatedAt: '2026-06-12T15:00:00.000Z',
				segments: [
					{
						startOffsetSeconds: 0,
						endOffsetSeconds: 4.5,
						speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
						text: 'We reached the old bridge before dawn.'
					},
					{
						startOffsetSeconds: 4.5,
						endOffsetSeconds: 8,
						speakerLabel: { kind: 'named', label: 'Clara' },
						text: 'I checked the runes on the pillar.'
					}
				]
			}).transcript;

			await expect(
				service.storeDraftTranscript({
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					transcript: labeledTranscript
				})
			).resolves.toStrictEqual({ ok: true });

			await expect(reader.getSessionMaterials(ids)).resolves.toMatchObject({
				materials: [
					{
						materialType: 'draft_transcript',
						transcript: {
							content: 'We reached the old bridge before dawn.\nI checked the runes on the pillar.',
							language: 'fr',
							updatedAt: '2026-06-12T15:00:00.000Z',
							sourceRawAudioReferenceId: 'raw-audio-001',
							speakerLabelState: 'best_effort',
							segments: [
								{
									startOffsetSeconds: 0,
									endOffsetSeconds: 4.5,
									speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
									text: 'We reached the old bridge before dawn.'
								},
								{
									startOffsetSeconds: 4.5,
									endOffsetSeconds: 8,
									speakerLabel: { kind: 'named', label: 'Clara' },
									text: 'I checked the runes on the pillar.'
								}
							]
						}
					}
				]
			});

			const unlabeledTranscript = draftTranscriptMaterial({
				language: 'fr',
				updatedAt: '2026-06-12T15:05:00.000Z',
				segments: [
					{
						startOffsetSeconds: 0,
						endOffsetSeconds: 3,
						text: 'The ravens circled above the road.'
					}
				]
			}).transcript;

			await service.storeDraftTranscript({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				transcript: unlabeledTranscript
			});

			const updated = await reader.getSessionMaterials(ids);
			const transcript = updated?.materials.find(
				(material) => material.materialType === 'draft_transcript'
			);

			expect(transcript).toMatchObject({
				materialType: 'draft_transcript',
				transcript: {
					content: 'The ravens circled above the road.',
					speakerLabelState: 'unavailable',
					segments: [
						{
							startOffsetSeconds: 0,
							endOffsetSeconds: 3,
							text: 'The ravens circled above the road.'
						}
					]
				}
			});
			expect(JSON.stringify(transcript)).not.toContain('Speaker 1');
			expect(JSON.stringify(transcript)).not.toContain('Clara');
		}
	);

	it('keeps legacy simple transcript material readable when no structured segments exist', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const { db } = await createMigratedDatabase();
		await seedSession(db, ids);
		await db.insert(schema.campaignRecordSessionMaterials).values({
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			materialType: 'draft_transcript',
			transcriptContent: 'A draft transcript for the table.',
			transcriptLanguage: 'fr',
			transcriptUpdatedAt: '2026-06-06T18:30:00.000Z'
		});
		const repository = new DrizzleCampaignSessionMaterialRepository(db);

		const session = await repository.getSessionMaterials(ids);

		expect(session?.materials).toStrictEqual([
			{
				materialType: 'draft_transcript',
				transcript: {
					content: 'A draft transcript for the table.',
					language: 'fr',
					updatedAt: '2026-06-06T18:30:00.000Z'
				}
			}
		]);
	});
});

type DraftTranscriptRepository = SessionMaterialReader & DraftTranscriptMaterialWriter;
type TestDatabase = ReturnType<typeof drizzle<typeof schema>>;

const repositoryFactories: [
	string,
	(ids: ReturnType<typeof testIds>) => Promise<{
		reader: SessionMaterialReader;
		writer: DraftTranscriptMaterialWriter;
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
			const repository: DraftTranscriptRepository = new FakeCampaignSessionMaterialRepository([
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
