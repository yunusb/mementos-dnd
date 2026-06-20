import type { AuthenticatedPersonId, CampaignId, CampaignSessionId } from './value-objects';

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

export interface AuthenticatedPerson {
	personId: AuthenticatedPersonId;
}

export interface CampaignMembership {
	personId: AuthenticatedPersonId;
	campaignId: CampaignId;
	status: CampaignMembershipStatus;
}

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
	| CampaignReference
	| CampaignSessionReference
	| CampaignMaterialReference
	| CampaignScopedMaterialReference;
