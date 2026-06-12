import type {
	ProcessingAttemptReference,
	ProcessingRawAudioReference,
	TranscriptProcessingReference,
	VocabularyContext
} from './domain/entities';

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
	| RunTranscriptionStepCommand
	| RunCampaignLogGenerationStepCommand
	| RetryProcessingStepCommand;
