import { mkdir } from 'node:fs/promises';
import path from 'node:path';

import { expect, test, type BrowserContext, type Page } from '@playwright/test';

const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56001';
const sessionUrl = `${appUrl}/campaigns/campaign-m001/sessions/session-001`;
const evidenceDir = path.join(process.cwd(), 'docs/work/M002-US-028/evidence');
const writeEvidence = process.env.US028_WRITE_PLAYWRIGHT_EVIDENCE === 'true';

test.describe('French and English campaign session surfaces', () => {
	test('an invited member changes locale across Chronicle, Evidence, History, and Overview', async ({
		browser
	}) => {
		test.setTimeout(60_000);
		const context = await browser.newContext({
			locale: 'en-GB',
			viewport: { width: 1280, height: 900 }
		});

		try {
			await authenticateAs(context, 'person-member');
			const page = await context.newPage();
			await page.goto(sessionUrl);

			await expect(page.getByRole('heading', { name: 'The Broken Bridge' })).toBeVisible();
			await page.getByRole('tab', { name: 'Chronicle' }).click();
			const privateRecap = await page
				.locator('[data-official-chronicle-section-index="01"] p')
				.last()
				.innerText();
			await page.getByRole('tab', { name: 'Evidence' }).click();
			const privateTranscript = await page
				.getByRole('list', { name: 'Draft transcript segments' })
				.getByRole('listitem')
				.first()
				.locator('p')
				.last()
				.innerText();
			await page.getByRole('tab', { name: 'Chronicle' }).click();
			await page.getByRole('combobox', { name: 'Interface language' }).selectOption('fr');
			await expect(page).toHaveURL(sessionUrl);
			await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
			await page.getByRole('tab', { name: 'Chronique' }).click();
			await expect(
				page.getByRole('heading', { name: 'Compte rendu officiel de la session' })
			).toBeVisible();
			await expect(page.getByText(privateRecap, { exact: true })).toBeVisible();
			await captureSurface(page, 'US028-T004-desktop-fr-light-chronicle.png');

			await page.setViewportSize({ width: 390, height: 844 });
			await page.getByRole('tab', { name: 'Sources' }).click();
			await expect(page.getByRole('heading', { name: 'Transcription provisoire' })).toBeVisible();
			await expect(page.getByText(privateTranscript, { exact: true })).toBeVisible();
			await expect(
				page.getByRole('searchbox', { name: 'Rechercher dans la transcription' })
			).toBeVisible();
			await captureSurface(page, 'US028-T004-mobile-fr-light-evidence.png');

			await page.getByRole('combobox', { name: 'Langue de l’interface' }).selectOption('en');
			await expect(page).toHaveURL(sessionUrl);
			await expect(page.locator('html')).toHaveAttribute('lang', 'en');
			await page.getByRole('tab', { name: 'Evidence' }).click();
			await expect(page.getByRole('heading', { name: 'Draft transcript' })).toBeVisible();
			await expect(page.getByText(privateTranscript, { exact: true })).toBeVisible();

			await page.getByRole('tab', { name: 'History' }).click();
			await expect(page.getByRole('heading', { name: 'Version history' })).toBeVisible();
			await page.getByRole('switch', { name: 'Use dark theme' }).click();
			await expect(page.locator('html')).toHaveClass(/dark/);
			await captureSurface(page, 'US028-T004-mobile-en-dark-history.png');

			await page.setViewportSize({ width: 1280, height: 900 });
			await page.getByRole('tab', { name: 'Overview' }).click();
			await expect(page.getByRole('region', { name: 'Processing status' })).toBeVisible();
			await expect(page.getByRole('heading', { name: 'Raw audio' })).toBeVisible();
			await page.getByRole('switch', { name: 'Use light theme' }).click();
			await expect(page.locator('html')).not.toHaveClass(/dark/);
			await captureSurface(page, 'US028-T004-desktop-en-light-overview.png');

			await expectNoPrivateRuntimeLeak(page);
		} finally {
			await context.close();
		}
	});
});

async function authenticateAs(context: BrowserContext, personId: string) {
	await context.addCookies([{ name: 'mementos_person_id', value: personId, url: appUrl }]);
}

async function captureSurface(page: Page, fileName: string) {
	await expect(page.getByRole('combobox')).toBeEnabled();
	await expect(page.getByRole('switch')).toBeEnabled();

	const hasNoHorizontalOverflow = await page.evaluate(
		() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
	);
	expect(hasNoHorizontalOverflow).toBe(true);
	if (!writeEvidence) return;

	await mkdir(evidenceDir, { recursive: true });
	await page.screenshot({
		animations: 'disabled',
		fullPage: true,
		path: path.join(evidenceDir, fileName)
	});
}

async function expectNoPrivateRuntimeLeak(page: Page) {
	const body = page.locator('body');
	await expect(body).not.toContainText('private/raw-audio');
	await expect(body).not.toContainText('storageKey');
	await expect(body).not.toContainText('downloadUrl');
	await expect(body).not.toContainText('providerCorrelationId');
	await expect(body).not.toContainText('MISTRAL_API_KEY');
	await expect(page.locator('a[href*="raw-audio"], a[href*="upload-token"]')).toHaveCount(0);
}
