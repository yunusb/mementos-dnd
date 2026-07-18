import { Buffer } from 'node:buffer';

import { expect, test, type BrowserContext, type Locator, type Page } from '@playwright/test';

const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56001';
const editableSessionUrl = `${appUrl}/campaigns/campaign-m001/sessions/session-mvp-e2e`;

test.describe('Campaign record workspace and session navigation', () => {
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
		await expect(page.getByRole('heading', { name: 'Ashen Coast' })).toBeVisible();
		await expect(page.getByText('Ashen Coast', { exact: true })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Create the first session' })).toBeVisible();

		await page.getByLabel('Session title').fill('Session zero');
		await page.getByRole('button', { name: 'Create session' }).click();

		await expect(page).toHaveURL(/\/campaigns\/campaign-local-\d+\/sessions\/session-local-\d+$/);
		await expect(page.getByText('Ashen Coast', { exact: true })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Session zero' })).toBeVisible();
		await expectSessionMode(page, 'Overview');
		await expect(page.getByRole('heading', { name: 'Session audio upload' })).toBeVisible();
		await expect(page.getByText('No draft yet')).toBeVisible();
		await expectNoPrivateUploadLeak(page);
	});

	test('an invited table member can navigate from campaign sessions to all session materials', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001`);

		await expect(page.getByRole('heading', { name: 'The Ashen Coast' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'The Broken Bridge', exact: true })).toBeVisible();
		await expect(page.getByText('Official v2')).toBeVisible();
		const sessionOneListItem = page
			.locator('li')
			.filter({ has: page.getByRole('link', { name: 'The Broken Bridge', exact: true }) });
		await expect(sessionOneListItem.getByText('No processing yet')).not.toBeVisible();

		await sessionOneListItem.getByRole('link', { name: 'The Broken Bridge', exact: true }).click();

		await expect(page.getByRole('heading', { name: 'The Broken Bridge' })).toBeVisible();
		await openSessionMode(page, 'Overview');
		const processingStatus = page.getByRole('region', { name: 'Processing status' });
		await expect(processingStatus.getByText('No active processing')).toBeVisible();
		await expect(processingStatus.getByText('Upload is the next step.')).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Raw audio' })).toBeVisible();
		await expect(page.getByText('session-001.webm')).toBeVisible();

		await openSessionMode(page, 'Evidence');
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

		await openSessionMode(page, 'Chronicle');
		await expect(
			page.getByRole('heading', { name: 'Official session record', exact: true })
		).toBeVisible();
		await expect(
			page
				.getByRole('region', { name: 'Official session record', exact: true })
				.getByText('Latest official account.')
		).toBeVisible();

		await openSessionMode(page, 'History');
		await expect(page.locator('[aria-labelledby="session-version-history-heading"]')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Start correction draft' })).toBeVisible();

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		await openSessionMode(page, 'Chronicle');
		await expect(
			page.getByRole('region', { name: 'Official session record', exact: true })
		).toBeVisible();
		await expect(page.locator('[aria-labelledby="draft-transcript-heading"]')).not.toBeVisible();
		await expect(
			page.locator('[aria-labelledby="session-version-history-heading"]')
		).not.toBeVisible();

		await openSessionMode(page, 'Evidence');
		const transcriptSection = page.locator('[aria-labelledby="draft-transcript-heading"]');
		await expect(transcriptSection.getByText('Speaker 1')).toBeVisible();
		await expect(
			transcriptSection.getByRole('searchbox', { name: 'Search transcript' })
		).toBeVisible();
		const hasNoHorizontalOverflow = await page.evaluate(
			() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
		);
		expect(hasNoHorizontalOverflow).toBe(true);
		await expect(
			page.getByRole('region', { name: 'Official session record', exact: true })
		).not.toBeVisible();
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

		await expect(page.getByRole('heading', { name: 'Private campaign workspace' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'No visible sessions' })).toBeVisible();
		await expect(page.getByRole('link', { name: /The Broken Bridge/ })).not.toBeVisible();
		await expect(page.getByText('Official v2')).not.toBeVisible();
		await expect(page.getByText('A draft transcript for the table.')).not.toBeVisible();
		await expect(page.getByText('Speaker 1')).not.toBeVisible();
		await expect(page.getByText('The party crossed the old bridge.')).not.toBeVisible();
		await expect(page.getByText('Return to the chapel')).not.toBeVisible();
		await expect(page.getByText('Latest official account.')).not.toBeVisible();
	});
});

test.describe('Session audio upload', () => {
	test('an invited table member can complete a fake upload and revisit the accepted state', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await openUploadControls(page);
		await expect(page.getByRole('heading', { name: 'Session audio upload' })).toBeVisible();
		await page.getByLabel('Session audio file').setInputFiles({
			name: 'table-session.webm',
			mimeType: 'audio/webm',
			buffer: Buffer.alloc(1024 * 1024)
		});

		await page.getByRole('button', { name: 'Start upload' }).click();
		await expect(page.getByText('Upload accepted')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Complete upload' })).not.toBeVisible();
		await expect(page.getByText('table-session.webm')).toBeVisible();
		await expect(page.getByText('Processing can continue after you leave.')).toBeVisible();
		await expect(page.getByLabel('Session audio file')).not.toBeVisible();
		await expect(page.getByRole('button', { name: 'Start upload' })).not.toBeVisible();
		await expect(page.getByRole('button', { name: 'Choose replacement recording' })).toBeVisible();
		await expectNoPrivateUploadLeak(page);

		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await openUploadControls(page);

		await expect(page.getByText('Upload accepted')).toBeVisible();
		await expect(page.getByText('table-session.webm')).toBeVisible();
		await expect(page.getByLabel('Session audio file')).not.toBeVisible();
		await expect(page.getByRole('button', { name: 'Choose replacement recording' })).toBeVisible();
		await expectNoPrivateUploadLeak(page);
	});

	test('an unsupported upload shows a clear failure state', async ({ context, page }) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await openUploadControls(page);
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

	test('the fourth accepted upload succeeds because accepted history is not an eligibility input', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-fourth-upload');

		await page.goto(appUrl);
		await page.getByLabel('Campaign name').fill('Fourth Upload Table');
		await page.getByRole('button', { name: 'Create campaign' }).click();
		await page.getByLabel('Session title').fill('Accepted history session');
		await page.getByRole('button', { name: 'Create session' }).click();

		await completeFakeUpload(page, 'guardrail-1.webm');
		await completeFakeUpload(page, 'guardrail-2.webm');
		await completeFakeUpload(page, 'guardrail-3.webm');

		await completeFakeUpload(page, 'guardrail-4.webm');
		await expect(page.getByText('Upload accepted')).toBeVisible();
		await expectNoPrivateUploadLeak(page);

		await page.reload();
		await openSessionMode(page, 'Overview');
		await openUploadControls(page);
		await expect(page.getByText('guardrail-4.webm')).toBeVisible();
	});

	test('a non-member cannot use the upload path', async ({ context, page }) => {
		await authenticateAs(context, 'person-non-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Session audio upload' })).not.toBeVisible();
		await expect(page.getByLabel('Session audio file')).not.toBeVisible();
	});
});

test.describe('Processing status', () => {
	test('MVP happy path links accepted upload processing to reviewable generated materials', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-mvp-e2e');

		const sessionUrl = `${appUrl}/campaigns/campaign-m001/sessions/session-mvp-e2e`;
		await page.goto(sessionUrl);

		await expect(page.getByRole('heading', { name: 'The Lantern Below' })).toBeVisible();
		await expect(page.getByText('A draft transcript for the table.')).not.toBeVisible();
		await expect(page.getByText('Return to the chapel')).not.toBeVisible();

		await completeFakeUpload(page, 'mvp-happy-path.webm');
		await expectNoPrivateUploadLeak(page);

		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		const sessionListItem = page
			.locator('li')
			.filter({ has: page.getByRole('link', { name: 'The Lantern Below' }) });
		await expect(sessionListItem.getByText('Ready for review')).toBeVisible();
		await sessionListItem.getByRole('link', { name: 'The Lantern Below', exact: true }).click();

		await openSessionMode(page, 'Overview');
		const statusRegion = page.getByRole('region', { name: 'Processing status' });
		await expect(statusRegion.getByText('Ready for review', { exact: true })).toBeVisible();
		await expect(statusRegion.getByText('Draft transcript and draft campaign log')).toBeVisible();

		await openSessionMode(page, 'Evidence');
		const transcriptSection = page.locator('[aria-labelledby="draft-transcript-heading"]');
		await expect(transcriptSection.getByText('A draft transcript for the table.')).toBeVisible();
		await expect(transcriptSection.getByText('Speaker 1')).toBeVisible();
		await expect(
			transcriptSection.getByRole('button', { name: 'Correct transcript' })
		).toBeVisible();

		await openSessionMode(page, 'Chronicle');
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
			campaignLogSection.getByText('The party crossed the old bridge before dawn.')
		).toBeVisible();
		await expect(
			campaignLogSection.getByText('Follow the rune clue before nightfall.')
		).toBeVisible();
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
			.filter({ has: page.getByRole('link', { name: /The Broken Bridge/ }) });
		await expect(sessionOneListItem.getByText('Ready for review')).toBeVisible();

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		await openSessionMode(page, 'Overview');
		const statusRegion = page.getByRole('region', { name: 'Processing status' });
		await expect(statusRegion).toBeVisible();
		await expect(statusRegion.getByText('Ready for review', { exact: true })).toBeVisible();
		await expect(statusRegion.getByText('Draft transcript and draft campaign log')).toBeVisible();

		const statusBox = await statusRegion.boundingBox();
		const rawAudioBox = await page.getByRole('heading', { name: 'Raw audio' }).boundingBox();

		expect(statusBox).not.toBeNull();
		expect(rawAudioBox).not.toBeNull();
		expect(statusBox?.y).toBeLessThan(rawAudioBox?.y ?? Number.POSITIVE_INFINITY);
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

test.describe('Processing retry', () => {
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
				'Transcript failed. Retry will use the retained raw audio. No re-upload is needed.'
			)
		).toBeVisible();
		await expect(statusRegion.getByRole('button', { name: 'Retry transcription' })).toBeVisible();

		await statusRegion.getByRole('button', { name: 'Retry transcription' }).click();

		await expect(statusRegion.getByText('Ready for review', { exact: true })).toBeVisible();
		await expect(
			statusRegion.getByText('Retry finished. Draft materials are ready for review.')
		).toBeVisible();
		await expect(
			statusRegion.getByRole('button', { name: 'Retry transcription' })
		).not.toBeVisible();
		await expect(page.getByText('Replace retained audio', { exact: true })).toBeVisible();
		await openUploadControls(page);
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
				'Campaign log failed. Retry will use the existing draft transcript. Transcription will not rerun.'
			)
		).toBeVisible();
		await expect(
			statusRegion.getByRole('button', { name: 'Retry campaign-log generation' })
		).toBeVisible();

		await openSessionMode(page, 'Evidence');
		const transcriptSection = page.locator('[aria-labelledby="draft-transcript-heading"]');
		await expect(transcriptSection).toBeVisible();
		await expect(transcriptSection.getByText('A draft transcript for the table.')).toBeVisible();

		await openUploadControls(page);
		await expect(page.getByText('Private recording retained')).toBeVisible();
		await expect(page.getByText('us008-fail-campaign-log.webm')).toBeVisible();
		await expect(page.getByText('Retained private recording')).toBeVisible();
		await expect(page.getByText('session-001.webm')).toBeVisible();
		const hasNoHorizontalOverflow = await page.evaluate(
			() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
		);
		expect(hasNoHorizontalOverflow).toBe(true);
		await openSessionMode(page, 'Chronicle');
		await expect(page.getByText('Stable published version')).toBeVisible();
		await openSessionMode(page, 'Overview');

		await statusRegion.getByRole('button', { name: 'Retry campaign-log generation' }).click();

		await expect(statusRegion.getByText('Ready for review', { exact: true })).toBeVisible();
		await expect(
			statusRegion.getByText('Retry finished. Draft materials are ready for review.')
		).toBeVisible();
		await openSessionMode(page, 'Chronicle');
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

test.describe('Vocabulary hints', () => {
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

		await page.getByRole('textbox', { name: 'Vocabulary hint' }).fill('Greyfen');
		await page.getByRole('button', { name: 'Add hint' }).click();

		await expect(page.getByText('Greyfen')).toBeVisible();
		await expect(page.getByText('No vocabulary hints yet')).not.toBeVisible();

		await page.getByLabel('Edit vocabulary hint Greyfen').fill('Captain Nyra Valeborn');
		await page.getByRole('button', { name: 'Save Greyfen' }).click();

		await expect(page.getByText('Captain Nyra Valeborn')).toBeVisible();
		await expect(page.getByText('Greyfen')).not.toBeVisible();

		await page.getByRole('button', { name: 'Remove Captain Nyra Valeborn' }).click();

		await expect(page.getByText('Captain Nyra Valeborn')).not.toBeVisible();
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
		await expect(page.getByText('Captain Nyra Valeborn')).not.toBeVisible();
	});
});

test.describe('Transcript correction', () => {
	test('an invited table member can correct the draft transcript while unsaved edits stay local', async ({
		browser,
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await openSessionMode(page, 'Evidence');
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
			await openSessionMode(otherMemberPage, 'Evidence');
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
			await openSessionMode(page, 'Evidence');
			await expect(
				page.locator('[aria-labelledby="draft-transcript-heading"]').getByText(correctedText)
			).toBeVisible();

			await otherMemberPage.reload();
			await openSessionMode(otherMemberPage, 'Evidence');
			await expect(otherTranscriptSection.getByText(correctedText)).toBeVisible();
		} finally {
			await otherContext.close();
		}
	});
});

test.describe('Speaker label mapping', () => {
	test('an invited table member can map draft transcript speaker labels while unsaved edits stay local', async ({
		browser,
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await openSessionMode(page, 'Evidence');
		const transcriptSection = page.locator('[aria-labelledby="draft-transcript-heading"]');
		await expect(transcriptSection.getByText('Speaker 1')).toBeVisible();
		await expect(page.locator('[aria-labelledby="draft-campaign-log-heading"]')).not.toBeVisible();
		await expect(
			page.getByRole('region', { name: 'Official session record', exact: true })
		).not.toBeVisible();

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
			await openSessionMode(otherMemberPage, 'Evidence');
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
			await expect(
				page.locator('[aria-labelledby="draft-campaign-log-heading"]')
			).not.toBeVisible();
			await expect(
				page.getByRole('region', { name: 'Official session record', exact: true })
			).not.toBeVisible();

			await page.goto(`${appUrl}/campaigns/campaign-m001`);
			await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
			await openSessionMode(page, 'Evidence');
			await expect(
				page.locator('[aria-labelledby="draft-transcript-heading"]').getByText(mappedLabel)
			).toBeVisible();

			await otherMemberPage.reload();
			await openSessionMode(otherMemberPage, 'Evidence');
			await expect(otherTranscriptSection.getByText(mappedLabel)).toBeVisible();
		} finally {
			await otherContext.close();
		}
	});
});

test.describe('Campaign-log section review', () => {
	test('an invited table member reviews draft campaign-log sections as primary material', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(editableSessionUrl);
		await openSessionMode(page, 'Chronicle');

		const campaignLogSection = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
		const transcriptSection = page.locator('[aria-labelledby="draft-transcript-heading"]');
		await expect(campaignLogSection).toBeVisible();
		await expect(transcriptSection).not.toBeVisible();
		await expect(
			page.getByRole('region', { name: 'Official session record', exact: true })
		).not.toBeVisible();
		await expect(campaignLogSection.getByText('Draft, not official')).toBeVisible();
		await expect(campaignLogSection.getByText('Latest saved draft', { exact: true })).toBeVisible();
		await expect(campaignLogSection.getByText('Reviewing latest saved draft.')).toBeVisible();
		await expect(campaignLogSection.getByRole('button', { name: 'Edit chronicle' })).toBeVisible();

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
			campaignLogSection.getByText('The party crossed the old bridge before dawn.')
		).toBeVisible();
		await expect(campaignLogSection.getByRole('textbox', { name: 'Recap' })).not.toBeVisible();
		await expect(
			campaignLogSection.getByRole('button', { name: /publish|approve|compare|restore/i })
		).toHaveCount(0);

		await sectionOverview.getByRole('link', { name: 'Next-session hooks' }).click();
		await expect(
			campaignLogSection.getByRole('heading', { name: 'Next-session hooks' })
		).toBeVisible();
		await expect(
			campaignLogSection.getByText('Follow the rune clue before nightfall.')
		).toBeVisible();
		await expect(
			page.getByRole('region', { name: 'Official session record', exact: true })
		).not.toBeVisible();

		await sectionOverview.getByRole('link', { name: 'Recap' }).click();
		await campaignLogSection.getByRole('button', { name: 'Edit chronicle' }).click();
		await expect(campaignLogSection.getByRole('textbox', { name: 'Recap' })).toHaveValue(
			/The party crossed the old bridge before dawn/
		);
		await expect(
			campaignLogSection.getByRole('button', { name: 'Save draft revision' })
		).toBeDisabled();
		await expect(
			page.getByRole('region', { name: 'Official session record', exact: true })
		).not.toBeVisible();

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(editableSessionUrl);
		await openSessionMode(page, 'Chronicle');
		const mobileCampaignLogSection = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
		await expect(
			mobileCampaignLogSection.getByRole('navigation', {
				name: 'Campaign log section overview'
			})
		).not.toBeVisible();
		await expect(
			mobileCampaignLogSection.getByRole('heading', { name: 'Next-session hooks' })
		).toBeVisible();
		await expect(page.locator('[aria-labelledby="draft-transcript-heading"]')).not.toBeVisible();
		await expect(
			mobileCampaignLogSection.getByRole('button', { name: 'Edit chronicle' })
		).toBeVisible();
		const hasNoHorizontalOverflow = await page.evaluate(
			() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
		);
		expect(hasNoHorizontalOverflow).toBe(true);
		await openSessionMode(page, 'Evidence');
		await expect(page.locator('[aria-labelledby="draft-transcript-heading"]')).toBeVisible();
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

test.describe('Campaign-log draft revision editor', () => {
	test('an invited table member saves a draft revision and another member sees it as latest', async ({
		browser,
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(editableSessionUrl);

		const campaignLogSection = await openChronicleEditor(page);
		await expect(campaignLogSection.getByText('Latest saved draft', { exact: true })).toBeVisible();
		await expect(campaignLogSection.getByText('Editing latest saved draft.')).toBeVisible();
		await expect(
			campaignLogSection.getByRole('button', { name: 'Save draft revision' })
		).toBeDisabled();

		await expect(
			page.getByRole('region', { name: 'Official session record', exact: true })
		).not.toBeVisible();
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
			await otherPage.goto(editableSessionUrl);
			const otherCampaignLogSection = await openChronicleEditor(otherPage);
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
			await expect(
				page.getByRole('region', { name: 'Official session record', exact: true })
			).not.toBeVisible();
			await expect(
				campaignLogSection.getByRole('button', { name: /publish|approve|compare|restore/i })
			).toHaveCount(0);

			await otherPage.reload();
			await openChronicleEditor(otherPage);
			await expect(otherCampaignLogSection.getByRole('textbox', { name: 'Recap' })).toHaveValue(
				savedDraftText
			);

			await page.setViewportSize({ width: 390, height: 844 });
			await page.goto(editableSessionUrl);
			const mobileCampaignLogSection = await openChronicleEditor(page);
			await expect(mobileCampaignLogSection.getByRole('textbox', { name: 'Recap' })).toHaveValue(
				savedDraftText
			);
			await expect(
				mobileCampaignLogSection.getByRole('button', { name: 'Save section changes' })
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

test.describe('Stale campaign-log draft save prevention', () => {
	test('an invited table member sees a stale-save conflict and can load the protected latest draft', async ({
		browser,
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(editableSessionUrl);

		const campaignLogSection = await openChronicleEditor(page);
		const localStaleText = 'Local stale browser draft that must stay private.';
		const newerSavedText = 'Newer protected browser draft from another member.';
		await expect(campaignLogSection.getByText('Latest saved draft', { exact: true })).toBeVisible();
		await expect(campaignLogSection.getByRole('textbox', { name: 'Recap' })).toBeVisible();
		await expect(
			page.getByRole('region', { name: 'Official session record', exact: true })
		).not.toBeVisible();
		await campaignLogSection.getByRole('textbox', { name: 'Recap' }).fill(localStaleText);

		const otherContext = await browser.newContext();
		try {
			await authenticateAs(otherContext, 'person-guardrail');
			const otherPage = await otherContext.newPage();
			await otherPage.goto(editableSessionUrl);
			const otherCampaignLogSection = await openChronicleEditor(otherPage);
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
				campaignLogSection.getByText(/Latest saved draft saved by a table member/)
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
			await expect(
				page.getByRole('region', { name: 'Official session record', exact: true })
			).not.toBeVisible();

			await campaignLogSection.getByRole('button', { name: 'Load latest saved draft' }).click();
			await expect(campaignLogSection.getByRole('textbox', { name: 'Recap' })).toHaveValue(
				newerSavedText
			);
			await expect(campaignLogSection.getByText(localStaleText)).not.toBeVisible();

			await page.reload();
			await openChronicleEditor(page);
			await expect(campaignLogSection.getByRole('textbox', { name: 'Recap' })).toHaveValue(
				newerSavedText
			);
			await expect(campaignLogSection.getByText(localStaleText)).not.toBeVisible();

			await page.setViewportSize({ width: 390, height: 844 });
			await page.reload();
			await openChronicleEditor(page);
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

test.describe('Publication workflow', () => {
	test('an invited member publishes the latest saved draft while another member keeps unsaved local edits', async ({
		browser,
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(editableSessionUrl);

		const aliceCampaignLogSection = await openChronicleEditor(page);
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
			await publisherPage.goto(editableSessionUrl);

			const publisherCampaignLogSection = await openChronicleEditor(publisherPage);
			await publisherCampaignLogSection
				.getByRole('textbox', { name: 'Recap' })
				.fill(savedPublicationText);
			await publisherCampaignLogSection
				.getByRole('button', { name: 'Save draft revision' })
				.click();
			await expect(publisherCampaignLogSection.getByText('Draft revision saved.')).toBeVisible();

			await publisherPage.setViewportSize({ width: 390, height: 844 });
			await publisherPage.reload();
			await openSessionMode(publisherPage, 'Chronicle');

			const publicationPanel = publisherPage.locator(
				'[aria-labelledby="session-publication-heading"]'
			);
			await expect(
				publicationPanel.getByRole('heading', { name: 'Publish official session record' })
			).toBeVisible();
			await expect(publicationPanel.getByText(/Create official version \d+/)).toBeVisible();
			await expect(publicationPanel.getByText('Latest saved draft selected')).toBeVisible();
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
				publicationPanel
					.getByRole('alert')
					.getByText('Transcript evidence will be preserved with this official version.')
			).toBeVisible();

			await publicationPanel.getByRole('button', { name: /Publish version \d+/ }).click();

			await expect(
				publicationPanel.getByRole('heading', { name: /Official version \d+ published\./ })
			).toBeVisible();
			const officialRecordSection = publisherPage.getByRole('region', {
				name: 'Official session record',
				exact: true
			});
			await expect(officialRecordSection.getByText(/Official v\d+/, { exact: true })).toBeVisible();
			await expect(officialRecordSection.getByText(savedPublicationText)).toBeVisible();
			await expect(officialRecordSection.getByText(aliceUnsavedText)).not.toBeVisible();

			await publisherPage.reload();
			await expect(officialRecordSection.getByText(/Official v\d+/, { exact: true })).toBeVisible();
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

test.describe('Correction draft workflow', () => {
	test('a newer official version prevents correction work from using the stale source', async ({
		browser,
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await openSessionMode(page, 'History');

		const correctionPanel = page.locator('[aria-labelledby="session-correction-draft-heading"]');
		await expect(
			correctionPanel.getByRole('heading', { name: 'Start correction draft' })
		).toBeVisible();
		await correctionPanel.getByRole('button', { name: 'Start correction draft' }).click();
		const originalConfirmation = correctionPanel.getByRole('heading', {
			name: /Start correction draft from official v\d+\?/
		});
		await expect(originalConfirmation).toBeVisible();
		const originalVersion = (await originalConfirmation.innerText()).match(/v(\d+)/)?.[1];
		expect(originalVersion).toBeDefined();

		const otherContext = await browser.newContext();
		let publishedVersion: string | undefined;
		try {
			await authenticateAs(otherContext, 'person-guardrail');
			const publisherPage = await otherContext.newPage();
			await publisherPage.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
			await openSessionMode(publisherPage, 'History');
			const publisherCorrectionPanel = publisherPage.locator(
				'[aria-labelledby="session-correction-draft-heading"]'
			);
			await publisherCorrectionPanel
				.getByRole('button', { name: 'Start correction draft' })
				.click();
			await publisherCorrectionPanel
				.getByRole('button', { name: /Start correction draft from v\d+/ })
				.click();
			const publisherCorrectionDraft = publisherPage.locator(
				'[aria-labelledby="correction-draft-heading"]'
			);
			await publisherCorrectionDraft.getByRole('button', { name: 'Edit chronicle' }).click();
			await publisherCorrectionDraft
				.getByRole('textbox', { name: 'Recap' })
				.fill('Conflict official update before correction.');
			await publisherCorrectionDraft.getByRole('button', { name: 'Save draft revision' }).click();
			await expect(publisherCorrectionDraft.getByText('Draft revision saved.')).toBeVisible();
			const publicationPanel = publisherPage.locator(
				'[aria-labelledby="session-corrected-publication-heading"]'
			);
			await publicationPanel.getByRole('button', { name: 'Publish corrected version' }).click();
			await publicationPanel
				.getByRole('button', { name: /Publish corrected version v\d+/ })
				.click();
			const publishedHeading = publicationPanel.getByRole('heading', {
				name: /Corrected version \d+ published\./
			});
			await expect(publishedHeading).toBeVisible();
			publishedVersion = (await publishedHeading.innerText()).match(/version (\d+)/)?.[1];
			await expect(publisherCorrectionDraft).not.toBeVisible();
		} finally {
			await otherContext.close();
		}
		expect(publishedVersion).toBeDefined();
		expect(publishedVersion).not.toBe(originalVersion);

		await expect(
			correctionPanel.getByRole('heading', {
				name: `Start correction draft from official v${originalVersion}?`
			})
		).toBeVisible();
		const confirmOriginalSource = correctionPanel.getByRole('button', {
			name: `Start correction draft from v${originalVersion}`
		});
		await expect(confirmOriginalSource).toBeVisible();
		await confirmOriginalSource.click();
		await expect(correctionPanel.getByText('Latest official version changed.')).toBeVisible();
		await expect(
			correctionPanel.getByText(`Refresh before starting from official v${publishedVersion}.`)
		).toBeVisible();
		await expect(page.locator('[aria-labelledby="correction-draft-heading"]')).not.toBeVisible();

		await correctionPanel.getByRole('button', { name: 'Refresh correction context' }).click();
		await expect(
			correctionPanel.getByRole('button', { name: 'Start correction draft' })
		).toBeVisible();
		await correctionPanel.getByRole('button', { name: 'Start correction draft' }).click();
		await expect(
			correctionPanel.getByRole('heading', {
				name: `Start correction draft from official v${publishedVersion}?`
			})
		).toBeVisible();
		await correctionPanel
			.getByRole('button', { name: `Start correction draft from v${publishedVersion}` })
			.click();

		const refreshedCorrectionDraft = page.locator('[aria-labelledby="correction-draft-heading"]');
		await expect(refreshedCorrectionDraft).toBeVisible();
		await expect(
			refreshedCorrectionDraft.getByText(`Based on official v${publishedVersion}`).first()
		).toBeVisible();
		await expect(
			refreshedCorrectionDraft.getByText(`Based on official v${originalVersion}`, { exact: true })
		).not.toBeVisible();
	});

	test('an invited member starts and edits a correction draft while official records stay stable', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await page.setViewportSize({ width: 390, height: 844 });

		await openSessionMode(page, 'Chronicle');
		const officialRecordSection = page.getByRole('region', {
			name: 'Official session record',
			exact: true
		});
		await expect(officialRecordSection).toBeVisible();
		const officialRecordBefore = await officialRecordSection.innerText();
		const correctionDraft = await openOrStartCorrectionDraft(page);
		await expect(
			correctionDraft.getByRole('heading', { name: 'Correction draft', exact: true })
		).toBeVisible();
		await expect(correctionDraft.getByText(/Based on official v\d+/).first()).toBeVisible();
		await correctionDraft.getByRole('button', { name: 'Edit chronicle' }).click();
		await expect(correctionDraft.getByRole('textbox', { name: 'Recap' })).toHaveValue(
			/Conflict official update before correction|Latest official account/
		);

		await correctionDraft
			.getByRole('textbox', { name: 'Recap' })
			.fill('Saved browser correction draft.');
		await correctionDraft.getByRole('button', { name: 'Save section changes' }).click();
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

test.describe('Corrected publication workflow', () => {
	test('an invited member publishes a saved correction draft and keeps older history readable', async ({
		context,
		page
	}, testInfo) => {
		await authenticateAs(context, 'person-member');
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await page.setViewportSize({ width: 390, height: 844 });

		await openSessionMode(page, 'Chronicle');
		const officialRecordSection = page.getByRole('region', {
			name: 'Official session record',
			exact: true
		});
		await expect(officialRecordSection).toBeVisible();
		const previousOfficialBody = await officialRecordSection
			.locator('[data-official-chronicle-section-index="01"] p')
			.last()
			.innerText();

		const correctionDraft = await openOrStartCorrectionDraft(page);
		await expect(correctionDraft.getByRole('heading', { name: 'Correction draft' })).toBeVisible();
		await correctionDraft.getByRole('button', { name: 'Edit chronicle' }).click();
		const correctedText = `Browser corrected official publication ${testInfo.workerIndex}-${testInfo.retry}-${Date.now()}.`;
		await correctionDraft.getByRole('textbox', { name: 'Recap' }).fill(correctedText);
		await correctionDraft.getByRole('button', { name: 'Save section changes' }).click();
		let saveOutcome = await waitForCorrectionDraftSaveOutcome(correctionDraft);
		if (saveOutcome === 'stale') {
			await correctionDraft.getByRole('button', { name: 'Load latest saved draft' }).click();
			await expect(
				correctionDraft.getByRole('heading', { name: 'A newer saved draft exists.' })
			).not.toBeVisible();
			await correctionDraft.getByRole('textbox', { name: 'Recap' }).fill(correctedText);
			await correctionDraft.getByRole('button', { name: 'Save section changes' }).click();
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
			correctedPublicationPanel.getByText('Latest saved correction draft selected')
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
		await expect(correctedPublicationPanel).not.toContainText('draft-campaign-log-revision-');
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

		await openSessionMode(page, 'History');
		const versionHistory = page.locator('[aria-labelledby="session-version-history-heading"]');
		await expect(versionHistory.getByText(/current corrected version/)).toBeVisible();
		const olderVersions = versionHistory.locator('details');
		const olderVersionLabels = olderVersions.getByText(/^v\d+ older official$/);
		await expect(olderVersions.locator('summary')).toContainText(/Show \d+ older official version/);
		expect(await olderVersions.getAttribute('open')).toBeNull();
		await expect(olderVersionLabels.first()).not.toBeVisible();
		await olderVersions.locator('summary').click();
		await expect(olderVersions).toHaveAttribute('open', '');
		await expect(olderVersionLabels.first()).toBeVisible();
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

test.describe('Unpublished draft deletion', () => {
	test('an invited member deletes an unpublished draft and removed artifacts stay out of routes', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		await expect(
			page.getByRole('link', { name: 'Whispers at Blackwater', exact: true })
		).toBeVisible();

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-unpublished`);

		await expect(page.getByRole('heading', { name: 'Whispers at Blackwater' })).toBeVisible();
		await openSessionMode(page, 'Chronicle');
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).toBeVisible();
		await openSessionMode(page, 'Evidence');
		await expect(page.getByText('Unpublished deletion transcript for the table.')).toBeVisible();
		await openSessionControls(page);
		const deletionPanel = page.locator('[aria-labelledby="unpublished-session-deletion-heading"]');
		await expect(
			deletionPanel.getByRole('heading', { name: 'Delete unpublished draft' })
		).toBeVisible();
		await expect(deletionPanel.getByText('Product-accessible raw audio')).toBeVisible();
		await expect(deletionPanel.getByText('Draft transcript')).toBeVisible();
		await expect(deletionPanel.getByText('Generated campaign log')).toBeVisible();
		await expect(deletionPanel.getByText('Generated draft revisions')).toBeVisible();
		await expect(page.getByText('session-unpublished.webm')).toBeVisible();
		await expect(
			page.getByText('Unpublished deletion transcript for the table.')
		).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
		await expectNoPrivateUploadLeak(page);

		await deletionPanel.getByRole('button', { name: 'Delete unpublished draft' }).click();
		await expect(
			deletionPanel.getByRole('heading', { name: 'Delete Whispers at Blackwater?' })
		).toBeVisible();
		await expect(
			deletionPanel.getByText(
				'This removes the unpublished draft from the campaign workspace for table members.'
			)
		).toBeVisible();
		await deletionPanel.getByRole('button', { name: 'Cancel deletion' }).click();
		await expect(
			deletionPanel.getByRole('heading', { name: 'Delete Whispers at Blackwater?' })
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
		await expect(
			page.getByRole('link', { name: 'Whispers at Blackwater', exact: true })
		).not.toBeVisible();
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
		await openSessionControls(page);
		const publishedDeletionPanel = page.locator(
			'[aria-labelledby="unpublished-session-deletion-heading"]'
		);
		await expect(
			publishedDeletionPanel.getByRole('heading', {
				name: 'Published record deletion deferred'
			})
		).toBeVisible();
		await expect(
			publishedDeletionPanel.getByText(
				'Official records stay available and cannot be deleted here.'
			)
		).toBeVisible();
		await expect(
			publishedDeletionPanel.getByRole('button', { name: 'Delete unpublished draft' })
		).not.toBeVisible();
		await openSessionMode(page, 'Chronicle');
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

test.describe('Active-processing deletion', () => {
	for (const scenario of [
		{
			sessionId: 'session-processing-delete',
			title: 'The Gloamwood Crossing',
			statusLabel: 'Transcribing',
			activeStepLabel: 'Transcribing'
		},
		{
			sessionId: 'session-processing-campaign-log-delete',
			title: 'Bells Beneath Dunmire',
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
			await openSessionMode(page, 'Evidence');
			await expect(page.getByText('Unpublished deletion transcript for the table.')).toBeVisible();
			await openSessionControls(page);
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
			await expect(
				page.getByText('Unpublished deletion transcript for the table.')
			).not.toBeVisible();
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
	await openUploadControls(page);
	const replacementAction = page.getByRole('button', { name: 'Choose replacement recording' });
	if (await replacementAction.isVisible()) {
		await replacementAction.click();
	}
	await page.getByLabel('Session audio file').setInputFiles({
		name: fileName,
		mimeType: 'audio/webm',
		buffer: Buffer.alloc(1024)
	});
	await page.getByRole('button', { name: 'Start upload' }).click();
	await expect(page.getByText('Upload accepted')).toBeVisible();
	await expect(page.getByText(fileName)).toBeVisible();
}

type SessionMode = 'Overview' | 'Chronicle' | 'Evidence' | 'History';

async function openSessionMode(page: Page, mode: SessionMode) {
	const modeTab = page.getByRole('tab', { name: mode, exact: true });
	await expect(modeTab).toBeVisible();
	await modeTab.click();
	await expectSessionMode(page, mode);
}

async function expectSessionMode(page: Page, mode: SessionMode) {
	await expect(page.getByRole('tab', { name: mode, exact: true })).toHaveAttribute(
		'aria-selected',
		'true'
	);
}

async function openOrStartCorrectionDraft(page: Page) {
	await openSessionMode(page, 'History');
	const correctionPanel = page.locator('[aria-labelledby="session-correction-draft-heading"]');
	const correctionDraft = page.locator('[aria-labelledby="correction-draft-heading"]');
	const activeCorrectionContext = page.getByRole('heading', {
		name: 'Active correction draft',
		exact: true
	});
	const startCorrection = correctionPanel.getByRole('button', { name: 'Start correction draft' });

	await expect
		.poll(async () => {
			if (await correctionDraft.isVisible()) return 'active-chronicle';
			if (await activeCorrectionContext.isVisible()) return 'active-history';
			if (await startCorrection.isVisible()) return 'ready';
			return 'loading';
		})
		.not.toBe('loading');

	if (await activeCorrectionContext.isVisible()) {
		await openSessionMode(page, 'Chronicle');
	} else if (await startCorrection.isVisible()) {
		await startCorrection.click();
		await correctionPanel.getByRole('button', { name: /Start correction draft from v\d+/ }).click();
	}

	await expect(correctionDraft).toBeVisible();
	return correctionDraft;
}

async function openChronicleEditor(page: Page) {
	await openSessionMode(page, 'Chronicle');
	const campaignLogSection = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
	await expect(campaignLogSection).toBeVisible();
	const editButton = campaignLogSection.getByRole('button', { name: 'Edit chronicle' });
	await expect(editButton).toBeVisible();
	await editButton.click();
	return campaignLogSection;
}

async function openSessionControls(page: Page) {
	await openSessionMode(page, 'Overview');
	const controls = page.getByText('Session controls', { exact: true });
	await expect(controls).toBeVisible();
	const deletionPanel = page.locator('[aria-labelledby="unpublished-session-deletion-heading"]');
	if (!(await deletionPanel.isVisible())) {
		await controls.click();
	}
	await expect(deletionPanel).toBeVisible();
}

async function openUploadControls(page: Page) {
	await openSessionMode(page, 'Overview');
	const uploadHeading = page.getByRole('heading', { name: 'Session audio upload' });
	if (!(await uploadHeading.isVisible())) {
		await page.getByText('Replace retained audio', { exact: true }).click();
	}
	await expect(uploadHeading).toBeVisible();
}

async function expectNoPrivateUploadLeak(page: Page) {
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
	await context.addCookies([
		{
			name: 'mementos_person_id',
			value: personId,
			url: appUrl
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
