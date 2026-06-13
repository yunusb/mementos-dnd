import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import type {
	RemoteCampaignSessionProcessingStatus,
	RemoteDraftTranscript
} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

import SessionDraftTranscript from './session-draft-transcript.svelte';

describe('SessionDraftTranscript', () => {
	it('renders named speaker label segments as draft supporting material', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftTranscript, {
			transcript: transcript({
				segments: [
					{
						startOffsetSeconds: 0,
						endOffsetSeconds: 5,
						speakerLabel: { kind: 'named', label: 'Clara' },
						text: 'I checked the runes on the pillar.'
					}
				]
			}),
			processingStatus: status({ status: 'ready_for_review', label: 'Ready for Review' })
		});

		await expect.element(screen.getByRole('heading', { name: 'Draft transcript' })).toBeVisible();
		await expect.element(screen.getByText('Draft supporting material')).toBeVisible();
		await expect.element(screen.getByText('Clara')).toBeVisible();
		await expect.element(screen.getByText('I checked the runes on the pillar.')).toBeVisible();
		await expect.element(screen.getByText(/supporting material while reviewing/)).toBeVisible();
	});

	it('renders placeholder speaker labels as valid best-effort output', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftTranscript, {
			transcript: transcript({
				segments: [
					{
						startOffsetSeconds: 0,
						endOffsetSeconds: 4,
						speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
						text: 'We reached the old bridge before dawn.'
					}
				]
			}),
			processingStatus: status({ status: 'ready_for_review', label: 'Ready for Review' })
		});

		await expect
			.element(screen.getByText('Speaker labels are best-effort and can be corrected later.'))
			.toBeVisible();
		await expect.element(screen.getByText('Speaker 1')).toBeVisible();
		await expect.element(screen.getByText('We reached the old bridge before dawn.')).toBeVisible();
	});

	it('renders an available transcript without broken speaker-label columns when labels are unavailable', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftTranscript, {
			transcript: transcript({
				speakerLabelState: 'unavailable',
				segments: [
					{
						startOffsetSeconds: 0,
						endOffsetSeconds: 4,
						text: 'The ravens circled above the road.'
					}
				]
			}),
			processingStatus: status({ status: 'ready_for_review', label: 'Ready for Review' })
		});

		await expect
			.element(screen.getByText('Speaker labels were not reliable for this recording.'))
			.toBeVisible();
		await expect.element(screen.getByText('The ravens circled above the road.')).toBeVisible();
		await expect.element(screen.getByText('Speaker 1')).not.toBeInTheDocument();
	});

	it('renders not-yet-available copy while transcription is still running', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftTranscript, {
			transcript: null,
			processingStatus: status({ status: 'transcribing', label: 'Transcribing' })
		});

		await expect.element(screen.getByText('Draft transcript is not available yet.')).toBeVisible();
		await expect
			.element(screen.getByText('Audio is retained and transcription is still running.'))
			.toBeVisible();
		await expect
			.element(screen.getByText('A draft transcript for the table.'))
			.not.toBeInTheDocument();
	});

	it('renders failed-transcription copy without speculative transcript content', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftTranscript, {
			transcript: null,
			processingStatus: status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'transcription',
				failedStepLabel: 'Transcription'
			})
		});

		await expect
			.element(screen.getByText('Transcription failed. No draft transcript is available.'))
			.toBeVisible();
		await expect
			.element(
				screen.getByText(
					'Retry transcription from the processing status panel. Retained raw audio is available; no re-upload is needed.'
				)
			)
			.toBeVisible();
		await expect
			.element(screen.getByText('A draft transcript for the table.'))
			.not.toBeInTheDocument();
	});

	it('keeps transcript readable while campaign-log generation continues', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftTranscript, {
			transcript: transcript(),
			processingStatus: status({
				status: 'generating_campaign_log',
				label: 'Generating Campaign Log'
			})
		});

		await expect
			.element(
				screen.getByText(
					'Draft transcript is available while the campaign log is still being prepared.'
				)
			)
			.toBeVisible();
		await expect.element(screen.getByText('A draft transcript for the table.')).toBeVisible();
	});
});

function transcript(overrides: Partial<RemoteDraftTranscript> = {}): RemoteDraftTranscript {
	return {
		content: 'A draft transcript for the table.',
		language: 'fr',
		updatedAt: '2026-06-12T15:00:00.000Z',
		sourceRawAudioReferenceId: 'raw-audio-session-001',
		speakerLabelState: 'best_effort',
		segments: [
			{
				startOffsetSeconds: 0,
				endOffsetSeconds: 4,
				speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
				text: 'A draft transcript for the table.'
			}
		],
		...overrides
	};
}

function status(
	overrides: Partial<RemoteCampaignSessionProcessingStatus>
): RemoteCampaignSessionProcessingStatus {
	return {
		status: 'ready_for_review',
		label: 'Ready for Review',
		updatedAt: '2026-06-12T15:30:00.000Z',
		...overrides
	};
}
