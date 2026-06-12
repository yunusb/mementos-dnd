import type { CampaignId, CampaignSessionId } from './domain/value-objects';

export interface InspectProcessingStatusQuery {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export type SessionProcessingQuery = InspectProcessingStatusQuery;
