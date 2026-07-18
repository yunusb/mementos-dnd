import type { CampaignId, CampaignSessionId } from './domain/value-objects';
import type { InspectProcessingAllowanceQuery } from './allowance';

export type { InspectProcessingAllowanceQuery } from './allowance';

export interface InspectProcessingStatusQuery {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export type SessionProcessingQuery = InspectProcessingStatusQuery | InspectProcessingAllowanceQuery;
