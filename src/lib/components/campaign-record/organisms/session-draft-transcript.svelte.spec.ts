import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';

import type {
	RemoteCampaignSessionProcessingStatus,
	RemoteDraftTranscript,
	CorrectDraftTranscriptTextRemoteResult,
	MapDraftTranscriptSpeakerLabelsRemoteResult,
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
		await expect.element(screen.getByText('00:00–00:04')).toBeVisible();
	});

	it('keeps long transcript evidence progressively disclosed when used from the review workspace', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftTranscript, {
			transcript: transcript({
				segments: [
					{ text: 'First supporting transcript segment.' },
					{ text: 'Second supporting transcript segment.' },
					{ text: 'Third supporting transcript segment.' },
					{ text: 'Fourth supporting transcript segment.' },
					{ text: 'Fifth supporting transcript segment.' }
				]
			}),
			processingStatus: status({ status: 'ready_for_review', label: 'Ready for Review' }),
			progressiveDisclosure: true
		});

		await expect
			.element(
				screen.getByText(
					'Transcript evidence supports campaign-log review; it is not the official session record.'
				)
			)
			.toBeVisible();
		await expect.element(screen.getByText('First supporting transcript segment.')).toBeVisible();
		await expect.element(screen.getByText('Third supporting transcript segment.')).toBeVisible();
		await expect
			.element(screen.getByText('Fourth supporting transcript segment.'))
			.not.toBeVisible();

		await screen.getByText('Show full transcript evidence').click();

		await expect.element(screen.getByText('Fourth supporting transcript segment.')).toBeVisible();
		await expect.element(screen.getByText('Fifth supporting transcript segment.')).toBeVisible();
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

	it('enters speaker-label mapping mode and saves mapped labels', async () => {
		expect.hasAssertions();

		const mapSpeakerLabels = vi.fn(
			async (): Promise<MapDraftTranscriptSpeakerLabelsRemoteResult> => ({
				ok: true,
				transcript: transcript({
					updatedAt: '2026-06-14T12:00:00.000Z',
					segments: [
						{
							startOffsetSeconds: 0,
							endOffsetSeconds: 4,
							speakerLabel: { kind: 'named', label: 'Ysolde' },
							text: 'A draft transcript for the table.'
						},
						{
							startOffsetSeconds: 4,
							endOffsetSeconds: 9,
							speakerLabel: { kind: 'named', label: 'Lady Clara' },
							text: 'Clara checked the runes.'
						}
					]
				})
			})
		);
		const screen = await render(SessionDraftTranscript, {
			...mappableTranscriptProps({ mapSpeakerLabels })
		});

		await screen.getByRole('button', { name: 'Map speaker labels' }).click();

		await expect.element(screen.getByText('Mapping speaker labels')).toBeVisible();
		await expect
			.element(screen.getByText('Unsaved label changes are only visible to you until saved.'))
			.toBeVisible();
		const speaker1 = screen.getByRole('textbox', { name: 'Save Speaker 1 as' });
		await expect.element(speaker1).toHaveFocus();
		await speaker1.fill('Ysolde');
		await screen.getByRole('textbox', { name: 'Save Clara as' }).fill('Lady Clara');
		await screen.getByRole('button', { name: 'Save labels' }).click();

		expect(mapSpeakerLabels).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			mappings: [
				{
					currentLabel: { kind: 'placeholder', label: 'Speaker 1' },
					mappedLabel: 'Ysolde'
				},
				{
					currentLabel: { kind: 'named', label: 'Clara' },
					mappedLabel: 'Lady Clara'
				}
			]
		});
		await expect.element(screen.getByText('Speaker labels saved.')).toBeVisible();
		await expect.element(screen.getByRole('status')).toHaveFocus();
		await expect.element(screen.getByText('Ysolde')).toBeVisible();
		await expect.element(screen.getByText('Lady Clara')).toBeVisible();
		await expect.element(screen.getByText('Speaker 1')).not.toBeInTheDocument();
	});

	it('discards unsaved speaker-label mappings without calling the remote command', async () => {
		expect.hasAssertions();

		const mapSpeakerLabels = vi.fn();
		const screen = await render(SessionDraftTranscript, {
			...mappableTranscriptProps({ mapSpeakerLabels })
		});

		await screen.getByRole('button', { name: 'Map speaker labels' }).click();
		await screen.getByRole('textbox', { name: 'Save Speaker 1 as' }).fill('Ysolde');
		await screen.getByRole('button', { name: 'Discard label changes' }).click();

		expect(mapSpeakerLabels).not.toHaveBeenCalled();
		await expect.element(screen.getByText('Speaker 1')).toBeVisible();
		await expect.element(screen.getByText('Ysolde')).not.toBeInTheDocument();
	});

	it('preserves edited speaker labels after save failure', async () => {
		expect.hasAssertions();

		const mapSpeakerLabels = vi.fn(
			async (): Promise<MapDraftTranscriptSpeakerLabelsRemoteResult> => ({
				ok: false,
				code: 'DRAFT_TRANSCRIPT_UNAVAILABLE'
			})
		);
		const screen = await render(SessionDraftTranscript, {
			...mappableTranscriptProps({ mapSpeakerLabels })
		});

		await screen.getByRole('button', { name: 'Map speaker labels' }).click();
		await screen.getByRole('textbox', { name: 'Save Speaker 1 as' }).fill('Ysolde');
		await screen.getByRole('button', { name: 'Save labels' }).click();

		await expect
			.element(screen.getByText('Save failed. Your local label edits are still here.'))
			.toBeVisible();
		await expect
			.element(screen.getByRole('textbox', { name: 'Save Speaker 1 as' }))
			.toHaveValue('Ysolde');
		await expect.element(screen.getByRole('button', { name: 'Save labels' })).toBeVisible();
	});

	it('validates blank speaker-label mappings without calling the remote command', async () => {
		expect.hasAssertions();

		const mapSpeakerLabels = vi.fn();
		const screen = await render(SessionDraftTranscript, {
			...mappableTranscriptProps({ mapSpeakerLabels })
		});

		await screen.getByRole('button', { name: 'Map speaker labels' }).click();
		await screen.getByRole('textbox', { name: 'Save Speaker 1 as' }).fill(' ');
		await screen.getByRole('button', { name: 'Save labels' }).click();

		expect(mapSpeakerLabels).not.toHaveBeenCalled();
		await expect
			.element(screen.getByText('Save failed. Speaker labels cannot be blank.'))
			.toBeVisible();
		await expect
			.element(screen.getByRole('textbox', { name: 'Save Speaker 1 as' }))
			.toHaveValue(' ');
	});

	it('shows pending and access-denied speaker-label save states', async () => {
		expect.hasAssertions();

		let resolveMapping: (result: MapDraftTranscriptSpeakerLabelsRemoteResult) => void = () => {};
		const mapSpeakerLabels = vi.fn(
			() =>
				new Promise<MapDraftTranscriptSpeakerLabelsRemoteResult>((resolve) => {
					resolveMapping = resolve;
				})
		);
		const screen = await render(SessionDraftTranscript, {
			...mappableTranscriptProps({ mapSpeakerLabels })
		});

		await screen.getByRole('button', { name: 'Map speaker labels' }).click();
		await screen.getByRole('textbox', { name: 'Save Speaker 1 as' }).fill('Ysolde');
		await screen.getByRole('button', { name: 'Save labels' }).click();

		await expect.element(screen.getByText('Saving speaker labels...')).toBeVisible();
		await expect.element(screen.getByRole('button', { name: 'Saving labels' })).toBeDisabled();
		expect(mapSpeakerLabels).toHaveBeenCalledTimes(1);

		resolveMapping({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});

		await expect
			.element(
				screen.getByText(
					'Save failed. Speaker-label mapping is only available to campaign members.'
				)
			)
			.toBeVisible();
		await expect
			.element(screen.getByRole('textbox', { name: 'Save Speaker 1 as' }))
			.toHaveValue('Ysolde');
		await expect.element(screen.getByRole('button', { name: 'Save labels' })).toBeVisible();
	});

	it('allows multiple current labels to map to the same displayed name', async () => {
		expect.hasAssertions();

		const mapSpeakerLabels = vi.fn(
			async (): Promise<MapDraftTranscriptSpeakerLabelsRemoteResult> => ({
				ok: true,
				transcript: transcript({
					segments: [
						{
							startOffsetSeconds: 0,
							endOffsetSeconds: 4,
							speakerLabel: { kind: 'named', label: 'Ysolde' },
							text: 'A draft transcript for the table.'
						},
						{
							startOffsetSeconds: 4,
							endOffsetSeconds: 9,
							speakerLabel: { kind: 'named', label: 'Ysolde' },
							text: 'Another voice repeats the plan.'
						}
					]
				})
			})
		);
		const screen = await render(SessionDraftTranscript, {
			...mappableTranscriptProps({
				mapSpeakerLabels,
				transcript: transcript({
					segments: [
						{
							startOffsetSeconds: 0,
							endOffsetSeconds: 4,
							speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
							text: 'A draft transcript for the table.'
						},
						{
							startOffsetSeconds: 4,
							endOffsetSeconds: 9,
							speakerLabel: { kind: 'placeholder', label: 'Speaker 2' },
							text: 'Another voice repeats the plan.'
						}
					]
				})
			})
		});

		await screen.getByRole('button', { name: 'Map speaker labels' }).click();
		await screen.getByRole('textbox', { name: 'Save Speaker 1 as' }).fill('Ysolde');
		await screen.getByRole('textbox', { name: 'Save Speaker 2 as' }).fill('Ysolde');
		await screen.getByRole('button', { name: 'Save labels' }).click();

		expect(mapSpeakerLabels).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			mappings: [
				{
					currentLabel: { kind: 'placeholder', label: 'Speaker 1' },
					mappedLabel: 'Ysolde'
				},
				{
					currentLabel: { kind: 'placeholder', label: 'Speaker 2' },
					mappedLabel: 'Ysolde'
				}
			]
		});
		await expect.element(screen.getByText('Speaker labels saved.')).toBeVisible();
	});

	it('does not render mapping controls when speaker labels are unavailable', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftTranscript, {
			...mappableTranscriptProps({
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

		await expect
			.element(screen.getByRole('button', { name: 'Map speaker labels' }))
			.not.toBeInTheDocument();
	});

	it('keeps speaker-label mapping separate from search and transcript correction modes', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftTranscript, {
			...mappableTranscriptProps()
		});

		await screen.getByRole('button', { name: 'Map speaker labels' }).click();

		await expect.element(screen.getByText('Mapping speaker labels')).toBeVisible();
		await expect
			.element(screen.getByRole('searchbox', { name: 'Search transcript' }))
			.not.toBeInTheDocument();
		await expect
			.element(screen.getByRole('button', { name: 'Correct transcript' }))
			.not.toBeInTheDocument();
		await expect.element(screen.getByText('A draft transcript for the table.')).toBeVisible();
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
type MapSpeakerLabels = (input: {
	campaignId: string;
	sessionId: string;
	mappings: readonly {
		currentLabel: {
			kind: 'named' | 'placeholder';
			label: string;
		};
		mappedLabel: string;
	}[];
}) => Promise<MapDraftTranscriptSpeakerLabelsRemoteResult>;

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

interface MappableTranscriptProps extends CorrectableTranscriptProps {
	mapSpeakerLabels: MapSpeakerLabels;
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

function mappableTranscriptProps(
	overrides: Partial<MappableTranscriptProps> = {}
): MappableTranscriptProps {
	return {
		...correctableTranscriptProps(),
		transcript: transcript({
			segments: [
				{
					startOffsetSeconds: 0,
					endOffsetSeconds: 4,
					speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
					text: 'A draft transcript for the table.'
				},
				{
					startOffsetSeconds: 4,
					endOffsetSeconds: 9,
					speakerLabel: { kind: 'named', label: 'Clara' },
					text: 'Clara checked the runes.'
				}
			]
		}),
		mapSpeakerLabels: vi.fn(
			async (): Promise<MapDraftTranscriptSpeakerLabelsRemoteResult> => ({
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
