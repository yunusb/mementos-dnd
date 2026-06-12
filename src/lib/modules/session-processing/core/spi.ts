import type { RunCampaignLogGenerationStepCommand, RunTranscriptionStepCommand } from './commands';

export type ProcessingAttemptKind = 'initial' | 'retry';

export interface TranscriptionProviderRequest extends RunTranscriptionStepCommand {
	attemptKind: ProcessingAttemptKind;
}

export interface CampaignLogGenerationProviderRequest extends RunCampaignLogGenerationStepCommand {
	attemptKind: ProcessingAttemptKind;
}

export interface TranscriptionProviderPort {
	startTranscription(request: TranscriptionProviderRequest): Promise<void>;
}

export interface CampaignLogGenerationProviderPort {
	generateCampaignLog(request: CampaignLogGenerationProviderRequest): Promise<void>;
}

export interface SessionProcessingSpi {
	transcription?: TranscriptionProviderPort;
	campaignLogGeneration?: CampaignLogGenerationProviderPort;
}
