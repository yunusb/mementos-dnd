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
import type {
	DraftTranscriptMaterialWriter,
	DraftTranscriptSearchReader
} from '$lib/modules/campaign-record/core/spi';
import * as schema from '$lib/server/db/schema';
import { FakeCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/fake-session-material-repository';
import { DrizzleCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/repo-drizzle';

describe('US-009 transcript search persistence adapters', () => {
	it.each(repositoryFactories)(
		'%s repository searches structured transcript segments in session order',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const { search, writer } = await createRepository(ids);
			await seedTranscript(writer, ids);
			await seedAdjacentTranscript(writer, ids);

			await expect(
				search.searchDraftTranscript({
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					term: 'OLD BRIDGE'
				})
			).resolves.toStrictEqual({
				status: 'found',
				language: 'fr',
				updatedAt: '2026-06-13T18:00:00.000Z',
				speakerLabelState: 'best_effort',
				matches: [
					{
						segmentIndex: 0,
						text: 'We reached the old bridge before dawn.',
						startOffsetSeconds: 12,
						endOffsetSeconds: 18,
						speakerLabel: { kind: 'placeholder', label: 'Speaker 1' }
					},
					{
						segmentIndex: 2,
						text: 'The old bridge crosses the ravine.',
						startOffsetSeconds: 44,
						endOffsetSeconds: 49,
						speakerLabel: { kind: 'named', label: 'Clara' }
					}
				]
			});
		}
	);

	it.each(repositoryFactories)(
		'%s repository returns explicit no-match results with transcript metadata',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const { search, writer } = await createRepository(ids);
			await seedTranscript(writer, ids);

			await expect(
				search.searchDraftTranscript({
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					term: 'silver key'
				})
			).resolves.toStrictEqual({
				status: 'found',
				language: 'fr',
				updatedAt: '2026-06-13T18:00:00.000Z',
				speakerLabelState: 'best_effort',
				matches: []
			});
		}
	);

	it.each(repositoryFactories)(
		'%s repository preserves unavailable speaker-label state in search results',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const { search, writer } = await createRepository(ids);
			await writer.saveDraftTranscriptMaterial({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				transcript: draftTranscriptMaterial({
					language: 'fr',
					updatedAt: '2026-06-13T18:05:00.000Z',
					segments: [
						{
							startOffsetSeconds: 60,
							endOffsetSeconds: 66,
							text: 'The ravens circled above the road.'
						}
					]
				}).transcript
			});

			await expect(
				search.searchDraftTranscript({
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					term: 'ravens'
				})
			).resolves.toStrictEqual({
				status: 'found',
				language: 'fr',
				updatedAt: '2026-06-13T18:05:00.000Z',
				speakerLabelState: 'unavailable',
				matches: [
					{
						segmentIndex: 0,
						text: 'The ravens circled above the road.',
						startOffsetSeconds: 60,
						endOffsetSeconds: 66
					}
				]
			});
		}
	);

	it.each(repositoryFactories)(
		'%s repository distinguishes missing sessions from sessions without draft transcripts',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const { search } = await createRepository(ids);

			await expect(
				search.searchDraftTranscript({
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					term: 'bridge'
				})
			).resolves.toStrictEqual({ status: 'draft_transcript_unavailable' });

			await expect(
				search.searchDraftTranscript({
					campaignId: ids.campaignId,
					sessionId: campaignSessionId('missing-session'),
					term: 'bridge'
				})
			).resolves.toStrictEqual({ status: 'session_not_found' });
		}
	);

	it.each(repositoryFactories)(
		'%s repository treats draft transcripts without structured segments as unavailable',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const { search } = await createRepository(ids);

			await expect(
				search.searchDraftTranscript({
					campaignId: ids.campaignId,
					sessionId: ids.segmentlessSessionId,
					term: 'legacy'
				})
			).resolves.toStrictEqual({ status: 'draft_transcript_unavailable' });
		}
	);
});

type TestIds = ReturnType<typeof testIds>;
type TestDatabase = ReturnType<typeof drizzle<typeof schema>>;

const repositoryFactories: [
	string,
	(ids: TestIds) => Promise<{
		search: DraftTranscriptSearchReader;
		writer: DraftTranscriptMaterialWriter;
	}>
][] = [
	[
		'Drizzle',
		async (ids) => {
			const { db } = await createMigratedDatabase();
			await seedSession(db, ids.campaignId, ids.sessionId);
			await seedSession(db, ids.campaignId, ids.adjacentSessionId);
			await seedSession(db, ids.campaignId, ids.segmentlessSessionId);
			await seedSession(db, ids.adjacentCampaignId, ids.sessionId);
			await seedSegmentlessTranscript(db, ids);
			const repository = new DrizzleCampaignSessionMaterialRepository(db);

			return { search: repository, writer: repository };
		}
	],
	[
		'Fake',
		async (ids) => {
			const repository = new FakeCampaignSessionMaterialRepository([
				{
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					title: 'Session 1',
					materials: []
				},
				{
					campaignId: ids.campaignId,
					sessionId: ids.adjacentSessionId,
					title: 'Session 2',
					materials: []
				},
				{
					campaignId: ids.campaignId,
					sessionId: ids.segmentlessSessionId,
					title: 'Legacy Transcript Session',
					materials: [
						{
							materialType: 'draft_transcript',
							transcript: {
								content: 'Legacy transcript content without structured segments.',
								language: 'fr',
								updatedAt: '2026-06-13T18:20:00.000Z'
							}
						}
					]
				},
				{
					campaignId: ids.adjacentCampaignId,
					sessionId: ids.sessionId,
					title: 'Other Campaign Session',
					materials: []
				}
			]);

			return { search: repository, writer: repository };
		}
	]
];

async function seedTranscript(writer: DraftTranscriptMaterialWriter, ids: TestIds) {
	await writer.saveDraftTranscriptMaterial({
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		transcript: draftTranscriptMaterial({
			language: 'fr',
			updatedAt: '2026-06-13T18:00:00.000Z',
			sourceRawAudioReferenceId: 'raw-audio-001',
			segments: [
				{
					startOffsetSeconds: 12,
					endOffsetSeconds: 18,
					speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
					text: 'We reached the old bridge before dawn.'
				},
				{
					startOffsetSeconds: 19,
					endOffsetSeconds: 24,
					text: 'The ravens circled above the road.'
				},
				{
					startOffsetSeconds: 44,
					endOffsetSeconds: 49,
					speakerLabel: { kind: 'named', label: 'Clara' },
					text: 'The old bridge crosses the ravine.'
				}
			]
		}).transcript
	});
}

async function seedAdjacentTranscript(writer: DraftTranscriptMaterialWriter, ids: TestIds) {
	const transcript = draftTranscriptMaterial({
		language: 'fr',
		updatedAt: '2026-06-13T18:10:00.000Z',
		segments: [
			{
				text: 'The old bridge appears in a different session.'
			}
		]
	}).transcript;

	await writer.saveDraftTranscriptMaterial({
		campaignId: ids.campaignId,
		sessionId: ids.adjacentSessionId,
		transcript
	});
	await writer.saveDraftTranscriptMaterial({
		campaignId: ids.adjacentCampaignId,
		sessionId: ids.sessionId,
		transcript
	});
}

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

	return { db };
}

async function seedSession(
	db: TestDatabase,
	campaignIdValue: TestIds['campaignId'],
	sessionIdValue: TestIds['sessionId']
) {
	await db
		.insert(schema.campaignRecordCampaigns)
		.values({
			id: campaignIdValue,
			title: `Campaign ${String(campaignIdValue)}`
		})
		.onConflictDoNothing();
	await db.insert(schema.campaignRecordSessions).values({
		campaignId: campaignIdValue,
		id: sessionIdValue,
		title: `Session ${String(sessionIdValue)}`
	});
}

async function seedSegmentlessTranscript(db: TestDatabase, ids: TestIds) {
	await db.insert(schema.campaignRecordSessionMaterials).values({
		campaignId: ids.campaignId,
		sessionId: ids.segmentlessSessionId,
		materialType: 'draft_transcript',
		transcriptContent: 'Legacy transcript content without structured segments.',
		transcriptLanguage: 'fr',
		transcriptUpdatedAt: '2026-06-13T18:20:00.000Z'
	});
	await db.insert(schema.campaignRecordDraftTranscripts).values({
		campaignId: ids.campaignId,
		sessionId: ids.segmentlessSessionId,
		content: 'Legacy transcript content without structured segments.',
		language: 'fr',
		speakerLabelState: 'unavailable',
		updatedAt: '2026-06-13T18:20:00.000Z'
	});
}

function testIds() {
	return {
		campaignId: campaignId('campaign-m001'),
		adjacentCampaignId: campaignId('campaign-adjacent'),
		sessionId: campaignSessionId('session-001'),
		adjacentSessionId: campaignSessionId('session-002'),
		segmentlessSessionId: campaignSessionId('session-segmentless')
	};
}
