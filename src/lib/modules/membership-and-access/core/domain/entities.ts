import type { AuthenticatedPersonId, CampaignId, CampaignSessionId } from './value-objects';
import { InvalidOperatorGrantValueError } from './errors';

export const campaignMaterialTypes = [
	'raw_audio',
	'draft_transcript',
	'draft_campaign_log',
	'published_session_record'
] as const;

export type CampaignMaterialType = (typeof campaignMaterialTypes)[number];

export type CampaignMaterialAction = 'read';

export const campaignScopedMaterialTypes = ['vocabulary_hints', 'campaign_sessions'] as const;

export type CampaignScopedMaterialType = (typeof campaignScopedMaterialTypes)[number];

export type CampaignScopedMaterialAction = 'read' | 'maintain';

export type CampaignMembershipStatus = 'active';

export type OperatorGrantStatus = 'active' | 'revoked';

export const operatorActions = [
	'inspect_processing_safety',
	'override_user_allowance',
	'change_deployment_ceiling',
	'manage_operator_grants'
] as const;

export type OperatorAction = (typeof operatorActions)[number];

export interface AuthenticatedPerson {
	personId: AuthenticatedPersonId;
}

export interface CampaignMembership {
	personId: AuthenticatedPersonId;
	campaignId: CampaignId;
	status: CampaignMembershipStatus;
}

interface OperatorGrantBase {
	personId: AuthenticatedPersonId;
	grantedBy: AuthenticatedPersonId;
	grantedAt: string;
	revision: number;
}

export interface ActiveOperatorGrant extends OperatorGrantBase {
	status: 'active';
	revokedBy: null;
	revokedAt: null;
}

export interface RevokedOperatorGrant extends OperatorGrantBase {
	status: 'revoked';
	revokedBy: AuthenticatedPersonId;
	revokedAt: string;
}

export type OperatorGrant = ActiveOperatorGrant | RevokedOperatorGrant;

export interface CampaignReference {
	campaignId: CampaignId;
}

export interface CampaignSessionReference {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface CampaignMaterialReference extends CampaignSessionReference {
	materialType: CampaignMaterialType;
}

export interface CampaignScopedMaterialReference {
	campaignId: CampaignId;
	materialType: CampaignScopedMaterialType;
}

export function authenticatedPerson(personId: AuthenticatedPersonId): AuthenticatedPerson {
	return { personId };
}

export function activeCampaignMembership(input: {
	personId: AuthenticatedPersonId;
	campaignId: CampaignId;
}): CampaignMembership {
	return {
		personId: input.personId,
		campaignId: input.campaignId,
		status: 'active'
	};
}

export function activeOperatorGrant(input: {
	personId: AuthenticatedPersonId;
	grantedBy: AuthenticatedPersonId;
	grantedAt: string;
	revision: number;
}): ActiveOperatorGrant {
	assertOperatorGrantRevision(input.revision);
	assertInstant('grantedAt', input.grantedAt);

	return {
		personId: input.personId,
		status: 'active',
		grantedBy: input.grantedBy,
		grantedAt: input.grantedAt,
		revokedBy: null,
		revokedAt: null,
		revision: input.revision
	};
}

export function revokeOperatorGrant(input: {
	grant: ActiveOperatorGrant;
	revokedBy: AuthenticatedPersonId;
	revokedAt: string;
}): RevokedOperatorGrant {
	return revokedOperatorGrant({
		personId: input.grant.personId,
		grantedBy: input.grant.grantedBy,
		grantedAt: input.grant.grantedAt,
		revokedBy: input.revokedBy,
		revokedAt: input.revokedAt,
		revision: input.grant.revision + 1
	});
}

export function revokedOperatorGrant(input: {
	personId: AuthenticatedPersonId;
	grantedBy: AuthenticatedPersonId;
	grantedAt: string;
	revokedBy: AuthenticatedPersonId;
	revokedAt: string;
	revision: number;
}): RevokedOperatorGrant {
	assertOperatorGrantRevision(input.revision);
	assertInstant('grantedAt', input.grantedAt);
	assertInstant('revokedAt', input.revokedAt);

	return {
		...input,
		status: 'revoked'
	};
}

export function regrantOperatorAuthority(input: {
	grant: RevokedOperatorGrant;
	grantedBy: AuthenticatedPersonId;
	grantedAt: string;
}): ActiveOperatorGrant {
	return activeOperatorGrant({
		personId: input.grant.personId,
		grantedBy: input.grantedBy,
		grantedAt: input.grantedAt,
		revision: input.grant.revision + 1
	});
}

export function campaignReference(input: { campaignId: CampaignId }): CampaignReference {
	return {
		campaignId: input.campaignId
	};
}

export function campaignSession(input: {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}): CampaignSessionReference {
	return {
		campaignId: input.campaignId,
		sessionId: input.sessionId
	};
}

export function campaignMaterial(input: {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	materialType: CampaignMaterialType;
}): CampaignMaterialReference {
	return {
		campaignId: input.campaignId,
		sessionId: input.sessionId,
		materialType: input.materialType
	};
}

export function campaignScopedMaterial(input: {
	campaignId: CampaignId;
	materialType: CampaignScopedMaterialType;
}): CampaignScopedMaterialReference {
	return {
		campaignId: input.campaignId,
		materialType: input.materialType
	};
}

export function isActiveCampaignMember(input: {
	person: AuthenticatedPerson;
	campaignId: CampaignId;
	membership: CampaignMembership | null;
}): boolean {
	return (
		input.membership?.status === 'active' &&
		input.membership.personId === input.person.personId &&
		input.membership.campaignId === input.campaignId
	);
}

export type MembershipAndAccessEntity =
	| AuthenticatedPerson
	| CampaignMembership
	| OperatorGrant
	| CampaignReference
	| CampaignSessionReference
	| CampaignMaterialReference
	| CampaignScopedMaterialReference;

function assertOperatorGrantRevision(revision: number): void {
	if (!Number.isSafeInteger(revision) || revision < 1) {
		throw new InvalidOperatorGrantValueError('revision');
	}
}

function assertInstant(fieldName: 'grantedAt' | 'revokedAt', value: string): void {
	if (!Number.isFinite(Date.parse(value))) {
		throw new InvalidOperatorGrantValueError(fieldName);
	}
}
