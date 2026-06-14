import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { drizzle } from 'drizzle-orm/pglite';

import {
	authenticatedPerson,
	draftTranscriptMaterial,
	type CampaignSessionSummary
} from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignSessionId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import { createCampaignRecordServiceApi } from '$lib/modules/campaign-record/core/service';
import type {
	CampaignMaterialReadAuthorization,
	CampaignRecordAccessDecision,
	CampaignRecordAccessPort,
	CampaignSessionReadAuthorization,
	DraftTranscriptCorrectionRepository,
	DraftTranscriptMaterialWriter,
	DraftTranscriptSearchReader,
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

describe('US-010 transcript correction persistence adapters', () => {
	it.each(repositoryFactories)(
		'%s repository saves corrected transcript text for later read and search',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids);
			const access = new AllowCampaignRecordAccessPort();
			await seedTranscript(repository.writer, ids);
			await seedAdjacentTranscript(repository.writer, ids);
			const service = createCampaignRecordServiceApi({
				access,
				sessionMaterials: repository.reader,
				publishedRecords: repository.publishedRecords,
				draftTranscriptCorrections: repository.corrections,
				draftTranscriptSearch: repository.search,
				clock: { now: () => '2026-06-14T11:00:00.000Z' }
			});

			await expect(
				service.correctDraftTranscriptText({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					correctedSegments: [
						{ text: 'Nous avons atteint le vieux pont avant l aube.' },
						{ text: 'Clara examine les runes sur le pilier.' }
					]
				})
			).resolves.toStrictEqual({
				ok: true,
				transcript: {
					content:
						'Nous avons atteint le vieux pont avant l aube.\nClara examine les runes sur le pilier.',
					language: 'fr',
					updatedAt: '2026-06-14T11:00:00.000Z',
					sourceRawAudioReferenceId: 'raw-audio-001',
					speakerLabelState: 'best_effort',
					segments: [
						{
							startOffsetSeconds: 12,
							endOffsetSeconds: 18,
							speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
							text: 'Nous avons atteint le vieux pont avant l aube.'
						},
						{
							startOffsetSeconds: 19,
							endOffsetSeconds: 24,
							speakerLabel: { kind: 'named', label: 'Clara' },
							text: 'Clara examine les runes sur le pilier.'
						}
					]
				}
			});
			expect(access.materialChecks).toStrictEqual([
				{
					person: authenticatedPerson(ids.memberId),
					material: {
						campaignId: ids.campaignId,
						sessionId: ids.sessionId,
						materialType: 'draft_transcript'
					},
					action: 'read'
				}
			]);

			const session = await repository.reader.getSessionMaterials({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			});
			const transcript = session?.materials.find(
				(material) => material.materialType === 'draft_transcript'
			);
			expect(transcript).toMatchObject({
				materialType: 'draft_transcript',
				transcript: {
					content:
						'Nous avons atteint le vieux pont avant l aube.\nClara examine les runes sur le pilier.',
					language: 'fr',
					updatedAt: '2026-06-14T11:00:00.000Z',
					sourceRawAudioReferenceId: 'raw-audio-001',
					speakerLabelState: 'best_effort',
					segments: [
						{
							startOffsetSeconds: 12,
							endOffsetSeconds: 18,
							speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
							text: 'Nous avons atteint le vieux pont avant l aube.'
						},
						{
							startOffsetSeconds: 19,
							endOffsetSeconds: 24,
							speakerLabel: { kind: 'named', label: 'Clara' },
							text: 'Clara examine les runes sur le pilier.'
						}
					]
				}
			});

			await expect(
				repository.search.searchDraftTranscript({
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					term: 'runes'
				})
			).resolves.toMatchObject({
				status: 'found',
				matches: [
					{
						segmentIndex: 1,
						text: 'Clara examine les runes sur le pilier.',
						speakerLabel: { kind: 'named', label: 'Clara' }
					}
				]
			});
			await expect(
				repository.search.searchDraftTranscript({
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					term: 'checked'
				})
			).resolves.toMatchObject({
				status: 'found',
				matches: []
			});
			await expect(
				repository.reader.getSessionMaterials({
					campaignId: ids.campaignId,
					sessionId: ids.adjacentSessionId
				})
			).resolves.toMatchObject({
				materials: [
					{
						materialType: 'draft_transcript',
						transcript: {
							content: 'The old bridge appears in a different session.'
						}
					}
				]
			});
		}
	);

	it.each(repositoryFactories)(
		'%s repository preserves unavailable speaker-label state during correction',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids);
			await repository.writer.saveDraftTranscriptMaterial({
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
			const service = createCampaignRecordServiceApi({
				access: new AllowCampaignRecordAccessPort(),
				sessionMaterials: repository.reader,
				publishedRecords: repository.publishedRecords,
				draftTranscriptCorrections: repository.corrections,
				clock: { now: () => '2026-06-14T11:05:00.000Z' }
			});

			await expect(
				service.correctDraftTranscriptText({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					correctedSegments: [{ text: 'Les corbeaux tournaient au-dessus de la route.' }]
				})
			).resolves.toStrictEqual({
				ok: true,
				transcript: {
					content: 'Les corbeaux tournaient au-dessus de la route.',
					language: 'fr',
					updatedAt: '2026-06-14T11:05:00.000Z',
					sourceRawAudioReferenceId: undefined,
					speakerLabelState: 'unavailable',
					segments: [
						{
							startOffsetSeconds: 60,
							endOffsetSeconds: 66,
							text: 'Les corbeaux tournaient au-dessus de la route.'
						}
					]
				}
			});
		}
	);

	it.each(repositoryFactories)(
		'%s repository distinguishes missing sessions from sessions without structured draft transcripts',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const repository = await createRepository(ids);

			await expect(
				repository.corrections.getCurrentDraftTranscript({
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			).resolves.toStrictEqual({ status: 'draft_transcript_unavailable' });
			await expect(
				repository.corrections.getCurrentDraftTranscript({
					campaignId: ids.campaignId,
					sessionId: ids.segmentlessSessionId
				})
			).resolves.toStrictEqual({ status: 'draft_transcript_unavailable' });
			await expect(
				repository.corrections.getCurrentDraftTranscript({
					campaignId: ids.campaignId,
					sessionId: campaignSessionId('missing-session')
				})
			).resolves.toStrictEqual({ status: 'session_not_found' });
		}
	);
});

type TestIds = ReturnType<typeof testIds>;
type TestDatabase = ReturnType<typeof drizzle<typeof schema>>;

const repositoryFactories: [
	string,
	(ids: TestIds) => Promise<{
		reader: SessionMaterialReader;
		publishedRecords: LatestPublishedSessionRecordReader;
		writer: DraftTranscriptMaterialWriter;
		search: DraftTranscriptSearchReader;
		corrections: DraftTranscriptCorrectionRepository;
	}>
][] = [
	[
		'Drizzle',
		async (ids) => {
			const { db } = await createMigratedDatabase();
			await seedSession(db, ids.campaignId, ids.sessionId);
			await seedSession(db, ids.campaignId, ids.adjacentSessionId);
			await seedSession(db, ids.campaignId, ids.segmentlessSessionId);
			await seedSegmentlessTranscript(db, ids);
			const repository = new DrizzleCampaignSessionMaterialRepository(db);

			return {
				reader: repository,
				publishedRecords: repository,
				writer: repository,
				search: repository,
				corrections: repository
			};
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
				}
			]);

			return {
				reader: repository,
				publishedRecords: repository,
				writer: repository,
				search: repository,
				corrections: repository
			};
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
					speakerLabel: { kind: 'named', label: 'Clara' },
					text: 'I checked the runes on the pillar.'
				}
			]
		}).transcript
	});
}

async function seedAdjacentTranscript(writer: DraftTranscriptMaterialWriter, ids: TestIds) {
	await writer.saveDraftTranscriptMaterial({
		campaignId: ids.campaignId,
		sessionId: ids.adjacentSessionId,
		transcript: draftTranscriptMaterial({
			language: 'fr',
			updatedAt: '2026-06-13T18:10:00.000Z',
			segments: [
				{
					text: 'The old bridge appears in a different session.'
				}
			]
		}).transcript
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
		memberId: authenticatedPersonId('person-member-001'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		adjacentSessionId: campaignSessionId('session-002'),
		segmentlessSessionId: campaignSessionId('session-segmentless')
	};
}
