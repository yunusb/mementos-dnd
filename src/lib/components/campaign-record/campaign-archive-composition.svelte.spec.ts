import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import '../../../routes/layout.css';
import CampaignArchiveCompositionEvidence from './__fixtures__/campaign-archive-composition-evidence.svelte';

describe('Campaign archive composition', () => {
	for (const theme of ['light', 'dark'] as const) {
		it(`owns the archive shell and route-state presentation in ${theme} mode`, async () => {
			expect.hasAssertions();

			const screen = await render(CampaignArchiveCompositionEvidence, {
				state: 'archive',
				theme
			});

			const shell = screen.getByRole('main');
			await expect.element(shell).toBeVisible();
			expect(shell.element().classList.contains('campaign-archive-shell')).toBe(false);
			await expect.element(screen.getByRole('heading', { name: 'Campaign records' })).toBeVisible();
			await expect
				.element(screen.getByRole('list', { name: 'Visible campaign records' }))
				.toBeVisible();
			await expect
				.element(screen.getByRole('link', { name: 'Open record: Ashen Coast' }))
				.toBeVisible();
		});
	}

	it('keeps first-run, loading, empty, and denied states explicit and actionable', async () => {
		expect.hasAssertions();

		const firstRun = await render(CampaignArchiveCompositionEvidence, { state: 'first-run' });
		await expect
			.element(firstRun.getByRole('heading', { name: 'Start a campaign record' }))
			.toBeVisible();
		await expect.element(firstRun.getByLabelText('Campaign name')).toBeVisible();
		firstRun.unmount();

		const loading = await render(CampaignArchiveCompositionEvidence, { state: 'loading' });
		await expect
			.element(loading.getByRole('status', { name: 'Loading campaign records' }))
			.toBeVisible();
		loading.unmount();

		const empty = await render(CampaignArchiveCompositionEvidence, { state: 'empty' });
		await expect
			.element(empty.getByRole('heading', { name: 'Create the first session' }))
			.toBeVisible();
		await expect.element(empty.getByLabelText('Session title')).toBeVisible();
		empty.unmount();

		const denied = await render(CampaignArchiveCompositionEvidence, { state: 'denied' });
		await expect
			.element(denied.getByRole('heading', { name: 'Campaign unavailable' }))
			.toBeVisible();
		await expect
			.element(denied.getByRole('link', { name: 'Return to campaign archive' }))
			.toBeVisible();
		expect(document.querySelector('[data-slot="card"]')).toBeNull();
	});
});
