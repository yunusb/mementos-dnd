import path from 'node:path';

import {
	applyPostgresMigrations,
	createPostgresDrizzleConnection,
	type PostgresDrizzleConnection
} from '$lib/server/db/postgres';
import {
	parseRuntimeTargetConfig,
	type RuntimeEnvironment
} from '$lib/server/runtime-target-config';

import {
	createBetterAuthServer,
	createBetterAuthSessionReader,
	type BetterAuthServer,
	type BetterAuthSessionReader
} from './better-auth-server';

export interface BetterAuthApplicationRuntime {
	auth: BetterAuthServer;
	sessionReader: BetterAuthSessionReader;
	close(): Promise<void>;
}

let defaultRuntimePromise: Promise<BetterAuthApplicationRuntime> | null = null;

export async function getDefaultBetterAuthApplicationRuntime(
	env: RuntimeEnvironment = process.env
): Promise<BetterAuthApplicationRuntime | null> {
	const parsed = parseRuntimeTargetConfig(env);
	if (!parsed.ok || parsed.config.auth.provider !== 'better_auth') {
		return null;
	}

	defaultRuntimePromise ??= createBetterAuthApplicationRuntime(env).catch((error) => {
		defaultRuntimePromise = null;
		throw error;
	});

	return defaultRuntimePromise;
}

export async function createBetterAuthApplicationRuntime(
	env: RuntimeEnvironment
): Promise<BetterAuthApplicationRuntime> {
	const parsed = parseRuntimeTargetConfig(env);
	if (!parsed.ok || parsed.config.auth.provider !== 'better_auth') {
		throw new Error('Better Auth is not enabled for this runtime target.');
	}

	const connection = createPostgresDrizzleConnection(requiredEnv(env, 'DATABASE_URL'));
	try {
		if (readBooleanEnv(env, 'US020_APPLY_MIGRATIONS_ON_START', false)) {
			await applyPostgresMigrations({
				pool: connection.pool,
				migrationsDirectory: migrationsDirectory(env)
			});
		}

		return createRuntimeFromConnection(connection, env);
	} catch (error) {
		await connection.close();
		throw error;
	}
}

function createRuntimeFromConnection(
	connection: PostgresDrizzleConnection,
	env: RuntimeEnvironment
): BetterAuthApplicationRuntime {
	const auth = createBetterAuthServer({
		db: connection.db,
		secret: requiredEnv(env, 'BETTER_AUTH_SECRET'),
		baseURL: requiredEnv(env, 'BETTER_AUTH_URL'),
		trustedOrigins: readCsvEnv(env, 'BETTER_AUTH_TRUSTED_ORIGINS')
	});

	return {
		auth,
		sessionReader: createBetterAuthSessionReader(auth),
		close: () => connection.close()
	};
}

function migrationsDirectory(env: RuntimeEnvironment): string {
	return env.DB_MIGRATIONS_DIR?.trim() || path.resolve(process.cwd(), 'migrations');
}

function readBooleanEnv(env: RuntimeEnvironment, variable: string, fallback: boolean): boolean {
	const raw = env[variable]?.trim();
	if (raw === undefined || raw === '') {
		return fallback;
	}
	return raw === 'true';
}

function requiredEnv(env: RuntimeEnvironment, variable: string): string {
	const value = env[variable]?.trim();
	if (value === undefined || value === '') {
		throw new Error(`${variable} is required.`);
	}
	return value;
}

function readCsvEnv(env: RuntimeEnvironment, variable: string): string[] | undefined {
	const value = env[variable]?.trim();
	if (value === undefined || value === '') {
		return undefined;
	}

	return value
		.split(',')
		.map((entry) => entry.trim())
		.filter((entry) => entry.length > 0);
}
