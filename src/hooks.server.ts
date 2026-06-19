import type { Handle } from '@sveltejs/kit';

import { populateBetterAuthLocalForRequest } from '$lib/server/auth/sveltekit-runtime';

export const handle: Handle = async ({ event, resolve }) => {
	await populateBetterAuthLocalForRequest(event);

	return resolve(event);
};
