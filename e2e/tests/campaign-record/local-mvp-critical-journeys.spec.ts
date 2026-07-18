import { Buffer } from 'node:buffer';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';

const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56001';
const writeEvidence = process.env.US021_WRITE_PLAYWRIGHT_EVIDENCE === 'true';
const evidenceDir = path.join(process.cwd(), 'docs/work/M001-US-021/evidence');

test.describe('Local MVP campaign record journeys', () => {
	test.describe.configure({ mode: 'serial' });

	test('an authenticated local member can repeat the first-run campaign/session path on desktop and mobile', async ({
		browser
	}) => {
		await exerciseStartFlow(browser, {
			evidencePrefix: 'desktop',
			personId: 'person-us021-start-desktop',
			viewport: { width: 1280, height: 900 }
		});
		await exerciseStartFlow(browser, {
			evidencePrefix: 'mobile',
			personId: 'person-us021-start-mobile',
			viewport: { width: 390, height: 844 }
		});
	});

	test('a member can review the seeded campaign record surfaces without losing hierarchy or privacy', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.setViewportSize({ width: 1280, height: 900 });
		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		await expect(page.getByRole('heading', { name: 'The Ashen Coast' })).toBeVisible();
		await expect(page.getByText('Invited table access')).toBeVisible();
		const officialSessionRow = page
			.getByRole('listitem')
			.filter({ has: page.getByRole('link', { name: 'The Broken Bridge', exact: true }) });
		await expect(
			officialSessionRow.getByRole('link', { name: 'The Broken Bridge', exact: true })
		).toBeVisible();
		await expect(officialSessionRow.getByText(/^Official v\d+$/)).toBeVisible();
		await captureEvidence(page, 'US021-T004-desktop-campaign-workspace.png');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await expect(page.getByRole('heading', { name: 'The Broken Bridge' })).toBeVisible();
		await page.getByRole('tab', { name: 'Chronicle' }).click();
		await expect(page.getByRole('tab', { name: 'Chronicle' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect(
			page.getByRole('region', { name: 'Official session record', exact: true })
		).toBeVisible();
		await expect(page.locator('[data-official-chronicle-section-index]')).toHaveCount(9);
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft transcript' })).not.toBeVisible();
		await page.getByRole('tab', { name: 'Evidence' }).click();
		await expect(page.getByRole('searchbox', { name: 'Search transcript' })).toBeVisible();
		await expect(
			page.getByRole('region', { name: 'Official session record', exact: true })
		).not.toBeVisible();
		await captureEvidence(page, 'US021-T004-desktop-session-review-workspace.png');

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		await expect(page.getByRole('heading', { name: 'The Ashen Coast' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'The Broken Bridge', exact: true })).toBeVisible();
		await captureEvidence(page, 'US021-T004-mobile-campaign-workspace.png');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
		await page.getByRole('tab', { name: 'Chronicle' }).click();
		await expect(page.getByRole('tab', { name: 'Chronicle' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect(
			page.getByRole('region', { name: 'Official session record', exact: true })
		).toBeVisible();
		await page.getByRole('tab', { name: 'Evidence' }).click();
		await expect(page.getByRole('searchbox', { name: 'Search transcript' })).toBeVisible();
		await captureEvidence(page, 'US021-T004-mobile-session-review-workspace.png');
	});

	test('non-member and unauthenticated paths hide private materials in listings and direct links', async ({
		browser
	}) => {
		const nonMemberContext = await browser.newContext({
			viewport: { width: 1280, height: 900 }
		});
		try {
			await authenticateAs(nonMemberContext, 'person-non-member');
			const nonMemberPage = await nonMemberContext.newPage();

			await nonMemberPage.goto(`${appUrl}/campaigns/campaign-m001`);
			await expect(
				nonMemberPage.getByRole('heading', { name: 'Private campaign workspace' })
			).toBeVisible();
			await expect(
				nonMemberPage.getByRole('heading', { name: 'No visible sessions' })
			).toBeVisible();
			await expect(nonMemberPage.getByText('Private campaign access')).toBeVisible();
			await expect(nonMemberPage.getByText('Invited table access')).not.toBeVisible();
			await expectPrivateMaterialsHidden(nonMemberPage);
			await captureEvidence(nonMemberPage, 'US021-T004-desktop-non-member-listing.png');

			await nonMemberPage.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
			await expect(
				nonMemberPage.getByRole('heading', { name: 'Session unavailable' })
			).toBeVisible();
			await expectPrivateMaterialsHidden(nonMemberPage);
			await captureEvidence(nonMemberPage, 'US021-T004-desktop-non-member-direct-denial.png');

			await nonMemberPage.setViewportSize({ width: 390, height: 844 });
			await nonMemberPage.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
			await expect(
				nonMemberPage.getByRole('heading', { name: 'Session unavailable' })
			).toBeVisible();
			await expectPrivateMaterialsHidden(nonMemberPage);
			await captureEvidence(nonMemberPage, 'US021-T004-mobile-non-member-direct-denial.png');

			await nonMemberPage.goto(`${appUrl}/campaigns/campaign-m001`);
			await expect(
				nonMemberPage.getByRole('heading', { name: 'No visible sessions' })
			).toBeVisible();
			await expect(nonMemberPage.getByText('Private campaign access')).toBeVisible();
			await expect(nonMemberPage.getByText('Invited table access')).not.toBeVisible();
			await expectPrivateMaterialsHidden(nonMemberPage);
			await captureEvidence(nonMemberPage, 'US021-T004-mobile-non-member-listing.png');
		} finally {
			await nonMemberContext.close();
		}

		const unauthenticatedContext = await browser.newContext({
			viewport: { width: 1280, height: 900 }
		});
		try {
			const unauthenticatedPage = await unauthenticatedContext.newPage();
			await unauthenticatedPage.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
			await expect(
				unauthenticatedPage.getByRole('heading', { name: 'Session unavailable' })
			).toBeVisible();
			await expectPrivateMaterialsHidden(unauthenticatedPage);
			await captureEvidence(
				unauthenticatedPage,
				'US021-T004-desktop-unauthenticated-direct-denial.png'
			);

			await unauthenticatedPage.setViewportSize({ width: 390, height: 844 });
			await unauthenticatedPage.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);
			await expect(
				unauthenticatedPage.getByRole('heading', { name: 'Session unavailable' })
			).toBeVisible();
			await expectPrivateMaterialsHidden(unauthenticatedPage);
			await captureEvidence(
				unauthenticatedPage,
				'US021-T004-mobile-unauthenticated-direct-denial.png'
			);
		} finally {
			await unauthenticatedContext.close();
		}
	});
});

async function exerciseStartFlow(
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
		await captureEvidence(
			page,
			`US021-T004-${options.evidencePrefix}-first-run-campaign-start.png`
		);

		await page.getByLabel('Campaign name').fill('Evidence Campaign');
		await page.getByRole('button', { name: 'Create campaign' }).click();
		await expect(page).toHaveURL(/\/campaigns\/campaign-local-\d+$/);
		await expect(page.getByText('Evidence Campaign', { exact: true })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Create the first session' })).toBeVisible();
		await captureEvidence(
			page,
			`US021-T004-${options.evidencePrefix}-created-campaign-session-start.png`
		);

		await page.getByLabel('Session title').fill('Evidence Session');
		await page.getByRole('button', { name: 'Create session' }).click();
		await expect(page).toHaveURL(/\/campaigns\/campaign-local-\d+\/sessions\/session-local-\d+$/);
		await expect(page.getByRole('heading', { name: 'Evidence Session' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Session audio upload' })).toBeVisible();
		await page.getByLabel('Session audio file').setInputFiles({
			name: `evidence-${options.evidencePrefix}.webm`,
			mimeType: 'audio/webm',
			buffer: Buffer.alloc(1024 * 1024)
		});
		await page.getByRole('button', { name: 'Start upload' }).click();
		await expect(page.getByText('Upload accepted')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Complete upload' })).not.toBeVisible();
		await expect(page.getByText(`evidence-${options.evidencePrefix}.webm`)).toBeVisible();
		await captureEvidence(
			page,
			`US021-T004-${options.evidencePrefix}-created-session-accepted-upload.png`
		);
	} finally {
		await context.close();
	}
}

async function captureEvidence(page: Page, fileName: string) {
	await expectNoHorizontalOverflow(page);
	await expectNoPrivateRuntimeLeak(page);

	if (!writeEvidence) {
		return;
	}

	await mkdir(evidenceDir, { recursive: true });
	await page.screenshot({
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

async function expectPrivateMaterialsHidden(page: Page) {
	await expect(page.locator('body')).not.toContainText('The Ashen Coast');
	await expect(
		page.getByRole('link', { name: 'The Broken Bridge', exact: true })
	).not.toBeVisible();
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
	await context.addCookies([
		{
			name: 'mementos_person_id',
			value: personId,
			url: appUrl
		}
	]);
}
