import type { SessionProcessingServiceApi } from './api';
import type {
	RunCampaignLogGenerationStepCommand,
	RunTranscriptionStepCommand,
	RetryProcessingStepCommand
} from './commands';
import type {
	CampaignLogGenerationProviderRequest,
	ProcessingAttemptKind,
	SessionProcessingSpi,
	TranscriptionProviderRequest
} from './spi';
import type { SessionProcessingStepResult } from './results';
import type { VocabularyContext } from './domain/entities';

export function createSessionProcessingServiceApi(
	spi: SessionProcessingSpi = {}
): SessionProcessingServiceApi {
	return {
		runTranscriptionStep: async (command) => runTranscriptionStep(spi, command, 'initial'),
		runCampaignLogGenerationStep: async (command) =>
			runCampaignLogGenerationStep(spi, command, 'initial'),
		retryProcessingStep: async (command) => retryProcessingStep(spi, command)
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

	await spi.transcription.startTranscription(request);

	return { ok: true };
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

	await spi.campaignLogGeneration.generateCampaignLog(request);

	return { ok: true };
}

async function retryProcessingStep(
	spi: SessionProcessingSpi,
	command: RetryProcessingStepCommand
): Promise<SessionProcessingStepResult> {
	if (command.failedStep === 'transcription') {
		return runTranscriptionStep(spi, command, 'retry');
	}

	return runCampaignLogGenerationStep(spi, command, 'retry');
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
