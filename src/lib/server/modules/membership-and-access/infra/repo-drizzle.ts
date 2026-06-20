import { and, eq } from 'drizzle-orm';

import type {
	CampaignMembershipLookup,
	CampaignMembershipReader,
	CampaignMembershipWriter
} from '$lib/modules/membership-and-access/core/spi';
import type { CampaignMembership } from '$lib/modules/membership-and-access/core/domain/entities';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import { membershipRecordToDomain } from './mapper';
import { membershipCampaignMemberships } from './schema';

export class DrizzleCampaignMembershipReader
	implements CampaignMembershipReader, CampaignMembershipWriter
{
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

	async saveCampaignMembership(membership: CampaignMembership): Promise<void> {
		await this.db
			.insert(membershipCampaignMemberships)
			.values({
				personId: membership.personId,
				campaignId: membership.campaignId,
				status: membership.status
			})
			.onConflictDoUpdate({
				target: [membershipCampaignMemberships.personId, membershipCampaignMemberships.campaignId],
				set: {
					status: membership.status
				}
			});
	}
}
