import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';

import type {
	CreateCampaignSessionRemoteResult,
	RemoteVisibleCampaignSessionView
} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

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

		await expect
			.element(screen.getByRole('link', { name: 'Session 1', exact: true }))
			.toBeVisible();
		await expect.element(screen.getByText('Official v2')).toBeVisible();
		await expect.element(screen.getByText('No processing yet')).not.toBeInTheDocument();

		const bodyText = document.body.textContent ?? '';
		expect(bodyText).toContain('Campaign M001');
		expect(bodyText).toContain('1 session · 1 official · 0 processing.');
	});

	it('shows one record state for sessions without processing or an official record', async () => {
		expect.hasAssertions();

		const screen = await render(SessionList, {
			campaignId: 'campaign-m001',
			sessions: [visibleSession({ latestPublishedRecord: null, processingStatus: null })]
		});

		await expect.element(screen.getByText('No official record yet')).toBeVisible();
		await expect.element(screen.getByText('No processing yet')).not.toBeInTheDocument();
	});

	it('uses the same renewable recovery vocabulary in the session ledger', async () => {
		const screen = await render(SessionList, {
			campaignId: 'campaign-m001',
			sessions: [
				visibleSession({
					processingActivation: {
						status: 'user_allowance_unavailable',
						remainingAudioSeconds: 300,
						nextAudioRenewalAt: '2026-07-19T08:00:00.000Z',
						retryAvailable: false,
						updatedAt: '2026-07-18T08:00:00.000Z'
					}
				})
			]
		});

		await expect
			.element(screen.getByText('Waiting for processing', { exact: true }).first())
			.toBeVisible();
		await expect
			.element(screen.getByRole('link', { name: 'View progress: Session 1' }))
			.toBeVisible();
		expect(document.body.textContent ?? '').not.toMatch(/provider|queue|€|EUR/i);
	});

	it('lets an empty campaign create a session and report the upload handoff target', async () => {
		expect.hasAssertions();

		const createdSession = {
			campaignId: 'campaign-m001',
			sessionId: 'session-start-flow',
			title: 'Session zero'
		};
		const createCampaignSession = vi.fn(
			async (): Promise<CreateCampaignSessionRemoteResult> => ({
				ok: true,
				session: createdSession
			})
		);
		const onSessionCreated = vi.fn();
		const screen = await render(SessionList, {
			campaignId: 'campaign-m001',
			sessions: [],
			createCampaignSession,
			onSessionCreated
		});

		await expect
			.element(screen.getByRole('heading', { name: 'Create the first session' }))
			.toBeVisible();
		await screen.getByLabelText('Session title').fill('  Session zero  ');
		await screen.getByRole('button', { name: 'Create session' }).click();

		expect(createCampaignSession).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			title: 'Session zero'
		});
		expect(onSessionCreated).toHaveBeenCalledWith(createdSession);
	});

	it('uses the campaign title when the route provides one for the start flow', async () => {
		expect.hasAssertions();

		const screen = await render(SessionList, {
			campaignId: 'campaign-m001',
			campaignTitle: 'Ashen Coast',
			sessions: []
		});

		await expect.element(screen.getByText('Ashen Coast', { exact: true })).toBeVisible();
		await expect.element(screen.getByText('Campaign M001')).not.toBeInTheDocument();
	});

	it('keeps session creation hidden when the current member cannot maintain the campaign', async () => {
		expect.hasAssertions();

		const screen = await render(SessionList, {
			campaignId: 'campaign-m001',
			sessions: [],
			canCreateSession: false
		});

		await expect
			.element(screen.getByRole('heading', { name: 'No visible sessions' }))
			.toBeVisible();
		await expect.element(screen.getByLabelText('Session title')).not.toBeInTheDocument();
		await expect
			.element(screen.getByRole('button', { name: 'Create session' }))
			.not.toBeInTheDocument();
		await expect.element(screen.getByText('Private campaign access')).toBeVisible();
		await expect.element(screen.getByText('Private campaign workspace')).toBeVisible();
		await expect.element(screen.getByText('Invited table access')).not.toBeInTheDocument();
		await expect.element(screen.getByText('Campaign M001')).not.toBeInTheDocument();
	});

	it('reveals and focuses the next-session field from the archive action', async () => {
		expect.hasAssertions();

		const screen = await render(SessionList, {
			campaignId: 'campaign-m001',
			sessions: [visibleSession({ latestPublishedRecord: null, processingStatus: null })]
		});

		await expect.element(screen.getByLabelText('Session title')).not.toBeInTheDocument();
		await screen.getByRole('button', { name: 'New session' }).click();

		await expect.element(screen.getByLabelText('Session title')).toBeVisible();
		await expect.element(screen.getByLabelText('Session title')).toHaveFocus();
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
		processingActivation: null,
		...overrides
	};
}
