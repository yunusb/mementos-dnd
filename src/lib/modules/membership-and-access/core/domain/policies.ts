import type {
	AuthenticatedPerson,
	CampaignMaterialAction,
	CampaignMaterialReference,
	CampaignScopedMaterialAction,
	CampaignScopedMaterialReference,
	CampaignMembership,
	OperatorAction,
	OperatorGrant
} from './entities';
import { isActiveCampaignMember } from './entities';
import type { CampaignId } from './value-objects';

export type AccessAllowedReason = 'campaign_member';

export type AccessDeniedReason = 'unauthenticated' | 'not_campaign_member';

export type AccessDenialBehavior = 'conceal_resource';

export interface OperatorAuthorityAllowed {
	allowed: true;
	reason: 'current_operator_grant';
	action: OperatorAction;
	authority: {
		personId: AuthenticatedPerson['personId'];
		grantRevision: number;
		grantedAt: string;
	};
}

export interface OperatorAuthorityDenied {
	allowed: false;
	reason: 'operator_authority_required';
	denialBehavior: 'conceal_operational_facts';
	action: OperatorAction;
}

export type OperatorAuthorityDecision = OperatorAuthorityAllowed | OperatorAuthorityDenied;

export interface CampaignMaterialAccessAllowed {
	allowed: true;
	reason: AccessAllowedReason;
	action: CampaignMaterialAction;
	material: CampaignMaterialReference;
}

export interface CampaignMaterialAccessDenied {
	allowed: false;
	reason: AccessDeniedReason;
	denialBehavior: AccessDenialBehavior;
	action: CampaignMaterialAction;
	material: CampaignMaterialReference;
}

export type CampaignMaterialAccessDecision =
	| CampaignMaterialAccessAllowed
	| CampaignMaterialAccessDenied;

export interface CampaignScopedMaterialAccessAllowed {
	allowed: true;
	reason: AccessAllowedReason;
	action: CampaignScopedMaterialAction;
	material: CampaignScopedMaterialReference;
}

export interface CampaignScopedMaterialAccessDenied {
	allowed: false;
	reason: AccessDeniedReason;
	denialBehavior: AccessDenialBehavior;
	action: CampaignScopedMaterialAction;
	material: CampaignScopedMaterialReference;
}

export type CampaignScopedMaterialAccessDecision =
	| CampaignScopedMaterialAccessAllowed
	| CampaignScopedMaterialAccessDenied;

export function decideCampaignMaterialAccess(input: {
	person: AuthenticatedPerson | null;
	membership: CampaignMembership | null;
	material: CampaignMaterialReference;
	action: CampaignMaterialAction;
}): CampaignMaterialAccessDecision {
	if (input.person === null) {
		return denyCampaignMaterialAccess('unauthenticated', input.material, input.action);
	}

	if (
		!isActiveCampaignMember({
			person: input.person,
			campaignId: input.material.campaignId,
			membership: input.membership
		})
	) {
		return denyCampaignMaterialAccess('not_campaign_member', input.material, input.action);
	}

	return {
		allowed: true,
		reason: 'campaign_member',
		action: input.action,
		material: input.material
	};
}

export function decideCampaignScopedMaterialAccess(input: {
	person: AuthenticatedPerson | null;
	membership: CampaignMembership | null;
	material: CampaignScopedMaterialReference;
	action: CampaignScopedMaterialAction;
}): CampaignScopedMaterialAccessDecision {
	if (input.person === null) {
		return denyCampaignScopedMaterialAccess('unauthenticated', input.material, input.action);
	}

	if (
		!isActiveCampaignMember({
			person: input.person,
			campaignId: input.material.campaignId,
			membership: input.membership
		})
	) {
		return denyCampaignScopedMaterialAccess('not_campaign_member', input.material, input.action);
	}

	return {
		allowed: true,
		reason: 'campaign_member',
		action: input.action,
		material: input.material
	};
}

export function canAccessCampaign(input: {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	membership: CampaignMembership | null;
}): boolean {
	return (
		input.person !== null &&
		isActiveCampaignMember({
			person: input.person,
			campaignId: input.campaignId,
			membership: input.membership
		})
	);
}

export function decideOperatorAuthority(input: {
	person: AuthenticatedPerson | null;
	grant: OperatorGrant | null;
	action: OperatorAction;
}): OperatorAuthorityDecision {
	if (
		input.person === null ||
		input.grant?.status !== 'active' ||
		input.grant.personId !== input.person.personId
	) {
		return {
			allowed: false,
			reason: 'operator_authority_required',
			denialBehavior: 'conceal_operational_facts',
			action: input.action
		};
	}

	return {
		allowed: true,
		reason: 'current_operator_grant',
		action: input.action,
		authority: {
			personId: input.person.personId,
			grantRevision: input.grant.revision,
			grantedAt: input.grant.grantedAt
		}
	};
}

function denyCampaignMaterialAccess(
	reason: AccessDeniedReason,
	material: CampaignMaterialReference,
	action: CampaignMaterialAction
): CampaignMaterialAccessDenied {
	return {
		allowed: false,
		reason,
		denialBehavior: 'conceal_resource',
		action,
		material
	};
}

function denyCampaignScopedMaterialAccess(
	reason: AccessDeniedReason,
	material: CampaignScopedMaterialReference,
	action: CampaignScopedMaterialAction
): CampaignScopedMaterialAccessDenied {
	return {
		allowed: false,
		reason,
		denialBehavior: 'conceal_resource',
		action,
		material
	};
}

export type MembershipAndAccessPolicy =
	| typeof decideCampaignMaterialAccess
	| typeof decideCampaignScopedMaterialAccess
	| typeof canAccessCampaign
	| typeof decideOperatorAuthority;
