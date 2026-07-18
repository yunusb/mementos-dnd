import type {
	AbortSessionAudioUploadCommand,
	AddCampaignVocabularyHintCommand,
	CompleteSessionAudioUploadCommand,
	CreateCampaignCommand,
	CreateCampaignSessionCommand,
	DeleteUnpublishedSessionDraftCommand,
	EditCampaignVocabularyHintCommand,
	InitiateSessionAudioUploadCommand,
	MapDraftTranscriptSpeakerLabelsCommand,
	PublishCorrectedSessionRecordCommand,
	RemoveCampaignVocabularyHintCommand,
	RetryRetainedAudioProcessingCommand,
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
	ListVisibleCampaignsQuery,
	ListVisibleCampaignSessionsQuery,
	InspectSessionAudioUploadAvailabilityQuery,
	OpenCampaignSessionQuery,
	ReadLatestCampaignLogDraftRevisionQuery,
	ReadLatestPublishedSessionRecordQuery,
	ReadSessionCorrectedPublicationReadinessQuery,
	ReadSessionCorrectionDraftReadinessQuery,
	ReadSessionRecordVersionHistoryQuery,
	ReadUnpublishedSessionDeletionReadinessQuery,
	ReadSessionPublicationReadinessQuery,
	ReadSessionAudioUploadStateQuery,
	SearchDraftTranscriptQuery
} from './queries';
import type {
	AbortSessionAudioUploadResult,
	AddCampaignVocabularyHintResult,
	CompleteSessionAudioUploadResult,
	CreateCampaignResult,
	CreateCampaignSessionResult,
	EditCampaignVocabularyHintResult,
	DeleteUnpublishedSessionDraftResult,
	InitiateSessionAudioUploadResult,
	InspectSessionAudioUploadAvailabilityResult,
	ListCampaignVocabularyHintsResult,
	ListVisibleCampaignsResult,
	ListVisibleCampaignSessionsResult,
	MapDraftTranscriptSpeakerLabelsResult,
	OpenCampaignSessionResult,
	PublishCorrectedSessionRecordResult,
	PublishSessionRecordResult,
	RemoveCampaignVocabularyHintResult,
	ReadLatestCampaignLogDraftRevisionResult,
	ReadLatestPublishedSessionRecordResult,
	ReadSessionCorrectedPublicationReadinessResult,
	ReadSessionCorrectionDraftReadinessResult,
	ReadSessionRecordVersionHistoryResult,
	ReadUnpublishedSessionDeletionReadinessResult,
	ReadSessionPublicationReadinessResult,
	ReadSessionAudioUploadStateResult,
	RetryFailedProcessingStepResult,
	RetryRetainedAudioProcessingResult,
	SaveCampaignLogDraftRevisionResult,
	SearchDraftTranscriptResult,
	StartSessionCorrectionDraftResult,
	CorrectDraftTranscriptTextResult,
	StoreDraftCampaignLogResult,
	StoreDraftTranscriptResult
} from './results';

export const campaignRecordContextName = 'campaign-record' as const;

export interface CampaignRecordServiceApi {
	createCampaign(command: CreateCampaignCommand): Promise<CreateCampaignResult>;
	createCampaignSession(
		command: CreateCampaignSessionCommand
	): Promise<CreateCampaignSessionResult>;
	listVisibleCampaigns(query: ListVisibleCampaignsQuery): Promise<ListVisibleCampaignsResult>;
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
	readSessionCorrectedPublicationReadiness(
		query: ReadSessionCorrectedPublicationReadinessQuery
	): Promise<ReadSessionCorrectedPublicationReadinessResult>;
	publishCorrectedSessionRecord(
		command: PublishCorrectedSessionRecordCommand
	): Promise<PublishCorrectedSessionRecordResult>;
	readSessionRecordVersionHistory(
		query: ReadSessionRecordVersionHistoryQuery
	): Promise<ReadSessionRecordVersionHistoryResult>;
	readSessionCorrectionDraftReadiness(
		query: ReadSessionCorrectionDraftReadinessQuery
	): Promise<ReadSessionCorrectionDraftReadinessResult>;
	startSessionCorrectionDraft(
		command: StartSessionCorrectionDraftCommand
	): Promise<StartSessionCorrectionDraftResult>;
	readUnpublishedSessionDeletionReadiness(
		query: ReadUnpublishedSessionDeletionReadinessQuery
	): Promise<ReadUnpublishedSessionDeletionReadinessResult>;
	deleteUnpublishedSessionDraft(
		command: DeleteUnpublishedSessionDraftCommand
	): Promise<DeleteUnpublishedSessionDraftResult>;
	initiateSessionAudioUpload(
		command: InitiateSessionAudioUploadCommand
	): Promise<InitiateSessionAudioUploadResult>;
	inspectSessionAudioUploadAvailability(
		query: InspectSessionAudioUploadAvailabilityQuery
	): Promise<InspectSessionAudioUploadAvailabilityResult>;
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

export interface CampaignRecordRetainedAudioRecoveryApi {
	retryRetainedAudioProcessing(
		command: RetryRetainedAudioProcessingCommand
	): Promise<RetryRetainedAudioProcessingResult>;
}

export type CampaignRecordApplicationApi = CampaignRecordServiceApi &
	CampaignRecordRetainedAudioRecoveryApi;

export type {
	AuthenticatedPerson,
	CampaignRecordActiveProcessingStep,
	CampaignMaterialReference,
	CampaignRecordMaterial,
	CampaignRecordMaterialAction,
	CampaignRecordMaterialType,
	CampaignSummary,
	CampaignRecordProcessingFailedStep,
	CampaignRecordUploadActor,
	CampaignVocabularyHint,
	CampaignLogDraftRevision,
	CampaignLogDraftRevisionMetadata,
	CampaignLogDraftRevisionOrigin,
	CorrectedPublishedSessionRecordVersion,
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
	PublishedSessionRecordCorrectionSource,
	SessionCorrectionDraft,
	UnpublishedSessionDeletion,
	UnpublishedSessionDeletionMaterialClass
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
