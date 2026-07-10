import { mkdir } from 'node:fs/promises';
import path from 'node:path';

import { expect, test, type BrowserContext, type Page } from '@playwright/test';

const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56001';
const writeEvidence = process.env.US022_WRITE_CHRONICLE_EVIDENCE === 'true';
const evidenceTheme = process.env.US022_EVIDENCE_THEME === 'dark' ? 'dark' : 'light';
const evidenceSubdir =
	process.env.US022_EVIDENCE_SUBDIR ?? `US022-T006B-living-chronicle-${evidenceTheme}`;
const evidenceDir = path.join(process.cwd(), 'docs/work/M001-US-022/evidence', evidenceSubdir);

test.describe('Living Campaign Chronicle product surface', () => {
	test.describe.configure({ mode: 'serial' });

	test.beforeEach(async ({ context }) => {
		await authenticateAs(context, 'person-member');
	});

	test('an invited member scans the campaign archive without decorative Dossier chrome', async ({
		page
	}) => {
		await page.setViewportSize({ width: 1440, height: 960 });
		await page.goto(`${appUrl}/campaigns/campaign-m001`);

		await expect(page.getByRole('heading', { name: 'Campaign M001' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Table chronicle' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'New session' })).toBeVisible();
		await expect(page.getByText("Adventurer's Dossier")).not.toBeVisible();
		const officialSessionRow = page
			.getByRole('listitem')
			.filter({ has: page.getByRole('link', { name: 'Session 1', exact: true }) });
		await expect(
			officialSessionRow.getByRole('link', { name: 'Session 1', exact: true })
		).toBeVisible();
		await expect(officialSessionRow.getByText('Official v2')).toBeVisible();
		await expect(officialSessionRow.getByText('No processing yet')).not.toBeVisible();
		await expectShellWithoutBackgroundImage(page);
		await captureEvidence(page, 'campaign-archive-desktop.png');

		await page.setViewportSize({ width: 390, height: 844 });
		await expect(page.getByRole('heading', { name: 'Campaign M001' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Session 1', exact: true })).toBeVisible();
		await captureEvidence(page, 'campaign-archive-mobile.png');
	});

	test('a review-ready session separates Chronicle, Evidence, History, and Overview', async ({
		page
	}) => {
		await page.setViewportSize({ width: 1440, height: 960 });
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		const chronicleTab = page.getByRole('tab', { name: 'Chronicle' });
		await expect(chronicleTab).toHaveAttribute('aria-selected', 'true');
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Edit chronicle' })).toBeVisible();
		await expect(page.getByRole('textbox', { name: 'Recap' })).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft transcript' })).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Version history' })).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Processing status' })).not.toBeVisible();
		await captureEvidence(page, 'session-chronicle-desktop.png');

		await page.getByRole('tab', { name: 'Evidence' }).click();
		await expect(page.getByRole('heading', { name: 'Draft transcript' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
		await captureEvidence(page, 'session-evidence-desktop.png');

		await page.getByRole('tab', { name: 'History' }).click();
		await expect(page.getByRole('tab', { name: 'History' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect(page.getByRole('heading', { name: 'Version history' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Start correction draft' })).toBeVisible();
		await expect(page.getByText('v2 current official')).toBeVisible();
		await expect(page.getByText('2026-06-06T19:30:00.000Z')).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft transcript' })).not.toBeVisible();
		await captureEvidence(page, 'session-history-desktop.png');

		await page.getByRole('tab', { name: 'Overview' }).click();
		await expect(page.getByRole('heading', { name: 'Processing status' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
		await captureEvidence(page, 'session-overview-desktop.png');

		await page.setViewportSize({ width: 390, height: 844 });
		await page.reload();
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

		await page.getByRole('tab', { name: 'Evidence' }).click();
		await expect(page.getByRole('heading', { name: 'Draft transcript' })).toBeVisible();
		await captureEvidence(page, 'session-evidence-mobile.png');

		await page.getByRole('tab', { name: 'History' }).click();
		await expect(page.getByRole('heading', { name: 'Version history' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Start correction draft' })).toBeVisible();
		await captureEvidence(page, 'session-history-mobile.png');

		await page.getByRole('tab', { name: 'Overview' }).click();
		await expect(page.getByRole('heading', { name: 'Processing status' })).toBeVisible();
		const deletionWarning = page.getByRole('heading', {
			name: 'Published record deletion deferred'
		});
		await expect(deletionWarning).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
		await deletionWarning.scrollIntoViewIfNeeded();
		await captureEvidence(page, 'session-overview-warning-mobile.png', { fullPage: false });
	});

	test('an active processing session defaults to Overview and keeps review modes secondary', async ({
		page
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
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
	});
});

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

async function expectShellWithoutBackgroundImage(page: Page) {
	const backgroundImage = await page.locator('.campaign-archive-shell').evaluate((element) => {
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
