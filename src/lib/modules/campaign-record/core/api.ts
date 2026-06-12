import type {
	AbortSessionAudioUploadCommand,
	AddCampaignVocabularyHintCommand,
	CompleteSessionAudioUploadCommand,
	EditCampaignVocabularyHintCommand,
	InitiateSessionAudioUploadCommand,
	RemoveCampaignVocabularyHintCommand,
	StoreDraftTranscriptCommand
} from './commands';
import type {
	ListCampaignVocabularyHintsQuery,
	ListVisibleCampaignSessionsQuery,
	OpenCampaignSessionQuery,
	ReadLatestPublishedSessionRecordQuery,
	ReadSessionAudioUploadStateQuery
} from './queries';
import type {
	AbortSessionAudioUploadResult,
	AddCampaignVocabularyHintResult,
	CompleteSessionAudioUploadResult,
	EditCampaignVocabularyHintResult,
	InitiateSessionAudioUploadResult,
	ListCampaignVocabularyHintsResult,
	ListVisibleCampaignSessionsResult,
	RemoveCampaignVocabularyHintResult,
	OpenCampaignSessionResult,
	ReadLatestPublishedSessionRecordResult,
	ReadSessionAudioUploadStateResult,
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
	storeDraftTranscript(command: StoreDraftTranscriptCommand): Promise<StoreDraftTranscriptResult>;
}

export type {
	AuthenticatedPerson,
	CampaignMaterialReference,
	CampaignRecordMaterial,
	CampaignRecordMaterialAction,
	CampaignRecordMaterialType,
	CampaignRecordUploadActor,
	CampaignVocabularyHint,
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
	PublishedSessionRecord
} from './domain/entities';
export { campaignMaterialTypes, draftTranscriptMaterial } from './domain/entities';
export type {
	AuthenticatedPersonId,
	CampaignId,
	CampaignRecordVersionNumber,
	CampaignVocabularyHintId,
	CampaignSessionId,
	SessionAudioUploadAttemptId,
	PublishedSessionRecordId
} from './domain/value-objects';
