import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';

import type { RemoteCampaignSessionProcessingStatus } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';
import { getLocale, overwriteGetLocale } from '$lib/paraglide/runtime.js';

import SessionProcessingStatus from './session-processing-status.svelte';

describe.sequential('SessionProcessingStatus', () => {
	it('shows retained renewable capacity without re-upload or operational detail', async () => {
		const screen = await render(SessionProcessingStatus, {
			status: null,
			activation: activation(),
			onRetryRetainedAudio: vi.fn()
		});

		await expect.element(screen.getByText('Waiting for processing')).toBeVisible();
		await expect.element(screen.getByText(/5 min.*available/)).toBeVisible();
		await expect.element(screen.getByText(/19 Jul 2026|Jul 19, 2026/)).toBeVisible();
		await expect.element(screen.getByText('Private recording retained')).toBeVisible();
		const retry = screen.getByRole('button', { name: 'Retry when available' });
		await expect.element(retry).toBeVisible();
		await expect.element(retry).toBeDisabled();
		expect(document.querySelectorAll('ol[aria-label="Processing steps"] > li')).toHaveLength(5);
		expect(document.body.textContent ?? '').not.toMatch(/provider|queue|€|EUR|re-upload/i);
	});

	it('retries renewed allowance once from retained audio', async () => {
		const onRetryRetainedAudio = vi.fn();
		const screen = await render(SessionProcessingStatus, {
			status: null,
			activation: activation({ retryAvailable: true }),
			onRetryRetainedAudio
		});

		await expect.element(screen.getByText('Ready to continue processing')).toBeVisible();
		const retry = screen.getByRole('button', { name: 'Retry processing' });
		await retry.click();
		expect(onRetryRetainedAudio).toHaveBeenCalledOnce();
	});

	it('announces one pending capacity check and prevents duplicate retry', async () => {
		const onRetryRetainedAudio = vi.fn();
		const screen = await render(SessionProcessingStatus, {
			status: null,
			activation: activation({ retryAvailable: true }),
			onRetryRetainedAudio,
			allowanceRetryState: 'submitting'
		});

		await expect.element(screen.getByText('Checking processing capacity')).toBeVisible();
		await expect.element(screen.getByText('Checking whether processing can resume.')).toBeVisible();
		const retry = screen.getByRole('button', { name: 'Checking capacity' });
		await expect.element(retry).toBeDisabled();
		await retry.click({ force: true });
		expect(onRetryRetainedAudio).not.toHaveBeenCalled();
	});

	it('keeps deployment pause and reconciliation attention member-safe', async () => {
		const paused = await render(SessionProcessingStatus, {
			status: null,
			activation: activation({
				status: 'deployment_ceiling_reached',
				nextAudioRenewalAt: null
			})
		});
		await expect.element(paused.getByText('Processing temporarily paused')).toBeVisible();
		await expect.element(paused.getByText('Private recording retained')).toBeVisible();
		expect(document.body.textContent ?? '').not.toMatch(/cost|ceiling|money|€|EUR/i);

		paused.unmount();
		const attention = await render(SessionProcessingStatus, {
			status: status({
				status: 'failed',
				label: 'Internal label',
				failedStep: 'transcription',
				attention: 'reconciliation'
			}),
			activation: activation({ status: 'processing_started', nextAudioRenewalAt: null })
		});
		await expect.element(attention.getByText('Processing outcome being checked')).toBeVisible();
		await expect
			.element(attention.getByText(/recording remains private and retained/i))
			.toBeVisible();
		expect(document.body.textContent ?? '').not.toMatch(/provider_outcome_unknown|provider|queue/i);
	});

	it('renders the renewable state and localized timing in French', async () => {
		const previousLocale = getLocale();
		overwriteGetLocale(() => 'fr');
		try {
			const screen = await render(SessionProcessingStatus, {
				status: null,
				activation: activation()
			});
			await expect.element(screen.getByText('En attente de traitement')).toBeVisible();
			await expect.element(screen.getByText(/5 min.*disponibles/)).toBeVisible();
			await expect.element(screen.getByText(/19 juil\. 2026/)).toBeVisible();
			await expect.element(screen.getByText('Enregistrement privé conservé')).toBeVisible();
		} finally {
			overwriteGetLocale(() => previousLocale);
		}
	});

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
			'Ready for review',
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
			'Transcript failed. Retry will use the retained raw audio. No re-upload is needed.'
		],
		[
			status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'campaign_log_generation',
				failedStepLabel: 'Campaign Log Generation'
			}),
			'Failed',
			'Campaign log failed. Retry will use the existing draft transcript. Transcription will not rerun.'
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

		await expect.element(screen.getByText('Failed: Campaign log')).toBeVisible();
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
					'Transcript failed. Retry will use the retained raw audio. No re-upload is needed.'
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
					'Campaign log failed. Retry will use the existing draft transcript. Transcription will not rerun.'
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

function activation(
	overrides: Partial<{
		status:
			| 'processing_started'
			| 'user_allowance_unavailable'
			| 'deployment_ceiling_reached'
			| 'deleted';
		remainingAudioSeconds: number;
		nextAudioRenewalAt: string | null;
		retryAvailable: boolean;
		updatedAt: string;
	}> = {}
) {
	return {
		status: 'user_allowance_unavailable' as const,
		remainingAudioSeconds: 300,
		nextAudioRenewalAt: '2026-07-19T12:00:00.000Z',
		retryAvailable: false,
		updatedAt: '2026-07-18T12:00:00.000Z',
		...overrides
	};
}
