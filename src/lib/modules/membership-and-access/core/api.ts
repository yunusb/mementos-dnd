import type {
	AuthorizeCampaignMaterialAccessQuery,
	FilterVisibleCampaignSessionsQuery
} from './queries';
import type { AccessDecisionResult, VisibleCampaignSessionsResult } from './results';

export const membershipAndAccessContextName = 'membership-and-access' as const;

export interface MembershipAndAccessServiceApi {
	authorizeCampaignMaterialAccess(
		query: AuthorizeCampaignMaterialAccessQuery
	): Promise<AccessDecisionResult>;
	filterVisibleCampaignSessions(
		query: FilterVisibleCampaignSessionsQuery
	): Promise<VisibleCampaignSessionsResult>;
}

export type {
	AuthenticatedPerson,
	CampaignMaterialAction,
	CampaignMaterialReference,
	CampaignMaterialType,
	CampaignMembership,
	CampaignSessionReference
} from './domain/entities';
export { campaignMaterialTypes } from './domain/entities';
export type { AuthenticatedPersonId, CampaignId, CampaignSessionId } from './domain/value-objects';
