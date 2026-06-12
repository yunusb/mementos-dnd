import type {
	CampaignId,
	CampaignSessionId,
	ProcessingAttemptId,
	ProcessingJobId,
	TranscriptDraftReferenceId
} from './value-objects';

export type ProcessingStep = 'transcription' | 'campaign_log_generation';

export interface ProcessingJobReference {
	jobId: ProcessingJobId;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface ProcessingAttemptReference extends ProcessingJobReference {
	attemptId: ProcessingAttemptId;
}

export interface PreferredVocabularyTerm {
	text: string;
}

export interface VocabularyContext {
	primaryLanguage: string;
	preferredVocabulary: readonly PreferredVocabularyTerm[];
}

export interface ProcessingRawAudioReference {
	referenceId: string;
	storageKey: string;
	fileName: string;
	contentType: string;
	sizeBytes: number;
	durationSeconds?: number;
}

export interface TranscriptProcessingReference {
	transcriptReferenceId: TranscriptDraftReferenceId;
	language: string;
}

export type SessionProcessingEntity =
	| ProcessingJobReference
	| ProcessingAttemptReference
	| PreferredVocabularyTerm
	| VocabularyContext
	| ProcessingRawAudioReference
	| TranscriptProcessingReference;
