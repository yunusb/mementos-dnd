import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';

import {
	allowancePersonId,
	createProcessingAllowanceServiceApi,
	moneyMinorUnits,
	processedAudioSeconds,
	processingAllowanceIdempotencyKey,
	processingAllowancePolicy,
	processingAllowanceReservationId,
	processingUsageId,
	type ActivateRetainedAudioProcessingCommand
} from '$lib/modules/session-processing/core/api';
import {
	campaignId,
	campaignSessionId,
	processingAttemptId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import * as schema from '$lib/server/db/schema';
import { applyPostgresMigrations, createPostgresDrizzleConnection } from '$lib/server/db/postgres';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { DrizzleProcessingAllowanceRepository } from '$lib/server/modules/session-processing/infra/repo-allowance-drizzle';
import { DrizzleProcessingQueueRepository } from '$lib/server/modules/session-processing/infra/repo-processing-queue-drizzle';

describe('US024-T003 retained-audio activation persistence', () => {
	it('commits reservation, durable status, queue work, and activation state together', async () => {
		const { db } = await createMigratedDatabase();
		const clock = new MutableClock('2026-07-18T12:00:00.000Z');
		const service = activationService(db, clock);
		const command = activationCommand();

		await expect(service.activateRetainedAudioProcessing(command)).resolves.toMatchObject({
			status: 'processing_started',
			idempotentReplay: false
		});
		await expect(service.activateRetainedAudioProcessing(command)).resolves.toMatchObject({
			status: 'processing_started',
			idempotentReplay: true
		});

		expect(await db.select().from(schema.sessionProcessingAllowanceReservations)).toHaveLength(1);
		expect(await db.select().from(schema.sessionProcessingAllowanceAttempts)).toHaveLength(1);
		expect(await db.select().from(schema.sessionProcessingJobs)).toStrictEqual([
			expect.objectContaining({
				id: command.jobId,
				status: 'transcribing',
				currentStep: 'transcription'
			})
		]);
		expect(await db.select().from(schema.sessionProcessingQueueJobs)).toStrictEqual([
			expect.objectContaining({
				jobId: command.jobId,
				state: 'queued',
				attemptCount: 0,
				maxAttempts: 3
			})
		]);
		expect(await db.select().from(schema.sessionProcessingActivationStates)).toStrictEqual([
			expect.objectContaining({
				campaignId: command.campaignId,
				sessionId: command.sessionId,
				state: 'processing_started',
				rawAudioReferenceId: command.rawAudio.referenceId
			})
		]);
	});

	it('persists denial, then starts from the same retained audio after rolling renewal', async () => {
		const { db } = await createMigratedDatabase();
		const clock = new MutableClock('2026-07-18T12:00:00.000Z');
		const repository = new DrizzleProcessingAllowanceRepository(db);
		const service = createProcessingAllowanceServiceApi({
			ledger: repository,
			retainedAudioLifecycle: repository,
			policy: policy(),
			clock
		});
		const prior = priorUsageCommand();
		await service.reserveProcessingAllowance(prior);
		await service.reconcileProcessingAllowance({
			personId: prior.personId,
			idempotencyKey: prior.idempotencyKey,
			usageId: processingUsageId('usage-prior'),
			outcome: 'succeeded',
			processedAudioSeconds: processedAudioSeconds(3_300),
			costMinorUnits: moneyMinorUnits(100),
			currency: 'EUR',
			occurredAt: '2026-07-17T12:00:00.000Z'
		});
		const command = activationCommand({
			rawAudio: { ...activationCommand().rawAudio, durationSeconds: 600 }
		});

		await expect(service.activateRetainedAudioProcessing(command)).resolves.toStrictEqual({
			status: 'user_allowance_unavailable',
			remainingAudioSeconds: 300,
			nextAudioRenewalAt: '2026-08-16T12:00:00.000Z'
		});
		expect(await db.select().from(schema.sessionProcessingQueueJobs)).toHaveLength(0);
		expect(await db.select().from(schema.sessionProcessingActivationStates)).toStrictEqual([
			expect.objectContaining({
				state: 'user_allowance_unavailable',
				remainingAudioSeconds: 300,
				nextAudioRenewalAt: '2026-08-16T12:00:00.000Z'
			})
		]);

		clock.value = '2026-08-16T12:00:00.001Z';
		await expect(service.activateRetainedAudioProcessing(command)).resolves.toMatchObject({
			status: 'processing_started',
			idempotentReplay: false
		});
		expect(await db.select().from(schema.sessionProcessingQueueJobs)).toHaveLength(1);
		expect(await db.select().from(schema.sessionProcessingAllowanceReservations)).toHaveLength(2);
		expect(await db.select().from(schema.sessionProcessingActivationStates)).toStrictEqual([
			expect.objectContaining({ state: 'processing_started' })
		]);
	});

	it('releases queued work on deletion exactly once and marks the activation abandoned', async () => {
		const { db } = await createMigratedDatabase();
		const clock = new MutableClock('2026-07-18T12:00:00.000Z');
		const service = activationService(db, clock);
		const command = activationCommand();
		await service.activateRetainedAudioProcessing(command);
		const abandonment = {
			campaignId: command.campaignId,
			sessionId: command.sessionId,
			jobId: command.jobId,
			abandonedAt: '2026-07-18T12:05:00.000Z',
			abandonedBy: 'person-member'
		};

		await expect(service.abandonRetainedAudioProcessing(abandonment)).resolves.toStrictEqual({
			status: 'released',
			idempotentReplay: false
		});
		await expect(service.abandonRetainedAudioProcessing(abandonment)).resolves.toStrictEqual({
			status: 'released',
			idempotentReplay: true
		});
		expect(await db.select().from(schema.sessionProcessingAllowanceReservations)).toStrictEqual([
			expect.objectContaining({
				status: 'released',
				releaseReason: 'abandoned_before_provider_dispatch'
			})
		]);
		expect(await db.select().from(schema.sessionProcessingQueueJobs)).toStrictEqual([
			expect.objectContaining({ state: 'abandoned' })
		]);
		expect(await db.select().from(schema.sessionProcessingJobs)).toStrictEqual([
			expect.objectContaining({ status: 'abandoned', abandonedStep: 'transcription' })
		]);
		expect(await db.select().from(schema.sessionProcessingActivationStates)).toStrictEqual([
			expect.objectContaining({ state: 'deleted' })
		]);
	});

	it('does not release a reservation after a worker has leased the job', async () => {
		const { db } = await createMigratedDatabase();
		const clock = new MutableClock('2026-07-18T12:00:00.000Z');
		const service = activationService(db, clock);
		const command = activationCommand();
		await service.activateRetainedAudioProcessing(command);
		const queue = new DrizzleProcessingQueueRepository(db, {
			createAttemptId: () => 'queue-attempt-001',
			now: clock.now.bind(clock)
		});
		await queue.claimNextProcessingJob({
			workerId: 'worker-001',
			claimedAt: clock.now(),
			leaseExpiresAt: '2026-07-18T12:05:00.000Z'
		});

		await expect(
			service.abandonRetainedAudioProcessing({
				campaignId: command.campaignId,
				sessionId: command.sessionId,
				jobId: command.jobId,
				abandonedAt: '2026-07-18T12:01:00.000Z',
				abandonedBy: 'person-member'
			})
		).resolves.toStrictEqual({ status: 'provider_dispatch_started' });
		expect(await db.select().from(schema.sessionProcessingAllowanceReservations)).toStrictEqual([
			expect.objectContaining({ status: 'active' })
		]);
		expect(await db.select().from(schema.sessionProcessingQueueJobs)).toStrictEqual([
			expect.objectContaining({ state: 'leased' })
		]);
		expect(await db.select().from(schema.sessionProcessingActivationStates)).toStrictEqual([
			expect.objectContaining({ state: 'deleted' })
		]);
	});

	it('lets at most one post-validation activation win the last rolling capacity', async () => {
		const { db } = await createMigratedDatabase();
		const clock = new MutableClock('2026-07-18T12:00:00.000Z');
		const repository = new DrizzleProcessingAllowanceRepository(db);
		const service = createProcessingAllowanceServiceApi({
			ledger: repository,
			retainedAudioLifecycle: repository,
			policy: policy(),
			clock
		});
		const prior = priorUsageCommand();
		await service.reserveProcessingAllowance(prior);
		await service.reconcileProcessingAllowance({
			personId: prior.personId,
			idempotencyKey: prior.idempotencyKey,
			usageId: processingUsageId('usage-race-prior'),
			outcome: 'succeeded',
			processedAudioSeconds: processedAudioSeconds(3_300),
			costMinorUnits: moneyMinorUnits(100),
			currency: 'EUR',
			occurredAt: '2026-07-17T12:00:00.000Z'
		});
		const first = activationCommand({
			rawAudio: { ...activationCommand().rawAudio, durationSeconds: 300 }
		});
		const secondJobId = processingJobId('processing-job-race-second');
		const secondAttemptId = processingAttemptId('processing-attempt-race-second');
		const second = activationCommand({
			sessionId: campaignSessionId('session-002'),
			jobId: secondJobId,
			attemptId: secondAttemptId,
			reservationId: processingAllowanceReservationId('reservation-race-second'),
			idempotencyKey: processingAllowanceIdempotencyKey({
				jobId: secondJobId,
				step: 'transcription',
				attemptId: secondAttemptId
			}),
			rawAudio: {
				...activationCommand().rawAudio,
				referenceId: 'raw-audio-race-second',
				durationSeconds: 300
			}
		});

		const results = await Promise.all([
			service.activateRetainedAudioProcessing(first),
			service.activateRetainedAudioProcessing(second)
		]);
		expect(results.map((result) => result.status).sort()).toStrictEqual([
			'processing_started',
			'user_allowance_unavailable'
		]);
		expect(await db.select().from(schema.sessionProcessingQueueJobs)).toHaveLength(1);
		expect(
			(await db.select().from(schema.sessionProcessingAllowanceReservations)).filter(
				(record) => record.status === 'active'
			)
		).toHaveLength(1);
	});
});

const realPostgresUrl = process.env.US024_POSTGRES_TEST_URL;

describe.skipIf(realPostgresUrl === undefined)(
	'US024-T003 real Postgres activation lifecycle',
	() => {
		it('commits retained work and releases it before provider dispatch', async () => {
			if (realPostgresUrl === undefined) throw new Error('US024_POSTGRES_TEST_URL is required');
			const connection = createPostgresDrizzleConnection(realPostgresUrl);
			try {
				await applyPostgresMigrations({
					pool: connection.pool,
					migrationsDirectory: fileURLToPath(new URL('../db/migrations', import.meta.url))
				});
				await connection.pool.query(`
				TRUNCATE
					session_processing_activation_states,
					session_processing_queue_attempts,
					session_processing_queue_jobs,
					session_processing_operational_records,
					session_processing_jobs,
					session_processing_allowance_usage,
					session_processing_allowance_attempts,
					session_processing_allowance_reservations,
					session_processing_allowance_user_scopes,
					session_processing_allowance_deployment_scopes
				CASCADE
			`);
				const repository = new DrizzleProcessingAllowanceRepository(connection.db);
				const service = createProcessingAllowanceServiceApi({
					ledger: repository,
					retainedAudioLifecycle: repository,
					policy: policy(),
					clock: { now: () => '2026-07-18T12:00:00.000Z' }
				});
				const command = activationCommand();

				await expect(service.activateRetainedAudioProcessing(command)).resolves.toMatchObject({
					status: 'processing_started',
					idempotentReplay: false
				});
				await expect(
					service.abandonRetainedAudioProcessing({
						campaignId: command.campaignId,
						sessionId: command.sessionId,
						jobId: command.jobId,
						abandonedAt: '2026-07-18T12:05:00.000Z',
						abandonedBy: 'person-member'
					})
				).resolves.toStrictEqual({ status: 'released', idempotentReplay: false });
				expect(
					await connection.db.select().from(schema.sessionProcessingAllowanceReservations)
				).toStrictEqual([expect.objectContaining({ status: 'released' })]);
				expect(await connection.db.select().from(schema.sessionProcessingQueueJobs)).toStrictEqual([
					expect.objectContaining({ state: 'abandoned' })
				]);
			} finally {
				await connection.close();
			}
		});
	}
);

function activationService(db: Us001DrizzleDatabase, clock: MutableClock) {
	const repository = new DrizzleProcessingAllowanceRepository(db);
	return createProcessingAllowanceServiceApi({
		ledger: repository,
		retainedAudioLifecycle: repository,
		policy: policy(),
		clock
	});
}

function policy() {
	return processingAllowancePolicy({
		rollingWindowSeconds: 30 * 24 * 60 * 60,
		userAudioLimitSeconds: processedAudioSeconds(3_600),
		deploymentCostLimitMinorUnits: moneyMinorUnits(10_000),
		currency: 'EUR'
	});
}

function activationCommand(
	overrides: Partial<ActivateRetainedAudioProcessingCommand> = {}
): ActivateRetainedAudioProcessingCommand {
	const jobId = overrides.jobId ?? processingJobId('processing-job-activation');
	const attemptId = overrides.attemptId ?? processingAttemptId('processing-attempt-activation');
	return {
		personId: allowancePersonId('person-member'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		jobId,
		attemptId,
		reservationId: processingAllowanceReservationId('reservation-activation'),
		idempotencyKey: processingAllowanceIdempotencyKey({
			jobId,
			step: 'transcription',
			attemptId
		}),
		rawAudio: {
			referenceId: 'raw-audio-001',
			storageKey: 'private/raw-audio/campaign-m001/session-001/audio.webm',
			fileName: 'audio.webm',
			contentType: 'audio/webm',
			sizeBytes: 1_000,
			durationSeconds: 1_200
		},
		vocabularyContext: { primaryLanguage: 'fr', preferredVocabulary: [] },
		requestedCostMinorUnits: moneyMinorUnits(300),
		currency: 'EUR',
		queuedAt: '2026-07-18T12:00:00.000Z',
		maxAttempts: 3,
		...overrides
	};
}

function priorUsageCommand() {
	const jobId = processingJobId('processing-job-prior');
	const attemptId = processingAttemptId('processing-attempt-prior');
	return {
		personId: allowancePersonId('person-member'),
		campaignId: campaignId('campaign-other'),
		sessionId: campaignSessionId('session-prior'),
		jobId,
		attemptId,
		step: 'transcription' as const,
		reservationId: processingAllowanceReservationId('reservation-prior'),
		idempotencyKey: processingAllowanceIdempotencyKey({
			jobId,
			step: 'transcription',
			attemptId
		}),
		requestedAudioSeconds: processedAudioSeconds(3_300),
		requestedCostMinorUnits: moneyMinorUnits(100),
		currency: 'EUR'
	};
}

class MutableClock {
	constructor(public value: string) {}

	now() {
		return this.value;
	}
}

async function createMigratedDatabase() {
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
		'0024_us025_processing_safety.sql'
	];

	for (const migrationFile of migrationFiles) {
		const migrationSql = await readFile(
			fileURLToPath(new URL(`../db/migrations/${migrationFile}`, import.meta.url)),
			'utf8'
		);
		await client.exec(migrationSql);
	}

	return { client, db };
}
