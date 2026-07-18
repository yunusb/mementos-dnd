import { describe, expect, it, vi } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';

import type {
	RemoteCampaignSessionProcessingStatus,
	RemoteCampaignLogDraftRevision,
	RemoteCampaignLogDraftRevisionMetadata,
	RemoteDraftCampaignLog,
	ReadLatestCampaignLogDraftRevisionRemoteResult,
	SaveCampaignLogDraftRevisionRemoteResult
} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';
import { requestInterfaceLocaleChange } from '$lib/i18n/locale-switch';

import SessionDraftCampaignLog from './session-draft-campaign-log.svelte';

describe('SessionDraftCampaignLog', () => {
	it('renders all MVP sections in stable order as draft content', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftCampaignLog, {
			campaignLog: campaignLog(),
			processingStatus: status({ status: 'ready_for_review', label: 'Ready for Review' }),
			hasDraftTranscript: true
		});

		await expect.element(screen.getByRole('heading', { name: 'Draft campaign log' })).toBeVisible();
		await expect.element(screen.getByText('Draft, not official')).toBeVisible();
		await expect.element(screen.getByText('Generated draft material')).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Recap' })).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Key events' })).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'NPCs encountered' })).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Locations visited' })).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Quest updates' })).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Loot / rewards' })).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Character moments' })).toBeVisible();
		await expect
			.element(screen.getByRole('heading', { name: 'Unresolved questions' }))
			.toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Next-session hooks' })).toBeVisible();
		await expect
			.element(screen.getByText('Use the draft transcript below as supporting material.'))
			.toBeVisible();

		const sectionIndexes = Array.from(
			document.querySelectorAll<HTMLElement>('[data-chronicle-section-index]')
		).map((section) => section.dataset.chronicleSectionIndex);
		expect(sectionIndexes).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09']);

		const bodyText = document.body.textContent ?? '';
		expect(bodyText.indexOf('Recap')).toBeLessThan(bodyText.indexOf('Key events'));
		expect(bodyText.indexOf('Key events')).toBeLessThan(bodyText.indexOf('NPCs encountered'));
		expect(bodyText.indexOf('NPCs encountered')).toBeLessThan(
			bodyText.indexOf('Locations visited')
		);
		expect(bodyText.indexOf('Locations visited')).toBeLessThan(bodyText.indexOf('Quest updates'));
		expect(bodyText.indexOf('Quest updates')).toBeLessThan(bodyText.indexOf('Loot / rewards'));
		expect(bodyText.indexOf('Loot / rewards')).toBeLessThan(bodyText.indexOf('Character moments'));
		expect(bodyText.indexOf('Character moments')).toBeLessThan(
			bodyText.indexOf('Unresolved questions')
		);
		expect(bodyText.indexOf('Unresolved questions')).toBeLessThan(
			bodyText.indexOf('Next-session hooks')
		);
	});

	it('renders a section review overview without editing or publication controls', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftCampaignLog, {
			campaignLog: campaignLog(),
			processingStatus: status({ status: 'ready_for_review', label: 'Ready for Review' }),
			hasDraftTranscript: true
		});

		await expect
			.element(screen.getByText('Review generated sections before editing or publication.'))
			.toBeVisible();
		const sectionOverview = screen.getByRole('navigation', {
			name: 'Campaign log section overview'
		});
		await expect.element(sectionOverview).toBeVisible();
		await expect.element(sectionOverview.getByRole('link', { name: 'Recap' })).toBeVisible();
		await expect.element(sectionOverview.getByRole('link', { name: 'Key events' })).toBeVisible();
		await expect
			.element(sectionOverview.getByRole('link', { name: 'NPCs encountered' }))
			.toBeVisible();
		await expect
			.element(sectionOverview.getByRole('link', { name: 'Locations visited' }))
			.toBeVisible();
		await expect
			.element(sectionOverview.getByRole('link', { name: 'Quest updates' }))
			.toBeVisible();
		await expect
			.element(sectionOverview.getByRole('link', { name: 'Loot / rewards' }))
			.toBeVisible();
		await expect
			.element(sectionOverview.getByRole('link', { name: 'Character moments' }))
			.toBeVisible();
		await expect
			.element(sectionOverview.getByRole('link', { name: 'Unresolved questions' }))
			.toBeVisible();
		await expect
			.element(sectionOverview.getByRole('link', { name: 'Next-session hooks' }))
			.toBeVisible();
		await expect.element(screen.getByRole('button', { name: /edit/i })).not.toBeInTheDocument();
		await expect.element(screen.getByRole('button', { name: /save/i })).not.toBeInTheDocument();
		await expect.element(screen.getByRole('button', { name: /publish/i })).not.toBeInTheDocument();
		await expect.element(screen.getByRole('button', { name: /approve/i })).not.toBeInTheDocument();
	});

	it('keeps empty sections visible with explicit empty copy', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftCampaignLog, {
			campaignLog: campaignLog(),
			processingStatus: status({ status: 'ready_for_review', label: 'Ready for Review' }),
			hasDraftTranscript: true
		});

		await expect
			.element(screen.getByText('No loot or rewards detected in this draft.'))
			.toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Loot / rewards' })).toBeVisible();
	});

	it('renders uncertainty notes as review context without official-record language', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftCampaignLog, {
			campaignLog: campaignLog(),
			processingStatus: status({ status: 'ready_for_review', label: 'Ready for Review' }),
			hasDraftTranscript: true
		});

		await expect.element(screen.getByRole('heading', { name: 'Needs table review' })).toBeVisible();
		await expect
			.element(screen.getByText('The transcript does not identify who sent the raven warning.'))
			.toBeVisible();
		await expect.element(screen.getByText('Official v2')).not.toBeInTheDocument();
	});

	it('renders evidence references as review support without transcript text or provider details', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftCampaignLog, {
			campaignLog: campaignLog(),
			processingStatus: status({ status: 'ready_for_review', label: 'Ready for Review' }),
			hasDraftTranscript: true
		});

		await expect.element(screen.getByText('Evidence: 00:00-00:04')).toBeVisible();
		await expect.element(screen.getByText('Evidence: 00:10-00:16')).toBeVisible();
		await screen.getByRole('button', { name: 'Key events' }).click();
		await expect.element(screen.getByText('Evidence: transcript segment')).toBeVisible();
		await expect.element(screen.getByText('draft transcript text')).not.toBeInTheDocument();
		await expect.element(screen.getByText('provider')).not.toBeInTheDocument();
	});

	it('keeps an editable chronicle reading-first and reveals one section editor at a time', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftCampaignLog, {
			...editableCampaignLogProps()
		});

		await expect.element(screen.getByRole('button', { name: 'Edit chronicle' })).toBeVisible();
		await expect.element(screen.getByRole('textbox', { name: 'Recap' })).not.toBeInTheDocument();
		await expect
			.element(screen.getByText('The party crossed the old bridge before dawn.'))
			.toBeVisible();

		await enterChronicleEditMode(screen);
		await expect.element(screen.getByRole('textbox', { name: 'Recap' })).toBeVisible();

		await screen.getByRole('button', { name: 'Key events' }).click();
		await expect
			.element(screen.getByRole('textbox', { name: 'Key events item 1 description' }))
			.toBeVisible();
		await expect.element(screen.getByRole('textbox', { name: 'Recap' })).not.toBeInTheDocument();
	});

	it('renders editable latest draft revision metadata with save inactive until a change exists', async () => {
		expect.hasAssertions();

		const readCampaignLogDraftRevision = vi.fn(
			async (): Promise<ReadLatestCampaignLogDraftRevisionRemoteResult> => ({
				ok: true,
				draftRevision: draftRevision(),
				revisionHistory: [
					revisionMetadata({
						revisionId: 'draft-campaign-log-revision-001',
						origin: 'member_saved',
						createdBy: 'person-member'
					}),
					revisionMetadata({
						revisionId: 'draft-campaign-log-revision-generated-campaign-m001-session-001',
						origin: 'generated'
					})
				]
			})
		);

		const screen = await render(SessionDraftCampaignLog, {
			...editableCampaignLogProps({ readCampaignLogDraftRevision })
		});

		expect(readCampaignLogDraftRevision).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001'
		});
		await expect.element(screen.getByText('Latest saved draft', { exact: true })).toBeVisible();
		await expect.element(screen.getByText('Reviewing latest saved draft.')).toBeVisible();
		await expect
			.element(
				screen.getByText('Unsaved changes are only visible to you until saved.', {
					exact: true
				})
			)
			.not.toBeInTheDocument();
		await enterChronicleEditMode(screen);
		await expect.element(screen.getByText('Editing latest saved draft.')).toBeVisible();
		await expect
			.element(screen.getByRole('textbox', { name: 'Recap' }))
			.toHaveValue('The party crossed the old bridge before dawn.');
		await expect
			.element(screen.getByRole('button', { name: 'Save draft revision' }))
			.toBeDisabled();
		await expect.element(screen.getByRole('button', { name: 'Publish' })).not.toBeInTheDocument();
		expect(document.body.textContent ?? '').not.toContain('draft-campaign-log-revision-');
	});

	it('saves edited campaign-log sections as a new latest draft revision', async () => {
		expect.hasAssertions();

		const saveCampaignLogDraftRevision = vi.fn(
			async (): Promise<SaveCampaignLogDraftRevisionRemoteResult> => ({
				ok: true,
				draftRevision: draftRevision({
					revisionId: 'draft-campaign-log-revision-002',
					origin: 'member_saved',
					createdBy: 'person-editor',
					createdAt: '2026-06-14T15:00:00.000Z',
					campaignLog: campaignLog({
						updatedAt: '2026-06-14T15:00:00.000Z',
						sections: {
							...campaignLog().sections!,
							recap: {
								description: 'Corrected campaign log draft for the table.',
								sourceReferences: [{ startOffsetSeconds: 0, endOffsetSeconds: 4 }]
							}
						}
					})
				}),
				revisionHistory: [
					revisionMetadata({
						revisionId: 'draft-campaign-log-revision-002',
						origin: 'member_saved',
						createdBy: 'person-editor',
						createdAt: '2026-06-14T15:00:00.000Z'
					})
				]
			})
		);
		const screen = await render(SessionDraftCampaignLog, {
			...editableCampaignLogProps({ saveCampaignLogDraftRevision })
		});

		await enterChronicleEditMode(screen);
		await screen
			.getByRole('textbox', { name: 'Recap' })
			.fill('Corrected campaign log draft for the table.');
		await screen.getByRole('button', { name: 'Save draft revision' }).click();

		expect(saveCampaignLogDraftRevision).toHaveBeenCalledWith(
			expect.objectContaining({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				baseRevisionId: 'draft-campaign-log-revision-001',
				campaignLog: expect.objectContaining({
					schemaVersion: 'campaign_log.v1',
					sections: expect.objectContaining({
						recap: expect.objectContaining({
							description: 'Corrected campaign log draft for the table.'
						})
					})
				})
			})
		);
		await expect.element(screen.getByText('Draft revision saved.')).toBeVisible();
		await expect.element(screen.getByRole('status')).toHaveFocus();
		await expect.element(screen.getByText('Editing latest saved draft.')).toBeVisible();
		await expect
			.element(screen.getByRole('textbox', { name: 'Recap' }))
			.toHaveValue('Corrected campaign log draft for the table.');
		expect(document.body.textContent ?? '').not.toContain('draft-campaign-log-revision-');
	});

	it('lets members edit existing item sections and explicit empty sections before saving', async () => {
		expect.hasAssertions();

		const saveCampaignLogDraftRevision = vi.fn(
			async (): Promise<SaveCampaignLogDraftRevisionRemoteResult> => ({
				ok: true,
				draftRevision: draftRevision(),
				revisionHistory: [revisionMetadata()]
			})
		);
		const screen = await render(SessionDraftCampaignLog, {
			...editableCampaignLogProps({ saveCampaignLogDraftRevision })
		});

		await enterChronicleEditMode(screen);
		await screen.getByRole('button', { name: 'Key events' }).click();
		await screen
			.getByRole('textbox', { name: 'Key events item 1 description' })
			.fill('Corrected the raven warning event.');
		await screen.getByRole('button', { name: 'Loot / rewards' }).click();
		await screen
			.getByRole('textbox', { name: 'Loot / rewards notes' })
			.fill('The party found a silvered dagger.');
		await screen.getByRole('button', { name: 'Save draft revision' }).click();

		expect(saveCampaignLogDraftRevision).toHaveBeenCalledWith(
			expect.objectContaining({
				campaignLog: expect.objectContaining({
					sections: expect.objectContaining({
						keyEvents: [
							expect.objectContaining({
								description: 'Corrected the raven warning event.'
							})
						],
						lootRewards: [
							{
								description: 'The party found a silvered dagger.'
							}
						]
					})
				})
			})
		);
	});

	it('lets members edit existing loot and reward items before saving', async () => {
		expect.hasAssertions();

		const saveCampaignLogDraftRevision = vi.fn(
			async (): Promise<SaveCampaignLogDraftRevisionRemoteResult> => ({
				ok: true,
				draftRevision: draftRevision(),
				revisionHistory: [revisionMetadata()]
			})
		);
		const readCampaignLogDraftRevision = vi.fn(
			async (): Promise<ReadLatestCampaignLogDraftRevisionRemoteResult> => ({
				ok: true,
				draftRevision: draftRevision({
					campaignLog: campaignLog({
						sections: {
							...campaignLog().sections!,
							lootRewards: [
								{
									title: 'Silver dagger',
									description: 'The party found an old dagger.'
								}
							]
						}
					})
				}),
				revisionHistory: [revisionMetadata()]
			})
		);
		const screen = await render(SessionDraftCampaignLog, {
			...editableCampaignLogProps({
				readCampaignLogDraftRevision,
				saveCampaignLogDraftRevision
			})
		});

		await enterChronicleEditMode(screen);
		await screen.getByRole('button', { name: 'Loot / rewards' }).click();
		await screen
			.getByRole('textbox', { name: 'Loot / rewards item 1 description' })
			.fill('The party found a silvered dagger.');
		await screen.getByRole('button', { name: 'Save draft revision' }).click();

		expect(saveCampaignLogDraftRevision).toHaveBeenCalledWith(
			expect.objectContaining({
				campaignLog: expect.objectContaining({
					sections: expect.objectContaining({
						lootRewards: [
							expect.objectContaining({
								description: 'The party found a silvered dagger.'
							})
						]
					})
				})
			})
		);
	});

	it('keeps unsaved campaign-log edits local until save succeeds', async () => {
		expect.hasAssertions();

		const saveCampaignLogDraftRevision = vi.fn();
		const firstMember = await render(SessionDraftCampaignLog, {
			...editableCampaignLogProps({ saveCampaignLogDraftRevision })
		});

		await enterChronicleEditMode(firstMember);
		await firstMember.getByRole('textbox', { name: 'Recap' }).fill('Unsaved local campaign log.');

		const secondMember = await render(SessionDraftCampaignLog, {
			...editableCampaignLogProps()
		});
		await enterChronicleEditMode(secondMember);

		const recapValues = [...document.querySelectorAll('textarea')]
			.filter((textarea) => textarea.id.endsWith('campaign-log-recap-editor'))
			.map((textarea) => textarea.value);

		expect(saveCampaignLogDraftRevision).not.toHaveBeenCalled();
		expect(recapValues).toContain('Unsaved local campaign log.');
		expect(recapValues).toContain('The party crossed the old bridge before dawn.');
	});

	it('discards unsaved campaign-log edits without calling the remote command', async () => {
		expect.hasAssertions();

		const saveCampaignLogDraftRevision = vi.fn();
		const screen = await render(SessionDraftCampaignLog, {
			...editableCampaignLogProps({ saveCampaignLogDraftRevision })
		});

		await enterChronicleEditMode(screen);
		await screen.getByRole('textbox', { name: 'Recap' }).fill('Discarded local campaign-log edit.');
		await screen.getByRole('button', { name: 'Discard changes' }).click();

		expect(saveCampaignLogDraftRevision).not.toHaveBeenCalled();
		await expect
			.element(screen.getByRole('textbox', { name: 'Recap' }))
			.toHaveValue('The party crossed the old bridge before dawn.');
		await expect
			.element(screen.getByText('Discarded local campaign-log edit.'))
			.not.toBeInTheDocument();
	});

	it('keeps private Chronicle edits and cancels a requested locale change', async () => {
		expect.hasAssertions();

		const applyLocale = vi.fn(async () => undefined);
		const privateEdit = 'Nadia keeps the moonlit key beneath the old bridge.';
		const screen = await render(SessionDraftCampaignLog, {
			...editableCampaignLogProps()
		});

		await enterChronicleEditMode(screen);
		await screen.getByRole('textbox', { name: 'Recap' }).fill(privateEdit);
		const localeChange = requestInterfaceLocaleChange('fr', applyLocale);

		await expect
			.element(screen.getByRole('alertdialog', { name: 'Change interface language?' }))
			.toBeVisible();
		await screen.getByRole('button', { name: 'Keep editing' }).click();

		expect(await localeChange).toBe(false);
		expect(applyLocale).not.toHaveBeenCalled();
		await expect.element(screen.getByRole('textbox', { name: 'Recap' })).toHaveValue(privateEdit);
	});

	it('discards private Chronicle edits only after explicit locale-change confirmation', async () => {
		expect.hasAssertions();

		const saveCampaignLogDraftRevision = vi.fn();
		const applyLocale = vi.fn(async () => undefined);
		const screen = await render(SessionDraftCampaignLog, {
			...editableCampaignLogProps({ saveCampaignLogDraftRevision })
		});

		await enterChronicleEditMode(screen);
		await screen.getByRole('textbox', { name: 'Recap' }).fill('Private edit to discard.');
		const localeChange = requestInterfaceLocaleChange('fr', applyLocale);

		await expect
			.element(screen.getByRole('button', { name: 'Discard edits and change language' }))
			.toBeVisible();
		await screen.getByRole('button', { name: 'Discard edits and change language' }).click();

		expect(await localeChange).toBe(true);
		expect(applyLocale).toHaveBeenCalledOnce();
		expect(saveCampaignLogDraftRevision).not.toHaveBeenCalled();
		await expect
			.element(screen.getByRole('textbox', { name: 'Recap' }))
			.toHaveValue('The party crossed the old bridge before dawn.');
	});

	it('saves private Chronicle edits before applying a requested locale change', async () => {
		expect.hasAssertions();

		const privateEdit = 'Éloïse confie la clé de lune à Maël.';
		const saveCampaignLogDraftRevision = vi.fn(
			async (input: unknown): Promise<SaveCampaignLogDraftRevisionRemoteResult> => {
				const { campaignLog: savedCampaignLog } = input as {
					campaignLog: RemoteDraftCampaignLog;
				};
				return {
					ok: true,
					draftRevision: draftRevision({
						revisionId: 'draft-campaign-log-revision-002',
						campaignLog: savedCampaignLog
					}),
					revisionHistory: [revisionMetadata({ revisionId: 'draft-campaign-log-revision-002' })]
				};
			}
		);
		const applyLocale = vi.fn(async () => undefined);
		const screen = await render(SessionDraftCampaignLog, {
			...editableCampaignLogProps({ saveCampaignLogDraftRevision })
		});

		await enterChronicleEditMode(screen);
		await screen.getByRole('textbox', { name: 'Recap' }).fill(privateEdit);
		const localeChange = requestInterfaceLocaleChange('fr', applyLocale);
		await screen.getByRole('button', { name: 'Save and continue' }).click();

		expect(await localeChange).toBe(true);
		expect(saveCampaignLogDraftRevision).toHaveBeenCalledOnce();
		expect(saveCampaignLogDraftRevision).toHaveBeenCalledWith(
			expect.objectContaining({
				campaignLog: expect.objectContaining({
					sections: expect.objectContaining({
						recap: expect.objectContaining({ description: privateEdit })
					})
				})
			})
		);
		expect(applyLocale).toHaveBeenCalledOnce();
	});

	it('keeps the locale-change dialog and private edits after a stale save', async () => {
		expect.hasAssertions();

		const privateEdit = 'Local correction kept after another member saved.';
		const saveCampaignLogDraftRevision = vi.fn(
			async (): Promise<SaveCampaignLogDraftRevisionRemoteResult> => ({
				ok: false,
				code: 'STALE_DRAFT_REVISION',
				latestRevision: revisionMetadata({
					revisionId: 'draft-campaign-log-revision-003',
					createdBy: 'person-other-member'
				})
			})
		);
		const applyLocale = vi.fn(async () => undefined);
		const screen = await render(SessionDraftCampaignLog, {
			...editableCampaignLogProps({ saveCampaignLogDraftRevision })
		});

		await enterChronicleEditMode(screen);
		await screen.getByRole('textbox', { name: 'Recap' }).fill(privateEdit);
		void requestInterfaceLocaleChange('fr', applyLocale);
		await screen.getByRole('button', { name: 'Save and continue' }).click();

		await expect
			.element(screen.getByRole('alertdialog', { name: 'Change interface language?' }))
			.toBeVisible();
		await expect
			.element(
				screen.getByText(
					'Your edits are still here. Resolve the save issue before changing language.'
				)
			)
			.toBeVisible();
		expect(applyLocale).not.toHaveBeenCalled();
		await expect.element(screen.getByRole('textbox', { name: 'Recap' })).toHaveValue(privateEdit);

		await screen.getByRole('button', { name: 'Keep editing' }).click();
	});

	it('preserves local campaign-log text after validation failure', async () => {
		expect.hasAssertions();

		const saveCampaignLogDraftRevision = vi.fn();
		const screen = await render(SessionDraftCampaignLog, {
			...editableCampaignLogProps({ saveCampaignLogDraftRevision })
		});

		await enterChronicleEditMode(screen);
		await screen.getByRole('textbox', { name: 'Recap' }).fill('   ');
		await screen.getByRole('button', { name: 'Save draft revision' }).click();

		expect(saveCampaignLogDraftRevision).not.toHaveBeenCalled();
		await expect.element(screen.getByText('Save failed. Recap cannot be blank.')).toBeVisible();
		await expect.element(screen.getByRole('textbox', { name: 'Recap' })).toHaveValue('   ');
	});

	it('shows stale conflict actions and newer latest metadata while preserving local text', async () => {
		expect.hasAssertions();

		const saveCampaignLogDraftRevision = vi.fn(
			async (): Promise<SaveCampaignLogDraftRevisionRemoteResult> => ({
				ok: false,
				code: 'STALE_DRAFT_REVISION',
				latestRevision: revisionMetadata({
					revisionId: 'draft-campaign-log-revision-003',
					origin: 'member_saved',
					createdBy: 'person-other-member',
					createdAt: '2026-06-14T16:00:00.000Z'
				})
			})
		);
		const screen = await render(SessionDraftCampaignLog, {
			...editableCampaignLogProps({ saveCampaignLogDraftRevision })
		});

		await enterChronicleEditMode(screen);
		await screen
			.getByRole('textbox', { name: 'Recap' })
			.fill('Local edit preserved after stale conflict.');
		await screen.getByRole('button', { name: 'Save draft revision' }).click();

		await expect
			.element(screen.getByRole('heading', { name: 'A newer saved draft exists.' }))
			.toBeVisible();
		await expect
			.element(screen.getByText('Your local text was not saved or discarded.'))
			.toBeVisible();
		await expect
			.element(screen.getByText(/Latest saved draft saved by a table member/))
			.toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Load latest saved draft' }))
			.toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Keep local text visible' }))
			.toBeVisible();
		await expect.element(screen.getByRole('button', { name: 'Discard local edits' })).toBeVisible();
		await expect
			.element(screen.getByRole('textbox', { name: 'Recap' }))
			.toHaveValue('Local edit preserved after stale conflict.');
		await expect
			.element(screen.getByRole('button', { name: 'Save draft revision' }))
			.toBeDisabled();
		await expect.element(screen.getByText(/overwrite/i)).not.toBeInTheDocument();
		await expect.element(screen.getByText(/merge/i)).not.toBeInTheDocument();
		await expect.element(screen.getByText(/compare/i)).not.toBeInTheDocument();
		await expect.element(screen.getByText(/restore/i)).not.toBeInTheDocument();
		await expect.element(screen.getByRole('button', { name: /publish/i })).not.toBeInTheDocument();
		await expect.element(screen.getByRole('button', { name: /approve/i })).not.toBeInTheDocument();
		expect(document.body.textContent ?? '').not.toContain('draft-campaign-log-revision-');
		expect(document.body.textContent ?? '').not.toContain('person-other-member');
	});

	it('loads the protected latest saved draft after a stale conflict', async () => {
		expect.hasAssertions();

		const readCampaignLogDraftRevision = vi
			.fn<() => Promise<ReadLatestCampaignLogDraftRevisionRemoteResult>>()
			.mockResolvedValueOnce({
				ok: true,
				draftRevision: draftRevision(),
				revisionHistory: [revisionMetadata()]
			})
			.mockResolvedValueOnce({
				ok: true,
				draftRevision: draftRevision({
					revisionId: 'draft-campaign-log-revision-003',
					origin: 'member_saved',
					createdBy: 'person-other-member',
					createdAt: '2026-06-14T16:00:00.000Z',
					campaignLog: campaignLog({
						updatedAt: '2026-06-14T16:00:00.000Z',
						sections: {
							...campaignLog().sections!,
							recap: {
								description: 'Newer saved draft from another member.'
							}
						}
					})
				}),
				revisionHistory: [
					revisionMetadata({
						revisionId: 'draft-campaign-log-revision-003',
						origin: 'member_saved',
						createdBy: 'person-other-member',
						createdAt: '2026-06-14T16:00:00.000Z'
					})
				]
			});
		const saveCampaignLogDraftRevision = vi.fn(
			async (): Promise<SaveCampaignLogDraftRevisionRemoteResult> => ({
				ok: false,
				code: 'STALE_DRAFT_REVISION',
				latestRevision: revisionMetadata({
					revisionId: 'draft-campaign-log-revision-003',
					origin: 'member_saved',
					createdBy: 'person-other-member',
					createdAt: '2026-06-14T16:00:00.000Z'
				})
			})
		);
		const screen = await render(SessionDraftCampaignLog, {
			...editableCampaignLogProps({
				readCampaignLogDraftRevision,
				saveCampaignLogDraftRevision
			})
		});

		await enterChronicleEditMode(screen);
		await screen.getByRole('textbox', { name: 'Recap' }).fill('Local stale text to replace.');
		await screen.getByRole('button', { name: 'Save draft revision' }).click();
		await screen.getByRole('button', { name: 'Load latest saved draft' }).click();

		expect(readCampaignLogDraftRevision).toHaveBeenCalledTimes(2);
		expect(saveCampaignLogDraftRevision).toHaveBeenCalledTimes(1);
		await expect
			.element(screen.getByRole('textbox', { name: 'Recap' }))
			.toHaveValue('Newer saved draft from another member.');
		await expect.element(screen.getByText('Local stale text to replace.')).not.toBeInTheDocument();
		await expect.element(screen.getByText('Editing latest saved draft.')).toBeVisible();
		await expect
			.element(screen.getByRole('heading', { name: 'A newer saved draft exists.' }))
			.not.toBeInTheDocument();
		expect(document.body.textContent ?? '').not.toContain('draft-campaign-log-revision-');
	});

	it('keeps local text visible after acknowledging a stale conflict', async () => {
		expect.hasAssertions();

		const readCampaignLogDraftRevision = vi.fn(
			async (): Promise<ReadLatestCampaignLogDraftRevisionRemoteResult> => ({
				ok: true,
				draftRevision: draftRevision(),
				revisionHistory: [revisionMetadata()]
			})
		);
		const saveCampaignLogDraftRevision = vi.fn(
			async (): Promise<SaveCampaignLogDraftRevisionRemoteResult> => ({
				ok: false,
				code: 'STALE_DRAFT_REVISION',
				latestRevision: revisionMetadata({
					revisionId: 'draft-campaign-log-revision-003',
					origin: 'member_saved',
					createdBy: 'person-other-member',
					createdAt: '2026-06-14T16:00:00.000Z'
				})
			})
		);
		const screen = await render(SessionDraftCampaignLog, {
			...editableCampaignLogProps({
				readCampaignLogDraftRevision,
				saveCampaignLogDraftRevision
			})
		});

		await enterChronicleEditMode(screen);
		await screen.getByRole('textbox', { name: 'Recap' }).fill('Local text to keep visible.');
		await screen.getByRole('button', { name: 'Save draft revision' }).click();
		await screen.getByRole('button', { name: 'Keep local text visible' }).click();

		expect(readCampaignLogDraftRevision).toHaveBeenCalledTimes(1);
		await expect
			.element(screen.getByRole('textbox', { name: 'Recap' }))
			.toHaveValue('Local text to keep visible.');
		await expect
			.element(
				screen.getByText('Keeping local text visible here. It is still not saved for the table.')
			)
			.toBeVisible();
	});

	it('discards local stale edits by loading the protected latest saved draft', async () => {
		expect.hasAssertions();

		const readCampaignLogDraftRevision = vi
			.fn<() => Promise<ReadLatestCampaignLogDraftRevisionRemoteResult>>()
			.mockResolvedValueOnce({
				ok: true,
				draftRevision: draftRevision(),
				revisionHistory: [revisionMetadata()]
			})
			.mockResolvedValueOnce({
				ok: true,
				draftRevision: draftRevision({
					revisionId: 'draft-campaign-log-revision-003',
					campaignLog: campaignLog({
						sections: {
							...campaignLog().sections!,
							recap: {
								description: 'Protected latest saved draft.'
							}
						}
					})
				}),
				revisionHistory: [
					revisionMetadata({
						revisionId: 'draft-campaign-log-revision-003',
						origin: 'member_saved',
						createdBy: 'person-other-member',
						createdAt: '2026-06-14T16:00:00.000Z'
					})
				]
			});
		const saveCampaignLogDraftRevision = vi.fn(
			async (): Promise<SaveCampaignLogDraftRevisionRemoteResult> => ({
				ok: false,
				code: 'STALE_DRAFT_REVISION',
				latestRevision: revisionMetadata({
					revisionId: 'draft-campaign-log-revision-003',
					origin: 'member_saved',
					createdBy: 'person-other-member',
					createdAt: '2026-06-14T16:00:00.000Z'
				})
			})
		);
		const screen = await render(SessionDraftCampaignLog, {
			...editableCampaignLogProps({
				readCampaignLogDraftRevision,
				saveCampaignLogDraftRevision
			})
		});

		await enterChronicleEditMode(screen);
		await screen.getByRole('textbox', { name: 'Recap' }).fill('Local stale text to discard.');
		await screen.getByRole('button', { name: 'Save draft revision' }).click();
		await screen.getByRole('button', { name: 'Discard local edits' }).click();

		expect(readCampaignLogDraftRevision).toHaveBeenCalledTimes(2);
		expect(saveCampaignLogDraftRevision).toHaveBeenCalledTimes(1);
		await expect
			.element(screen.getByRole('textbox', { name: 'Recap' }))
			.toHaveValue('Protected latest saved draft.');
		await expect.element(screen.getByText('Local stale text to discard.')).not.toBeInTheDocument();
	});

	it('renders generating state without speculative campaign-log content', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftCampaignLog, {
			campaignLog: null,
			processingStatus: status({
				status: 'generating_campaign_log',
				label: 'Generating Campaign Log'
			}),
			hasDraftTranscript: true
		});

		await expect.element(screen.getByText('Campaign log is not available yet.')).toBeVisible();
		await expect
			.element(
				screen.getByText('The draft transcript is ready. The campaign log is being prepared.')
			)
			.toBeVisible();
		await expect.element(screen.getByText('Return to the chapel')).not.toBeInTheDocument();
	});

	it('renders failed campaign-log generation without provider details or draft content', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftCampaignLog, {
			campaignLog: null,
			processingStatus: status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'campaign_log_generation',
				failedStepLabel: 'Campaign Log Generation'
			}),
			hasDraftTranscript: true
		});

		await expect
			.element(
				screen.getByText('Campaign-log generation failed. No draft campaign log is available.')
			)
			.toBeVisible();
		await expect
			.element(
				screen.getByText(
					'Retry campaign-log generation from the processing status panel. The existing draft transcript remains available below.'
				)
			)
			.toBeVisible();
		await expect.element(screen.getByText('provider')).not.toBeInTheDocument();
		await expect.element(screen.getByText('Return to the chapel')).not.toBeInTheDocument();
	});

	it('hides stale draft content when campaign-log generation is failed', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftCampaignLog, {
			campaignLog: campaignLog(),
			processingStatus: status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'campaign_log_generation',
				failedStepLabel: 'Campaign Log Generation'
			}),
			hasDraftTranscript: true
		});

		await expect
			.element(
				screen.getByText('Campaign-log generation failed. No draft campaign log is available.')
			)
			.toBeVisible();
		await expect.element(screen.getByText('Generated draft material')).not.toBeInTheDocument();
		await expect.element(screen.getByText('Return to the chapel')).not.toBeInTheDocument();
	});
});

function campaignLog(overrides: Partial<RemoteDraftCampaignLog> = {}): RemoteDraftCampaignLog {
	const sections = overrides.sections ?? {
		recap: {
			description: 'The party crossed the old bridge before dawn.',
			sourceReferences: [{ startOffsetSeconds: 0, endOffsetSeconds: 4 }]
		},
		keyEvents: [
			{
				title: 'Ravens above the road',
				description: 'The ravens circled while the party approached the bridge.',
				sourceReferences: [{ transcriptSegmentId: 'segment-001' }]
			}
		],
		npcsEncountered: [
			{
				name: 'Ireena',
				description: 'Helped the party interpret the warning.'
			}
		],
		locationsVisited: [
			{
				name: 'Old bridge',
				description: 'A crossing marked by worn pillar runes.'
			}
		],
		questUpdates: [
			{
				title: 'Find the relic',
				description: 'The runes pointed toward the chapel.'
			}
		],
		lootRewards: [],
		characterMoments: [
			{
				title: 'Nadia refused the bargain',
				description: 'Nadia chose not to trade the relic map.',
				involvedNames: ['Nadia']
			}
		],
		unresolvedQuestions: [
			{
				title: 'Raven warning',
				description: 'The sender of the warning remains unknown.'
			}
		],
		nextSessionHooks: [
			{
				title: 'Return to the chapel',
				description: 'Follow the rune clue before nightfall.'
			}
		]
	};

	return {
		title: 'The ambush at dawn',
		content: 'Generated draft material.',
		updatedAt: '2026-06-12T16:00:00.000Z',
		schemaVersion: 'campaign_log.v1',
		language: 'fr',
		sourceTranscriptReferenceId: 'transcript-draft-session-001',
		isOfficial: false,
		sections,
		uncertainties: [
			{
				description: 'The transcript does not identify who sent the raven warning.',
				confidence: 'low',
				sourceReferences: [{ startOffsetSeconds: 10, endOffsetSeconds: 16 }]
			}
		],
		...overrides
	};
}

function draftRevision(
	overrides: Partial<RemoteCampaignLogDraftRevision> = {}
): RemoteCampaignLogDraftRevision {
	return {
		...revisionMetadata(),
		campaignLog: campaignLog(),
		...overrides
	};
}

function revisionMetadata(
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

function editableCampaignLogProps(
	overrides: {
		readCampaignLogDraftRevision?: () => Promise<ReadLatestCampaignLogDraftRevisionRemoteResult>;
		saveCampaignLogDraftRevision?: (
			input: unknown
		) => Promise<SaveCampaignLogDraftRevisionRemoteResult>;
	} = {}
) {
	return {
		campaignId: 'campaign-m001',
		sessionId: 'session-001',
		campaignLog: campaignLog(),
		processingStatus: status({ status: 'ready_for_review', label: 'Ready for Review' }),
		hasDraftTranscript: true,
		readCampaignLogDraftRevision:
			overrides.readCampaignLogDraftRevision ??
			vi.fn(
				async (): Promise<ReadLatestCampaignLogDraftRevisionRemoteResult> => ({
					ok: true,
					draftRevision: draftRevision(),
					revisionHistory: [revisionMetadata()]
				})
			),
		saveCampaignLogDraftRevision:
			overrides.saveCampaignLogDraftRevision ??
			vi.fn(
				async (): Promise<SaveCampaignLogDraftRevisionRemoteResult> => ({
					ok: true,
					draftRevision: draftRevision(),
					revisionHistory: [revisionMetadata()]
				})
			)
	};
}

async function enterChronicleEditMode(
	screen: RenderResult<typeof SessionDraftCampaignLog>
): Promise<void> {
	await screen.getByRole('button', { name: 'Edit chronicle' }).click();
}

function status(
	overrides: Partial<RemoteCampaignSessionProcessingStatus>
): RemoteCampaignSessionProcessingStatus {
	return {
		status: 'ready_for_review',
		label: 'Ready for Review',
		updatedAt: '2026-06-12T16:30:00.000Z',
		...overrides
	};
}
