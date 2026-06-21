import { Buffer } from 'node:buffer';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';

const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56001';
const writeEvidence = process.env.US022_WRITE_BASELINE_EVIDENCE === 'true';
const evidenceSubdir = process.env.US022_EVIDENCE_SUBDIR ?? 'US022-T001-baseline';
const evidenceTheme = process.env.US022_EVIDENCE_THEME === 'dark' ? 'dark' : 'light';
const baselineRunId = process.env.US022_BASELINE_RUN_ID ?? String(Date.now());
const evidenceDir = path.join(process.cwd(), 'docs/work/M001-US-022/evidence', evidenceSubdir);

test.describe('Campaign workspace UX hardening baseline evidence', () => {
	test.describe.configure({ mode: 'serial' });

	test('captures first-run campaign and capture baseline states on desktop and mobile', async ({
		browser
	}) => {
		await exerciseStartAndCaptureBaseline(browser, {
			evidencePrefix: 'desktop',
			personId: `person-us022-entry-desktop-${baselineRunId}`,
			viewport: { width: 1280, height: 900 }
		});
		await exerciseStartAndCaptureBaseline(browser, {
			evidencePrefix: 'mobile',
			personId: `person-us022-entry-mobile-${baselineRunId}`,
			viewport: { width: 390, height: 844 }
		});
	});

	test('captures campaign ledger and long review workspace baseline states', async ({
		context,
		page
	}) => {
		test.setTimeout(90_000);

		await authenticateAs(context, 'person-member');

		await page.setViewportSize({ width: 1280, height: 900 });
		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		await expect(page.getByRole('heading', { name: 'Campaign Record' })).toBeVisible();
		await expect(page.getByRole('link', { name: /Session 1/ })).toBeVisible();
		await captureEvidence(page, 'campaign-ledger-desktop.png');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await expect(page.getByRole('heading', { name: 'Session 1' })).toBeVisible();
		const desktopCampaignLog = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
		const desktopTranscript = page.locator('[aria-labelledby="draft-transcript-heading"]');
		await expect(desktopCampaignLog.getByText('Draft, not official')).toBeVisible();
		await expect(
			desktopTranscript.getByRole('searchbox', { name: 'Search transcript' })
		).toBeVisible();
		await expectCampaignLogBeforeTranscript(desktopCampaignLog, desktopTranscript);
		await captureEvidence(page, 'session-review-desktop.png');

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		await expect(page.getByRole('heading', { name: 'Campaign Record' })).toBeVisible();
		await captureEvidence(page, 'campaign-ledger-mobile.png');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		const mobileCampaignLog = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
		const mobileTranscript = page.locator('[aria-labelledby="draft-transcript-heading"]');
		await expect(mobileCampaignLog.getByText('Draft, not official')).toBeVisible();
		await expect(
			mobileTranscript.getByRole('searchbox', { name: 'Search transcript' })
		).toBeVisible();
		await expect(
			mobileTranscript.getByText(
				'Transcript evidence supports campaign-log review; it is not the official session record.'
			)
		).toBeVisible();
		await expect(mobileTranscript.getByText('Show full transcript evidence')).toBeVisible();
		await expect(page.locator('body')).not.toContainText('draft-campaign-log-revision-');
		await expect(page.locator('body')).not.toContainText('draft-transcript-snapshot-');
		await expectCampaignLogBeforeTranscript(mobileCampaignLog, mobileTranscript);
		await captureEvidence(page, 'session-review-mobile.png');

		await mobileTranscript.getByText('Show full transcript evidence').click();
		await expect(
			mobileTranscript.getByText(
				'The table agrees to review the draft campaign log before publishing.'
			)
		).toBeVisible();
		await captureEvidence(page, 'review-transcript-expanded-mobile.png', { fullPage: false });

		await mobileTranscript.getByRole('searchbox', { name: 'Search transcript' }).fill('silver key');
		await mobileTranscript.getByRole('button', { name: 'Search transcript' }).click();
		await expect(mobileTranscript.getByText('No matches for silver key.')).toBeVisible();
		await captureEvidence(page, 'review-transcript-search-empty-mobile.png', { fullPage: false });

		const unsavedDraftText = `Unsaved T005 review evidence ${baselineRunId}.`;
		await mobileCampaignLog.getByRole('textbox', { name: 'Recap' }).fill(unsavedDraftText);
		await expect(
			mobileCampaignLog.getByText('Unsaved changes are only visible to you until saved.')
		).toBeVisible();
		await captureEvidence(page, 'review-unsaved-draft-mobile.png', { fullPage: false });

		await mobileCampaignLog.getByRole('button', { name: 'Save draft revision' }).click();
		await expect(mobileCampaignLog.getByText('Draft revision saved.')).toBeVisible();
		await captureEvidence(page, 'review-saved-draft-mobile.png', { fullPage: false });
	});

	test('captures campaign-log stale-save conflict review state', async ({
		browser,
		context,
		page
	}) => {
		test.setTimeout(60_000);

		await authenticateAs(context, 'person-member');
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		const mobileCampaignLog = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
		await expect(mobileCampaignLog.getByText('Editing latest saved draft.')).toBeVisible();
		await mobileCampaignLog
			.getByRole('textbox', { name: 'Recap' })
			.fill(`Local stale T005 draft ${baselineRunId}.`);

		const otherContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
		await authenticateAs(otherContext, 'person-guardrail');
		const otherPage = await otherContext.newPage();
		await otherPage.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		const otherCampaignLog = otherPage.locator('[aria-labelledby="draft-campaign-log-heading"]');
		await otherCampaignLog
			.getByRole('textbox', { name: 'Recap' })
			.fill(`Newer T005 saved draft ${baselineRunId}.`);
		await otherCampaignLog.getByRole('button', { name: 'Save draft revision' }).click();
		await expect(otherCampaignLog.getByText('Draft revision saved.')).toBeVisible();

		await mobileCampaignLog.getByRole('button', { name: 'Save draft revision' }).click();
		await expect(
			mobileCampaignLog.getByRole('heading', { name: 'A newer saved draft exists.' })
		).toBeVisible();
		await expect(
			mobileCampaignLog.getByText(/Latest saved draft saved by a table member/)
		).toBeVisible();
		await captureEvidence(page, 'review-stale-conflict-mobile.png', { fullPage: false });
	});

	test('captures processing recovery, deletion, and access-denied baseline states', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-processing-delete`);
		await expect(page.getByRole('heading', { name: 'Processing deletion draft' })).toBeVisible();
		let statusRegion = page.getByRole('region', { name: 'Processing status' });
		await expect(statusRegion.getByText('Transcribing', { exact: true })).toBeVisible();
		await expect(statusRegion.getByText('Saved processing step')).toBeVisible();
		await captureEvidence(page, 'processing-transcribing-mobile.png');

		await page.goto(
			`${appUrl}/campaigns/campaign-m001/sessions/session-processing-campaign-log-delete`
		);
		await expect(
			page.getByRole('heading', { name: 'Campaign-log processing deletion draft' })
		).toBeVisible();
		statusRegion = page.getByRole('region', { name: 'Processing status' });
		await expect(statusRegion.getByText('Generating Campaign Log', { exact: true })).toBeVisible();
		await expect(statusRegion.getByText('Saved processing step')).toBeVisible();
		await captureEvidence(page, 'processing-generating-mobile.png');

		await authenticateAs(context, `person-us022-retry-${baselineRunId}`);

		const retrySessionUrl = await createCampaignSessionForEvidence(page, {
			campaignTitle: 'Retry Evidence Campaign',
			sessionTitle: 'Retry evidence session'
		});
		await completeFakeUpload(page, 'us008-fail-campaign-log.webm');
		await page.goto(retrySessionUrl);

		statusRegion = page.getByRole('region', { name: 'Processing status' });
		await expect(statusRegion.getByText('Failed', { exact: true })).toBeVisible();
		await expect(
			statusRegion.getByText('Failed step remains visible until retry succeeds.')
		).toBeVisible();
		await expect(
			statusRegion.getByRole('button', { name: 'Retry campaign-log generation' })
		).toBeVisible();
		await captureEvidence(page, 'processing-retry-mobile.png');
		await statusRegion.getByRole('button', { name: 'Retry campaign-log generation' }).click();
		await expect(statusRegion.getByText('Ready for Review', { exact: true })).toBeVisible();
		await expect(statusRegion.getByText('Review gate')).toBeVisible();
		await captureEvidence(page, 'processing-ready-review-mobile.png');

		await authenticateAs(context, 'person-member');
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-retry-unavailable`);
		await expect(page.getByRole('heading', { name: 'Retry unavailable evidence' })).toBeVisible();
		statusRegion = page.getByRole('region', { name: 'Processing status' });
		await expect(statusRegion.getByText('Failed', { exact: true })).toBeVisible();
		await statusRegion.getByRole('button', { name: 'Retry transcription' }).click();
		await expect(
			statusRegion.getByText(
				'Retry cannot start because the retained raw audio is no longer available.'
			)
		).toBeVisible();
		await expect(
			statusRegion.getByText('Failed step remains visible until retry succeeds.')
		).toBeVisible();
		await expect(
			statusRegion.getByRole('button', { name: 'Retry transcription' })
		).not.toBeVisible();
		await captureEvidence(page, 'processing-retry-unavailable-mobile.png');

		await authenticateAs(context, 'person-member');
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-unpublished`);
		await expect(page.getByRole('heading', { name: 'Unpublished draft session' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Delete unpublished draft' })).toBeVisible();
		await captureEvidence(page, 'unpublished-deletion-mobile.png');

		await authenticateAs(context, `person-us022-deleted-${baselineRunId}`);
		const deletedSessionUrl = await createCampaignSessionForEvidence(page, {
			campaignTitle: 'Deleted Evidence Campaign',
			sessionTitle: 'Deleted evidence session'
		});
		await completeFakeUpload(page, 'deleted-evidence.webm');
		await expect(page.getByRole('heading', { name: 'Delete unpublished draft' })).toBeVisible();
		await page.getByRole('button', { name: 'Delete unpublished draft' }).click();
		await page.getByRole('button', { name: 'Confirm deletion' }).click();
		await expect(page.getByText(/Unpublished draft deleted\.|Session unavailable/)).toBeVisible();
		await page.goto(deletedSessionUrl);
		await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
		await expectPrivateMaterialsHidden(page);
		await captureEvidence(page, 'deleted-unavailable-mobile.png');

		await authenticateAs(context, 'person-non-member');
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
		await expectPrivateMaterialsHidden(page);
		await captureEvidence(page, 'non-member-denial-mobile.png');

		await context.clearCookies();
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
		await expectPrivateMaterialsHidden(page);
		await captureEvidence(page, 'unauthenticated-denial-mobile.png');
	});

	test('captures official record, correction, and history baseline states', async ({
		context,
		page
	}) => {
		test.setTimeout(90_000);

		await authenticateAs(context, 'person-member');

		await page.setViewportSize({ width: 1280, height: 900 });
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await expect(
			page.getByRole('heading', { name: 'Official session record', exact: true })
		).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Official record workflow' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Version history' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Start correction draft' })).toBeVisible();
		await captureEvidence(page, 'publication-history-desktop.png');

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await expect(
			page.getByRole('heading', { name: 'Official session record', exact: true })
		).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Official record workflow' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Version history' })).toBeVisible();
		await captureEvidence(page, 'publication-history-mobile.png');

		const correctionPanel = page.locator('[aria-labelledby="session-correction-draft-heading"]');
		await correctionPanel.getByRole('button', { name: 'Start correction draft' }).click();
		await expect(
			correctionPanel.getByRole('heading', { name: /Start correction draft from official v\d+\?/ })
		).toBeVisible();
		await captureEvidence(page, 'correction-start-confirmation-mobile.png', { fullPage: false });
		await correctionPanel.getByRole('button', { name: /Start correction draft from v\d+/ }).click();

		const correctionDraft = page.locator('[aria-labelledby="correction-draft-heading"]');
		await expect(correctionDraft.getByRole('heading', { name: 'Correction draft' })).toBeVisible();
		await captureEvidence(page, 'correction-draft-mobile.png', { fullPage: false });

		const correctedText = `Corrected T006 official evidence ${baselineRunId}.`;
		await correctionDraft.getByRole('textbox', { name: 'Recap' }).fill(correctedText);
		await correctionDraft.getByRole('button', { name: 'Save draft revision' }).click();
		await expect(correctionDraft.getByText('Draft revision saved.')).toBeVisible();

		const correctedPublicationPanel = page.locator(
			'[aria-labelledby="session-corrected-publication-heading"]'
		);
		await expect(
			correctedPublicationPanel.getByRole('heading', { name: 'Corrected publication' })
		).toBeVisible();
		await captureEvidence(page, 'corrected-publication-ready-mobile.png', { fullPage: false });
		await correctedPublicationPanel
			.getByRole('button', { name: 'Publish corrected version' })
			.click();
		await expect(
			correctedPublicationPanel.getByRole('heading', { name: 'Publish corrected version?' })
		).toBeVisible();
		await expect(correctedPublicationPanel).not.toContainText(
			'draft-campaign-log-revision-correction'
		);
		await captureEvidence(page, 'corrected-publication-confirmation-mobile.png', {
			fullPage: false
		});
		await correctedPublicationPanel
			.getByRole('button', { name: /Publish corrected version v\d+/ })
			.click();

		await expect(
			correctedPublicationPanel.getByRole('heading', {
				name: /Corrected version \d+ published\./
			})
		).toBeVisible();
		await expect(
			page.locator('[aria-labelledby="material-official"]').getByText(correctedText)
		).toBeVisible();

		const versionHistory = page.locator('[aria-labelledby="session-version-history-heading"]');
		await expect(versionHistory.getByText(/current corrected version/)).toBeVisible();
		await expect(versionHistory.getByText(/Show \d+ older official version/)).toBeVisible();
		await expect(versionHistory.getByText('Latest official account.')).not.toBeVisible();
		await versionHistory.scrollIntoViewIfNeeded();
		await captureEvidence(page, 'version-history-collapsed-mobile.png', { fullPage: false });
		await versionHistory.getByText(/Show \d+ older official version/).click();
		await expect(versionHistory.getByText('Latest official account.')).toBeVisible();
		await versionHistory.scrollIntoViewIfNeeded();
		await captureEvidence(page, 'version-history-expanded-mobile.png', { fullPage: false });
	});
});

async function exerciseStartAndCaptureBaseline(
	browser: Browser,
	options: {
		evidencePrefix: 'desktop' | 'mobile';
		personId: string;
		viewport: { width: number; height: number };
	}
) {
	const context = await browser.newContext({ viewport: options.viewport });
	try {
		await authenticateAs(context, options.personId);
		const page = await context.newPage();
		await page.goto(appUrl);

		await expect(page.getByRole('heading', { name: 'Start a campaign record' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'No campaign records yet' })).toBeVisible();
		await captureEvidence(page, `entry-first-run-${options.evidencePrefix}.png`);

		await page.getByLabel('Campaign name').fill('Ashen Coast Evidence');
		await page.getByRole('button', { name: 'Create campaign' }).click();
		await expect(page).toHaveURL(/\/campaigns\/campaign-local-\d+$/);
		await expect(page.getByText('Ashen Coast Evidence', { exact: true })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Create the first session' })).toBeVisible();
		await captureEvidence(page, `entry-created-campaign-${options.evidencePrefix}.png`);

		await page.getByLabel('Session title').fill('Session zero evidence');
		await page.getByRole('button', { name: 'Create session' }).click();
		await expect(page).toHaveURL(/\/campaigns\/campaign-local-\d+\/sessions\/session-local-\d+$/);
		await expect(page.getByRole('heading', { name: 'Session zero evidence' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Session audio upload' })).toBeVisible();
		await captureEvidence(page, `capture-upload-ready-${options.evidencePrefix}.png`);

		await expectUnsupportedUpload(page, `capture-upload-validation-${options.evidencePrefix}.png`);
		await completeFakeUpload(page, `us022-${options.evidencePrefix}.webm`);
		await expect(page.getByText('Upload accepted')).toBeVisible();
		await captureEvidence(page, `capture-upload-accepted-${options.evidencePrefix}.png`);
	} finally {
		await context.close();
	}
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

async function expectUnsupportedUpload(page: Page, evidenceFileName: string) {
	await page.getByLabel('Session audio file').setInputFiles({
		name: 'unsupported-session.wav',
		mimeType: 'audio/wav',
		buffer: Buffer.alloc(1024)
	});
	await page.getByRole('button', { name: 'Start upload' }).click();
	await expect(page.getByText('Upload needs attention')).toBeVisible();
	await expect(
		page.getByText('Unsupported audio format. Use MP3, M4A, WebM, or Ogg.')
	).toBeVisible();
	await captureEvidence(page, evidenceFileName);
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
		fullPage: options.fullPage ?? true,
		path: path.join(evidenceDir, fileName)
	});
}

async function expectCampaignLogBeforeTranscript(
	campaignLog: ReturnType<Page['locator']>,
	transcript: ReturnType<Page['locator']>
) {
	const campaignLogBox = await campaignLog.boundingBox();
	const transcriptBox = await transcript.boundingBox();
	expect(campaignLogBox).not.toBeNull();
	expect(transcriptBox).not.toBeNull();
	expect(campaignLogBox?.y).toBeLessThan(transcriptBox?.y ?? Number.POSITIVE_INFINITY);
}

async function expectNoHorizontalOverflow(page: Page) {
	const hasNoHorizontalOverflow = await page.evaluate(
		() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
	);
	expect(hasNoHorizontalOverflow).toBe(true);
}

async function expectPrivateMaterialsHidden(page: Page) {
	await expect(page.locator('body')).not.toContainText('Campaign M001');
	await expect(page.getByRole('link', { name: /Session 1/ })).not.toBeVisible();
	await expect(page.getByText('A draft transcript for the table.')).not.toBeVisible();
	await expect(page.getByText('Speaker 1')).not.toBeVisible();
	await expect(page.getByText('The party crossed the old bridge.')).not.toBeVisible();
	await expect(page.getByText('Return to the chapel')).not.toBeVisible();
	await expect(page.getByText('Latest official account.')).not.toBeVisible();
	await expect(page.getByRole('heading', { name: 'Draft transcript' })).not.toBeVisible();
	await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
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

async function authenticateAs(context: BrowserContext, personId: string) {
	await context.clearCookies();
	await context.addInitScript((theme) => {
		window.localStorage.setItem('mementos-theme-mode', theme);
		document.documentElement.classList.toggle('dark', theme === 'dark');
		document.documentElement.dataset.theme = theme;
	}, evidenceTheme);
	await context.addCookies([
		{
			name: 'mementos_person_id',
			value: personId,
			url: appUrl
		}
	]);
}
