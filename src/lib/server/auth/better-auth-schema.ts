import { boolean, index, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

export const betterAuthUser = pgTable(
	'user',
	{
		id: text('id').primaryKey(),
		name: text('name').notNull(),
		email: text('email').notNull(),
		emailVerified: boolean('email_verified').notNull().default(false),
		image: text('image'),
		createdAt: timestamp('created_at', { mode: 'date' }).notNull(),
		updatedAt: timestamp('updated_at', { mode: 'date' }).notNull()
	},
	(table) => [uniqueIndex('better_auth_user_email_unique').on(table.email)]
);

export const betterAuthSession = pgTable(
	'session',
	{
		id: text('id').primaryKey(),
		expiresAt: timestamp('expires_at', { mode: 'date' }).notNull(),
		token: text('token').notNull(),
		createdAt: timestamp('created_at', { mode: 'date' }).notNull(),
		updatedAt: timestamp('updated_at', { mode: 'date' }).notNull(),
		ipAddress: text('ip_address'),
		userAgent: text('user_agent'),
		userId: text('user_id')
			.notNull()
			.references(() => betterAuthUser.id, { onDelete: 'cascade' })
	},
	(table) => [
		uniqueIndex('better_auth_session_token_unique').on(table.token),
		index('better_auth_session_user_id_idx').on(table.userId)
	]
);

export const betterAuthAccount = pgTable(
	'account',
	{
		id: text('id').primaryKey(),
		accountId: text('account_id').notNull(),
		providerId: text('provider_id').notNull(),
		userId: text('user_id')
			.notNull()
			.references(() => betterAuthUser.id, { onDelete: 'cascade' }),
		accessToken: text('access_token'),
		refreshToken: text('refresh_token'),
		idToken: text('id_token'),
		accessTokenExpiresAt: timestamp('access_token_expires_at', { mode: 'date' }),
		refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { mode: 'date' }),
		scope: text('scope'),
		password: text('password'),
		createdAt: timestamp('created_at', { mode: 'date' }).notNull(),
		updatedAt: timestamp('updated_at', { mode: 'date' }).notNull()
	},
	(table) => [
		index('better_auth_account_user_id_idx').on(table.userId),
		uniqueIndex('better_auth_account_provider_account_unique').on(table.providerId, table.accountId)
	]
);

export const betterAuthVerification = pgTable(
	'verification',
	{
		id: text('id').primaryKey(),
		identifier: text('identifier').notNull(),
		value: text('value').notNull(),
		expiresAt: timestamp('expires_at', { mode: 'date' }).notNull(),
		createdAt: timestamp('created_at', { mode: 'date' }),
		updatedAt: timestamp('updated_at', { mode: 'date' })
	},
	(table) => [index('better_auth_verification_identifier_idx').on(table.identifier)]
);

export const betterAuthDrizzleSchema = {
	user: betterAuthUser,
	session: betterAuthSession,
	account: betterAuthAccount,
	verification: betterAuthVerification
};

export type BetterAuthUserRecord = typeof betterAuthUser.$inferSelect;
export type BetterAuthSessionRecord = typeof betterAuthSession.$inferSelect;
export type BetterAuthAccountRecord = typeof betterAuthAccount.$inferSelect;
export type BetterAuthVerificationRecord = typeof betterAuthVerification.$inferSelect;
