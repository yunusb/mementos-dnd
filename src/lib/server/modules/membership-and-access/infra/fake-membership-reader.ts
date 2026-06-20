import type { CampaignMembership } from '$lib/modules/membership-and-access/core/domain/entities';
import type {
	CampaignMembershipLookup,
	CampaignMembershipReader,
	CampaignMembershipWriter
} from '$lib/modules/membership-and-access/core/spi';

export class FakeCampaignMembershipReader
	implements CampaignMembershipReader, CampaignMembershipWriter
{
	private readonly memberships: CampaignMembership[];

	constructor(memberships: readonly CampaignMembership[] = []) {
		this.memberships = [...memberships];
	}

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

	async saveCampaignMembership(membership: CampaignMembership): Promise<void> {
		const existingIndex = this.memberships.findIndex(
			(saved) =>
				saved.personId === membership.personId && saved.campaignId === membership.campaignId
		);

		if (existingIndex === -1) {
			this.memberships.push(membership);
			return;
		}

		this.memberships[existingIndex] = membership;
	}
}
