import type {
	AuthorizeCampaignMaterialAccessQuery,
	AuthorizeCampaignScopedMaterialAccessQuery,
	FilterVisibleCampaignSessionsQuery
} from './queries';
import type { AccessDecisionResult, VisibleCampaignSessionsResult } from './results';

export const membershipAndAccessContextName = 'membership-and-access' as const;

export interface MembershipAndAccessServiceApi {
	authorizeCampaignMaterialAccess(
		query: AuthorizeCampaignMaterialAccessQuery
	): Promise<AccessDecisionResult>;
	authorizeCampaignScopedMaterialAccess(
		query: AuthorizeCampaignScopedMaterialAccessQuery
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
	CampaignScopedMaterialAction,
	CampaignScopedMaterialReference,
	CampaignScopedMaterialType,
	CampaignMembership,
	CampaignSessionReference
} from './domain/entities';
export { campaignMaterialTypes, campaignScopedMaterialTypes } from './domain/entities';
export type { AuthenticatedPersonId, CampaignId, CampaignSessionId } from './domain/value-objects';
