import { Buffer } from 'node:buffer';

import { expect, test, type BrowserContext, type Page } from '@playwright/test';

const appUrl = 'http://127.0.0.1:56001';

test.describe('US-001 member-facing campaign/session views', () => {
	test('an invited table member can navigate from campaign sessions to all session materials', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001`);

		await expect(page.getByRole('heading', { name: 'Campaign Record' })).toBeVisible();
		await expect(page.getByRole('link', { name: /Session 1/ })).toBeVisible();
		await expect(page.getByText('Official v2')).toBeVisible();

		await page.getByRole('link', { name: /Open session/ }).click();

		await expect(page.getByRole('heading', { name: 'Session 1' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Raw audio' })).toBeVisible();
		await expect(page.getByText('session-001.webm')).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft transcript' })).toBeVisible();
		await expect(page.getByText('A draft transcript for the table.')).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Draft campaign log' })).toBeVisible();
		await expect(page.getByText('The party crossed the old bridge.')).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Official session record' })).toBeVisible();
		await expect(page.getByText('Latest official account.')).toBeVisible();
	});

	test('a non-member direct session link shows a denial state without private material content', async ({
		context,
		page
	}) => {
		await authenticateAs(context, 'person-non-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
		await expect(page.getByText('A draft transcript for the table.')).not.toBeVisible();
		await expect(page.getByText('The party crossed the old bridge.')).not.toBeVisible();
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
		await expect(page.getByText('The party crossed the old bridge.')).not.toBeVisible();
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
