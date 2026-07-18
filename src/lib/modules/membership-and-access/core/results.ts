import type {
	CampaignMembership,
	CampaignReference,
	CampaignSessionReference,
	OperatorGrant
} from './domain/entities';
import type { OperatorAuthorityAuditFact } from './domain/events';
import type {
	CampaignMaterialAccessDecision,
	CampaignScopedMaterialAccessDecision,
	OperatorAuthorityDecision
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

export interface OperatorAuthorityChangeSuccessResult {
	ok: true;
	outcome: 'granted' | 'revoked';
	grant: OperatorGrant;
	auditFact: OperatorAuthorityAuditFact;
}

export interface OperatorAuthorityChangeUnchangedResult {
	ok: true;
	outcome: 'already_granted' | 'already_revoked';
	grant: OperatorGrant | null;
}

export interface OperatorAuthorityRequiredResult {
	ok: false;
	reason: 'operator_authority_required';
	denialBehavior: 'conceal_operational_facts';
}

export interface OperatorAuthorityChangeUnavailableResult {
	ok: false;
	reason: 'operator_authority_change_unavailable';
}

export interface OperatorSubjectNotFoundResult {
	ok: false;
	reason: 'operator_subject_not_found';
}

export type OperatorAuthorityChangeResult =
	| OperatorAuthorityChangeSuccessResult
	| OperatorAuthorityChangeUnchangedResult
	| OperatorAuthorityRequiredResult
	| OperatorSubjectNotFoundResult
	| OperatorAuthorityChangeUnavailableResult;

export type InspectOperatorAccessLedgerResult =
	| {
			ok: true;
			grants: readonly OperatorGrant[];
			auditFacts: readonly OperatorAuthorityAuditFact[];
	  }
	| OperatorAuthorityRequiredResult
	| { ok: false; reason: 'operator_access_ledger_unavailable' };

export type GrantCampaignCreatorMembershipResult =
	| GrantCampaignCreatorMembershipSuccessResult
	| MembershipAndAccessDeniedResult
	| MembershipWriteUnavailableResult;

export type MembershipAndAccessResult =
	| AccessDecisionResult
	| OperatorAuthorityDecision
	| VisibleCampaignSessionsResult
	| VisibleCampaignsResult
	| GrantCampaignCreatorMembershipResult
	| OperatorAuthorityChangeResult
	| InspectOperatorAccessLedgerResult;
