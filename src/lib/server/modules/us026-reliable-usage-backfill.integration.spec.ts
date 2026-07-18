import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';

import * as schema from '$lib/server/db/schema';
import { applyPostgresMigrations, createPostgresDrizzleConnection } from '$lib/server/db/postgres';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { DrizzleReliableUsageBackfill } from '$lib/server/modules/session-processing/infra/reliable-usage-backfill-drizzle';

describe('US026-T001 reliable historical provider usage backfill', () => {
	it('source-marks reliable usage exactly once and exposes ambiguous reason counts', async () => {
		const { db } = await createMigratedDatabase();
		await seedHistoricalSource(db, {
			jobId: 'job-reliable',
			attemptId: 'queue-attempt-reliable',
			personId: 'person-reliable',
			costs: [7, 3],
			durations: [1_001, 999]
		});
		await seedHistoricalSource(db, {
			jobId: 'job-ambiguous',
			attemptId: 'queue-attempt-ambiguous',
			personId: 'person-ambiguous',
			costs: [null],
			durations: [2_000]
		});
		const backfill = new DrizzleReliableUsageBackfill(db, {
			now: () => '2026-07-18T20:00:00.000Z'
		});

		await expect(backfill.run({ currency: 'EUR', maxSources: 20 })).resolves.toStrictEqual({
			processedSources: 2,
			backfilledSources: 1,
			alreadyAccountedSources: 0,
			ambiguousSources: 1,
			remainingSources: 0
		});
		expect(await db.select().from(schema.sessionProcessingAllowanceUsage)).toEqual([
			expect.objectContaining({
				personId: 'person-reliable',
				jobId: 'job-reliable',
				step: 'transcription',
				outcome: 'succeeded',
				processedAudioSeconds: 2,
				costMinorUnits: 10,
				currency: 'EUR',
				occurredAt: '2026-06-08T12:00:02.000Z'
			})
		]);
		expect(await backfill.listAmbiguitySummary()).toStrictEqual([
			{ reason: 'missing_cost', sourceCount: 1 }
		]);

		await expect(backfill.run({ currency: 'EUR', maxSources: 20 })).resolves.toStrictEqual({
			processedSources: 0,
			backfilledSources: 0,
			alreadyAccountedSources: 0,
			ambiguousSources: 0,
			remainingSources: 0
		});
		expect(await db.select().from(schema.sessionProcessingAllowanceUsage)).toHaveLength(1);
		expect(
			await db.select().from(schema.sessionProcessingReliableUsageBackfillSources)
		).toHaveLength(2);
	});

	it('resumes bounded work without duplicating the source completed before interruption', async () => {
		const { db } = await createMigratedDatabase();
		await seedHistoricalSource(db, {
			jobId: 'job-first',
			attemptId: 'queue-attempt-first',
			personId: 'person-first',
			costs: [2],
			durations: [1_000]
		});
		await seedHistoricalSource(db, {
			jobId: 'job-second',
			attemptId: 'queue-attempt-second',
			personId: 'person-second',
			costs: [4],
			durations: [2_000]
		});
		const backfill = new DrizzleReliableUsageBackfill(db, {
			now: () => '2026-07-18T20:00:00.000Z'
		});

		await expect(backfill.run({ currency: 'EUR', maxSources: 1 })).resolves.toMatchObject({
			processedSources: 1,
			remainingSources: 1
		});
		await expect(backfill.run({ currency: 'EUR', maxSources: 1 })).resolves.toMatchObject({
			processedSources: 1,
			remainingSources: 0
		});
		expect(await db.select().from(schema.sessionProcessingAllowanceUsage)).toHaveLength(2);
		expect(
			await db.select().from(schema.sessionProcessingReliableUsageBackfillSources)
		).toHaveLength(2);
	});

	it('source-marks an already-accounted provider attempt without inserting duplicate usage', async () => {
		const { db } = await createMigratedDatabase();
		await seedHistoricalSource(db, {
			jobId: 'job-accounted',
			attemptId: 'queue-attempt-accounted',
			personId: 'person-accounted',
			costs: [5],
			durations: [3_000]
		});
		await seedExistingUsage(db, {
			jobId: 'job-accounted',
			providerAttemptKey: 'queue-attempt-accounted',
			personId: 'person-accounted'
		});
		const backfill = new DrizzleReliableUsageBackfill(db, {
			now: () => '2026-07-18T20:00:00.000Z'
		});

		await expect(backfill.run({ currency: 'EUR', maxSources: 20 })).resolves.toMatchObject({
			processedSources: 1,
			backfilledSources: 0,
			alreadyAccountedSources: 1,
			ambiguousSources: 0
		});
		expect(await db.select().from(schema.sessionProcessingAllowanceUsage)).toHaveLength(1);
		expect(await db.select().from(schema.sessionProcessingReliableUsageBackfillSources)).toEqual([
			expect.objectContaining({
				sourceAttemptKey: 'queue-attempt-accounted',
				classification: 'already_accounted',
				usageId: 'existing-usage'
			})
		]);
	});
});

const realPostgresUrl = process.env.US026_POSTGRES_TEST_URL;

describe.skipIf(realPostgresUrl === undefined)(
	'US026-T001 real PostgreSQL reliable usage backfill concurrency',
	() => {
		it('serializes independent runners and source-marks one usage exactly once', async () => {
			if (realPostgresUrl === undefined) throw new Error('US026_POSTGRES_TEST_URL is required.');
			const first = createPostgresDrizzleConnection(realPostgresUrl);
			const second = createPostgresDrizzleConnection(realPostgresUrl);
			try {
				await applyPostgresMigrations({
					pool: first.pool,
					migrationsDirectory: fileURLToPath(new URL('../db/migrations', import.meta.url))
				});
				await expect(
					applyPostgresMigrations({
						pool: first.pool,
						migrationsDirectory: fileURLToPath(new URL('../db/migrations', import.meta.url))
					})
				).resolves.toStrictEqual([]);
				await first.pool.query(`
					TRUNCATE TABLE
						session_processing_reliable_usage_backfill_sources,
						session_processing_allowance_usage,
						session_processing_allowance_attempts,
						session_processing_allowance_reservations,
						session_processing_allowance_user_scopes,
						session_processing_allowance_deployment_scopes,
						session_processing_activation_states,
						session_processing_audio_chunk_attempts,
						session_processing_audio_chunks,
						session_processing_campaign_log_generation_attempts,
						session_processing_queue_attempts,
						session_processing_queue_jobs
					CASCADE
				`);
				await seedHistoricalSource(first.db, {
					jobId: 'job-postgres-race',
					attemptId: 'queue-attempt-postgres-race',
					personId: 'person-postgres-race',
					costs: [6],
					durations: [4_000]
				});
				const firstBackfill = new DrizzleReliableUsageBackfill(first.db);
				const secondBackfill = new DrizzleReliableUsageBackfill(second.db);

				const results = await Promise.all([
					firstBackfill.run({ currency: 'EUR', maxSources: 20 }),
					secondBackfill.run({ currency: 'EUR', maxSources: 20 })
				]);
				expect(results.reduce((sum, result) => sum + result.processedSources, 0)).toBe(1);
				expect(await first.db.select().from(schema.sessionProcessingAllowanceUsage)).toHaveLength(
					1
				);
				expect(
					await first.db.select().from(schema.sessionProcessingReliableUsageBackfillSources)
				).toHaveLength(1);
			} finally {
				await Promise.all([first.close(), second.close()]);
			}
		});
	}
);

async function seedExistingUsage(
	db: Us001DrizzleDatabase,
	input: { jobId: string; providerAttemptKey: string; personId: string }
): Promise<void> {
	const campaignId = `campaign-${input.jobId}`;
	const sessionId = `session-${input.jobId}`;
	await db.insert(schema.sessionProcessingAllowanceDeploymentScopes).values({
		currency: 'EUR',
		createdAt: '2026-06-08T12:00:00.000Z'
	});
	await db.insert(schema.sessionProcessingAllowanceUserScopes).values({
		personId: input.personId,
		currency: 'EUR',
		createdAt: '2026-06-08T12:00:00.000Z'
	});
	await db.insert(schema.sessionProcessingAllowanceReservations).values({
		id: 'existing-reservation',
		idempotencyKey: 'existing-idempotency',
		personId: input.personId,
		campaignId,
		sessionId,
		jobId: input.jobId,
		attemptId: 'existing-attempt',
		step: 'transcription',
		requestedAudioSeconds: 3,
		requestedCostMinorUnits: 5,
		currency: 'EUR',
		status: 'reconciled',
		createdAt: '2026-06-08T12:00:00.000Z',
		updatedAt: '2026-06-08T12:00:01.000Z'
	});
	await db.insert(schema.sessionProcessingAllowanceAttempts).values({
		attemptId: 'existing-attempt',
		reservationId: 'existing-reservation',
		personId: input.personId,
		campaignId,
		sessionId,
		jobId: input.jobId,
		step: 'transcription',
		state: 'reconciled',
		providerAttemptKey: input.providerAttemptKey,
		providerDispatchStartedAt: '2026-06-08T12:00:00.000Z',
		createdAt: '2026-06-08T12:00:00.000Z',
		updatedAt: '2026-06-08T12:00:01.000Z'
	});
	await db.insert(schema.sessionProcessingAllowanceUsage).values({
		usageId: 'existing-usage',
		reservationId: 'existing-reservation',
		idempotencyKey: 'existing-idempotency',
		personId: input.personId,
		campaignId,
		sessionId,
		jobId: input.jobId,
		attemptId: 'existing-attempt',
		step: 'transcription',
		outcome: 'succeeded',
		processedAudioSeconds: 3,
		costMinorUnits: 5,
		currency: 'EUR',
		occurredAt: '2026-06-08T12:00:01.000Z',
		createdAt: '2026-06-08T12:00:01.000Z'
	});
}

async function seedHistoricalSource(
	db: Us001DrizzleDatabase,
	input: {
		jobId: string;
		attemptId: string;
		personId: string;
		costs: readonly (number | null)[];
		durations: readonly number[];
	}
): Promise<void> {
	const suffix = input.jobId;
	await db.insert(schema.sessionProcessingQueueJobs).values({
		jobId: input.jobId,
		campaignId: `campaign-${suffix}`,
		sessionId: `session-${suffix}`,
		state: 'completed',
		rawAudioJson: JSON.stringify({ referenceId: `raw-audio-${suffix}` }),
		vocabularyContextJson: '{}',
		attemptCount: 1,
		maxAttempts: 3,
		availableAt: '2026-06-08T11:59:00.000Z',
		createdAt: '2026-06-08T11:59:00.000Z',
		updatedAt: '2026-06-08T12:00:02.000Z',
		completedAt: '2026-06-08T12:00:02.000Z'
	});
	await db.insert(schema.sessionProcessingQueueAttempts).values({
		attemptId: input.attemptId,
		jobId: input.jobId,
		attemptNumber: 1,
		workerId: 'historical-worker',
		claimedAt: '2026-06-08T12:00:00.000Z',
		leaseExpiresAt: '2026-06-08T12:00:30.000Z',
		finishedAt: '2026-06-08T12:00:02.000Z',
		outcome: 'completed',
		createdAt: '2026-06-08T12:00:00.000Z'
	});
	await db.insert(schema.sessionProcessingActivationStates).values({
		campaignId: `campaign-${suffix}`,
		sessionId: `session-${suffix}`,
		personId: input.personId,
		jobId: input.jobId,
		attemptId: `activation-${suffix}`,
		idempotencyKey: `activation-key-${suffix}`,
		rawAudioReferenceId: `raw-audio-${suffix}`,
		state: 'processing_started',
		remainingAudioSeconds: 3_600,
		updatedAt: '2026-06-08T12:00:02.000Z'
	});

	for (let index = 0; index < input.costs.length; index += 1) {
		const chunkId = `chunk-${suffix}-${index}`;
		await db.insert(schema.sessionProcessingAudioChunks).values({
			chunkId,
			jobId: input.jobId,
			campaignId: `campaign-${suffix}`,
			sessionId: `session-${suffix}`,
			sourceRawAudioReferenceId: `raw-audio-${suffix}`,
			chunkIndex: index,
			requestStartMillis: 0,
			requestEndMillis: input.durations[index] ?? 0,
			coreStartMillis: 0,
			coreEndMillis: input.durations[index] ?? 0,
			leadingOverlapMillis: 0,
			trailingOverlapMillis: 0,
			durationMillis: input.durations[index] ?? 0,
			status: 'completed',
			attemptCount: 1,
			createdAt: '2026-06-08T12:00:00.000Z',
			updatedAt: '2026-06-08T12:00:02.000Z'
		});
		await db.insert(schema.sessionProcessingAudioChunkAttempts).values({
			attemptId: `${input.attemptId}-chunk-${index}-attempt-1`,
			jobId: input.jobId,
			chunkId,
			attemptNumber: 1,
			status: 'completed',
			providerName: 'mistral_voxtral',
			providerModel: 'voxtral-mini-2507',
			providerCorrelationId: `provider-${suffix}-${index}`,
			audioDurationMillis: input.durations[index] ?? 0,
			estimatedCostMinorUnits: input.costs[index] ?? null,
			costCurrency: 'EUR',
			startedAt: '2026-06-08T12:00:00.000Z',
			finishedAt: `2026-06-08T12:00:0${index + 1}.000Z`,
			createdAt: '2026-06-08T12:00:00.000Z'
		});
	}
}

async function createMigratedDatabase(): Promise<{ db: Us001DrizzleDatabase }> {
	const client = new PGlite();
	const db = drizzle(client, { schema });
	const migrationFiles = [
		'0001_us001_access_materials.sql',
		'0002_campaign_record_access_denial_events.sql',
		'0003_us002_uploads.sql',
		'0004_us003_vocabulary_hints.sql',
		'0005_us005_processing_status.sql',
		'0006_us006_draft_transcripts.sql',
		'0007_us007_draft_campaign_logs.sql',
		'0008_us013_campaign_log_draft_revisions.sql',
		'0009_us015_publication_snapshots.sql',
		'0010_us016_correction_drafts.sql',
		'0011_us017_corrected_publications.sql',
		'0012_us018_unpublished_session_deletions.sql',
		'0013_us019_abandoned_processing_state.sql',
		'0014_us019_abandoned_processing_columns.sql',
		'0015_us020_processing_queue.sql',
		'0016_us020_audio_chunks.sql',
		'0017_us020_audio_chunk_provider_metadata.sql',
		'0018_us020_campaign_log_generation_attempts.sql',
		'0019_us020_better_auth_identity.sql',
		'0020_us024_processing_allowance.sql',
		'0021_us024_retained_audio_activation.sql',
		'0022_us024_worker_attempt_accounting.sql',
		'0023_us025_operator_grants.sql',
		'0024_us025_processing_safety.sql',
		'0025_us023_upload_request_throttle.sql',
		'0026_us026_reliable_usage_backfill.sql',
		'0028_us027_provider_usage_metadata.sql'
	];

	for (const migrationFile of migrationFiles) {
		const migrationSql = await readFile(
			fileURLToPath(new URL(`../db/migrations/${migrationFile}`, import.meta.url)),
			'utf8'
		);
		await client.exec(migrationSql);
	}

	return { db };
}
