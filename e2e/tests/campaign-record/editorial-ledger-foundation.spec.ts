import { mkdir } from 'node:fs/promises';
import path from 'node:path';

import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';

const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56001';
const writeEvidence = process.env.US022_WRITE_EDITORIAL_FOUNDATION_EVIDENCE === 'true';
const evidenceTheme = process.env.US022_EVIDENCE_THEME === 'dark' ? 'dark' : 'light';
const evidenceSubdir =
	process.env.US022_EVIDENCE_SUBDIR ?? `US022-T006C-editorial-ledger-foundation-${evidenceTheme}`;
const evidenceDir = path.join(process.cwd(), 'docs/work/M001-US-022/evidence', evidenceSubdir);
const runId = process.env.US022_EDITORIAL_RUN_ID ?? String(Date.now());

test.describe('Editorial Ledger foundation and campaign archive', () => {
	test.describe.configure({ mode: 'serial' });

	test('a first-time member sees one authored archive action on desktop and mobile', async ({
		browser
	}) => {
		await inspectFirstRun(browser, {
			personId: `person-t006c-first-run-${evidenceTheme}-${runId}`,
			viewport: { width: 1440, height: 960 },
			fileName: 'campaign-first-run-desktop.png'
		});
		await inspectFirstRun(browser, {
			personId: `person-t006c-first-run-mobile-${evidenceTheme}-${runId}`,
			viewport: { width: 390, height: 844 },
			fileName: 'campaign-first-run-mobile.png'
		});
	});

	test('an invited member scans continuous campaign and session ledgers', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');
		await page.setViewportSize({ width: 1440, height: 960 });
		await page.goto(appUrl);

		await expect(page.getByRole('heading', { name: 'Campaign records' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'New campaign' })).toBeVisible();
		await expect(page.getByRole('list', { name: 'Visible campaign records' })).toBeVisible();
		await expect(page.locator('.campaign-stat')).toHaveCount(0);
		await expectLoadedEditorialFonts(page);
		await expectPrimaryWorkInFirstViewport(
			page,
			page.getByRole('list', { name: 'Visible campaign records' })
		);
		await captureEvidence(page, 'campaign-archive-desktop.png');

		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		await expect(page.getByRole('heading', { name: 'The Ashen Coast' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Table chronicle' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'New session' })).toBeVisible();
		await expect(page.getByRole('list', { name: 'Campaign sessions' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'The Broken Bridge', exact: true })).toBeVisible();
		await captureEvidence(page, 'campaign-session-ledger-desktop.png');

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(appUrl);
		await expect(page.getByRole('heading', { name: 'Campaign records' })).toBeVisible();
		await expectPrimaryWorkInFirstViewport(
			page,
			page.getByRole('list', { name: 'Visible campaign records' })
		);
		await captureEvidence(page, 'campaign-archive-mobile.png');

		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		await expect(page.getByRole('list', { name: 'Campaign sessions' })).toBeVisible();
		await expectPrimaryWorkInFirstViewport(
			page,
			page.getByRole('list', { name: 'Campaign sessions' })
		);
		await captureEvidence(page, 'campaign-session-ledger-mobile.png');
	});

	test('creation disclosures expose state and move focus into the requested field', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(appUrl);

		const campaignAction = page.getByRole('button', { name: 'New campaign' });
		await expect(campaignAction).toHaveAttribute('aria-expanded', 'false');
		await campaignAction.click();
		await expect(page.getByLabel('Campaign name')).toBeFocused();
		await expect(page.getByRole('button', { name: 'Close form' })).toHaveAttribute(
			'aria-expanded',
			'true'
		);

		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		const sessionAction = page.getByRole('button', { name: 'New session' });
		await expect(sessionAction).toHaveAttribute('aria-expanded', 'false');
		await sessionAction.click();
		await expect(page.getByLabel('Session title')).toBeFocused();
		await expect(page.getByRole('button', { name: 'Close form' })).toHaveAttribute(
			'aria-expanded',
			'true'
		);
	});
});

async function inspectFirstRun(
	browser: Browser,
	options: {
		personId: string;
		viewport: { width: number; height: number };
		fileName: string;
	}
) {
	const context = await browser.newContext({ viewport: options.viewport });
	try {
		await authenticateAs(context, options.personId);
		const page = await context.newPage();
		await page.goto(appUrl);

		await expect(page.getByRole('heading', { name: 'Start a campaign record' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'No campaign records yet' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Create campaign' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'New campaign' })).toHaveCount(0);
		await expectLoadedEditorialFonts(page);
		await expectPrimaryWorkInFirstViewport(
			page,
			page.getByRole('heading', { name: 'No campaign records yet' })
		);
		await captureEvidence(page, options.fileName);
	} finally {
		await context.close();
	}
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
		const editorial = document.querySelector<HTMLElement>('.campaign-editorial-title');
		const editorialFamily = editorial === null ? '' : getComputedStyle(editorial).fontFamily;
		const externalFonts = performance
			.getEntriesByType('resource')
			.map((entry) => entry.name)
			.filter((name) => /fonts\.(googleapis|gstatic)\.com/.test(name));
		return { body, editorialFamily, externalFonts };
	});

	expect(roles.body).toContain('Public Sans');
	expect(roles.editorialFamily).toContain('Newsreader');
	expect(roles.externalFonts).toEqual([]);
}

async function expectPrimaryWorkInFirstViewport(page: Page, locator: ReturnType<Page['locator']>) {
	const box = await locator.boundingBox();
	expect(box).not.toBeNull();
	expect(box?.y ?? Number.POSITIVE_INFINITY).toBeLessThan(page.viewportSize()?.height ?? 844);
}

async function captureEvidence(page: Page, fileName: string) {
	await expectNoHorizontalOverflow(page);
	await expectNoPrivateRuntimeLeak(page);

	if (!writeEvidence) {
		return;
	}

	await mkdir(evidenceDir, { recursive: true });
	await page.screenshot({
		animations: 'disabled',
		caret: 'hide',
		fullPage: true,
		path: path.join(evidenceDir, fileName)
	});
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
