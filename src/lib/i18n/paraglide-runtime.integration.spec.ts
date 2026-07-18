import { describe, expect, it } from 'vitest';

import * as m from '$lib/paraglide/messages.js';
import {
	baseLocale,
	cookieName,
	getLocale,
	getTextDirection,
	strategy
} from '$lib/paraglide/runtime.js';
import { paraglideMiddleware } from '$lib/paraglide/server.js';

type RuntimeSnapshot = {
	locale: string;
	ambientLocale: string;
	direction: string;
	probe: string;
	pathname: string;
};

async function snapshot(request: Request, pauseMs = 0): Promise<RuntimeSnapshot> {
	const response = await paraglideMiddleware(
		request,
		async ({ request: localizedRequest, locale }) => {
			if (pauseMs > 0) {
				await new Promise((resolve) => setTimeout(resolve, pauseMs));
			}

			return Response.json({
				locale,
				ambientLocale: getLocale(),
				direction: getTextDirection(locale),
				probe: m.locale_probe(),
				pathname: new URL(localizedRequest.url).pathname
			} satisfies RuntimeSnapshot);
		}
	);

	return response.json() as Promise<RuntimeSnapshot>;
}

describe('Paraglide SvelteKit runtime contract', () => {
	it('uses the accepted locale order and French fallback', async () => {
		expect(baseLocale).toBe('fr');
		expect(strategy).toEqual(['cookie', 'preferredLanguage', 'baseLocale']);

		await expect(
			snapshot(new Request('http://localhost/campaigns/table-1'))
		).resolves.toMatchObject({
			locale: 'fr',
			ambientLocale: 'fr',
			direction: 'ltr',
			probe: 'français',
			pathname: '/campaigns/table-1'
		});
	});

	it('prefers an explicit cookie over browser language without changing the route', async () => {
		const request = new Request('http://localhost/campaigns/table-1?mode=history', {
			headers: {
				'accept-language': 'fr-FR,fr;q=0.9',
				cookie: `${cookieName}=en`
			}
		});

		await expect(snapshot(request)).resolves.toMatchObject({
			locale: 'en',
			ambientLocale: 'en',
			direction: 'ltr',
			probe: 'English',
			pathname: '/campaigns/table-1'
		});
	});

	it('matches supported base language subtags from Accept-Language', async () => {
		const request = new Request('http://localhost/', {
			headers: { 'accept-language': 'en-GB,en;q=0.8' }
		});

		await expect(snapshot(request)).resolves.toMatchObject({
			locale: 'en',
			ambientLocale: 'en',
			probe: 'English'
		});
	});

	it('isolates concurrent French and English request contexts', async () => {
		const [french, english] = await Promise.all([
			snapshot(
				new Request('http://localhost/campaigns/fr', {
					headers: { cookie: `${cookieName}=fr` }
				}),
				15
			),
			snapshot(
				new Request('http://localhost/campaigns/en', {
					headers: { cookie: `${cookieName}=en` }
				}),
				5
			)
		]);

		expect(french).toMatchObject({ locale: 'fr', ambientLocale: 'fr', probe: 'français' });
		expect(english).toMatchObject({ locale: 'en', ambientLocale: 'en', probe: 'English' });
	});
});
