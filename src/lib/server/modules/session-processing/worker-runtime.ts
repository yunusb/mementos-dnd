import { createSessionProcessingQueueWorker } from '$lib/modules/session-processing/core/queue';
import { createSessionProcessingServiceApi } from '$lib/modules/session-processing/core/service';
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
	createSessionProcessingTranscriptionProviderForRuntimeTarget,
	type FakeLocalSessionProcessingDiagnosticRecord
} from '$lib/server/modules/session-processing/wiring';

export function createLocalContainerQueueWorker(input: {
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
		transcriptReader: new DrizzleCampaignRecordTranscriptReaderForMistralSmall(input.db),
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
