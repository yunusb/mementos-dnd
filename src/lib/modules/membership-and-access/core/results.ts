import type { CampaignSessionReference } from './domain/entities';
import type {
	CampaignMaterialAccessDecision,
	CampaignScopedMaterialAccessDecision
} from './domain/policies';

export type AccessDecisionResult =
	| CampaignMaterialAccessDecision
	| CampaignScopedMaterialAccessDecision;

export interface VisibleCampaignSessionsResult {
	visibleSessions: CampaignSessionReference[];
}

export type MembershipAndAccessResult = AccessDecisionResult | VisibleCampaignSessionsResult;
