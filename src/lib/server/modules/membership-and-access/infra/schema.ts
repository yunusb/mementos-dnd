import { check, index, integer, pgEnum, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

import { betterAuthUser } from '$lib/server/auth/better-auth-schema';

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

export const membershipOperatorGrantStatus = pgEnum('membership_operator_grant_status', [
	'active',
	'revoked'
]);

export const membershipOperatorAuthorityEvent = pgEnum('membership_operator_authority_event', [
	'operator_authority_bootstrapped',
	'operator_authority_recovered',
	'operator_authority_granted',
	'operator_authority_revoked'
]);

export const membershipOperatorAdministrationScope = pgTable(
	'membership_operator_administration_scope',
	{
		scopeId: text('scope_id').primaryKey(),
		updatedAt: text('updated_at').notNull()
	},
	(table) => [
		check('membership_operator_administration_scope_global_check', sql`${table.scopeId} = 'global'`)
	]
);

export const membershipOperatorGrants = pgTable(
	'membership_operator_grants',
	{
		personId: text('person_id')
			.primaryKey()
			.references(() => betterAuthUser.id, { onDelete: 'restrict' }),
		status: membershipOperatorGrantStatus('status').notNull(),
		grantedBy: text('granted_by')
			.notNull()
			.references(() => betterAuthUser.id, { onDelete: 'restrict' }),
		grantedAt: text('granted_at').notNull(),
		revokedBy: text('revoked_by').references(() => betterAuthUser.id, { onDelete: 'restrict' }),
		revokedAt: text('revoked_at'),
		revision: integer('revision').notNull()
	},
	(table) => [
		index('membership_operator_grants_status_idx').on(table.status),
		check('membership_operator_grants_revision_check', sql`${table.revision} > 0`),
		check(
			'membership_operator_grants_revocation_check',
			sql`(${table.status} = 'active' AND ${table.revokedBy} IS NULL AND ${table.revokedAt} IS NULL)
				OR (${table.status} = 'revoked' AND ${table.revokedBy} IS NOT NULL AND ${table.revokedAt} IS NOT NULL)`
		)
	]
);

export const membershipOperatorAuthorityAudit = pgTable(
	'membership_operator_authority_audit',
	{
		personId: text('person_id')
			.notNull()
			.references(() => membershipOperatorGrants.personId, { onDelete: 'restrict' }),
		revision: integer('revision').notNull(),
		eventType: membershipOperatorAuthorityEvent('event_type').notNull(),
		actorPersonId: text('actor_person_id')
			.notNull()
			.references(() => betterAuthUser.id, { onDelete: 'restrict' }),
		occurredAt: text('occurred_at').notNull()
	},
	(table) => [
		primaryKey({ columns: [table.personId, table.revision] }),
		index('membership_operator_authority_audit_occurred_at_idx').on(table.occurredAt),
		check('membership_operator_authority_audit_revision_check', sql`${table.revision} > 0`)
	]
);

export type MembershipOperatorGrantRecord = typeof membershipOperatorGrants.$inferSelect;
export type MembershipOperatorAuthorityAuditRecord =
	typeof membershipOperatorAuthorityAudit.$inferSelect;
