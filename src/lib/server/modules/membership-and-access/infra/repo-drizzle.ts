import { and, eq } from 'drizzle-orm';

import type {
	CampaignMembershipLookup,
	CampaignMembershipReader
} from '$lib/modules/membership-and-access/core/spi';
import type { CampaignMembership } from '$lib/modules/membership-and-access/core/domain/entities';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import { membershipRecordToDomain } from './mapper';
import { membershipCampaignMemberships } from './schema';

export class DrizzleCampaignMembershipReader implements CampaignMembershipReader {
	constructor(private readonly db: Us001DrizzleDatabase) {}

	async findCampaignMembership(
		query: CampaignMembershipLookup
	): Promise<CampaignMembership | null> {
		const [record] = await this.db
			.select()
			.from(membershipCampaignMemberships)
			.where(
				and(
					eq(membershipCampaignMemberships.personId, query.personId),
					eq(membershipCampaignMemberships.campaignId, query.campaignId),
					eq(membershipCampaignMemberships.status, 'active')
				)
			)
			.limit(1);

		return record === undefined ? null : membershipRecordToDomain(record);
	}
}
