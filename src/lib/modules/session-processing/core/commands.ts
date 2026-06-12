import type {
	ProcessingAttemptReference,
	ProcessingJobReference,
	ProcessingRawAudioReference,
	ProcessingStep,
	TranscriptProcessingReference,
	VocabularyContext
} from './domain/entities';

export type StartProcessingJobCommand = ProcessingJobReference;

export type MarkTranscriptionStartedCommand = ProcessingJobReference;

export type MarkTranscriptionSucceededCommand = ProcessingJobReference;

export type MarkCampaignLogGenerationStartedCommand = ProcessingJobReference;

export type MarkCampaignLogGenerationSucceededCommand = ProcessingJobReference;

export interface RecordProcessingStepFailureCommand extends ProcessingJobReference {
	failedStep: ProcessingStep;
	failureClass?: string;
	failureReason?: string;
}

export interface RunTranscriptionStepCommand extends ProcessingAttemptReference {
	rawAudio: ProcessingRawAudioReference;
	vocabularyContext: VocabularyContext;
}

export interface RunCampaignLogGenerationStepCommand extends ProcessingAttemptReference {
	transcript: TranscriptProcessingReference;
	vocabularyContext: VocabularyContext;
}

export type RetryProcessingStepCommand =
	| (RunTranscriptionStepCommand & {
			failedStep: 'transcription';
	  })
	| (RunCampaignLogGenerationStepCommand & {
			failedStep: 'campaign_log_generation';
	  });

export type SessionProcessingCommand =
	| StartProcessingJobCommand
	| MarkTranscriptionStartedCommand
	| MarkTranscriptionSucceededCommand
	| MarkCampaignLogGenerationStartedCommand
	| MarkCampaignLogGenerationSucceededCommand
	| RecordProcessingStepFailureCommand
	| RunTranscriptionStepCommand
	| RunCampaignLogGenerationStepCommand
	| RetryProcessingStepCommand;
