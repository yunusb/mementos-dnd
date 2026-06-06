import type { CampaignSessionReference } from './domain/entities';
import type { CampaignMaterialAccessDecision } from './domain/policies';

export type AccessDecisionResult = CampaignMaterialAccessDecision;

export interface VisibleCampaignSessionsResult {
	visibleSessions: CampaignSessionReference[];
}

export type MembershipAndAccessResult = AccessDecisionResult | VisibleCampaignSessionsResult;
