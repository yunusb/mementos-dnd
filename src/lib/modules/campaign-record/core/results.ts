import type { SessionAudioUploadRejectionReason, SessionAudioUploadState } from './domain/entities';
import type {
	CampaignSessionView,
	MultipartUploadInstructionsView,
	OfficialPublishedSessionRecordSummaryView,
	VisibleCampaignSessionView
} from './views';

export type CampaignRecordAccessDeniedReason = 'unauthenticated' | 'not_campaign_member';

export interface CampaignRecordAccessDeniedResult {
	ok: false;
	reason: 'access_denied';
	accessReason: CampaignRecordAccessDeniedReason;
	denialBehavior: 'conceal_resource';
}

export interface CampaignRecordNotFoundResult {
	ok: false;
	reason: 'not_found';
}

export interface OpenCampaignSessionSuccessResult {
	ok: true;
	session: CampaignSessionView;
}

export type OpenCampaignSessionResult =
	| OpenCampaignSessionSuccessResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface ListVisibleCampaignSessionsResult {
	sessions: VisibleCampaignSessionView[];
}

export interface ReadLatestPublishedSessionRecordSuccessResult {
	ok: true;
	record: OfficialPublishedSessionRecordSummaryView | null;
}

export type ReadLatestPublishedSessionRecordResult =
	| ReadLatestPublishedSessionRecordSuccessResult
	| CampaignRecordAccessDeniedResult;

export interface SessionAudioUploadFailureResult {
	ok: false;
	reason: SessionAudioUploadRejectionReason;
}

export interface InitiateSessionAudioUploadSuccessResult {
	ok: true;
	upload: SessionAudioUploadState;
	uploadInstructions: MultipartUploadInstructionsView;
}

export type InitiateSessionAudioUploadResult =
	| InitiateSessionAudioUploadSuccessResult
	| SessionAudioUploadFailureResult
	| CampaignRecordAccessDeniedResult;

export interface CompleteSessionAudioUploadSuccessResult {
	ok: true;
	upload: SessionAudioUploadState;
}

export type CompleteSessionAudioUploadResult =
	| CompleteSessionAudioUploadSuccessResult
	| SessionAudioUploadFailureResult
	| CampaignRecordAccessDeniedResult;

export type AbortSessionAudioUploadResult =
	| CompleteSessionAudioUploadSuccessResult
	| SessionAudioUploadFailureResult
	| CampaignRecordAccessDeniedResult;

export interface ReadSessionAudioUploadStateSuccessResult {
	ok: true;
	upload: SessionAudioUploadState;
}

export type ReadSessionAudioUploadStateResult =
	| ReadSessionAudioUploadStateSuccessResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export type CampaignRecordResult =
	| OpenCampaignSessionResult
	| ListVisibleCampaignSessionsResult
	| ReadLatestPublishedSessionRecordResult
	| InitiateSessionAudioUploadResult
	| CompleteSessionAudioUploadResult
	| AbortSessionAudioUploadResult
	| ReadSessionAudioUploadStateResult;
