import { Buffer } from 'node:buffer';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

import { expect, test, type BrowserContext, type Page } from '@playwright/test';

const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56001';
const writeEvidence =
	process.env.US022_WRITE_EDITORIAL_SESSION_EVIDENCE === 'true' ||
	process.env.US022_WRITE_CHRONICLE_EVIDENCE === 'true';
const evidenceTheme = process.env.US022_EVIDENCE_THEME === 'dark' ? 'dark' : 'light';
const evidenceSubdir =
	process.env.US022_EVIDENCE_SUBDIR ?? `US022-T006D-editorial-ledger-session-${evidenceTheme}`;
const evidenceDir = path.join(process.cwd(), 'docs/work/M001-US-022/evidence', evidenceSubdir);
const editorialRunId = process.env.US022_EDITORIAL_RUN_ID ?? String(Date.now());

test.describe('Editorial Ledger session workspace product surface', () => {
	test.describe.configure({ mode: 'serial' });

	test.beforeEach(async ({ context }) => {
		await authenticateAs(context, 'person-member');
	});

	test('an invited member scans the campaign archive without decorative Dossier chrome', async ({
		page
	}) => {
		await page.setViewportSize({ width: 1440, height: 960 });
		await page.goto(`${appUrl}/campaigns/campaign-m001`);

		await expect(page.getByRole('heading', { name: 'The Ashen Coast' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Table chronicle' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'New session' })).toBeVisible();
		await expect(page.getByText("Adventurer's Dossier")).not.toBeVisible();
		const officialSessionRow = page
			.getByRole('listitem')
			.filter({ has: page.getByRole('link', { name: 'The Broken Bridge', exact: true }) });
		await expect(
			officialSessionRow.getByRole('link', { name: 'The Broken Bridge', exact: true })
		).toBeVisible();
		await expect(officialSessionRow.getByText(/^Official v\d+$/)).toBeVisible();
		await expect(officialSessionRow.getByText('No processing yet')).not.toBeVisible();
		await expectShellWithoutBackgroundImage(page);
		await captureEvidence(page, 'campaign-archive-desktop.png');

		await page.setViewportSize({ width: 390, height: 844 });
		await expect(page.getByRole('heading', { name: 'The Ashen Coast' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'The Broken Bridge', exact: true })).toBeVisible();
		await captureEvidence(page, 'campaign-archive-mobile.png');
	});

	test('a review-ready session separates Chronicle, Evidence, History, and Overview', async ({
		context,
		page
	}) => {
		test.setTimeout(120_000);
		await authenticateAs(context, editorialActorId('workspace'));
		await page.setViewportSize({ width: 1440, height: 960 });
		const sessionUrl = await createCampaignSessionForEvidence(page, {
			campaignTitle: 'The Lantern March',
			sessionTitle: 'The Bell Below'
		});
		await completeFakeUpload(page, 'editorial-workspace-evidence.webm');
		await page.getByRole('tab', { name: 'Chronicle' }).click();

		const chronicleTab = page.getByRole('tab', { name: 'Chronicle' });
		await expect(chronicleTab).toHaveAttribute('aria-selected', 'true');
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Edit chronicle' })).toBeVisible();
		await expect(page.locator('[data-chronicle-section-index]')).toHaveCount(9);
		await expectLoadedEditorialFonts(page);
		await expect(page.getByRole('textbox', { name: 'Recap' })).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft transcript' })).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Version history' })).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Processing status' })).not.toBeVisible();
		await chronicleTab.focus();
		await chronicleTab.press('ArrowRight');
		await expect(page.getByRole('tab', { name: 'Evidence' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await page.getByRole('tab', { name: 'Chronicle' }).click();
		await captureEvidence(page, 'session-chronicle-desktop.png');

		await page.getByRole('tab', { name: 'Evidence' }).click();
		await expect(page.getByRole('heading', { name: 'Draft transcript' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
		await captureEvidence(page, 'session-evidence-desktop.png');

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(sessionUrl);
		await page.getByRole('tab', { name: 'Chronicle' }).click();
		await expect(page.getByRole('tab', { name: 'Chronicle' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft transcript' })).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Version history' })).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Processing status' })).not.toBeVisible();
		await captureEvidence(page, 'session-chronicle-mobile.png');

		await page.getByRole('button', { name: 'Key events' }).click();
		await expect(page.getByRole('button', { name: 'Key events' })).toHaveAttribute(
			'aria-expanded',
			'true'
		);
		await expect(page.getByRole('button', { name: 'Recap' })).toHaveAttribute(
			'aria-expanded',
			'false'
		);
		await captureEvidence(page, 'session-chronicle-key-events-mobile.png', { fullPage: false });

		await page.getByRole('button', { name: 'Edit chronicle' }).click();
		const keyEventEditor = page.getByRole('textbox', {
			name: 'Key events item 1 description'
		});
		await expect(keyEventEditor).toBeVisible();
		await keyEventEditor.fill('The party crossed the old bridge before dawn. Review note.');
		const mobileActions = page.getByRole('group', { name: 'Mobile chronicle actions' });
		await expect(mobileActions.getByRole('button', { name: 'Save section changes' })).toBeEnabled();
		await captureEvidence(page, 'session-chronicle-edit-mobile.png', { fullPage: false });
		await mobileActions.getByRole('button', { name: 'Discard section changes' }).click();
		await mobileActions.getByRole('button', { name: 'Finish section editing' }).click();

		await page.getByRole('tab', { name: 'Evidence' }).click();
		await expect(page.getByRole('heading', { name: 'Draft transcript' })).toBeVisible();
		await captureEvidence(page, 'session-evidence-mobile.png');

		await page.getByRole('tab', { name: 'Chronicle' }).click();
		const publication = page.locator('[aria-labelledby="session-publication-heading"]');
		await publication.getByRole('button', { name: 'Publish latest saved draft' }).click();
		await expect(
			publication.getByRole('heading', { name: 'Publish official session record?' })
		).toBeVisible();
		await publication.getByRole('button', { name: /Publish version \d+/ }).click();
		await expect(
			publication.getByRole('heading', { name: /Official version \d+ published\./ })
		).toBeVisible();

		await page.setViewportSize({ width: 1440, height: 960 });
		await page.goto(sessionUrl);
		await expect(
			page.getByRole('region', { name: 'Official session record', exact: true })
		).toBeVisible();
		await expect(page.locator('[data-official-chronicle-section-index]')).toHaveCount(9);
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
		await expect(
			page.getByRole('button', { name: 'Publish latest saved draft' })
		).not.toBeVisible();
		await captureEvidence(page, 'official-chronicle-desktop.png');
		await page.getByRole('tab', { name: 'History' }).click();
		await expect(page.getByRole('tab', { name: 'History' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect(page.getByRole('heading', { name: 'Version history' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Start correction draft' })).toBeVisible();
		await expect(page.getByText('v1 current official')).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft transcript' })).not.toBeVisible();
		await captureEvidence(page, 'session-history-desktop.png');

		await page.getByRole('tab', { name: 'Overview' }).click();
		await expect(page.getByRole('heading', { name: 'Processing status' })).toBeVisible();
		await expect(page.getByText('Session controls', { exact: true })).toBeVisible();
		await expect(
			page.getByRole('heading', { name: 'Published record deletion deferred' })
		).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
		await captureEvidence(page, 'session-overview-desktop.png');

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(sessionUrl);
		await page.getByRole('tab', { name: 'Chronicle' }).click();
		await expect(
			page.getByRole('region', { name: 'Official session record', exact: true })
		).toBeVisible();
		await expect(page.locator('[data-official-chronicle-section-index]')).toHaveCount(9);
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
		await captureEvidence(page, 'official-chronicle-mobile.png');
		await page.getByRole('tab', { name: 'History' }).click();
		await expect(page.getByRole('heading', { name: 'Version history' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Start correction draft' })).toBeVisible();
		await captureEvidence(page, 'session-history-mobile.png');

		await page.getByRole('tab', { name: 'Overview' }).click();
		await expect(page.getByRole('heading', { name: 'Processing status' })).toBeVisible();
		await page.getByText('Session controls', { exact: true }).click();
		const deletionWarning = page.getByRole('heading', {
			name: 'Published record deletion deferred'
		});
		await expect(deletionWarning).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
		await deletionWarning.scrollIntoViewIfNeeded();
		await captureEvidence(page, 'session-overview-warning-mobile.png', { fullPage: false });
	});

	test('a processing-first session defaults to Overview and keeps review modes secondary', async ({
		context,
		page
	}) => {
		test.setTimeout(60_000);
		await page.setViewportSize({ width: 390, height: 844 });

		if (writeEvidence) {
			await page.goto(
				`${appUrl}/campaigns/campaign-m001/sessions/session-processing-campaign-log-delete`
			);
			await expect(page.getByRole('tab', { name: 'Overview' })).toHaveAttribute(
				'aria-selected',
				'true'
			);
			const status = page.getByRole('region', { name: 'Processing status' });
			await expect(status.getByText('Generating Campaign Log', { exact: true })).toBeVisible();
			await expect(status.getByText('Saved processing step')).toBeVisible();
			await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
			await expect(page.getByRole('heading', { name: 'Draft transcript' })).not.toBeVisible();
			await captureEvidence(page, 'processing-overview-mobile.png', { fullPage: false });
			return;
		}

		await authenticateAs(context, editorialActorId('processing-overview'));
		const sessionUrl = await createCampaignSessionForEvidence(page, {
			campaignTitle: 'Ravenwatch',
			sessionTitle: 'Bells Beneath Ravenwatch'
		});
		await completeFakeUpload(page, 'editorial-overview-fail-transcription.webm');
		await page.goto(sessionUrl);

		await expect(page.getByRole('tab', { name: 'Overview' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		const status = page.getByRole('region', { name: 'Processing status' });
		await expect(status.getByText('Failed', { exact: true })).toBeVisible();
		await expect(status.getByText('Recovery guardrail')).toBeVisible();
		await expect(status.getByRole('button', { name: 'Retry transcription' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft transcript' })).not.toBeVisible();
		await expectNoHorizontalOverflow(page);
		await expectNoPrivateRuntimeLeak(page);
	});

	test('a new session renders capture, accepted upload, processing, and deleted-unavailable states', async ({
		context,
		page
	}) => {
		test.setTimeout(60_000);
		await authenticateAs(context, `person-editorial-capture-${editorialRunId}`);
		await page.setViewportSize({ width: 390, height: 844 });

		const sessionUrl = await createCampaignSessionForEvidence(page, {
			campaignTitle: 'Moonlit Vale',
			sessionTitle: 'The Road to Duskmere'
		});
		await expect(page.getByRole('tab', { name: 'Overview' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect(page.getByRole('heading', { name: 'Session audio upload' })).toBeVisible();
		await captureEvidence(page, 'capture-upload-ready-mobile.png', { fullPage: false });

		await completeFakeUpload(page, 'road-to-duskmere.webm');

		await page.goto(sessionUrl);
		await page.getByRole('tab', { name: 'Overview' }).click();
		const status = page.getByRole('region', { name: 'Processing status' });
		await expect(status).toBeVisible();
		await captureEvidence(page, 'capture-accepted-processing-mobile.png', { fullPage: false });

		const replaceRetainedAudio = page.getByText('Replace retained audio', { exact: true });
		if (await replaceRetainedAudio.isVisible()) {
			await replaceRetainedAudio.click();
		}
		const uploadAccepted = page.getByText('Upload accepted');
		await expect(uploadAccepted).toBeVisible();
		await expect(page.getByText('road-to-duskmere.webm')).toBeVisible();
		await expect(page.getByLabel('Session audio file')).not.toBeVisible();
		await expect(page.getByRole('button', { name: 'Start upload' })).not.toBeVisible();
		await expect(page.getByRole('button', { name: 'Choose replacement recording' })).toBeVisible();
		await uploadAccepted.scrollIntoViewIfNeeded();
		await captureEvidence(page, 'capture-upload-accepted-mobile.png', { fullPage: false });

		const sessionControls = page.getByText('Session controls', { exact: true });
		await sessionControls.click();
		const deleteAction = page.getByRole('button', {
			name: /^Delete (?:unpublished|in-progress) draft$/
		});
		await expect(deleteAction).toBeVisible();
		await deleteAction.click();
		await page
			.getByRole('button', { name: /^(?:Confirm deletion|Delete in-progress draft)$/ })
			.click();
		await expect(page.getByText(/Unpublished draft deleted\.|Session unavailable/)).toBeVisible();

		await page.goto(sessionUrl);
		await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
		await captureEvidence(page, 'deleted-session-unavailable-mobile.png', { fullPage: false });
	});

	test('a retryable campaign-log failure keeps the failed step and recovery action visible', async ({
		context,
		page
	}) => {
		test.setTimeout(60_000);
		await authenticateAs(context, `person-editorial-retry-${editorialRunId}`);
		await page.setViewportSize({ width: 390, height: 844 });

		const sessionUrl = await createCampaignSessionForEvidence(page, {
			campaignTitle: 'Blackwater',
			sessionTitle: 'The Chapel at Low Tide'
		});
		await completeFakeUpload(page, 'us008-fail-campaign-log.webm');
		await page.goto(sessionUrl);
		await page.getByRole('tab', { name: 'Overview' }).click();

		const status = page.getByRole('region', { name: 'Processing status' });
		await expect(status.getByText('Failed', { exact: true })).toBeVisible();
		await expect(
			status.getByText('Failed step remains visible until retry succeeds.')
		).toBeVisible();
		await expect(
			status.getByRole('button', { name: 'Retry campaign-log generation' })
		).toBeVisible();
		await expect(
			page.getByText('Processing is building the draft campaign record.')
		).not.toBeVisible();
		await captureEvidence(page, 'processing-retryable-failure-mobile.png', { fullPage: false });
	});

	test('two member contexts surface a stale-save conflict beside the protected draft action', async ({
		browser,
		context,
		page
	}) => {
		test.setTimeout(60_000);
		const staleActorId = editorialActorId('stale-conflict');
		await authenticateAs(context, staleActorId);
		await page.setViewportSize({ width: 390, height: 844 });
		const sessionUrl = await createCampaignSessionForEvidence(page, {
			campaignTitle: 'Emberfall',
			sessionTitle: 'The Oath at Cinder Gate'
		});
		await completeFakeUpload(page, 'editorial-conflict-evidence.webm');
		await page.goto(sessionUrl);
		await page.getByRole('tab', { name: 'Chronicle' }).click();
		const localChronicle = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
		await localChronicle.getByRole('button', { name: 'Edit chronicle' }).click();
		await localChronicle
			.getByRole('textbox', { name: 'Recap' })
			.fill('Local editorial draft retained after a conflict.');

		const otherContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
		try {
			await authenticateAs(otherContext, staleActorId);
			const otherPage = await otherContext.newPage();
			await otherPage.goto(sessionUrl);
			await otherPage.getByRole('tab', { name: 'Chronicle' }).click();
			const otherChronicle = otherPage.locator('[aria-labelledby="draft-campaign-log-heading"]');
			await otherChronicle.getByRole('button', { name: 'Edit chronicle' }).click();
			await otherChronicle
				.getByRole('textbox', { name: 'Recap' })
				.fill('Newer protected editorial draft from another member.');
			await otherChronicle
				.getByRole('group', { name: 'Mobile chronicle actions' })
				.getByRole('button', { name: 'Save section changes' })
				.click();
			await expect(otherChronicle.getByText('Draft revision saved.')).toBeVisible();

			await localChronicle
				.getByRole('group', { name: 'Mobile chronicle actions' })
				.getByRole('button', { name: 'Save section changes' })
				.click();
			const conflictHeading = localChronicle.getByRole('heading', {
				name: 'A newer saved draft exists.'
			});
			await expect(conflictHeading).toBeVisible();
			await expect(
				localChronicle.getByText('Your local text was not saved or discarded.')
			).toBeVisible();
			await conflictHeading.scrollIntoViewIfNeeded();
			await captureEvidence(page, 'chronicle-stale-conflict-mobile.png', { fullPage: false });
		} finally {
			await otherContext.close();
		}
	});

	test('an invited member sees a correction draft become the next corrected official version', async ({
		context,
		page
	}) => {
		test.setTimeout(90_000);
		await authenticateAs(context, editorialActorId('corrected-publication'));
		await page.setViewportSize({ width: 390, height: 844 });
		await createCampaignSessionForEvidence(page, {
			campaignTitle: 'Silverkeep',
			sessionTitle: 'The Masquerade at Silverkeep'
		});
		await completeFakeUpload(page, 'editorial-correction-evidence.webm');
		await page.getByRole('tab', { name: 'Chronicle' }).click();
		const initialPublication = page.locator('[aria-labelledby="session-publication-heading"]');
		await initialPublication.getByRole('button', { name: 'Publish latest saved draft' }).click();
		await expect(
			initialPublication.getByRole('heading', { name: 'Publish official session record?' })
		).toBeVisible();
		await initialPublication.getByRole('button', { name: /Publish version \d+/ }).click();
		await expect(
			initialPublication.getByRole('heading', { name: /Official version \d+ published\./ })
		).toBeVisible();

		await page.getByRole('tab', { name: 'History' }).click();

		const correctionPanel = page.locator('[aria-labelledby="session-correction-draft-heading"]');
		await correctionPanel.getByRole('button', { name: 'Start correction draft' }).click();
		await expect(
			correctionPanel.getByRole('heading', {
				name: /Start correction draft from official v\d+\?/
			})
		).toBeVisible();
		await correctionPanel.getByRole('button', { name: /Start correction draft from v\d+/ }).click();

		await expect(page.getByRole('tab', { name: 'Chronicle' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		const correctionDraft = page.locator('[aria-labelledby="correction-draft-heading"]');
		const correctionHeading = correctionDraft.getByRole('heading', {
			name: 'Correction draft',
			exact: true
		});
		await expect(correctionHeading).toBeVisible();
		await correctionHeading.scrollIntoViewIfNeeded();
		await captureEvidence(page, 'correction-draft-mobile.png', { fullPage: false });

		await correctionDraft.getByRole('button', { name: 'Edit chronicle' }).click();
		const correctedText = 'The corrected chronicle preserves the table account.';
		await correctionDraft.getByRole('textbox', { name: 'Recap' }).fill(correctedText);
		await correctionDraft
			.getByRole('group', { name: 'Mobile chronicle actions' })
			.getByRole('button', { name: 'Save section changes' })
			.click();
		await expect(correctionDraft.getByText('Draft revision saved.')).toBeVisible();

		const publication = page.locator('[aria-labelledby="session-corrected-publication-heading"]');
		await publication.getByRole('button', { name: 'Publish corrected version' }).click();
		await expect(
			publication.getByRole('heading', { name: 'Publish corrected version?' })
		).toBeVisible();
		await publication.getByRole('button', { name: /Publish corrected version v\d+/ }).click();
		await expect(
			publication.getByRole('heading', { name: /Corrected version \d+ published\./ })
		).toBeVisible();

		const officialRecord = page.getByRole('region', {
			name: 'Official session record',
			exact: true
		});
		await expect(officialRecord.getByText(correctedText)).toBeVisible();
		await expect(officialRecord.locator('[data-official-chronicle-section-index]')).toHaveCount(9);
		await officialRecord
			.getByRole('heading', { name: 'Official session record', exact: true })
			.first()
			.evaluate((element) => element.scrollIntoView({ block: 'start' }));
		await captureEvidence(page, 'corrected-official-mobile.png', { fullPage: false });
		const correctedSuccess = publication.getByText('Official record updated');
		await correctedSuccess.evaluate((element) => element.scrollIntoView({ block: 'start' }));
		await captureEvidence(page, 'corrected-publication-success-mobile.png', {
			fullPage: false
		});
	});

	test('rare recovery, deletion, and denied states keep one safe action and conceal private context', async ({
		browser,
		context,
		page
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-retry-unavailable`);

		const retryStatus = page.getByRole('region', { name: 'Processing status' });
		await expect(retryStatus.getByText('Failed', { exact: true })).toBeVisible();
		await retryStatus.getByRole('button', { name: 'Retry transcription' }).click();
		await expect(
			retryStatus.getByText(
				'Retry cannot start because the retained raw audio is no longer available.'
			)
		).toBeVisible();
		await expect(retryStatus.getByText('Re-upload required')).toBeVisible();
		await expect(
			retryStatus.getByText(
				'Choose the session recording below and upload it again to restart processing.'
			)
		).toBeVisible();
		await expect(retryStatus.getByText(/No re-upload is needed\./)).not.toBeVisible();
		await captureEvidence(page, 'processing-retry-unavailable-mobile.png');

		await authenticateAs(context, editorialActorId('private-controls'));
		const privateSessionTitle = 'Whispers Under Gloamwood';
		const privateSessionUrl = await createCampaignSessionForEvidence(page, {
			campaignTitle: 'Gloamwood',
			sessionTitle: privateSessionTitle
		});
		await page.getByRole('tab', { name: 'Overview' }).click();
		const sessionControls = page.getByText('Session controls', { exact: true });
		await expect(sessionControls).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Delete unpublished draft' })).not.toBeVisible();
		await captureEvidence(page, 'unpublished-session-controls-mobile.png', { fullPage: false });
		await sessionControls.click();
		const deleteHeading = page.getByRole('heading', { name: 'Delete unpublished draft' });
		await expect(deleteHeading).toBeVisible();
		await deleteHeading.evaluate((element) => element.scrollIntoView({ block: 'start' }));
		await captureEvidence(page, 'unpublished-deletion-disclosed-mobile.png', {
			fullPage: false
		});

		await authenticateAs(context, 'person-non-member');
		await page.goto(privateSessionUrl);
		await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
		await expect(page.getByText(privateSessionTitle)).not.toBeVisible();
		await captureEvidence(page, 'non-member-denial-mobile.png', { fullPage: false });

		const unauthenticatedContext = await browser.newContext({
			viewport: { width: 390, height: 844 }
		});
		try {
			await applyEvidenceTheme(unauthenticatedContext);
			const unauthenticatedPage = await unauthenticatedContext.newPage();
			await unauthenticatedPage.goto(privateSessionUrl);
			await expect(
				unauthenticatedPage.getByRole('heading', { name: 'Session unavailable' })
			).toBeVisible();
			await expect(unauthenticatedPage.getByText(privateSessionTitle)).not.toBeVisible();
			await captureEvidence(unauthenticatedPage, 'unauthenticated-denial-mobile.png', {
				fullPage: false
			});
		} finally {
			await unauthenticatedContext.close();
		}
	});
});

function editorialActorId(flow: string) {
	return `person-editorial-${flow}-${editorialRunId}`;
}

async function authenticateAs(context: BrowserContext, personId: string) {
	await context.clearCookies();
	await applyEvidenceTheme(context);
	await context.addCookies([
		{
			name: 'mementos_person_id',
			value: personId,
			url: appUrl
		}
	]);
}

async function applyEvidenceTheme(context: BrowserContext) {
	await context.addInitScript((theme) => {
		window.localStorage.setItem('mementos-theme-mode', theme);
		document.documentElement.classList.toggle('dark', theme === 'dark');
		document.documentElement.dataset.theme = theme;
	}, evidenceTheme);
}

async function createCampaignSessionForEvidence(
	page: Page,
	input: { campaignTitle: string; sessionTitle: string }
) {
	await page.goto(appUrl);
	await expect(page.getByRole('heading', { name: 'Start a campaign record' })).toBeVisible();

	await page.getByLabel('Campaign name').fill(input.campaignTitle);
	await page.getByRole('button', { name: 'Create campaign' }).click();
	await expect(page).toHaveURL(/\/campaigns\/campaign-local-\d+$/);
	await expect(page.getByText(input.campaignTitle, { exact: true })).toBeVisible();

	await page.getByLabel('Session title').fill(input.sessionTitle);
	await page.getByRole('button', { name: 'Create session' }).click();
	await expect(page).toHaveURL(/\/campaigns\/campaign-local-\d+\/sessions\/session-local-\d+$/);
	await expect(page.getByRole('heading', { name: input.sessionTitle })).toBeVisible();

	return page.url();
}

async function completeFakeUpload(page: Page, fileName: string) {
	await page.getByLabel('Session audio file').setInputFiles({
		name: fileName,
		mimeType: 'audio/webm',
		buffer: Buffer.alloc(1024 * 1024)
	});
	await page.getByRole('button', { name: 'Start upload' }).click();
	await expect(page.getByText('Upload accepted')).toBeVisible();
	await expect(page.getByText(fileName)).toBeVisible();
}

async function captureEvidence(page: Page, fileName: string, options: { fullPage?: boolean } = {}) {
	await expectNoHorizontalOverflow(page);
	await expectNoPrivateRuntimeLeak(page);

	if (!writeEvidence) {
		return;
	}

	await mkdir(evidenceDir, { recursive: true });
	await page.screenshot({
		animations: 'disabled',
		caret: 'hide',
		fullPage: options.fullPage ?? true,
		path: path.join(evidenceDir, fileName)
	});
}

async function expectLoadedEditorialFonts(page: Page) {
	await expect
		.poll(async () => {
			return page.evaluate(async () => {
				await document.fonts.ready;
				return {
					ui: document.fonts.check('16px "Public Sans Variable"'),
					record: document.fonts.check('24px "Newsreader Variable"')
				};
			});
		})
		.toEqual({ ui: true, record: true });

	const roles = await page.evaluate(() => {
		const body = getComputedStyle(document.body).fontFamily;
		const primaryHeading = document.querySelector<HTMLElement>('h1');
		return {
			body,
			primaryHeading: primaryHeading === null ? '' : getComputedStyle(primaryHeading).fontFamily,
			externalFonts: performance
				.getEntriesByType('resource')
				.map((entry) => entry.name)
				.filter((name) => /fonts\.(googleapis|gstatic)\.com/.test(name))
		};
	});

	expect(roles.body).toContain('Public Sans');
	expect(roles.primaryHeading).toContain('Newsreader');
	expect(roles.externalFonts).toEqual([]);
}

async function expectShellWithoutBackgroundImage(page: Page) {
	const backgroundImage = await page.getByRole('main').evaluate((element) => {
		return getComputedStyle(element).backgroundImage;
	});
	expect(backgroundImage).toBe('none');
}

async function expectNoHorizontalOverflow(page: Page) {
	const hasNoHorizontalOverflow = await page.evaluate(
		() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
	);
	expect(hasNoHorizontalOverflow).toBe(true);
}

async function expectNoPrivateRuntimeLeak(page: Page) {
	await expect(page.locator('body')).not.toContainText('private/raw-audio');
	await expect(page.locator('body')).not.toContainText('storageKey');
	await expect(page.locator('body')).not.toContainText('downloadUrl');
	await expect(page.locator('body')).not.toContainText('providerCorrelationId');
	await expect(page.locator('body')).not.toContainText('MISTRAL_API_KEY');
	await expect(page.locator('body')).not.toContainText('BETTER_AUTH_SECRET');
	await expect(page.locator('a[href*="raw-audio"]')).toHaveCount(0);
	await expect(page.locator('a[href*="upload-token"]')).toHaveCount(0);
}
