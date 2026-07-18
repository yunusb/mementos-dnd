import type { AuthenticatedPerson } from './domain/entities';
import type { AuthenticatedPersonId, CampaignId } from './domain/value-objects';

export interface GrantCampaignCreatorMembershipCommand {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
}

export interface GrantOperatorAuthorityCommand {
	actor: AuthenticatedPerson | null;
	personId: AuthenticatedPersonId;
}

export interface RevokeOperatorAuthorityCommand {
	actor: AuthenticatedPerson | null;
	personId: AuthenticatedPersonId;
}

export type MembershipAndAccessCommand =
	| GrantCampaignCreatorMembershipCommand
	| GrantOperatorAuthorityCommand
	| RevokeOperatorAuthorityCommand;
