import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';

import type { RetryFailedProcessingStepRemoteResult } from '$lib/modules/campaign-record/adapters/drivers/remote/session-processing.adapter';
import type { RemoteCampaignSessionView } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

import SessionMaterials from './session-materials.svelte';

describe('SessionMaterials retry UI', () => {
	it('submits a failed transcription retry from retained raw audio and refreshes the session', async () => {
		expect.hasAssertions();
		const retryProcessingStep = vi.fn(
			async (): Promise<RetryFailedProcessingStepRemoteResult> => ({
				ok: true,
				retriedStep: 'transcription'
			})
		);
		const refreshSession = vi.fn();

		const screen = await render(SessionMaterials, {
			session: failedTranscriptionSession(),
			retryProcessingStep,
			onSessionRefresh: refreshSession
		});

		await expect
			.element(
				screen.getByText(
					'Transcription failed. Retry will use the retained raw audio. No re-upload is needed.'
				)
			)
			.toBeVisible();
		await expect.element(screen.getByText('No draft transcript is available.')).toBeVisible();
		await expect.element(screen.getByText('Generated draft material')).not.toBeInTheDocument();

		await screen.getByRole('button', { name: 'Retry transcription' }).click();

		expect(retryProcessingStep).toHaveBeenCalledOnce();
		expect(retryProcessingStep).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			failedStep: 'transcription'
		});
		expect(refreshSession).toHaveBeenCalledOnce();
		await expect
			.element(
				screen.getByText('Retry started from transcription. Retained raw audio is being reused.')
			)
			.toBeVisible();
	});

	it('submits a failed campaign-log retry while keeping the draft transcript visible', async () => {
		expect.hasAssertions();
		const retryProcessingStep = vi.fn(
			async (): Promise<RetryFailedProcessingStepRemoteResult> => ({
				ok: true,
				retriedStep: 'campaign_log_generation'
			})
		);

		const screen = await render(SessionMaterials, {
			session: failedCampaignLogSession(),
			retryProcessingStep,
			onSessionRefresh: vi.fn()
		});

		await expect
			.element(
				screen.getByText(
					'Campaign Log Generation failed. Retry will use the existing draft transcript. Transcription will not rerun.'
				)
			)
			.toBeVisible();
		await expect.element(screen.getByText('The bridge warning came before dawn.')).toBeVisible();
		await expect.element(screen.getByText('Generated draft material')).not.toBeInTheDocument();

		await screen.getByRole('button', { name: 'Retry campaign-log generation' }).click();

		expect(retryProcessingStep).toHaveBeenCalledOnce();
		expect(retryProcessingStep).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			failedStep: 'campaign_log_generation'
		});
		await expect
			.element(
				screen.getByText(
					'Retry started from campaign-log generation. The draft transcript is being reused.'
				)
			)
			.toBeVisible();
	});
});

function failedTranscriptionSession(): RemoteCampaignSessionView {
	return {
		campaignId: 'campaign-m001',
		sessionId: 'session-001',
		title: 'The old bridge',
		processingStatus: {
			status: 'failed',
			label: 'Failed',
			failedStep: 'transcription',
			failedStepLabel: 'Transcription',
			updatedAt: '2026-06-13T10:00:00.000Z'
		},
		materials: [
			{
				materialType: 'raw_audio',
				rawAudio: {
					referenceId: 'raw-audio-session-001',
					fileName: 'session-001.webm',
					contentType: 'audio/webm',
					durationSeconds: 7200
				}
			}
		]
	};
}

function failedCampaignLogSession(): RemoteCampaignSessionView {
	return {
		...failedTranscriptionSession(),
		processingStatus: {
			status: 'failed',
			label: 'Failed',
			failedStep: 'campaign_log_generation',
			failedStepLabel: 'Campaign Log Generation',
			updatedAt: '2026-06-13T10:15:00.000Z'
		},
		materials: [
			...failedTranscriptionSession().materials,
			{
				materialType: 'draft_transcript',
				transcript: {
					content: 'The bridge warning came before dawn.',
					language: 'fr',
					updatedAt: '2026-06-13T10:05:00.000Z',
					sourceRawAudioReferenceId: 'raw-audio-session-001',
					speakerLabelState: 'best_effort',
					segments: [
						{
							startOffsetSeconds: 0,
							endOffsetSeconds: 4,
							speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
							text: 'The bridge warning came before dawn.'
						}
					]
				}
			}
		]
	};
}
