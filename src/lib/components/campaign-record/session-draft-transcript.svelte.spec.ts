import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';

import type {
	RemoteCampaignSessionProcessingStatus,
	RemoteDraftTranscript,
	CorrectDraftTranscriptTextRemoteResult,
	SearchDraftTranscriptRemoteResult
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

	it('renders transcript search controls for available structured transcripts', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftTranscript, {
			...searchableTranscriptProps()
		});

		await expect
			.element(screen.getByRole('searchbox', { name: 'Search transcript' }))
			.toBeVisible();
		await expect.element(screen.getByRole('button', { name: 'Search transcript' })).toBeVisible();
		await expect.element(screen.getByText('A draft transcript for the table.')).toBeVisible();
	});

	it('submits transcript search and navigates multiple matches', async () => {
		expect.hasAssertions();

		const searchTranscript = vi.fn(
			async (): Promise<SearchDraftTranscriptRemoteResult> => ({
				ok: true,
				search: {
					term: 'old bridge',
					matchCount: 2,
					language: 'fr',
					updatedAt: '2026-06-12T15:00:00.000Z',
					speakerLabelState: 'best_effort',
					matches: [
						{
							segmentIndex: 0,
							startOffsetSeconds: 0,
							endOffsetSeconds: 4,
							speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
							text: 'We reached the old bridge before dawn.'
						},
						{
							segmentIndex: 2,
							startOffsetSeconds: 9,
							endOffsetSeconds: 14,
							speakerLabel: { kind: 'named', label: 'Clara' },
							text: 'The old bridge crosses the ravine.'
						}
					]
				}
			})
		);
		const screen = await render(SessionDraftTranscript, {
			...searchableTranscriptProps({
				searchTranscript,
				transcript: transcript({
					segments: [
						{
							startOffsetSeconds: 0,
							endOffsetSeconds: 4,
							speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
							text: 'We reached the old bridge before dawn.'
						},
						{
							startOffsetSeconds: 4,
							endOffsetSeconds: 8,
							text: 'The ravens circled above the road.'
						},
						{
							startOffsetSeconds: 9,
							endOffsetSeconds: 14,
							speakerLabel: { kind: 'named', label: 'Clara' },
							text: 'The old bridge crosses the ravine.'
						}
					]
				})
			})
		});

		await screen.getByRole('searchbox', { name: 'Search transcript' }).fill('old bridge');
		await screen.getByRole('button', { name: 'Search transcript' }).click();

		expect(searchTranscript).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			term: 'old bridge'
		});
		await expect.element(screen.getByText('2 matches in draft transcript.')).toBeVisible();
		await expect.element(screen.getByText('Match 1 of 2')).toBeVisible();

		await screen.getByRole('button', { name: 'Next match' }).click();

		const searchForm = screen.getByRole('form', { name: 'Draft transcript search' });
		await expect.element(screen.getByText('Match 2 of 2')).toBeVisible();
		await expect.element(searchForm.getByText('Clara')).toBeVisible();
	});

	it('shows explicit no-match and clear states', async () => {
		expect.hasAssertions();

		const searchTranscript = vi.fn(
			async (): Promise<SearchDraftTranscriptRemoteResult> => ({
				ok: true,
				search: {
					term: 'silver key',
					matchCount: 0,
					language: 'fr',
					speakerLabelState: 'best_effort',
					matches: []
				}
			})
		);
		const screen = await render(SessionDraftTranscript, {
			...searchableTranscriptProps({ searchTranscript })
		});

		await screen.getByRole('searchbox', { name: 'Search transcript' }).fill('silver key');
		await screen.getByRole('button', { name: 'Search transcript' }).click();

		await expect.element(screen.getByText('No matches for silver key.')).toBeVisible();

		await screen.getByRole('button', { name: 'Clear transcript search' }).click();

		await expect.element(screen.getByText('No matches for silver key.')).not.toBeInTheDocument();
		await expect.element(screen.getByText('A draft transcript for the table.')).toBeVisible();
	});

	it('validates blank search without calling the remote query', async () => {
		expect.hasAssertions();

		const searchTranscript = vi.fn();
		const screen = await render(SessionDraftTranscript, {
			...searchableTranscriptProps({ searchTranscript })
		});

		await screen.getByRole('button', { name: 'Search transcript' }).click();

		expect(searchTranscript).not.toHaveBeenCalled();
		await expect
			.element(
				screen.getByRole('alert').filter({ hasText: 'Enter a search term before searching.' })
			)
			.toBeVisible();
	});

	it('shows a pending search state while the remote query is in flight', async () => {
		expect.hasAssertions();

		let resolveSearch: (result: SearchDraftTranscriptRemoteResult) => void = () => {};
		const searchTranscript = vi.fn(
			() =>
				new Promise<SearchDraftTranscriptRemoteResult>((resolve) => {
					resolveSearch = resolve;
				})
		);
		const screen = await render(SessionDraftTranscript, {
			...searchableTranscriptProps({ searchTranscript })
		});

		await screen.getByRole('searchbox', { name: 'Search transcript' }).fill('draft');
		await screen.getByRole('button', { name: 'Search transcript' }).click();

		await expect.element(screen.getByText('Searching transcript...')).toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Searching transcript' }))
			.toBeDisabled();
		await screen.getByRole('searchbox', { name: 'Search transcript' }).click();
		await userEvent.keyboard('{Enter}');
		expect(searchTranscript).toHaveBeenCalledTimes(1);

		resolveSearch({
			ok: true,
			search: {
				term: 'draft',
				matchCount: 1,
				matches: [
					{
						segmentIndex: 0,
						text: 'A draft transcript for the table.'
					}
				]
			}
		});

		await expect.element(screen.getByText('1 match in draft transcript.')).toBeVisible();
	});

	it('renders unavailable speaker-label search matches without broken label columns', async () => {
		expect.hasAssertions();

		const searchTranscript = vi.fn(
			async (): Promise<SearchDraftTranscriptRemoteResult> => ({
				ok: true,
				search: {
					term: 'ravens',
					matchCount: 1,
					language: 'fr',
					speakerLabelState: 'unavailable',
					matches: [
						{
							segmentIndex: 0,
							startOffsetSeconds: 0,
							endOffsetSeconds: 4,
							text: 'The ravens circled above the road.'
						}
					]
				}
			})
		);
		const screen = await render(SessionDraftTranscript, {
			...searchableTranscriptProps({
				searchTranscript,
				transcript: transcript({
					speakerLabelState: 'unavailable',
					segments: [
						{
							startOffsetSeconds: 0,
							endOffsetSeconds: 4,
							text: 'The ravens circled above the road.'
						}
					]
				})
			})
		});

		await screen.getByRole('searchbox', { name: 'Search transcript' }).fill('ravens');
		await screen.getByRole('button', { name: 'Search transcript' }).click();

		const searchForm = screen.getByRole('form', { name: 'Draft transcript search' });
		await expect.element(screen.getByText('Speaker label unavailable')).toBeVisible();
		await expect.element(searchForm.getByText('The ravens circled above the road.')).toBeVisible();
	});

	it('enters transcript correction edit mode and saves corrected text', async () => {
		expect.hasAssertions();

		const correctTranscript = vi.fn(
			async (): Promise<CorrectDraftTranscriptTextRemoteResult> => ({
				ok: true,
				transcript: transcript({
					content: 'Corrected draft transcript for the table.',
					updatedAt: '2026-06-14T11:00:00.000Z',
					segments: [
						{
							startOffsetSeconds: 0,
							endOffsetSeconds: 4,
							speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
							text: 'Corrected draft transcript for the table.'
						}
					]
				})
			})
		);
		const screen = await render(SessionDraftTranscript, {
			...correctableTranscriptProps({ correctTranscript })
		});

		await screen.getByRole('button', { name: 'Correct transcript' }).click();

		await expect.element(screen.getByText('Editing draft transcript')).toBeVisible();
		await expect
			.element(screen.getByText('Unsaved changes are only visible to you until saved.'))
			.toBeVisible();

		const editor = screen.getByRole('textbox', {
			name: 'Transcript segment 1, Speaker 1'
		});
		await expect.element(editor).toHaveFocus();
		await editor.fill('Corrected draft transcript for the table.');
		await screen.getByRole('button', { name: 'Save corrections' }).click();

		expect(correctTranscript).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			correctedSegments: [{ text: 'Corrected draft transcript for the table.' }]
		});
		await expect.element(screen.getByText('Transcript corrections saved.')).toBeVisible();
		await expect.element(screen.getByRole('status')).toHaveFocus();
		await expect
			.element(screen.getByText('Corrected draft transcript for the table.'))
			.toBeVisible();
		await expect
			.element(screen.getByText('A draft transcript for the table.'))
			.not.toBeInTheDocument();
	});

	it('keeps unsaved transcript corrections local until save succeeds', async () => {
		expect.hasAssertions();

		const firstMember = await render(SessionDraftTranscript, {
			...correctableTranscriptProps()
		});

		await firstMember.getByRole('button', { name: 'Correct transcript' }).click();
		const firstMemberEditor = firstMember.getByRole('textbox', {
			name: 'Transcript segment 1, Speaker 1'
		});
		await firstMemberEditor.fill('Unsaved local correction.');

		const secondMember = await render(SessionDraftTranscript, {
			...correctableTranscriptProps()
		});

		await expect.element(firstMemberEditor).toHaveValue('Unsaved local correction.');
		await expect.element(secondMember.getByText('A draft transcript for the table.')).toBeVisible();
		await expect
			.element(secondMember.getByText('Unsaved local correction.'))
			.not.toBeInTheDocument();
	});

	it('discards unsaved transcript corrections without calling the remote command', async () => {
		expect.hasAssertions();

		const correctTranscript = vi.fn();
		const screen = await render(SessionDraftTranscript, {
			...correctableTranscriptProps({ correctTranscript })
		});

		await screen.getByRole('button', { name: 'Correct transcript' }).click();
		await screen
			.getByRole('textbox', { name: 'Transcript segment 1, Speaker 1' })
			.fill('Discarded local correction.');
		await screen.getByRole('button', { name: 'Discard changes' }).click();

		expect(correctTranscript).not.toHaveBeenCalled();
		await expect.element(screen.getByText('A draft transcript for the table.')).toBeVisible();
		await expect.element(screen.getByText('Discarded local correction.')).not.toBeInTheDocument();
	});

	it('preserves edited transcript text after save failure', async () => {
		expect.hasAssertions();

		const correctTranscript = vi.fn(
			async (): Promise<CorrectDraftTranscriptTextRemoteResult> => ({
				ok: false,
				code: 'DRAFT_TRANSCRIPT_UNAVAILABLE'
			})
		);
		const screen = await render(SessionDraftTranscript, {
			...correctableTranscriptProps({ correctTranscript })
		});

		await screen.getByRole('button', { name: 'Correct transcript' }).click();
		await screen
			.getByRole('textbox', { name: 'Transcript segment 1, Speaker 1' })
			.fill('Correction kept after failure.');
		await screen.getByRole('button', { name: 'Save corrections' }).click();

		await expect
			.element(screen.getByText('Save failed. Your local edits are still here.'))
			.toBeVisible();
		await expect
			.element(screen.getByRole('textbox', { name: 'Transcript segment 1, Speaker 1' }))
			.toHaveValue('Correction kept after failure.');
		await expect.element(screen.getByRole('button', { name: 'Save corrections' })).toBeVisible();
	});
});

type SearchTranscript = (input: {
	campaignId: string;
	sessionId: string;
	term: string;
}) => Promise<SearchDraftTranscriptRemoteResult>;
type CorrectTranscript = (input: {
	campaignId: string;
	sessionId: string;
	correctedSegments: readonly { text: string }[];
}) => Promise<CorrectDraftTranscriptTextRemoteResult>;

interface SearchableTranscriptProps {
	campaignId: string;
	sessionId: string;
	transcript: RemoteDraftTranscript;
	processingStatus: RemoteCampaignSessionProcessingStatus;
	searchTranscript: SearchTranscript;
}

interface CorrectableTranscriptProps extends SearchableTranscriptProps {
	correctTranscript: CorrectTranscript;
}

function searchableTranscriptProps(
	overrides: Partial<SearchableTranscriptProps> = {}
): SearchableTranscriptProps {
	return {
		campaignId: 'campaign-m001',
		sessionId: 'session-001',
		transcript: transcript(),
		processingStatus: status({ status: 'ready_for_review', label: 'Ready for Review' }),
		searchTranscript: vi.fn(
			async (): Promise<SearchDraftTranscriptRemoteResult> => ({
				ok: true,
				search: {
					term: 'draft',
					matchCount: 1,
					matches: [
						{
							segmentIndex: 0,
							text: 'A draft transcript for the table.'
						}
					]
				}
			})
		),
		...overrides
	};
}

function correctableTranscriptProps(
	overrides: Partial<CorrectableTranscriptProps> = {}
): CorrectableTranscriptProps {
	return {
		...searchableTranscriptProps(),
		correctTranscript: vi.fn(
			async (): Promise<CorrectDraftTranscriptTextRemoteResult> => ({
				ok: true,
				transcript: transcript()
			})
		),
		...overrides
	};
}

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
