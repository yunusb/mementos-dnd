import { mkdir } from 'node:fs/promises';
import path from 'node:path';

import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import pg from 'pg';

const { Client } = pg;

const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56001';
const runtimeMode = process.env.E2E_RUNTIME_MODE;
const authMode = process.env.E2E_AUTH_MODE;
const runId = process.env.US028_E2E_RUN_ID ?? `${Date.now()}`;
const evidenceDirectory = path.join(process.cwd(), 'docs/work/M002-US-028/evidence');
const writeEvidence = process.env.US028_WRITE_PLAYWRIGHT_EVIDENCE === 'true';

test.describe('Complete French and English product runtime', () => {
	test.skip(
		runtimeMode !== 'local_real_provider' || authMode !== 'better_auth',
		'Requires the isolated Node, Better Auth, PostgreSQL, and fake-provider runtime.'
	);

	test('a first-time visitor receives an isolated SSR locale and persists an explicit choice', async ({
		browser
	}) => {
		test.setTimeout(60_000);
		const database = new Client({ connectionString: databaseUrl() });
		await database.connect();
		const campaignCountBefore = await queryScalar<number>(
			database,
			'select count(*)::int from campaign_record_campaigns',
			[]
		);

		try {
			const [french, english, unsupported, absent] = await Promise.all([
				fetchHtml({ 'accept-language': 'fr-FR,fr;q=0.9' }),
				fetchHtml({ 'accept-language': 'en-GB,en;q=0.9' }),
				fetchHtml({ 'accept-language': 'de-DE,de;q=0.9' }),
				fetchHtml()
			]);

			expectFrenchDocument(french);
			expectEnglishDocument(english);
			expectFrenchDocument(unsupported);
			expectFrenchDocument(absent);

			const concurrentResponses = await Promise.all(
				Array.from({ length: 12 }, (_, index) =>
					fetchHtml({
						'accept-language': index % 2 === 0 ? 'fr-FR,fr;q=0.9' : 'en-GB,en;q=0.9'
					})
				)
			);
			for (const [index, html] of concurrentResponses.entries()) {
				if (index % 2 === 0) expectFrenchDocument(html);
				else expectEnglishDocument(html);
			}

			const context = await browser.newContext({
				locale: 'fr-FR',
				viewport: { width: 1280, height: 900 }
			});
			try {
				const page = await context.newPage();
				const expectedUrl = `${appUrl}/?view=archive&locale-proof=preserved`;
				await page.goto(expectedUrl);
				await expect(page).toHaveURL(expectedUrl);
				await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
				await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
				await expect(page.getByRole('heading', { name: 'Identité du membre' })).toBeVisible();
				await expect(page.getByRole('combobox', { name: 'Langue de l’interface' })).toHaveValue(
					'fr'
				);
				await captureSurface(page, 'US028-T006-desktop-fr-light-first-visit.png');

				await page.getByRole('combobox', { name: 'Langue de l’interface' }).selectOption('en');
				await expect(page).toHaveURL(expectedUrl);
				await expect(page.locator('html')).toHaveAttribute('lang', 'en');
				await expect(page.getByRole('heading', { name: 'Table member identity' })).toBeVisible();
				await expectLocaleCookie(context, 'en');

				await page.reload();
				await expect(page).toHaveURL(expectedUrl);
				await expect(page.locator('html')).toHaveAttribute('lang', 'en');
				await page.setViewportSize({ width: 390, height: 844 });
				await page.getByRole('switch', { name: 'Use dark theme' }).click();
				await expect(page.locator('html')).toHaveClass(/dark/);
				await captureSurface(page, 'US028-T006-mobile-en-dark-explicit-choice.png');
				await expectNoPrivateRuntimeLeak(page);
			} finally {
				await context.close();
			}

			expect(
				await queryScalar<number>(
					database,
					'select count(*)::int from campaign_record_campaigns',
					[]
				)
			).toBe(campaignCountBefore);
		} finally {
			await database.end();
		}
	});

	test('an invited member keeps domain records and access boundaries unchanged while switching locale', async ({
		browser
	}) => {
		test.setTimeout(90_000);
		const memberContext = await browser.newContext({
			locale: 'en-GB',
			viewport: { width: 1280, height: 900 }
		});
		const nonMemberContext = await browser.newContext({
			locale: 'fr-FR',
			viewport: { width: 390, height: 844 }
		});
		const unauthenticatedContext = await browser.newContext({ locale: 'en-GB' });
		const database = new Client({ connectionString: databaseUrl() });
		await database.connect();

		try {
			const member = await signUp(memberContext, 'member');
			const page = await memberContext.newPage();
			await page.goto(appUrl);
			await expect(page.getByRole('heading', { name: 'Start a campaign record' })).toBeVisible();
			await page.getByLabel('Campaign name').fill('The Bilingual Observatory');
			await page.getByRole('button', { name: 'Create campaign' }).click();
			await expect(page).toHaveURL(/\/campaigns\/[^/]+$/);
			await page.getByLabel('Session title').fill('Session of Still Waters');
			await page.getByRole('button', { name: 'Create session' }).click();
			await expect(page).toHaveURL(/\/campaigns\/[^/]+\/sessions\/[^/]+$/);
			const sessionUrl = page.url();
			const { campaignId, sessionId } = parseSessionUrl(sessionUrl);
			const domainSnapshotBefore = await domainSnapshot(database, {
				campaignId,
				personId: member.personId,
				sessionId
			});

			await expect(page.getByRole('heading', { name: 'Session audio upload' })).toBeVisible();
			await expect(page.getByText('The Bilingual Observatory', { exact: true })).toBeVisible();
			await expect(page.getByRole('heading', { name: 'Session of Still Waters' })).toBeVisible();
			await page.getByRole('combobox', { name: 'Interface language' }).selectOption('fr');
			await expect(page).toHaveURL(sessionUrl);
			await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
			await expect(page.getByRole('tab', { name: 'Aperçu' })).toHaveAttribute(
				'aria-selected',
				'true'
			);
			await expect(
				page.getByRole('heading', { name: 'Téléversement de l’audio de session' })
			).toBeVisible();
			await expect(page.getByText('The Bilingual Observatory', { exact: true })).toBeVisible();
			await expect(page.getByRole('heading', { name: 'Session of Still Waters' })).toBeVisible();
			await page.getByRole('switch', { name: 'Utiliser le thème sombre' }).click();
			await expect(page.locator('html')).toHaveClass(/dark/);
			await captureSurface(page, 'US028-T006-desktop-fr-dark-better-auth-session.png');

			await page.reload();
			await expect(page).toHaveURL(sessionUrl);
			await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
			await expect(page.getByText('The Bilingual Observatory', { exact: true })).toBeVisible();
			await expect(page.getByRole('heading', { name: 'Session of Still Waters' })).toBeVisible();
			expect(
				await domainSnapshot(database, { campaignId, personId: member.personId, sessionId })
			).toStrictEqual(domainSnapshotBefore);

			await signUp(nonMemberContext, 'non-member');
			const nonMemberPage = await nonMemberContext.newPage();
			await nonMemberPage.goto(sessionUrl);
			await expect(nonMemberPage.locator('html')).toHaveAttribute('lang', 'fr');
			await expect(
				nonMemberPage.getByRole('heading', { name: 'Session indisponible' })
			).toBeVisible();
			await expectConcealedSession(nonMemberPage);
			await captureSurface(nonMemberPage, 'US028-T006-mobile-fr-light-better-auth-denial.png');

			const unauthenticatedPage = await unauthenticatedContext.newPage();
			await unauthenticatedPage.goto(sessionUrl);
			await expect(unauthenticatedPage.locator('html')).toHaveAttribute('lang', 'en');
			await expect(
				unauthenticatedPage.getByRole('heading', { name: 'Session unavailable' })
			).toBeVisible();
			await expectConcealedSession(unauthenticatedPage);
		} finally {
			await database.end();
			await memberContext.close();
			await nonMemberContext.close();
			await unauthenticatedContext.close();
		}
	});
});

async function fetchHtml(headers?: Record<string, string>): Promise<string> {
	const response = await fetch(appUrl, { headers });
	expect(response.status).toBe(200);
	expect(response.headers.get('content-type')).toContain('text/html');
	return response.text();
}

function expectFrenchDocument(html: string): void {
	expect(html).toContain('<html lang="fr" dir="ltr">');
	expect(html).toContain('Vérification de l’identité du membre');
	expect(html).not.toContain('Checking table member identity');
}

function expectEnglishDocument(html: string): void {
	expect(html).toContain('<html lang="en" dir="ltr">');
	expect(html).toContain('Checking table member identity');
	expect(html).not.toContain('Vérification de l’identité du membre');
}

async function signUp(
	context: BrowserContext,
	label: string
): Promise<{ personId: string; email: string }> {
	const email = `us028-${label}-${runId}@example.invalid`;
	const response = await context.request.post(`${appUrl}/api/auth/sign-up/email`, {
		data: {
			name: `US028 ${label}`,
			email,
			password: 'correct horse battery staple'
		}
	});
	expect(response.status()).toBe(200);
	const body = (await response.json()) as { user: { id: string } };
	return { personId: body.user.id, email };
}

function parseSessionUrl(url: string): { campaignId: string; sessionId: string } {
	const match = new URL(url).pathname.match(/^\/campaigns\/([^/]+)\/sessions\/([^/]+)$/);
	if (match === null) throw new Error(`Unexpected session URL shape: ${url}`);
	return { campaignId: match[1], sessionId: match[2] };
}

async function domainSnapshot(
	database: pg.Client,
	input: { campaignId: string; personId: string; sessionId: string }
): Promise<Record<string, unknown>> {
	const result = await database.query(
		`select
			c.title as campaign_title,
			s.title as session_title,
			c.created_at as campaign_created_at,
			s.created_at as session_created_at,
			(select count(*)::int from membership_campaign_memberships m
			 where m.person_id = $3 and m.campaign_id = $1 and m.status = 'active') as membership_count,
			(select count(*)::int from campaign_record_upload_attempts u
			 where u.campaign_id = $1 and u.session_id = $2) as upload_attempt_count,
			(select count(*)::int from campaign_record_draft_transcripts t
			 where t.campaign_id = $1 and t.session_id = $2) as transcript_count,
			(select count(*)::int from campaign_record_draft_campaign_logs l
			 where l.campaign_id = $1 and l.session_id = $2) as campaign_log_count
		 from campaign_record_campaigns c
		 join campaign_record_sessions s on s.campaign_id = c.id
		 where c.id = $1 and s.id = $2`,
		[input.campaignId, input.sessionId, input.personId]
	);
	expect(result.rows).toHaveLength(1);
	return result.rows[0] as Record<string, unknown>;
}

async function expectLocaleCookie(context: BrowserContext, locale: 'fr' | 'en'): Promise<void> {
	const localeCookie = (await context.cookies()).find(
		(cookie) => cookie.name === 'PARAGLIDE_LOCALE'
	);
	expect(localeCookie?.value).toBe(locale);
}

async function expectConcealedSession(page: Page): Promise<void> {
	await expect(page.locator('body')).not.toContainText('The Bilingual Observatory');
	await expect(page.locator('body')).not.toContainText('Session of Still Waters');
	await expect(
		page.getByRole('heading', { name: /Session audio upload|Téléversement/ })
	).toHaveCount(0);
	await expectNoPrivateRuntimeLeak(page);
}

async function captureSurface(page: Page, fileName: string): Promise<void> {
	await expect(page.getByRole('combobox')).toBeEnabled();
	await expect(page.getByRole('switch')).toBeEnabled();
	await expectNoHorizontalOverflow(page);
	if (!writeEvidence) return;
	await mkdir(evidenceDirectory, { recursive: true });
	await page.screenshot({
		animations: 'disabled',
		caret: 'hide',
		fullPage: true,
		path: path.join(evidenceDirectory, fileName)
	});
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
	const noOverflow = await page.evaluate(
		() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
	);
	expect(noOverflow).toBe(true);
}

async function expectNoPrivateRuntimeLeak(page: Page): Promise<void> {
	const body = page.locator('body');
	await expect(body).not.toContainText('private/raw-audio');
	await expect(body).not.toContainText('storageKey');
	await expect(body).not.toContainText('downloadUrl');
	await expect(body).not.toContainText('providerCorrelationId');
	await expect(body).not.toContainText('MISTRAL_API_KEY');
	await expect(body).not.toContainText('BETTER_AUTH_SECRET');
	await expect(page.locator('a[href*="raw-audio"], a[href*="upload-token"]')).toHaveCount(0);
}

async function queryScalar<T>(
	database: pg.Client,
	text: string,
	values: readonly unknown[]
): Promise<T> {
	const result = await database.query(text, [...values]);
	expect(result.rows).toHaveLength(1);
	return Object.values(result.rows[0] as Record<string, T>)[0] as T;
}

function databaseUrl(): string {
	const port = process.env.MEMENTOS_POSTGRES_PORT;
	if (port === undefined) throw new Error('MEMENTOS_POSTGRES_PORT is required.');
	return `postgres://mementos@127.0.0.1:${port}/mementos`;
}
