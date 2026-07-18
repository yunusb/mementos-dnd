import { createPostgresDrizzleConnection } from '$lib/server/db/postgres';
import type { RuntimeEnvironment } from '$lib/server/runtime-target-config';
import { HmacOperationalReferenceRedactor } from '$lib/server/security/hmac-operational-reference';

import { createDrizzleMembershipAndAccessServiceApi } from './wiring';

let configuredRuntime: ReturnType<typeof createOperatorAccessRuntime> | null = null;

export function createOperatorAccessRuntime(env: RuntimeEnvironment = process.env) {
	const databaseUrl = requiredValue(env, 'DATABASE_URL');
	const secret =
		readValue(env, 'PROCESSING_SAFETY_REFERENCE_SECRET') ??
		requiredValue(env, 'BETTER_AUTH_SECRET');
	const connection = createPostgresDrizzleConnection(databaseUrl);
	const redactor = new HmacOperationalReferenceRedactor(secret);
	return {
		membershipAndAccess: createDrizzleMembershipAndAccessServiceApi(connection.db),
		redactor: { redactPerson: (personId: string) => redactor.redact('person', personId, 'usr') }
	};
}

export function getConfiguredOperatorAccessRuntime() {
	configuredRuntime ??= createOperatorAccessRuntime();
	return configuredRuntime;
}

function readValue(env: RuntimeEnvironment, name: string): string | undefined {
	const value = env[name]?.trim();
	return value === '' ? undefined : value;
}

function requiredValue(env: RuntimeEnvironment, name: string): string {
	const value = readValue(env, name);
	if (value === undefined) throw new Error(`${name} is required for operator access operations.`);
	return value;
}
