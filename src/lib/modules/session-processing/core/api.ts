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

export {
	allowanceIdempotencyKey,
	allowancePersonId,
	currencyCode,
	moneyMinorUnits,
	processedAudioSeconds,
	processingAllowanceIdempotencyKey,
	processingAllowancePolicy,
	processingAllowanceReservationId,
	processingUsageId
} from './allowance';
export type {
	AbandonRetainedAudioProcessingCommand,
	AbandonRetainedAudioProcessingResult,
	ActivateRetainedAudioProcessingCommand,
	ActivateRetainedAudioProcessingResult,
	AllowanceIdempotencyKey,
	AllowancePersonId,
	InspectProcessingAllowanceQuery,
	InspectRetainedAudioProcessingActivationQuery,
	MarkProcessingAllowanceOutcomeUnknownCommand,
	MarkProcessingAllowanceOutcomeUnknownResult,
	MoneyMinorUnits,
	ProcessedAudioSeconds,
	ProcessingAllowanceAvailability,
	ProcessingActivationRecord,
	ProcessingActivationState,
	RetainedAudioProcessingActivationView,
	ProcessingAllowanceOverride,
	ProcessingAllowancePolicy,
	ProcessingAllowanceReservation,
	ProcessingAllowanceReservationId,
	ProcessingAllowanceUnavailable,
	ProcessingUsageId,
	ProcessingUsageEntry,
	RedactedProcessingAllowanceView,
	ReconcileProcessingAllowanceCommand,
	ReconcileProcessingAllowanceResult,
	ReleaseProcessingAllowanceCommand,
	ReleaseProcessingAllowanceResult,
	ReserveProcessingAllowanceCommand,
	ReserveProcessingAllowanceResult
} from './allowance';
export {
	createProcessingAllowanceServiceApi,
	type ProcessingAllowanceServiceApi,
	type ProcessingAllowanceServiceDependencies
} from './allowance.service';
export {
	createProcessingSafetyServiceApi,
	type ProcessingSafetyServiceApi,
	type ProcessingSafetyServiceDependencies
} from './processing-safety.service';
export type {
	AuthorizeOneAttemptOverrideCommand,
	AuthorizeOneAttemptOverrideResult,
	ChangeDeploymentCeilingCommand,
	ChangeDeploymentCeilingResult,
	InspectProcessingSafetyQuery,
	InspectProcessingSafetyResult,
	RedactedProcessingSafetyView
} from './processing-safety';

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
