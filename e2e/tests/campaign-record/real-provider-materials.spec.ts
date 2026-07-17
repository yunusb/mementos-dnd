import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import pg from 'pg';

const { Client } = pg;

const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:56003';
const realProviderE2eEnabled = process.env.US020_RUN_REAL_PROVIDER_E2E === 'true';
const realProviderSessionId =
	process.env.US020_REAL_PROVIDER_E2E_SESSION_ID ?? 'session-us020-real-provider-excerpt';

test.describe('Real-provider generated session materials', () => {
	test.skip(
		!realProviderE2eEnabled,
		'Set US020_RUN_REAL_PROVIDER_E2E=true through npm run test:e2e:real-provider.'
	);

	test('member-gates generated session materials in the browser', async ({
		browser,
		context,
		page
	}) => {
		const nonMemberContext = await browser.newContext();
		const validationUserIds: string[] = [];

		try {
			const memberUserId = await signUp(context, 'real-member');
			validationUserIds.push(memberUserId);
			const nonMemberUserId = await signUp(nonMemberContext, 'real-non-member');
			validationUserIds.push(nonMemberUserId);

			await addCampaignMembership(memberUserId);

			await page.goto(`${appUrl}/campaigns/campaign-m001`);
			await expect(
				page.getByRole('link', { name: 'US-020 real-provider fixture session', exact: true })
			).toBeVisible();
			await page
				.getByRole('link', { name: 'US-020 real-provider fixture session', exact: true })
				.click();

			await expect(
				page.getByRole('heading', { name: 'US-020 real-provider fixture session' })
			).toBeVisible();
			await expect(page.getByRole('tab', { name: 'Chronicle' })).toHaveAttribute(
				'aria-selected',
				'true'
			);
			await expect(page.getByRole('heading', { name: 'Draft campaign log' })).toBeVisible();
			await expect(page.getByRole('heading', { name: 'Draft transcript' })).not.toBeVisible();
			const campaignLogSection = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
			await expect(campaignLogSection.getByText('Draft, not official')).toBeVisible();
			await expect(campaignLogSection.getByRole('heading', { name: 'Recap' })).toBeVisible();
			await expect(campaignLogSection.getByRole('heading', { name: 'Key events' })).toBeVisible();
			await expect(
				campaignLogSection.getByRole('heading', { name: 'NPCs encountered' })
			).toBeVisible();
			await expect(
				campaignLogSection.getByRole('heading', { name: 'Locations visited' })
			).toBeVisible();
			await expect(
				campaignLogSection.getByRole('heading', { name: 'Quest updates' })
			).toBeVisible();
			await expect(
				campaignLogSection.getByRole('heading', { name: 'Loot / rewards' })
			).toBeVisible();
			await expect(
				campaignLogSection.getByRole('heading', { name: 'Character moments' })
			).toBeVisible();
			await expect(
				campaignLogSection.getByRole('heading', { name: 'Unresolved questions' })
			).toBeVisible();
			await expect(
				campaignLogSection.getByRole('heading', { name: 'Next-session hooks' })
			).toBeVisible();
			await expectNoPrivateRuntimeLeak(page);

			await page.getByRole('tab', { name: 'Evidence' }).click();
			await expect(page.getByRole('tab', { name: 'Evidence' })).toHaveAttribute(
				'aria-selected',
				'true'
			);
			await expect(page.getByRole('heading', { name: 'Draft transcript' })).toBeVisible();
			await expect(page.getByRole('list', { name: 'Draft transcript segments' })).toBeVisible();
			await expect(page.getByRole('heading', { name: 'Draft campaign log' })).not.toBeVisible();
			await expectNoPrivateRuntimeLeak(page);

			const nonMemberPage = await nonMemberContext.newPage();
			await nonMemberPage.goto(
				`${appUrl}/campaigns/campaign-m001/sessions/${realProviderSessionId}`
			);
			await expect(
				nonMemberPage.getByRole('heading', { name: 'Session unavailable' })
			).toBeVisible();
			await expect(
				nonMemberPage.getByRole('heading', { name: 'Draft transcript' })
			).not.toBeVisible();
			await expect(
				nonMemberPage.getByRole('heading', { name: 'Draft campaign log' })
			).not.toBeVisible();
			await expect(
				nonMemberPage.getByRole('heading', { name: 'US-020 real-provider fixture session' })
			).not.toBeVisible();
			await expect(nonMemberPage.getByRole('tab', { name: 'Chronicle' })).not.toBeVisible();
			await expect(nonMemberPage.getByRole('tab', { name: 'Evidence' })).not.toBeVisible();
			await expectNoPrivateRuntimeLeak(nonMemberPage);

			await nonMemberPage.goto(`${appUrl}/campaigns/campaign-m001`);
			await expect(
				nonMemberPage.getByRole('link', {
					name: 'US-020 real-provider fixture session',
					exact: true
				})
			).not.toBeVisible();
			await expectSessionAbsentFromListing(nonMemberPage);
			await expectNoPrivateRuntimeLeak(nonMemberPage);

			const unauthenticatedContext = await browser.newContext();
			try {
				const unauthenticatedPage = await unauthenticatedContext.newPage();
				await unauthenticatedPage.goto(
					`${appUrl}/campaigns/campaign-m001/sessions/${realProviderSessionId}`
				);
				await expect(
					unauthenticatedPage.getByRole('heading', { name: 'Session unavailable' })
				).toBeVisible();
				await expect(
					unauthenticatedPage.getByRole('heading', { name: 'Draft transcript' })
				).not.toBeVisible();
				await expect(
					unauthenticatedPage.getByRole('heading', { name: 'Draft campaign log' })
				).not.toBeVisible();
				await expect(
					unauthenticatedPage.getByRole('heading', {
						name: 'US-020 real-provider fixture session'
					})
				).not.toBeVisible();
				await expect(unauthenticatedPage.getByRole('tab', { name: 'Chronicle' })).not.toBeVisible();
				await expect(unauthenticatedPage.getByRole('tab', { name: 'Evidence' })).not.toBeVisible();
				await expectNoPrivateRuntimeLeak(unauthenticatedPage);

				await unauthenticatedPage.goto(`${appUrl}/campaigns/campaign-m001`);
				await expect(
					unauthenticatedPage.getByRole('link', {
						name: 'US-020 real-provider fixture session',
						exact: true
					})
				).not.toBeVisible();
				await expectSessionAbsentFromListing(unauthenticatedPage);
				await expectNoPrivateRuntimeLeak(unauthenticatedPage);
			} finally {
				await unauthenticatedContext.close();
			}
		} finally {
			await removeValidationUsers(validationUserIds);
			await nonMemberContext.close();
		}
	});
});

async function signUp(context: BrowserContext, label: string): Promise<string> {
	const response = await context.request.post(`${appUrl}/api/auth/sign-up/email`, {
		data: {
			name: `US020 ${label}`,
			email: `us020-${label}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`,
			password: 'correct horse battery staple'
		}
	});
	expect(response.status()).toBe(200);

	const body = (await response.json()) as { user: { id: string } };
	return body.user.id;
}

async function addCampaignMembership(personId: string): Promise<void> {
	const client = new Client({ connectionString: databaseUrl() });
	await client.connect();
	try {
		await client.query(
			`insert into membership_campaign_memberships (person_id, campaign_id, status, created_at)
			 values ($1, 'campaign-m001', 'active', current_timestamp)
			 on conflict (person_id, campaign_id) do update set status = 'active'`,
			[personId]
		);
	} finally {
		await client.end();
	}
}

async function removeValidationUsers(personIds: readonly string[]): Promise<void> {
	if (personIds.length === 0) {
		return;
	}

	const client = new Client({ connectionString: databaseUrl() });
	await client.connect();
	try {
		await client.query('delete from membership_campaign_memberships where person_id = any($1)', [
			personIds
		]);
		await client.query('delete from "user" where id = any($1)', [personIds]);
	} finally {
		await client.end();
	}
}

async function expectNoPrivateRuntimeLeak(page: Page): Promise<void> {
	await expect(page.locator('body')).not.toContainText('private/raw-audio');
	await expect(page.locator('body')).not.toContainText('storageKey');
	await expect(page.locator('body')).not.toContainText('downloadUrl');
	await expect(page.locator('body')).not.toContainText('providerCorrelationId');
	await expect(page.locator('body')).not.toContainText('MISTRAL_API_KEY');
	await expect(page.locator('body')).not.toContainText('BETTER_AUTH_SECRET');
	await expect(page.locator('a[href*="raw-audio"]')).toHaveCount(0);
	await expect(page.locator('a[href*="upload-token"]')).toHaveCount(0);
}

async function expectSessionAbsentFromListing(page: Page): Promise<void> {
	await expect(
		page.locator(`a[href="/campaigns/campaign-m001/sessions/${realProviderSessionId}"]`)
	).toHaveCount(0);
}

function databaseUrl(): string {
	const value = process.env.US020_REAL_PROVIDER_E2E_DATABASE_URL;
	if (value === undefined || value.trim() === '') {
		throw new Error('US020_REAL_PROVIDER_E2E_DATABASE_URL is required.');
	}

	return value;
}
