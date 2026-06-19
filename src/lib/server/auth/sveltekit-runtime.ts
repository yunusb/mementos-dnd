import { getDefaultBetterAuthApplicationRuntime } from './application-runtime';
import { populateBetterAuthCallerLocal, type RuntimeAuthEvent } from './runtime';
import type { BetterAuthServer, BetterAuthSessionReader } from './better-auth-server';

export interface BetterAuthSvelteKitRuntime {
	auth: BetterAuthServer;
	sessionReader: BetterAuthSessionReader;
}

export type BetterAuthRuntimeProvider = () => Promise<BetterAuthSvelteKitRuntime | null>;

export async function populateBetterAuthLocalForRequest(
	event: RuntimeAuthEvent,
	getRuntime: BetterAuthRuntimeProvider = getDefaultBetterAuthApplicationRuntime
): Promise<void> {
	try {
		const runtime = await getRuntime();
		if (runtime === null) {
			return;
		}

		await populateBetterAuthCallerLocal(event, runtime.sessionReader);
	} catch {
		delete event.locals.authenticatedPersonId;
	}
}

export async function handleBetterAuthRouteRequest(
	request: Request,
	getRuntime: BetterAuthRuntimeProvider = getDefaultBetterAuthApplicationRuntime
): Promise<Response> {
	try {
		const runtime = await getRuntime();
		if (runtime === null) {
			return new Response(null, { status: 404 });
		}

		return await runtime.auth.handler(request);
	} catch {
		return new Response('Authentication unavailable', { status: 503 });
	}
}
