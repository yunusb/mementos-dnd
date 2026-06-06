import type { AuthenticatedPerson } from './domain/entities';
import type { CampaignId, CampaignSessionId } from './domain/value-objects';

export interface OpenCampaignSessionQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface ListVisibleCampaignSessionsQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
}

export interface ReadLatestPublishedSessionRecordQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export type CampaignRecordQuery =
	| OpenCampaignSessionQuery
	| ListVisibleCampaignSessionsQuery
	| ReadLatestPublishedSessionRecordQuery;
