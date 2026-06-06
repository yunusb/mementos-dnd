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
