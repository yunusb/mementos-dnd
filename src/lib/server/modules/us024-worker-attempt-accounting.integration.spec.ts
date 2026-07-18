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
	processingAllowanceReservationId
} from '$lib/modules/session-processing/core/api';
import { createSessionProcessingQueueWorker } from '$lib/modules/session-processing/core/queue';
import { createSessionProcessingServiceApi } from '$lib/modules/session-processing/core/service';
import {
	draftCampaignLogOutcome,
	draftTranscriptOutcome
} from '$lib/modules/session-processing/core/domain/entities';
import {
	campaignId,
	campaignLogDraftReferenceId,
	campaignSessionId,
	processingAttemptId,
	processingJobId,
	transcriptDraftReferenceId
} from '$lib/modules/session-processing/core/domain/value-objects';
import type {
	CampaignLogGenerationProviderPort,
	CampaignLogGenerationProviderRequest,
	TranscriptionProviderPort,
	TranscriptionProviderRequest
} from '$lib/modules/session-processing/core/spi';
import * as schema from '$lib/server/db/schema';
import { applyPostgresMigrations, createPostgresDrizzleConnection } from '$lib/server/db/postgres';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { DrizzleAudioChunkRepository } from '$lib/server/modules/session-processing/infra/repo-audio-chunks-drizzle';
import { DrizzleCampaignLogGenerationAttemptRepository } from '$lib/server/modules/session-processing/infra/repo-campaign-log-generation-attempts-drizzle';
import { DrizzleProcessingAllowanceRepository } from '$lib/server/modules/session-processing/infra/repo-allowance-drizzle';
import { DrizzleProcessingQueueRepository } from '$lib/server/modules/session-processing/infra/repo-processing-queue-drizzle';
import { DrizzleProcessingStatusRepository } from '$lib/server/modules/session-processing/infra/repo-processing-status-drizzle';
import { DrizzleWorkerProcessingAttemptAccounting } from '$lib/server/modules/session-processing/infra/worker-attempt-accounting';

describe('US024-T004 worker attempt accounting', () => {
	it('reconciles successful audio and non-audio attempts exactly once', async () => {
		const { db } = await createMigratedDatabase();
		const clock = new MutableClock('2026-07-18T12:00:00.000Z');
		const allowanceRepository = new DrizzleProcessingAllowanceRepository(db);
		const allowance = createProcessingAllowanceServiceApi({
			ledger: allowanceRepository,
			retainedAudioLifecycle: allowanceRepository,
			clock,
			policy: policy()
		});
		await allowance.activateRetainedAudioProcessing(activationCommand());

		const queue = new DrizzleProcessingQueueRepository(db, {
			createAttemptId: () => 'queue-attempt-001',
			now: clock.now.bind(clock)
		});
		const audioAttempts = new DrizzleAudioChunkRepository(db);
		const campaignLogAttempts = new DrizzleCampaignLogGenerationAttemptRepository(db);
		const service = createSessionProcessingServiceApi({
			statuses: new DrizzleProcessingStatusRepository(db, { now: clock.now.bind(clock) }),
			transcription: new SuccessfulAccountedTranscription(audioAttempts, clock),
			campaignLogGeneration: new SuccessfulAccountedCampaignLog(campaignLogAttempts, clock),
			clock
		});
		const accounting = new DrizzleWorkerProcessingAttemptAccounting({
			db,
			allowance,
			policy: policy(),
			clock,
			transcriptionReservationCostMinorUnits: 4,
			campaignLogReservationCostMinorUnits: 3
		});
		const worker = createSessionProcessingQueueWorker({
			queue,
			sessionProcessing: service,
			attemptAccounting: accounting,
			workerId: 'worker-001',
			clock,
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await expect(worker.runOnce()).resolves.toMatchObject({ outcome: 'completed' });
		await expect(worker.runOnce()).resolves.toStrictEqual({ claimed: false });

		const reservations = await db.select().from(schema.sessionProcessingAllowanceReservations);
		const usage = await db.select().from(schema.sessionProcessingAllowanceUsage);
		expect(reservations).toHaveLength(2);
		expect(reservations).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ step: 'transcription', status: 'reconciled' }),
				expect.objectContaining({
					step: 'campaign_log_generation',
					requestedAudioSeconds: 0,
					status: 'reconciled'
				})
			])
		);
		expect(usage).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					step: 'transcription',
					outcome: 'succeeded',
					processedAudioSeconds: 120,
					costMinorUnits: 4
				}),
				expect.objectContaining({
					step: 'campaign_log_generation',
					outcome: 'succeeded',
					processedAudioSeconds: 0,
					costMinorUnits: 3
				})
			])
		);
	});

	it('counts a paid audio failure and its successful retry as separate usage', async () => {
		const { db } = await createMigratedDatabase();
		const clock = new MutableClock('2026-07-18T12:00:00.000Z');
		const runtime = await createAccountingRuntime(db, clock, [
			'queue-attempt-001',
			'queue-attempt-002'
		]);
		const transcription = new FailingOnceAccountedTranscription(runtime.audioAttempts, clock);
		const service = createSessionProcessingServiceApi({
			statuses: runtime.statuses,
			transcription,
			campaignLogGeneration: new SuccessfulAccountedCampaignLog(runtime.campaignLogAttempts, clock),
			clock
		});
		const worker = createSessionProcessingQueueWorker({
			queue: runtime.queue,
			sessionProcessing: service,
			attemptAccounting: runtime.accounting,
			workerId: 'worker-001',
			clock,
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await expect(worker.runOnce()).resolves.toMatchObject({ outcome: 'retry_scheduled' });
		clock.value = '2026-07-18T12:02:00.000Z';
		await expect(worker.runOnce()).resolves.toMatchObject({ outcome: 'completed' });

		const transcriptionUsage = (
			await db.select().from(schema.sessionProcessingAllowanceUsage)
		).filter((entry) => entry.step === 'transcription');
		expect(transcriptionUsage).toEqual([
			expect.objectContaining({
				outcome: 'failed',
				processedAudioSeconds: 120,
				costMinorUnits: 4
			}),
			expect.objectContaining({
				outcome: 'succeeded',
				processedAudioSeconds: 120,
				costMinorUnits: 4
			})
		]);
		expect(transcription.calls).toBe(2);
	});

	it('retries a paid non-audio attempt without retranscribing or consuming more audio', async () => {
		const { db } = await createMigratedDatabase();
		const clock = new MutableClock('2026-07-18T12:00:00.000Z');
		const runtime = await createAccountingRuntime(db, clock, [
			'queue-attempt-001',
			'queue-attempt-002'
		]);
		const transcription = new SuccessfulAccountedTranscription(runtime.audioAttempts, clock);
		const campaignLog = new FailingOnceAccountedCampaignLog(runtime.campaignLogAttempts, clock);
		const service = createSessionProcessingServiceApi({
			statuses: runtime.statuses,
			transcription,
			campaignLogGeneration: campaignLog,
			clock
		});
		const worker = createSessionProcessingQueueWorker({
			queue: runtime.queue,
			sessionProcessing: service,
			attemptAccounting: runtime.accounting,
			workerId: 'worker-001',
			clock,
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await expect(worker.runOnce()).resolves.toMatchObject({ outcome: 'retry_scheduled' });
		clock.value = '2026-07-18T12:02:00.000Z';
		await expect(worker.runOnce()).resolves.toMatchObject({ outcome: 'completed' });

		const usage = await db.select().from(schema.sessionProcessingAllowanceUsage);
		expect(usage.filter((entry) => entry.step === 'transcription')).toHaveLength(1);
		expect(usage.filter((entry) => entry.step === 'campaign_log_generation')).toEqual([
			expect.objectContaining({
				outcome: 'failed',
				processedAudioSeconds: 0,
				costMinorUnits: 3
			}),
			expect.objectContaining({
				outcome: 'succeeded',
				processedAudioSeconds: 0,
				costMinorUnits: 3
			})
		]);
		expect(transcription.calls).toBe(1);
		expect(campaignLog.calls).toBe(2);
	});

	it('releases known pre-dispatch non-execution and parks an untraceable outcome', async () => {
		const known = await createMigratedDatabase();
		const knownClock = new MutableClock('2026-07-18T12:00:00.000Z');
		const knownRuntime = await createAccountingRuntime(known.db, knownClock, [
			'queue-attempt-known'
		]);
		const knownWorker = createSessionProcessingQueueWorker({
			queue: knownRuntime.queue,
			sessionProcessing: createSessionProcessingServiceApi({
				statuses: knownRuntime.statuses,
				clock: knownClock
			}),
			attemptAccounting: knownRuntime.accounting,
			workerId: 'worker-known',
			clock: knownClock,
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});
		await expect(knownWorker.runOnce()).resolves.toMatchObject({ outcome: 'retry_scheduled' });
		expect(
			await known.db.select().from(schema.sessionProcessingAllowanceReservations)
		).toStrictEqual([expect.objectContaining({ status: 'released' })]);
		expect(await known.db.select().from(schema.sessionProcessingAllowanceUsage)).toHaveLength(0);

		const unknown = await createMigratedDatabase();
		const unknownClock = new MutableClock('2026-07-18T12:00:00.000Z');
		const unknownRuntime = await createAccountingRuntime(unknown.db, unknownClock, [
			'queue-attempt-unknown',
			'queue-attempt-reconciler'
		]);
		const unknownWorker = createSessionProcessingQueueWorker({
			queue: unknownRuntime.queue,
			sessionProcessing: createSessionProcessingServiceApi({
				statuses: unknownRuntime.statuses,
				transcription: new UnknownOutcomeTranscription(),
				clock: unknownClock
			}),
			attemptAccounting: unknownRuntime.accounting,
			workerId: 'worker-unknown',
			clock: unknownClock,
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});
		await expect(unknownWorker.runOnce()).resolves.toMatchObject({ outcome: 'failed' });
		expect(
			await unknown.db.select().from(schema.sessionProcessingAllowanceReservations)
		).toStrictEqual([expect.objectContaining({ status: 'outcome_unknown' })]);
		expect(await unknown.db.select().from(schema.sessionProcessingAllowanceUsage)).toHaveLength(0);
		expect(await unknown.db.select().from(schema.sessionProcessingQueueJobs)).toStrictEqual([
			expect.objectContaining({
				state: 'failed',
				attemptCount: 1,
				lastFailureClass: 'provider_outcome_unknown'
			})
		]);

		await unknownRuntime.audioAttempts.recordAudioChunkAttempt({
			jobId: activationCommand().jobId,
			chunkId: `${String(activationCommand().jobId)}-late-chunk`,
			attemptId: 'queue-attempt-unknown-late-chunk-attempt-1',
			attemptNumber: 1,
			status: 'completed',
			providerName: 'fake_accounted',
			providerModel: 'fake-transcription-v1',
			providerCorrelationId: 'provider-late-correlation',
			usage: {
				audioDurationSeconds: 120,
				estimatedCostMinorUnits: 4,
				currency: 'EUR'
			},
			startedAt: unknownClock.now(),
			finishedAt: unknownClock.now()
		});
		unknownClock.value = '2026-07-18T12:02:00.000Z';
		await unknownRuntime.queue.requeueFailedProcessingJob({
			jobId: activationCommand().jobId,
			campaignId: activationCommand().campaignId,
			sessionId: activationCommand().sessionId,
			rawAudio: activationCommand().rawAudio,
			vocabularyContext: activationCommand().vocabularyContext,
			queuedAt: unknownClock.now(),
			maxAttempts: 3
		});
		const reconciliationClaim = await unknownRuntime.queue.claimNextProcessingJob({
			workerId: 'worker-reconciler',
			claimedAt: unknownClock.now(),
			leaseExpiresAt: '2026-07-18T12:02:30.000Z'
		});
		expect(reconciliationClaim).not.toBeNull();
		await expect(
			unknownRuntime.accounting.prepareProcessingAttempt({
				claim: reconciliationClaim!,
				step: 'transcription'
			})
		).resolves.toStrictEqual({ status: 'ready' });
		expect(await unknown.db.select().from(schema.sessionProcessingAllowanceUsage)).toStrictEqual([
			expect.objectContaining({
				outcome: 'succeeded',
				processedAudioSeconds: 120,
				costMinorUnits: 4
			})
		]);
	});

	it('recovers a completed provider record after lease expiry without double reconciliation', async () => {
		const { db } = await createMigratedDatabase();
		const clock = new MutableClock('2026-07-18T12:00:00.000Z');
		const runtime = await createAccountingRuntime(db, clock, [
			'queue-attempt-001',
			'queue-attempt-002'
		]);
		const firstClaim = await runtime.queue.claimNextProcessingJob({
			workerId: 'worker-crashed',
			claimedAt: clock.now(),
			leaseExpiresAt: '2026-07-18T12:00:30.000Z'
		});
		expect(firstClaim).not.toBeNull();
		await runtime.accounting.prepareProcessingAttempt({
			claim: firstClaim!,
			step: 'transcription'
		});
		await runtime.audioAttempts.recordAudioChunkAttempt({
			jobId: firstClaim!.jobId,
			chunkId: `${String(firstClaim!.jobId)}-crash-chunk`,
			attemptId: `${String(firstClaim!.attemptId)}-crash-chunk-attempt-1`,
			attemptNumber: 1,
			status: 'completed',
			providerName: 'fake_accounted',
			providerModel: 'fake-transcription-v1',
			providerCorrelationId: 'provider-completed-before-crash',
			usage: {
				audioDurationSeconds: 120,
				estimatedCostMinorUnits: 4,
				currency: 'EUR'
			},
			startedAt: clock.now(),
			finishedAt: clock.now()
		});
		await runtime.queue.recordProcessingJobTranscript(firstClaim!, {
			transcriptReferenceId: transcriptDraftReferenceId('transcript-before-worker-crash'),
			language: 'fr'
		});

		clock.value = '2026-07-18T12:01:00.000Z';
		const recoveryClaim = await runtime.queue.claimNextProcessingJob({
			workerId: 'worker-recovery',
			claimedAt: clock.now(),
			leaseExpiresAt: '2026-07-18T12:01:30.000Z'
		});
		expect(recoveryClaim).not.toBeNull();
		expect(recoveryClaim?.transcript).toEqual({
			transcriptReferenceId: 'transcript-before-worker-crash',
			language: 'fr'
		});
		await expect(
			runtime.accounting.recoverProcessingAttempts({
				claim: recoveryClaim!,
				step: 'transcription'
			})
		).resolves.toStrictEqual({ status: 'recovered' });
		await expect(
			runtime.accounting.settleProcessingAttempt({
				claim: firstClaim!,
				step: 'transcription',
				outcome: 'succeeded'
			})
		).resolves.toStrictEqual({ status: 'reconciled', idempotentReplay: true });
		await expect(
			runtime.accounting.recoverProcessingAttempts({
				claim: recoveryClaim!,
				step: 'transcription'
			})
		).resolves.toStrictEqual({ status: 'recovered' });

		expect(await db.select().from(schema.sessionProcessingAllowanceUsage)).toStrictEqual([
			expect.objectContaining({
				outcome: 'succeeded',
				processedAudioSeconds: 120,
				costMinorUnits: 4
			})
		]);
		expect(await db.select().from(schema.sessionProcessingAllowanceReservations)).toHaveLength(1);
	});

	it('completes from stored generated material after a worker crash without another provider call', async () => {
		const { db } = await createMigratedDatabase();
		const clock = new MutableClock('2026-07-18T12:00:00.000Z');
		const runtime = await createAccountingRuntime(db, clock, [
			'queue-attempt-001',
			'queue-attempt-002'
		]);
		const firstClaim = await runtime.queue.claimNextProcessingJob({
			workerId: 'worker-crashed',
			claimedAt: clock.now(),
			leaseExpiresAt: '2026-07-18T12:00:30.000Z'
		});
		expect(firstClaim).not.toBeNull();
		await runtime.accounting.prepareProcessingAttempt({
			claim: firstClaim!,
			step: 'transcription'
		});
		await runtime.audioAttempts.recordAudioChunkAttempt({
			jobId: firstClaim!.jobId,
			chunkId: `${String(firstClaim!.jobId)}-stored-chunk`,
			attemptId: `${String(firstClaim!.attemptId)}-stored-chunk-attempt-1`,
			attemptNumber: 1,
			status: 'completed',
			providerName: 'fake_accounted',
			providerModel: 'fake-transcription-v1',
			providerCorrelationId: 'provider-transcription-before-crash',
			usage: {
				audioDurationSeconds: 120,
				estimatedCostMinorUnits: 4,
				currency: 'EUR'
			},
			startedAt: clock.now(),
			finishedAt: clock.now()
		});
		await runtime.queue.recordProcessingJobTranscript(firstClaim!, {
			transcriptReferenceId: transcriptDraftReferenceId('transcript-stored-before-crash'),
			language: 'fr'
		});
		await runtime.accounting.settleProcessingAttempt({
			claim: firstClaim!,
			step: 'transcription',
			outcome: 'succeeded'
		});
		await runtime.statuses.saveProcessingStatus({
			jobId: firstClaim!.jobId,
			campaignId: firstClaim!.campaignId,
			sessionId: firstClaim!.sessionId,
			status: 'generating_campaign_log',
			updatedAt: clock.now()
		});
		await runtime.accounting.prepareProcessingAttempt({
			claim: firstClaim!,
			step: 'campaign_log_generation'
		});
		await runtime.campaignLogAttempts.recordCampaignLogGenerationAttempt({
			jobId: firstClaim!.jobId,
			campaignId: firstClaim!.campaignId,
			sessionId: firstClaim!.sessionId,
			attemptId: processingAttemptId(`${String(firstClaim!.attemptId)}-stored-summary-1`),
			attemptNumber: 1,
			status: 'completed',
			providerName: 'fake_accounted',
			providerModel: 'fake-summary-v1',
			providerCorrelationId: 'provider-summary-before-crash',
			usage: {
				inputTokens: 100,
				outputTokens: 40,
				estimatedCostMinorUnits: 3,
				currency: 'EUR'
			},
			startedAt: clock.now(),
			finishedAt: clock.now()
		});
		await runtime.queue.recordProcessingJobCampaignLogGenerated(firstClaim!);

		clock.value = '2026-07-18T12:01:00.000Z';
		const transcription = new SuccessfulAccountedTranscription(runtime.audioAttempts, clock);
		const campaignLog = new SuccessfulAccountedCampaignLog(runtime.campaignLogAttempts, clock);
		const worker = createSessionProcessingQueueWorker({
			queue: runtime.queue,
			sessionProcessing: createSessionProcessingServiceApi({
				statuses: runtime.statuses,
				transcription,
				campaignLogGeneration: campaignLog,
				clock
			}),
			attemptAccounting: runtime.accounting,
			workerId: 'worker-recovery',
			clock,
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await expect(worker.runOnce()).resolves.toMatchObject({ outcome: 'completed' });
		expect(transcription.calls).toBe(0);
		expect(campaignLog.calls).toBe(0);
		expect(await db.select().from(schema.sessionProcessingAllowanceUsage)).toHaveLength(2);
		expect(await db.select().from(schema.sessionProcessingQueueJobs)).toStrictEqual([
			expect.objectContaining({
				state: 'completed',
				campaignLogGeneratedAt: '2026-07-18T12:00:00.000Z'
			})
		]);
	});

	it('releases a leased reservation when deletion is observed before provider dispatch', async () => {
		const { db } = await createMigratedDatabase();
		const clock = new MutableClock('2026-07-18T12:00:00.000Z');
		const runtime = await createAccountingRuntime(db, clock, [
			'queue-attempt-before-deletion',
			'queue-attempt-deletion-recovery'
		]);
		const leased = await runtime.queue.claimNextProcessingJob({
			workerId: 'worker-leased',
			claimedAt: clock.now(),
			leaseExpiresAt: '2026-07-18T12:00:30.000Z'
		});
		expect(leased).not.toBeNull();
		await expect(
			runtime.allowance.abandonRetainedAudioProcessing({
				campaignId: activationCommand().campaignId,
				sessionId: activationCommand().sessionId,
				jobId: activationCommand().jobId,
				abandonedAt: clock.now(),
				abandonedBy: 'person-member'
			})
		).resolves.toStrictEqual({ status: 'provider_dispatch_started' });

		clock.value = '2026-07-18T12:01:00.000Z';
		const transcription = new SuccessfulAccountedTranscription(runtime.audioAttempts, clock);
		const worker = createSessionProcessingQueueWorker({
			queue: runtime.queue,
			sessionProcessing: createSessionProcessingServiceApi({
				statuses: runtime.statuses,
				transcription,
				clock
			}),
			attemptAccounting: runtime.accounting,
			workerId: 'worker-deletion-recovery',
			clock,
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await expect(worker.runOnce()).resolves.toMatchObject({ outcome: 'abandoned' });
		expect(transcription.calls).toBe(0);
		expect(await db.select().from(schema.sessionProcessingAllowanceReservations)).toStrictEqual([
			expect.objectContaining({
				status: 'released',
				releaseReason: 'abandoned_before_provider_dispatch'
			})
		]);
		expect(await db.select().from(schema.sessionProcessingQueueJobs)).toStrictEqual([
			expect.objectContaining({ state: 'abandoned' })
		]);
	});

	it('atomically arbitrates provider dispatch attachment against abandonment', async () => {
		const { db } = await createMigratedDatabase();
		const clock = new MutableClock('2026-07-18T12:00:00.000Z');
		const runtime = await createAccountingRuntime(db, clock, ['queue-attempt-race']);
		const claim = await runtime.queue.claimNextProcessingJob({
			workerId: 'worker-race',
			claimedAt: clock.now(),
			leaseExpiresAt: '2026-07-18T12:00:30.000Z'
		});
		expect(claim).not.toBeNull();

		const [preparation] = await Promise.all([
			runtime.accounting.prepareProcessingAttempt({
				claim: claim!,
				step: 'transcription'
			}),
			runtime.accounting.abandonProcessingAttempts({ claim: claim! })
		]);
		const [reservation] = await db.select().from(schema.sessionProcessingAllowanceReservations);
		const [attempt] = await db.select().from(schema.sessionProcessingAllowanceAttempts);

		expect(preparation.status === 'ready' && reservation?.status === 'released').toBe(false);
		if (preparation.status === 'ready') {
			expect(reservation).toMatchObject({ status: 'outcome_unknown' });
			expect(attempt).toMatchObject({
				state: 'outcome_unknown',
				providerAttemptKey: 'queue-attempt-race'
			});
		} else {
			expect(preparation).toStrictEqual({ status: 'accounting_conflict' });
			expect(reservation).toMatchObject({
				status: 'released',
				releaseReason: 'abandoned_before_provider_dispatch'
			});
			expect(attempt).toMatchObject({ state: 'released', providerAttemptKey: null });
		}
	});
});

const realPostgresUrl = process.env.US024_POSTGRES_TEST_URL;

describe.skipIf(realPostgresUrl === undefined)('US024-T004 real Postgres worker accounting', () => {
	it('runs the successful worker accounting path with durable exact-once usage', async () => {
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
						session_processing_audio_chunk_attempts,
						session_processing_audio_chunks,
						session_processing_campaign_log_generation_attempts,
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
			const clock = new MutableClock('2026-07-18T12:00:00.000Z');
			const runtime = await createAccountingRuntime(connection.db, clock, [
				'queue-attempt-real-postgres'
			]);
			const worker = createSessionProcessingQueueWorker({
				queue: runtime.queue,
				sessionProcessing: createSessionProcessingServiceApi({
					statuses: runtime.statuses,
					transcription: new SuccessfulAccountedTranscription(runtime.audioAttempts, clock),
					campaignLogGeneration: new SuccessfulAccountedCampaignLog(
						runtime.campaignLogAttempts,
						clock
					),
					clock
				}),
				attemptAccounting: runtime.accounting,
				workerId: 'worker-real-postgres',
				clock,
				leaseSeconds: 30,
				retryDelaySeconds: 60
			});

			await expect(worker.runOnce()).resolves.toMatchObject({ outcome: 'completed' });
			expect(
				await connection.db.select().from(schema.sessionProcessingAllowanceUsage)
			).toHaveLength(2);
			expect(
				JSON.stringify(await connection.db.select().from(schema.sessionProcessingAllowanceAttempts))
			).not.toMatch(/raw audio|transcript content|campaign log content|provider body/i);
		} finally {
			await connection.close();
		}
	});
});

async function createAccountingRuntime(
	db: Us001DrizzleDatabase,
	clock: MutableClock,
	queueAttemptIds: string[]
) {
	const allowanceRepository = new DrizzleProcessingAllowanceRepository(db);
	const allowance = createProcessingAllowanceServiceApi({
		ledger: allowanceRepository,
		retainedAudioLifecycle: allowanceRepository,
		clock,
		policy: policy()
	});
	await allowance.activateRetainedAudioProcessing(activationCommand());
	let nextAttemptIndex = 0;
	const queue = new DrizzleProcessingQueueRepository(db, {
		createAttemptId: () => queueAttemptIds[nextAttemptIndex++]!,
		now: clock.now.bind(clock)
	});
	return {
		allowance,
		queue,
		statuses: new DrizzleProcessingStatusRepository(db, { now: clock.now.bind(clock) }),
		audioAttempts: new DrizzleAudioChunkRepository(db),
		campaignLogAttempts: new DrizzleCampaignLogGenerationAttemptRepository(db),
		accounting: new DrizzleWorkerProcessingAttemptAccounting({
			db,
			allowance,
			policy: policy(),
			clock,
			transcriptionReservationCostMinorUnits: 4,
			campaignLogReservationCostMinorUnits: 3
		})
	};
}

class SuccessfulAccountedTranscription implements TranscriptionProviderPort {
	calls = 0;
	constructor(
		private readonly attempts: DrizzleAudioChunkRepository,
		private readonly clock: MutableClock
	) {}

	async startTranscription(request: TranscriptionProviderRequest) {
		this.calls += 1;
		await this.attempts.recordAudioChunkAttempt({
			jobId: request.jobId,
			chunkId: `${String(request.jobId)}-fake-chunk-1`,
			attemptId: `${String(request.attemptId)}-fake-chunk-1-attempt-1`,
			attemptNumber: 1,
			status: 'completed',
			providerName: 'fake_accounted',
			providerModel: 'fake-transcription-v1',
			providerCorrelationId: `fake-${String(request.attemptId)}`,
			usage: {
				audioDurationSeconds: 120,
				estimatedCostMinorUnits: 4,
				currency: 'EUR'
			},
			startedAt: this.clock.now(),
			finishedAt: this.clock.now()
		});
		return draftTranscriptOutcome({
			jobId: request.jobId,
			attemptId: request.attemptId,
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			transcriptReferenceId: transcriptDraftReferenceId('transcript-001'),
			sourceRawAudioReferenceId: request.rawAudio.referenceId,
			language: 'fr',
			producedAt: this.clock.now(),
			segments: [{ text: 'Private transcript content stays outside accounting.' }]
		});
	}
}

class FailingOnceAccountedTranscription implements TranscriptionProviderPort {
	calls = 0;

	constructor(
		private readonly attempts: DrizzleAudioChunkRepository,
		private readonly clock: MutableClock
	) {}

	async startTranscription(request: TranscriptionProviderRequest) {
		this.calls += 1;
		const failed = this.calls === 1;
		await this.attempts.recordAudioChunkAttempt({
			jobId: request.jobId,
			chunkId: `${String(request.jobId)}-fake-chunk-1`,
			attemptId: `${String(request.attemptId)}-fake-chunk-1-attempt-1`,
			attemptNumber: 1,
			status: failed ? 'failed' : 'completed',
			providerName: 'fake_accounted',
			providerModel: 'fake-transcription-v1',
			providerCorrelationId: `fake-${String(request.attemptId)}`,
			...(failed ? { failureClass: 'provider_paid_failure' } : {}),
			usage: {
				audioDurationSeconds: 120,
				estimatedCostMinorUnits: 4,
				currency: 'EUR'
			},
			startedAt: this.clock.now(),
			finishedAt: this.clock.now()
		});
		if (failed) {
			throw { failureClass: 'provider_paid_failure' };
		}
		return transcriptOutcome(request, this.clock.now());
	}
}

class UnknownOutcomeTranscription implements TranscriptionProviderPort {
	async startTranscription(): Promise<never> {
		throw { failureClass: 'provider_network_failure' };
	}
}

class SuccessfulAccountedCampaignLog implements CampaignLogGenerationProviderPort {
	calls = 0;
	constructor(
		private readonly attempts: DrizzleCampaignLogGenerationAttemptRepository,
		private readonly clock: MutableClock
	) {}

	async generateCampaignLog(request: CampaignLogGenerationProviderRequest) {
		this.calls += 1;
		await this.attempts.recordCampaignLogGenerationAttempt({
			jobId: request.jobId,
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			attemptId: processingAttemptId(`${String(request.attemptId)}-fake-summary-1`),
			attemptNumber: 1,
			status: 'completed',
			providerName: 'fake_accounted',
			providerModel: 'fake-summary-v1',
			providerCorrelationId: `fake-${String(request.attemptId)}`,
			usage: {
				inputTokens: 100,
				outputTokens: 40,
				estimatedCostMinorUnits: 3,
				currency: 'EUR'
			},
			startedAt: this.clock.now(),
			finishedAt: this.clock.now()
		});
		return draftCampaignLogOutcome({
			jobId: request.jobId,
			attemptId: request.attemptId,
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			campaignLogReferenceId: campaignLogDraftReferenceId('campaign-log-001'),
			sourceTranscriptReferenceId: request.transcript.transcriptReferenceId,
			schemaVersion: 'campaign_log.v1',
			language: 'fr',
			producedAt: this.clock.now(),
			sections: emptySections(),
			uncertainties: []
		});
	}
}

class FailingOnceAccountedCampaignLog implements CampaignLogGenerationProviderPort {
	calls = 0;

	constructor(
		private readonly attempts: DrizzleCampaignLogGenerationAttemptRepository,
		private readonly clock: MutableClock
	) {}

	async generateCampaignLog(request: CampaignLogGenerationProviderRequest) {
		this.calls += 1;
		const failed = this.calls === 1;
		await this.attempts.recordCampaignLogGenerationAttempt({
			jobId: request.jobId,
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			attemptId: processingAttemptId(`${String(request.attemptId)}-fake-summary-1`),
			attemptNumber: 1,
			status: failed ? 'failed' : 'completed',
			providerName: 'fake_accounted',
			providerModel: 'fake-summary-v1',
			providerCorrelationId: `fake-${String(request.attemptId)}`,
			...(failed ? { failureClass: 'provider_paid_failure' } : {}),
			usage: {
				inputTokens: 100,
				outputTokens: 40,
				estimatedCostMinorUnits: 3,
				currency: 'EUR'
			},
			startedAt: this.clock.now(),
			finishedAt: this.clock.now()
		});
		if (failed) {
			throw { failureClass: 'provider_paid_failure' };
		}
		return campaignLogOutcome(request, this.clock.now());
	}
}

function transcriptOutcome(request: TranscriptionProviderRequest, producedAt: string) {
	return draftTranscriptOutcome({
		jobId: request.jobId,
		attemptId: request.attemptId,
		campaignId: request.campaignId,
		sessionId: request.sessionId,
		transcriptReferenceId: transcriptDraftReferenceId(`transcript-${String(request.attemptId)}`),
		sourceRawAudioReferenceId: request.rawAudio.referenceId,
		language: 'fr',
		producedAt,
		segments: [{ text: 'Private transcript content stays outside accounting.' }]
	});
}

function campaignLogOutcome(request: CampaignLogGenerationProviderRequest, producedAt: string) {
	return draftCampaignLogOutcome({
		jobId: request.jobId,
		attemptId: request.attemptId,
		campaignId: request.campaignId,
		sessionId: request.sessionId,
		campaignLogReferenceId: campaignLogDraftReferenceId(
			`campaign-log-${String(request.attemptId)}`
		),
		sourceTranscriptReferenceId: request.transcript.transcriptReferenceId,
		schemaVersion: 'campaign_log.v1',
		language: 'fr',
		producedAt,
		sections: emptySections(),
		uncertainties: []
	});
}

function activationCommand() {
	const jobId = processingJobId('processing-job-raw-audio-001');
	const attemptId = processingAttemptId('processing-attempt-raw-audio-001-transcription');
	return {
		personId: allowancePersonId('person-member'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		jobId,
		attemptId,
		reservationId: processingAllowanceReservationId('reservation-transcription-initial'),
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
			durationSeconds: 120
		},
		vocabularyContext: { primaryLanguage: 'fr', preferredVocabulary: [] },
		requestedCostMinorUnits: moneyMinorUnits(4),
		currency: 'EUR',
		queuedAt: '2026-07-18T12:00:00.000Z',
		maxAttempts: 3
	};
}

function policy() {
	return processingAllowancePolicy({
		rollingWindowSeconds: 30 * 24 * 60 * 60,
		userAudioLimitSeconds: processedAudioSeconds(3_600),
		deploymentCostLimitMinorUnits: moneyMinorUnits(1_000),
		currency: 'EUR'
	});
}

function emptySections() {
	return {
		recap: { description: 'Private generated content.' },
		keyEvents: [],
		npcsEncountered: [],
		locationsVisited: [],
		questUpdates: [],
		lootRewards: [],
		characterMoments: [],
		unresolvedQuestions: [],
		nextSessionHooks: []
	};
}

class MutableClock {
	constructor(public value: string) {}

	now() {
		return this.value;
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
		'0024_us025_processing_safety.sql',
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
