import {
	getAuthenticatedCallerFromEvent,
	type AuthenticatedCaller,
	type FakeLocalAuthEvent
} from './fake-local';
import type { BetterAuthSessionReader } from './better-auth-server';
import {
	parseRuntimeTargetConfig,
	type RuntimeEnvironment
} from '$lib/server/runtime-target-config';

export type RuntimeAuthEvent = FakeLocalAuthEvent;

export interface RuntimeAuthDependencies {
	env?: RuntimeEnvironment;
	betterAuthSessionReader?: BetterAuthSessionReader;
}

export async function getAuthenticatedCallerForRuntimeTarget(
	event: RuntimeAuthEvent,
	dependencies: RuntimeAuthDependencies = {}
): Promise<AuthenticatedCaller | null> {
	const result = parseRuntimeTargetConfig(dependencies.env ?? process.env);
	if (!result.ok) {
		return null;
	}

	if (result.config.auth.provider === 'fake_local') {
		return getAuthenticatedCallerFromEvent(event);
	}

	const personIdFromLocals = readNonEmptyString(event.locals.authenticatedPersonId);
	if (personIdFromLocals !== null) {
		return { personId: personIdFromLocals };
	}

	const sessionReader = dependencies.betterAuthSessionReader;
	if (sessionReader === undefined) {
		return null;
	}

	const personId = readNonEmptyString(
		await sessionReader.readAuthenticatedPersonId({ headers: event.request.headers })
	);
	return personId === null ? null : { personId };
}

export async function populateBetterAuthCallerLocal(
	event: RuntimeAuthEvent,
	sessionReader: BetterAuthSessionReader
): Promise<void> {
	const personId = readNonEmptyString(
		await sessionReader.readAuthenticatedPersonId({ headers: event.request.headers })
	);
	if (personId === null) {
		delete event.locals.authenticatedPersonId;
		return;
	}

	event.locals.authenticatedPersonId = personId;
}

function readNonEmptyString(value: string | null | undefined): string | null {
	if (typeof value !== 'string') {
		return null;
	}

	const trimmed = value.trim();
	return trimmed.length === 0 ? null : trimmed;
}
