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
	FakeLocalLateOutcomeControls,
	FakeLocalSessionProcessingRetryPort,
	FakeLocalSessionProcessingStartPort,
	FakeLocalTranscriptionProviderAdapter,
	type FakeLocalCampaignLogGenerationProviderOptions,
	type FakeLocalLateCampaignLogOutcomeRequest,
	type FakeLocalLateTranscriptionOutcomeRequest,
	type FakeLocalProcessingFailure,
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
	initialFailureStep?: ProcessingStep;
	retryFailures?: Partial<Record<ProcessingStep, FakeLocalProcessingFailure>>;
}

export interface FakeLocalSessionProcessingRuntime {
	startPort: FakeLocalSessionProcessingStartPort;
	retryPort: FakeLocalSessionProcessingRetryPort;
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
	deliverLateTranscriptionOutcome(request: FakeLocalLateTranscriptionOutcomeRequest): Promise<void>;
	deliverLateCampaignLogOutcome(request: FakeLocalLateCampaignLogOutcomeRequest): Promise<void>;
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
	const transcriptReferences = new Map<
		string,
		{ transcriptReferenceId: string; language: string }
	>();
	const controls = {
		initialFailureStep: options.initialFailureStep,
		retryFailures: options.retryFailures
	};
	const startPort = new FakeLocalSessionProcessingStartPort(
		service,
		options.draftTranscripts,
		options.draftCampaignLogs,
		transcriptReferences,
		controls
	);
	const retryPort = new FakeLocalSessionProcessingRetryPort(
		service,
		transcriptReferences,
		options.draftTranscripts,
		options.draftCampaignLogs,
		controls
	);
	const lateOutcomes = new FakeLocalLateOutcomeControls(
		service,
		options.draftTranscripts,
		options.draftCampaignLogs,
		transcriptReferences,
		diagnosticRecords
	);

	return {
		startPort,
		retryPort,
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
			recordFakeLocalFailure(service, reference, 'campaign_log_generation', failure),
		deliverLateTranscriptionOutcome: (request) =>
			lateOutcomes.deliverLateTranscriptionOutcome(request),
		deliverLateCampaignLogOutcome: (request) => lateOutcomes.deliverLateCampaignLogOutcome(request)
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
	FakeLocalLateCampaignLogOutcomeRequest,
	FakeLocalLateTranscriptionOutcomeRequest,
	FakeLocalSessionProcessingDiagnosticRecord,
	FakeLocalSessionProcessingDiagnosticStep,
	FakeLocalProcessingFailure,
	FakeLocalTranscriptionProviderOptions
} from './infra/fake-local-processing';
