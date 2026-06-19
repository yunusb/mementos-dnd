import type { RequestHandler } from '@sveltejs/kit';

import { handleBetterAuthRouteRequest } from '$lib/server/auth/sveltekit-runtime';

const handleAuthRequest: RequestHandler = ({ request }) => handleBetterAuthRouteRequest(request);

export const GET = handleAuthRequest;
export const POST = handleAuthRequest;
export const PUT = handleAuthRequest;
export const PATCH = handleAuthRequest;
export const DELETE = handleAuthRequest;
