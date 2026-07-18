import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';

import {
	campaignId,
	campaignSessionId,
	processingAttemptId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import * as schema from '$lib/server/db/schema';
import { DrizzleCampaignLogGenerationAttemptRepository } from '$lib/server/modules/session-processing/infra/repo-campaign-log-generation-attempts-drizzle';

describe('US-020 campaign-log generation attempt persistence', () => {
	it('applies the campaign-log generation attempt migration', async () => {
		const { client } = await createMigratedDatabase();

		const tables = await client.query<{ table_name: string }>(
			`
				select table_name
				from information_schema.tables
				where table_schema = 'public'
					and table_name = 'session_processing_campaign_log_generation_attempts'
			`
		);

		expect(tables.rows.map((row) => row.table_name)).toStrictEqual([
			'session_processing_campaign_log_generation_attempts'
		]);
	});

	it('stores redacted provider IDs, usage cost facts, and failure classes', async () => {
		const { db } = await createMigratedDatabase();
		const repo = new DrizzleCampaignLogGenerationAttemptRepository(db);
		const jobId = processingJobId('processing-job-summary-001');

		await repo.recordCampaignLogGenerationAttempt({
			jobId,
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-001'),
			attemptId: processingAttemptId('processing-attempt-summary-001'),
			attemptNumber: 1,
			status: 'completed',
			providerName: 'mistral',
			providerModel: 'mistral-small-2603',
			providerCorrelationId: 'provider-correlation-summary-001',
			usage: {
				inputTokens: 1234,
				cachedInputTokens: 512,
				outputTokens: 456,
				totalTokens: 1690,
				estimatedCostMinorUnits: 1,
				currency: 'EUR'
			},
			startedAt: '2026-06-18T20:00:00.000Z',
			finishedAt: '2026-06-18T20:00:05.000Z'
		});
		await repo.recordCampaignLogGenerationAttempt({
			jobId,
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-001'),
			attemptId: processingAttemptId('processing-attempt-summary-002'),
			attemptNumber: 2,
			status: 'failed',
			providerName: 'mistral',
			providerModel: 'mistral-small-2603',
			providerCorrelationId: 'provider-correlation-summary-002',
			failureClass: 'invalid_structured_output',
			failureReason: 'redacted schema validation failure',
			startedAt: '2026-06-18T20:00:06.000Z',
			finishedAt: '2026-06-18T20:00:07.000Z'
		});
		await repo.recordCampaignLogGenerationAttempt({
			jobId,
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-001'),
			attemptId: processingAttemptId('processing-attempt-summary-001'),
			attemptNumber: 1,
			status: 'completed',
			providerName: 'mistral',
			providerModel: 'mistral-small-2603',
			providerCorrelationId: 'provider-correlation-summary-001',
			usage: {
				inputTokens: 1234,
				cachedInputTokens: 512,
				outputTokens: 456,
				totalTokens: 1690,
				estimatedCostMinorUnits: 1,
				currency: 'EUR'
			},
			startedAt: '2026-06-18T20:00:00.000Z',
			finishedAt: '2026-06-18T20:00:05.000Z'
		});

		const attempts = await repo.listCampaignLogGenerationAttempts(jobId);

		expect(attempts).toStrictEqual([
			expect.objectContaining({
				attemptId: processingAttemptId('processing-attempt-summary-001'),
				attemptNumber: 1,
				status: 'completed',
				providerName: 'mistral',
				providerModel: 'mistral-small-2603',
				providerCorrelationId: 'provider-correlation-summary-001',
				usage: {
					inputTokens: 1234,
					cachedInputTokens: 512,
					outputTokens: 456,
					totalTokens: 1690,
					estimatedCostMinorUnits: 1,
					currency: 'EUR'
				}
			}),
			expect.objectContaining({
				attemptId: processingAttemptId('processing-attempt-summary-002'),
				attemptNumber: 2,
				status: 'failed',
				failureClass: 'invalid_structured_output',
				failureReason: 'redacted schema validation failure',
				providerName: 'mistral',
				providerModel: 'mistral-small-2603',
				providerCorrelationId: 'provider-correlation-summary-002'
			})
		]);
		expect(JSON.stringify(attempts)).not.toContain('transcript content');
		expect(JSON.stringify(attempts)).not.toContain('generated campaign log');
		expect(JSON.stringify(attempts)).not.toContain('provider response');
	});
});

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
		'../db/migrations/0014_us019_abandoned_processing_columns.sql',
		'../db/migrations/0015_us020_processing_queue.sql',
		'../db/migrations/0016_us020_audio_chunks.sql',
		'../db/migrations/0017_us020_audio_chunk_provider_metadata.sql',
		'../db/migrations/0018_us020_campaign_log_generation_attempts.sql',
		'../db/migrations/0028_us027_provider_usage_metadata.sql'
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
