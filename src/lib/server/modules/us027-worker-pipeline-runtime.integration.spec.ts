import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { afterEach, describe, expect, it } from 'vitest';

import * as schema from '$lib/server/db/schema';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { parseRuntimeTargetConfig } from '$lib/server/runtime-target-config';
import { createLocalContainerQueueWorker } from '$lib/server/modules/session-processing/worker-runtime';
import {
	assertUs027WorkerPipelineResult,
	seedUs027WorkerPipeline
} from '$lib/server/modules/session-processing/us027-worker-pipeline-runtime';

const temporaryRoots: string[] = [];

describe('US027-T002 worker-pipeline runtime', () => {
	afterEach(async () => {
		await Promise.all(
			temporaryRoots.splice(0).map((root) => rm(root, { recursive: true, force: true }))
		);
	});

	it('seeds an authenticated member through allowance activation and reconciles both steps once', async () => {
		const { db } = await createMigratedDatabase();
		const privateStorageRoot = await mkdtemp(path.join(tmpdir(), 'mementos-us027-pipeline-'));
		temporaryRoots.push(privateStorageRoot);
		const fixturePath = path.join(privateStorageRoot, 'approved-private-fixture.m4a');
		await writeFile(fixturePath, new Uint8Array([1, 2, 3, 4]));
		const env = runtimeEnvironment(privateStorageRoot);
		const parsed = parseRuntimeTargetConfig(env);
		expect(parsed.ok).toBe(true);
		if (!parsed.ok) throw new Error('expected valid deterministic worker runtime');

		const firstSeed = await seedUs027WorkerPipeline({
			db,
			env,
			fixture: {
				id: 'bounded-approved-fixture',
				localPath: fixturePath,
				durationSeconds: 120
			},
			now: () => '2026-07-18T10:00:00.000Z'
		});
		const replaySeed = await seedUs027WorkerPipeline({
			db,
			env,
			fixture: {
				id: 'bounded-approved-fixture',
				localPath: fixturePath,
				durationSeconds: 120
			},
			now: () => '2026-07-18T10:00:00.000Z'
		});

		expect(firstSeed).toMatchObject({
			activationStatus: 'processing_started',
			idempotentReplay: false,
			rawAudioBytes: 4
		});
		expect(replaySeed).toMatchObject({
			jobId: firstSeed.jobId,
			activationStatus: 'processing_started',
			idempotentReplay: true,
			rawAudioBytes: 4
		});

		const worker = createLocalContainerQueueWorker({
			db,
			config: parsed.config,
			env,
			workerId: 'worker-us027-deterministic'
		});
		const result = await worker.runOnce();
		const idleReplay = await worker.runOnce();

		expect(result).toMatchObject({ claimed: true, outcome: 'completed' });
		expect(idleReplay).toStrictEqual({ claimed: false });

		const evidence = await assertUs027WorkerPipelineResult({
			db,
			env,
			seed: firstSeed,
			result,
			idleReplay,
			expectedTranscriptionProvider: 'fake_local',
			expectedCampaignLogProvider: 'fake_local'
		});

		expect(evidence).toMatchObject({
			authenticatedMemberCount: 1,
			campaignMembershipCount: 1,
			campaignSessionCount: 1,
			activationState: 'processing_started',
			jobStatus: 'ready_for_review',
			queueState: 'completed',
			queueAttemptCount: 1,
			operationalRecordCount: expect.any(Number),
			allowanceReservationCount: 2,
			allowanceUsageCount: 2,
			reconciledSteps: ['campaign_log_generation', 'transcription'],
			usageSteps: ['campaign_log_generation', 'transcription'],
			transcriptionProcessedAudioSeconds: 120,
			transcriptionCostMinorUnits: 1,
			campaignLogCostMinorUnits: 1,
			observedProviderCostEur: 0.02,
			alreadySpentEur: 0,
			cumulativeCapEur: 0.02,
			draftTranscriptSegmentCount: 1,
			draftCampaignLogSectionCount: 9,
			rawAudioObjectBytes: 4,
			workerIdleAfterCompletion: true,
			contentLoggingDisabled: true
		});
		expect(evidence.operationalRecordCount).toBeGreaterThan(0);
		expect(JSON.stringify(evidence)).not.toMatch(
			/approved-private-fixture|private\/raw-audio|transcript content|campaign log content|storageKey/i
		);
	});
});

function runtimeEnvironment(privateStorageRoot: string) {
	return {
		APP_TARGET_MODE: 'fake_local',
		SESSION_PROCESSING_WORKER_ENABLED: 'true',
		SESSION_PROCESSING_QUEUE_ADAPTER: 'postgres',
		CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER: 'private_local',
		CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT: privateStorageRoot,
		SESSION_PROCESSING_ALLOWANCE_ROLLING_WINDOW_SECONDS: '2592000',
		SESSION_PROCESSING_USER_AUDIO_LIMIT_SECONDS: '108000',
		SESSION_PROCESSING_DEPLOYMENT_COST_LIMIT_MINOR_UNITS: '1000',
		SESSION_PROCESSING_ALLOWANCE_CURRENCY: 'EUR',
		SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS: '1',
		SESSION_PROCESSING_CAMPAIGN_LOG_RESERVATION_COST_MINOR_UNITS: '1',
		SESSION_PROCESSING_QUEUE_MAX_ATTEMPTS: '1',
		SESSION_PROCESSING_QUEUE_LEASE_SECONDS: '30',
		SESSION_PROCESSING_QUEUE_RETRY_DELAY_SECONDS: '60',
		US020_CONTENT_LOGGING_DISABLED: 'true',
		US027_PROVIDER_ALREADY_SPENT_EUR: '0',
		US027_PROVIDER_CUMULATIVE_CAP_EUR: '0.02'
	};
}

async function createMigratedDatabase(): Promise<{ db: Us001DrizzleDatabase }> {
	const client = new PGlite();
	const db = drizzle(client, { schema });
	const migrationsDirectory = fileURLToPath(new URL('../db/migrations/', import.meta.url));
	const migrationFiles = (await readdir(migrationsDirectory))
		.filter((file) => file.endsWith('.sql'))
		.sort();

	for (const migrationFile of migrationFiles) {
		await client.exec(await readFile(path.join(migrationsDirectory, migrationFile), 'utf8'));
	}

	return { db };
}
