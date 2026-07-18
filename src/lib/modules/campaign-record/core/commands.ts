import type {
	CampaignRecordUploadActor,
	DraftTranscriptSpeakerLabel,
	DraftTranscriptSegment,
	StructuredDraftCampaignLog,
	StructuredDraftTranscript,
	SessionAudioFileCandidate
} from './domain/entities';
import type {
	CampaignVocabularyHintId,
	CampaignLogDraftRevisionId,
	CampaignId,
	CampaignSessionId,
	PublishedSessionRecordId,
	SessionAudioUploadAttemptId
} from './domain/value-objects';
import type { CompletedUploadPart } from './spi';
import type { AuthenticatedPerson } from './domain/entities';

export interface InitiateSessionAudioUploadCommand {
	actor: CampaignRecordUploadActor;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	file: SessionAudioFileCandidate;
	estimatedAudioSeconds?: number | null;
}

export interface CreateCampaignCommand {
	person: AuthenticatedPerson | null;
	title: string;
}

export interface CreateCampaignSessionCommand {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	title: string;
}

export interface CompleteSessionAudioUploadCommand {
	actor: CampaignRecordUploadActor;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	uploadAttemptId: SessionAudioUploadAttemptId;
	completedParts: readonly CompletedUploadPart[];
}

export interface AbortSessionAudioUploadCommand {
	actor: CampaignRecordUploadActor;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	uploadAttemptId: SessionAudioUploadAttemptId;
}

export interface RetryRetainedAudioProcessingCommand {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface AddCampaignVocabularyHintCommand {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	text: string;
}

export interface EditCampaignVocabularyHintCommand {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	hintId: CampaignVocabularyHintId;
	text: string;
}

export interface RemoveCampaignVocabularyHintCommand {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	hintId: CampaignVocabularyHintId;
}

export type RetryFailedProcessingStepCommand =
	| RetryFailedTranscriptionCommand
	| RetryFailedCampaignLogGenerationCommand;

interface RetryFailedProcessingStepCommandBase {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface RetryFailedTranscriptionCommand extends RetryFailedProcessingStepCommandBase {
	failedStep: 'transcription';
}

export interface RetryFailedCampaignLogGenerationCommand extends RetryFailedProcessingStepCommandBase {
	failedStep: 'campaign_log_generation';
}

export interface StoreDraftTranscriptCommand {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	transcript: StructuredDraftTranscript;
}

export type CorrectedDraftTranscriptSegmentText = Pick<DraftTranscriptSegment, 'text'>;

export interface CorrectDraftTranscriptTextCommand {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	correctedSegments: readonly CorrectedDraftTranscriptSegmentText[];
}

export interface DraftTranscriptSpeakerLabelMapping {
	currentLabel: DraftTranscriptSpeakerLabel;
	mappedLabel: string;
}

export interface MapDraftTranscriptSpeakerLabelsCommand {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	mappings: readonly DraftTranscriptSpeakerLabelMapping[];
}

export interface StoreDraftCampaignLogCommand {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	campaignLog: StructuredDraftCampaignLog;
}

export interface SaveCampaignLogDraftRevisionCommand {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	baseRevisionId: CampaignLogDraftRevisionId;
	campaignLog: StructuredDraftCampaignLog;
}

export interface PublishSessionRecordCommand {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	sourceDraftRevisionId: CampaignLogDraftRevisionId;
}

export interface PublishCorrectedSessionRecordCommand {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	sourceCorrectionDraftRevisionId: CampaignLogDraftRevisionId;
	sourcePublishedRecordId: PublishedSessionRecordId;
}

export interface StartSessionCorrectionDraftCommand {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	sourcePublishedRecordId: PublishedSessionRecordId;
}

export interface DeleteUnpublishedSessionDraftCommand {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export type CampaignRecordCommand =
	| CreateCampaignCommand
	| CreateCampaignSessionCommand
	| InitiateSessionAudioUploadCommand
	| CompleteSessionAudioUploadCommand
	| AbortSessionAudioUploadCommand
	| RetryRetainedAudioProcessingCommand
	| AddCampaignVocabularyHintCommand
	| EditCampaignVocabularyHintCommand
	| RemoveCampaignVocabularyHintCommand
	| RetryFailedProcessingStepCommand
	| StoreDraftTranscriptCommand
	| CorrectDraftTranscriptTextCommand
	| MapDraftTranscriptSpeakerLabelsCommand
	| StoreDraftCampaignLogCommand
	| SaveCampaignLogDraftRevisionCommand
	| PublishSessionRecordCommand
	| PublishCorrectedSessionRecordCommand
	| StartSessionCorrectionDraftCommand
	| DeleteUnpublishedSessionDraftCommand;
