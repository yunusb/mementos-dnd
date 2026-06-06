import { pgEnum, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const membershipCampaignMembershipStatus = pgEnum('membership_campaign_membership_status', [
	'active'
]);

export const membershipCampaignMemberships = pgTable(
	'membership_campaign_memberships',
	{
		personId: text('person_id').notNull(),
		campaignId: text('campaign_id').notNull(),
		status: membershipCampaignMembershipStatus('status').notNull().default('active'),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [primaryKey({ columns: [table.personId, table.campaignId] })]
);

export type MembershipCampaignMembershipRecord = typeof membershipCampaignMemberships.$inferSelect;
