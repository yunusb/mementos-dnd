import { createSessionProcessingServiceApi } from '$lib/modules/session-processing/core/service';
import type {
	ProcessingJobReference,
	ProcessingStep
} from '$lib/modules/session-processing/core/domain/entities';
import type { ProcessingStatusChangeResult } from '$lib/modules/session-processing/core/results';
import type {
	ClockPort,
	ProcessingStatusRepository
} from '$lib/modules/session-processing/core/spi';
import type {
	DraftCampaignLogMaterialWriter,
	DraftTranscriptMaterialWriter
} from '$lib/modules/campaign-record/core/spi';

import {
	FakeLocalCampaignLogGenerationProviderAdapter,
	FakeLocalSessionProcessingStartPort,
	FakeLocalTranscriptionProviderAdapter,
	type FakeLocalCampaignLogGenerationProviderOptions,
	type FakeLocalSessionProcessingDiagnosticRecord,
	type FakeLocalTranscriptionProviderOptions
} from './infra/fake-local-processing';
import { FakeProcessingStatusRepository } from './infra/fake-processing-status-repository';

export interface FakeLocalSessionProcessingRuntimeOptions {
	statuses?: ProcessingStatusRepository;
	clock?: ClockPort;
	draftTranscripts?: DraftTranscriptMaterialWriter;
	draftCampaignLogs?: DraftCampaignLogMaterialWriter;
	transcription?: FakeLocalTranscriptionProviderOptions;
	campaignLog?: FakeLocalCampaignLogGenerationProviderOptions;
}

export interface FakeLocalProcessingFailure {
	failureClass?: string;
	failureReason?: string;
}

export interface FakeLocalSessionProcessingRuntime {
	startPort: FakeLocalSessionProcessingStartPort;
	service: ReturnType<typeof createSessionProcessingServiceApi>;
	statuses: ProcessingStatusRepository;
	transcription: FakeLocalTranscriptionProviderAdapter;
	campaignLogGeneration: FakeLocalCampaignLogGenerationProviderAdapter;
	diagnosticRecords: FakeLocalSessionProcessingDiagnosticRecord[];
	markCampaignLogGenerationStarted(
		reference: ProcessingJobReference
	): Promise<ProcessingStatusChangeResult>;
	markCampaignLogGenerationSucceeded(
		reference: ProcessingJobReference
	): Promise<ProcessingStatusChangeResult>;
	recordTranscriptionFailure(
		reference: ProcessingJobReference,
		failure?: FakeLocalProcessingFailure
	): Promise<ProcessingStatusChangeResult>;
	recordCampaignLogGenerationFailure(
		reference: ProcessingJobReference,
		failure?: FakeLocalProcessingFailure
	): Promise<ProcessingStatusChangeResult>;
}

export function createFakeLocalSessionProcessingRuntime(
	options: FakeLocalSessionProcessingRuntimeOptions = {}
): FakeLocalSessionProcessingRuntime {
	const diagnosticRecords: FakeLocalSessionProcessingDiagnosticRecord[] = [];
	const transcription = new FakeLocalTranscriptionProviderAdapter(
		diagnosticRecords,
		options.transcription
	);
	const campaignLogGeneration = new FakeLocalCampaignLogGenerationProviderAdapter(
		diagnosticRecords,
		options.campaignLog
	);
	const statuses = options.statuses ?? new FakeProcessingStatusRepository();
	const service = createSessionProcessingServiceApi({
		transcription,
		campaignLogGeneration,
		statuses,
		clock: options.clock
	});

	return {
		startPort: new FakeLocalSessionProcessingStartPort(
			service,
			options.draftTranscripts,
			options.draftCampaignLogs
		),
		service,
		statuses,
		transcription,
		campaignLogGeneration,
		diagnosticRecords,
		markCampaignLogGenerationStarted: (reference) =>
			service.markCampaignLogGenerationStarted(reference),
		markCampaignLogGenerationSucceeded: (reference) =>
			service.markCampaignLogGenerationSucceeded(reference),
		recordTranscriptionFailure: (reference, failure) =>
			recordFakeLocalFailure(service, reference, 'transcription', failure),
		recordCampaignLogGenerationFailure: (reference, failure) =>
			recordFakeLocalFailure(service, reference, 'campaign_log_generation', failure)
	};
}

function recordFakeLocalFailure(
	service: ReturnType<typeof createSessionProcessingServiceApi>,
	reference: ProcessingJobReference,
	failedStep: ProcessingStep,
	failure: FakeLocalProcessingFailure = {}
): Promise<ProcessingStatusChangeResult> {
	return service.recordProcessingStepFailure({
		...reference,
		failedStep,
		failureClass: failure.failureClass,
		failureReason: failure.failureReason
	});
}

export type {
	FakeLocalCampaignLogGenerationProviderOptions,
	FakeLocalSessionProcessingDiagnosticRecord,
	FakeLocalSessionProcessingDiagnosticStep,
	FakeLocalTranscriptionProviderOptions
} from './infra/fake-local-processing';
