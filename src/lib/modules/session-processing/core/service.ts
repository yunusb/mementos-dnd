import type { SessionProcessingServiceApi } from './api';
import type {
	AbandonProcessingJobCommand,
	MarkCampaignLogGenerationStartedCommand,
	MarkCampaignLogGenerationSucceededCommand,
	MarkTranscriptionStartedCommand,
	MarkTranscriptionSucceededCommand,
	RecordProcessingStepFailureCommand,
	RunCampaignLogGenerationStepCommand,
	RunTranscriptionStepCommand,
	RetryProcessingStepCommand,
	StartProcessingJobCommand
} from './commands';
import type { InspectProcessingStatusQuery } from './queries';
import type {
	CampaignLogGenerationProviderRequest,
	ClockPort,
	ProcessingAttemptKind,
	ProcessingStatusRepository,
	SessionProcessingSpi,
	TranscriptionProviderRequest
} from './spi';
import type {
	InspectProcessingStatusResult,
	ProcessingStatusChangeResult,
	SessionProcessingStepResult
} from './results';
import type {
	ProcessingJobStatus,
	ProcessingStep,
	ProcessingStatusCode,
	VocabularyContext
} from './domain/entities';

const terminalStatuses = new Set<ProcessingStatusCode>(['ready_for_review', 'failed', 'abandoned']);

const emptyProcessingStatusRepository: ProcessingStatusRepository = {
	getLatestProcessingStatus: async () => null,
	saveProcessingStatus: async () => {}
};

const systemClock: ClockPort = {
	now: () => new Date().toISOString()
};

export function createSessionProcessingServiceApi(
	spi: SessionProcessingSpi = {}
): SessionProcessingServiceApi {
	return {
		startProcessingJob: async (command) => startProcessingJob(spi, command),
		abandonProcessingJob: async (command) => abandonProcessingJob(spi, command),
		markTranscriptionStarted: async (command) => markTranscriptionStarted(spi, command),
		markTranscriptionSucceeded: async (command) => markTranscriptionSucceeded(spi, command),
		markCampaignLogGenerationStarted: async (command) =>
			markCampaignLogGenerationStarted(spi, command),
		markCampaignLogGenerationSucceeded: async (command) =>
			markCampaignLogGenerationSucceeded(spi, command),
		recordProcessingStepFailure: async (command) => recordProcessingStepFailure(spi, command),
		inspectProcessingStatus: async (query) => inspectProcessingStatus(spi, query),
		runTranscriptionStep: async (command) => runTranscriptionStep(spi, command, 'initial'),
		runCampaignLogGenerationStep: async (command) =>
			runCampaignLogGenerationStep(spi, command, 'initial'),
		retryProcessingStep: async (command) => retryProcessingStep(spi, command)
	};
}

async function startProcessingJob(
	spi: SessionProcessingSpi,
	command: StartProcessingJobCommand
): Promise<ProcessingStatusChangeResult> {
	return markTranscriptionStarted(spi, command);
}

async function abandonProcessingJob(
	spi: SessionProcessingSpi,
	command: AbandonProcessingJobCommand
): Promise<ProcessingStatusChangeResult> {
	const existing = await getCurrentJobStatus(spi, command);

	if (terminalStatus(existing)) {
		return { ok: true, status: existing };
	}

	const now = clock(spi).now();

	return saveProcessingStatus(spi, {
		jobId: command.jobId,
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		status: 'abandoned',
		abandonedStep: abandonedStep(existing, command),
		abandonedAt: now,
		abandonedBy: command.abandonedBy,
		updatedAt: now
	});
}

async function markTranscriptionStarted(
	spi: SessionProcessingSpi,
	command: MarkTranscriptionStartedCommand
): Promise<ProcessingStatusChangeResult> {
	const existing = await getCurrentJobStatus(spi, command);

	if (existing !== null) {
		return { ok: true, status: existing };
	}

	return saveProcessingStatus(spi, {
		...command,
		status: 'transcribing',
		updatedAt: clock(spi).now()
	});
}

async function markTranscriptionSucceeded(
	spi: SessionProcessingSpi,
	command: MarkTranscriptionSucceededCommand
): Promise<ProcessingStatusChangeResult> {
	const existing = await getCurrentJobStatus(spi, command);

	if (existing !== null) {
		return { ok: true, status: existing };
	}

	return saveProcessingStatus(spi, {
		...command,
		status: 'transcribing',
		updatedAt: clock(spi).now()
	});
}

async function markCampaignLogGenerationStarted(
	spi: SessionProcessingSpi,
	command: MarkCampaignLogGenerationStartedCommand
): Promise<ProcessingStatusChangeResult> {
	const existing = await getCurrentJobStatus(spi, command);

	if (existing?.status === 'generating_campaign_log' || terminalStatus(existing)) {
		return { ok: true, status: existing };
	}

	return saveProcessingStatus(spi, {
		...command,
		status: 'generating_campaign_log',
		updatedAt: clock(spi).now()
	});
}

async function markCampaignLogGenerationSucceeded(
	spi: SessionProcessingSpi,
	command: MarkCampaignLogGenerationSucceededCommand
): Promise<ProcessingStatusChangeResult> {
	const existing = await getCurrentJobStatus(spi, command);

	if (terminalStatus(existing)) {
		return { ok: true, status: existing };
	}

	return saveProcessingStatus(spi, {
		...command,
		status: 'ready_for_review',
		updatedAt: clock(spi).now()
	});
}

async function recordProcessingStepFailure(
	spi: SessionProcessingSpi,
	command: RecordProcessingStepFailureCommand
): Promise<ProcessingStatusChangeResult> {
	const existing = await getCurrentJobStatus(spi, command);

	if (terminalStatus(existing)) {
		return { ok: true, status: existing };
	}

	return saveProcessingStatus(spi, {
		jobId: command.jobId,
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		status: 'failed',
		failedStep: command.failedStep,
		failureClass: command.failureClass,
		failureReason: command.failureReason,
		updatedAt: clock(spi).now()
	});
}

async function inspectProcessingStatus(
	spi: SessionProcessingSpi,
	query: InspectProcessingStatusQuery
): Promise<InspectProcessingStatusResult> {
	const status = await statusRepository(spi).getLatestProcessingStatus(query);

	return {
		ok: true,
		status
	};
}

async function runTranscriptionStep(
	spi: SessionProcessingSpi,
	command: RunTranscriptionStepCommand,
	attemptKind: ProcessingAttemptKind
): Promise<SessionProcessingStepResult> {
	if (spi.transcription === undefined) {
		return providerUnavailable('transcription');
	}

	const request: TranscriptionProviderRequest = {
		...command,
		attemptKind,
		vocabularyContext: copyVocabularyContext(command.vocabularyContext)
	};

	const transcript = await spi.transcription.startTranscription(request);

	return { ok: true, transcript };
}

async function runCampaignLogGenerationStep(
	spi: SessionProcessingSpi,
	command: RunCampaignLogGenerationStepCommand,
	attemptKind: ProcessingAttemptKind
): Promise<SessionProcessingStepResult> {
	if (spi.campaignLogGeneration === undefined) {
		return providerUnavailable('campaign_log_generation');
	}

	const request: CampaignLogGenerationProviderRequest = {
		...command,
		attemptKind,
		vocabularyContext: copyVocabularyContext(command.vocabularyContext)
	};

	const campaignLog = await spi.campaignLogGeneration.generateCampaignLog(request);

	return { ok: true, campaignLog };
}

async function retryProcessingStep(
	spi: SessionProcessingSpi,
	command: RetryProcessingStepCommand
): Promise<SessionProcessingStepResult> {
	const existing = await getCurrentJobStatus(spi, command);

	if (existing?.status !== 'failed' || existing.failedStep !== command.failedStep) {
		return retryNotAllowed(command.failedStep);
	}

	await saveProcessingStatus(spi, {
		jobId: command.jobId,
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		status: retryActiveStatus(command.failedStep),
		updatedAt: clock(spi).now()
	});

	if (command.failedStep === 'transcription') {
		return runTranscriptionStep(spi, command, 'retry');
	}

	return runCampaignLogGenerationStep(spi, command, 'retry');
}

function retryActiveStatus(
	failedStep: RetryProcessingStepCommand['failedStep']
): ProcessingStatusCode {
	return failedStep === 'transcription' ? 'transcribing' : 'generating_campaign_log';
}

function abandonedStep(
	existing: ProcessingJobStatus | null,
	command: AbandonProcessingJobCommand
): ProcessingStep {
	if (existing?.status === 'generating_campaign_log') {
		return 'campaign_log_generation';
	}

	if (existing?.status === 'transcribing') {
		return 'transcription';
	}

	return command.activeStep;
}

function copyVocabularyContext(context: VocabularyContext): VocabularyContext {
	return {
		primaryLanguage: context.primaryLanguage,
		preferredVocabulary: context.preferredVocabulary.map((term) => ({ text: term.text }))
	};
}

function providerUnavailable(
	step: 'transcription' | 'campaign_log_generation'
): SessionProcessingStepResult {
	return {
		ok: false,
		reason: 'provider_unavailable',
		step
	};
}

function retryNotAllowed(
	step: RetryProcessingStepCommand['failedStep']
): SessionProcessingStepResult {
	return {
		ok: false,
		reason: 'retry_not_allowed',
		step
	};
}

async function getCurrentJobStatus(
	spi: SessionProcessingSpi,
	command: StartProcessingJobCommand
): Promise<ProcessingJobStatus | null> {
	const status = await statusRepository(spi).getLatestProcessingStatus({
		campaignId: command.campaignId,
		sessionId: command.sessionId
	});

	if (status?.jobId !== command.jobId) {
		return null;
	}

	return status;
}

async function saveProcessingStatus(
	spi: SessionProcessingSpi,
	status: ProcessingJobStatus
): Promise<ProcessingStatusChangeResult> {
	await statusRepository(spi).saveProcessingStatus(status);

	return {
		ok: true,
		status
	};
}

function terminalStatus(status: ProcessingJobStatus | null): status is ProcessingJobStatus {
	return status !== null && terminalStatuses.has(status.status);
}

function statusRepository(spi: SessionProcessingSpi): ProcessingStatusRepository {
	return spi.statuses ?? emptyProcessingStatusRepository;
}

function clock(spi: SessionProcessingSpi): ClockPort {
	return spi.clock ?? systemClock;
}
