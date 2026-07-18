import { mkdir } from 'node:fs/promises';
import path from 'node:path';

import { expect, test, type BrowserContext, type Page } from '@playwright/test';

const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56001';
const evidenceDir = path.join(process.cwd(), 'docs/work/M002-US-028/evidence');
const writeEvidence = process.env.US028_WRITE_PLAYWRIGHT_EVIDENCE === 'true';

test.describe('Shared French and English app foundation', () => {
	test('a member changes locale without losing route, query, theme, or persisted preference', async ({
		browser
	}) => {
		const context = await browser.newContext({
			locale: 'en-GB',
			viewport: { width: 1280, height: 900 }
		});

		try {
			await authenticateAs(context, 'person-us028-t003-member');
			const page = await context.newPage();
			const expectedUrl = `${appUrl}/?view=archive&session=preserved`;
			await page.goto(expectedUrl);

			await expect(page.locator('html')).toHaveAttribute('lang', 'en');
			await expect(page).toHaveTitle('Mementos DnD');
			await expect(page.getByRole('heading', { name: 'Start a campaign record' })).toBeVisible();
			await expect(page.getByRole('combobox', { name: 'Interface language' })).toHaveValue('en');
			await captureSurface(page, 'US028-T003-desktop-en-light-app-foundation.png');

			await page.getByRole('switch', { name: 'Use dark theme' }).click();
			await expect(page.locator('html')).toHaveClass(/dark/);
			await page.getByRole('combobox', { name: 'Interface language' }).selectOption('fr');

			await expect(page).toHaveURL(expectedUrl);
			await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
			await expect(page.locator('html')).toHaveClass(/dark/);
			await expect(
				page.getByRole('heading', { name: 'Créer un registre de campagne' })
			).toBeVisible();
			await expect(page.getByRole('combobox', { name: 'Langue de l’interface' })).toHaveValue('fr');
			await expectLocaleCookie(context, 'fr');
			await captureSurface(page, 'US028-T003-desktop-fr-dark-app-foundation.png');

			await page.reload();
			await expect(page).toHaveURL(expectedUrl);
			await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
			await expect(page.getByRole('combobox', { name: 'Langue de l’interface' })).toHaveValue('fr');

			await page.setViewportSize({ width: 390, height: 844 });
			await page.getByRole('switch', { name: 'Utiliser le thème clair' }).click();
			await expect(page.locator('html')).not.toHaveClass(/dark/);
			await captureSurface(page, 'US028-T003-mobile-fr-light-app-foundation.png');

			await page.getByRole('combobox', { name: 'Langue de l’interface' }).selectOption('en');
			await expect(page).toHaveURL(expectedUrl);
			await expect(page.locator('html')).toHaveAttribute('lang', 'en');
			await page.getByRole('switch', { name: 'Use dark theme' }).click();
			await expect(page.locator('html')).toHaveClass(/dark/);
			await expectLocaleCookie(context, 'en');
			await captureSurface(page, 'US028-T003-mobile-en-dark-app-foundation.png');
		} finally {
			await context.close();
		}
	});

	test('an unauthenticated locale change does not reveal private campaign material', async ({
		browser
	}) => {
		const context = await browser.newContext({ locale: 'fr-FR' });

		try {
			const page = await context.newPage();
			await page.goto(appUrl);
			await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
			await page.getByRole('combobox', { name: 'Langue de l’interface' }).selectOption('en');
			await expect(page.locator('html')).toHaveAttribute('lang', 'en');
			await expect(page.locator('body')).not.toContainText('The Ashen Coast');
			await expect(page.locator('body')).not.toContainText('providerCorrelationId');
			await expect(page.locator('body')).not.toContainText('storageKey');
		} finally {
			await context.close();
		}
	});
});

async function authenticateAs(context: BrowserContext, personId: string) {
	await context.addCookies([
		{
			name: 'mementos_person_id',
			value: personId,
			url: appUrl
		}
	]);
}

async function expectLocaleCookie(context: BrowserContext, locale: 'fr' | 'en') {
	const localeCookie = (await context.cookies()).find(
		(cookie) => cookie.name === 'PARAGLIDE_LOCALE'
	);
	expect(localeCookie?.value).toBe(locale);
}

async function captureSurface(page: Page, fileName: string) {
	await expect(page.getByRole('combobox')).toBeEnabled();
	await expect(page.getByRole('switch')).toBeEnabled();
	await page.waitForTimeout(200);

	const hasNoHorizontalOverflow = await page.evaluate(
		() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
	);
	expect(hasNoHorizontalOverflow).toBe(true);
	if (!writeEvidence) return;

	await mkdir(evidenceDir, { recursive: true });
	await page.screenshot({ fullPage: true, path: path.join(evidenceDir, fileName) });
}
