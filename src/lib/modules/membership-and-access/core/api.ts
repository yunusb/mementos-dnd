import type {
	AuthorizeCampaignMaterialAccessQuery,
	AuthorizeCampaignScopedMaterialAccessQuery,
	FilterVisibleCampaignsQuery,
	FilterVisibleCampaignSessionsQuery,
	InspectOperatorAccessLedgerQuery,
	ResolveOperatorAuthorityQuery
} from './queries';
import type {
	AccessDecisionResult,
	GrantCampaignCreatorMembershipResult,
	InspectOperatorAccessLedgerResult,
	OperatorAuthorityChangeResult,
	VisibleCampaignsResult,
	VisibleCampaignSessionsResult
} from './results';
import type {
	GrantCampaignCreatorMembershipCommand,
	GrantOperatorAuthorityCommand,
	RevokeOperatorAuthorityCommand
} from './commands';
import type { OperatorAuthorityDecision } from './domain/policies';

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
	resolveOperatorAuthority(
		query: ResolveOperatorAuthorityQuery
	): Promise<OperatorAuthorityDecision>;
	grantOperatorAuthority(
		command: GrantOperatorAuthorityCommand
	): Promise<OperatorAuthorityChangeResult>;
	revokeOperatorAuthority(
		command: RevokeOperatorAuthorityCommand
	): Promise<OperatorAuthorityChangeResult>;
	inspectOperatorAccessLedger(
		query: InspectOperatorAccessLedgerQuery
	): Promise<InspectOperatorAccessLedgerResult>;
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
	CampaignSessionReference,
	OperatorAction,
	OperatorGrant
} from './domain/entities';
export {
	activeOperatorGrant,
	campaignMaterialTypes,
	campaignScopedMaterialTypes,
	operatorActions
} from './domain/entities';
export type { AuthenticatedPersonId, CampaignId, CampaignSessionId } from './domain/value-objects';
