import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { drizzle } from 'drizzle-orm/pglite';

import {
	authenticatedPerson,
	type CampaignSessionSummary
} from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignVocabularyHintId,
	sessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import { createCampaignRecordServiceApi } from '$lib/modules/campaign-record/core/service';
import {
	emptyLatestPublishedSessionRecordReader,
	emptySessionMaterialReader,
	type CampaignRecordAccessDecision,
	type CampaignRecordAccessPort,
	type CampaignVocabularyHintsAuthorization,
	type CampaignVocabularyHintRepository,
	type VisibleCampaignSessionsAuthorization
} from '$lib/modules/campaign-record/core/spi';
import * as schema from '$lib/server/db/schema';
import { FakeCampaignVocabularyHintRepository } from '$lib/server/modules/campaign-record/infra/fake-vocabulary-hint-repository';
import { DrizzleCampaignVocabularyHintRepository } from '$lib/server/modules/campaign-record/infra/repo-vocabulary-hints-drizzle';

describe('US-003 vocabulary-hints persistence adapters', () => {
	it('applies US-003 migration with an explicit Campaign Record owned table', async () => {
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

		expect(tables.rows.map((row) => row.table_name)).toContain('campaign_record_vocabulary_hints');

		const columns = await client.query<{ column_name: string }>(
			`
				select column_name
				from information_schema.columns
				where table_schema = 'public'
					and table_name = 'campaign_record_vocabulary_hints'
				order by ordinal_position
			`
		);
		expect(columns.rows.map((row) => row.column_name)).toStrictEqual([
			'campaign_id',
			'id',
			'hint_text',
			'created_by',
			'created_at',
			'updated_by',
			'updated_at'
		]);
	});

	it.each(repositoryFactories)(
		'%s repository satisfies the vocabulary-hints SPI contract',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const { repository } = await createRepository(ids);

			await expect(
				repository.listCampaignVocabularyHints({ campaignId: ids.campaignId })
			).resolves.toStrictEqual([]);

			await repository.saveCampaignVocabularyHint({
				hintId: ids.secondHintId,
				campaignId: ids.campaignId,
				text: 'Barovie',
				createdBy: ids.memberId,
				createdAt: '2026-06-08T11:05:00.000Z',
				updatedBy: ids.memberId,
				updatedAt: '2026-06-08T11:05:00.000Z'
			});
			await repository.saveCampaignVocabularyHint({
				hintId: ids.firstHintId,
				campaignId: ids.campaignId,
				text: 'Strahd von Zarovich',
				createdBy: ids.memberId,
				createdAt: '2026-06-08T11:00:00.000Z',
				updatedBy: ids.memberId,
				updatedAt: '2026-06-08T11:00:00.000Z'
			});
			await repository.saveCampaignVocabularyHint({
				hintId: ids.otherCampaignHintId,
				campaignId: ids.otherCampaignId,
				text: 'Neverwinter',
				createdBy: ids.memberId,
				createdAt: '2026-06-08T11:01:00.000Z',
				updatedBy: ids.memberId,
				updatedAt: '2026-06-08T11:01:00.000Z'
			});

			await expect(
				repository.listCampaignVocabularyHints({ campaignId: ids.campaignId })
			).resolves.toStrictEqual([
				{
					hintId: ids.firstHintId,
					campaignId: ids.campaignId,
					text: 'Strahd von Zarovich',
					createdBy: ids.memberId,
					createdAt: '2026-06-08T11:00:00.000Z',
					updatedBy: ids.memberId,
					updatedAt: '2026-06-08T11:00:00.000Z'
				},
				{
					hintId: ids.secondHintId,
					campaignId: ids.campaignId,
					text: 'Barovie',
					createdBy: ids.memberId,
					createdAt: '2026-06-08T11:05:00.000Z',
					updatedBy: ids.memberId,
					updatedAt: '2026-06-08T11:05:00.000Z'
				}
			]);

			await repository.saveCampaignVocabularyHint({
				hintId: ids.firstHintId,
				campaignId: ids.campaignId,
				text: 'Comte Strahd von Zarovich',
				createdBy: ids.memberId,
				createdAt: '2026-06-08T11:00:00.000Z',
				updatedBy: ids.editorId,
				updatedAt: '2026-06-08T11:15:00.000Z'
			});

			await expect(
				repository.getCampaignVocabularyHint({
					campaignId: ids.campaignId,
					hintId: ids.firstHintId
				})
			).resolves.toStrictEqual({
				hintId: ids.firstHintId,
				campaignId: ids.campaignId,
				text: 'Comte Strahd von Zarovich',
				createdBy: ids.memberId,
				createdAt: '2026-06-08T11:00:00.000Z',
				updatedBy: ids.editorId,
				updatedAt: '2026-06-08T11:15:00.000Z'
			});
			await expect(
				repository.getCampaignVocabularyHint({
					campaignId: ids.otherCampaignId,
					hintId: ids.firstHintId
				})
			).resolves.toBeNull();

			await repository.deleteCampaignVocabularyHint({
				campaignId: ids.campaignId,
				hintId: ids.secondHintId
			});

			await expect(
				repository.listCampaignVocabularyHints({ campaignId: ids.campaignId })
			).resolves.toHaveLength(1);
			await expect(
				repository.getCampaignVocabularyHint({
					campaignId: ids.campaignId,
					hintId: ids.secondHintId
				})
			).resolves.toBeNull();
		}
	);

	it.each(repositoryFactories)(
		'%s repository works through Campaign Record core vocabulary-hints operations',
		async (_, createRepository) => {
			expect.hasAssertions();

			const ids = testIds();
			const { repository } = await createRepository(ids);
			const access = new AllowVocabularyHintsAccessPort();
			const service = createCampaignRecordServiceApi({
				access,
				sessionMaterials: emptySessionMaterialReader,
				publishedRecords: emptyLatestPublishedSessionRecordReader,
				vocabularyHints: repository,
				clock: { now: () => '2026-06-08T12:00:00.000Z' },
				ids: {
					nextSessionAudioUploadAttemptId: () => sessionAudioUploadAttemptId('upload-unused'),
					nextCampaignVocabularyHintId: createSequentialHintId(ids)
				}
			});

			await expect(
				service.listCampaignVocabularyHints({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId
				})
			).resolves.toStrictEqual({ ok: true, hints: [] });

			const added = await service.addCampaignVocabularyHint({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				text: '  Strahd von Zarovich  '
			});
			expect(added).toMatchObject({
				ok: true,
				hint: {
					hintId: ids.firstHintId,
					campaignId: ids.campaignId,
					text: 'Strahd von Zarovich',
					createdBy: ids.memberId,
					updatedBy: ids.memberId
				}
			});

			const edited = await service.editCampaignVocabularyHint({
				person: authenticatedPerson(ids.editorId),
				campaignId: ids.campaignId,
				hintId: ids.firstHintId,
				text: 'Comte Strahd von Zarovich'
			});
			expect(edited).toMatchObject({
				ok: true,
				hint: {
					hintId: ids.firstHintId,
					text: 'Comte Strahd von Zarovich',
					createdBy: ids.memberId,
					updatedBy: ids.editorId
				}
			});

			await expect(
				service.removeCampaignVocabularyHint({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					hintId: ids.firstHintId
				})
			).resolves.toStrictEqual({ ok: true, hintId: ids.firstHintId });
			await expect(
				service.listCampaignVocabularyHints({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId
				})
			).resolves.toStrictEqual({ ok: true, hints: [] });
			expect(access.hintChecks.map((check) => check.action)).toStrictEqual([
				'read',
				'maintain',
				'maintain',
				'maintain',
				'read'
			]);
		}
	);
});

const repositoryFactories: [
	string,
	(ids: ReturnType<typeof testIds>) => Promise<{ repository: CampaignVocabularyHintRepository }>
][] = [
	[
		'Drizzle',
		async (ids) => {
			const { db } = await createMigratedDatabase();
			await db.insert(schema.campaignRecordCampaigns).values([
				{ id: ids.campaignId, title: 'Curse of Strahd' },
				{ id: ids.otherCampaignId, title: 'Lost Mine of Phandelver' }
			]);

			return { repository: new DrizzleCampaignVocabularyHintRepository(db) };
		}
	],
	['Fake', async () => ({ repository: new FakeCampaignVocabularyHintRepository() })]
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

class AllowVocabularyHintsAccessPort implements CampaignRecordAccessPort {
	readonly hintChecks: CampaignVocabularyHintsAuthorization[] = [];

	async authorizeSessionRead(): Promise<CampaignRecordAccessDecision> {
		return { allowed: true, reason: 'campaign_member' };
	}

	async authorizeMaterialRead(): Promise<CampaignRecordAccessDecision> {
		return { allowed: true, reason: 'campaign_member' };
	}

	async authorizeCampaignVocabularyHints(
		query: CampaignVocabularyHintsAuthorization
	): Promise<CampaignRecordAccessDecision> {
		this.hintChecks.push(query);
		return { allowed: true, reason: 'campaign_member' };
	}

	async filterVisibleSessions(
		query: VisibleCampaignSessionsAuthorization
	): Promise<{ visibleSessions: CampaignSessionSummary[] }> {
		return { visibleSessions: [...query.sessions] };
	}
}

function createSequentialHintId(ids: ReturnType<typeof testIds>) {
	const hintIds = [ids.firstHintId, ids.secondHintId];
	let nextId = 0;

	return () => hintIds[nextId++] ?? campaignVocabularyHintId(`vocabulary-hint-${nextId}`);
}

function testIds() {
	return {
		memberId: authenticatedPersonId('person-member'),
		editorId: authenticatedPersonId('person-editor'),
		campaignId: campaignId('campaign-m001'),
		otherCampaignId: campaignId('campaign-other'),
		firstHintId: campaignVocabularyHintId('vocabulary-hint-001'),
		secondHintId: campaignVocabularyHintId('vocabulary-hint-002'),
		otherCampaignHintId: campaignVocabularyHintId('vocabulary-hint-other')
	};
}
