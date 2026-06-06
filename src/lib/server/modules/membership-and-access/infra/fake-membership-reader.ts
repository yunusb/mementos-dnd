import type { CampaignMembership } from '$lib/modules/membership-and-access/core/domain/entities';
import type {
	CampaignMembershipLookup,
	CampaignMembershipReader
} from '$lib/modules/membership-and-access/core/spi';

export class FakeCampaignMembershipReader implements CampaignMembershipReader {
	constructor(private readonly memberships: readonly CampaignMembership[] = []) {}

	async findCampaignMembership(
		query: CampaignMembershipLookup
	): Promise<CampaignMembership | null> {
		return (
			this.memberships.find(
				(membership) =>
					membership.status === 'active' &&
					membership.personId === query.personId &&
					membership.campaignId === query.campaignId
			) ?? null
		);
	}
}
