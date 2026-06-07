import { Buffer } from 'node:buffer';

import { expect, test, type BrowserContext } from '@playwright/test';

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

		await page.goto(`${appUrl}/campaigns/campaign-m001`);
		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		await expect(page.getByText('Upload accepted')).toBeVisible();
		await expect(page.getByText('table-session.webm')).toBeVisible();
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
	});

	test('a non-member cannot use the upload path', async ({ context, page }) => {
		await authenticateAs(context, 'person-non-member');

		await page.goto(`${appUrl}/campaigns/campaign-m001/sessions/session-001`);

		await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Session audio upload' })).not.toBeVisible();
		await expect(page.getByLabel('Session audio file')).not.toBeVisible();
	});
});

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
