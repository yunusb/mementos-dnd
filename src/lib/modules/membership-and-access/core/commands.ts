import type { AuthenticatedPerson } from './domain/entities';
import type { CampaignId } from './domain/value-objects';

export interface GrantCampaignCreatorMembershipCommand {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
}

export type MembershipAndAccessCommand = GrantCampaignCreatorMembershipCommand;
