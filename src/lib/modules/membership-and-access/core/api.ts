import type {
	AuthorizeCampaignMaterialAccessQuery,
	AuthorizeCampaignScopedMaterialAccessQuery,
	FilterVisibleCampaignsQuery,
	FilterVisibleCampaignSessionsQuery
} from './queries';
import type {
	AccessDecisionResult,
	GrantCampaignCreatorMembershipResult,
	VisibleCampaignsResult,
	VisibleCampaignSessionsResult
} from './results';
import type { GrantCampaignCreatorMembershipCommand } from './commands';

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
	filterVisibleCampaigns(query: FilterVisibleCampaignsQuery): Promise<VisibleCampaignsResult>;
	grantCampaignCreatorMembership(
		command: GrantCampaignCreatorMembershipCommand
	): Promise<GrantCampaignCreatorMembershipResult>;
}

export type {
	AuthenticatedPerson,
	CampaignMaterialAction,
	CampaignMaterialReference,
	CampaignMaterialType,
	CampaignReference,
	CampaignScopedMaterialAction,
	CampaignScopedMaterialReference,
	CampaignScopedMaterialType,
	CampaignMembership,
	CampaignSessionReference
} from './domain/entities';
export { campaignMaterialTypes, campaignScopedMaterialTypes } from './domain/entities';
export type { AuthenticatedPersonId, CampaignId, CampaignSessionId } from './domain/value-objects';
