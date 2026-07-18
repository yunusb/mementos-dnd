import { createSessionProcessingQueueWorker } from '$lib/modules/session-processing/core/queue';
import { createSessionProcessingServiceApi } from '$lib/modules/session-processing/core/service';
import {
	moneyMinorUnits,
	processedAudioSeconds,
	processingAllowancePolicy
} from '$lib/modules/session-processing/core/api';
import type { SessionProcessingQueueWorker } from '$lib/modules/session-processing/core/queue';
import type { RuntimeEnvironment, RuntimeTargetConfig } from '$lib/server/runtime-target-config';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { DrizzleCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/repo-drizzle';
import { DrizzleAudioChunkRepository } from '$lib/server/modules/session-processing/infra/repo-audio-chunks-drizzle';
import { DrizzleCampaignLogGenerationAttemptRepository } from '$lib/server/modules/session-processing/infra/repo-campaign-log-generation-attempts-drizzle';
import { DrizzleProcessingQueueRepository } from '$lib/server/modules/session-processing/infra/repo-processing-queue-drizzle';
import { DrizzleProcessingStatusRepository } from '$lib/server/modules/session-processing/infra/repo-processing-status-drizzle';
import { DrizzleCampaignRecordTranscriptReaderForMistralSmall } from '$lib/server/modules/session-processing/infra/campaign-record-transcript-reader';
import {
	DraftCampaignLogMaterialStorageProvider,
	DraftTranscriptMaterialStorageProvider
} from '$lib/server/modules/session-processing/infra/material-storage-providers';
import {
	createSessionProcessingCampaignLogProviderForRuntimeTarget,
	createDrizzleProcessingAllowanceRuntime,
	createSessionProcessingTranscriptionProviderForRuntimeTarget,
	type FakeLocalSessionProcessingDiagnosticRecord
} from '$lib/server/modules/session-processing/wiring';
import { DrizzleWorkerProcessingAttemptAccounting } from '$lib/server/modules/session-processing/infra/worker-attempt-accounting';

export function createLocalContainerQueueWorker(input: {
	db: Us001DrizzleDatabase;
	config: RuntimeTargetConfig;
	env: RuntimeEnvironment;
	workerId: string;
}): SessionProcessingQueueWorker {
	const materials = new DrizzleCampaignSessionMaterialRepository(input.db);
	const statuses = new DrizzleProcessingStatusRepository(input.db);
	const queue = new DrizzleProcessingQueueRepository(input.db);
	const audioChunkRepository = new DrizzleAudioChunkRepository(input.db);
	const campaignLogAttemptRepository = new DrizzleCampaignLogGenerationAttemptRepository(input.db);
	const diagnostics: FakeLocalSessionProcessingDiagnosticRecord[] = [];
	const clock = { now: () => new Date().toISOString() };
	const transcriptionDelegate = createSessionProcessingTranscriptionProviderForRuntimeTarget({
		config: input.config,
		env: input.env,
		audioChunkRepository,
		diagnosticRecords: diagnostics,
		now: clock.now
	});
	const campaignLogDelegate = createSessionProcessingCampaignLogProviderForRuntimeTarget({
		config: input.config,
		env: input.env,
		diagnosticRecords: diagnostics,
		transcriptReader: new DrizzleCampaignRecordTranscriptReaderForMistralSmall(input.db),
		campaignLogAttemptRepository,
		now: clock.now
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
	const allowancePolicy = processingAllowancePolicyFromRuntimeEnvironment(input.env);
	const allowance = createDrizzleProcessingAllowanceRuntime({
		db: input.db,
		clock,
		policy: allowancePolicy
	});

	return createSessionProcessingQueueWorker({
		queue,
		sessionProcessing,
		attemptAccounting: new DrizzleWorkerProcessingAttemptAccounting({
			db: input.db,
			allowance: allowance.service,
			policy: allowancePolicy,
			clock,
			transcriptionReservationCostMinorUnits: readRequiredInt(
				input.env,
				'SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS',
				0
			),
			campaignLogReservationCostMinorUnits: readRequiredInt(
				input.env,
				'SESSION_PROCESSING_CAMPAIGN_LOG_RESERVATION_COST_MINOR_UNITS',
				0
			)
		}),
		workerId: input.workerId,
		leaseSeconds: readPositiveInt(input.env, 'SESSION_PROCESSING_QUEUE_LEASE_SECONDS', 30),
		retryDelaySeconds: readPositiveInt(
			input.env,
			'SESSION_PROCESSING_QUEUE_RETRY_DELAY_SECONDS',
			60
		)
	});
}

export function processingAllowancePolicyFromRuntimeEnvironment(env: RuntimeEnvironment) {
	return processingAllowancePolicy({
		rollingWindowSeconds: readRequiredInt(
			env,
			'SESSION_PROCESSING_ALLOWANCE_ROLLING_WINDOW_SECONDS',
			1
		),
		userAudioLimitSeconds: processedAudioSeconds(
			readRequiredInt(env, 'SESSION_PROCESSING_USER_AUDIO_LIMIT_SECONDS', 0)
		),
		deploymentCostLimitMinorUnits: moneyMinorUnits(
			readRequiredInt(env, 'SESSION_PROCESSING_DEPLOYMENT_COST_LIMIT_MINOR_UNITS', 0)
		),
		currency: requiredValue(env, 'SESSION_PROCESSING_ALLOWANCE_CURRENCY')
	});
}

function readRequiredInt(env: RuntimeEnvironment, variable: string, minimum: number): number {
	const raw = requiredValue(env, variable);
	const value = Number(raw);
	if (!Number.isSafeInteger(value) || value < minimum) {
		throw new Error(`${variable} must be an integer greater than or equal to ${minimum}.`);
	}
	return value;
}

function requiredValue(env: RuntimeEnvironment, variable: string): string {
	const value = env[variable]?.trim();
	if (value === undefined || value === '') {
		throw new Error(`${variable} is required for worker attempt accounting.`);
	}
	return value;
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
