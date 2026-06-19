import { spawnSync } from 'node:child_process';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { hostname } from 'node:os';
import path from 'node:path';

import { and, eq } from 'drizzle-orm';

import { createSessionProcessingQueueWorker } from '$lib/modules/session-processing/core/queue';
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
import { DrizzleCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/repo-drizzle';
import { DrizzleAudioChunkRepository } from '$lib/server/modules/session-processing/infra/repo-audio-chunks-drizzle';
import { DrizzleCampaignLogGenerationAttemptRepository } from '$lib/server/modules/session-processing/infra/repo-campaign-log-generation-attempts-drizzle';
import { DrizzleProcessingQueueRepository } from '$lib/server/modules/session-processing/infra/repo-processing-queue-drizzle';
import { DrizzleProcessingStatusRepository } from '$lib/server/modules/session-processing/infra/repo-processing-status-drizzle';
import {
	DraftCampaignLogMaterialStorageProvider,
	DraftTranscriptMaterialStorageProvider
} from '$lib/server/modules/session-processing/infra/material-storage-providers';
import {
	createSessionProcessingCampaignLogProviderForRuntimeTarget,
	createSessionProcessingTranscriptionProviderForRuntimeTarget,
	type FakeLocalSessionProcessingDiagnosticRecord
} from '$lib/server/modules/session-processing/wiring';

const args = new Set(process.argv.slice(2));

void main().catch((error) => {
	console.error('[session-processing-worker] failed', safeError(error));
	process.exitCode = 1;
});

async function main(): Promise<void> {
	const ffmpegVersion = checkFfmpeg();
	console.log(`[session-processing-worker] ${ffmpegVersion}`);

	const config = readRuntimeConfig(process.env);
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

		const worker = createLocalContainerQueueWorker({
			db: connection.db,
			config,
			env: process.env,
			workerId: workerId(process.env)
		});

		if (args.has('--run-once') || args.has('--smoke-runtime')) {
			const result = await worker.runOnce();
			console.log('[session-processing-worker] run-once result', safeRunResult(result));
			if (args.has('--smoke-runtime')) {
				await assertRuntimeSmokeResult(connection.db, result.claimed);
			}
			return;
		}

		await runPollingLoop(worker, pollIntervalMillis(process.env));
	} finally {
		await connection.close();
	}
}

function createLocalContainerQueueWorker(input: {
	db: Us001DrizzleDatabase;
	config: RuntimeTargetConfig;
	env: RuntimeEnvironment;
	workerId: string;
}): SessionProcessingQueueWorker {
	const materials = new DrizzleCampaignSessionMaterialRepository(input.db);
	const statuses = new DrizzleProcessingStatusRepository(input.db);
	const queue = new DrizzleProcessingQueueRepository(input.db);
	const diagnostics: FakeLocalSessionProcessingDiagnosticRecord[] = [];
	const transcriptionDelegate = createSessionProcessingTranscriptionProviderForRuntimeTarget({
		config: input.config,
		env: input.env,
		audioChunkRepository: new DrizzleAudioChunkRepository(input.db),
		diagnosticRecords: diagnostics
	});
	const campaignLogDelegate = createSessionProcessingCampaignLogProviderForRuntimeTarget({
		config: input.config,
		env: input.env,
		diagnosticRecords: diagnostics,
		campaignLogAttemptRepository: new DrizzleCampaignLogGenerationAttemptRepository(input.db)
	});
	const sessionProcessing = createSessionProcessingServiceApi({
		statuses,
		transcription: new DraftTranscriptMaterialStorageProvider({
			delegate: transcriptionDelegate,
			draftTranscripts: materials
		}),
		campaignLogGeneration: new DraftCampaignLogMaterialStorageProvider({
			delegate: campaignLogDelegate,
			draftCampaignLogs: materials
		})
	});

	return createSessionProcessingQueueWorker({
		queue,
		sessionProcessing,
		workerId: input.workerId,
		leaseSeconds: readPositiveInt(input.env, 'SESSION_PROCESSING_QUEUE_LEASE_SECONDS', 30),
		retryDelaySeconds: readPositiveInt(
			input.env,
			'SESSION_PROCESSING_QUEUE_RETRY_DELAY_SECONDS',
			60
		)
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
