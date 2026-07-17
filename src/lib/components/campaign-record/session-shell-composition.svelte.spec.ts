import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import '../../../routes/layout.css';
import SessionShellCompositionEvidence from './__fixtures__/session-shell-composition-evidence.svelte';

describe('Session workspace shell composition', () => {
	for (const theme of ['light', 'dark'] as const) {
		it(`owns the running head and mode navigation in ${theme} mode`, async () => {
			expect.hasAssertions();

			const screen = await render(SessionShellCompositionEvidence, {
				state: 'processing',
				theme
			});

			const context = screen.getByRole('region', { name: 'Session record context' });
			const tabList = screen.getByRole('tablist', { name: 'Session workspace' });
			await expect.element(context.getByRole('heading', { name: 'Stormwatch' })).toBeVisible();
			await expect.element(context.getByText('Ashen Coast')).toBeVisible();
			await expect.element(tabList).toBeVisible();
			expect(tabList.element().classList.contains('campaign-mode-list')).toBe(false);
			await expect
				.element(screen.getByRole('tab', { name: 'Overview' }))
				.toHaveAttribute('aria-selected', 'true');
			await expect.element(screen.getByText('Processing status', { exact: true })).toBeVisible();

			await screen.getByRole('tab', { name: 'Chronicle' }).click();
			await expect.element(screen.getByText('Chronicle workspace evidence')).toBeVisible();
			await expect
				.element(screen.getByText('Processing status', { exact: true }))
				.not.toBeVisible();
		});
	}

	it('keeps upload, failed retry, unavailable, and denied states explicit and private-safe', async () => {
		expect.hasAssertions();

		const upload = await render(SessionShellCompositionEvidence, { state: 'upload' });
		await expect
			.element(upload.getByRole('heading', { name: 'Session audio upload' }))
			.toBeVisible();
		await expect.element(upload.getByLabelText('Session audio file')).toBeVisible();
		upload.unmount();

		const failed = await render(SessionShellCompositionEvidence, { state: 'failed' });
		await expect.element(failed.getByText('Processing status', { exact: true })).toBeVisible();
		await expect.element(failed.getByRole('button', { name: 'Retry transcription' })).toBeVisible();
		failed.unmount();

		const deletion = await render(SessionShellCompositionEvidence, { state: 'deletion' });
		await deletion.getByText('Session controls', { exact: true }).click();
		await expect
			.element(deletion.getByRole('heading', { name: 'Delete unpublished draft' }))
			.toBeVisible();
		await expect
			.element(deletion.getByRole('button', { name: 'Delete unpublished draft' }))
			.toBeVisible();
		deletion.unmount();

		const denied = await render(SessionShellCompositionEvidence, { state: 'denied' });
		await expect
			.element(denied.getByRole('heading', { name: 'Session unavailable' }))
			.toBeVisible();
		await expect
			.element(denied.getByText('No private session material is shown from this state.'))
			.toBeVisible();
		expect(document.body.textContent).not.toContain('providerCorrelationId');
	});
});
