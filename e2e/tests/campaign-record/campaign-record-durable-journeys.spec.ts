import { Buffer } from 'node:buffer';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

import {
	expect,
	test,
	type BrowserContext,
	type Locator,
	type Page,
	type TestInfo
} from '@playwright/test';

const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56001';
const durableRunId = process.env.T007_DURABLE_RUN_ID ?? String(Date.now());
const writeEvidence = process.env.US022_WRITE_DURABLE_EVIDENCE === 'true';
const evidenceDir = path.join(
	process.cwd(),
	'docs/work/M001-US-022/evidence/US022-T007-durable-journeys'
);

interface ActorSession {
	campaignTitle: string;
	campaignUrl: string;
	sessionTitle: string;
	sessionUrl: string;
}

test.describe('Campaign record durable journeys', () => {
	test('an invited member revisits an accepted upload and its generated review state', async ({
		context,
		page
	}, testInfo) => {
		test.setTimeout(60_000);
		await authenticateAs(context, actorId('upload', testInfo));
		const actorSession = await createActorSession(page, {
			campaignTitle: 'Ashen Coast Chronicle',
			sessionTitle: 'The Broken Bridge'
		});
		const fileName = 'ashen-coast-session.webm';

		await completeFakeUpload(page, fileName);
		await expectNoPrivateRuntimeLeak(page);

		await page.goto(actorSession.campaignUrl);
		const sessionRow = page
			.getByRole('listitem')
			.filter({ has: page.getByRole('link', { name: actorSession.sessionTitle, exact: true }) });
		await expect(sessionRow.getByText('Ready for Review', { exact: true })).toBeVisible();
		await sessionRow.getByRole('link', { name: `Review: ${actorSession.sessionTitle}` }).click();

		await openSessionMode(page, 'Overview');
		const processingStatus = page.getByRole('region', { name: 'Processing status' });
		await expect(processingStatus.getByText('Ready for Review', { exact: true })).toBeVisible();
		await revealRetainedUpload(page);
		await expect(page.getByText('Upload accepted')).toBeVisible();
		await expect(page.getByText(fileName)).toBeVisible();
		await expect(page.getByText('Processing can continue after you leave.')).toBeVisible();
		await expect(page.getByLabel('Session audio file')).not.toBeVisible();
		await expect(page.getByRole('button', { name: 'Start upload' })).not.toBeVisible();
		await expect(page.getByRole('button', { name: 'Choose replacement recording' })).toBeVisible();
		await captureTerminalEvidence(page, 'accepted-upload-revisit.png');
	});

	test('an invited member sees a private-safe session loading boundary before materials resolve', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');
		await page.setViewportSize({ width: 390, height: 844 });

		let releaseQueries = () => {};
		const queryGate = new Promise<void>((resolve) => {
			releaseQueries = resolve;
		});
		let heldQueryCount = 0;
		await page.route('**/remote/**', async (route) => {
			heldQueryCount += 1;
			await queryGate;
			await route.continue();
		});

		const navigation = page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		try {
			await expect(page.getByText('Loading session', { exact: true })).toBeVisible();
			await expect.poll(() => heldQueryCount).toBeGreaterThan(0);
			await expect(page.getByText('The Broken Bridge', { exact: true })).not.toBeVisible();
			await captureTerminalEvidence(page, 'session-loading-mobile.png');
		} finally {
			releaseQueries();
			await navigation;
			await page.unroute('**/remote/**');
		}

		await expect(page.getByRole('heading', { name: 'The Broken Bridge' })).toBeVisible();
	});

	test('an invited member reloads a saved chronicle, publishes it, and keeps corrected history', async ({
		context,
		page
	}, testInfo) => {
		test.setTimeout(120_000);
		await authenticateAs(context, actorId('publication', testInfo));
		const actorSession = await createActorSession(page, {
			campaignTitle: 'Emberfall Chronicle',
			sessionTitle: 'Ashes at Dawn'
		});
		await completeFakeUpload(page, 'embers-at-dawn.webm');

		await openSessionMode(page, 'Chronicle');
		const chronicle = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
		const savedText = 'The party crossed the broken bridge before dawn.';
		await chronicle.getByRole('button', { name: 'Edit chronicle' }).click();
		await chronicle.getByRole('textbox', { name: 'Recap' }).fill(savedText);
		await chronicle.getByRole('button', { name: 'Save draft revision' }).click();
		await expect(chronicle.getByText('Draft revision saved.')).toBeVisible();

		await page.goto(actorSession.sessionUrl);
		await expect(page.getByRole('tab', { name: 'Chronicle' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect(chronicle.getByText(savedText)).toBeVisible();
		await captureTerminalEvidence(page, 'saved-chronicle-reload.png');

		const publication = page.locator('[aria-labelledby="session-publication-heading"]');
		await publication.getByRole('button', { name: 'Publish latest saved draft' }).click();
		await expect(
			publication.getByRole('heading', { name: 'Publish official session record?' })
		).toBeVisible();
		await publication.getByRole('button', { name: /Publish version \d+/ }).click();
		await expect(
			publication.getByRole('heading', { name: /Official version \d+ published\./ })
		).toBeVisible();
		await expect(
			page
				.getByRole('region', { name: 'Official session record', exact: true })
				.getByText(savedText)
		).toBeVisible();

		await page.reload();
		await expect(
			page
				.getByRole('region', { name: 'Official session record', exact: true })
				.getByText(savedText)
		).toBeVisible();
		await openSessionMode(page, 'History');
		const history = page.locator('[aria-labelledby="session-version-history-heading"]');
		await expect(history.getByText('v1 current official')).toBeVisible();
		await captureTerminalEvidence(page, 'official-history-reload.png');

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
		const correctedText = 'The party crossed the old bridge before dawn.';
		await correctionDraft.getByRole('button', { name: 'Edit chronicle' }).click();
		await correctionDraft.getByRole('textbox', { name: 'Recap' }).fill(correctedText);
		await correctionDraft.getByRole('button', { name: 'Save draft revision' }).click();
		await expect(correctionDraft.getByText('Draft revision saved.')).toBeVisible();

		const correctedPublication = page.locator(
			'[aria-labelledby="session-corrected-publication-heading"]'
		);
		await correctedPublication.getByRole('button', { name: 'Publish corrected version' }).click();
		await expect(
			correctedPublication.getByRole('heading', { name: 'Publish corrected version?' })
		).toBeVisible();
		await correctedPublication
			.getByRole('button', { name: /Publish corrected version v\d+/ })
			.click();
		await expect(
			correctedPublication.getByRole('heading', {
				name: /Corrected version \d+ published\./
			})
		).toBeVisible();

		await page.reload();
		const officialRecord = page.getByRole('region', {
			name: 'Official session record',
			exact: true
		});
		await expect(officialRecord.getByText(correctedText)).toBeVisible();
		await expect(officialRecord.getByText(savedText)).not.toBeVisible();
		await openSessionMode(page, 'History');
		await expect(history.getByText('v2 current corrected version')).toBeVisible();
		await expect(history.getByText('Show 1 older official version')).toBeVisible();
		await history.getByText('Show 1 older official version').click();
		await expect(history.getByText(savedText)).toBeVisible();
		await captureTerminalEvidence(page, 'corrected-history-reload.png');
	});

	test('an invited member retries a failed generated record and revisits the recovered state', async ({
		context,
		page
	}, testInfo) => {
		test.setTimeout(60_000);
		await authenticateAs(context, actorId('retry', testInfo));
		await page.setViewportSize({ width: 390, height: 844 });
		const actorSession = await createActorSession(page, {
			campaignTitle: 'Ravenwatch Chronicle',
			sessionTitle: 'The Chapel Warning'
		});
		await completeFakeUpload(page, 'ravenwatch-fail-campaign-log.webm');

		await page.goto(actorSession.sessionUrl);
		await openSessionMode(page, 'Overview');
		const processingStatus = page.getByRole('region', { name: 'Processing status' });
		await expect(processingStatus.getByText('Failed', { exact: true })).toBeVisible();
		await expect(
			processingStatus.getByRole('button', { name: 'Retry campaign-log generation' })
		).toBeVisible();
		await processingStatus.getByRole('button', { name: 'Retry campaign-log generation' }).click();
		await expect(processingStatus.getByText('Ready for Review', { exact: true })).toBeVisible();
		await expect(
			processingStatus.getByText('Retry finished. Draft materials are ready for review.')
		).toBeVisible();

		await page.reload();
		await openSessionMode(page, 'Overview');
		await expect(processingStatus.getByText('Ready for Review', { exact: true })).toBeVisible();
		await expect(
			processingStatus.getByRole('button', { name: 'Retry campaign-log generation' })
		).not.toBeVisible();
		await expect(page.getByRole('tab', { name: 'Chronicle' })).toBeEnabled();
		await captureTerminalEvidence(page, 'recovered-processing-reload.png', {
			clipAfter: processingStatus
		});
	});

	test('an invited member sees retry remain unavailable when retained audio is gone', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-retry-unavailable`);
		await openSessionMode(page, 'Overview');

		const processingStatus = page.getByRole('region', { name: 'Processing status' });
		await processingStatus.getByRole('button', { name: 'Retry transcription' }).click();
		await expect(
			processingStatus.getByText(
				'Retry cannot start because the retained raw audio is no longer available.'
			)
		).toBeVisible();
		await expect(processingStatus.getByText('Re-upload required')).toBeVisible();
		await expect(
			processingStatus.getByText(
				'Choose the session recording below and upload it again to restart processing.'
			)
		).toBeVisible();
		await expect(processingStatus.getByText(/No re-upload is needed\./)).not.toBeVisible();
		await expect(
			processingStatus.getByRole('button', { name: 'Retry transcription' })
		).not.toBeVisible();
		await expect(processingStatus.getByText('Failed', { exact: true })).toBeVisible();
		await captureTerminalEvidence(page, 'retry-unavailable.png');
	});

	test('an invited member deletes an unpublished session and cannot reopen it', async ({
		context,
		page
	}, testInfo) => {
		test.setTimeout(60_000);
		await authenticateAs(context, actorId('deletion', testInfo));
		await page.setViewportSize({ width: 390, height: 844 });
		const actorSession = await createActorSession(page, {
			campaignTitle: 'Moonlit Vale Chronicle',
			sessionTitle: 'The Sealed Vault'
		});
		const fileName = 'moonlit-vault.webm';
		await completeFakeUpload(page, fileName);

		await openSessionMode(page, 'Overview');
		await page.getByText('Session controls', { exact: true }).click();
		const deleteAction = page.getByRole('button', {
			name: /^Delete (?:unpublished|in-progress) draft$/
		});
		await expect(deleteAction).toBeVisible();
		await deleteAction.click();
		await page
			.getByRole('button', { name: /^(?:Confirm deletion|Delete in-progress draft)$/ })
			.click();
		await expect(page.getByText(/Unpublished draft deleted\.|Session unavailable/)).toBeVisible();
		await expect(page.getByText(fileName)).not.toBeVisible();

		await page.goto(actorSession.campaignUrl);
		await expect(
			page.getByRole('link', { name: actorSession.sessionTitle, exact: true })
		).not.toBeVisible();
		await expect(page.getByText(fileName)).not.toBeVisible();

		await page.goto(actorSession.sessionUrl);
		await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
		await expect(page.getByText(actorSession.sessionTitle)).not.toBeVisible();
		await expect(page.getByText(fileName)).not.toBeVisible();
		await captureTerminalEvidence(page, 'deleted-session-direct-revisit.png');
	});

	test('non-members and fresh unauthenticated callers cannot list or open a private session', async ({
		browser,
		context,
		page
	}, testInfo) => {
		test.setTimeout(60_000);
		await authenticateAs(context, actorId('privacy-owner', testInfo));
		const actorSession = await createActorSession(page, {
			campaignTitle: 'Silverkeep Chronicle',
			sessionTitle: 'The Silent Library'
		});
		const privateFileName = 'silent-library.webm';
		await completeFakeUpload(page, privateFileName);

		const nonMemberContext = await browser.newContext({
			viewport: { width: 390, height: 844 }
		});
		try {
			await authenticateAs(nonMemberContext, actorId('privacy-outsider', testInfo));
			await assertListingDenial(nonMemberContext, actorSession, privateFileName, 'non-member');
			await assertDirectDenial(nonMemberContext, actorSession, privateFileName, 'non-member');
		} finally {
			await nonMemberContext.close();
		}

		const unauthenticatedListingContext = await browser.newContext();
		try {
			await assertListingDenial(
				unauthenticatedListingContext,
				actorSession,
				privateFileName,
				'unauthenticated'
			);
		} finally {
			await unauthenticatedListingContext.close();
		}

		const unauthenticatedDirectContext = await browser.newContext();
		try {
			await assertDirectDenial(
				unauthenticatedDirectContext,
				actorSession,
				privateFileName,
				'unauthenticated'
			);
		} finally {
			await unauthenticatedDirectContext.close();
		}
	});
});

function actorId(journey: string, testInfo: TestInfo): string {
	return `person-t007-${journey}-${durableRunId}-${testInfo.workerIndex}-${testInfo.retry}`;
}

async function authenticateAs(context: BrowserContext, personId: string) {
	await context.clearCookies();
	await context.addCookies([
		{
			name: 'mementos_person_id',
			value: personId,
			url: appUrl
		}
	]);
}

async function createActorSession(
	page: Page,
	input: { campaignTitle: string; sessionTitle: string }
): Promise<ActorSession> {
	await page.goto(appUrl);
	await expect(page.getByRole('heading', { name: 'Start a campaign record' })).toBeVisible();
	await page.getByLabel('Campaign name').fill(input.campaignTitle);
	await page.getByRole('button', { name: 'Create campaign' }).click();
	await expect(page).toHaveURL(/\/campaigns\/campaign-local-\d+$/);
	const campaignUrl = page.url();
	await expect(page.getByText(input.campaignTitle, { exact: true })).toBeVisible();

	await page.getByLabel('Session title').fill(input.sessionTitle);
	await page.getByRole('button', { name: 'Create session' }).click();
	await expect(page).toHaveURL(/\/campaigns\/campaign-local-\d+\/sessions\/session-local-\d+$/);
	await expect(page.getByRole('heading', { name: input.sessionTitle })).toBeVisible();

	return {
		campaignTitle: input.campaignTitle,
		campaignUrl,
		sessionTitle: input.sessionTitle,
		sessionUrl: page.url()
	};
}

async function completeFakeUpload(page: Page, fileName: string) {
	await page.getByLabel('Session audio file').setInputFiles({
		name: fileName,
		mimeType: 'audio/webm',
		buffer: Buffer.alloc(1024)
	});
	await page.getByRole('button', { name: 'Start upload' }).click();
	await expect(page.getByText('Upload accepted')).toBeVisible();
	await expect(page.getByText(fileName)).toBeVisible();
}

async function openSessionMode(
	page: Page,
	mode: 'Overview' | 'Chronicle' | 'Evidence' | 'History'
) {
	const tab = page.getByRole('tab', { name: mode });
	await tab.click();
	await expect(tab).toHaveAttribute('aria-selected', 'true');
}

async function revealRetainedUpload(page: Page) {
	const replaceRetainedAudio = page.getByText('Replace retained audio', { exact: true });
	if (await replaceRetainedAudio.isVisible()) {
		await replaceRetainedAudio.click();
	}
}

async function assertListingDenial(
	context: BrowserContext,
	actorSession: ActorSession,
	privateFileName: string,
	evidencePrefix: 'non-member' | 'unauthenticated'
) {
	const listingPage = await context.newPage();
	await listingPage.goto(actorSession.campaignUrl);
	await expect(
		listingPage.getByRole('heading', { name: 'Private campaign workspace' })
	).toBeVisible();
	await expect(listingPage.getByRole('heading', { name: 'No visible sessions' })).toBeVisible();
	await expect(listingPage.getByText(actorSession.campaignTitle)).not.toBeVisible();
	await expect(listingPage.getByText(actorSession.sessionTitle)).not.toBeVisible();
	await expect(listingPage.getByText(privateFileName)).not.toBeVisible();
	await captureTerminalEvidence(listingPage, `${evidencePrefix}-listing-denial.png`, {
		captureShell: true
	});
	await listingPage.close();
}

async function assertDirectDenial(
	context: BrowserContext,
	actorSession: ActorSession,
	privateFileName: string,
	evidencePrefix: 'non-member' | 'unauthenticated'
) {
	const directPage = await context.newPage();
	await directPage.goto(actorSession.sessionUrl);
	await expect(directPage.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
	await expect(directPage.getByText(actorSession.campaignTitle)).not.toBeVisible();
	await expect(directPage.getByText(actorSession.sessionTitle)).not.toBeVisible();
	await expect(directPage.getByText(privateFileName)).not.toBeVisible();
	await expect(directPage.getByRole('tab', { name: 'Chronicle' })).not.toBeVisible();
	await captureTerminalEvidence(directPage, `${evidencePrefix}-direct-denial.png`, {
		captureLocator: '[aria-labelledby="session-unavailable-heading"]'
	});
	await directPage.close();
}

async function expectTerminalSurface(page: Page) {
	await expectNoHorizontalOverflow(page);
	await expectNoPrivateRuntimeLeak(page);
}

async function captureTerminalEvidence(
	page: Page,
	fileName: string,
	options: {
		captureLocator?: string;
		captureShell?: boolean;
		clipAfter?: Locator;
		fullPage?: boolean;
	} = {}
) {
	await expectTerminalSurface(page);
	if (!writeEvidence) {
		return;
	}

	await mkdir(evidenceDir, { recursive: true });
	await settleRenderedPage(page);
	if (options.captureLocator !== undefined) {
		const terminalSurface = page.locator(options.captureLocator);
		await terminalSurface.evaluate((element) => {
			(element as HTMLElement).style.setProperty(
				'background-color',
				'var(--campaign-canvas)',
				'important'
			);
		});
		await terminalSurface.screenshot({
			animations: 'disabled',
			caret: 'hide',
			path: path.join(evidenceDir, fileName)
		});
		return;
	}

	if (options.captureShell) {
		const shell = page.locator('.campaign-archive-shell');
		const documentBackground = await page.evaluate(
			() => getComputedStyle(document.documentElement).backgroundColor
		);
		await shell.evaluate((element, backgroundColor) => {
			(element as HTMLElement).style.setProperty('background-color', backgroundColor, 'important');
		}, documentBackground);
		await shell.screenshot({
			animations: 'disabled',
			caret: 'hide',
			path: path.join(evidenceDir, fileName)
		});
		return;
	}

	if (options.clipAfter !== undefined) {
		await page.evaluate(() => window.scrollTo(0, 0));
		const [boundary, viewport, documentHeight] = await Promise.all([
			options.clipAfter.boundingBox(),
			Promise.resolve(page.viewportSize()),
			page.evaluate(() => document.documentElement.scrollHeight)
		]);
		if (boundary === null || viewport === null) {
			throw new Error(`Cannot capture clipped evidence for ${fileName}.`);
		}
		await page.screenshot({
			animations: 'disabled',
			caret: 'hide',
			clip: {
				x: 0,
				y: 0,
				width: viewport.width,
				height: Math.min(Math.ceil(boundary.y + boundary.height + 16), documentHeight)
			},
			path: path.join(evidenceDir, fileName)
		});
		return;
	}

	await page.screenshot({
		animations: 'disabled',
		caret: 'hide',
		fullPage: options.fullPage ?? true,
		path: path.join(evidenceDir, fileName)
	});
}

async function settleRenderedPage(page: Page) {
	await page.evaluate(async () => {
		await document.fonts.ready;
		await new Promise<void>((resolve) => {
			requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
		});
	});
}

async function expectNoHorizontalOverflow(page: Page) {
	const hasNoHorizontalOverflow = await page.evaluate(
		() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
	);
	expect(hasNoHorizontalOverflow).toBe(true);
}

async function expectNoPrivateRuntimeLeak(page: Page) {
	for (const privateMarker of [
		'private/raw-audio',
		'storageKey',
		'downloadUrl',
		'providerCorrelationId',
		'MISTRAL_API_KEY',
		'BETTER_AUTH_SECRET'
	]) {
		await expect(page.locator('body')).not.toContainText(privateMarker);
	}
	await expect(page.locator('a[href*="raw-audio"]')).toHaveCount(0);
	await expect(page.locator('a[href*="upload-token"]')).toHaveCount(0);
}
