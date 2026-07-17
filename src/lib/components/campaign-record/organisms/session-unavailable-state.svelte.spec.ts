import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import SessionUnavailableState from './session-unavailable-state.svelte';

describe('SessionUnavailableState', () => {
	it('explains denied or deleted sessions without leaking private material context', async () => {
		expect.hasAssertions();

		const screen = await render(SessionUnavailableState, { campaignId: 'campaign-m001' });

		await expect
			.element(screen.getByRole('heading', { name: 'Session unavailable' }))
			.toBeVisible();
		await expect.element(screen.getByText('Table access boundary')).toBeVisible();
		await expect
			.element(screen.getByText('No private session material is shown from this state.'))
			.toBeVisible();
		await expect
			.element(screen.getByRole('link', { name: 'Back to campaign workspace' }))
			.toBeVisible();

		const bodyText = document.body.textContent ?? '';
		expect(bodyText).not.toContain('A draft transcript for the table.');
		expect(bodyText).not.toContain('Latest official account.');
		expect(bodyText).not.toContain('storageKey');
		expect(bodyText).not.toContain('providerCorrelationId');
	});
});
