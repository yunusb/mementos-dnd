import { describe, expect, it, vi } from 'vitest';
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

	it('renders no-active-processing copy when reviewable materials already exist', async () => {
		expect.hasAssertions();

		const screen = await render(SessionProcessingStatus, {
			status: null,
			idleMode: 'materials_available'
		});

		await expect.element(screen.getByRole('heading', { name: 'Processing status' })).toBeVisible();
		await expect.element(screen.getByText('No active processing')).toBeVisible();
		await expect
			.element(screen.getByText('Session materials are available for review.'))
			.toBeVisible();
		await expect
			.element(
				screen.getByText(
					'Review the materials below. Upload only if this session needs a new recording.'
				)
			)
			.toBeVisible();
		await expect.element(screen.getByText('Upload is the next step.')).not.toBeInTheDocument();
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
			'Transcription failed. Retry will use the retained raw audio. No re-upload is needed.'
		],
		[
			status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'campaign_log_generation',
				failedStepLabel: 'Campaign Log Generation'
			}),
			'Failed',
			'Campaign Log Generation failed. Retry will use the existing draft transcript. Transcription will not rerun.'
		]
	])('renders the %s panel state', async (processingStatus, label, description) => {
		expect.hasAssertions();

		const screen = await render(SessionProcessingStatus, { status: processingStatus });

		await expect.element(screen.getByText(new RegExp(`^${label}$`))).toBeVisible();
		await expect.element(screen.getByText(description)).toBeVisible();
		await expect.element(screen.getByText(/Last updated/)).toBeVisible();
	});

	it('frames active processing as a saved table-record step', async () => {
		expect.hasAssertions();

		const screen = await render(SessionProcessingStatus, {
			status: status({ status: 'transcribing', label: 'Transcribing' })
		});

		await expect.element(screen.getByText('Saved processing step')).toBeVisible();
		await expect
			.element(screen.getByText('Safe to leave and return while the table record is prepared.'))
			.toBeVisible();
	});

	it('keeps failed-step recovery visible without provider-facing language', async () => {
		expect.hasAssertions();

		const screen = await render(SessionProcessingStatus, {
			status: status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'campaign_log_generation',
				failedStepLabel: 'Campaign Log Generation'
			})
		});

		await expect
			.element(screen.getByText('Failed step remains visible until retry succeeds.'))
			.toBeVisible();
		expect(document.body.textContent ?? '').not.toContain('Provider');
	});

	it('pivots a missing retained recording from retry to re-upload recovery', async () => {
		expect.hasAssertions();

		const screen = await render(SessionProcessingStatus, {
			status: status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'campaign_log_generation',
				failedStepLabel: 'Campaign Log Generation'
			}),
			onRetry: vi.fn(),
			retryUnavailableReason: 'missing_retained_raw_audio',
			retryFeedback: {
				tone: 'error',
				message: 'Retry cannot start because the retained raw audio is no longer available.'
			}
		});

		await expect
			.element(
				screen.getByText('Transcription failed, and the retained recording is no longer available.')
			)
			.toBeVisible();
		await expect
			.element(
				screen.getByText(
					'Choose the session recording below and upload it again to restart processing.'
				)
			)
			.toBeVisible();
		await expect.element(screen.getByText('Re-upload required')).toBeVisible();
		await expect
			.element(
				screen.getByText('A new accepted recording will restart processing from transcription.')
			)
			.toBeVisible();
		await expect
			.element(screen.getByText(/Retry will use the retained raw audio/))
			.not.toBeInTheDocument();
		await expect
			.element(screen.getByRole('button', { name: 'Retry campaign-log generation' }))
			.not.toBeInTheDocument();
	});

	it('keeps a changed processing state distinct from missing-material recovery', async () => {
		expect.hasAssertions();

		const screen = await render(SessionProcessingStatus, {
			status: status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'transcription',
				failedStepLabel: 'Transcription'
			}),
			onRetry: vi.fn(),
			retryUnavailableReason: 'processing_status_not_failed',
			retryFeedback: {
				tone: 'error',
				message: 'Retry is not available from the current processing state.'
			}
		});

		await expect.element(screen.getByText('Status changed', { exact: true })).toBeVisible();
		await expect
			.element(screen.getByText('The processing state changed before retry could start.'))
			.toBeVisible();
		await expect
			.element(screen.getByText('Reload the session before choosing another recovery action.'))
			.toBeVisible();
		await expect.element(screen.getByText('Refresh session state')).toBeVisible();
		await expect.element(screen.getByText('Re-upload required')).not.toBeInTheDocument();
		await expect
			.element(screen.getByRole('button', { name: 'Retry transcription' }))
			.not.toBeInTheDocument();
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

	it('renders a step-specific retry action for failed transcription', async () => {
		expect.hasAssertions();
		const onRetry = vi.fn();

		const screen = await render(SessionProcessingStatus, {
			status: status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'transcription',
				failedStepLabel: 'Transcription'
			}),
			onRetry
		});

		await expect
			.element(
				screen.getByText(
					'Transcription failed. Retry will use the retained raw audio. No re-upload is needed.'
				)
			)
			.toBeVisible();
		const retryButton = screen.getByRole('button', { name: 'Retry transcription' });
		await expect.element(retryButton).toBeVisible();

		await retryButton.click();

		expect(onRetry).toHaveBeenCalledOnce();
		expect(onRetry).toHaveBeenCalledWith('transcription');
	});

	it('renders a step-specific retry action for failed campaign-log generation', async () => {
		expect.hasAssertions();
		const onRetry = vi.fn();

		const screen = await render(SessionProcessingStatus, {
			status: status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'campaign_log_generation',
				failedStepLabel: 'Campaign Log Generation'
			}),
			onRetry
		});

		await expect
			.element(
				screen.getByText(
					'Campaign Log Generation failed. Retry will use the existing draft transcript. Transcription will not rerun.'
				)
			)
			.toBeVisible();
		const retryButton = screen.getByRole('button', { name: 'Retry campaign-log generation' });
		await expect.element(retryButton).toBeVisible();

		await retryButton.click();

		expect(onRetry).toHaveBeenCalledOnce();
		expect(onRetry).toHaveBeenCalledWith('campaign_log_generation');
	});

	it('replaces the retry action with a disabled pending state while retry starts', async () => {
		expect.hasAssertions();

		const screen = await render(SessionProcessingStatus, {
			status: status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'transcription',
				failedStepLabel: 'Transcription'
			}),
			onRetry: vi.fn(),
			retryState: 'submitting'
		});

		const retryButton = screen.getByRole('button', { name: 'Retry starting' });
		await expect.element(retryButton).toBeVisible();
		await expect.element(retryButton).toBeDisabled();
		await expect.element(screen.getByText('Retry starting.')).toBeVisible();
	});

	it('renders active retry context without another retry action', async () => {
		expect.hasAssertions();

		const screen = await render(SessionProcessingStatus, {
			status: status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'campaign_log_generation',
				failedStepLabel: 'Campaign Log Generation'
			}),
			onRetry: vi.fn(),
			retryState: 'active',
			retryStep: 'campaign_log_generation'
		});

		await expect.element(screen.getByText(/^Generating Campaign Log$/)).toBeVisible();
		await expect
			.element(
				screen.getByText(
					'Retry started from campaign-log generation. The draft transcript is being reused.'
				)
			)
			.toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Retry campaign-log generation' }))
			.not.toBeInTheDocument();
	});

	it('keeps retry available after a repeated failure message', async () => {
		expect.hasAssertions();

		const screen = await render(SessionProcessingStatus, {
			status: status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'campaign_log_generation',
				failedStepLabel: 'Campaign Log Generation'
			}),
			onRetry: vi.fn(),
			retryFeedback: {
				tone: 'error',
				message: 'The last retry did not complete. Retry is still available.'
			}
		});

		await expect
			.element(screen.getByText('The last retry did not complete. Retry is still available.'))
			.toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Retry campaign-log generation' }))
			.toBeVisible();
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
