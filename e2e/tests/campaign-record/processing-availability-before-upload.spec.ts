import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import pg from 'pg';

const { Client } = pg;

const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56001';
const runtimeMode = process.env.E2E_RUNTIME_MODE;
const authMode = process.env.E2E_AUTH_MODE;
const runId = process.env.US023_E2E_RUN_ID ?? `${Date.now()}`;
const evidenceDirectory = path.join(process.cwd(), 'docs/work/M002-US-023/evidence');

interface CreatedSession {
	campaignId: string;
	campaignTitle: string;
	campaignUrl: string;
	sessionId: string;
	sessionTitle: string;
	sessionUrl: string;
}

interface RuntimeState {
	privateStorageRoot: string;
	workerPid: number | null;
}

interface RetainedAudioRow {
	storage_key: string;
	file_name: string;
	size_bytes: number;
}

test.describe('Processing availability before private recording upload', () => {
	test.skip(
		runtimeMode !== 'local_real_provider' || authMode !== 'fake_local',
		'Requires the isolated Node, fake-local auth, Postgres, private-storage, and fake-provider runtime.'
	);

	test('an invited member starts only an allowed transfer while every recoverable denial leaves storage untouched', async ({
		browser
	}) => {
		test.setTimeout(120_000);
		const database = new Client({ connectionString: databaseUrl() });
		await database.connect();
		const runtime = await readRuntimeState();
		const fixtureDirectory = await mkdtemp(path.join(tmpdir(), 'mementos-us023-'));
		const validAudio = await createOggAudioFixture(fixtureDirectory, 4);
		const contexts: BrowserContext[] = [];
		let workerPaused = false;

		try {
			if (runtime.workerPid !== null) {
				process.kill(runtime.workerPid, 'SIGSTOP');
				workerPaused = true;
			}

			const allowed = await createMemberSurface(browser, contexts, {
				personId: `person-us023-allowed-${runId}`,
				campaignTitle: 'The Moonlit Ford',
				sessionTitle: 'Echoes at Dusk',
				viewport: { width: 1280, height: 900 }
			});
			await selectRecording(allowed.page, {
				fileName: 'echoes-at-dusk.ogg',
				buffer: validAudio
			});
			await expect(allowed.page.getByText(/appears to fit/i)).toBeVisible();
			await expect(allowed.page.getByRole('button', { name: 'Start upload' })).toBeVisible();
			await expectMemberAvailabilityPrivacy(allowed.page, []);
			await captureSurface(allowed.page, 'US023-T003-desktop-en-light-appears-fit.png');

			await allowed.page.getByRole('button', { name: 'Start upload' }).click();
			await expect
				.poll(() =>
					countSessionRows(database, 'campaign_record_accepted_upload_history', allowed.session)
				)
				.toBe(1);
			await expect
				.poll(() => allowed.page.locator('body').innerText())
				.toMatch(
					/Upload accepted|Waiting for processing|Processing is starting|Transcribing|Ready for review/
				);
			const retained = await queryOne<RetainedAudioRow>(
				database,
				`select storage_key, file_name, size_bytes
				 from campaign_record_retained_raw_audio_references
				 where campaign_id = $1 and session_id = $2`,
				[allowed.session.campaignId, allowed.session.sessionId]
			);
			expect(retained).toMatchObject({
				file_name: 'echoes-at-dusk.ogg',
				size_bytes: validAudio.length
			});
			const retainedPath = resolvePrivateStoragePath(
				runtime.privateStorageRoot,
				retained.storage_key
			);
			expect(await sha256(retainedPath)).toBe(sha256Buffer(validAudio));
			expect(
				await countSessionRows(database, 'campaign_record_upload_attempts', allowed.session)
			).toBe(1);
			await expectMultipartDirectoryRemoved(runtime.privateStorageRoot, database, allowed.session);
			await seedAcceptedUploadHistory(database, {
				personId: `person-us023-allowed-${runId}`,
				count: 4
			});

			const acceptedHistorySession = await createSessionInCampaign(allowed.page, allowed.session, {
				sessionTitle: 'A Second Safe Recording'
			});
			await selectRecording(allowed.page, {
				fileName: 'second-safe-recording.ogg',
				buffer: validAudio
			});
			await expect(allowed.page.getByText(/appears to fit/i)).toBeVisible();
			await expect(allowed.page.getByRole('button', { name: 'Start upload' })).toBeVisible();
			expect(await countPersonAcceptedUploads(database, `person-us023-allowed-${runId}`)).toBe(5);
			expect(
				await countSessionRows(database, 'campaign_record_upload_attempts', acceptedHistorySession)
			).toBe(0);

			const insufficient = await createMemberSurface(browser, contexts, {
				personId: `person-us023-insufficient-${runId}`,
				campaignTitle: 'The Brass Observatory',
				sessionTitle: 'Four Seconds Beyond the Bell',
				viewport: { width: 390, height: 844 }
			});
			const otherCampaignId = `campaign-us023-other-private-${runId}`;
			await seedReliableCrossCampaignUsage(database, {
				personId: insufficient.personId,
				otherCampaignId,
				audioSeconds: 107_998
			});
			await insufficient.page.reload();
			await useDarkFrenchInterface(insufficient.page);
			const beforeInsufficientStorage = await listStoredFiles(runtime.privateStorageRoot);
			await selectRecording(insufficient.page, {
				fileName: 'enregistrement-trop-long.ogg',
				buffer: validAudio,
				fileLabel: 'Fichier audio de la session'
			});
			await expect(
				insufficient.page.getByText('Plus de temps de traitement est nécessaire')
			).toBeVisible();
			await expect(insufficient.page.getByText('Aucun audio n’a été téléversé.')).toBeVisible();
			await expect(insufficient.page.getByText('Aucun audio n’a été téléversé.')).toBeInViewport({
				ratio: 1
			});
			await expect(insufficient.page.getByLabel('Fichier audio de la session')).toBeInViewport({
				ratio: 1
			});
			await expect(
				insufficient.page.getByRole('button', { name: 'Démarrer le téléversement' })
			).toHaveCount(0);
			await expectMemberAvailabilityPrivacy(insufficient.page, [otherCampaignId]);
			await captureSurface(insufficient.page, 'US023-T003-mobile-fr-dark-known-insufficient.png');
			await expectNoTransfer(database, runtime.privateStorageRoot, insufficient.session, {
				filesBefore: beforeInsufficientStorage
			});

			const throttled = await createMemberSurface(browser, contexts, {
				personId: `person-us023-throttled-${runId}`,
				campaignTitle: 'The Clockwork Causeway',
				sessionTitle: 'Six Knocks at the Gate',
				viewport: { width: 1280, height: 900 }
			});
			await seedExhaustedUploadThrottle(database, throttled.personId);
			await useDarkFrenchInterface(throttled.page);
			const beforeThrottleStorage = await listStoredFiles(runtime.privateStorageRoot);
			await selectRecording(throttled.page, {
				fileName: 'requete-temporairement-limitee.ogg',
				buffer: validAudio,
				fileLabel: 'Fichier audio de la session'
			});
			await throttled.page.getByRole('button', { name: 'Démarrer le téléversement' }).click();
			await expect(
				throttled.page.getByText('Requêtes de téléversement temporairement limitées')
			).toBeVisible();
			await expect(throttled.page.getByText('Aucun audio n’a été téléversé.')).toBeVisible();
			await expect(
				throttled.page.getByRole('button', { name: 'Réessayer le téléversement' })
			).toBeVisible();
			await expect(throttled.page.getByText(/disponibilité du traitement/i)).toBeVisible();
			await expect(throttled.page.getByText(/quota|épuisé/i)).toHaveCount(0);
			await captureSurface(throttled.page, 'US023-T003-desktop-fr-dark-throttled.png');
			await expectNoTransfer(database, runtime.privateStorageRoot, throttled.session, {
				filesBefore: beforeThrottleStorage
			});

			const unavailable = await createMemberSurface(browser, contexts, {
				personId: `person-us023-unavailable-${runId}`,
				campaignTitle: 'The Rain-Swept Archive',
				sessionTitle: 'A Quiet Dependency',
				viewport: { width: 390, height: 844 }
			});
			await useDarkFrenchInterface(unavailable.page);
			const beforeUnavailableStorage = await listStoredFiles(runtime.privateStorageRoot);
			let abortedRemoteRequests = 0;
			await unavailable.page.route('**/remote/**', async (route) => {
				abortedRemoteRequests += 1;
				await route.abort('failed');
			});
			await selectRecording(unavailable.page, {
				fileName: 'selection-conservee-localement.ogg',
				buffer: validAudio,
				fileLabel: 'Fichier audio de la session'
			});
			await expect(
				unavailable.page.getByText('Disponibilité temporairement inaccessible')
			).toBeVisible();
			expect(abortedRemoteRequests).toBeGreaterThan(0);
			await expect(
				unavailable.page.getByText('selection-conservee-localement.ogg', { exact: false })
			).toBeVisible();
			await captureSurface(
				unavailable.page,
				'US023-T003-mobile-fr-dark-availability-unavailable.png'
			);
			await unavailable.page.unroute('**/remote/**');
			await unavailable.page.getByRole('button', { name: 'Vérifier à nouveau' }).click();
			await expect(unavailable.page.getByText(/semble compatible/i)).toBeVisible();
			await expectNoTransfer(database, runtime.privateStorageRoot, unavailable.session, {
				filesBefore: beforeUnavailableStorage
			});

			const indeterminate = await createMemberSurface(browser, contexts, {
				personId: `person-us023-indeterminate-${runId}`,
				campaignTitle: 'The Soundless Map',
				sessionTitle: 'Duration Unknown',
				viewport: { width: 390, height: 844 }
			});
			const beforeIndeterminateStorage = await listStoredFiles(runtime.privateStorageRoot);
			await selectRecording(indeterminate.page, {
				fileName: 'duration-unavailable.ogg',
				buffer: Buffer.from('sanitized bytes without audio metadata')
			});
			await expect(indeterminate.page.getByText(/duration could not be estimated/i)).toBeVisible();
			await expect(indeterminate.page.getByRole('button', { name: 'Start upload' })).toBeVisible();
			await expect(indeterminate.page.getByRole('button', { name: 'Start upload' })).toBeInViewport(
				{
					ratio: 1
				}
			);
			await captureSurface(indeterminate.page, 'US023-T003-mobile-en-light-indeterminate.png');
			await expectNoTransfer(database, runtime.privateStorageRoot, indeterminate.session, {
				filesBefore: beforeIndeterminateStorage
			});

			await assertDirectLinkDenials(browser, contexts, insufficient.session, [
				otherCampaignId,
				'enregistrement-trop-long.ogg'
			]);
		} finally {
			if (workerPaused && runtime.workerPid !== null) process.kill(runtime.workerPid, 'SIGCONT');
			await Promise.allSettled(contexts.map((context) => context.close()));
			await database.end();
			await rm(fixtureDirectory, { recursive: true, force: true });
		}
	});
});

async function createMemberSurface(
	browser: Browser,
	contexts: BrowserContext[],
	input: {
		personId: string;
		campaignTitle: string;
		sessionTitle: string;
		viewport: { width: number; height: number };
	}
): Promise<{ context: BrowserContext; page: Page; personId: string; session: CreatedSession }> {
	const context = await browser.newContext({ locale: 'en-GB', viewport: input.viewport });
	contexts.push(context);
	await authenticateAs(context, input.personId);
	const page = await context.newPage();
	const session = await createSession(page, input);
	return { context, page, personId: input.personId, session };
}

async function createSession(
	page: Page,
	input: { campaignTitle: string; sessionTitle: string }
): Promise<CreatedSession> {
	await page.goto(appUrl);
	await expect(page.getByRole('heading', { name: 'Start a campaign record' })).toBeVisible();
	await page.getByLabel('Campaign name').fill(input.campaignTitle);
	await page.getByRole('button', { name: 'Create campaign' }).click();
	await expect(page).toHaveURL(/\/campaigns\/[^/]+$/);
	const campaignUrl = page.url();
	const campaignId = decodeURIComponent(new URL(campaignUrl).pathname.split('/').at(-1) ?? '');
	await page.getByLabel('Session title').fill(input.sessionTitle);
	await page.getByRole('button', { name: 'Create session' }).click();
	await expect(page).toHaveURL(/\/campaigns\/[^/]+\/sessions\/[^/]+$/);
	const sessionUrl = page.url();
	const sessionId = decodeURIComponent(new URL(sessionUrl).pathname.split('/').at(-1) ?? '');
	await expect(page.getByRole('heading', { name: input.sessionTitle })).toBeVisible();
	await expect(page.getByText('Processing availability', { exact: true })).toBeVisible();
	return {
		campaignId,
		campaignTitle: input.campaignTitle,
		campaignUrl,
		sessionId,
		sessionTitle: input.sessionTitle,
		sessionUrl
	};
}

async function createSessionInCampaign(
	page: Page,
	campaign: Pick<CreatedSession, 'campaignId' | 'campaignTitle' | 'campaignUrl'>,
	input: { sessionTitle: string }
): Promise<CreatedSession> {
	await page.goto(campaign.campaignUrl);
	await page.getByRole('button', { name: 'New session' }).click();
	await expect(page.getByLabel('Session title')).toBeFocused();
	await page.getByLabel('Session title').fill(input.sessionTitle);
	await page.getByRole('button', { name: 'Create session' }).click();
	await expect(page).toHaveURL(/\/campaigns\/[^/]+\/sessions\/[^/]+$/);
	const sessionUrl = page.url();
	const sessionId = decodeURIComponent(new URL(sessionUrl).pathname.split('/').at(-1) ?? '');
	await expect(page.getByRole('heading', { name: input.sessionTitle })).toBeVisible();
	return {
		...campaign,
		sessionId,
		sessionTitle: input.sessionTitle,
		sessionUrl
	};
}

async function selectRecording(
	page: Page,
	input: { fileName: string; buffer: Buffer; fileLabel?: string }
): Promise<void> {
	await page.getByLabel(input.fileLabel ?? 'Session audio file').setInputFiles({
		name: input.fileName,
		mimeType: 'audio/ogg',
		buffer: input.buffer
	});
}

async function useDarkFrenchInterface(page: Page): Promise<void> {
	await page.getByRole('switch', { name: 'Use dark theme' }).click();
	await page.getByRole('combobox', { name: 'Interface language' }).selectOption('fr');
	await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
	await expect(page.locator('html')).toHaveClass(/dark/);
}

async function seedReliableCrossCampaignUsage(
	database: pg.Client,
	input: { personId: string; otherCampaignId: string; audioSeconds: number }
): Promise<void> {
	const suffix = `${runId}-${input.personId}`;
	const reservationId = `reservation-us023-prior-${suffix}`;
	const attemptId = `attempt-us023-prior-${suffix}`;
	const jobId = `job-us023-prior-${suffix}`;
	const idempotencyKey = `allowance-us023-prior-${suffix}`;
	const usageId = `usage-us023-prior-${suffix}`;
	const sessionId = `session-us023-other-private-${runId}`;
	const now = new Date().toISOString();

	await database.query('begin');
	try {
		await database.query(
			`insert into session_processing_allowance_deployment_scopes (currency, created_at)
			 values ('EUR', $1)
			 on conflict (currency) do nothing`,
			[now]
		);
		await database.query(
			`insert into session_processing_allowance_user_scopes (person_id, currency, created_at)
			 values ($1, 'EUR', $2)
			 on conflict (person_id, currency) do nothing`,
			[input.personId, now]
		);
		await database.query(
			`insert into session_processing_allowance_reservations (
				id, idempotency_key, person_id, campaign_id, session_id, job_id, attempt_id, step,
				requested_audio_seconds, requested_cost_minor_units, currency, status,
				override_actor_id, override_reason, release_reason, released_at, unknown_marked_at,
				created_at, updated_at
			 ) values ($1, $2, $3, $4, $5, $6, $7, 'transcription', $8, 0, 'EUR', 'reconciled',
				null, null, null, null, null, $9, $9)`,
			[
				reservationId,
				idempotencyKey,
				input.personId,
				input.otherCampaignId,
				sessionId,
				jobId,
				attemptId,
				input.audioSeconds,
				now
			]
		);
		await database.query(
			`insert into session_processing_allowance_attempts (
				attempt_id, reservation_id, person_id, campaign_id, session_id, job_id, step, state,
				provider_attempt_key, provider_dispatch_started_at, created_at, updated_at
			 ) values ($1, $2, $3, $4, $5, $6, 'transcription', 'reconciled', null, null, $7, $7)`,
			[attemptId, reservationId, input.personId, input.otherCampaignId, sessionId, jobId, now]
		);
		await database.query(
			`insert into session_processing_allowance_usage (
				usage_id, reservation_id, idempotency_key, person_id, campaign_id, session_id,
				job_id, attempt_id, step, outcome, processed_audio_seconds, cost_minor_units,
				currency, occurred_at, created_at
			 ) values ($1, $2, $3, $4, $5, $6, $7, $8, 'transcription', 'succeeded', $9, 0,
				'EUR', $10, $10)`,
			[
				usageId,
				reservationId,
				idempotencyKey,
				input.personId,
				input.otherCampaignId,
				sessionId,
				jobId,
				attemptId,
				input.audioSeconds,
				now
			]
		);
		await database.query('commit');
	} catch (error) {
		await database.query('rollback');
		throw error;
	}
}

async function seedExhaustedUploadThrottle(database: pg.Client, personId: string): Promise<void> {
	const now = new Date().toISOString();
	await database.query(
		`insert into campaign_record_upload_request_throttle_windows (
			person_id, action, window_started_at, request_count, updated_at
		 ) values ($1, 'upload_initiation', $2, 6, $2)
		 on conflict (person_id, action) do update set
			window_started_at = excluded.window_started_at,
			request_count = excluded.request_count,
			updated_at = excluded.updated_at`,
		[personId, now]
	);
}

async function seedAcceptedUploadHistory(
	database: pg.Client,
	input: { personId: string; count: number }
): Promise<void> {
	const now = new Date().toISOString();
	await database.query(
		`insert into campaign_record_accepted_upload_history (
			upload_attempt_id, person_id, campaign_id, session_id, raw_audio_reference_id,
			accepted_at, created_at
		 )
		 select
			'upload-us023-history-' || $1 || '-' || history_index::text,
			$2,
			'campaign-us023-history-' || $1 || '-' || history_index::text,
			'session-us023-history-' || $1 || '-' || history_index::text,
			'raw-audio-us023-history-' || $1 || '-' || history_index::text,
			$3,
			$3
		 from generate_series(1, $4::integer) as history_index`,
		[runId, input.personId, now, input.count]
	);
}

async function assertDirectLinkDenials(
	browser: Browser,
	contexts: BrowserContext[],
	session: CreatedSession,
	privateValues: readonly string[]
): Promise<void> {
	for (const identity of ['non-member', 'unauthenticated'] as const) {
		const context = await browser.newContext({
			locale: 'en-GB',
			viewport: { width: 390, height: 844 }
		});
		contexts.push(context);
		if (identity === 'non-member') {
			await authenticateAs(context, `person-us023-outsider-${runId}`);
		}
		const page = await context.newPage();
		await page.goto(session.sessionUrl);
		await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
		for (const value of [session.campaignTitle, session.sessionTitle, ...privateValues]) {
			await expect(page.locator('body')).not.toContainText(value);
		}
		await expect(page.getByText(/remaining|renewal|processing availability/i)).toHaveCount(0);
		await expectNoPrivateRuntimeLeak(page);
		if (identity === 'non-member') {
			await captureSurface(page, 'US023-T003-mobile-en-light-direct-link-denied.png');
		}
	}
}

async function expectNoTransfer(
	database: pg.Client,
	privateStorageRoot: string,
	session: CreatedSession,
	input: { filesBefore: readonly string[] }
): Promise<void> {
	expect(await countSessionRows(database, 'campaign_record_upload_attempts', session)).toBe(0);
	expect(await countSessionRows(database, 'campaign_record_accepted_upload_history', session)).toBe(
		0
	);
	expect(
		await countSessionRows(database, 'campaign_record_retained_raw_audio_references', session)
	).toBe(0);
	expect(await listStoredFiles(privateStorageRoot)).toStrictEqual(input.filesBefore);
}

async function countSessionRows(
	database: pg.Client,
	table: string,
	session: Pick<CreatedSession, 'campaignId' | 'sessionId'>
): Promise<number> {
	const allowedTables = new Set([
		'campaign_record_accepted_upload_history',
		'campaign_record_retained_raw_audio_references',
		'campaign_record_upload_attempts'
	]);
	if (!allowedTables.has(table)) throw new Error(`Unsupported E2E table ${table}`);
	const result = await database.query<{ count: string }>(
		`select count(*)::text as count from ${table} where campaign_id = $1 and session_id = $2`,
		[session.campaignId, session.sessionId]
	);
	return Number(result.rows[0]?.count ?? '0');
}

async function countPersonAcceptedUploads(database: pg.Client, personId: string): Promise<number> {
	const result = await database.query<{ count: string }>(
		`select count(*)::text as count
		 from campaign_record_accepted_upload_history
		 where person_id = $1`,
		[personId]
	);
	return Number(result.rows[0]?.count ?? '0');
}

async function queryOne<Row extends pg.QueryResultRow>(
	database: pg.Client,
	text: string,
	values: readonly unknown[]
): Promise<Row> {
	const result = await database.query<Row>(text, [...values]);
	expect(result.rows).toHaveLength(1);
	return result.rows[0]!;
}

async function authenticateAs(context: BrowserContext, personId: string): Promise<void> {
	await context.addCookies([{ name: 'mementos_person_id', value: personId, url: appUrl }]);
}

async function createOggAudioFixture(directory: string, durationSeconds: number): Promise<Buffer> {
	const filePath = path.join(directory, 'sanitized-duration-fixture.ogg');
	const result = spawnSync(
		'ffmpeg',
		[
			'-hide_banner',
			'-loglevel',
			'error',
			'-f',
			'lavfi',
			'-i',
			'anullsrc=r=48000:cl=mono',
			'-t',
			String(durationSeconds),
			'-c:a',
			'libopus',
			'-b:a',
			'16k',
			filePath
		],
		{ encoding: 'utf8' }
	);
	if (result.status !== 0) {
		throw new Error(`Could not create sanitized Ogg fixture: ${result.stderr}`);
	}
	return readFile(filePath);
}

async function captureSurface(page: Page, fileName: string): Promise<void> {
	await expectNoHorizontalOverflow(page);
	await expectNoPrivateRuntimeLeak(page);
	await mkdir(evidenceDirectory, { recursive: true });
	await page.screenshot({ fullPage: false, path: path.join(evidenceDirectory, fileName) });
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
	const noHorizontalOverflow = await page.evaluate(
		() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
	);
	expect(noHorizontalOverflow).toBe(true);
}

async function expectMemberAvailabilityPrivacy(
	page: Page,
	privateValues: readonly string[]
): Promise<void> {
	const body = page.locator('body');
	for (const value of privateValues) await expect(body).not.toContainText(value);
	await expect(body).not.toContainText(/Mistral|Voxtral|\bEUR\b|€|provider correlation/i);
	await expectNoPrivateRuntimeLeak(page);
}

async function expectNoPrivateRuntimeLeak(page: Page): Promise<void> {
	const body = page.locator('body');
	await expect(body).not.toContainText('private/raw-audio');
	await expect(body).not.toContainText('storageKey');
	await expect(body).not.toContainText('downloadUrl');
	await expect(body).not.toContainText('providerCorrelationId');
	await expect(body).not.toContainText('MISTRAL_API_KEY');
	await expect(body).not.toContainText('BETTER_AUTH_SECRET');
	await expect(page.locator('a[href*="raw-audio"]')).toHaveCount(0);
	await expect(page.locator('a[href*="upload-token"]')).toHaveCount(0);
}

async function readRuntimeState(): Promise<RuntimeState> {
	const statePath = process.env.E2E_RUNTIME_STATE_PATH;
	if (statePath === undefined) throw new Error('E2E_RUNTIME_STATE_PATH is required.');
	return JSON.parse(await readFile(statePath, 'utf8')) as RuntimeState;
}

function databaseUrl(): string {
	const port = process.env.MEMENTOS_POSTGRES_PORT;
	if (port === undefined) throw new Error('MEMENTOS_POSTGRES_PORT is required.');
	return `postgres://mementos@127.0.0.1:${port}/mementos`;
}

function resolvePrivateStoragePath(root: string, storageKey: string): string {
	const resolved = path.resolve(root, storageKey);
	if (resolved !== root && !resolved.startsWith(`${path.resolve(root)}${path.sep}`)) {
		throw new Error('Retained object resolved outside the isolated private-storage root.');
	}
	return resolved;
}

async function listStoredFiles(root: string): Promise<string[]> {
	const files: string[] = [];
	async function visit(directory: string): Promise<void> {
		for (const entry of await readdir(directory, { withFileTypes: true })) {
			const entryPath = path.join(directory, entry.name);
			if (entry.isDirectory()) await visit(entryPath);
			else if (entry.isFile()) files.push(path.relative(root, entryPath));
		}
	}
	await visit(root);
	return files.toSorted();
}

async function expectMultipartDirectoryRemoved(
	privateStorageRoot: string,
	database: pg.Client,
	session: CreatedSession
): Promise<void> {
	const upload = await queryOne<{ id: string }>(
		database,
		`select id from campaign_record_upload_attempts
		 where campaign_id = $1 and session_id = $2`,
		[session.campaignId, session.sessionId]
	);
	await expect(stat(path.join(privateStorageRoot, '.multipart', upload.id))).rejects.toMatchObject({
		code: 'ENOENT'
	});
}

async function sha256(filePath: string): Promise<string> {
	return createHash('sha256')
		.update(await readFile(filePath))
		.digest('hex');
}

function sha256Buffer(value: Buffer): string {
	return createHash('sha256').update(value).digest('hex');
}
