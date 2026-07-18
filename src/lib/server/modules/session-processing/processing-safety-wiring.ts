import type { MembershipAndAccessServiceApi } from '$lib/modules/membership-and-access/core/api';
import {
	createProcessingSafetyServiceApi,
	type ProcessingSafetyServiceApi
} from '$lib/modules/session-processing/core/api';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { createPostgresDrizzleConnection } from '$lib/server/db/postgres';
import { createDrizzleMembershipAndAccessServiceApi } from '$lib/server/modules/membership-and-access/wiring';
import type { RuntimeEnvironment } from '$lib/server/runtime-target-config';

import { MembershipAndAccessProcessingSafetyAuthorityAdapter } from './infra/processing-safety-authority-port';
import { HmacProcessingSafetyReferenceRedactor } from './infra/processing-safety-reference-redactor';
import { DrizzleProcessingSafetyRepository } from './infra/repo-processing-safety-drizzle';

export interface DrizzleProcessingSafetyRuntimeOptions {
	db: Us001DrizzleDatabase;
	membershipAndAccess?: MembershipAndAccessServiceApi;
	referenceSecret: string;
	clock?: { now(): string };
}

export function createDrizzleProcessingSafetyServiceApi(
	options: DrizzleProcessingSafetyRuntimeOptions
): ProcessingSafetyServiceApi {
	const membershipAndAccess =
		options.membershipAndAccess ?? createDrizzleMembershipAndAccessServiceApi(options.db);
	const authority = new MembershipAndAccessProcessingSafetyAuthorityAdapter(membershipAndAccess);
	return createProcessingSafetyServiceApi({
		authority,
		repository: new DrizzleProcessingSafetyRepository(options.db, authority),
		redactor: new HmacProcessingSafetyReferenceRedactor(options.referenceSecret),
		clock: options.clock ?? { now: () => new Date().toISOString() }
	});
}

let configuredProcessingSafety: ProcessingSafetyServiceApi | null = null;

export function getConfiguredProcessingSafetyServiceApi(
	env: RuntimeEnvironment = process.env
): ProcessingSafetyServiceApi {
	if (configuredProcessingSafety !== null) return configuredProcessingSafety;
	const databaseUrl = requiredValue(env, 'DATABASE_URL');
	const referenceSecret =
		readValue(env, 'PROCESSING_SAFETY_REFERENCE_SECRET') ??
		requiredValue(env, 'BETTER_AUTH_SECRET');
	const connection = createPostgresDrizzleConnection(databaseUrl);
	configuredProcessingSafety = createDrizzleProcessingSafetyServiceApi({
		db: connection.db,
		referenceSecret
	});
	return configuredProcessingSafety;
}

function readValue(env: RuntimeEnvironment, name: string): string | undefined {
	const value = env[name]?.trim();
	return value === '' ? undefined : value;
}

function requiredValue(env: RuntimeEnvironment, name: string): string {
	const value = readValue(env, name);
	if (value === undefined) throw new Error(`${name} is required for processing safety operations.`);
	return value;
}
