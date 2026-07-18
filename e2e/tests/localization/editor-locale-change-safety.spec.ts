import { mkdir } from 'node:fs/promises';
import path from 'node:path';

import { expect, test, type BrowserContext, type Page } from '@playwright/test';

const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56001';
const sessionUrl = `${appUrl}/campaigns/campaign-m001/sessions/session-001`;
const evidenceDir = path.join(process.cwd(), 'docs/work/M002-US-028/evidence');
const writeEvidence = process.env.US028_WRITE_PLAYWRIGHT_EVIDENCE === 'true';

test.describe('Locale changes protect active Chronicle work', () => {
	test('a member keeps, saves, and deliberately discards correction edits across locale reloads', async ({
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
			await page.getByRole('tab', { name: 'Chronicle' }).click();
			const officialRecap = await page
				.locator('[data-official-chronicle-section-index="01"] p')
				.last()
				.innerText();
			await startCorrectionDraft(page);

			const privateSavedEdit = 'Éloïse confie la clé de lune à Maël.';
			const correctionDraft = page.locator('[aria-labelledby="correction-draft-heading"]');
			await correctionDraft.getByRole('button', { name: 'Edit chronicle' }).click();
			await correctionDraft.getByRole('textbox', { name: 'Recap' }).fill(privateSavedEdit);

			const languageControl = page.getByRole('combobox', { name: 'Interface language' });
			await languageControl.selectOption('fr');
			await expect(
				page.getByRole('alertdialog', { name: 'Change interface language?' })
			).toBeVisible();
			await captureDialog(page, 'US028-T005-desktop-en-light-keep-editing.png');
			await page.getByRole('button', { name: 'Keep editing' }).click();

			await expect(languageControl).toBeFocused();
			await expect(languageControl).toHaveValue('en');
			await expect(correctionDraft.getByRole('textbox', { name: 'Recap' })).toHaveValue(
				privateSavedEdit
			);

			await page.setViewportSize({ width: 390, height: 844 });
			await page.getByRole('switch', { name: 'Use dark theme' }).click();
			await expect(page.locator('html')).toHaveClass(/dark/);
			await languageControl.selectOption('fr');
			await captureDialog(page, 'US028-T005-mobile-en-dark-save-before-switch.png');
			await expect(correctionDraft.getByRole('textbox', { name: 'Recap' })).toHaveValue(
				privateSavedEdit
			);
			await page.getByRole('button', { name: 'Save and continue' }).click();

			await expect(page).toHaveURL(sessionUrl);
			await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
			await expect(page.locator('html')).toHaveClass(/dark/);
			await expect(page.getByRole('tab', { name: 'Chronique' })).toHaveAttribute(
				'aria-selected',
				'true'
			);
			await expect(page.getByText(privateSavedEdit, { exact: true })).toBeVisible();
			await expectLocaleCookie(context, 'fr');

			await page.reload();
			await expect(page.getByText(privateSavedEdit, { exact: true })).toBeVisible();
			await expect(page.getByRole('tab', { name: 'Chronique' })).toHaveAttribute(
				'aria-selected',
				'true'
			);

			const temporaryDiscardedEdit = 'Texte local temporaire à abandonner.';
			await page.getByRole('button', { name: 'Modifier la chronique' }).click();
			await page.getByRole('textbox', { name: 'Récapitulatif' }).fill(temporaryDiscardedEdit);
			await page.getByRole('combobox', { name: 'Langue de l’interface' }).selectOption('en');
			await captureDialog(page, 'US028-T005-mobile-fr-dark-discard-before-switch.png');
			await page
				.getByRole('button', {
					name: 'Abandonner les modifications et changer de langue'
				})
				.click();

			await expect(page).toHaveURL(sessionUrl);
			await expect(page.locator('html')).toHaveAttribute('lang', 'en');
			await expect(page.locator('html')).toHaveClass(/dark/);
			await expect(page.getByRole('tab', { name: 'Chronicle' })).toHaveAttribute(
				'aria-selected',
				'true'
			);
			await expect(page.getByText(privateSavedEdit, { exact: true })).toBeVisible();
			await expect(page.getByText(temporaryDiscardedEdit, { exact: true })).not.toBeVisible();
			await expect(
				page
					.getByRole('region', { name: 'Official session record', exact: true })
					.getByText(officialRecap, { exact: true })
			).toBeVisible();
			await expectLocaleCookie(context, 'en');
			await expectNoPrivateRuntimeLeak(page);
		} finally {
			await context.close();
		}
	});

	test('a safe locale change leaves retained audio and active processing intact', async ({
		browser
	}) => {
		const context = await browser.newContext({ locale: 'en-GB' });

		try {
			await authenticateAs(context, 'person-member');
			const page = await context.newPage();
			const processingUrl = `${appUrl}/campaigns/campaign-m001/sessions/session-processing-locale`;
			await page.goto(processingUrl);

			const processingStatus = page.getByRole('region', { name: 'Processing status' });
			await expect(processingStatus.getByText('Transcribing', { exact: true })).toBeVisible();
			await expect(page.getByText('session-unpublished.webm', { exact: true })).toBeVisible();
			await page.getByRole('combobox', { name: 'Interface language' }).selectOption('fr');

			await expect(page).toHaveURL(processingUrl);
			await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
			await expect(
				page
					.getByRole('region', { name: 'État du traitement' })
					.getByText('Transcription en cours', { exact: true })
			).toBeVisible();
			await expect(page.getByText('session-unpublished.webm', { exact: true })).toBeVisible();
			await expect(page.getByRole('alertdialog')).not.toBeVisible();
			await expectNoPrivateRuntimeLeak(page);
		} finally {
			await context.close();
		}
	});
});

async function authenticateAs(context: BrowserContext, personId: string) {
	await context.addCookies([{ name: 'mementos_person_id', value: personId, url: appUrl }]);
}

async function startCorrectionDraft(page: Page) {
	await page.getByRole('tab', { name: 'History' }).click();
	const correctionPanel = page.locator('[aria-labelledby="session-correction-draft-heading"]');
	await correctionPanel.getByRole('button', { name: 'Start correction draft' }).click();
	await correctionPanel.getByRole('button', { name: /Start correction draft from v\d+/ }).click();
	await expect(page.getByRole('tab', { name: 'Chronicle' })).toHaveAttribute(
		'aria-selected',
		'true'
	);
	await expect(page.getByRole('heading', { name: 'Correction draft', exact: true })).toBeVisible();
}

async function expectLocaleCookie(context: BrowserContext, locale: 'fr' | 'en') {
	const localeCookie = (await context.cookies()).find(
		(cookie) => cookie.name === 'PARAGLIDE_LOCALE'
	);
	expect(localeCookie?.value).toBe(locale);
}

async function captureDialog(page: Page, fileName: string) {
	await expect(page.getByRole('alertdialog')).toBeVisible();
	await expect(page.getByRole('combobox')).toBeDisabled();
	const hasNoHorizontalOverflow = await page.evaluate(
		() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
	);
	expect(hasNoHorizontalOverflow).toBe(true);
	if (!writeEvidence) return;

	await mkdir(evidenceDir, { recursive: true });
	await page.screenshot({
		animations: 'disabled',
		caret: 'hide',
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
