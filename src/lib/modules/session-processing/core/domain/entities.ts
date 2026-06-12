import type {
	CampaignId,
	CampaignSessionId,
	ProcessingAttemptId,
	ProcessingJobId,
	TranscriptDraftReferenceId
} from './value-objects';

export type ProcessingStep = 'transcription' | 'campaign_log_generation';
export type ProcessingStatusCode =
	| 'transcribing'
	| 'generating_campaign_log'
	| 'ready_for_review'
	| 'failed';

export interface ProcessingJobReference {
	jobId: ProcessingJobId;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface ProcessingAttemptReference extends ProcessingJobReference {
	attemptId: ProcessingAttemptId;
}

export interface ProcessingJobStatus extends ProcessingJobReference {
	status: ProcessingStatusCode;
	updatedAt: string;
	failedStep?: ProcessingStep;
	failureClass?: string;
	failureReason?: string;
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
	| ProcessingJobStatus
	| PreferredVocabularyTerm
	| VocabularyContext
	| ProcessingRawAudioReference
	| TranscriptProcessingReference;
