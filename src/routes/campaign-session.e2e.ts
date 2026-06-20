import { Buffer } from 'node:buffer';

import { expect, test, type BrowserContext, type Locator, type Page } from '@playwright/test';

const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56001';

test.describe('US-001 member-facing campaign/session views', () => {
	test('an authenticated local member can create a campaign and session from the workspace', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-start-flow');

		await page.goto(appUrl);

		await expect(page.getByRole('heading', { name: 'Start a campaign record' })).toBeVisible();
		await page.getByLabel('Campaign name').fill('Ashen Coast');
		await page.getByRole('button', { name: 'Create campaign' }).click();

		await expect(page).toHaveURL(/\/campaigns\/campaign-local-\d+$/);
		await expect(page.getByRole('heading', { name: 'Campaign Record' })).toBeVisible();
		await expect(page.getByText('Ashen Coast', { exact: true })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Create the first session' })).toBeVisible();

		await page.getByLabel('Session title').fill('Session zero');
		await page.getByRole('button', { name: 'Create session' }).click();

		await expect(page).toHaveURL(/\/campaigns\/campaign-local-\d+\/sessions\/session-local-\d+$/);
		await expect(page.getByText('Ashen Coast / Campaign session')).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Session zero' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Session audio upload' })).toBeVisible();
		await expect(page.getByText('Upload is the next step.')).toBeVisible();
		await expectNoPrivateUploadLeak(page);
	});

	test('an invited table member can navigate from campaign sessions to all session materials', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001`);

		await expect(page.getByRole('heading', { name: 'Campaign Record' })).toBeVisible();
		await expect(page.getByRole('link', { name: /Session 1/ })).toBeVisible();
		await expect(page.getByText('Official v2')).toBeVisible();
		const sessionOneListItem = page
			.locator('li')
			.filter({ has: page.getByRole('link', { name: /Session 1/ }) });
		await expect(sessionOneListItem.getByText('No processing yet')).not.toBeVisible();

		await sessionOneListItem.getByRole('link', { name: /Open session/ }).click();

		await expect(page.getByRole('heading', { name: 'Session 1' })).toBeVisible();
		const processingStatus = page.getByRole('region', { name: 'Processing status' });
		await expect(processingStatus.getByText('No active processing')).toBeVisible();
		await expect(processingStatus.getByText('Upload is the next step.')).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Raw audio' })).toBeVisible();
		await expect(page.getByText('session-001.webm')).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft transcript' })).toBeVisible();
		await expect(page.getByText('A draft transcript for the table.')).toBeVisible();
		await expect(page.getByText('Speaker labels are best-effort')).toBeVisible();
		await expect(page.getByText('Speaker 1')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Correct transcript' })).toBeVisible();
		const transcriptSearch = page.locator('[aria-label="Draft transcript search"]');
		await expect(
			transcriptSearch.getByRole('searchbox', { name: 'Search transcript' })
		).toBeVisible();
		await transcriptSearch
			.getByRole('searchbox', { name: 'Search transcript' })
			.fill('draft transcript');
		await transcriptSearch.getByRole('button', { name: 'Search transcript' }).click();
		await expect(transcriptSearch.getByText('1 match in draft transcript.')).toBeVisible();
		await expect(transcriptSearch.getByText('Match 1 of 1')).toBeVisible();
		await expect(transcriptSearch.getByText('A draft transcript for the table.')).toBeVisible();
		await transcriptSearch.getByRole('button', { name: 'Clear transcript search' }).click();
		await transcriptSearch.getByRole('searchbox', { name: 'Search transcript' }).fill('silver key');
		await transcriptSearch.getByRole('button', { name: 'Search transcript' }).click();
		await expect(transcriptSearch.getByText('No matches for silver key.')).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).toBeVisible();
		const campaignLogSection = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
		await expect(campaignLogSection.getByText('Draft, not official')).toBeVisible();
		await expect(campaignLogSection.getByText('Latest saved draft')).toBeVisible();
		await expect(campaignLogSection.getByRole('heading', { name: 'Recap' })).toBeVisible();
		await expect(campaignLogSection.getByRole('heading', { name: 'Key events' })).toBeVisible();
		await expect(
			campaignLogSection.getByRole('heading', { name: 'NPCs encountered' })
		).toBeVisible();
		await expect(
			campaignLogSection.getByRole('heading', { name: 'Locations visited' })
		).toBeVisible();
		await expect(campaignLogSection.getByRole('heading', { name: 'Quest updates' })).toBeVisible();
		await expect(campaignLogSection.getByRole('heading', { name: 'Loot / rewards' })).toBeVisible();
		await expect(
			campaignLogSection.getByRole('heading', { name: 'Character moments' })
		).toBeVisible();
		await expect(
			campaignLogSection.getByRole('heading', { name: 'Unresolved questions' })
		).toBeVisible();
		await expect(
			campaignLogSection.getByRole('heading', { name: 'Next-session hooks' })
		).toBeVisible();
		await expect(
			campaignLogSection
				.getByRole('region', { name: 'Recap' })
				.getByRole('textbox', { name: 'Recap' })
		).toHaveValue(/The party crossed the old bridge/);
		await expect(campaignLogSection.getByText('Return to the chapel')).toBeVisible();
		await expect(
			campaignLogSection.getByRole('textbox', { name: 'Loot / rewards notes' })
		).toBeVisible();
		await expect(
			page.getByRole('heading', { name: 'Official session record', exact: true })
		).toBeVisible();
		await expect(
			page.locator('[aria-labelledby="material-official"]').getByText('Latest official account.')
		).toBeVisible();

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		const transcriptSection = page.locator('[aria-labelledby="draft-transcript-heading"]');
		const mobileCampaignLogSection = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
		await expect(mobileCampaignLogSection).toBeVisible();
		await expect(transcriptSection).toBeVisible();
		await expect(mobileCampaignLogSection.getByText('Return to the chapel')).toBeVisible();
		await expect(transcriptSection.getByText('Speaker 1')).toBeVisible();
		await expect(
			transcriptSection.getByRole('searchbox', { name: 'Search transcript' })
		).toBeVisible();
		const hasNoHorizontalOverflow = await page.evaluate(
			() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
		);
		expect(hasNoHorizontalOverflow).toBe(true);
		const campaignLogBox = await mobileCampaignLogSection.boundingBox();
		const transcriptBox = await transcriptSection.boundingBox();
		expect(campaignLogBox).not.toBeNull();
		expect(transcriptBox).not.toBeNull();
		expect(campaignLogBox?.y).toBeLessThan(transcriptBox?.y ?? Number.POSITIVE_INFINITY);
	});

	test('a non-member direct session link shows a denial state without private material content', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-non-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
		await expect(page.getByText('A draft transcript for the table.')).not.toBeVisible();
		await expect(page.getByText('Speaker 1')).not.toBeVisible();
		await expect(page.getByRole('searchbox', { name: 'Search transcript' })).not.toBeVisible();
		await expect(page.getByRole('button', { name: 'Correct transcript' })).not.toBeVisible();
		await expect(page.getByText('The party crossed the old bridge.')).not.toBeVisible();
		await expect(page.getByText('Return to the chapel')).not.toBeVisible();
		await expect(page.getByText('Latest official account.')).not.toBeVisible();
	});

	test('a non-member campaign listing excludes private sessions and latest official metadata', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-non-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001`);

		await expect(page.getByRole('heading', { name: 'Campaign Record' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'No visible sessions' })).toBeVisible();
		await expect(page.getByRole('link', { name: /Session 1/ })).not.toBeVisible();
		await expect(page.getByText('Official v2')).not.toBeVisible();
		await expect(page.getByText('A draft transcript for the table.')).not.toBeVisible();
		await expect(page.getByText('Speaker 1')).not.toBeVisible();
		await expect(page.getByText('The party crossed the old bridge.')).not.toBeVisible();
		await expect(page.getByText('Return to the chapel')).not.toBeVisible();
		await expect(page.getByText('Latest official account.')).not.toBeVisible();
	});
});

test.describe('US-002 member-facing upload UI', () => {
	test('an invited table member can complete a fake upload and revisit the accepted state', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		await expect(page.getByRole('heading', { name: 'Session audio upload' })).toBeVisible();
		await page.getByLabel('Session audio file').setInputFiles({
			name: 'table-session.webm',
			mimeType: 'audio/webm',
			buffer: Buffer.alloc(1024 * 1024)
		});

		await page.getByRole('button', { name: 'Start upload' }).click();
		await expect(page.getByText('Multipart upload ready')).toBeVisible();

		await page.getByRole('button', { name: 'Complete upload' }).click();
		await expect(page.getByText('Upload accepted')).toBeVisible();
		await expect(page.getByText('table-session.webm')).toBeVisible();
		await expect(page.getByText('Processing can continue after you leave.')).toBeVisible();
		await expectNoPrivateUploadLeak(page);

		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		await expect(page.getByText('Upload accepted')).toBeVisible();
		await expect(page.getByText('table-session.webm')).toBeVisible();
		await expectNoPrivateUploadLeak(page);
	});

	test('an unsupported upload shows a clear failure state', async ({ context, page }) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await page.getByLabel('Session audio file').setInputFiles({
			name: 'table-session.wav',
			mimeType: 'audio/wav',
			buffer: Buffer.alloc(1024)
		});

		await page.getByRole('button', { name: 'Start upload' }).click();

		await expect(page.getByRole('alert')).toContainText('Unsupported audio format');
		await expect(page.getByText('Upload accepted')).not.toBeVisible();
		await expectNoPrivateUploadLeak(page);
	});

	test('the fourth accepted upload shows the guardrail failure without completing storage', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-guardrail');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		await completeFakeUpload(page, 'guardrail-1.webm');
		await completeFakeUpload(page, 'guardrail-2.webm');
		await completeFakeUpload(page, 'guardrail-3.webm');

		await page.getByLabel('Session audio file').setInputFiles({
			name: 'guardrail-4.webm',
			mimeType: 'audio/webm',
			buffer: Buffer.alloc(1024)
		});
		await page.getByRole('button', { name: 'Start upload' }).click();
		await expect(page.getByText('Multipart upload ready')).toBeVisible();
		await page.getByRole('button', { name: 'Complete upload' }).click();

		await expect(page.getByRole('alert')).toContainText('Upload limit reached');
		await expect(page.getByText('guardrail-4.webm')).not.toBeVisible();
		await expectNoPrivateUploadLeak(page);
	});

	test('a canceled multipart upload creates no accepted state after revisit', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-cancel');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await page.getByLabel('Session audio file').setInputFiles({
			name: 'canceled-session.webm',
			mimeType: 'audio/webm',
			buffer: Buffer.alloc(1024)
		});
		await page.getByRole('button', { name: 'Start upload' }).click();
		await expect(page.getByText('Multipart upload ready')).toBeVisible();

		await page.getByRole('button', { name: 'Cancel upload' }).click();
		await expect(page.getByText('Upload canceled.')).toBeVisible();
		await expect(page.getByText('Upload accepted')).not.toBeVisible();

		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		await expect(page.getByText('Upload accepted')).not.toBeVisible();
		await expect(page.getByText('canceled-session.webm')).not.toBeVisible();
		await expectNoPrivateUploadLeak(page);
	});

	test('a non-member cannot use the upload path', async ({ context, page }) => {
		await authenticateAs(context, 'person-non-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Session audio upload' })).not.toBeVisible();
		await expect(page.getByLabel('Session audio file')).not.toBeVisible();
	});
});

test.describe('US-005 member-facing processing status UI', () => {
	test('MVP happy path links accepted upload processing to reviewable generated materials', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-mvp-e2e');

		const sessionUrl = `${appUrl}/campaigns/campaign-m001/sessions/session-mvp-e2e`;
		await page.goto(sessionUrl);

		await expect(
			page.getByRole('heading', { name: 'MVP generated-material session' })
		).toBeVisible();
		await expect(page.getByText('A draft transcript for the table.')).not.toBeVisible();
		await expect(page.getByText('Return to the chapel')).not.toBeVisible();

		await completeFakeUpload(page, 'mvp-happy-path.webm');
		await expectNoPrivateUploadLeak(page);

		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		const sessionListItem = page
			.locator('li')
			.filter({ has: page.getByRole('link', { name: 'MVP generated-material session' }) });
		await expect(sessionListItem.getByText('Ready for Review')).toBeVisible();
		await sessionListItem.getByRole('link', { name: /Open session/ }).click();

		const statusRegion = page.getByRole('region', { name: 'Processing status' });
		await expect(statusRegion.getByText('Ready for Review', { exact: true })).toBeVisible();
		await expect(statusRegion.getByText('Draft transcript and draft campaign log')).toBeVisible();

		const transcriptSection = page.locator('[aria-labelledby="draft-transcript-heading"]');
		await expect(transcriptSection.getByText('A draft transcript for the table.')).toBeVisible();
		await expect(transcriptSection.getByText('Speaker 1')).toBeVisible();
		await expect(
			transcriptSection.getByRole('button', { name: 'Correct transcript' })
		).toBeVisible();

		const campaignLogSection = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
		await expect(campaignLogSection.getByText('Draft, not official')).toBeVisible();
		await expect(campaignLogSection.getByRole('heading', { name: 'Recap' })).toBeVisible();
		await expect(campaignLogSection.getByRole('heading', { name: 'Key events' })).toBeVisible();
		await expect(
			campaignLogSection.getByRole('heading', { name: 'NPCs encountered' })
		).toBeVisible();
		await expect(
			campaignLogSection.getByRole('heading', { name: 'Locations visited' })
		).toBeVisible();
		await expect(campaignLogSection.getByRole('heading', { name: 'Quest updates' })).toBeVisible();
		await expect(campaignLogSection.getByRole('heading', { name: 'Loot / rewards' })).toBeVisible();
		await expect(
			campaignLogSection.getByRole('heading', { name: 'Character moments' })
		).toBeVisible();
		await expect(
			campaignLogSection.getByRole('heading', { name: 'Unresolved questions' })
		).toBeVisible();
		await expect(
			campaignLogSection.getByRole('heading', { name: 'Next-session hooks' })
		).toBeVisible();
		await expect(
			campaignLogSection
				.getByRole('region', { name: 'Recap' })
				.getByRole('textbox', { name: 'Recap' })
		).toHaveValue(/The party crossed the old bridge/);
		await expect(campaignLogSection.getByText('Return to the chapel')).toBeVisible();
		await expectNoPrivateUploadLeak(page);
	});

	test('an invited table member sees durable ready-for-review status after accepted upload and revisit', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await completeFakeUpload(page, 'processing-status.webm');

		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		const sessionOneListItem = page
			.locator('li')
			.filter({ has: page.getByRole('link', { name: /Session 1/ }) });
		await expect(sessionOneListItem.getByText('Ready for Review')).toBeVisible();

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		const statusRegion = page.getByRole('region', { name: 'Processing status' });
		await expect(statusRegion).toBeVisible();
		await expect(statusRegion.getByText('Ready for Review', { exact: true })).toBeVisible();
		await expect(statusRegion.getByText('Draft transcript and draft campaign log')).toBeVisible();

		const statusBox = await statusRegion.boundingBox();
		const uploadBox = await page
			.getByRole('heading', { name: 'Session audio upload' })
			.boundingBox();

		expect(statusBox).not.toBeNull();
		expect(uploadBox).not.toBeNull();
		expect(statusBox?.y).toBeLessThan(uploadBox?.y ?? Number.POSITIVE_INFINITY);
	});

	test('a non-member direct session link does not expose processing status', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-non-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
		await expect(page.getByRole('region', { name: 'Processing status' })).not.toBeVisible();
		await expect(page.getByText('Transcribing')).not.toBeVisible();
	});
});

test.describe('US-008 member-facing retry UI', () => {
	test('an invited table member can retry failed transcription without re-upload', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-retry-transcription');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await completeFakeUpload(page, 'us008-fail-transcription.webm');
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		const statusRegion = page.getByRole('region', { name: 'Processing status' });
		await expect(statusRegion.getByText('Failed', { exact: true })).toBeVisible();
		await expect(
			statusRegion.getByText(
				'Transcription failed. Retry will use the retained raw audio. No re-upload is needed.'
			)
		).toBeVisible();
		await expect(statusRegion.getByRole('button', { name: 'Retry transcription' })).toBeVisible();

		await statusRegion.getByRole('button', { name: 'Retry transcription' }).click();

		await expect(statusRegion.getByText('Ready for Review', { exact: true })).toBeVisible();
		await expect(
			statusRegion.getByText('Retry finished. Draft materials are ready for review.')
		).toBeVisible();
		await expect(
			statusRegion.getByRole('button', { name: 'Retry transcription' })
		).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Session audio upload' })).toBeVisible();
		await expect(page.getByText('us008-fail-transcription.webm')).toBeVisible();
	});

	test('an invited table member can retry failed campaign-log generation from the transcript', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-retry-campaign-log');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await completeFakeUpload(page, 'us008-fail-campaign-log.webm');
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		const statusRegion = page.getByRole('region', { name: 'Processing status' });
		await expect(statusRegion.getByText('Failed', { exact: true })).toBeVisible();
		await expect(
			statusRegion.getByText(
				'Campaign Log Generation failed. Retry will use the existing draft transcript. Transcription will not rerun.'
			)
		).toBeVisible();
		await expect(
			statusRegion.getByRole('button', { name: 'Retry campaign-log generation' })
		).toBeVisible();

		const transcriptSection = page.locator('[aria-labelledby="draft-transcript-heading"]');
		await expect(transcriptSection).toBeVisible();
		await expect(transcriptSection.getByText('A draft transcript for the table.')).toBeVisible();
		await expect(page.getByText('Latest accepted upload attempt')).toBeVisible();
		await expect(page.getByText('us008-fail-campaign-log.webm')).toBeVisible();
		await expect(page.getByText('Retained private recording')).toBeVisible();
		await expect(page.getByText('session-001.webm')).toBeVisible();
		await expect(page.getByText('Stable published version')).toBeVisible();
		const hasNoHorizontalOverflow = await page.evaluate(
			() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
		);
		expect(hasNoHorizontalOverflow).toBe(true);

		await statusRegion.getByRole('button', { name: 'Retry campaign-log generation' }).click();

		await expect(statusRegion.getByText('Ready for Review', { exact: true })).toBeVisible();
		await expect(
			statusRegion.getByText('Retry finished. Draft materials are ready for review.')
		).toBeVisible();
		await expect(page.locator('[aria-labelledby="draft-campaign-log-heading"]')).toContainText(
			'Draft, not official'
		);
	});

	test('a non-member direct session link does not expose retry controls or processing detail', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-non-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
		await expect(page.getByRole('button', { name: /Retry/ })).not.toBeVisible();
		await expect(page.getByText('Retry will use')).not.toBeVisible();
		await expect(page.getByText('No re-upload is needed')).not.toBeVisible();
		await expect(page.getByText('Transcription will not rerun')).not.toBeVisible();
	});
});

test.describe('US-003 member-facing vocabulary hints UI', () => {
	test('an invited table member can add, edit, and remove campaign vocabulary hints', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001`);

		await expect(
			page.getByRole('heading', { name: 'Vocabulary hints', exact: true })
		).toBeVisible();
		await expect(page.getByText('No vocabulary hints yet')).toBeVisible();

		await page.getByRole('textbox', { name: 'Vocabulary hint' }).fill('Barovie');
		await page.getByRole('button', { name: 'Add hint' }).click();

		await expect(page.getByText('Barovie')).toBeVisible();
		await expect(page.getByText('No vocabulary hints yet')).not.toBeVisible();

		await page.getByLabel('Edit vocabulary hint Barovie').fill('Comte Strahd von Zarovich');
		await page.getByRole('button', { name: 'Save Barovie' }).click();

		await expect(page.getByText('Comte Strahd von Zarovich')).toBeVisible();
		await expect(page.getByText('Barovie')).not.toBeVisible();

		await page.getByRole('button', { name: 'Remove Comte Strahd von Zarovich' }).click();

		await expect(page.getByText('Comte Strahd von Zarovich')).not.toBeVisible();
		await expect(page.getByText('No vocabulary hints yet')).toBeVisible();
	});

	test('blank vocabulary hint submissions show an accessible error state', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		await page.getByRole('button', { name: 'Add hint' }).click();

		await expect(page.getByRole('alert')).toContainText('Enter a vocabulary hint before saving.');
	});

	test('a non-member cannot see or mutate campaign vocabulary hints', async ({ context, page }) => {
		await authenticateAs(context, 'person-non-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001`);

		await expect(page.getByRole('heading', { name: 'Vocabulary hints unavailable' })).toBeVisible();
		await expect(page.getByRole('textbox', { name: 'Vocabulary hint' })).not.toBeVisible();
		await expect(page.getByRole('button', { name: 'Add hint' })).not.toBeVisible();
		await expect(page.getByText('Comte Strahd von Zarovich')).not.toBeVisible();
	});
});

test.describe('US-010 member-facing transcript correction UI', () => {
	test('an invited table member can correct the draft transcript while unsaved edits stay local', async ({
		browser,
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		const transcriptSection = page.locator('[aria-labelledby="draft-transcript-heading"]');
		await expect(transcriptSection.getByText('A draft transcript for the table.')).toBeVisible();

		await transcriptSection.getByRole('button', { name: 'Correct transcript' }).click();
		await expect(transcriptSection.getByText('Editing draft transcript')).toBeVisible();
		await expect(
			transcriptSection.getByText('Unsaved changes are only visible to you until saved.')
		).toBeVisible();
		await expect(
			transcriptSection.getByRole('searchbox', { name: 'Search transcript' })
		).not.toBeVisible();

		const correctedText = 'Corrected transcript text saved from the member workspace.';
		await transcriptSection
			.getByRole('textbox', { name: 'Transcript segment 1, Speaker 1' })
			.fill(correctedText);

		const otherContext = await browser.newContext();
		try {
			await authenticateAs(otherContext, 'person-member');
			const otherMemberPage = await otherContext.newPage();
			await otherMemberPage.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
			const otherTranscriptSection = otherMemberPage.locator(
				'[aria-labelledby="draft-transcript-heading"]'
			);
			await expect(
				otherTranscriptSection.getByText('A draft transcript for the table.')
			).toBeVisible();
			await expect(otherTranscriptSection.getByText(correctedText)).not.toBeVisible();

			await transcriptSection.getByRole('button', { name: 'Save corrections' }).click();

			await expect(transcriptSection.getByText('Transcript corrections saved.')).toBeVisible();
			await expect(transcriptSection.getByText(correctedText)).toBeVisible();
			await expect(
				transcriptSection.getByRole('searchbox', { name: 'Search transcript' })
			).toBeVisible();

			await page.goto(`${appUrl}/campaigns/campaign-m001`);
			await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
			await expect(
				page.locator('[aria-labelledby="draft-transcript-heading"]').getByText(correctedText)
			).toBeVisible();

			await otherMemberPage.reload();
			await expect(otherTranscriptSection.getByText(correctedText)).toBeVisible();
		} finally {
			await otherContext.close();
		}
	});
});

test.describe('US-011 member-facing speaker-label mapping UI', () => {
	test('an invited table member can map draft transcript speaker labels while unsaved edits stay local', async ({
		browser,
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		const transcriptSection = page.locator('[aria-labelledby="draft-transcript-heading"]');
		const campaignLogSection = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
		const officialRecordSection = page.locator('[aria-labelledby="material-official"]');
		await expect(transcriptSection.getByText('Speaker 1')).toBeVisible();
		await expect(campaignLogSection).toBeVisible();
		await expect(officialRecordSection).toBeVisible();
		const campaignLogBefore = await campaignLogSection.innerText();
		const officialRecordBefore = await officialRecordSection.innerText();

		await transcriptSection.getByRole('button', { name: 'Map speaker labels' }).click();
		await expect(transcriptSection.getByText('Mapping speaker labels')).toBeVisible();
		await expect(
			transcriptSection.getByText('Unsaved label changes are only visible to you until saved.')
		).toBeVisible();
		await expect(
			transcriptSection.getByRole('searchbox', { name: 'Search transcript' })
		).not.toBeVisible();
		await expect(
			transcriptSection.getByRole('button', { name: 'Correct transcript' })
		).not.toBeVisible();

		const mappedLabel = 'Ysolde Karska';
		await transcriptSection.getByRole('textbox', { name: 'Save Speaker 1 as' }).fill(mappedLabel);
		const hasNoHorizontalOverflow = await page.evaluate(
			() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
		);
		expect(hasNoHorizontalOverflow).toBe(true);

		const otherContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
		try {
			await authenticateAs(otherContext, 'person-member');
			const otherMemberPage = await otherContext.newPage();
			await otherMemberPage.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
			const otherTranscriptSection = otherMemberPage.locator(
				'[aria-labelledby="draft-transcript-heading"]'
			);
			await expect(otherTranscriptSection.getByText('Speaker 1')).toBeVisible();
			await expect(otherTranscriptSection.getByText(mappedLabel)).not.toBeVisible();

			await transcriptSection.getByRole('button', { name: 'Save labels' }).click();

			await expect(transcriptSection.getByText('Speaker labels saved.')).toBeVisible();
			await expect(transcriptSection.getByText(mappedLabel)).toBeVisible();
			await expect(transcriptSection.getByText('Speaker 1')).not.toBeVisible();
			await expect(
				transcriptSection.getByRole('searchbox', { name: 'Search transcript' })
			).toBeVisible();
			expect(await campaignLogSection.innerText()).toBe(campaignLogBefore);
			expect(await officialRecordSection.innerText()).toBe(officialRecordBefore);

			await page.goto(`${appUrl}/campaigns/campaign-m001`);
			await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
			await expect(
				page.locator('[aria-labelledby="draft-transcript-heading"]').getByText(mappedLabel)
			).toBeVisible();

			await otherMemberPage.reload();
			await expect(otherTranscriptSection.getByText(mappedLabel)).toBeVisible();
		} finally {
			await otherContext.close();
		}
	});
});

test.describe('US-012 member-facing campaign-log section review UI', () => {
	test('an invited table member reviews draft campaign-log sections as primary material', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		const campaignLogSection = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
		const transcriptSection = page.locator('[aria-labelledby="draft-transcript-heading"]');
		const officialRecordSection = page.locator('[aria-labelledby="material-official"]');
		await expect(campaignLogSection).toBeVisible();
		await expect(transcriptSection).toBeVisible();
		await expect(officialRecordSection).toBeVisible();
		await expect(campaignLogSection.getByText('Draft, not official')).toBeVisible();
		await expect(
			campaignLogSection.getByText('Edit sections and save a new draft revision for the table.')
		).toBeVisible();
		await expect(campaignLogSection.getByText('Latest saved draft')).toBeVisible();
		await expect(
			campaignLogSection.getByText(/Editing draft revision .*draft-campaign-log-revision/)
		).toBeVisible();

		const sectionOverview = campaignLogSection.getByRole('navigation', {
			name: 'Campaign log section overview'
		});
		await expect(sectionOverview).toBeVisible();
		await expect(sectionOverview.getByText('Sections to review')).toBeVisible();
		await expect(sectionOverview.getByRole('link', { name: 'Recap' })).toBeVisible();
		await expect(sectionOverview.getByRole('link', { name: 'Key events' })).toBeVisible();
		await expect(sectionOverview.getByRole('link', { name: 'NPCs encountered' })).toBeVisible();
		await expect(sectionOverview.getByRole('link', { name: 'Locations visited' })).toBeVisible();
		await expect(sectionOverview.getByRole('link', { name: 'Quest updates' })).toBeVisible();
		await expect(sectionOverview.getByRole('link', { name: 'Loot / rewards' })).toBeVisible();
		await expect(sectionOverview.getByRole('link', { name: 'Character moments' })).toBeVisible();
		await expect(sectionOverview.getByRole('link', { name: 'Unresolved questions' })).toBeVisible();
		await expect(sectionOverview.getByRole('link', { name: 'Next-session hooks' })).toBeVisible();
		await expect(campaignLogSection.getByRole('heading', { name: 'Recap' })).toBeVisible();
		await expect(campaignLogSection.getByRole('heading', { name: 'Key events' })).toBeVisible();
		await expect(
			campaignLogSection.getByRole('heading', { name: 'NPCs encountered' })
		).toBeVisible();
		await expect(
			campaignLogSection.getByRole('heading', { name: 'Locations visited' })
		).toBeVisible();
		await expect(campaignLogSection.getByRole('heading', { name: 'Quest updates' })).toBeVisible();
		await expect(campaignLogSection.getByRole('heading', { name: 'Loot / rewards' })).toBeVisible();
		await expect(
			campaignLogSection.getByRole('heading', { name: 'Character moments' })
		).toBeVisible();
		await expect(
			campaignLogSection.getByRole('heading', { name: 'Unresolved questions' })
		).toBeVisible();
		await expect(
			campaignLogSection.getByRole('heading', { name: 'Next-session hooks' })
		).toBeVisible();
		await expect(
			campaignLogSection
				.getByRole('region', { name: 'Recap' })
				.getByRole('textbox', { name: 'Recap' })
		).toHaveValue(/The party crossed the old bridge/);
		await expect(
			campaignLogSection.getByRole('textbox', { name: 'Loot / rewards notes' })
		).toBeVisible();
		await expect(
			campaignLogSection.getByRole('button', { name: 'Save draft revision' })
		).toBeDisabled();
		await expect(
			campaignLogSection.getByRole('button', { name: /publish|approve|compare|restore/i })
		).toHaveCount(0);

		const campaignLogBefore = await campaignLogSection.innerText();
		const officialRecordBefore = await officialRecordSection.innerText();
		await sectionOverview.getByRole('link', { name: 'Next-session hooks' }).click();
		await expect(
			campaignLogSection.getByRole('heading', { name: 'Next-session hooks' })
		).toBeVisible();
		expect(await campaignLogSection.innerText()).toBe(campaignLogBefore);
		expect(await officialRecordSection.innerText()).toBe(officialRecordBefore);

		const campaignLogBox = await campaignLogSection.boundingBox();
		const transcriptBox = await transcriptSection.boundingBox();
		expect(campaignLogBox).not.toBeNull();
		expect(transcriptBox).not.toBeNull();
		expect(campaignLogBox?.y).toBeLessThan(transcriptBox?.y ?? Number.POSITIVE_INFINITY);

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		const mobileCampaignLogSection = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
		const mobileTranscriptSection = page.locator('[aria-labelledby="draft-transcript-heading"]');
		await expect(
			mobileCampaignLogSection.getByRole('navigation', {
				name: 'Campaign log section overview'
			})
		).toBeVisible();
		await expect(
			mobileCampaignLogSection.getByRole('heading', { name: 'Next-session hooks' })
		).toBeVisible();
		await expect(mobileTranscriptSection).toBeVisible();
		const hasNoHorizontalOverflow = await page.evaluate(
			() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
		);
		expect(hasNoHorizontalOverflow).toBe(true);
	});

	test('a non-member direct session link hides campaign-log review affordances', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-non-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
		await expect(
			page.getByText('Review generated sections before editing or publication.')
		).not.toBeVisible();
		await expect(
			page.getByRole('navigation', { name: 'Campaign log section overview' })
		).not.toBeVisible();
		await expect(page.getByText('Sections to review')).not.toBeVisible();
		await expect(page.getByText('The party crossed the old bridge.')).not.toBeVisible();
		await expect(page.getByText('Return to the chapel')).not.toBeVisible();
		await expect(page.getByText('A draft transcript for the table.')).not.toBeVisible();
		await expect(page.getByText('Latest official account.')).not.toBeVisible();
	});
});

test.describe('US-013 member-facing campaign-log draft revision editor', () => {
	test('an invited table member saves a draft revision and another member sees it as latest', async ({
		browser,
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		const campaignLogSection = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
		const officialRecordSection = page.locator('[aria-labelledby="material-official"]');
		await expect(campaignLogSection.getByText('Latest saved draft')).toBeVisible();
		await expect(
			campaignLogSection.getByText(/Editing draft revision .*draft-campaign-log-revision/)
		).toBeVisible();
		await expect(
			campaignLogSection.getByRole('button', { name: 'Save draft revision' })
		).toBeDisabled();

		const officialRecordBefore = await officialRecordSection.innerText();
		const savedDraftText = 'Saved browser draft revision for the table.';
		const unsavedDraftText = 'Unsaved browser draft revision.';
		await campaignLogSection.getByRole('textbox', { name: 'Recap' }).fill(unsavedDraftText);
		await expect(
			campaignLogSection.getByText('Unsaved changes are only visible to you until saved.')
		).toBeVisible();

		const otherContext = await browser.newContext();
		try {
			await authenticateAs(otherContext, 'person-guardrail');
			const otherPage = await otherContext.newPage();
			await otherPage.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
			const otherCampaignLogSection = otherPage.locator(
				'[aria-labelledby="draft-campaign-log-heading"]'
			);
			await expect(otherCampaignLogSection.getByRole('textbox', { name: 'Recap' })).toHaveValue(
				/The party crossed the old bridge/
			);
			await expect(otherCampaignLogSection.getByText(unsavedDraftText)).not.toBeVisible();

			await campaignLogSection.getByRole('textbox', { name: 'Recap' }).fill(savedDraftText);
			await campaignLogSection.getByRole('button', { name: 'Save draft revision' }).click();
			await expect(campaignLogSection.getByText('Draft revision saved.')).toBeVisible();
			await expect(campaignLogSection.getByRole('textbox', { name: 'Recap' })).toHaveValue(
				savedDraftText
			);
			expect(await officialRecordSection.innerText()).toBe(officialRecordBefore);
			await expect(
				campaignLogSection.getByRole('button', { name: /publish|approve|compare|restore/i })
			).toHaveCount(0);

			await otherPage.reload();
			await expect(otherCampaignLogSection.getByRole('textbox', { name: 'Recap' })).toHaveValue(
				savedDraftText
			);

			await page.setViewportSize({ width: 390, height: 844 });
			await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
			const mobileCampaignLogSection = page.locator(
				'[aria-labelledby="draft-campaign-log-heading"]'
			);
			await expect(mobileCampaignLogSection.getByRole('textbox', { name: 'Recap' })).toHaveValue(
				savedDraftText
			);
			await expect(
				mobileCampaignLogSection.getByRole('button', { name: 'Save draft revision' })
			).toBeDisabled();
			const hasNoHorizontalOverflow = await page.evaluate(
				() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
			);
			expect(hasNoHorizontalOverflow).toBe(true);
		} finally {
			await otherContext.close();
		}
	});
});

test.describe('US-014 member-facing stale campaign-log draft save prevention', () => {
	test('an invited table member sees a stale-save conflict and can load the protected latest draft', async ({
		browser,
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		const campaignLogSection = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
		const officialRecordSection = page.locator('[aria-labelledby="material-official"]');
		const localStaleText = 'Local stale browser draft that must stay private.';
		const newerSavedText = 'Newer protected browser draft from another member.';
		await expect(campaignLogSection.getByText('Latest saved draft')).toBeVisible();
		await expect(campaignLogSection.getByRole('textbox', { name: 'Recap' })).toBeVisible();
		const officialRecordBefore = await officialRecordSection.innerText();
		await campaignLogSection.getByRole('textbox', { name: 'Recap' }).fill(localStaleText);

		const otherContext = await browser.newContext();
		try {
			await authenticateAs(otherContext, 'person-guardrail');
			const otherPage = await otherContext.newPage();
			await otherPage.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
			const otherCampaignLogSection = otherPage.locator(
				'[aria-labelledby="draft-campaign-log-heading"]'
			);
			await otherCampaignLogSection.getByRole('textbox', { name: 'Recap' }).fill(newerSavedText);
			await otherCampaignLogSection.getByRole('button', { name: 'Save draft revision' }).click();
			await expect(otherCampaignLogSection.getByText('Draft revision saved.')).toBeVisible();

			await campaignLogSection.getByRole('button', { name: 'Save draft revision' }).click();
			await expect(
				campaignLogSection.getByRole('heading', { name: 'A newer saved draft exists.' })
			).toBeVisible();
			await expect(
				campaignLogSection.getByText('Your local text was not saved or discarded.')
			).toBeVisible();
			await expect(
				campaignLogSection.getByText(/Latest saved draft: .* saved by person-guardrail/)
			).toBeVisible();
			await expect(campaignLogSection.getByRole('textbox', { name: 'Recap' })).toHaveValue(
				localStaleText
			);
			await expect(
				campaignLogSection.getByRole('button', { name: 'Save draft revision' })
			).toBeDisabled();
			await expect(
				campaignLogSection.getByRole('button', { name: 'Load latest saved draft' })
			).toBeVisible();
			await expect(
				campaignLogSection.getByRole('button', { name: 'Keep local text visible' })
			).toBeVisible();
			await expect(
				campaignLogSection.getByRole('button', { name: 'Discard local edits' })
			).toBeVisible();
			await expect(
				campaignLogSection.getByRole('button', {
					name: /publish|approve|compare|restore|merge/i
				})
			).toHaveCount(0);
			expect(await officialRecordSection.innerText()).toBe(officialRecordBefore);

			await campaignLogSection.getByRole('button', { name: 'Load latest saved draft' }).click();
			await expect(campaignLogSection.getByRole('textbox', { name: 'Recap' })).toHaveValue(
				newerSavedText
			);
			await expect(campaignLogSection.getByText(localStaleText)).not.toBeVisible();

			await page.reload();
			await expect(campaignLogSection.getByRole('textbox', { name: 'Recap' })).toHaveValue(
				newerSavedText
			);
			await expect(campaignLogSection.getByText(localStaleText)).not.toBeVisible();

			await page.setViewportSize({ width: 390, height: 844 });
			await page.reload();
			await expect(campaignLogSection.getByRole('textbox', { name: 'Recap' })).toHaveValue(
				newerSavedText
			);
			const hasNoHorizontalOverflow = await page.evaluate(
				() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
			);
			expect(hasNoHorizontalOverflow).toBe(true);
		} finally {
			await otherContext.close();
		}
	});
});

test.describe('US-015 member-facing publication UI', () => {
	test('an invited member publishes the latest saved draft while another member keeps unsaved local edits', async ({
		browser,
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		const aliceCampaignLogSection = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
		const aliceUnsavedText = 'Unsaved local publication browser draft.';
		const savedPublicationText = 'Saved official publication browser draft.';
		await expect(aliceCampaignLogSection.getByRole('textbox', { name: 'Recap' })).toBeVisible();
		await aliceCampaignLogSection.getByRole('textbox', { name: 'Recap' }).fill(aliceUnsavedText);
		await expect(
			aliceCampaignLogSection.getByText('Unsaved changes are only visible to you until saved.')
		).toBeVisible();

		const otherContext = await browser.newContext();
		try {
			await authenticateAs(otherContext, 'person-guardrail');
			const publisherPage = await otherContext.newPage();
			await publisherPage.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

			const publisherCampaignLogSection = publisherPage.locator(
				'[aria-labelledby="draft-campaign-log-heading"]'
			);
			await publisherCampaignLogSection
				.getByRole('textbox', { name: 'Recap' })
				.fill(savedPublicationText);
			await publisherCampaignLogSection
				.getByRole('button', { name: 'Save draft revision' })
				.click();
			await expect(publisherCampaignLogSection.getByText('Draft revision saved.')).toBeVisible();

			await publisherPage.setViewportSize({ width: 390, height: 844 });
			await publisherPage.reload();

			const publicationPanel = publisherPage.locator(
				'[aria-labelledby="session-publication-heading"]'
			);
			await expect(
				publicationPanel.getByRole('heading', { name: 'Publish official session record' })
			).toBeVisible();
			await expect(publicationPanel.getByText('Create official version 3')).toBeVisible();
			await expect(
				publicationPanel.getByText(/Source draft draft-campaign-log-revision-\d{3}/)
			).toBeVisible();
			await expect(
				publicationPanel.getByText('Raw audio is excluded from this published version.')
			).toBeVisible();
			await expect(
				publicationPanel.getByText(
					'Unsaved local edits are not included. Save a draft revision first to publish them.'
				)
			).toBeVisible();

			await publicationPanel.getByRole('button', { name: 'Publish latest saved draft' }).click();
			await expect(
				publicationPanel.getByRole('heading', { name: 'Publish official session record?' })
			).toBeVisible();
			await expect(
				publicationPanel.getByText('The table will see this as the latest official session record.')
			).toBeVisible();
			await expect(
				publicationPanel.getByText('Supporting transcript state is snapshotted or referenced.')
			).toBeVisible();

			await publicationPanel.getByRole('button', { name: 'Publish version 3' }).click();

			await expect(
				publicationPanel.getByRole('heading', { name: 'Official version 3 published.' })
			).toBeVisible();
			const officialRecordSection = publisherPage.locator('[aria-labelledby="material-official"]');
			await expect(officialRecordSection.getByText('Official v3', { exact: true })).toBeVisible();
			await expect(officialRecordSection.getByText(savedPublicationText)).toBeVisible();
			await expect(officialRecordSection.getByText(aliceUnsavedText)).not.toBeVisible();

			await publisherPage.reload();
			await expect(officialRecordSection.getByText('Official v3', { exact: true })).toBeVisible();
			await expect(officialRecordSection.getByText(savedPublicationText)).toBeVisible();
			const hasNoHorizontalOverflow = await publisherPage.evaluate(
				() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
			);
			expect(hasNoHorizontalOverflow).toBe(true);

			await expect(aliceCampaignLogSection.getByRole('textbox', { name: 'Recap' })).toHaveValue(
				aliceUnsavedText
			);
		} finally {
			await otherContext.close();
		}
	});
});

test.describe('US-016 member-facing correction draft UI', () => {
	test('a newer official version requires refresh before starting a correction draft', async ({
		browser,
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		const correctionPanel = page.locator('[aria-labelledby="session-correction-draft-heading"]');
		await expect(
			correctionPanel.getByRole('heading', { name: 'Start correction draft' })
		).toBeVisible();
		await correctionPanel.getByRole('button', { name: 'Start correction draft' }).click();
		await expect(
			correctionPanel.getByRole('heading', { name: /Start correction draft from official v\d+\?/ })
		).toBeVisible();

		const otherContext = await browser.newContext();
		try {
			await authenticateAs(otherContext, 'person-guardrail');
			const publisherPage = await otherContext.newPage();
			await publisherPage.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
			const publisherCampaignLogSection = publisherPage.locator(
				'[aria-labelledby="draft-campaign-log-heading"]'
			);
			await publisherCampaignLogSection
				.getByRole('textbox', { name: 'Recap' })
				.fill('Conflict official update before correction.');
			await publisherCampaignLogSection
				.getByRole('button', { name: 'Save draft revision' })
				.click();
			await expect(publisherCampaignLogSection.getByText('Draft revision saved.')).toBeVisible();
			const publicationPanel = publisherPage.locator(
				'[aria-labelledby="session-publication-heading"]'
			);
			await publicationPanel.getByRole('button', { name: 'Publish latest saved draft' }).click();
			await publicationPanel.getByRole('button', { name: /Publish version \d+/ }).click();
			await expect(
				publicationPanel.getByRole('heading', { name: /Official version \d+ published\./ })
			).toBeVisible();
		} finally {
			await otherContext.close();
		}

		await correctionPanel.getByRole('button', { name: /Start correction draft from v\d+/ }).click();
		await expect(correctionPanel.getByText('Latest official version changed.')).toBeVisible();
		await expect(
			correctionPanel.getByText(/Refresh before starting from official v\d+\./)
		).toBeVisible();
		await expect(
			correctionPanel.getByRole('button', { name: 'Start correction draft' })
		).not.toBeVisible();
		await expect(
			correctionPanel.getByRole('button', { name: /Start correction draft from v\d+/ })
		).not.toBeVisible();
		await expect(
			correctionPanel.getByRole('button', { name: 'Refresh correction context' })
		).toBeVisible();
		await expect(
			page.getByRole('heading', { name: 'Correction draft', exact: true })
		).not.toBeVisible();
	});

	test('an invited member starts and edits a correction draft while official records stay stable', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await page.setViewportSize({ width: 390, height: 844 });

		const officialRecordSection = page.locator('[aria-labelledby="material-official"]');
		await expect(officialRecordSection).toBeVisible();
		const officialRecordBefore = await officialRecordSection.innerText();
		const correctionPanel = page.locator('[aria-labelledby="session-correction-draft-heading"]');
		await expect(correctionPanel.getByText(/Based on official v\d+/)).toBeVisible();
		await expect(
			correctionPanel.getByText('Older official versions remain unchanged.')
		).toBeVisible();

		await correctionPanel.getByRole('button', { name: 'Start correction draft' }).click();
		await expect(
			correctionPanel.getByRole('heading', { name: /Start correction draft from official v\d+\?/ })
		).toBeVisible();
		await correctionPanel.getByRole('button', { name: /Start correction draft from v\d+/ }).click();

		const correctionDraft = page.locator('[aria-labelledby="correction-draft-heading"]');
		await expect(
			page.getByRole('heading', { name: 'Correction draft started', exact: true })
		).toBeVisible();
		await expect(
			correctionDraft.getByRole('heading', { name: 'Correction draft', exact: true })
		).toBeVisible();
		await expect(
			correctionDraft.locator('[data-slot="badge"]').filter({ hasText: /Based on official v\d+/ })
		).toBeVisible();
		await expect(correctionDraft.getByRole('textbox', { name: 'Recap' })).toHaveValue(
			/Conflict official update before correction|Latest official account/
		);

		await correctionDraft
			.getByRole('textbox', { name: 'Recap' })
			.fill('Saved browser correction draft.');
		await correctionDraft.getByRole('button', { name: 'Save draft revision' }).click();
		await expect(correctionDraft.getByText('Draft revision saved.')).toBeVisible();
		expect(await officialRecordSection.innerText()).toBe(officialRecordBefore);
		await expect(page.getByRole('button', { name: 'Publish corrected version' })).toBeVisible();
		await expect(page.getByText('Compare')).not.toBeVisible();
		await expect(page.getByText('Restore')).not.toBeVisible();
		const hasNoHorizontalOverflow = await page.evaluate(
			() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
		);
		expect(hasNoHorizontalOverflow).toBe(true);
	});
});

test.describe('US-017 member-facing corrected publication UI', () => {
	test('an invited member publishes a saved correction draft and keeps older history readable', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await page.setViewportSize({ width: 390, height: 844 });

		const officialRecordSection = page.locator('[aria-labelledby="material-official"]');
		await expect(officialRecordSection).toBeVisible();
		const previousOfficialBody = await officialRecordSection.locator('p').last().innerText();

		const correctionPanel = page.locator('[aria-labelledby="session-correction-draft-heading"]');
		const publishCorrectedButton = page.getByRole('button', { name: 'Publish corrected version' });
		let hasCorrectedPublicationReady = true;
		try {
			await expect(publishCorrectedButton).toBeVisible({ timeout: 3000 });
		} catch {
			hasCorrectedPublicationReady = false;
		}
		if (!hasCorrectedPublicationReady) {
			await correctionPanel.getByRole('button', { name: 'Start correction draft' }).click();
			await correctionPanel
				.getByRole('button', { name: /Start correction draft from v\d+/ })
				.click();
		}

		const correctionDraft = page.locator('[aria-labelledby="correction-draft-heading"]');
		await expect(correctionDraft.getByRole('heading', { name: 'Correction draft' })).toBeVisible();
		const correctedText = 'Browser corrected official publication.';
		await correctionDraft.getByRole('textbox', { name: 'Recap' }).fill(correctedText);
		await correctionDraft.getByRole('button', { name: 'Save draft revision' }).click();
		let saveOutcome = await waitForCorrectionDraftSaveOutcome(correctionDraft);
		if (saveOutcome === 'stale') {
			await correctionDraft.getByRole('button', { name: 'Load latest saved draft' }).click();
			await expect(
				correctionDraft.getByRole('heading', { name: 'A newer saved draft exists.' })
			).not.toBeVisible();
			await correctionDraft.getByRole('textbox', { name: 'Recap' }).fill(correctedText);
			await correctionDraft.getByRole('button', { name: 'Save draft revision' }).click();
			saveOutcome = await waitForCorrectionDraftSaveOutcome(correctionDraft);
		}
		expect(saveOutcome).toBe('saved');
		await expect(correctionDraft.getByText('Draft revision saved.')).toBeVisible();

		const correctedPublicationPanel = page.locator(
			'[aria-labelledby="session-corrected-publication-heading"]'
		);
		await expect(
			correctedPublicationPanel.getByRole('heading', { name: 'Corrected publication' })
		).toBeVisible();
		await expect(correctedPublicationPanel.getByText(/Create official version \d+/)).toBeVisible();
		await expect(
			correctedPublicationPanel.getByText(/Source correction draft draft-campaign-log-revision/)
		).toBeVisible();
		await expect(
			correctedPublicationPanel.getByText('Raw audio is excluded from this published version.')
		).toBeVisible();
		await expect(
			correctedPublicationPanel.getByText(
				'Unsaved local correction edits are not included. Save the correction draft first to publish them.'
			)
		).toBeVisible();

		await correctedPublicationPanel
			.getByRole('button', { name: 'Publish corrected version' })
			.click();
		await expect(
			correctedPublicationPanel.getByRole('heading', { name: 'Publish corrected version?' })
		).toBeVisible();
		await expect(
			correctedPublicationPanel.getByText(/Official v\d+ and older versions remain available\./)
		).toBeVisible();
		await correctedPublicationPanel
			.getByRole('button', { name: /Publish corrected version v\d+/ })
			.click();

		await expect(
			correctedPublicationPanel.getByRole('heading', {
				name: /Corrected version \d+ published\./
			})
		).toBeVisible();
		await expect(officialRecordSection.getByText(/Official v\d+/)).toBeVisible();
		await expect(officialRecordSection.getByText(correctedText)).toBeVisible();
		await expect(officialRecordSection.getByText(previousOfficialBody)).not.toBeVisible();

		const versionHistory = page.locator('[aria-labelledby="session-version-history-heading"]');
		await expect(versionHistory.getByText(/current corrected version/)).toBeVisible();
		await expect(
			versionHistory.locator('[data-slot="badge"]').filter({ hasText: /older official/ })
		).toBeVisible();
		await expect(versionHistory.getByText(previousOfficialBody)).toBeVisible();
		await expect(page.getByText('Compare')).not.toBeVisible();
		await expect(page.getByText('Restore')).not.toBeVisible();
		await expect(page.getByText('Delete published version')).not.toBeVisible();
		const hasNoHorizontalOverflow = await page.evaluate(
			() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
		);
		expect(hasNoHorizontalOverflow).toBe(true);
	});
});

test.describe('US-018 member-facing unpublished draft deletion UI', () => {
	test('an invited member deletes an unpublished draft and removed artifacts stay out of routes', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		await expect(page.getByRole('link', { name: 'Unpublished draft session' })).toBeVisible();

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-unpublished`);

		const deletionPanel = page.locator('[aria-labelledby="unpublished-session-deletion-heading"]');
		await expect(page.getByRole('heading', { name: 'Unpublished draft session' })).toBeVisible();
		await expect(
			deletionPanel.getByRole('heading', { name: 'Delete unpublished draft' })
		).toBeVisible();
		await expect(deletionPanel.getByText('Product-accessible raw audio')).toBeVisible();
		await expect(deletionPanel.getByText('Draft transcript')).toBeVisible();
		await expect(deletionPanel.getByText('Generated campaign log')).toBeVisible();
		await expect(deletionPanel.getByText('Generated draft revisions')).toBeVisible();
		await expect(page.getByText('session-unpublished.webm')).toBeVisible();
		await expect(page.getByText('Unpublished deletion transcript for the table.')).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).toBeVisible();
		await expectNoPrivateUploadLeak(page);

		await deletionPanel.getByRole('button', { name: 'Delete unpublished draft' }).click();
		await expect(
			deletionPanel.getByRole('heading', { name: 'Delete Unpublished draft session?' })
		).toBeVisible();
		await expect(
			deletionPanel.getByText(
				'This removes the unpublished draft from the campaign workspace for table members.'
			)
		).toBeVisible();
		await deletionPanel.getByRole('button', { name: 'Cancel deletion' }).click();
		await expect(
			deletionPanel.getByRole('heading', { name: 'Delete Unpublished draft session?' })
		).not.toBeVisible();
		await expect(page.getByText('session-unpublished.webm')).toBeVisible();

		await deletionPanel.getByRole('button', { name: 'Delete unpublished draft' }).click();
		await deletionPanel.getByRole('button', { name: 'Confirm deletion' }).click();

		await expect(page.getByText(/Unpublished draft deleted\.|Session unavailable/)).toBeVisible();
		await expect(page.getByText('session-unpublished.webm')).not.toBeVisible();
		await expect(
			page.getByText('Unpublished deletion transcript for the table.')
		).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
		await expectNoPrivateUploadLeak(page);
		const hasNoHorizontalOverflow = await page.evaluate(
			() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
		);
		expect(hasNoHorizontalOverflow).toBe(true);

		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		await expect(page.getByRole('link', { name: 'Unpublished draft session' })).not.toBeVisible();
		await expect(
			page.getByText('Unpublished deletion transcript for the table.')
		).not.toBeVisible();

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-unpublished`);
		await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
		await expect(page.getByText('session-unpublished.webm')).not.toBeVisible();
		await expect(
			page.getByText('Unpublished deletion transcript for the table.')
		).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
	});

	test('published sessions do not expose destructive unpublished controls', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		const publishedDeletionPanel = page.locator(
			'[aria-labelledby="unpublished-session-deletion-heading"]'
		);
		await expect(
			publishedDeletionPanel.getByRole('heading', {
				name: 'Published record deletion deferred'
			})
		).toBeVisible();
		await expect(
			publishedDeletionPanel.getByText('Official records stay available in this MVP.')
		).toBeVisible();
		await expect(
			publishedDeletionPanel.getByRole('button', { name: 'Delete unpublished draft' })
		).not.toBeVisible();
		await expect(page.getByText('Stable published version')).toBeVisible();
		await expect(page.getByText('Delete published version')).not.toBeVisible();
	});

	test('a non-member direct link does not expose deletion controls, active steps, or unpublished material', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-non-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-processing-delete`);

		await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Delete unpublished draft' })).not.toBeVisible();
		await expect(page.getByRole('button', { name: 'Delete in-progress draft' })).not.toBeVisible();
		await expect(page.getByText('Transcribing', { exact: true })).not.toBeVisible();
		await expect(page.getByText('Generating campaign log', { exact: true })).not.toBeVisible();
		await expect(page.getByText('Generating Campaign Log', { exact: true })).not.toBeVisible();
		await expect(page.getByText('session-unpublished.webm')).not.toBeVisible();
		await expect(
			page.getByText('Unpublished deletion transcript for the table.')
		).not.toBeVisible();
		await expect(page.getByText('Unpublished draft clue')).not.toBeVisible();
		await expect(page.locator('body')).not.toContainText('processing-job');
		await expect(page.locator('body')).not.toContainText('provider');
	});
});

test.describe('US-019 member-facing active-processing deletion UI', () => {
	for (const scenario of [
		{
			sessionId: 'session-processing-delete',
			title: 'Processing deletion draft',
			statusLabel: 'Transcribing',
			activeStepLabel: 'Transcribing'
		},
		{
			sessionId: 'session-processing-campaign-log-delete',
			title: 'Campaign-log processing deletion draft',
			statusLabel: 'Generating Campaign Log',
			activeStepLabel: 'Generating campaign log'
		}
	]) {
		test(`an invited member deletes an active ${scenario.activeStepLabel.toLowerCase()} draft and removed artifacts stay out of routes`, async ({
			context,
			page
		}) => {
			await authenticateAs(context, 'person-member');

			await page.setViewportSize({ width: 390, height: 844 });
			await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/${scenario.sessionId}`);

			await expect(page.getByRole('heading', { name: scenario.title })).toBeVisible();
			await expect(
				page
					.getByRole('region', { name: 'Processing status' })
					.getByText(scenario.statusLabel, { exact: true })
			).toBeVisible();
			const deletionPanel = page.locator(
				'[aria-labelledby="unpublished-session-deletion-heading"]'
			);
			await expect(
				deletionPanel.getByRole('heading', { name: 'Delete in-progress draft' })
			).toBeVisible();
			await expect(
				deletionPanel.getByText('Processing for this draft will no longer update the workspace.')
			).toBeVisible();
			await expect(
				deletionPanel.getByText('Late processing results will not recreate the draft.')
			).toBeVisible();
			await expect(deletionPanel.getByText('Product-accessible raw audio')).toBeVisible();
			await expect(deletionPanel.getByText('Draft transcript')).toBeVisible();
			await expect(deletionPanel.getByText('Generated campaign log')).toBeVisible();
			await expect(deletionPanel.getByText('Generated draft revisions')).toBeVisible();
			await expect(page.getByText('session-unpublished.webm')).toBeVisible();
			await expect(page.getByText('Unpublished deletion transcript for the table.')).toBeVisible();
			await expectNoPrivateUploadLeak(page);
			await expect(page.locator('body')).not.toContainText('processing-job');
			await expect(page.locator('body')).not.toContainText('provider');

			await deletionPanel.getByRole('button', { name: 'Delete in-progress draft' }).click();
			await expect(
				deletionPanel.getByRole('heading', { name: 'Delete in-progress draft?' })
			).toBeVisible();
			await expect(deletionPanel.getByText(`${scenario.title} is still processing.`)).toBeVisible();
			await expect(
				deletionPanel.getByText(`Active step: ${scenario.activeStepLabel}`)
			).toBeVisible();
			await expect(
				deletionPanel.getByText('Late processing results will be ignored for this deleted draft.')
			).toBeVisible();
			await expect(
				deletionPanel.getByText('Background processing cleanup is handled separately.')
			).toBeVisible();

			await deletionPanel.getByRole('button', { name: 'Cancel deletion' }).click();
			await expect(
				deletionPanel.getByRole('heading', { name: 'Delete in-progress draft?' })
			).not.toBeVisible();
			await expect(page.getByText('session-unpublished.webm')).toBeVisible();

			await deletionPanel.getByRole('button', { name: 'Delete in-progress draft' }).click();
			await deletionPanel.getByRole('button', { name: 'Delete in-progress draft' }).click();

			await expect(page.getByText(/In-progress draft deleted\.|Session unavailable/)).toBeVisible();
			await expect(page.getByText('session-unpublished.webm')).not.toBeVisible();
			await expect(
				page.getByText('Unpublished deletion transcript for the table.')
			).not.toBeVisible();
			await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
			await expectNoPrivateUploadLeak(page);
			let hasNoHorizontalOverflow = await page.evaluate(
				() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
			);
			expect(hasNoHorizontalOverflow).toBe(true);

			await page.goto(`${appUrl}/campaigns/campaign-m001`);
			await expect(page.getByRole('link', { name: scenario.title, exact: true })).not.toBeVisible();
			await expect(
				page.getByText('Unpublished deletion transcript for the table.')
			).not.toBeVisible();

			await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/${scenario.sessionId}`);
			await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
			await expect(
				page.getByRole('button', { name: 'Delete in-progress draft' })
			).not.toBeVisible();
			await expect(page.getByText(scenario.activeStepLabel, { exact: true })).not.toBeVisible();
			await expect(page.getByText(scenario.statusLabel, { exact: true })).not.toBeVisible();
			await expect(page.getByText('session-unpublished.webm')).not.toBeVisible();
			await expect(
				page.getByText('Unpublished deletion transcript for the table.')
			).not.toBeVisible();
			await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
			await expect(page.locator('body')).not.toContainText('processing-job');
			await expect(page.locator('body')).not.toContainText('provider');
			hasNoHorizontalOverflow = await page.evaluate(
				() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
			);
			expect(hasNoHorizontalOverflow).toBe(true);
		});
	}
});

async function completeFakeUpload(page: Page, fileName: string) {
	await page.getByLabel('Session audio file').setInputFiles({
		name: fileName,
		mimeType: 'audio/webm',
		buffer: Buffer.alloc(1024)
	});
	await page.getByRole('button', { name: 'Start upload' }).click();
	await expect(page.getByText('Multipart upload ready')).toBeVisible();
	await page.getByRole('button', { name: 'Complete upload' }).click();
	await expect(page.getByText('Upload accepted')).toBeVisible();
	await expect(page.getByText(fileName)).toBeVisible();
}

async function expectNoPrivateUploadLeak(page: Page) {
	await expect(page.locator('body')).not.toContainText('private/raw-audio');
	await expect(page.locator('body')).not.toContainText('storageKey');
	await expect(page.locator('body')).not.toContainText('downloadUrl');
	await expect(page.locator('a[href*="raw-audio"]')).toHaveCount(0);
	await expect(page.locator('a[href*="upload-token"]')).toHaveCount(0);
}

async function authenticateAs(context: BrowserContext, personId: string) {
	await context.addCookies([
		{
			name: 'mementos_person_id',
			value: personId,
			domain: '127.0.0.1',
			path: '/'
		}
	]);
}

async function waitForCorrectionDraftSaveOutcome(
	correctionDraft: Locator
): Promise<'saved' | 'stale'> {
	const saved = correctionDraft.getByText('Draft revision saved.');
	const stale = correctionDraft.getByRole('heading', { name: 'A newer saved draft exists.' });

	await expect
		.poll(
			async () => {
				if (await saved.isVisible()) {
					return 'saved';
				}

				if (await stale.isVisible()) {
					return 'stale';
				}

				return 'pending';
			},
			{ timeout: 5000 }
		)
		.not.toBe('pending');

	return (await stale.isVisible()) ? 'stale' : 'saved';
}
