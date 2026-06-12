import type { RunCampaignLogGenerationStepCommand, RunTranscriptionStepCommand } from './commands';
import type { DraftTranscriptOutcome, ProcessingJobStatus } from './domain/entities';
import type { CampaignId, CampaignSessionId } from './domain/value-objects';

export type ProcessingAttemptKind = 'initial' | 'retry';

export interface TranscriptionProviderRequest extends RunTranscriptionStepCommand {
	attemptKind: ProcessingAttemptKind;
}

export interface CampaignLogGenerationProviderRequest extends RunCampaignLogGenerationStepCommand {
	attemptKind: ProcessingAttemptKind;
}

export interface TranscriptionProviderPort {
	startTranscription(request: TranscriptionProviderRequest): Promise<DraftTranscriptOutcome>;
}

export interface CampaignLogGenerationProviderPort {
	generateCampaignLog(request: CampaignLogGenerationProviderRequest): Promise<void>;
}

export interface ProcessingStatusLookup {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface ProcessingStatusRepository {
	getLatestProcessingStatus(lookup: ProcessingStatusLookup): Promise<ProcessingJobStatus | null>;
	saveProcessingStatus(status: ProcessingJobStatus): Promise<void>;
}

export interface ClockPort {
	now(): string;
}

export interface SessionProcessingSpi {
	transcription?: TranscriptionProviderPort;
	campaignLogGeneration?: CampaignLogGenerationProviderPort;
	statuses?: ProcessingStatusRepository;
	clock?: ClockPort;
}
