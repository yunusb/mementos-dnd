import type {
	AbortSessionAudioUploadCommand,
	AddCampaignVocabularyHintCommand,
	CompleteSessionAudioUploadCommand,
	EditCampaignVocabularyHintCommand,
	InitiateSessionAudioUploadCommand,
	MapDraftTranscriptSpeakerLabelsCommand,
	RemoveCampaignVocabularyHintCommand,
	RetryFailedProcessingStepCommand,
	SaveCampaignLogDraftRevisionCommand,
	StartSessionCorrectionDraftCommand,
	CorrectDraftTranscriptTextCommand,
	PublishSessionRecordCommand,
	StoreDraftCampaignLogCommand,
	StoreDraftTranscriptCommand
} from './commands';
import type {
	ListCampaignVocabularyHintsQuery,
	ListVisibleCampaignSessionsQuery,
	OpenCampaignSessionQuery,
	ReadLatestCampaignLogDraftRevisionQuery,
	ReadLatestPublishedSessionRecordQuery,
	ReadSessionCorrectionDraftReadinessQuery,
	ReadSessionPublicationReadinessQuery,
	ReadSessionAudioUploadStateQuery,
	SearchDraftTranscriptQuery
} from './queries';
import type {
	AbortSessionAudioUploadResult,
	AddCampaignVocabularyHintResult,
	CompleteSessionAudioUploadResult,
	EditCampaignVocabularyHintResult,
	InitiateSessionAudioUploadResult,
	ListCampaignVocabularyHintsResult,
	ListVisibleCampaignSessionsResult,
	MapDraftTranscriptSpeakerLabelsResult,
	OpenCampaignSessionResult,
	PublishSessionRecordResult,
	RemoveCampaignVocabularyHintResult,
	ReadLatestCampaignLogDraftRevisionResult,
	ReadLatestPublishedSessionRecordResult,
	ReadSessionCorrectionDraftReadinessResult,
	ReadSessionPublicationReadinessResult,
	ReadSessionAudioUploadStateResult,
	RetryFailedProcessingStepResult,
	SaveCampaignLogDraftRevisionResult,
	SearchDraftTranscriptResult,
	StartSessionCorrectionDraftResult,
	CorrectDraftTranscriptTextResult,
	StoreDraftCampaignLogResult,
	StoreDraftTranscriptResult
} from './results';

export const campaignRecordContextName = 'campaign-record' as const;

export interface CampaignRecordServiceApi {
	openCampaignSession(query: OpenCampaignSessionQuery): Promise<OpenCampaignSessionResult>;
	listVisibleCampaignSessions(
		query: ListVisibleCampaignSessionsQuery
	): Promise<ListVisibleCampaignSessionsResult>;
	readLatestPublishedSessionRecord(
		query: ReadLatestPublishedSessionRecordQuery
	): Promise<ReadLatestPublishedSessionRecordResult>;
	readSessionPublicationReadiness(
		query: ReadSessionPublicationReadinessQuery
	): Promise<ReadSessionPublicationReadinessResult>;
	publishSessionRecord(command: PublishSessionRecordCommand): Promise<PublishSessionRecordResult>;
	readSessionCorrectionDraftReadiness(
		query: ReadSessionCorrectionDraftReadinessQuery
	): Promise<ReadSessionCorrectionDraftReadinessResult>;
	startSessionCorrectionDraft(
		command: StartSessionCorrectionDraftCommand
	): Promise<StartSessionCorrectionDraftResult>;
	initiateSessionAudioUpload(
		command: InitiateSessionAudioUploadCommand
	): Promise<InitiateSessionAudioUploadResult>;
	completeSessionAudioUpload(
		command: CompleteSessionAudioUploadCommand
	): Promise<CompleteSessionAudioUploadResult>;
	abortSessionAudioUpload(
		command: AbortSessionAudioUploadCommand
	): Promise<AbortSessionAudioUploadResult>;
	readSessionAudioUploadState(
		query: ReadSessionAudioUploadStateQuery
	): Promise<ReadSessionAudioUploadStateResult>;
	searchDraftTranscript(query: SearchDraftTranscriptQuery): Promise<SearchDraftTranscriptResult>;
	readLatestCampaignLogDraftRevision(
		query: ReadLatestCampaignLogDraftRevisionQuery
	): Promise<ReadLatestCampaignLogDraftRevisionResult>;
	saveCampaignLogDraftRevision(
		command: SaveCampaignLogDraftRevisionCommand
	): Promise<SaveCampaignLogDraftRevisionResult>;
	listCampaignVocabularyHints(
		query: ListCampaignVocabularyHintsQuery
	): Promise<ListCampaignVocabularyHintsResult>;
	addCampaignVocabularyHint(
		command: AddCampaignVocabularyHintCommand
	): Promise<AddCampaignVocabularyHintResult>;
	editCampaignVocabularyHint(
		command: EditCampaignVocabularyHintCommand
	): Promise<EditCampaignVocabularyHintResult>;
	removeCampaignVocabularyHint(
		command: RemoveCampaignVocabularyHintCommand
	): Promise<RemoveCampaignVocabularyHintResult>;
	retryFailedProcessingStep(
		command: RetryFailedProcessingStepCommand
	): Promise<RetryFailedProcessingStepResult>;
	storeDraftTranscript(command: StoreDraftTranscriptCommand): Promise<StoreDraftTranscriptResult>;
	correctDraftTranscriptText(
		command: CorrectDraftTranscriptTextCommand
	): Promise<CorrectDraftTranscriptTextResult>;
	mapDraftTranscriptSpeakerLabels(
		command: MapDraftTranscriptSpeakerLabelsCommand
	): Promise<MapDraftTranscriptSpeakerLabelsResult>;
	storeDraftCampaignLog(
		command: StoreDraftCampaignLogCommand
	): Promise<StoreDraftCampaignLogResult>;
}

export type {
	AuthenticatedPerson,
	CampaignMaterialReference,
	CampaignRecordMaterial,
	CampaignRecordMaterialAction,
	CampaignRecordMaterialType,
	CampaignRecordProcessingFailedStep,
	CampaignRecordUploadActor,
	CampaignVocabularyHint,
	CampaignLogDraftRevision,
	CampaignLogDraftRevisionMetadata,
	CampaignLogDraftRevisionOrigin,
	DraftCampaignLog,
	DraftCampaignLogMaterialWrite,
	DraftCampaignLogSectionItem,
	DraftCampaignLogSections,
	DraftCampaignLogUncertainty,
	DraftTranscript,
	DraftTranscriptMaterialWrite,
	DraftTranscriptSegment,
	DraftTranscriptSpeakerLabel,
	DraftTranscriptSpeakerLabelState,
	StructuredDraftTranscript,
	CampaignSessionMaterials,
	CampaignSessionReference,
	CampaignSessionSummary,
	RetainedRawAudioReference,
	SessionAudioFileCandidate,
	SessionAudioUploadRejectionReason,
	SessionAudioUploadState,
	StructuredDraftCampaignLog,
	PublishedSessionRecord,
	PublishedSessionRecordVersion,
	SessionCorrectionDraft
} from './domain/entities';
export {
	campaignMaterialTypes,
	draftCampaignLogMaterial,
	draftTranscriptMaterial
} from './domain/entities';
export type {
	AuthenticatedPersonId,
	CampaignId,
	CampaignRecordVersionNumber,
	CampaignLogDraftRevisionId,
	CampaignVocabularyHintId,
	CampaignSessionId,
	SessionAudioUploadAttemptId,
	PublishedSessionRecordId
} from './domain/value-objects';
export { campaignLogDraftRevisionId, publishedSessionRecordId } from './domain/value-objects';
