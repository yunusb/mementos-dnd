import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, stat, writeFile } from 'node:fs/promises';
import { hostname } from 'node:os';
import path from 'node:path';

import { and, eq } from 'drizzle-orm';

import { createSessionProcessingServiceApi } from '$lib/modules/session-processing/core/service';
import {
	campaignId,
	campaignSessionId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import type { SessionProcessingQueueWorker } from '$lib/modules/session-processing/core/queue';
import { applyPostgresMigrations, createPostgresDrizzleConnection } from '$lib/server/db/postgres';
import * as schema from '$lib/server/db/schema';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import {
	parseRuntimeTargetConfig,
	type RuntimeEnvironment,
	type RuntimeTargetConfig
} from '$lib/server/runtime-target-config';
import { createLocalContainerQueueWorker } from '$lib/server/modules/session-processing/worker-runtime';
import type { RunQueuedProcessingResult } from '$lib/modules/session-processing/core/queue';
import { DrizzleProcessingQueueRepository } from '$lib/server/modules/session-processing/infra/repo-processing-queue-drizzle';
import { DrizzleProcessingStatusRepository } from '$lib/server/modules/session-processing/infra/repo-processing-status-drizzle';
import {
	assertUs027WorkerPipelineResult,
	seedUs027WorkerPipeline,
	type Us027WorkerPipelineSeed
} from '$lib/server/modules/session-processing/us027-worker-pipeline-runtime';

const args = new Set(process.argv.slice(2));

void main().catch((error) => {
	console.error('[session-processing-worker] failed', safeError(error));
	process.exitCode = 1;
});

async function main(): Promise<void> {
	const config = readRuntimeConfig(process.env);
	console.log(`[session-processing-worker] ${ffmpegStatus(config)}`);
	console.log(
		'[session-processing-worker] sanitized runtime config',
		sanitizedRuntimeConfig(config)
	);

	if (args.has('--smoke')) {
		return;
	}

	assertWorkerRuntime(config, process.env);

	const connection = createPostgresDrizzleConnection(requiredEnv(process.env, 'DATABASE_URL'));
	try {
		if (readBooleanEnv(process.env, 'US020_APPLY_MIGRATIONS_ON_START', false)) {
			const applied = await applyPostgresMigrations({
				pool: connection.pool,
				migrationsDirectory: migrationsDirectory(process.env)
			});
			console.log('[session-processing-worker] migrations checked', {
				appliedCount: applied.length,
				latestApplied: applied.at(-1) ?? null
			});
		}

		if (args.has('--smoke-runtime')) {
			await seedRuntimeSmokeJob(connection.db, process.env);
		}
		let us027Seed: Us027WorkerPipelineSeed | undefined;
		if (args.has('--real-fixture-runtime')) {
			await seedRuntimeRealFixtureJob(connection.db, config, process.env);
		}
		if (args.has('--us027-real-provider-pipeline')) {
			us027Seed = await seedUs027RealProviderPipeline(connection.db, config, process.env);
		}

		const worker = createLocalContainerQueueWorker({
			db: connection.db,
			config,
			env: process.env,
			workerId: workerId(process.env)
		});

		if (
			args.has('--run-once') ||
			args.has('--smoke-runtime') ||
			args.has('--real-fixture-runtime') ||
			args.has('--us027-real-provider-pipeline')
		) {
			const result = await worker.runOnce();
			console.log('[session-processing-worker] run-once result', safeRunResult(result));
			if (args.has('--smoke-runtime')) {
				await assertRuntimeSmokeResult(connection.db, result.claimed);
			}
			if (args.has('--real-fixture-runtime')) {
				await assertRealFixtureRuntimeResult(connection.db, result);
			}
			if (args.has('--us027-real-provider-pipeline')) {
				if (us027Seed === undefined) {
					throw new Error('US027 worker pipeline seed is missing.');
				}
				const idleReplay = await worker.runOnce();
				const evidence = await assertUs027WorkerPipelineResult({
					db: connection.db,
					env: process.env,
					seed: us027Seed,
					result,
					idleReplay,
					expectedTranscriptionProvider: 'mistral_voxtral',
					expectedCampaignLogProvider: 'mistral'
				});
				console.log('[session-processing-worker] US027 pipeline evidence', evidence);
			}
			return;
		}

		await runPollingLoop(worker, pollIntervalMillis(process.env));
	} finally {
		await connection.close();
	}
}

async function seedUs027RealProviderPipeline(
	db: Us001DrizzleDatabase,
	config: RuntimeTargetConfig,
	env: RuntimeEnvironment
): Promise<Us027WorkerPipelineSeed> {
	if (!config.fixture.enabled) {
		throw new Error('ENABLE_REAL_SESSION_FIXTURE=true is required for the US027 worker gate.');
	}
	if (config.transcription.provider !== 'mistral_voxtral') {
		throw new Error('US027 worker gate requires the Mistral Voxtral adapter.');
	}
	if (config.summary.provider !== 'mistral') {
		throw new Error('US027 worker gate requires the Mistral Small adapter.');
	}
	if (env.US027_CONTENT_LOGGING_DISABLED !== 'true') {
		throw new Error('US027_CONTENT_LOGGING_DISABLED=true is required for the US027 worker gate.');
	}

	const durationSeconds = probeAudioDurationSeconds(config.fixture.localPath);
	const declaredDurationSeconds = readPositiveNumberEnv(env, 'US027_FIXTURE_DURATION_SECONDS');
	if (Math.abs(durationSeconds - declaredDurationSeconds) > 1) {
		throw new Error('US027 fixture duration differs from the authorized metadata.');
	}
	if (durationSeconds / 60 > config.fixture.maxAudioMinutes) {
		throw new Error('US027 fixture duration exceeds its configured audio-minute cap.');
	}

	return seedUs027WorkerPipeline({
		db,
		env,
		fixture: {
			id: env.US027_FIXTURE_ID?.trim() || 'us027-bounded-worker-fixture',
			localPath: config.fixture.localPath,
			durationSeconds
		}
	});
}

async function runPollingLoop(
	worker: SessionProcessingQueueWorker,
	intervalMillis: number
): Promise<void> {
	let stopping = false;
	const stop = (signal: NodeJS.Signals) => {
		console.log(`[session-processing-worker] received ${signal}; stopping`);
		stopping = true;
	};
	process.once('SIGINT', stop);
	process.once('SIGTERM', stop);

	while (!stopping) {
		const result = await worker.runOnce();
		if (result.claimed) {
			console.log('[session-processing-worker] processed job', safeRunResult(result));
			continue;
		}
		await delay(intervalMillis);
	}
}

async function seedRuntimeSmokeJob(
	db: Us001DrizzleDatabase,
	env: RuntimeEnvironment
): Promise<void> {
	const now = new Date().toISOString();
	const rawAudioStorageKey =
		'private/raw-audio/campaign-m001/session-container-smoke/container-smoke.webm';
	const privateStorageRoot = requiredEnv(env, 'CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT');
	const rawAudioPath = path.join(privateStorageRoot, rawAudioStorageKey);
	await mkdir(path.dirname(rawAudioPath), { recursive: true });
	await writeFile(rawAudioPath, new Uint8Array([0]));

	await db
		.insert(schema.campaignRecordCampaigns)
		.values({ id: 'campaign-m001', title: 'Campaign M001', createdAt: now })
		.onConflictDoNothing();
	await db
		.insert(schema.campaignRecordSessions)
		.values({
			campaignId: 'campaign-m001',
			id: 'session-container-smoke',
			title: 'Container smoke session',
			createdAt: now
		})
		.onConflictDoNothing();

	const statusRepository = new DrizzleProcessingStatusRepository(db);
	const queueRepository = new DrizzleProcessingQueueRepository(db);
	const service = createSessionProcessingServiceApi({ statuses: statusRepository });
	const jobReference = {
		jobId: processingJobId(`processing-job-container-smoke-${Date.now()}`),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-container-smoke')
	};

	await service.startProcessingJob(jobReference);
	await queueRepository.enqueueProcessingJob({
		...jobReference,
		rawAudio: {
			referenceId: 'raw-audio-container-smoke',
			storageKey: rawAudioStorageKey,
			fileName: 'container-smoke.webm',
			contentType: 'audio/webm',
			sizeBytes: 1,
			durationSeconds: 1
		},
		vocabularyContext: {
			primaryLanguage: 'fr',
			preferredVocabulary: []
		},
		queuedAt: now,
		maxAttempts: 1
	});
}

async function seedRuntimeRealFixtureJob(
	db: Us001DrizzleDatabase,
	config: RuntimeTargetConfig,
	env: RuntimeEnvironment
): Promise<void> {
	if (!config.fixture.enabled) {
		throw new Error('ENABLE_REAL_SESSION_FIXTURE=true is required for real fixture runtime.');
	}
	if (config.transcription.provider !== 'mistral_voxtral') {
		throw new Error('ENABLE_REAL_MISTRAL_VOXTRAL=true is required for real fixture runtime.');
	}
	if (config.summary.provider !== 'mistral') {
		throw new Error('ENABLE_REAL_MISTRAL_SUMMARY=true is required for real fixture runtime.');
	}

	const fixture = config.fixture;
	const now = new Date().toISOString();
	const safeFixtureId = fixture.fixtureId.replace(/[^A-Za-z0-9._-]/g, '-');
	const sessionId = realFixtureSessionId();
	const rawAudioStorageKey = `private/raw-audio/campaign-m001/${sessionId}/${safeFixtureId}.m4a`;
	const privateStorageRoot = requiredEnv(env, 'CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT');
	const rawAudioPath = path.join(privateStorageRoot, rawAudioStorageKey);
	await mkdir(path.dirname(rawAudioPath), { recursive: true });
	await copyFile(fixture.localPath, rawAudioPath);
	const rawAudioStat = await stat(rawAudioPath);
	const durationSeconds = probeAudioDurationSeconds(rawAudioPath);
	if (durationSeconds / 60 > fixture.maxAudioMinutes) {
		throw new Error('Real fixture duration exceeds configured US020 fixture audio-minute cap.');
	}

	await db
		.insert(schema.campaignRecordCampaigns)
		.values({ id: 'campaign-m001', title: 'Campaign M001', createdAt: now })
		.onConflictDoNothing();
	await db
		.insert(schema.campaignRecordSessions)
		.values({
			campaignId: 'campaign-m001',
			id: sessionId,
			title: 'US-020 real-provider fixture session',
			createdAt: now
		})
		.onConflictDoNothing();

	const statusRepository = new DrizzleProcessingStatusRepository(db);
	const queueRepository = new DrizzleProcessingQueueRepository(db);
	const service = createSessionProcessingServiceApi({ statuses: statusRepository });
	const jobReference = {
		jobId: processingJobId(`processing-job-real-fixture-${Date.now()}`),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId(sessionId)
	};

	await service.startProcessingJob(jobReference);
	await queueRepository.enqueueProcessingJob({
		...jobReference,
		rawAudio: {
			referenceId: `raw-audio-${safeFixtureId}`,
			storageKey: rawAudioStorageKey,
			fileName: `${safeFixtureId}.m4a`,
			contentType: 'audio/mp4',
			sizeBytes: rawAudioStat.size,
			durationSeconds
		},
		vocabularyContext: {
			primaryLanguage: 'fr',
			preferredVocabulary: []
		},
		queuedAt: now,
		maxAttempts: 1
	});
}

async function assertRuntimeSmokeResult(db: Us001DrizzleDatabase, claimed: boolean): Promise<void> {
	if (!claimed) {
		throw new Error('Runtime smoke did not claim the seeded queue job.');
	}

	const transcriptSegments = await db
		.select()
		.from(schema.campaignRecordDraftTranscriptSegments)
		.where(
			and(
				eq(schema.campaignRecordDraftTranscriptSegments.campaignId, 'campaign-m001'),
				eq(schema.campaignRecordDraftTranscriptSegments.sessionId, 'session-container-smoke')
			)
		);
	const campaignLogSections = await db
		.select()
		.from(schema.campaignRecordDraftCampaignLogSections)
		.where(
			and(
				eq(schema.campaignRecordDraftCampaignLogSections.campaignId, 'campaign-m001'),
				eq(schema.campaignRecordDraftCampaignLogSections.sessionId, 'session-container-smoke')
			)
		);
	const queueAttempts = await db
		.select()
		.from(schema.sessionProcessingQueueAttempts)
		.where(eq(schema.sessionProcessingQueueAttempts.workerId, workerId(process.env)));
	const operationalRecords = await db
		.select()
		.from(schema.sessionProcessingOperationalRecords)
		.where(
			and(
				eq(schema.sessionProcessingOperationalRecords.campaignId, 'campaign-m001'),
				eq(schema.sessionProcessingOperationalRecords.sessionId, 'session-container-smoke')
			)
		);
	const rawAudioPath = path.join(
		requiredEnv(process.env, 'CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT'),
		'private/raw-audio/campaign-m001/session-container-smoke/container-smoke.webm'
	);
	const rawAudioStat = await stat(rawAudioPath);

	if (transcriptSegments.length < 1 || campaignLogSections.length !== 9) {
		throw new Error('Runtime smoke did not store expected draft material metadata.');
	}

	console.log('[session-processing-worker] runtime smoke evidence', {
		draftTranscriptSegmentCount: transcriptSegments.length,
		draftCampaignLogSectionCount: campaignLogSections.length,
		queueAttemptCount: queueAttempts.length,
		operationalRecordCount: operationalRecords.length,
		rawAudioObjectBytes: rawAudioStat.size,
		contentLoggingDisabled: true,
		target: 'local-container'
	});
}

async function assertRealFixtureRuntimeResult(
	db: Us001DrizzleDatabase,
	result: RunQueuedProcessingResult
): Promise<void> {
	if (!result.claimed) {
		throw new Error('Real fixture runtime did not claim the seeded queue job.');
	}

	const sessionId = realFixtureSessionId();
	const transcriptSegments = await db
		.select()
		.from(schema.campaignRecordDraftTranscriptSegments)
		.where(
			and(
				eq(schema.campaignRecordDraftTranscriptSegments.campaignId, 'campaign-m001'),
				eq(schema.campaignRecordDraftTranscriptSegments.sessionId, sessionId)
			)
		);
	const campaignLogSections = await db
		.select()
		.from(schema.campaignRecordDraftCampaignLogSections)
		.where(
			and(
				eq(schema.campaignRecordDraftCampaignLogSections.campaignId, 'campaign-m001'),
				eq(schema.campaignRecordDraftCampaignLogSections.sessionId, sessionId)
			)
		);
	const audioChunks = await db
		.select()
		.from(schema.sessionProcessingAudioChunks)
		.where(
			and(
				eq(schema.sessionProcessingAudioChunks.campaignId, 'campaign-m001'),
				eq(schema.sessionProcessingAudioChunks.sessionId, sessionId)
			)
		);
	const audioChunkAttempts = await db
		.select()
		.from(schema.sessionProcessingAudioChunkAttempts)
		.where(eq(schema.sessionProcessingAudioChunkAttempts.status, 'completed'));
	const campaignLogAttempts = await db
		.select()
		.from(schema.sessionProcessingCampaignLogGenerationAttempts)
		.where(
			and(
				eq(schema.sessionProcessingCampaignLogGenerationAttempts.campaignId, 'campaign-m001'),
				eq(schema.sessionProcessingCampaignLogGenerationAttempts.sessionId, sessionId)
			)
		);
	const queueAttempts = await db
		.select()
		.from(schema.sessionProcessingQueueAttempts)
		.where(eq(schema.sessionProcessingQueueAttempts.workerId, workerId(process.env)));
	const operationalRecords = await db
		.select()
		.from(schema.sessionProcessingOperationalRecords)
		.where(
			and(
				eq(schema.sessionProcessingOperationalRecords.campaignId, 'campaign-m001'),
				eq(schema.sessionProcessingOperationalRecords.sessionId, sessionId)
			)
		);

	if (result.outcome !== 'completed') {
		const failure = await readRealFixtureFailureEvidence(db, sessionId, String(result.jobId));
		throw new Error(`Real fixture runtime finished with ${result.outcome}: ${failure}`);
	}
	if (transcriptSegments.length < 1 || campaignLogSections.length !== 9) {
		throw new Error('Real fixture runtime did not store expected draft material metadata.');
	}
	if (!campaignLogAttempts.some((attempt) => attempt.status === 'completed')) {
		throw new Error('Real fixture runtime did not record a completed campaign-log attempt.');
	}

	const completedAudioChunkAttempts = audioChunkAttempts.filter((attempt) =>
		audioChunks.some((chunk) => chunk.chunkId === attempt.chunkId)
	);
	const completedCampaignLogAttempts = campaignLogAttempts.filter(
		(attempt) => attempt.status === 'completed'
	);

	console.log('[session-processing-worker] real fixture runtime evidence', {
		fixtureId: realFixtureId(process.env),
		fixtureForm: 'bounded_excerpt',
		draftTranscriptSegmentCount: transcriptSegments.length,
		draftCampaignLogSectionCount: campaignLogSections.length,
		audioChunkCount: audioChunks.length,
		audioChunkAttemptCount: completedAudioChunkAttempts.length,
		processedAudioMinutes:
			sumNullableNumbers(
				completedAudioChunkAttempts.map((attempt) => attempt.audioDurationMillis)
			) / 60_000,
		transcriptionEstimatedCostMinorUnits: sumNullableNumbers(
			completedAudioChunkAttempts.map((attempt) => attempt.estimatedCostMinorUnits)
		),
		transcriptionCorrelationIdPresent: completedAudioChunkAttempts.some(
			(attempt) => attempt.providerCorrelationId !== null
		),
		campaignLogAttemptCount: campaignLogAttempts.length,
		completedCampaignLogAttemptPresent: completedCampaignLogAttempts.length > 0,
		summaryInputTokens: sumNullableNumbers(
			completedCampaignLogAttempts.map((attempt) => attempt.inputTokens)
		),
		summaryOutputTokens: sumNullableNumbers(
			completedCampaignLogAttempts.map((attempt) => attempt.outputTokens)
		),
		summaryEstimatedCostMinorUnits: sumNullableNumbers(
			completedCampaignLogAttempts.map((attempt) => attempt.estimatedCostMinorUnits)
		),
		summaryCorrelationIdPresent: completedCampaignLogAttempts.some(
			(attempt) => attempt.providerCorrelationId !== null
		),
		queueAttemptCount: queueAttempts.length,
		operationalRecordCount: operationalRecords.length,
		transcriptionProvider: 'mistral_voxtral',
		summaryProvider: 'mistral',
		summaryModel: 'mistral-small-2603',
		contentLoggingDisabled: true,
		target: 'local-container'
	});
}

async function readRealFixtureFailureEvidence(
	db: Us001DrizzleDatabase,
	sessionId: string,
	jobId: string
): Promise<string> {
	const [status] = await db
		.select({
			status: schema.sessionProcessingJobs.status,
			failedStep: schema.sessionProcessingJobs.failedStep,
			failureClass: schema.sessionProcessingJobs.failureClass,
			failureReason: schema.sessionProcessingJobs.failureReason
		})
		.from(schema.sessionProcessingJobs)
		.where(
			and(
				eq(schema.sessionProcessingJobs.campaignId, 'campaign-m001'),
				eq(schema.sessionProcessingJobs.sessionId, sessionId)
			)
		)
		.limit(1);
	const [queue] = await db
		.select({
			state: schema.sessionProcessingQueueJobs.state,
			lastFailureClass: schema.sessionProcessingQueueJobs.lastFailureClass,
			lastFailureReason: schema.sessionProcessingQueueJobs.lastFailureReason
		})
		.from(schema.sessionProcessingQueueJobs)
		.where(eq(schema.sessionProcessingQueueJobs.jobId, jobId))
		.limit(1);
	const [attempt] = await db
		.select({
			outcome: schema.sessionProcessingQueueAttempts.outcome,
			failureClass: schema.sessionProcessingQueueAttempts.failureClass,
			failureReason: schema.sessionProcessingQueueAttempts.failureReason
		})
		.from(schema.sessionProcessingQueueAttempts)
		.where(eq(schema.sessionProcessingQueueAttempts.jobId, jobId))
		.limit(1);
	const audioChunks = await db
		.select({
			chunkIndex: schema.sessionProcessingAudioChunks.chunkIndex,
			status: schema.sessionProcessingAudioChunks.status,
			failureClass: schema.sessionProcessingAudioChunks.failureClass,
			failureReason: schema.sessionProcessingAudioChunks.failureReason
		})
		.from(schema.sessionProcessingAudioChunks)
		.where(
			and(
				eq(schema.sessionProcessingAudioChunks.campaignId, 'campaign-m001'),
				eq(schema.sessionProcessingAudioChunks.sessionId, sessionId)
			)
		);
	const campaignLogAttempts = await db
		.select({
			attemptNumber: schema.sessionProcessingCampaignLogGenerationAttempts.attemptNumber,
			status: schema.sessionProcessingCampaignLogGenerationAttempts.status,
			failureClass: schema.sessionProcessingCampaignLogGenerationAttempts.failureClass,
			failureReason: schema.sessionProcessingCampaignLogGenerationAttempts.failureReason
		})
		.from(schema.sessionProcessingCampaignLogGenerationAttempts)
		.where(
			and(
				eq(schema.sessionProcessingCampaignLogGenerationAttempts.campaignId, 'campaign-m001'),
				eq(schema.sessionProcessingCampaignLogGenerationAttempts.sessionId, sessionId)
			)
		);

	return JSON.stringify({
		status,
		queue,
		attempt,
		audioChunks,
		campaignLogAttempts
	});
}

function sumNullableNumbers(values: readonly (number | null)[]): number {
	return values.reduce<number>((total, value) => total + (value ?? 0), 0);
}

function checkFfmpeg(): string {
	const ffmpeg = spawnSync('ffmpeg', ['-version'], {
		encoding: 'utf8',
		stdio: ['ignore', 'pipe', 'pipe']
	});

	if (ffmpeg.status !== 0) {
		const detail = firstLine(ffmpeg.stderr) ?? firstLine(ffmpeg.stdout) ?? 'ffmpeg is unavailable';
		throw new Error(`ffmpeg check failed: ${detail}`);
	}

	return firstLine(ffmpeg.stdout) ?? 'ffmpeg version unavailable';
}

function ffmpegStatus(config: RuntimeTargetConfig): string {
	if (
		config.transcription.provider === 'mistral_voxtral' ||
		args.has('--smoke') ||
		args.has('--smoke-runtime') ||
		args.has('--real-fixture-runtime') ||
		args.has('--us027-real-provider-pipeline')
	) {
		return checkFfmpeg();
	}

	return 'ffmpeg not required for fake provider runtime';
}

function probeAudioDurationSeconds(filePath: string): number {
	const ffprobe = spawnSync(
		'ffprobe',
		['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', filePath],
		{
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'pipe']
		}
	);

	if (ffprobe.status !== 0) {
		const detail =
			firstLine(ffprobe.stderr) ?? firstLine(ffprobe.stdout) ?? 'ffprobe is unavailable';
		throw new Error(`ffprobe duration check failed: ${detail}`);
	}

	const duration = Number(firstLine(ffprobe.stdout));
	if (!Number.isFinite(duration) || duration <= 0) {
		throw new Error('ffprobe returned an invalid audio duration.');
	}

	return duration;
}

function readRuntimeConfig(env: RuntimeEnvironment): RuntimeTargetConfig {
	const result = parseRuntimeTargetConfig(env);
	if (!result.ok) {
		throw new Error(
			`Invalid runtime configuration: ${result.errors
				.map((error) => `${error.variable}:${error.code}`)
				.join(', ')}`
		);
	}
	return result.config;
}

function assertWorkerRuntime(config: RuntimeTargetConfig, env: RuntimeEnvironment): void {
	if (!config.worker.enabled) {
		throw new Error('SESSION_PROCESSING_WORKER_ENABLED=true is required for worker polling.');
	}
	if (config.queue.adapter !== 'postgres') {
		throw new Error('SESSION_PROCESSING_QUEUE_ADAPTER=postgres is required for worker polling.');
	}
	if (config.storage.adapter !== 'private_local') {
		throw new Error(
			'CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER=private_local is required for local worker runtime.'
		);
	}
	if (!config.redaction.contentLoggingDisabled) {
		throw new Error('US020_CONTENT_LOGGING_DISABLED=true is required for local worker runtime.');
	}
	requiredEnv(env, 'DATABASE_URL');
	requiredEnv(env, 'CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT');
}

function sanitizedRuntimeConfig(config: RuntimeTargetConfig) {
	return {
		appTargetMode: config.mode,
		workerEnabled: config.worker.enabled,
		queueAdapter: config.queue.adapter,
		storageAdapter: config.storage.adapter,
		authProvider: config.auth.provider,
		transcriptionProvider: config.transcription.provider,
		summaryProvider: config.summary.provider,
		fixtureEnabled: config.fixture.enabled,
		contentLoggingDisabled: config.redaction.contentLoggingDisabled,
		databaseUrlPresent: requiredEnvPresence('DATABASE_URL'),
		privateStorageRootPresent: requiredEnvPresence('CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT'),
		ignoredSecretsPresent: config.ignoredSecretsPresent
	};
}

function safeRunResult(result: Awaited<ReturnType<SessionProcessingQueueWorker['runOnce']>>) {
	if (!result.claimed) {
		return { claimed: false };
	}

	return {
		claimed: true,
		jobId: String(result.jobId),
		outcome: result.outcome
	};
}

function safeError(error: unknown) {
	return error instanceof Error
		? { name: error.name, message: error.message }
		: { message: 'unknown' };
}

function migrationsDirectory(env: RuntimeEnvironment): string {
	return (
		env.DB_MIGRATIONS_DIR?.trim() || path.resolve(process.cwd(), 'src/lib/server/db/migrations')
	);
}

function workerId(env: RuntimeEnvironment): string {
	return env.SESSION_PROCESSING_WORKER_ID?.trim() || `local-worker-${hostname()}`;
}

function realFixtureSessionId(): string {
	return 'session-us020-real-provider-excerpt';
}

function realFixtureId(env: RuntimeEnvironment): string {
	return env.US020_FIXTURE_ID?.trim() || 'unknown';
}

function pollIntervalMillis(env: RuntimeEnvironment): number {
	return readPositiveInt(env, 'SESSION_PROCESSING_WORKER_POLL_INTERVAL_MILLIS', 1000);
}

function readPositiveInt(env: RuntimeEnvironment, variable: string, fallback: number): number {
	const raw = env[variable]?.trim();
	if (raw === undefined || raw === '') {
		return fallback;
	}
	const value = Number(raw);
	if (!Number.isSafeInteger(value) || value <= 0) {
		throw new Error(`${variable} must be a positive integer.`);
	}
	return value;
}

function readBooleanEnv(env: RuntimeEnvironment, variable: string, fallback: boolean): boolean {
	const raw = env[variable]?.trim();
	if (raw === undefined || raw === '') {
		return fallback;
	}
	if (raw === 'true') {
		return true;
	}
	if (raw === 'false') {
		return false;
	}
	throw new Error(`${variable} must be "true" or "false".`);
}

function readPositiveNumberEnv(env: RuntimeEnvironment, variable: string): number {
	const value = Number(requiredEnv(env, variable));
	if (!Number.isFinite(value) || value <= 0) {
		throw new Error(`${variable} must be a positive finite number.`);
	}
	return value;
}

function requiredEnv(env: RuntimeEnvironment, variable: string): string {
	const value = env[variable]?.trim();
	if (value === undefined || value === '') {
		throw new Error(`${variable} is required.`);
	}
	return value;
}

function requiredEnvPresence(variable: string): boolean {
	return process.env[variable]?.trim() !== undefined && process.env[variable]?.trim() !== '';
}

function firstLine(value: string): string | null {
	const line = value
		.split('\n')
		.map((entry) => entry.trim())
		.find((entry) => entry.length > 0);
	return line ?? null;
}

function delay(milliseconds: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
