import { randomUUID } from 'node:crypto';

import { drizzleAdapter, type DB } from '@better-auth/drizzle-adapter';
import { betterAuth } from 'better-auth';

import { betterAuthDrizzleSchema } from './better-auth-schema';

export interface CreateBetterAuthServerOptions {
	db: DB;
	secret: string;
	baseURL: string;
	trustedOrigins?: string[];
}

export interface BetterAuthServer {
	handler(request: Request): Response | Promise<Response>;
	api: {
		getSession(context: {
			headers: Headers;
			query?: {
				disableCookieCache?: boolean;
				disableRefresh?: boolean;
			};
			asResponse: false;
		}): Promise<BetterAuthSessionResult | null>;
	};
}

export interface BetterAuthSessionResult {
	session: {
		id: string;
		userId: string;
	};
	user: {
		id: string;
		email: string;
		name: string;
	};
}

export interface BetterAuthSessionReader {
	readAuthenticatedPersonId(input: { headers: Headers }): Promise<string | null>;
}

export function createBetterAuthServer(options: CreateBetterAuthServerOptions): BetterAuthServer {
	return betterAuth({
		appName: 'Mementos DnD',
		baseURL: options.baseURL,
		basePath: '/api/auth',
		trustedOrigins: options.trustedOrigins,
		secret: options.secret,
		database: drizzleAdapter(options.db, {
			provider: 'pg',
			schema: betterAuthDrizzleSchema
		}),
		emailAndPassword: {
			enabled: true
		},
		advanced: {
			database: {
				generateId: () => randomUUID()
			}
		}
	}) as BetterAuthServer;
}

export function createBetterAuthSessionReader(auth: BetterAuthServer): BetterAuthSessionReader {
	return {
		readAuthenticatedPersonId: async ({ headers }) => {
			const session = await auth.api.getSession({
				headers,
				query: {
					disableCookieCache: true
				},
				asResponse: false
			});

			return session?.user.id ?? null;
		}
	};
}
