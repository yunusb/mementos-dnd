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
	InspectProcessingStatusResult,
	ProcessingStatusChangeResult,
	SessionProcessingStepResult
} from './results';

export const sessionProcessingContextName = 'session-processing' as const;

export interface SessionProcessingServiceApi {
	startProcessingJob(command: StartProcessingJobCommand): Promise<ProcessingStatusChangeResult>;
	abandonProcessingJob(command: AbandonProcessingJobCommand): Promise<ProcessingStatusChangeResult>;
	markTranscriptionStarted(
		command: MarkTranscriptionStartedCommand
	): Promise<ProcessingStatusChangeResult>;
	markTranscriptionSucceeded(
		command: MarkTranscriptionSucceededCommand
	): Promise<ProcessingStatusChangeResult>;
	markCampaignLogGenerationStarted(
		command: MarkCampaignLogGenerationStartedCommand
	): Promise<ProcessingStatusChangeResult>;
	markCampaignLogGenerationSucceeded(
		command: MarkCampaignLogGenerationSucceededCommand
	): Promise<ProcessingStatusChangeResult>;
	recordProcessingStepFailure(
		command: RecordProcessingStepFailureCommand
	): Promise<ProcessingStatusChangeResult>;
	inspectProcessingStatus(
		query: InspectProcessingStatusQuery
	): Promise<InspectProcessingStatusResult>;
	runTranscriptionStep(command: RunTranscriptionStepCommand): Promise<SessionProcessingStepResult>;
	runCampaignLogGenerationStep(
		command: RunCampaignLogGenerationStepCommand
	): Promise<SessionProcessingStepResult>;
	retryProcessingStep(command: RetryProcessingStepCommand): Promise<SessionProcessingStepResult>;
}

export type {
	ProcessingAttemptReference,
	DraftCampaignLogOutcome,
	DraftCampaignLogSectionItem,
	DraftCampaignLogSections,
	DraftCampaignLogUncertainty,
	DraftTranscriptOutcome,
	DraftTranscriptSegment,
	ProcessingJobReference,
	ProcessingJobStatus,
	ProcessingRawAudioReference,
	ProcessingStatusCode,
	ProcessingStep,
	PreferredVocabularyTerm,
	TranscriptProcessingReference,
	TranscriptSpeakerLabel,
	TranscriptSpeakerLabelState,
	VocabularyContext
} from './domain/entities';
export { draftCampaignLogOutcome, draftTranscriptOutcome } from './domain/entities';

export type {
	CampaignLogDraftReferenceId,
	CampaignId,
	CampaignSessionId,
	ProcessingAttemptId,
	ProcessingJobId,
	TranscriptDraftReferenceId
} from './domain/value-objects';
