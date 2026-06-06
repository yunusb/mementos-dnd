import type {
	CampaignSessionView,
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

export type CampaignRecordResult =
	| OpenCampaignSessionResult
	| ListVisibleCampaignSessionsResult
	| ReadLatestPublishedSessionRecordResult;
