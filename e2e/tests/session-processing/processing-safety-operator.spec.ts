import { spawnSync } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import pg from 'pg';

const { Client } = pg;

const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56001';
const runtimeMode = process.env.E2E_RUNTIME_MODE;
const authMode = process.env.E2E_AUTH_MODE;
const runId = process.env.US025_E2E_RUN_ID ?? `${Date.now()}`;
const evidenceDirectory = path.join(process.cwd(), 'docs/work/M002-US-025/evidence');
const writeEvidence = process.env.US025_WRITE_PLAYWRIGHT_EVIDENCE === 'true';

const privateCampaign = {
	id: `campaign-us025-private-${runId}`,
	title: 'Temple of the Glass Wyrm',
	sessionId: `session-us025-private-${runId}`,
	sessionTitle: 'The Unspoken Reliquary',
	transcript: 'Private table words that operator authority must never reveal.',
	chronicle: 'A private Chronicle account that must remain membership-gated.'
};

test.describe('Processing Safety operator authority and privacy', () => {
	test.skip(
		runtimeMode !== 'local_real_provider' || authMode !== 'better_auth',
		'Requires the isolated Node, Better Auth, Postgres, and fake-provider runtime.'
	);

	test('a granted operator controls redacted safety without gaining campaign access and loses facts on revocation', async ({
		browser,
		context,
		page
	}) => {
		test.setTimeout(90_000);
		const ownerContext = await browser.newContext();
		const nonOperatorContext = await browser.newContext();
		const database = new Client({ connectionString: databaseUrl() });
		await database.connect();
		const browserErrors: string[] = [];
		page.on('pageerror', (error) => browserErrors.push(error.message));
		page.on('console', (message) => {
			if (message.type() === 'error') browserErrors.push(message.text());
		});

		try {
			const operator = await signUp(context, 'operator');
			const owner = await signUp(ownerContext, 'campaign-owner');
			const nonOperator = await signUp(nonOperatorContext, 'non-operator');
			await seedPrivateCampaign(database, owner.personId);
			bootstrapOperator(operator.personId);
			await seedOperationalFacts(database, owner.personId);

			await page.goto(`${appUrl}/operations/processing-safety`);
			await expect(
				page.getByRole('heading', { name: 'Keep processing within its limits' })
			).toBeVisible();
			await expect(page.getByText('Near ceiling', { exact: true })).toBeVisible();
			const ceilingSummary = page.getByLabel('Deployment ceiling');
			await expect(ceilingSummary.getByText('€7.00', { exact: true })).toBeVisible();
			await expect(ceilingSummary.getByText('€1.50', { exact: true })).toHaveCount(2);
			await expect(page.getByRole('button', { name: 'Review', exact: true })).toHaveCount(2);
			await expectOperationalPrivacy(page, [operator.personId, owner.personId]);
			await captureSurface(page, 'US025-T005-desktop-en-light-near-ceiling.png');

			await page.setViewportSize({ width: 390, height: 844 });
			await page.getByRole('switch', { name: 'Use dark theme' }).click();
			await page.getByRole('combobox', { name: 'Interface language' }).selectOption('fr');
			await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
			await expect(page.locator('html')).toHaveClass(/dark/);
			await page.getByRole('button', { name: 'Examiner', exact: true }).first().click();
			await expect(
				page.getByRole('alertdialog', { name: 'Autoriser une seule tentative ?' })
			).toBeVisible();
			const overrideDialog = page.getByRole('alertdialog', {
				name: 'Autoriser une seule tentative ?'
			});
			await expect(overrideDialog).toContainText(
				'ne modifie ni le plafond du déploiement ni l’accès aux campagnes'
			);
			await expect
				.poll(() => overrideDialog.evaluate((element) => element.contains(document.activeElement)))
				.toBe(true);
			await page.getByRole('button', { name: 'Confirmer l’autorisation unique' }).click();
			await expect(page.getByText('Un motif est requis.')).toBeVisible();
			await captureSurface(page, 'US025-T005-mobile-fr-dark-override-validation.png', false);
			await page.getByLabel('Motif').fill('Reprise contrôlée après validation de la durée.');
			await page.getByRole('button', { name: 'Confirmer l’autorisation unique' }).click();
			await expect(
				page.getByText('L’autorisation unique est enregistrée pour cette tentative.')
			).toBeVisible();

			const override = await queryOne<{
				status: string;
				actor_person_id: string;
				reason: string;
			}>(
				database,
				`select status, actor_person_id, reason
				 from session_processing_one_attempt_overrides`,
				[]
			);
			expect(override).toStrictEqual({
				status: 'authorized',
				actor_person_id: operator.personId,
				reason: 'Reprise contrôlée après validation de la durée.'
			});

			await page.getByRole('button', { name: 'Modifier le plafond' }).click();
			await page.getByLabel('Nouveau plafond en unités monétaires mineures').fill('850');
			await page.getByLabel('Motif de la modification').fill('Limite de sécurité approuvée.');
			await page.getByRole('button', { name: 'Confirmer le nouveau plafond' }).click();
			await expect(page.getByText('Le plafond du déploiement est mis à jour.')).toBeVisible();
			await expect(page.getByText('Traitement bloqué', { exact: true })).toBeVisible();

			await page.getByRole('button', { name: 'Examiner', exact: true }).click();
			await page.getByLabel('Motif').fill('Cette tentative doit rester bloquée par le plafond.');
			await page.getByRole('button', { name: 'Confirmer l’autorisation unique' }).click();
			await expect(
				page.getByText(/Le plafond du déploiement bloque toujours cette tentative/)
			).toBeVisible();
			await expect(
				page.getByRole('alertdialog', { name: 'Autoriser une seule tentative ?' })
			).not.toBeVisible();
			await captureSurface(page, 'US025-T005-mobile-fr-dark-hard-ceiling-denial.png', false);

			expect(
				await queryScalar<number>(
					database,
					`select count(*)::int
					 from session_processing_one_attempt_overrides`,
					[]
				)
			).toBe(1);
			expect(
				await queryColumn<string>(
					database,
					`select event
					 from session_processing_safety_audit
					 order by occurred_at`,
					[]
				)
			).toEqual(
				expect.arrayContaining([
					'one_attempt_override_authorized',
					'deployment_ceiling_changed',
					'one_attempt_override_ceiling_denied'
				])
			);

			await page.getByRole('tab', { name: 'Journal d’audit' }).click();
			await expect(
				page.getByText('Autorisation unique enregistrée', { exact: true })
			).toBeVisible();
			await expect(page.getByText('Plafond du déploiement modifié', { exact: true })).toBeVisible();
			await expect(
				page.getByText('Autorisation bloquée par le plafond', { exact: true })
			).toBeVisible();

			await page.setViewportSize({ width: 1280, height: 900 });
			await page.getByRole('combobox', { name: 'Langue de l’interface' }).selectOption('en');
			await expect(page.locator('html')).toHaveAttribute('lang', 'en');
			await page.getByRole('switch', { name: 'Use light theme' }).click();
			await page.goto(`${appUrl}/`);
			await expect(page.locator('body')).not.toContainText(privateCampaign.title);
			await expect(page.locator('body')).not.toContainText(privateCampaign.sessionTitle);
			await page.goto(`${appUrl}/campaigns/${privateCampaign.id}`);
			await expect(page.getByRole('heading', { name: 'Private campaign workspace' })).toBeVisible();
			await expect(page.getByRole('heading', { name: 'No visible sessions' })).toBeVisible();
			await expectPrivateCampaignConcealed(page);
			await page.goto(
				`${appUrl}/campaigns/${privateCampaign.id}/sessions/${privateCampaign.sessionId}`
			);
			await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
			await expectPrivateCampaignConcealed(page);
			expect(
				await queryScalar<number>(
					database,
					`select count(*)::int
					 from membership_campaign_memberships
					 where person_id = $1 and campaign_id = $2`,
					[operator.personId, privateCampaign.id]
				)
			).toBe(0);

			const nonOperatorPage = await nonOperatorContext.newPage();
			await nonOperatorPage.setViewportSize({ width: 390, height: 844 });
			await nonOperatorPage.goto(`${appUrl}/operations/processing-safety`);
			await expect(
				nonOperatorPage.getByRole('heading', { name: 'Operator authority required' })
			).toBeVisible();
			await expectOperationalDenialPrivacy(nonOperatorPage, [nonOperator.personId, owner.personId]);
			await captureSurface(nonOperatorPage, 'US025-T005-mobile-en-light-non-operator-denial.png');

			await page.goto(`${appUrl}/operations/processing-safety`);
			await page.getByRole('tab', { name: 'Operator access' }).click();
			await page.getByRole('button', { name: 'Revoke' }).click();
			const revokeDialog = page.getByRole('alertdialog', { name: 'Revoke operator authority?' });
			await expect(revokeDialog).toContainText('loaded operational facts will be removed');
			await page.getByRole('button', { name: 'Revoke authority' }).click();
			await expect(page.getByRole('heading', { name: 'Operator authority ended' })).toBeVisible();
			await expectOperationalDenialPrivacy(page, [operator.personId, owner.personId]);
			await captureSurface(page, 'US025-T005-desktop-en-light-self-revoked.png');

			const revokedGrant = await queryOne<{ status: string; revision: number }>(
				database,
				`select status, revision
				 from membership_operator_grants
				 where person_id = $1`,
				[operator.personId]
			);
			expect(revokedGrant).toStrictEqual({ status: 'revoked', revision: 2 });
			expect(
				await queryColumn<string>(
					database,
					`select event_type
					 from membership_operator_authority_audit
					 where person_id = $1
					 order by revision`,
					[operator.personId]
				)
			).toStrictEqual(['operator_authority_bootstrapped', 'operator_authority_revoked']);

			await page.reload();
			await expect(
				page.getByRole('heading', { name: 'Operator authority required' })
			).toBeVisible();
			await expectOperationalDenialPrivacy(page, [operator.personId, owner.personId]);
			expect(browserErrors).toStrictEqual([]);
		} finally {
			await database.end();
			await ownerContext.close();
			await nonOperatorContext.close();
		}
	});
});

async function signUp(
	context: BrowserContext,
	label: string
): Promise<{ personId: string; email: string }> {
	const email = `us025-${label}-${runId}@example.invalid`;
	const response = await context.request.post(`${appUrl}/api/auth/sign-up/email`, {
		data: {
			name: `US025 ${label}`,
			email,
			password: 'correct horse battery staple'
		}
	});
	expect(response.status()).toBe(200);
	const body = (await response.json()) as { user: { id: string } };
	return { personId: body.user.id, email };
}

function bootstrapOperator(personId: string): void {
	const result = spawnSync('npm', ['run', 'operator:grant'], {
		cwd: process.cwd(),
		encoding: 'utf8',
		env: {
			...process.env,
			DATABASE_URL: databaseUrl(),
			OPERATOR_GRANT_ACTION: 'bootstrap',
			OPERATOR_GRANT_ACTOR_PERSON_ID: personId,
			OPERATOR_GRANT_PERSON_ID: personId
		}
	});
	expect(result.status, result.stderr).toBe(0);
	expect(result.stdout).toContain('"outcome":"bootstrapped"');
	expect(result.stdout).toContain('"personReference":"[redacted]"');
	expect(result.stdout).not.toContain(personId);
}

async function seedPrivateCampaign(database: pg.Client, ownerPersonId: string): Promise<void> {
	const now = new Date().toISOString();
	await database.query('begin');
	try {
		await database.query(
			`insert into campaign_record_campaigns (id, title, created_at)
			 values ($1, $2, $3)`,
			[privateCampaign.id, privateCampaign.title, now]
		);
		await database.query(
			`insert into campaign_record_sessions (campaign_id, id, title, created_at)
			 values ($1, $2, $3, $4)`,
			[privateCampaign.id, privateCampaign.sessionId, privateCampaign.sessionTitle, now]
		);
		await database.query(
			`insert into membership_campaign_memberships (person_id, campaign_id, status, created_at)
			 values ($1, $2, 'active', $3)`,
			[ownerPersonId, privateCampaign.id, now]
		);
		await database.query(
			`insert into campaign_record_draft_transcripts (
				campaign_id, session_id, content, language, source_raw_audio_reference_id,
				speaker_label_state, updated_at, created_at
			 ) values ($1, $2, $3, 'en', $4, 'best_effort', $5, $5)`,
			[
				privateCampaign.id,
				privateCampaign.sessionId,
				privateCampaign.transcript,
				`raw-private-us025-${runId}`,
				now
			]
		);
		await database.query(
			`insert into campaign_record_draft_campaign_logs (
				campaign_id, session_id, title, content, schema_version, language,
				source_transcript_reference_id, is_official, uncertainties, updated_at, created_at
			 ) values ($1, $2, $3, $4, 'campaign_log.v1', 'en', $5, false, '[]'::jsonb, $6, $6)`,
			[
				privateCampaign.id,
				privateCampaign.sessionId,
				privateCampaign.sessionTitle,
				privateCampaign.chronicle,
				`transcript-private-us025-${runId}`,
				now
			]
		);
		await database.query('commit');
	} catch (error) {
		await database.query('rollback');
		throw error;
	}
}

async function seedOperationalFacts(database: pg.Client, personId: string): Promise<void> {
	const now = new Date().toISOString();
	const identifiers = {
		usageReservation: `reservation-us025-usage-${runId}`,
		usageAttempt: `attempt-us025-usage-${runId}`,
		unknownReservation: `reservation-us025-unknown-${runId}`,
		unknownAttempt: `attempt-us025-unknown-${runId}`,
		firstOverrideAttempt: `attempt-us025-override-a-${runId}`,
		secondOverrideAttempt: `attempt-us025-override-b-${runId}`
	};
	await database.query('begin');
	try {
		await database.query(
			`insert into session_processing_allowance_policies (
				currency, rolling_window_seconds, user_audio_limit_seconds,
				deployment_cost_limit_minor_units, revision, updated_at
			 ) values ('EUR', 2592000, 43200, 1000, 1, $1)
			 on conflict (currency) do update set
				 rolling_window_seconds = excluded.rolling_window_seconds,
				 user_audio_limit_seconds = excluded.user_audio_limit_seconds,
				 deployment_cost_limit_minor_units = excluded.deployment_cost_limit_minor_units,
				 revision = excluded.revision,
				 updated_at = excluded.updated_at`,
			[now]
		);
		await database.query(
			`insert into session_processing_allowance_reservations (
				id, idempotency_key, person_id, campaign_id, session_id, job_id, attempt_id,
				step, requested_audio_seconds, requested_cost_minor_units, currency, status,
				override_actor_id, override_reason, release_reason, released_at, unknown_marked_at,
				created_at, updated_at
			 ) values
				($1, $2, $3, $4, $5, $6, $7, 'transcription', 4200, 700, 'EUR', 'reconciled',
				 null, null, null, null, null, $8, $8),
				($9, $10, $3, $4, $5, $11, $12, 'campaign_log_generation', 0, 150, 'EUR',
				 'outcome_unknown', null, null, null, null, $8, $8, $8)`,
			[
				identifiers.usageReservation,
				`allowance-us025-usage-${runId}`,
				personId,
				privateCampaign.id,
				privateCampaign.sessionId,
				`job-us025-usage-${runId}`,
				identifiers.usageAttempt,
				now,
				identifiers.unknownReservation,
				`allowance-us025-unknown-${runId}`,
				`job-us025-unknown-${runId}`,
				identifiers.unknownAttempt
			]
		);
		await database.query(
			`insert into session_processing_allowance_usage (
				usage_id, reservation_id, idempotency_key, person_id, campaign_id, session_id,
				job_id, attempt_id, step, outcome, processed_audio_seconds, cost_minor_units,
				currency, occurred_at, created_at
			 ) values ($1, $2, $3, $4, $5, $6, $7, $8, 'transcription', 'succeeded',
				4200, 700, 'EUR', $9, $9)`,
			[
				`usage-us025-${runId}`,
				identifiers.usageReservation,
				`usage-idempotency-us025-${runId}`,
				personId,
				privateCampaign.id,
				privateCampaign.sessionId,
				`job-us025-usage-${runId}`,
				identifiers.usageAttempt,
				now
			]
		);
		await database.query(
			`insert into session_processing_activation_states (
				campaign_id, session_id, person_id, job_id, attempt_id, idempotency_key,
				raw_audio_reference_id, state, remaining_audio_seconds, next_audio_renewal_at,
				requested_audio_seconds, requested_cost_minor_units, currency, updated_at
			 ) values
				($1, $2, $3, $4, $5, $6, $7, 'user_allowance_unavailable', 0, $8, 7800, 40, 'EUR', $8),
				($9, $10, $3, $11, $12, $13, $14, 'user_allowance_unavailable', 0, $8, 3600, 80, 'EUR', $8)`,
			[
				`${privateCampaign.id}-override-a`,
				`${privateCampaign.sessionId}-override-a`,
				personId,
				`job-us025-override-a-${runId}`,
				identifiers.firstOverrideAttempt,
				`activation-us025-override-a-${runId}`,
				`raw-us025-override-a-${runId}`,
				now,
				`${privateCampaign.id}-override-b`,
				`${privateCampaign.sessionId}-override-b`,
				`job-us025-override-b-${runId}`,
				identifiers.secondOverrideAttempt,
				`activation-us025-override-b-${runId}`,
				`raw-us025-override-b-${runId}`
			]
		);
		await database.query('commit');
	} catch (error) {
		await database.query('rollback');
		throw error;
	}
}

async function captureSurface(page: Page, fileName: string, fullPage = true): Promise<void> {
	await expectNoHorizontalOverflow(page);
	if (!writeEvidence) return;
	await mkdir(evidenceDirectory, { recursive: true });
	await page.screenshot({ fullPage, path: path.join(evidenceDirectory, fileName) });
}

async function expectOperationalPrivacy(
	page: Page,
	privateValues: readonly string[]
): Promise<void> {
	const body = page.locator('body');
	await expect(body).toContainText(/usr_[A-Za-z0-9_-]{16}/);
	for (const value of [...privateValues, ...Object.values(privateCampaign)]) {
		await expect(body).not.toContainText(value);
	}
	await expectNoPrivateRuntimeLeak(page);
}

async function expectOperationalDenialPrivacy(
	page: Page,
	privateValues: readonly string[]
): Promise<void> {
	const text = await page.locator('body').innerText();
	expect(text).not.toMatch(/usr_[A-Za-z0-9_-]{16}|job_[A-Za-z0-9_-]{16}|att_[A-Za-z0-9_-]{16}/);
	for (const value of [...privateValues, ...Object.values(privateCampaign)]) {
		expect(text).not.toContain(value);
	}
	await expectNoPrivateRuntimeLeak(page);
}

async function expectPrivateCampaignConcealed(page: Page): Promise<void> {
	const content = await page.content();
	for (const value of [
		privateCampaign.title,
		privateCampaign.sessionTitle,
		privateCampaign.transcript,
		privateCampaign.chronicle
	]) {
		expect(content).not.toContain(value);
	}
	await expectNoPrivateRuntimeLeak(page);
}

async function expectNoPrivateRuntimeLeak(page: Page): Promise<void> {
	const body = page.locator('body');
	await expect(body).not.toContainText('private/raw-audio');
	await expect(body).not.toContainText('storageKey');
	await expect(body).not.toContainText('providerCorrelationId');
	await expect(body).not.toContainText('MISTRAL_API_KEY');
	await expect(body).not.toContainText('BETTER_AUTH_SECRET');
	await expect(page.locator('a[href*="raw-audio"]')).toHaveCount(0);
	await expect(page.locator('a[href*="upload-token"]')).toHaveCount(0);
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
	const noOverflow = await page.evaluate(
		() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
	);
	expect(noOverflow).toBe(true);
}

async function queryOne<T>(
	database: pg.Client,
	text: string,
	values: readonly unknown[]
): Promise<T> {
	const result = await database.query(text, [...values]);
	expect(result.rows).toHaveLength(1);
	return result.rows[0] as T;
}

async function queryScalar<T>(
	database: pg.Client,
	text: string,
	values: readonly unknown[]
): Promise<T> {
	const row = await queryOne<Record<string, T>>(database, text, values);
	return Object.values(row)[0] as T;
}

async function queryColumn<T>(
	database: pg.Client,
	text: string,
	values: readonly unknown[]
): Promise<T[]> {
	const result = await database.query(text, [...values]);
	return result.rows.map((row) => Object.values(row)[0] as T);
}

function databaseUrl(): string {
	const port = process.env.MEMENTOS_POSTGRES_PORT;
	if (port === undefined) throw new Error('MEMENTOS_POSTGRES_PORT is required.');
	return `postgres://mementos@127.0.0.1:${port}/mementos`;
}
