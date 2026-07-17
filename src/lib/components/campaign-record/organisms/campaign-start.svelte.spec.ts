import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';

import type { CreateCampaignRemoteResult } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

import CampaignStart from './campaign-start.svelte';

describe('CampaignStart', () => {
	it('shows a first-run campaign creation surface when no campaigns are visible', async () => {
		expect.hasAssertions();

		const createCampaign = vi.fn<() => Promise<CreateCampaignRemoteResult>>();
		const screen = await render(CampaignStart, {
			campaigns: [],
			createCampaign
		});

		await expect
			.element(screen.getByRole('heading', { name: 'Start a campaign record' }))
			.toBeVisible();
		await expect.element(screen.getByLabelText('Campaign name')).toBeVisible();
		await expect.element(screen.getByRole('button', { name: 'Create campaign' })).toBeVisible();
		await expect.element(screen.getByText('Open Campaign Record')).not.toBeInTheDocument();
	});

	it('creates a campaign and reports the created campaign for navigation', async () => {
		expect.hasAssertions();

		const createdCampaign = {
			campaignId: 'campaign-start-flow',
			title: 'Ashen Coast'
		};
		const createCampaign = vi.fn(
			async (): Promise<CreateCampaignRemoteResult> => ({
				ok: true,
				campaign: createdCampaign
			})
		);
		const onCampaignCreated = vi.fn();
		const screen = await render(CampaignStart, {
			campaigns: [],
			createCampaign,
			onCampaignCreated
		});

		await screen.getByLabelText('Campaign name').fill('  Ashen Coast  ');
		await screen.getByRole('button', { name: 'Create campaign' }).click();

		expect(createCampaign).toHaveBeenCalledWith({ title: 'Ashen Coast' });
		expect(onCampaignCreated).toHaveBeenCalledWith(createdCampaign);
	});

	it('supports selecting an existing visible campaign without URL editing', async () => {
		expect.hasAssertions();

		const screen = await render(CampaignStart, {
			campaigns: [{ campaignId: 'campaign-m001', title: 'Campaign M001' }]
		});

		await expect.element(screen.getByRole('heading', { name: 'Campaign records' })).toBeVisible();
		await expect
			.element(screen.getByRole('link', { name: 'Campaign M001', exact: true }))
			.toBeVisible();
		await expect.element(screen.getByRole('button', { name: 'New campaign' })).toBeVisible();
		await expect.element(screen.getByLabelText('Campaign name')).not.toBeInTheDocument();

		await screen.getByRole('button', { name: 'New campaign' }).click();

		await expect.element(screen.getByLabelText('Campaign name')).toBeVisible();
		await expect.element(screen.getByLabelText('Campaign name')).toHaveFocus();
	});
});
