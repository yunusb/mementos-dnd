import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import type { RemoteVisibleCampaignSessionView } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

import SessionList from './session-list.svelte';

describe('SessionList', () => {
	it('does not show a no-processing cue when an official record is available', async () => {
		expect.hasAssertions();

		const screen = await render(SessionList, {
			campaignId: 'campaign-m001',
			sessions: [
				visibleSession({
					latestPublishedRecord: {
						recordId: 'published-session-001-v2',
						campaignId: 'campaign-m001',
						sessionId: 'session-001',
						versionNumber: 2,
						title: 'The ambush at dawn',
						publishedAt: '2026-06-07T12:00:00.000Z',
						isOfficial: true
					},
					processingStatus: null
				})
			]
		});

		await expect.element(screen.getByRole('link', { name: 'Session 1' })).toBeVisible();
		await expect.element(screen.getByText('Official v2')).toBeVisible();
		await expect.element(screen.getByText('No processing yet')).not.toBeInTheDocument();

		const bodyText = document.body.textContent ?? '';
		expect(bodyText).toContain('Campaign M001');
		expect(bodyText).toContain('Visible sessions');
		expect(bodyText).toContain('Official records');
		expect(bodyText).toContain('Processing now');
	});

	it('keeps the no-processing cue for sessions without draft or official state', async () => {
		expect.hasAssertions();

		const screen = await render(SessionList, {
			campaignId: 'campaign-m001',
			sessions: [visibleSession({ latestPublishedRecord: null, processingStatus: null })]
		});

		await expect.element(screen.getByText('No processing yet')).toBeVisible();
		await expect.element(screen.getByText('No official record yet')).toBeVisible();
	});
});

function visibleSession(
	overrides: Partial<RemoteVisibleCampaignSessionView>
): RemoteVisibleCampaignSessionView {
	return {
		campaignId: 'campaign-m001',
		sessionId: 'session-001',
		title: 'Session 1',
		latestPublishedRecord: null,
		processingStatus: null,
		...overrides
	};
}
