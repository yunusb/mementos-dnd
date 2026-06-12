import type {
	RunCampaignLogGenerationStepCommand,
	RunTranscriptionStepCommand,
	RetryProcessingStepCommand
} from './commands';
import type { SessionProcessingStepResult } from './results';

export const sessionProcessingContextName = 'session-processing' as const;

export interface SessionProcessingServiceApi {
	runTranscriptionStep(command: RunTranscriptionStepCommand): Promise<SessionProcessingStepResult>;
	runCampaignLogGenerationStep(
		command: RunCampaignLogGenerationStepCommand
	): Promise<SessionProcessingStepResult>;
	retryProcessingStep(command: RetryProcessingStepCommand): Promise<SessionProcessingStepResult>;
}

export type {
	ProcessingAttemptReference,
	ProcessingJobReference,
	ProcessingRawAudioReference,
	ProcessingStep,
	PreferredVocabularyTerm,
	TranscriptProcessingReference,
	VocabularyContext
} from './domain/entities';

export type {
	CampaignId,
	CampaignSessionId,
	ProcessingAttemptId,
	ProcessingJobId,
	TranscriptDraftReferenceId
} from './domain/value-objects';
