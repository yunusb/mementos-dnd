import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import type { RemoteCampaignSessionProcessingStatus } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

import SessionProcessingStatus from './session-processing-status.svelte';

describe('SessionProcessingStatus', () => {
	it('renders no-processing copy without making the session look broken', async () => {
		expect.hasAssertions();

		const screen = await render(SessionProcessingStatus, { status: null });

		await expect.element(screen.getByRole('heading', { name: 'Processing status' })).toBeVisible();
		await expect.element(screen.getByText('No processing yet')).toBeVisible();
		await expect.element(screen.getByText(/Upload audio to start transcription/)).toBeVisible();
	});

	it.each([
		[
			status({ status: 'transcribing', label: 'Transcribing' }),
			'Transcribing',
			'Audio is retained. Draft transcript is being prepared.'
		],
		[
			status({ status: 'generating_campaign_log', label: 'Generating Campaign Log' }),
			'Generating Campaign Log',
			'Transcription is complete. Draft campaign log is being prepared.'
		],
		[
			status({ status: 'ready_for_review', label: 'Ready for Review' }),
			'Ready for Review',
			'Draft transcript and draft campaign log are available for table review.'
		],
		[
			status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'transcription',
				failedStepLabel: 'Transcription'
			}),
			'Failed',
			'Transcription failed. Retry support is planned for a later recovery flow.'
		],
		[
			status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'campaign_log_generation',
				failedStepLabel: 'Campaign Log Generation'
			}),
			'Failed',
			'Campaign Log Generation failed. Retry support is planned for a later recovery flow.'
		]
	])('renders the %s panel state', async (processingStatus, label, description) => {
		expect.hasAssertions();

		const screen = await render(SessionProcessingStatus, { status: processingStatus });

		await expect.element(screen.getByText(new RegExp(`^${label}$`))).toBeVisible();
		await expect.element(screen.getByText(description)).toBeVisible();
		await expect.element(screen.getByText(/Last updated/)).toBeVisible();
	});

	it('renders compact failed status with failed-step identity', async () => {
		expect.hasAssertions();

		const screen = await render(SessionProcessingStatus, {
			status: status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'campaign_log_generation',
				failedStepLabel: 'Campaign Log Generation'
			}),
			variant: 'compact'
		});

		await expect.element(screen.getByText('Failed: Campaign Log Generation')).toBeVisible();
	});
});

function status(
	overrides: Partial<RemoteCampaignSessionProcessingStatus>
): RemoteCampaignSessionProcessingStatus {
	return {
		status: 'transcribing',
		label: 'Transcribing',
		updatedAt: '2026-06-12T15:00:00.000Z',
		...overrides
	};
}
