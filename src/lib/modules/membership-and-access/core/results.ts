import type {
	CampaignMembership,
	CampaignReference,
	CampaignSessionReference
} from './domain/entities';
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

export interface VisibleCampaignsResult {
	visibleCampaigns: CampaignReference[];
}

export interface GrantCampaignCreatorMembershipSuccessResult {
	ok: true;
	membership: CampaignMembership;
}

export interface MembershipAndAccessDeniedResult {
	ok: false;
	reason: 'access_denied';
	accessReason: 'unauthenticated';
	denialBehavior: 'conceal_resource';
}

export interface MembershipWriteUnavailableResult {
	ok: false;
	reason: 'membership_write_unavailable';
}

export type GrantCampaignCreatorMembershipResult =
	| GrantCampaignCreatorMembershipSuccessResult
	| MembershipAndAccessDeniedResult
	| MembershipWriteUnavailableResult;

export type MembershipAndAccessResult =
	| AccessDecisionResult
	| VisibleCampaignSessionsResult
	| VisibleCampaignsResult
	| GrantCampaignCreatorMembershipResult;
