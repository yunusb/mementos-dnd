import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';

import { requestInterfaceLocaleChange } from '$lib/i18n/locale-switch';
import type {
	RetainedAudioRecoveryRemoteResult,
	RetryFailedProcessingStepRemoteResult
} from '$lib/modules/campaign-record/adapters/drivers/remote/session-processing.adapter';
import type {
	CorrectDraftTranscriptTextRemoteResult,
	DeleteUnpublishedSessionDraftRemoteResult,
	MapDraftTranscriptSpeakerLabelsRemoteResult,
	PublishCorrectedSessionRecordRemoteResult,
	RemoteCampaignLogDraftRevision,
	RemoteCampaignLogDraftRevisionMetadata,
	RemoteCorrectedPublishedSessionRecordVersion,
	RemoteUnpublishedSessionDeletionReadiness,
	RemoteSessionCorrectionDraft,
	RemoteCampaignSessionView,
	PublishSessionRecordRemoteResult,
	ReadLatestCampaignLogDraftRevisionRemoteResult,
	ReadSessionCorrectedPublicationReadinessRemoteResult,
	ReadSessionCorrectionDraftReadinessRemoteResult,
	ReadSessionRecordVersionHistoryRemoteResult,
	ReadSessionPublicationReadinessRemoteResult,
	ReadUnpublishedSessionDeletionReadinessRemoteResult,
	SaveCampaignLogDraftRevisionRemoteResult,
	StartSessionCorrectionDraftRemoteResult
} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

import SessionWorkspaceTemplate from './session-workspace-template.svelte';

beforeEach(async () => {
	localStorage.clear();
	sessionStorage.clear();
	await page.viewport(1280, 900);
});

afterEach(() => {
	localStorage.clear();
	sessionStorage.clear();
});

describe('SessionWorkspaceTemplate modes', () => {
	it('defaults a review-ready session to Chronicle and renders one mode at a time', async () => {
		expect.hasAssertions();

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes()
		});

		await expect
			.element(screen.getByRole('tab', { name: 'Chronicle' }))
			.toHaveAttribute('aria-selected', 'true');
		await expect.element(screen.getByRole('heading', { name: 'Draft campaign log' })).toBeVisible();
		await expect.element(screen.getByText('Processing status')).not.toBeVisible();
		await expect.element(screen.getByText('Draft transcript', { exact: true })).not.toBeVisible();
		await expect.element(screen.getByText('Version history', { exact: true })).not.toBeVisible();

		await screen.getByRole('tab', { name: 'Evidence' }).click();

		await expect
			.element(screen.getByRole('tab', { name: 'Evidence' }))
			.toHaveAttribute('aria-selected', 'true');
		await expect.element(screen.getByRole('heading', { name: 'Draft transcript' })).toBeVisible();
		await expect.element(screen.getByText('Draft campaign log', { exact: true })).not.toBeVisible();
	});

	it('defaults an actively processing session to Overview', async () => {
		expect.hasAssertions();

		const screen = await render(SessionWorkspaceTemplate, {
			session: processingMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes()
		});

		await expect
			.element(screen.getByRole('tab', { name: 'Overview' }))
			.toHaveAttribute('aria-selected', 'true');
		await expect.element(screen.getByRole('heading', { name: 'Processing status' })).toBeVisible();
		await expect.element(screen.getByText('Draft campaign log', { exact: true })).not.toBeVisible();
	});

	it('restores and persists the selected session mode across a same-tab reload', async () => {
		expect.hasAssertions();

		const storageKey = 'mementos-session-mode:campaign-m001:session-001';
		window.sessionStorage.removeItem(storageKey);
		const firstRender = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes()
		});

		await firstRender.getByRole('tab', { name: 'Evidence' }).click();
		expect(window.sessionStorage.getItem(storageKey)).toBe('evidence');
		await firstRender.unmount();

		const reloadedRender = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes()
		});
		await expect
			.element(reloadedRender.getByRole('tab', { name: 'Evidence' }))
			.toHaveAttribute('aria-selected', 'true');

		window.sessionStorage.removeItem(storageKey);
	});
});

describe('SessionWorkspaceTemplate retry UI', () => {
	it('refreshes the cached session projection when retained-audio capacity renews', async () => {
		expect.hasAssertions();
		const onSessionRefresh = vi.fn();

		await render(SessionWorkspaceTemplate, {
			session: allowanceWaitingSession({
				nextAudioRenewalAt: new Date(Date.now() + 50).toISOString()
			}),
			retryProcessingStep: vi.fn(),
			onSessionRefresh,
			...campaignLogDraftRevisionRemotes()
		});

		await vi.waitFor(() => expect(onSessionRefresh).toHaveBeenCalledOnce(), { timeout: 1_000 });
	});

	it('keeps renewable allowance recovery in Overview without asking for another upload', async () => {
		expect.hasAssertions();

		const screen = await render(SessionWorkspaceTemplate, {
			session: allowanceWaitingSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes()
		});

		await expect
			.element(screen.getByRole('tab', { name: 'Overview' }))
			.toHaveAttribute('aria-selected', 'true');
		const status = screen.getByRole('region', { name: 'Processing status' });
		await expect.element(status.getByText('Waiting for processing')).toBeVisible();
		await expect.element(status.getByText('Private recording retained')).toBeVisible();
		await expect
			.element(status.getByRole('button', { name: 'Retry when available' }))
			.toBeDisabled();
		await expect.element(screen.getByText('Replace recording')).not.toBeInTheDocument();
		expect(status.element().textContent ?? '').not.toMatch(/provider|queue|€|EUR|re-upload/i);
	});

	it('resumes renewed processing once from the retained recording and refreshes the session', async () => {
		expect.hasAssertions();
		const retryRetainedAudio = vi.fn(
			async (): Promise<RetainedAudioRecoveryRemoteResult> => ({
				ok: true,
				processing: { status: 'processing_started', idempotentReplay: false }
			})
		);
		const onSessionRefresh = vi.fn();
		const screen = await render(SessionWorkspaceTemplate, {
			session: allowanceWaitingSession({ retryAvailable: true }),
			retryProcessingStep: vi.fn(),
			retryRetainedAudio,
			onSessionRefresh,
			...campaignLogDraftRevisionRemotes()
		});

		await screen.getByRole('button', { name: 'Retry processing' }).click();

		expect(retryRetainedAudio).toHaveBeenCalledOnce();
		expect(retryRetainedAudio).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});
		expect(onSessionRefresh).toHaveBeenCalledOnce();
		await expect.element(screen.getByText('Processing is starting', { exact: true })).toBeVisible();
		await expect
			.element(screen.getByText('Processing resumed from the retained recording.'))
			.toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Retry processing' }))
			.not.toBeInTheDocument();
	});

	it('shows no-active-processing copy when stored materials are already available', async () => {
		expect.hasAssertions();

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes()
		});

		await expect.element(screen.getByText('Draft, not official')).toBeVisible();
		await expect
			.element(
				screen
					.getByRole('region', { name: 'Official session record' })
					.getByText('Official v2', { exact: true })
			)
			.toBeVisible();
		await expect.element(screen.getByText('Stable published version')).toBeVisible();

		await screen.getByRole('tab', { name: 'Overview' }).click();
		await expect.element(screen.getByText('No active processing')).toBeVisible();
		await expect
			.element(screen.getByText('Session materials are available for review.'))
			.toBeVisible();
		await expect.element(screen.getByText('Upload is the next step.')).not.toBeInTheDocument();
		await expect.element(screen.getByText('Retained private recording')).toBeVisible();
	});

	it('keeps the current official version authoritative when no newer draft can be proven', async () => {
		expect.hasAssertions();

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...publicationRemotes({ readinessResult: currentOfficialPublicationReadiness() })
		});

		const runningHead = screen.getByRole('region', { name: 'Session record context' });
		await expect.element(runningHead.getByText('Campaign M001')).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'The old bridge' })).toBeVisible();
		await expect.element(runningHead.getByText('Invited table member')).toBeVisible();
		await expect.element(runningHead.getByText('Official v2', { exact: true })).toBeVisible();
		await expect
			.element(runningHead.getByText('Draft ready for review', { exact: true }))
			.not.toBeInTheDocument();
		await expect
			.element(runningHead.getByText('Supporting material', { exact: true }))
			.not.toBeInTheDocument();
		await expect
			.element(runningHead.getByText('Next step', { exact: true }))
			.not.toBeInTheDocument();
		await expect
			.element(
				runningHead.getByText(
					'The table-visible record is stable. Start a correction from History to change it.'
				)
			)
			.toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Review draft campaign log' }))
			.not.toBeInTheDocument();
		await expect
			.element(screen.getByRole('region', { name: 'Official session record', exact: true }))
			.toBeVisible();
		expect(document.querySelectorAll('[data-official-chronicle-section-index]')).toHaveLength(9);
		await expect
			.element(screen.getByRole('heading', { name: 'Draft campaign log' }))
			.not.toBeInTheDocument();
		await expect
			.element(screen.getByRole('button', { name: 'Edit chronicle' }))
			.not.toBeInTheDocument();
		await expect
			.element(screen.getByRole('button', { name: 'Publish latest saved draft' }))
			.not.toBeInTheDocument();

		const bodyText = document.body.textContent ?? '';
		expect(bodyText.indexOf('The old bridge')).toBeLessThan(bodyText.indexOf('Chronicle'));
	});

	it('keeps a newer draft mounted while publication context refreshes after save', async () => {
		expect.hasAssertions();
		let holdPublicationRefresh = false;
		let releasePublicationRefresh:
			| ((result: ReadSessionPublicationReadinessRemoteResult) => void)
			| undefined;
		const readSessionPublicationReadiness = vi.fn(
			async (): Promise<ReadSessionPublicationReadinessRemoteResult> => {
				if (!holdPublicationRefresh) {
					return newerDraftPublicationReadiness();
				}

				return new Promise((resolve) => {
					releasePublicationRefresh = resolve;
				});
			}
		);

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			readSessionPublicationReadiness
		});

		await expect.element(screen.getByRole('heading', { name: 'Draft campaign log' })).toBeVisible();
		await screen.getByRole('button', { name: 'Edit chronicle' }).click();
		await screen.getByRole('textbox', { name: 'Recap' }).fill('Saved without losing the editor.');
		holdPublicationRefresh = true;
		await screen.getByRole('button', { name: 'Save draft revision' }).click();

		const savedStatus = screen.getByRole('status').filter({ hasText: 'Draft revision saved.' });
		await expect.element(savedStatus).toBeVisible();
		await expect.element(savedStatus).toHaveFocus();
		await expect.element(screen.getByRole('heading', { name: 'Draft campaign log' })).toBeVisible();

		releasePublicationRefresh?.(newerDraftPublicationReadiness());
	});

	it('never falls back to an internal raw-audio reference when the file name is unavailable', async () => {
		expect.hasAssertions();
		const session = failedTranscriptionSession();
		const rawAudio = session.materials[0];
		if (rawAudio?.materialType !== 'raw_audio') {
			throw new Error('Expected a raw-audio fixture.');
		}
		rawAudio.rawAudio.fileName = undefined;

		const screen = await render(SessionWorkspaceTemplate, {
			session,
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes()
		});

		await expect.element(screen.getByText('Private session recording')).toBeVisible();
		await expect.element(screen.getByText('raw-audio-session-001')).not.toBeInTheDocument();
	});

	it('keeps official-record actions in Chronicle and transcript support in Evidence', async () => {
		expect.hasAssertions();

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes()
		});

		await expect.element(screen.getByText('Official record', { exact: true })).toBeVisible();
		await expect
			.element(
				screen.getByText('Publish the saved chronicle or read the latest table-visible version.')
			)
			.toBeVisible();
		await expect.element(screen.getByText('Draft transcript', { exact: true })).not.toBeVisible();

		await screen.getByRole('tab', { name: 'Evidence' }).click();
		await expect.element(screen.getByRole('heading', { name: 'Draft transcript' })).toBeVisible();
		await expect.element(screen.getByText('Official record', { exact: true })).not.toBeVisible();
	});

	it('deduplicates repeated version-history records before rendering', async () => {
		expect.hasAssertions();

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			readSessionRecordVersionHistory: vi.fn(
				async (): Promise<ReadSessionRecordVersionHistoryRemoteResult> =>
					recordVersionHistory({
						versions: [
							versionHistorySourceOfficial({ current: true }),
							versionHistorySourceOfficial({ current: true }),
							versionHistorySourceOfficial({ current: false })
						]
					})
			)
		});

		await screen.getByRole('tab', { name: 'History' }).click();
		await expect.element(screen.getByText('Version history')).toBeVisible();
		await expect
			.element(screen.getByRole('heading', { name: 'Start correction draft' }))
			.toBeVisible();
		await expect.element(screen.getByText('v2 current official')).toBeVisible();
		await expect.element(screen.getByText('7 Jun 2026, 12:00')).toBeVisible();
		await expect.element(screen.getByText('2026-06-07T12:00:00.000Z')).not.toBeInTheDocument();
		await expect
			.element(screen.getByText(/Show \d+ older official version/))
			.not.toBeInTheDocument();
	});

	it('prioritizes active processing state over review actions when a draft is still changing', async () => {
		expect.hasAssertions();

		const screen = await render(SessionWorkspaceTemplate, {
			session: processingMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes()
		});

		const runningHead = screen.getByRole('region', { name: 'Session record context' });
		await expect.element(runningHead.getByText('Transcribing', { exact: true })).toBeVisible();
		await expect
			.element(runningHead.getByText('Processing is building the draft campaign record.'))
			.toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Check processing status' }))
			.not.toBeInTheDocument();
		await expect
			.element(screen.getByRole('tab', { name: 'Overview' }))
			.toHaveAttribute('aria-selected', 'true');
		await expect.element(screen.getByRole('region', { name: 'Processing status' })).toBeVisible();
	});

	it('keeps long transcript evidence folded under the campaign-log review workspace', async () => {
		expect.hasAssertions();

		const screen = await render(SessionWorkspaceTemplate, {
			session: longTranscriptReviewSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes()
		});

		await screen.getByRole('tab', { name: 'Evidence' }).click();
		await expect.element(screen.getByText('First long transcript segment.')).toBeVisible();
		await expect.element(screen.getByText('Third long transcript segment.')).toBeVisible();
		await expect.element(screen.getByText('Fourth long transcript segment.')).not.toBeVisible();
		await expect.element(screen.getByText('Show full transcript evidence')).toBeVisible();

		await screen.getByText('Show full transcript evidence').click();

		await expect.element(screen.getByText('Fourth long transcript segment.')).toBeVisible();
		await expect.element(screen.getByText('Fifth long transcript segment.')).toBeVisible();
	});

	it('publishes the latest saved draft after explicit confirmation and updates the latest official record', async () => {
		expect.hasAssertions();
		const publication = publicationRemotes();

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...publication
		});

		await expect.element(screen.getByText('Publish official session record')).toBeVisible();
		await expect.element(screen.getByText('Create official version 3')).toBeVisible();
		await expect.element(screen.getByText('Latest saved draft selected')).toBeVisible();
		await expect
			.element(
				screen.getByText('Transcript evidence will be preserved with this official version.')
			)
			.toBeVisible();
		expect(document.body.textContent ?? '').not.toContain('draft-campaign-log-revision-');
		expect(document.body.textContent ?? '').not.toContain('draft-transcript-snapshot-');

		const readinessCallsBeforePublish =
			publication.readSessionPublicationReadiness.mock.calls.length;
		await screen.getByRole('button', { name: 'Publish latest saved draft' }).click();

		await expect.element(screen.getByText('Publish official session record?')).toBeVisible();
		const confirmation = screen.getByRole('alert');
		await expect
			.element(confirmation.getByText('Raw audio is excluded from this published version.'))
			.toBeVisible();
		await expect
			.element(
				confirmation.getByText(
					'Unsaved local edits are not included. Save a draft revision first to publish them.'
				)
			)
			.toBeVisible();

		await screen.getByRole('button', { name: 'Publish version 3' }).click();

		expect(publication.publishSessionRecord).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			sourceDraftRevisionId: 'draft-campaign-log-revision-001'
		});
		await vi.waitFor(() => {
			expect(publication.readSessionPublicationReadiness.mock.calls.length).toBeGreaterThan(
				readinessCallsBeforePublish
			);
		});
		const officialRecord = screen.getByRole('region', { name: 'Official session record' });
		await expect.element(screen.getByText('Official version 3 published.')).toBeVisible();
		await expect.element(screen.getByText('Official record updated')).toBeVisible();
		await expect.element(screen.getByText('Create official version 3')).not.toBeInTheDocument();
		await expect
			.element(screen.getByRole('button', { name: 'Publish latest saved draft' }))
			.not.toBeInTheDocument();
		await expect.element(officialRecord.getByText('Official v3')).toBeVisible();
		await expect.element(screen.getByText('Published remote record.')).toBeVisible();
		await expect
			.element(officialRecord.getByText('Latest official account.'))
			.not.toBeInTheDocument();
	});

	it('keeps local unsaved campaign-log text out of publication input', async () => {
		expect.hasAssertions();
		const publication = publicationRemotes();

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...publication
		});

		await screen.getByRole('button', { name: 'Edit chronicle' }).click();
		await expect.element(screen.getByText('Editing latest saved draft.')).toBeVisible();
		await screen.getByRole('textbox', { name: 'Recap' }).fill('Unsaved local publication text.');
		await expect
			.element(screen.getByText('Unsaved changes are only visible to you until saved.'))
			.toBeVisible();

		await screen.getByRole('button', { name: 'Publish latest saved draft' }).click();
		await screen.getByRole('button', { name: 'Publish version 3' }).click();

		expect(publication.publishSessionRecord).toHaveBeenCalledOnce();
		expect(JSON.stringify(publication.publishSessionRecord.mock.calls[0])).not.toContain(
			'Unsaved local publication text.'
		);
		await expect.element(screen.getByText('Published remote record.')).toBeVisible();
		await expect
			.element(screen.getByRole('textbox', { name: 'Recap' }))
			.toHaveValue('Unsaved local publication text.');
	});

	it('shows refresh guidance when the publication source draft changes before confirmation', async () => {
		expect.hasAssertions();
		const publication = publicationRemotes({
			publishResult: {
				ok: false,
				code: 'SOURCE_DRAFT_CHANGED',
				latestDraftRevision: campaignLogDraftRevisionMetadata({
					revisionId: 'draft-campaign-log-revision-002',
					createdBy: 'person-guardrail'
				})
			}
		});

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...publication
		});

		await screen.getByRole('button', { name: 'Publish latest saved draft' }).click();
		await screen.getByRole('button', { name: 'Publish version 3' }).click();

		await expect.element(screen.getByText('Latest saved draft changed.')).toBeVisible();
		await expect
			.element(screen.getByText('Refresh publication context before publishing.'))
			.toBeVisible();
		await expect
			.element(screen.getByText('A newer saved draft is available for the table.'))
			.toBeVisible();
		expect(document.body.textContent ?? '').not.toContain('draft-campaign-log-revision-');
		expect(document.body.textContent ?? '').not.toContain('person-guardrail');
	});

	it('shows a supporting-transcript unavailable state without publication controls', async () => {
		expect.hasAssertions();

		const screen = await render(SessionWorkspaceTemplate, {
			session: unpublishedMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...publicationRemotes({
				readinessResult: {
					ok: false,
					code: 'SUPPORTING_TRANSCRIPT_UNAVAILABLE'
				}
			})
		});

		await expect
			.element(screen.getByRole('heading', { name: 'Publication unavailable' }))
			.toBeVisible();
		await expect
			.element(
				screen.getByText(
					'Publication needs a stable supporting transcript before an official version can be created.'
				)
			)
			.toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Publish latest saved draft' }))
			.not.toBeInTheDocument();
		await expect.element(screen.getByText('Approval')).not.toBeInTheDocument();
		await expect.element(screen.getByText('Compare')).not.toBeInTheDocument();
		await expect.element(screen.getByText('Restore')).not.toBeInTheDocument();
		await expect.element(screen.getByText('Delete published version')).not.toBeInTheDocument();
	});

	it('keeps destructive session controls behind a deliberate disclosure', async () => {
		expect.hasAssertions();

		const screen = await render(SessionWorkspaceTemplate, {
			session: unpublishedMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...deletionRemotes()
		});

		await screen.getByRole('tab', { name: 'Overview' }).click();
		const sessionControls = screen.getByText('Session controls', { exact: true });
		await expect.element(sessionControls).toBeVisible();
		await expect
			.element(screen.getByRole('heading', { name: 'Delete unpublished draft' }))
			.not.toBeInTheDocument();

		await sessionControls.click();

		await expect
			.element(screen.getByRole('heading', { name: 'Delete unpublished draft' }))
			.toBeVisible();
	});

	it('refreshes deletion readiness when durable processing starts', async () => {
		expect.hasAssertions();
		const readUnpublishedSessionDeletionReadiness = vi
			.fn<() => Promise<ReadUnpublishedSessionDeletionReadinessRemoteResult>>()
			.mockResolvedValueOnce({ ok: true, readiness: deletionReadiness() })
			.mockResolvedValue({
				ok: true,
				readiness: deletionReadiness({
					activeProcessing: { activeStep: 'transcription' }
				})
			});
		const remotes = {
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...deletionRemotes(),
			readUnpublishedSessionDeletionReadiness
		};
		const screen = await render(SessionWorkspaceTemplate, {
			session: unpublishedMaterialsSession(),
			...remotes
		});
		await vi.waitFor(() => expect(readUnpublishedSessionDeletionReadiness).toHaveBeenCalledOnce());

		await screen.rerender({ session: processingMaterialsSession(), ...remotes });
		await vi.waitFor(() =>
			expect(readUnpublishedSessionDeletionReadiness).toHaveBeenCalledTimes(2)
		);
		await screen.getByRole('tab', { name: 'Overview' }).click();
		await screen.getByText('Session controls', { exact: true }).click();

		await expect
			.element(screen.getByRole('heading', { name: 'Delete in-progress draft' }))
			.toBeVisible();
	});

	it('deletes an unpublished draft only after explicit confirmation and hides removed artifacts', async () => {
		expect.hasAssertions();
		const deletion = deletionRemotes();
		const onSessionRefresh = vi.fn();

		const screen = await render(SessionWorkspaceTemplate, {
			session: unpublishedMaterialsSession(),
			retryProcessingStep: vi.fn(),
			onSessionRefresh,
			...campaignLogDraftRevisionRemotes(),
			...deletion
		});

		await screen.getByRole('tab', { name: 'Overview' }).click();
		await screen.getByText('Session controls', { exact: true }).click();
		await expect
			.element(screen.getByRole('heading', { name: 'Delete unpublished draft' }))
			.toBeVisible();
		const deletionPanel = screen.getByRole('region', { name: 'Delete unpublished draft' });
		await expect.element(deletionPanel.getByText('Product-accessible raw audio')).toBeVisible();
		await expect.element(deletionPanel.getByText('Draft transcript')).toBeVisible();
		await expect.element(deletionPanel.getByText('Generated campaign log')).toBeVisible();
		await expect.element(deletionPanel.getByText('Generated draft revisions')).toBeVisible();
		await expect.element(screen.getByText('session-001.webm')).toBeVisible();
		await screen.getByRole('tab', { name: 'Chronicle' }).click();
		await expect.element(screen.getByRole('heading', { name: 'Draft campaign log' })).toBeVisible();
		await screen.getByRole('tab', { name: 'Evidence' }).click();
		await expect.element(screen.getByText('The bridge warning came before dawn.')).toBeVisible();
		await screen.getByRole('tab', { name: 'Overview' }).click();

		await screen.getByRole('button', { name: 'Delete unpublished draft' }).click();
		await expect
			.element(screen.getByRole('heading', { name: 'Delete The old bridge?' }))
			.toBeVisible();
		await expect
			.element(
				screen.getByText(
					'This removes the unpublished draft from the campaign workspace for table members.'
				)
			)
			.toBeVisible();
		await screen.getByRole('button', { name: 'Cancel deletion' }).click();
		await expect
			.element(screen.getByRole('heading', { name: 'Delete The old bridge?' }))
			.not.toBeInTheDocument();
		expect(deletion.deleteUnpublishedSessionDraft).not.toHaveBeenCalled();

		await screen.getByRole('button', { name: 'Delete unpublished draft' }).click();
		await screen.getByRole('button', { name: 'Confirm deletion' }).click();

		expect(deletion.deleteUnpublishedSessionDraft).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});
		expect(JSON.stringify(deletion.deleteUnpublishedSessionDraft.mock.calls[0])).not.toContain(
			'The bridge warning came before dawn.'
		);
		expect(JSON.stringify(deletion.deleteUnpublishedSessionDraft.mock.calls[0])).not.toContain(
			'Generated draft material.'
		);
		expect(JSON.stringify(deletion.deleteUnpublishedSessionDraft.mock.calls[0])).not.toContain(
			'The party crossed the old bridge before dawn.'
		);
		await expect.element(screen.getByText('Unpublished draft deleted.')).toBeVisible();
		await expect
			.element(screen.getByText('The old bridge is no longer in this workspace.'))
			.toBeVisible();
		await expect.element(screen.getByText('session-001.webm')).not.toBeInTheDocument();
		await expect
			.element(screen.getByText('The bridge warning came before dawn.'))
			.not.toBeInTheDocument();
		await expect
			.element(screen.getByRole('heading', { name: 'Draft campaign log' }))
			.not.toBeInTheDocument();
		expect(onSessionRefresh).toHaveBeenCalledOnce();
	});

	it('shows published deletion deferral without destructive controls', async () => {
		expect.hasAssertions();

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...deletionRemotes({
				readinessResult: {
					ok: false,
					code: 'PUBLISHED_RECORD_DELETION_DEFERRED'
				}
			})
		});

		await screen.getByRole('tab', { name: 'Overview' }).click();
		await screen.getByText('Session controls', { exact: true }).click();
		await expect
			.element(screen.getByRole('heading', { name: 'Published record deletion deferred' }))
			.toBeVisible();
		await expect
			.element(screen.getByText('Official records stay available and cannot be deleted here.'))
			.toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Delete unpublished draft' }))
			.not.toBeInTheDocument();
		await expect.element(screen.getByText('Stable published version')).not.toBeVisible();
		await screen.getByRole('tab', { name: 'Chronicle' }).click();
		await expect.element(screen.getByText('Stable published version')).toBeVisible();
		await expect
			.element(
				screen
					.getByRole('region', { name: 'Official session record' })
					.getByText('Latest official account.')
			)
			.toBeVisible();
		await expect.element(screen.getByText('Delete published version')).not.toBeInTheDocument();
	});

	it.each([
		{
			activeStep: 'transcription' as const,
			activeStepLabel: 'Transcribing',
			session: processingMaterialsSession()
		},
		{
			activeStep: 'campaign_log_generation' as const,
			activeStepLabel: 'Generating Campaign Log',
			session: campaignLogGeneratingMaterialsSession()
		}
	])(
		'deletes an active $activeStep draft with processing-aware confirmation and success copy',
		async ({ activeStep, activeStepLabel, session }) => {
			expect.hasAssertions();
			const deletion = deletionRemotes({
				readinessResult: {
					ok: true,
					readiness: deletionReadiness({
						activeProcessing: { activeStep }
					})
				},
				deleteResult: {
					ok: true,
					deletion: {
						campaignId: 'campaign-m001',
						sessionId: 'session-001',
						deletedAt: '2026-06-14T20:00:00.000Z',
						deletedBy: 'person-member',
						abandonedProcessing: { activeStep }
					}
				}
			});
			const onSessionRefresh = vi.fn();

			const screen = await render(SessionWorkspaceTemplate, {
				session,
				retryProcessingStep: vi.fn(),
				onSessionRefresh,
				...campaignLogDraftRevisionRemotes(),
				...deletion
			});

			await screen.getByText('Session controls', { exact: true }).click();
			await expect
				.element(screen.getByRole('heading', { name: 'Delete in-progress draft' }))
				.toBeVisible();
			await expect
				.element(screen.getByText('Processing for this draft will no longer update the workspace.'))
				.toBeVisible();
			await expect
				.element(screen.getByText('Late processing results will not recreate the draft.'))
				.toBeVisible();
			await expect
				.element(
					screen
						.getByRole('region', { name: 'Processing status' })
						.getByText(activeStepLabel, { exact: true })
				)
				.toBeVisible();

			await screen.getByRole('button', { name: 'Delete in-progress draft' }).click();
			await expect
				.element(screen.getByRole('heading', { name: 'Delete in-progress draft?' }))
				.toBeVisible();
			await expect.element(screen.getByText('The old bridge is still processing.')).toBeVisible();
			await expect.element(screen.getByText(`Active step: ${activeStepLabel}`)).toBeVisible();
			await expect
				.element(
					screen.getByText('Late processing results will be ignored for this deleted draft.')
				)
				.toBeVisible();

			await screen.getByRole('button', { name: 'Cancel deletion' }).click();
			await expect
				.element(screen.getByRole('heading', { name: 'Delete in-progress draft?' }))
				.not.toBeInTheDocument();
			expect(deletion.deleteUnpublishedSessionDraft).not.toHaveBeenCalled();

			await screen.getByRole('button', { name: 'Delete in-progress draft' }).click();
			await screen.getByRole('button', { name: 'Delete in-progress draft' }).click();

			expect(deletion.deleteUnpublishedSessionDraft).toHaveBeenCalledWith({
				campaignId: 'campaign-m001',
				sessionId: 'session-001'
			});
			await expect.element(screen.getByText('In-progress draft deleted.')).toBeVisible();
			await expect
				.element(screen.getByText('Later processing results will not recreate this deleted draft.'))
				.toBeVisible();
			await expect.element(screen.getByText('session-001.webm')).not.toBeInTheDocument();
			await expect
				.element(screen.getByText('The bridge warning came before dawn.'))
				.not.toBeInTheDocument();
			await expect
				.element(screen.getByRole('heading', { name: 'Draft campaign log' }))
				.not.toBeInTheDocument();
			expect(JSON.stringify(deletion.deleteUnpublishedSessionDraft.mock.calls[0])).not.toContain(
				'processing-job'
			);
			expect(JSON.stringify(document.body.textContent)).not.toContain('provider');
			expect(onSessionRefresh).toHaveBeenCalledOnce();
		}
	);

	it('announces a pending active deletion without exposing provider details', async () => {
		expect.hasAssertions();
		let resolveDelete!: (
			result: Extract<DeleteUnpublishedSessionDraftRemoteResult, { ok: true }>
		) => void;
		const pendingDelete = new Promise<
			Extract<DeleteUnpublishedSessionDraftRemoteResult, { ok: true }>
		>((resolve) => {
			resolveDelete = resolve;
		});
		const deletion = deletionRemotes({
			readinessResult: {
				ok: true,
				readiness: deletionReadiness({
					activeProcessing: { activeStep: 'transcription' }
				})
			},
			deleteUnpublishedSessionDraft: async () => pendingDelete
		});

		const screen = await render(SessionWorkspaceTemplate, {
			session: processingMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...deletion
		});

		await screen.getByText('Session controls', { exact: true }).click();
		await screen.getByRole('button', { name: 'Delete in-progress draft' }).click();
		await screen.getByRole('button', { name: 'Delete in-progress draft' }).click();

		await expect
			.element(
				screen.getByText(
					'Deleting in-progress draft. Late processing results will not recreate this draft.'
				)
			)
			.toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Delete in-progress draft' }))
			.toBeDisabled();
		expect(JSON.stringify(document.body.textContent)).not.toContain('provider');
		expect(JSON.stringify(document.body.textContent)).not.toContain('processing-job');

		resolveDelete({
			ok: true,
			deletion: {
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				deletedAt: '2026-06-14T20:00:00.000Z',
				deletedBy: 'person-member',
				abandonedProcessing: { activeStep: 'transcription' }
			}
		});
		await expect.element(screen.getByText('In-progress draft deleted.')).toBeVisible();
	});

	it('shows active-processing deletion unavailable without destructive controls', async () => {
		expect.hasAssertions();

		const screen = await render(SessionWorkspaceTemplate, {
			session: processingMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...deletionRemotes({
				readinessResult: {
					ok: false,
					code: 'ACTIVE_PROCESSING_DELETION_UNAVAILABLE'
				}
			})
		});

		await screen.getByText('Session controls', { exact: true }).click();
		await expect
			.element(screen.getByRole('heading', { name: 'Deletion unavailable while processing' }))
			.toBeVisible();
		await expect
			.element(
				screen.getByText('Wait until processing finishes or fails before deleting draft work.')
			)
			.toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Delete unpublished draft' }))
			.not.toBeInTheDocument();
		await expect
			.element(
				screen
					.getByRole('region', { name: 'Processing status' })
					.getByText('Transcribing', { exact: true })
			)
			.toBeVisible();
	});

	it.each([
		{
			code: 'SESSION_ALREADY_DELETED' as const,
			heading: 'Unpublished draft already deleted',
			message: 'This unpublished draft is no longer in the campaign workspace.'
		},
		{
			code: 'SESSION_NOT_FOUND' as const,
			heading: 'Session no longer available',
			message: 'This session is no longer available to this workspace.'
		},
		{
			code: 'UNPUBLISHED_SESSION_DELETION_UNAVAILABLE' as const,
			heading: 'Unpublished deletion unavailable',
			message: 'This unpublished draft cannot be deleted right now.'
		},
		{
			code: 'ACCESS_DENIED' as const,
			heading: 'Deletion unavailable',
			message: 'Deletion is only available to campaign members.'
		},
		{
			code: 'INVALID_INPUT' as const,
			heading: 'Deletion unavailable',
			message: 'Deletion context could not be loaded for this session.'
		}
	])(
		'shows $code readiness state without private deletion controls',
		async ({ code, heading, message }) => {
			expect.hasAssertions();

			const screen = await render(SessionWorkspaceTemplate, {
				session: unpublishedMaterialsSession(),
				retryProcessingStep: vi.fn(),
				...campaignLogDraftRevisionRemotes(),
				...deletionRemotes({
					readinessResult:
						code === 'ACCESS_DENIED'
							? {
									ok: false,
									code,
									accessReason: 'not_campaign_member',
									denialBehavior: 'conceal_resource'
								}
							: {
									ok: false,
									code
								}
				})
			});

			await screen.getByRole('tab', { name: 'Overview' }).click();
			await screen.getByText('Session controls', { exact: true }).click();
			await expect.element(screen.getByRole('heading', { name: heading })).toBeVisible();
			await expect.element(screen.getByText(message)).toBeVisible();
			await expect
				.element(screen.getByRole('button', { name: 'Delete unpublished draft' }))
				.not.toBeInTheDocument();
		}
	);

	it('starts a correction draft from the latest official version after explicit confirmation', async () => {
		expect.hasAssertions();
		const correction = correctionRemotes();

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...correction
		});

		const officialRecord = screen.getByRole('region', { name: 'Official session record' });
		await expect.element(officialRecord.getByText('Official v2', { exact: true })).toBeVisible();
		await expect.element(officialRecord.getByText('Latest official account.')).toBeVisible();
		await screen.getByRole('tab', { name: 'History' }).click();
		await expect
			.element(screen.getByRole('heading', { name: 'Start correction draft' }))
			.toBeVisible();
		await expect.element(screen.getByText('Based on official v2', { exact: true })).toBeVisible();
		await expect
			.element(screen.getByText('Older official versions remain unchanged.'))
			.toBeVisible();

		await screen.getByRole('button', { name: 'Start correction draft' }).click();
		await expect
			.element(screen.getByRole('heading', { name: 'Start correction draft from official v2?' }))
			.toBeVisible();
		const confirmation = screen.getByRole('alert');
		await expect.element(confirmation.getByText('Official v2 remains unchanged.')).toBeVisible();
		await expect
			.element(
				confirmation.getByText('The correction draft is not official until published later.')
			)
			.toBeVisible();

		await screen.getByRole('button', { name: 'Start correction draft from v2' }).click();

		expect(correction.startSessionCorrectionDraft).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			sourcePublishedRecordId: 'published-session-001-v2'
		});
		expect(JSON.stringify(correction.startSessionCorrectionDraft.mock.calls[0])).not.toContain(
			'Latest official account.'
		);
		await expect
			.element(screen.getByRole('heading', { name: 'Correction draft', exact: true }))
			.toBeVisible();
		await expect
			.element(screen.getByRole('tab', { name: 'Chronicle' }))
			.toHaveAttribute('aria-selected', 'true');
		await screen.getByRole('button', { name: 'Edit chronicle' }).click();
		await expect
			.element(screen.getByRole('textbox', { name: 'Recap' }))
			.toHaveValue('Latest official account.');
		await expect.element(officialRecord.getByText('Official v2', { exact: true })).toBeVisible();
		await expect.element(officialRecord.getByText('Latest official account.')).toBeVisible();
		await expect.element(screen.getByText('Publish corrected version')).toBeVisible();
		await expect.element(screen.getByText('Compare')).not.toBeInTheDocument();
		await expect.element(screen.getByText('Restore')).not.toBeInTheDocument();
		await expect.element(screen.getByText('Branch')).not.toBeInTheDocument();
		await expect.element(screen.getByText('Merge')).not.toBeInTheDocument();
	});

	it('resumes an active correction draft and saves edits as draft work', async () => {
		expect.hasAssertions();
		const saveCampaignLogDraftRevision = vi.fn(
			async (): Promise<SaveCampaignLogDraftRevisionRemoteResult> => ({
				ok: true,
				draftRevision: correctionDraftRevision({
					revisionId: 'draft-campaign-log-revision-correction-002',
					campaignLog: correctionCampaignLog('Saved correction draft edit.')
				}),
				revisionHistory: [
					correctionDraftRevisionMetadata({
						revisionId: 'draft-campaign-log-revision-correction-002'
					}),
					correctionDraftRevisionMetadata()
				]
			})
		);

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes({ saveCampaignLogDraftRevision }),
			...correctionRemotes({
				readinessResult: {
					ok: true,
					readiness: {
						status: 'active',
						campaignId: 'campaign-m001',
						sessionId: 'session-001',
						latestOfficialRecord: sourceOfficialRecord(),
						supportingTranscriptSnapshotReferenceId:
							'draft-transcript-snapshot-campaign-m001-session-001-2026-06-13T10:05:00.000Z',
						correctionDraft: correctionDraft({
							status: 'active',
							draftRevision: correctionDraftRevision({
								campaignLog: correctionCampaignLog('Active correction draft text.')
							})
						})
					}
				}
			})
		});

		await expect
			.element(screen.getByRole('heading', { name: 'Correction draft', exact: true }))
			.toBeVisible();
		await expect
			.element(
				screen
					.getByRole('tabpanel', { name: 'Chronicle' })
					.getByRole('heading', { name: 'Active correction draft', exact: true })
			)
			.toBeVisible();
		await screen.getByRole('button', { name: 'Edit chronicle' }).click();
		await screen.getByRole('textbox', { name: 'Recap' }).fill('Saved correction draft edit.');
		await screen.getByRole('button', { name: 'Save draft revision' }).click();

		expect(saveCampaignLogDraftRevision).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			baseRevisionId: 'draft-campaign-log-revision-correction-001',
			campaignLog: expect.objectContaining({
				content: 'Saved correction draft edit.',
				sections: expect.objectContaining({
					recap: expect.objectContaining({
						description: 'Saved correction draft edit.'
					})
				})
			})
		});
		await expect.element(screen.getByText('Draft revision saved.')).toBeVisible();
		await expect
			.element(
				screen
					.getByRole('region', { name: 'Official session record' })
					.getByText('Latest official account.')
			)
			.toBeVisible();
		await expect.element(screen.getByText('Publish corrected version')).toBeVisible();
	});

	it('guards private active-correction edits before a locale change', async () => {
		expect.hasAssertions();
		const applyLocale = vi.fn(async () => undefined);
		const privateCorrection = 'Maël garde la clé de lune dans la chapelle.';

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...correctionRemotes({
				readinessResult: {
					ok: true,
					readiness: {
						status: 'active',
						campaignId: 'campaign-m001',
						sessionId: 'session-001',
						latestOfficialRecord: sourceOfficialRecord(),
						supportingTranscriptSnapshotReferenceId:
							'draft-transcript-snapshot-campaign-m001-session-001-2026-06-13T10:05:00.000Z',
						correctionDraft: correctionDraft({ status: 'active' })
					}
				}
			})
		});

		await screen.getByRole('button', { name: 'Edit chronicle' }).click();
		await screen.getByRole('textbox', { name: 'Recap' }).fill(privateCorrection);
		const localeChange = requestInterfaceLocaleChange('fr', applyLocale);

		await expect
			.element(screen.getByRole('alertdialog', { name: 'Change interface language?' }))
			.toBeVisible();
		await screen.getByRole('button', { name: 'Keep editing' }).click();

		expect(await localeChange).toBe(false);
		expect(applyLocale).not.toHaveBeenCalled();
		await expect
			.element(screen.getByRole('textbox', { name: 'Recap' }))
			.toHaveValue(privateCorrection);
	});

	it('publishes an active correction draft as the next official version with compact history', async () => {
		expect.hasAssertions();
		const activeDraft = correctionDraft({
			status: 'active',
			draftRevision: correctionDraftRevision({
				revisionId: 'draft-campaign-log-revision-correction-002',
				origin: 'member_saved',
				campaignLog: correctionCampaignLog('Saved correction draft for publication.')
			})
		});
		const correctedPublication = correctedPublicationRemotes({
			readinessResult: correctedPublicationReadiness({ correctionDraft: activeDraft }),
			historyResults: [
				recordVersionHistory({ versions: [versionHistorySourceOfficial({ current: true })] }),
				recordVersionHistory({
					versions: [
						versionHistoryCorrectedOfficial({
							current: true,
							body: 'Corrected official publication.'
						}),
						versionHistorySourceOfficial({ current: false })
					]
				})
			],
			publishResult: {
				ok: true,
				record: correctedPublishedRecord({
					body: 'Corrected official publication.',
					sourceDraftRevisionId: activeDraft.draftRevision.revisionId,
					correctionSource: {
						correctionDraftRevisionId: activeDraft.draftRevision.revisionId,
						sourceOfficialRecord: {
							recordId: 'published-session-001-v2',
							campaignId: 'campaign-m001',
							sessionId: 'session-001',
							versionNumber: 2,
							title: 'The ambush at dawn',
							publishedAt: '2026-06-07T12:00:00.000Z',
							isOfficial: true
						}
					}
				})
			}
		});

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...correctionRemotes({
				readinessResult: {
					ok: true,
					readiness: {
						status: 'active',
						campaignId: 'campaign-m001',
						sessionId: 'session-001',
						latestOfficialRecord: sourceOfficialRecord(),
						supportingTranscriptSnapshotReferenceId:
							'draft-transcript-snapshot-campaign-m001-session-001-2026-06-13T10:05:00.000Z',
						correctionDraft: activeDraft
					}
				}
			}),
			...correctedPublication
		});

		const correctedPanel = screen.getByRole('region', { name: 'Corrected publication' });
		await expect.element(correctedPanel.getByText('Create official version 3')).toBeVisible();
		await expect
			.element(correctedPanel.getByText('Latest saved correction draft selected'))
			.toBeVisible();
		expect(document.body.textContent ?? '').not.toContain('draft-transcript-snapshot-');
		await expect.element(screen.getByText('Version history', { exact: true })).not.toBeVisible();

		await correctedPanel.getByRole('button', { name: 'Publish corrected version' }).click();
		await expect
			.element(correctedPanel.getByRole('heading', { name: 'Publish corrected version?' }))
			.toBeVisible();
		await expect
			.element(correctedPanel.getByText('Official v2 and older versions remain available.'))
			.toBeVisible();
		expect(document.body.textContent ?? '').not.toContain(
			'draft-campaign-log-revision-correction-002'
		);
		await correctedPanel.getByRole('button', { name: 'Publish corrected version v3' }).click();

		expect(correctedPublication.publishCorrectedSessionRecord).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			sourceCorrectionDraftRevisionId: activeDraft.draftRevision.revisionId,
			sourcePublishedRecordId: 'published-session-001-v2'
		});
		await expect.element(correctedPanel.getByText('Corrected version 3 published.')).toBeVisible();
		await expect.element(correctedPanel.getByText('Official record updated')).toBeVisible();
		await expect
			.element(correctedPanel.getByText('Create official version 3'))
			.not.toBeInTheDocument();
		await expect.element(correctedPanel.getByText('Based on official v2')).not.toBeInTheDocument();
		await expect
			.element(
				correctedPanel.getByText(
					'Publish the latest saved correction draft as the next official table-visible version.'
				)
			)
			.not.toBeInTheDocument();
		await expect
			.element(correctedPanel.getByRole('button', { name: 'Publish corrected version' }))
			.not.toBeInTheDocument();
		await expect.element(screen.getByText('Official v3')).toBeVisible();
		await expect
			.element(
				screen
					.getByRole('region', { name: 'Official session record' })
					.getByText('Corrected official publication.')
			)
			.toBeVisible();
		await expect
			.element(
				screen
					.getByRole('region', { name: 'Official session record', exact: true })
					.getByRole('heading', { name: 'Recap' })
			)
			.toBeVisible();
		await expect
			.element(
				screen
					.getByRole('region', { name: 'Official session record', exact: true })
					.getByRole('heading', { name: 'Key events' })
			)
			.toBeVisible();
		await screen.getByRole('tab', { name: 'History' }).click();
		await expect.element(screen.getByText('v3 current corrected version')).toBeVisible();
		await expect
			.element(screen.getByText('This is the current table-visible record.'))
			.toBeVisible();
		await expect.element(screen.getByText('v2 older official')).not.toBeVisible();
		await expect.element(screen.getByText('Show 1 older official version')).toBeVisible();
		await expect.element(screen.getByText('Latest official account.')).not.toBeVisible();
		await screen.getByText('Show 1 older official version').click();
		await expect.element(screen.getByText('v2 older official')).toBeVisible();
		await expect.element(screen.getByText('Latest official account.')).toBeVisible();
		await expect.element(screen.getByText('Compare')).not.toBeInTheDocument();
		await expect.element(screen.getByText('Restore')).not.toBeInTheDocument();
		await expect.element(screen.getByText('Delete published version')).not.toBeInTheDocument();
	});

	it('publishes the latest saved correction draft revision after saving correction work', async () => {
		expect.hasAssertions();
		const initialDraft = correctionDraft({ status: 'active' });
		const savedCorrectionRevision = correctionDraftRevision({
			revisionId: 'draft-campaign-log-revision-correction-002',
			origin: 'member_saved',
			createdAt: '2026-06-14T19:05:00.000Z'
		});
		const correctedPublication = correctedPublicationRemotes({
			readinessResult: correctedPublicationReadiness({
				correctionDraft: initialDraft
			})
		});

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes({
				saveCampaignLogDraftRevision: async ({
					campaignLog
				}): Promise<SaveCampaignLogDraftRevisionRemoteResult> => ({
					ok: true,
					draftRevision: {
						...savedCorrectionRevision,
						campaignLog
					},
					revisionHistory: [
						{
							campaignId: savedCorrectionRevision.campaignId,
							sessionId: savedCorrectionRevision.sessionId,
							revisionId: savedCorrectionRevision.revisionId,
							origin: savedCorrectionRevision.origin,
							createdAt: savedCorrectionRevision.createdAt,
							createdBy: savedCorrectionRevision.createdBy
						},
						correctionDraftRevisionMetadata()
					]
				})
			}),
			...correctionRemotes({
				readinessResult: {
					ok: true,
					readiness: {
						status: 'active',
						campaignId: 'campaign-m001',
						sessionId: 'session-001',
						latestOfficialRecord: sourceOfficialRecord(),
						supportingTranscriptSnapshotReferenceId:
							'draft-transcript-snapshot-campaign-m001-session-001-2026-06-13T10:05:00.000Z',
						correctionDraft: initialDraft
					}
				}
			}),
			...correctedPublication
		});

		await screen.getByRole('button', { name: 'Edit chronicle' }).click();
		await screen
			.getByRole('textbox', { name: 'Recap' })
			.fill('Saved correction draft for publication.');
		await screen.getByRole('button', { name: 'Save draft revision' }).click();
		await expect.element(screen.getByText('Draft revision saved.')).toBeVisible();

		const correctedPanel = screen.getByRole('region', { name: 'Corrected publication' });
		await expect
			.element(correctedPanel.getByText('Latest saved correction draft selected'))
			.toBeVisible();
		await correctedPanel.getByRole('button', { name: 'Publish corrected version' }).click();
		await correctedPanel.getByRole('button', { name: 'Publish corrected version v3' }).click();

		expect(correctedPublication.publishCorrectedSessionRecord).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			sourceCorrectionDraftRevisionId: savedCorrectionRevision.revisionId,
			sourcePublishedRecordId: 'published-session-001-v2'
		});
	});

	it('keeps unsaved correction edits out of corrected publication input', async () => {
		expect.hasAssertions();
		const correctedPublication = correctedPublicationRemotes();

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...correctionRemotes({
				readinessResult: {
					ok: true,
					readiness: {
						status: 'active',
						campaignId: 'campaign-m001',
						sessionId: 'session-001',
						latestOfficialRecord: sourceOfficialRecord(),
						supportingTranscriptSnapshotReferenceId:
							'draft-transcript-snapshot-campaign-m001-session-001-2026-06-13T10:05:00.000Z',
						correctionDraft: correctionDraft({ status: 'active' })
					}
				}
			}),
			...correctedPublication
		});

		await screen.getByRole('button', { name: 'Edit chronicle' }).click();
		await screen
			.getByRole('textbox', { name: 'Recap' })
			.fill('Unsaved local correction publication text.');
		await screen.getByRole('button', { name: 'Publish corrected version' }).click();
		await screen.getByRole('button', { name: 'Publish corrected version v3' }).click();

		expect(correctedPublication.publishCorrectedSessionRecord).toHaveBeenCalledOnce();
		expect(
			JSON.stringify(correctedPublication.publishCorrectedSessionRecord.mock.calls[0])
		).not.toContain('Unsaved local correction publication text.');
	});

	it('shows corrected publication conflict guidance without publishing stale sources', async () => {
		expect.hasAssertions();
		const correctedPublication = correctedPublicationRemotes({
			publishResult: {
				ok: false,
				code: 'SOURCE_CORRECTION_DRAFT_CHANGED',
				latestCorrectionDraftRevision: correctionDraftRevisionMetadata({
					revisionId: 'draft-campaign-log-revision-correction-003',
					origin: 'member_saved',
					createdBy: 'person-guardrail'
				})
			}
		});

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...correctionRemotes({
				readinessResult: {
					ok: true,
					readiness: {
						status: 'active',
						campaignId: 'campaign-m001',
						sessionId: 'session-001',
						latestOfficialRecord: sourceOfficialRecord(),
						supportingTranscriptSnapshotReferenceId:
							'draft-transcript-snapshot-campaign-m001-session-001-2026-06-13T10:05:00.000Z',
						correctionDraft: correctionDraft({ status: 'active' })
					}
				}
			}),
			...correctedPublication
		});

		await screen.getByRole('button', { name: 'Publish corrected version' }).click();
		await screen.getByRole('button', { name: 'Publish corrected version v3' }).click();

		await expect.element(screen.getByText('Correction draft changed.')).toBeVisible();
		await expect
			.element(screen.getByText('Refresh corrected-publication context before publishing.'))
			.toBeVisible();
		await expect
			.element(screen.getByText('A newer correction draft is available for the table.'))
			.toBeVisible();
		expect(document.body.textContent ?? '').not.toContain('draft-campaign-log-revision-');
		expect(document.body.textContent ?? '').not.toContain('person-guardrail');
		await expect
			.element(screen.getByText('Corrected version 3 published.'))
			.not.toBeInTheDocument();
	});

	it('hides corrected-publication controls when no active correction draft is available', async () => {
		expect.hasAssertions();

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...correctionRemotes(),
			...correctedPublicationRemotes({
				readinessResult: {
					ok: false,
					code: 'NO_ACTIVE_CORRECTION_DRAFT'
				}
			})
		});

		await expect
			.element(screen.getByRole('button', { name: 'Publish corrected version' }))
			.not.toBeInTheDocument();
		await expect.element(screen.getByText('Version history', { exact: true })).not.toBeVisible();
		await expect
			.element(
				screen
					.getByRole('region', { name: 'Official session record' })
					.getByText('Latest official account.')
			)
			.toBeVisible();
		await screen.getByRole('tab', { name: 'History' }).click();
		await expect.element(screen.getByText('Version history')).toBeVisible();
		await expect
			.element(screen.getByRole('heading', { name: 'Start correction draft' }))
			.toBeVisible();
	});

	it('shows correction source conflict without starting draft work', async () => {
		expect.hasAssertions();
		const sourceChanged = correctionRemotes({
			startResult: {
				ok: false,
				code: 'SOURCE_PUBLISHED_RECORD_CHANGED',
				latestOfficialRecord: {
					...sourceOfficialRecord(),
					recordId: 'published-session-001-v3',
					versionNumber: 3,
					title: 'Newer official record',
					publishedAt: '2026-06-14T18:40:00.000Z'
				}
			}
		});

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...sourceChanged
		});

		await screen.getByRole('tab', { name: 'History' }).click();
		await screen.getByRole('button', { name: 'Start correction draft' }).click();
		await screen.getByRole('button', { name: 'Start correction draft from v2' }).click();
		await expect.element(screen.getByText('Latest official version changed.')).toBeVisible();
		await expect
			.element(screen.getByText('Refresh before starting from official v3.'))
			.toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Start correction draft' }))
			.not.toBeInTheDocument();
		await expect
			.element(screen.getByRole('button', { name: 'Start correction draft from v2' }))
			.not.toBeInTheDocument();
		await expect
			.element(screen.getByRole('button', { name: 'Refresh correction context' }))
			.toBeVisible();
		await expect
			.element(screen.getByRole('heading', { name: 'Correction draft', exact: true }))
			.not.toBeInTheDocument();
	});

	it('shows correction unavailable state without start controls', async () => {
		expect.hasAssertions();

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			...campaignLogDraftRevisionRemotes(),
			...correctionRemotes({
				readinessResult: {
					ok: false,
					code: 'SOURCE_SNAPSHOT_UNAVAILABLE'
				}
			})
		});

		await screen.getByRole('tab', { name: 'History' }).click();
		await expect
			.element(screen.getByRole('heading', { name: 'Correction unavailable' }))
			.toBeVisible();
		await expect
			.element(
				screen.getByText(
					'The latest official record is missing the campaign log or transcript context needed for correction.'
				)
			)
			.toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Start correction draft' }))
			.not.toBeInTheDocument();
	});

	it('submits a failed transcription retry from retained raw audio and refreshes the session', async () => {
		expect.hasAssertions();
		const retryProcessingStep = vi.fn(
			async (): Promise<RetryFailedProcessingStepRemoteResult> => ({
				ok: true,
				retriedStep: 'transcription'
			})
		);
		const refreshSession = vi.fn();

		const screen = await render(SessionWorkspaceTemplate, {
			session: failedTranscriptionSession(),
			retryProcessingStep,
			onSessionRefresh: refreshSession,
			...campaignLogDraftRevisionRemotes()
		});

		await expect
			.element(
				screen.getByText(
					'Transcript failed. Retry will use the retained raw audio. No re-upload is needed.'
				)
			)
			.toBeVisible();
		await screen.getByRole('tab', { name: 'Evidence' }).click();
		await expect.element(screen.getByText('No draft transcript is available.')).toBeVisible();
		await expect.element(screen.getByText('Generated draft material')).not.toBeInTheDocument();
		await screen.getByRole('tab', { name: 'Overview' }).click();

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

		const screen = await render(SessionWorkspaceTemplate, {
			session: failedCampaignLogSession(),
			retryProcessingStep,
			onSessionRefresh: vi.fn(),
			...campaignLogDraftRevisionRemotes()
		});

		await expect
			.element(
				screen.getByText(
					'Campaign log failed. Retry will use the existing draft transcript. Transcription will not rerun.'
				)
			)
			.toBeVisible();
		await screen.getByRole('tab', { name: 'Evidence' }).click();
		await expect.element(screen.getByText('The bridge warning came before dawn.')).toBeVisible();
		await expect.element(screen.getByText('Generated draft material')).not.toBeInTheDocument();
		await screen.getByRole('tab', { name: 'Overview' }).click();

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

	it('keeps the failed processing step visible when retry becomes unavailable', async () => {
		expect.hasAssertions();
		const retryProcessingStep = vi.fn(
			async (): Promise<RetryFailedProcessingStepRemoteResult> => ({
				ok: false,
				code: 'NOT_RETRYABLE',
				notRetryableReason: 'missing_retained_raw_audio'
			})
		);

		const screen = await render(SessionWorkspaceTemplate, {
			session: failedTranscriptionSession(),
			retryProcessingStep,
			...campaignLogDraftRevisionRemotes()
		});

		await screen.getByRole('button', { name: 'Retry transcription' }).click();

		const runningHead = screen.getByRole('region', { name: 'Session record context' });
		await expect.element(runningHead.getByText('Re-upload required')).toBeVisible();
		await expect
			.element(
				runningHead.getByText(
					'The retained recording is unavailable. Choose the session recording in Overview and upload it again.'
				)
			)
			.toBeVisible();
		await expect
			.element(runningHead.getByText('Processing is building the draft campaign record.'))
			.not.toBeInTheDocument();
		const statusRegion = screen.getByRole('region', { name: 'Processing status' });
		await expect.element(statusRegion.getByText('Failed', { exact: true })).toBeVisible();
		await expect
			.element(
				statusRegion.getByText(
					'Transcription failed, and the retained recording is no longer available.'
				)
			)
			.toBeVisible();
		await expect
			.element(
				statusRegion.getByText(
					'Choose the session recording below and upload it again to restart processing.'
				)
			)
			.toBeVisible();
		await expect
			.element(
				screen.getByText(
					'Retry cannot start because the retained raw audio is no longer available.'
				)
			)
			.toBeVisible();
		await expect
			.element(
				screen.getByText('A new accepted recording will restart processing from transcription.')
			)
			.toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Retry transcription' }))
			.not.toBeInTheDocument();

		await screen.rerender({
			session: {
				...readyMaterialsSession(),
				processingStatus: {
					status: 'ready_for_review',
					label: 'Ready for Review',
					updatedAt: '2026-06-13T10:10:00.000Z'
				}
			},
			retryProcessingStep,
			...campaignLogDraftRevisionRemotes()
		});
		await expect.element(screen.getByText('Ready for review', { exact: true })).toBeVisible();
		await expect
			.element(
				screen.getByText(
					'Retry cannot start because the retained raw audio is no longer available.'
				)
			)
			.not.toBeInTheDocument();
		await expect.element(screen.getByText('Re-upload required')).not.toBeInTheDocument();
	});

	it('does not recommend re-upload when retry observes a changed processing state', async () => {
		expect.hasAssertions();
		const retryProcessingStep = vi.fn(
			async (): Promise<RetryFailedProcessingStepRemoteResult> => ({
				ok: false,
				code: 'NOT_RETRYABLE',
				notRetryableReason: 'processing_status_not_failed'
			})
		);

		const screen = await render(SessionWorkspaceTemplate, {
			session: failedCampaignLogSession(),
			retryProcessingStep,
			...campaignLogDraftRevisionRemotes()
		});

		await screen.getByRole('button', { name: 'Retry campaign-log generation' }).click();

		const runningHead = screen.getByRole('region', { name: 'Session record context' });
		await expect.element(runningHead.getByText('Status changed', { exact: true })).toBeVisible();
		await expect
			.element(
				runningHead.getByText(
					'The processing state changed. Reload the session before choosing another recovery action.'
				)
			)
			.toBeVisible();
		await expect.element(runningHead.getByText('Re-upload required')).not.toBeInTheDocument();
		await expect
			.element(screen.getByText('Retry is not available from the current processing state.'))
			.toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Retry campaign-log generation' }))
			.not.toBeInTheDocument();
	});

	it('submits transcript corrections from the session workspace transcript surface', async () => {
		expect.hasAssertions();
		const correctTranscript = vi.fn(
			async (): Promise<CorrectDraftTranscriptTextRemoteResult> => ({
				ok: true,
				transcript: {
					content: 'Corrected bridge warning.',
					language: 'fr',
					updatedAt: '2026-06-14T11:00:00.000Z',
					sourceRawAudioReferenceId: 'raw-audio-session-001',
					speakerLabelState: 'best_effort',
					segments: [
						{
							startOffsetSeconds: 0,
							endOffsetSeconds: 4,
							speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
							text: 'Corrected bridge warning.'
						}
					]
				}
			})
		);

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			correctTranscript,
			...campaignLogDraftRevisionRemotes()
		});

		await screen.getByRole('tab', { name: 'Evidence' }).click();
		await screen.getByRole('button', { name: 'Correct transcript' }).click();
		await screen
			.getByRole('textbox', { name: 'Transcript segment 1, Speaker 1' })
			.fill('Corrected bridge warning.');
		await screen.getByRole('button', { name: 'Save corrections' }).click();

		expect(correctTranscript).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			correctedSegments: [{ text: 'Corrected bridge warning.' }]
		});
		await expect.element(screen.getByText('Transcript corrections saved.')).toBeVisible();
		await expect.element(screen.getByText('Corrected bridge warning.')).toBeVisible();
	});

	it('submits speaker-label mappings from the session workspace transcript surface', async () => {
		expect.hasAssertions();
		const mapSpeakerLabels = vi.fn(
			async (): Promise<MapDraftTranscriptSpeakerLabelsRemoteResult> => ({
				ok: true,
				transcript: {
					content: 'The bridge warning came before dawn.',
					language: 'fr',
					updatedAt: '2026-06-14T12:00:00.000Z',
					sourceRawAudioReferenceId: 'raw-audio-session-001',
					speakerLabelState: 'best_effort',
					segments: [
						{
							startOffsetSeconds: 0,
							endOffsetSeconds: 4,
							speakerLabel: { kind: 'named', label: 'Ysolde' },
							text: 'The bridge warning came before dawn.'
						}
					]
				}
			})
		);

		const screen = await render(SessionWorkspaceTemplate, {
			session: readyMaterialsSession(),
			retryProcessingStep: vi.fn(),
			mapSpeakerLabels,
			...campaignLogDraftRevisionRemotes()
		});

		await screen.getByRole('tab', { name: 'Evidence' }).click();
		await screen.getByRole('button', { name: 'Map speaker labels' }).click();
		await screen.getByRole('textbox', { name: 'Save Speaker 1 as' }).fill('Ysolde');
		await screen.getByRole('button', { name: 'Save labels' }).click();

		expect(mapSpeakerLabels).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			mappings: [
				{
					currentLabel: { kind: 'placeholder', label: 'Speaker 1' },
					mappedLabel: 'Ysolde'
				}
			]
		});
		await expect.element(screen.getByText('Speaker labels saved.')).toBeVisible();
		await expect.element(screen.getByText('Ysolde')).toBeVisible();
	});
});

function failedTranscriptionSession(): RemoteCampaignSessionView {
	return {
		campaignId: 'campaign-m001',
		sessionId: 'session-001',
		title: 'The old bridge',
		processingActivation: null,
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

function allowanceWaitingSession(
	overrides: Partial<NonNullable<RemoteCampaignSessionView['processingActivation']>> = {}
): RemoteCampaignSessionView {
	return {
		...failedTranscriptionSession(),
		processingStatus: null,
		processingActivation: {
			status: 'user_allowance_unavailable',
			remainingAudioSeconds: 300,
			nextAudioRenewalAt: '2026-07-19T08:00:00.000Z',
			retryAvailable: false,
			updatedAt: '2026-07-18T08:00:00.000Z',
			...overrides
		}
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

function readyMaterialsSession(): RemoteCampaignSessionView {
	return {
		...failedTranscriptionSession(),
		processingStatus: null,
		materials: [
			...failedCampaignLogSession().materials,
			{
				materialType: 'draft_campaign_log',
				campaignLog: campaignLog()
			},
			{
				materialType: 'published_session_record',
				publishedRecord: {
					recordId: 'published-session-001-v2',
					campaignId: 'campaign-m001',
					sessionId: 'session-001',
					versionNumber: 2,
					title: 'The ambush at dawn',
					body: 'Latest official account.',
					publishedAt: '2026-06-07T12:00:00.000Z',
					isOfficial: true
				}
			}
		]
	};
}

function longTranscriptReviewSession(): RemoteCampaignSessionView {
	return {
		...readyMaterialsSession(),
		materials: readyMaterialsSession().materials.map((material) =>
			material.materialType === 'draft_transcript'
				? {
						...material,
						transcript: {
							...material.transcript,
							content: 'Long transcript evidence for review.',
							segments: [
								{ text: 'First long transcript segment.' },
								{ text: 'Second long transcript segment.' },
								{ text: 'Third long transcript segment.' },
								{ text: 'Fourth long transcript segment.' },
								{ text: 'Fifth long transcript segment.' }
							]
						}
					}
				: material
		)
	};
}

function unpublishedMaterialsSession(): RemoteCampaignSessionView {
	return {
		...readyMaterialsSession(),
		materials: readyMaterialsSession().materials.filter(
			(material) => material.materialType !== 'published_session_record'
		)
	};
}

function processingMaterialsSession(): RemoteCampaignSessionView {
	return {
		...unpublishedMaterialsSession(),
		processingStatus: {
			status: 'transcribing',
			label: 'Transcribing',
			updatedAt: '2026-06-13T10:01:00.000Z'
		}
	};
}

function campaignLogGeneratingMaterialsSession(): RemoteCampaignSessionView {
	return {
		...unpublishedMaterialsSession(),
		processingStatus: {
			status: 'generating_campaign_log',
			label: 'Generating campaign log',
			updatedAt: '2026-06-13T10:08:00.000Z'
		},
		materials: unpublishedMaterialsSession().materials.filter(
			(material) => material.materialType !== 'draft_campaign_log'
		)
	};
}

function campaignLog() {
	return {
		title: 'The ambush at dawn',
		content: 'Generated draft material.',
		updatedAt: '2026-06-12T16:00:00.000Z',
		schemaVersion: 'campaign_log.v1',
		language: 'fr',
		sourceTranscriptReferenceId: 'transcript-draft-session-001',
		isOfficial: false,
		sections: {
			recap: {
				description: 'The party crossed the old bridge before dawn.'
			},
			keyEvents: [],
			npcsEncountered: [],
			locationsVisited: [],
			questUpdates: [],
			lootRewards: [],
			characterMoments: [],
			unresolvedQuestions: [],
			nextSessionHooks: []
		},
		uncertainties: []
	} satisfies NonNullable<
		Extract<
			RemoteCampaignSessionView['materials'][number],
			{ materialType: 'draft_campaign_log' }
		>['campaignLog']
	>;
}

function campaignLogDraftRevisionRemotes(
	overrides: {
		readCampaignLogDraftRevision?: (input: {
			campaignId: string;
			sessionId: string;
		}) => Promise<ReadLatestCampaignLogDraftRevisionRemoteResult>;
		saveCampaignLogDraftRevision?: (input: {
			campaignId: string;
			sessionId: string;
			baseRevisionId: string;
			campaignLog: NonNullable<
				Extract<
					RemoteCampaignSessionView['materials'][number],
					{ materialType: 'draft_campaign_log' }
				>['campaignLog']
			>;
		}) => Promise<SaveCampaignLogDraftRevisionRemoteResult>;
	} = {}
) {
	return {
		...publicationRemotes(),
		...correctionRemotes(),
		...correctedPublicationRemotes(),
		...deletionRemotes({
			readinessResult: {
				ok: false,
				code: 'PUBLISHED_RECORD_DELETION_DEFERRED'
			}
		}),
		readCampaignLogDraftRevision: vi.fn(
			async (): Promise<ReadLatestCampaignLogDraftRevisionRemoteResult> => ({
				ok: true,
				draftRevision: campaignLogDraftRevision(),
				revisionHistory: [campaignLogDraftRevisionMetadata()]
			})
		),
		...(overrides.readCampaignLogDraftRevision === undefined
			? {}
			: { readCampaignLogDraftRevision: vi.fn(overrides.readCampaignLogDraftRevision) }),
		saveCampaignLogDraftRevision: vi.fn(
			async (): Promise<SaveCampaignLogDraftRevisionRemoteResult> => ({
				ok: true,
				draftRevision: campaignLogDraftRevision(),
				revisionHistory: [campaignLogDraftRevisionMetadata()]
			})
		),
		...(overrides.saveCampaignLogDraftRevision === undefined
			? {}
			: { saveCampaignLogDraftRevision: vi.fn(overrides.saveCampaignLogDraftRevision) })
	};
}

function deletionReadiness(
	overrides: Partial<RemoteUnpublishedSessionDeletionReadiness> = {}
): RemoteUnpublishedSessionDeletionReadiness {
	return {
		campaignId: 'campaign-m001',
		sessionId: 'session-001',
		title: 'The old bridge',
		productAccessibleMaterials: [
			'raw_audio',
			'draft_transcript',
			'draft_campaign_log',
			'draft_revision'
		],
		...overrides
	};
}

function deletionRemotes(
	overrides: {
		readinessResult?: ReadUnpublishedSessionDeletionReadinessRemoteResult;
		deleteResult?: DeleteUnpublishedSessionDraftRemoteResult;
		deleteUnpublishedSessionDraft?: (input: {
			campaignId: string;
			sessionId: string;
		}) => Promise<DeleteUnpublishedSessionDraftRemoteResult>;
	} = {}
) {
	return {
		readUnpublishedSessionDeletionReadiness: vi.fn(
			async (): Promise<ReadUnpublishedSessionDeletionReadinessRemoteResult> =>
				overrides.readinessResult ?? {
					ok: true,
					readiness: deletionReadiness()
				}
		),
		deleteUnpublishedSessionDraft: vi.fn(
			overrides.deleteUnpublishedSessionDraft ??
				(async (): Promise<DeleteUnpublishedSessionDraftRemoteResult> =>
					overrides.deleteResult ?? {
						ok: true,
						deletion: {
							campaignId: 'campaign-m001',
							sessionId: 'session-001',
							deletedAt: '2026-06-14T20:00:00.000Z',
							deletedBy: 'person-member'
						}
					})
		)
	};
}

function correctionRemotes(
	overrides: {
		readinessResult?: ReadSessionCorrectionDraftReadinessRemoteResult;
		startResult?: StartSessionCorrectionDraftRemoteResult;
	} = {}
) {
	return {
		readSessionCorrectionDraftReadiness: vi.fn(
			async (): Promise<ReadSessionCorrectionDraftReadinessRemoteResult> =>
				overrides.readinessResult ?? {
					ok: true,
					readiness: {
						status: 'ready_to_start',
						campaignId: 'campaign-m001',
						sessionId: 'session-001',
						latestOfficialRecord: sourceOfficialRecord(),
						supportingTranscriptSnapshotReferenceId:
							'draft-transcript-snapshot-campaign-m001-session-001-2026-06-13T10:05:00.000Z'
					}
				}
		),
		startSessionCorrectionDraft: vi.fn(
			async (): Promise<StartSessionCorrectionDraftRemoteResult> =>
				overrides.startResult ?? {
					ok: true,
					status: 'started',
					correctionDraft: correctionDraft({ status: 'started' })
				}
		)
	};
}

function correctedPublicationRemotes(
	overrides: {
		readinessResult?: ReadSessionCorrectedPublicationReadinessRemoteResult;
		publishResult?: PublishCorrectedSessionRecordRemoteResult;
		historyResult?: ReadSessionRecordVersionHistoryRemoteResult;
		historyResults?: ReadSessionRecordVersionHistoryRemoteResult[];
	} = {}
) {
	const historyResults = [...(overrides.historyResults ?? [])];

	return {
		readSessionCorrectedPublicationReadiness: vi.fn(
			async (): Promise<ReadSessionCorrectedPublicationReadinessRemoteResult> =>
				overrides.readinessResult ?? correctedPublicationReadiness()
		),
		publishCorrectedSessionRecord: vi.fn(
			async (): Promise<PublishCorrectedSessionRecordRemoteResult> =>
				overrides.publishResult ?? {
					ok: true,
					record: correctedPublishedRecord()
				}
		),
		readSessionRecordVersionHistory: vi.fn(
			async (): Promise<ReadSessionRecordVersionHistoryRemoteResult> =>
				historyResults.shift() ??
				overrides.historyResult ??
				recordVersionHistory({
					versions: [versionHistorySourceOfficial({ current: true })]
				})
		)
	};
}

function publicationRemotes(
	overrides: {
		readinessResult?: ReadSessionPublicationReadinessRemoteResult;
		publishResult?: PublishSessionRecordRemoteResult;
	} = {}
) {
	return {
		readSessionPublicationReadiness: vi.fn(
			async (): Promise<ReadSessionPublicationReadinessRemoteResult> =>
				overrides.readinessResult ?? {
					ok: true,
					readiness: {
						campaignId: 'campaign-m001',
						sessionId: 'session-001',
						latestDraftRevision: campaignLogDraftRevisionMetadata(),
						latestOfficialRecord: {
							recordId: 'published-session-001-v2',
							campaignId: 'campaign-m001',
							sessionId: 'session-001',
							versionNumber: 2,
							title: 'The ambush at dawn',
							publishedAt: '2026-06-07T12:00:00.000Z',
							isOfficial: true
						},
						nextVersionNumber: 3,
						supportingTranscriptSnapshotReferenceId:
							'draft-transcript-snapshot-campaign-m001-session-001-2026-06-13T10:05:00.000Z'
					}
				}
		),
		publishSessionRecord: vi.fn(
			async (): Promise<PublishSessionRecordRemoteResult> =>
				overrides.publishResult ?? {
					ok: true,
					record: {
						recordId: 'published-session-001-v3',
						campaignId: 'campaign-m001',
						sessionId: 'session-001',
						versionNumber: 3,
						title: 'The bridge',
						body: 'Published remote record.',
						publishedAt: '2026-06-14T18:20:00.000Z',
						publishedBy: 'person-member',
						sourceDraftRevisionId: 'draft-campaign-log-revision-001',
						supportingTranscriptSnapshotReferenceId:
							'draft-transcript-snapshot-campaign-m001-session-001-2026-06-13T10:05:00.000Z',
						isOfficial: true
					}
				}
		)
	};
}

function currentOfficialPublicationReadiness(): ReadSessionPublicationReadinessRemoteResult {
	return {
		ok: true,
		readiness: {
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			latestDraftRevision: campaignLogDraftRevisionMetadata({
				createdAt: '2026-06-07T11:45:00.000Z'
			}),
			latestOfficialRecord: {
				recordId: 'published-session-001-v2',
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				versionNumber: 2,
				title: 'The ambush at dawn',
				publishedAt: '2026-06-07T12:00:00.000Z',
				isOfficial: true
			},
			nextVersionNumber: 3,
			supportingTranscriptSnapshotReferenceId:
				'draft-transcript-snapshot-campaign-m001-session-001-2026-06-07T11:45:00.000Z'
		}
	};
}

function newerDraftPublicationReadiness(): ReadSessionPublicationReadinessRemoteResult {
	return {
		ok: true,
		readiness: {
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			latestDraftRevision: campaignLogDraftRevisionMetadata({
				createdAt: '2026-06-14T14:00:00.000Z'
			}),
			latestOfficialRecord: {
				recordId: 'published-session-001-v2',
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				versionNumber: 2,
				title: 'The ambush at dawn',
				publishedAt: '2026-06-07T12:00:00.000Z',
				isOfficial: true
			},
			nextVersionNumber: 3,
			supportingTranscriptSnapshotReferenceId:
				'draft-transcript-snapshot-campaign-m001-session-001-2026-06-13T10:05:00.000Z'
		}
	};
}

function correctedPublicationReadiness(
	overrides: Partial<
		Extract<ReadSessionCorrectedPublicationReadinessRemoteResult, { ok: true }>['readiness']
	> = {}
): ReadSessionCorrectedPublicationReadinessRemoteResult {
	return {
		ok: true,
		readiness: {
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			correctionDraft: correctionDraft({
				status: 'active',
				draftRevision: correctionDraftRevision({
					revisionId: 'draft-campaign-log-revision-correction-002',
					origin: 'member_saved',
					campaignLog: correctionCampaignLog('Saved correction draft for publication.')
				})
			}),
			latestOfficialRecord: sourceOfficialRecord(),
			nextVersionNumber: 3,
			supportingTranscriptSnapshotReferenceId:
				'draft-transcript-snapshot-campaign-m001-session-001-2026-06-13T10:05:00.000Z',
			...overrides
		}
	};
}

function recordVersionHistory(
	overrides: Partial<
		Extract<ReadSessionRecordVersionHistoryRemoteResult, { ok: true }>['history']
	> = {}
): ReadSessionRecordVersionHistoryRemoteResult {
	return {
		ok: true,
		history: {
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			versions: [versionHistorySourceOfficial({ current: true })],
			...overrides
		}
	};
}

function versionHistorySourceOfficial(
	overrides: Partial<ReturnType<typeof sourceOfficialRecord> & { current: boolean }> = {}
) {
	return {
		...sourceOfficialRecord(),
		current: false,
		...overrides
	};
}

function versionHistoryCorrectedOfficial(
	overrides: Partial<RemoteCorrectedPublishedSessionRecordVersion & { current: boolean }> = {}
) {
	return {
		...correctedPublishedRecord(),
		current: false,
		...overrides
	};
}

function correctedPublishedRecord(
	overrides: Partial<RemoteCorrectedPublishedSessionRecordVersion> = {}
): RemoteCorrectedPublishedSessionRecordVersion {
	return {
		recordId: 'published-session-001-v3',
		campaignId: 'campaign-m001',
		sessionId: 'session-001',
		versionNumber: 3,
		title: 'The bridge corrected',
		body: 'Corrected official publication.',
		publishedAt: '2026-06-14T19:10:00.000Z',
		publishedBy: 'person-member',
		sourceDraftRevisionId: 'draft-campaign-log-revision-correction-002',
		supportingTranscriptSnapshotReferenceId:
			'draft-transcript-snapshot-campaign-m001-session-001-2026-06-13T10:05:00.000Z',
		isOfficial: true,
		correctionSource: {
			correctionDraftRevisionId: 'draft-campaign-log-revision-correction-002',
			sourceOfficialRecord: {
				recordId: 'published-session-001-v2',
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				versionNumber: 2,
				title: 'The ambush at dawn',
				publishedAt: '2026-06-07T12:00:00.000Z',
				isOfficial: true
			}
		},
		...overrides
	};
}

function campaignLogDraftRevision(
	overrides: Partial<RemoteCampaignLogDraftRevision> = {}
): RemoteCampaignLogDraftRevision {
	return {
		...campaignLogDraftRevisionMetadata(),
		campaignLog: campaignLog(),
		...overrides
	};
}

function campaignLogDraftRevisionMetadata(
	overrides: Partial<RemoteCampaignLogDraftRevisionMetadata> = {}
): RemoteCampaignLogDraftRevisionMetadata {
	return {
		campaignId: 'campaign-m001',
		sessionId: 'session-001',
		revisionId: 'draft-campaign-log-revision-001',
		origin: 'member_saved',
		createdAt: '2026-06-14T14:00:00.000Z',
		createdBy: 'person-member',
		...overrides
	};
}

function sourceOfficialRecord() {
	return {
		recordId: 'published-session-001-v2',
		campaignId: 'campaign-m001',
		sessionId: 'session-001',
		versionNumber: 2,
		title: 'The ambush at dawn',
		body: 'Latest official account.',
		publishedAt: '2026-06-07T12:00:00.000Z',
		publishedBy: 'person-member',
		sourceDraftRevisionId: 'draft-campaign-log-revision-001',
		supportingTranscriptSnapshotReferenceId:
			'draft-transcript-snapshot-campaign-m001-session-001-2026-06-13T10:05:00.000Z',
		isOfficial: true
	} as const;
}

function correctionDraft(
	overrides: Partial<RemoteSessionCorrectionDraft> = {}
): RemoteSessionCorrectionDraft {
	return {
		status: 'active',
		campaignId: 'campaign-m001',
		sessionId: 'session-001',
		sourceOfficialRecord: sourceOfficialRecord(),
		supportingTranscriptSnapshotReferenceId:
			'draft-transcript-snapshot-campaign-m001-session-001-2026-06-13T10:05:00.000Z',
		draftRevision: correctionDraftRevision(),
		...overrides
	};
}

function correctionDraftRevision(
	overrides: Partial<RemoteCampaignLogDraftRevision> = {}
): RemoteCampaignLogDraftRevision {
	return {
		...correctionDraftRevisionMetadata(),
		campaignLog: correctionCampaignLog('Latest official account.'),
		...overrides
	};
}

function correctionDraftRevisionMetadata(
	overrides: Partial<RemoteCampaignLogDraftRevisionMetadata> = {}
): RemoteCampaignLogDraftRevisionMetadata {
	return {
		campaignId: 'campaign-m001',
		sessionId: 'session-001',
		revisionId: 'draft-campaign-log-revision-correction-001',
		origin: 'correction_started',
		createdAt: '2026-06-14T18:30:00.000Z',
		createdBy: 'person-member',
		...overrides
	};
}

function correctionCampaignLog(recap: string) {
	return {
		title: 'The ambush at dawn',
		content: recap,
		updatedAt: '2026-06-14T18:30:00.000Z',
		schemaVersion: 'campaign_log.v1',
		language: 'fr',
		sourceTranscriptReferenceId:
			'draft-transcript-snapshot-campaign-m001-session-001-2026-06-13T10:05:00.000Z',
		isOfficial: false,
		sections: {
			recap: {
				description: recap
			},
			keyEvents: [],
			npcsEncountered: [],
			locationsVisited: [],
			questUpdates: [],
			lootRewards: [],
			characterMoments: [],
			unresolvedQuestions: [],
			nextSessionHooks: []
		},
		uncertainties: []
	} satisfies NonNullable<
		Extract<
			RemoteCampaignSessionView['materials'][number],
			{ materialType: 'draft_campaign_log' }
		>['campaignLog']
	>;
}
