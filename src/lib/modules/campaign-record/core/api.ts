import type {
	AbortSessionAudioUploadCommand,
	CompleteSessionAudioUploadCommand,
	InitiateSessionAudioUploadCommand
} from './commands';
import type {
	ListVisibleCampaignSessionsQuery,
	OpenCampaignSessionQuery,
	ReadLatestPublishedSessionRecordQuery,
	ReadSessionAudioUploadStateQuery
} from './queries';
import type {
	AbortSessionAudioUploadResult,
	CompleteSessionAudioUploadResult,
	InitiateSessionAudioUploadResult,
	ListVisibleCampaignSessionsResult,
	OpenCampaignSessionResult,
	ReadLatestPublishedSessionRecordResult,
	ReadSessionAudioUploadStateResult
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
}

export type {
	AuthenticatedPerson,
	CampaignMaterialReference,
	CampaignRecordMaterial,
	CampaignRecordMaterialAction,
	CampaignRecordMaterialType,
	CampaignRecordUploadActor,
	CampaignSessionMaterials,
	CampaignSessionReference,
	CampaignSessionSummary,
	RetainedRawAudioReference,
	SessionAudioFileCandidate,
	SessionAudioUploadRejectionReason,
	SessionAudioUploadState,
	PublishedSessionRecord
} from './domain/entities';
export { campaignMaterialTypes } from './domain/entities';
export type {
	AuthenticatedPersonId,
	CampaignId,
	CampaignRecordVersionNumber,
	CampaignSessionId,
	SessionAudioUploadAttemptId,
	PublishedSessionRecordId
} from './domain/value-objects';
