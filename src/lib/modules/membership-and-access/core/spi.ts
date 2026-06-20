import type { CampaignMembership } from './domain/entities';
import type { AuthenticatedPersonId, CampaignId } from './domain/value-objects';

export interface CampaignMembershipLookup {
	personId: AuthenticatedPersonId;
	campaignId: CampaignId;
}

export interface CampaignMembershipReader {
	findCampaignMembership(query: CampaignMembershipLookup): Promise<CampaignMembership | null>;
}

export interface CampaignMembershipWriter {
	saveCampaignMembership(membership: CampaignMembership): Promise<void>;
}

export interface MembershipAndAccessSpi {
	campaignMemberships: CampaignMembershipReader;
	campaignMembershipWrites?: CampaignMembershipWriter;
}

export const denyAllCampaignMembershipReader: CampaignMembershipReader = {
	findCampaignMembership: async () => null
};

export const denyAllMembershipAndAccessSpi: MembershipAndAccessSpi = {
	campaignMemberships: denyAllCampaignMembershipReader
};
