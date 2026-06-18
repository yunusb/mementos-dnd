import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';

import { authenticatedPerson } from '$lib/modules/membership-and-access/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignSessionId
} from '$lib/modules/membership-and-access/core/domain/value-objects';
import { createMembershipAndAccessServiceApi } from '$lib/modules/membership-and-access/core/service';
import { createCampaignRecordRemoteHandlers } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';
import { createFakeUs001CampaignRecordServiceApi } from '$lib/server/modules/campaign-record/wiring';
import { FakeCampaignMembershipReader } from '$lib/server/modules/membership-and-access/infra/fake-membership-reader';
import {
	createBetterAuthServer,
	createBetterAuthSessionReader
} from '$lib/server/auth/better-auth-server';
import { betterAuthDrizzleSchema, betterAuthUser } from '$lib/server/auth/better-auth-schema';
import {
	getAuthenticatedCallerForRuntimeTarget,
	type RuntimeAuthEvent
} from '$lib/server/auth/runtime';
import type { RuntimeEnvironment } from '$lib/server/runtime-target-config';

const realBetterAuthEnv: RuntimeEnvironment = {
	APP_TARGET_MODE: 'local_real_provider',
	ENABLE_REAL_BETTER_AUTH: 'true',
	BETTER_AUTH_SECRET: 'test-secret-with-enough-entropy-for-local-validation',
	BETTER_AUTH_URL: 'http://localhost:56000',
	BETTER_AUTH_DATABASE_ADAPTER: 'drizzle_postgres'
};

describe('US-020 Better Auth connector path', () => {
	it('keeps fake/local auth as the default even when Better Auth secrets are present', async () => {
		const caller = await getAuthenticatedCallerForRuntimeTarget(
			createAuthEvent({
				headers: { 'x-mementos-person-id': 'person-member' }
			}),
			{
				env: {
					BETTER_AUTH_SECRET: 'secret-present-but-gate-closed'
				},
				betterAuthSessionReader: {
					readAuthenticatedPersonId: async () => {
						throw new Error('Better Auth should not be called in fake/local mode');
					}
				}
			}
		);

		expect(caller).toStrictEqual({ personId: 'person-member' });
	});

	it('fails closed instead of falling back to fake headers when Better Auth is enabled but unavailable', async () => {
		const caller = await getAuthenticatedCallerForRuntimeTarget(
			createAuthEvent({
				headers: { 'x-mementos-person-id': 'person-member' }
			}),
			{ env: realBetterAuthEnv }
		);

		expect(caller).toBeNull();
	});

	it('applies the Better Auth Drizzle/Postgres migration with the expected auth tables', async () => {
		const { client } = await createMigratedBetterAuthDatabase();

		const tables = await client.query<{ table_name: string }>(
			`
				select table_name
				from information_schema.tables
				where table_schema = 'public'
				order by table_name
			`
		);

		expect(tables.rows.map((row) => row.table_name)).toEqual(
			expect.arrayContaining(['user', 'session', 'account', 'verification'])
		);
	});

	it('maps a real Better Auth Drizzle session into the existing personId caller contract', async () => {
		const { db } = await createMigratedBetterAuthDatabase();
		const auth = createBetterAuthServer({
			db,
			secret: 'test-secret-with-enough-entropy-for-local-validation',
			baseURL: 'http://localhost:56000'
		});

		const response = await auth.handler(
			new Request('http://localhost:56000/api/auth/sign-up/email', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					name: 'Table Member',
					email: 'member@example.test',
					password: 'correct horse battery staple'
				})
			})
		);
		expect(response.status).toBe(200);

		const body = (await response.json()) as { user: { id: string } };
		const cookie = cookieHeaderFromResponse(response);
		const caller = await getAuthenticatedCallerForRuntimeTarget(
			createAuthEvent({ headers: { cookie } }),
			{
				env: realBetterAuthEnv,
				betterAuthSessionReader: createBetterAuthSessionReader(auth)
			}
		);

		expect(caller).toStrictEqual({ personId: body.user.id });

		const persistedUsers = await db.select().from(betterAuthUser);
		expect(persistedUsers).toHaveLength(1);
		expect(persistedUsers[0]).toMatchObject({
			id: body.user.id,
			email: 'member@example.test'
		});
	});

	it('uses the Better Auth subject for Membership and Access decisions without leaking private materials on denial', async () => {
		const { db } = await createMigratedBetterAuthDatabase();
		const auth = createBetterAuthServer({
			db,
			secret: 'test-secret-with-enough-entropy-for-local-validation',
			baseURL: 'http://localhost:56000'
		});
		const response = await auth.handler(
			new Request('http://localhost:56000/api/auth/sign-up/email', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					name: 'Campaign Member',
					email: 'campaign-member@example.test',
					password: 'correct horse battery staple'
				})
			})
		);
		const body = (await response.json()) as { user: { id: string } };
		const cookie = cookieHeaderFromResponse(response);
		const sessionReader = createBetterAuthSessionReader(auth);
		const membershipAndAccess = createMembershipAndAccessServiceApi({
			campaignMemberships: new FakeCampaignMembershipReader([
				{
					personId: authenticatedPersonId(body.user.id),
					campaignId: campaignId('campaign-m001'),
					status: 'active'
				}
			])
		});
		const decision = await membershipAndAccess.authorizeCampaignMaterialAccess({
			person: authenticatedPerson(authenticatedPersonId(body.user.id)),
			material: {
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001'),
				materialType: 'raw_audio'
			},
			action: 'read'
		});
		expect(decision).toMatchObject({
			allowed: true,
			reason: 'campaign_member',
			action: 'read'
		});

		const campaignRecord = createFakeUs001CampaignRecordServiceApi({ membershipAndAccess });
		const memberHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord,
			getCaller: () =>
				getAuthenticatedCallerForRuntimeTarget(createAuthEvent({ headers: { cookie } }), {
					env: realBetterAuthEnv,
					betterAuthSessionReader: sessionReader
				})
		});
		const memberVisible = await memberHandlers.listVisibleCampaignSessions({
			campaignId: 'campaign-m001'
		});
		expect(memberVisible).toMatchObject({
			ok: true,
			sessions: [expect.objectContaining({ sessionId: 'session-001' })]
		});

		const unauthenticatedHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord,
			getCaller: () =>
				getAuthenticatedCallerForRuntimeTarget(createAuthEvent(), {
					env: realBetterAuthEnv,
					betterAuthSessionReader: sessionReader
				})
		});
		const denied = await unauthenticatedHandlers.openCampaignSession({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});

		expect(denied).toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
		expect(JSON.stringify(denied)).not.toContain('raw-audio-session-001');
		expect(JSON.stringify(denied)).not.toContain('A draft transcript for the table.');
		expect(JSON.stringify(denied)).not.toContain('The party crossed the old bridge.');
	});
});

async function createMigratedBetterAuthDatabase() {
	const client = new PGlite();
	const db = drizzle(client, { schema: betterAuthDrizzleSchema });
	const migrationSql = await readFile(
		fileURLToPath(new URL('../db/migrations/0019_us020_better_auth_identity.sql', import.meta.url)),
		'utf8'
	);
	await client.exec(migrationSql);

	return { client, db };
}

function createAuthEvent(input: { headers?: Record<string, string> } = {}): RuntimeAuthEvent {
	const headers = new Headers(input.headers ?? {});

	return {
		locals: {},
		request: { headers },
		cookies: {
			get: (name) => readCookie(headers.get('cookie') ?? '', name)
		}
	};
}

function cookieHeaderFromResponse(response: Response): string {
	const cookieHeaders =
		(response.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie?.() ??
		[response.headers.get('set-cookie')].filter((value): value is string => value !== null);

	return cookieHeaders.map((cookie) => cookie.split(';')[0]).join('; ');
}

function readCookie(cookieHeader: string, name: string): string | undefined {
	const prefix = `${name}=`;
	return cookieHeader
		.split(';')
		.map((value) => value.trim())
		.find((value) => value.startsWith(prefix))
		?.slice(prefix.length);
}
