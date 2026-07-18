import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';

import {
	planAudioChunks,
	resolveAudioChunkPolicy
} from '$lib/modules/session-processing/core/chunking';
import {
	campaignId,
	campaignSessionId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import * as schema from '$lib/server/db/schema';
import { DrizzleAudioChunkRepository } from '$lib/server/modules/session-processing/infra/repo-audio-chunks-drizzle';

describe('US-020 audio chunk metadata persistence', () => {
	it('applies the chunk metadata migration with Session Processing-owned tables', async () => {
		const { client } = await createMigratedDatabase();

		const tables = await client.query<{ table_name: string }>(
			`
				select table_name
				from information_schema.tables
				where table_schema = 'public'
					and table_name like 'session_processing_audio_chunk%'
				order by table_name
			`
		);

		expect(tables.rows.map((row) => row.table_name)).toStrictEqual([
			'session_processing_audio_chunk_attempts',
			'session_processing_audio_chunks'
		]);
	});

	it('stores chunk plan metadata, attempts, provider IDs, failure classes, and usage cost facts', async () => {
		const { db } = await createMigratedDatabase();
		const repo = new DrizzleAudioChunkRepository(db);
		const plan = longAudioPlan();

		await repo.saveAudioChunkPlan({
			plan,
			createdAt: '2026-06-18T10:00:00.000Z',
			artifactStorageKeys: {
				[plan.chunks[0].chunkId]:
					'private/session-processing/chunks/processing-job-001/chunk-0001.wav'
			}
		});
		await repo.recordAudioChunkAttempt({
			jobId: plan.jobId,
			chunkId: plan.chunks[0].chunkId,
			attemptId: 'chunk-attempt-001',
			attemptNumber: 1,
			status: 'completed',
			providerName: 'mistral_voxtral',
			providerModel: 'voxtral-mini-2602',
			providerCorrelationId: 'provider-correlation-001',
			startedAt: '2026-06-18T10:01:00.000Z',
			finishedAt: '2026-06-18T10:02:00.000Z',
			usage: {
				audioDurationSeconds: 4,
				inputTokens: 10,
				outputTokens: 12,
				totalTokens: 22,
				estimatedCostMinorUnits: 3,
				currency: 'EUR'
			}
		});
		await repo.recordAudioChunkAttempt({
			jobId: plan.jobId,
			chunkId: plan.chunks[1].chunkId,
			attemptId: 'chunk-attempt-002',
			attemptNumber: 1,
			status: 'failed',
			providerName: 'mistral_voxtral',
			providerModel: 'voxtral-mini-2602',
			providerCorrelationId: 'provider-correlation-002',
			failureClass: 'provider_timeout',
			failureReason: 'redacted timeout',
			startedAt: '2026-06-18T10:01:00.000Z',
			finishedAt: '2026-06-18T10:02:00.000Z'
		});

		const chunks = await repo.listAudioChunks(plan.jobId);
		const attempts = await repo.listAudioChunkAttempts(plan.jobId);

		expect(chunks).toStrictEqual([
			expect.objectContaining({
				chunkId: 'processing-job-001-chunk-0001',
				chunkIndex: 0,
				status: 'completed',
				attemptCount: 1,
				requestStartSeconds: 0,
				requestEndSeconds: 4,
				coreStartSeconds: 0,
				coreEndSeconds: 3.5,
				artifactStorageKey: 'private/session-processing/chunks/processing-job-001/chunk-0001.wav',
				providerName: 'mistral_voxtral',
				providerModel: 'voxtral-mini-2602',
				providerCorrelationId: 'provider-correlation-001',
				usage: {
					audioDurationSeconds: 4,
					inputTokens: 10,
					outputTokens: 12,
					totalTokens: 22,
					estimatedCostMinorUnits: 3,
					currency: 'EUR'
				}
			}),
			expect.objectContaining({
				chunkId: 'processing-job-001-chunk-0002',
				chunkIndex: 1,
				status: 'failed',
				attemptCount: 1,
				requestStartSeconds: 3,
				requestEndSeconds: 6,
				coreStartSeconds: 3.5,
				coreEndSeconds: 6,
				failureClass: 'provider_timeout',
				failureReason: 'redacted timeout',
				providerName: 'mistral_voxtral',
				providerModel: 'voxtral-mini-2602',
				providerCorrelationId: 'provider-correlation-002'
			})
		]);
		expect(attempts).toStrictEqual([
			expect.objectContaining({
				attemptId: 'chunk-attempt-001',
				chunkId: 'processing-job-001-chunk-0001',
				attemptNumber: 1,
				status: 'completed',
				providerName: 'mistral_voxtral',
				providerModel: 'voxtral-mini-2602',
				providerCorrelationId: 'provider-correlation-001'
			}),
			expect.objectContaining({
				attemptId: 'chunk-attempt-002',
				chunkId: 'processing-job-001-chunk-0002',
				attemptNumber: 1,
				status: 'failed',
				failureClass: 'provider_timeout',
				failureReason: 'redacted timeout',
				providerName: 'mistral_voxtral',
				providerModel: 'voxtral-mini-2602',
				providerCorrelationId: 'provider-correlation-002'
			})
		]);
		expect(JSON.stringify({ chunks, attempts })).not.toContain('transcript content');
		expect(JSON.stringify({ chunks, attempts })).not.toContain('provider response');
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

function longAudioPlan() {
	return planAudioChunks({
		jobId: processingJobId('processing-job-001'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		sourceRawAudioReferenceId: 'raw-audio-001',
		totalDurationSeconds: 6,
		policy: resolveAudioChunkPolicy({
			providerCapability: { maxRequestDurationSeconds: 4 },
			configuration: {
				targetChunkDurationSeconds: 4,
				overlapSeconds: 1,
				safetyMarginSeconds: 0,
				concurrency: 1
			}
		})
	});
}
