import { createHash } from 'node:crypto';
import { access, mkdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import pg from 'pg';

const { Client } = pg;

const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56001';
const evidenceDirectory = path.join(process.cwd(), 'docs/work/M002-US-024/evidence');
const runtimeMode = process.env.E2E_RUNTIME_MODE;
const runId = process.env.US024_E2E_RUN_ID ?? `${Date.now()}`;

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
	reference_id: string;
	storage_key: string;
	file_name: string;
	size_bytes: number;
	duration_seconds: number;
}

test.describe('Retained recording processing recovery', () => {
	test.skip(
		runtimeMode !== 'local_real_provider',
		'Requires the isolated Postgres, private-storage, queue, and worker runtime.'
	);

	test('a member loses a capacity race, renews without another transfer, reaches review, and can safely delete active work', async ({
		browser,
		context,
		page
	}) => {
		test.setTimeout(90_000);
		const personId = `person-us024-recovery-${runId}`;
		const privateFileName = 'blackwater-vigil.webm';
		const privateAudioBytes = Buffer.from(
			Array.from({ length: 8_192 }, (_, index) => (index * 31) % 251)
		);
		const database = new Client({ connectionString: databaseUrl() });
		await database.connect();

		let isolatedWorkerPaused = false;
		const runtime = await readRuntimeState();

		try {
			await authenticateAs(context, personId);
			const memberSession = await createSession(page, {
				campaignTitle: 'Blackwater Vigil',
				sessionTitle: 'Lanterns Under Rain'
			});

			let raceUsageSeeded = false;
			await page.route('**/api/campaign-record/session-audio-upload/part', async (route) => {
				if (!raceUsageSeeded) {
					raceUsageSeeded = true;
					await seedCompetingReliableUsage(database, {
						personId,
						campaignId: memberSession.campaignId,
						sessionId: memberSession.sessionId
					});
				}
				await route.continue();
			});

			await uploadRecording(page, {
				fileName: privateFileName,
				bytes: privateAudioBytes
			});
			await page.unroute('**/api/campaign-record/session-audio-upload/part');

			const processingStatus = page.getByRole('region', { name: 'Processing status' });
			await expect(
				processingStatus.getByText('Waiting for processing', { exact: true })
			).toBeVisible();
			await expect(
				processingStatus.getByRole('button', { name: 'Retry when available' })
			).toBeDisabled();
			await expect(page.getByLabel('Session audio file')).not.toBeVisible();
			await expect(page.getByRole('button', { name: 'Start upload' })).not.toBeVisible();
			await expectNoPrivateRuntimeLeak(page, runtime.privateStorageRoot);
			await captureSurface(page, 'US024-T006-desktop-en-light-retained-waiting.png');

			const activation = await queryOne<{
				state: string;
				remaining_audio_seconds: number;
				next_audio_renewal_at: string | null;
			}>(
				database,
				`select state, remaining_audio_seconds, next_audio_renewal_at
				 from session_processing_activation_states
				 where campaign_id = $1 and session_id = $2`,
				[memberSession.campaignId, memberSession.sessionId]
			);
			expect(activation).toMatchObject({
				state: 'user_allowance_unavailable',
				remaining_audio_seconds: 7_199
			});
			expect(activation.next_audio_renewal_at).not.toBeNull();
			const millisecondsUntilRenewal =
				Date.parse(activation.next_audio_renewal_at ?? '') - Date.now();
			expect(millisecondsUntilRenewal).toBeGreaterThan(0);
			expect(millisecondsUntilRenewal).toBeLessThanOrEqual(10_000);
			const persistedPolicy = await queryOne<{
				rolling_window_seconds: number;
				user_audio_limit_seconds: number;
			}>(
				database,
				`select rolling_window_seconds, user_audio_limit_seconds
				 from session_processing_allowance_policies
				 where currency = 'EUR'`,
				[]
			);
			expect(persistedPolicy).toStrictEqual({
				rolling_window_seconds: 8,
				user_audio_limit_seconds: 7_201
			});

			const retainedBeforeRetry = await retainedAudioFor(database, memberSession);
			expect(retainedBeforeRetry).toMatchObject({
				file_name: privateFileName,
				size_bytes: privateAudioBytes.byteLength,
				duration_seconds: 7_200
			});
			const retainedPath = resolvePrivateStoragePath(
				runtime.privateStorageRoot,
				retainedBeforeRetry.storage_key
			);
			const retainedBeforeStat = await stat(retainedPath);
			const retainedBeforeHash = await sha256(retainedPath);
			expect(retainedBeforeStat.size).toBe(privateAudioBytes.byteLength);
			expect(retainedBeforeHash).toBe(createHash('sha256').update(privateAudioBytes).digest('hex'));
			await expectMultipartDirectoryRemoved(runtime.privateStorageRoot, database, memberSession);
			expect(await countRows(database, 'session_processing_queue_jobs', memberSession)).toBe(0);

			const retryAction = processingStatus.getByRole('button', { name: 'Retry processing' });
			await expect
				.poll(() => retryAction.isEnabled(), {
					timeout: 20_000,
					intervals: [500, 1_000, 1_000]
				})
				.toBe(true);
			await expect(
				processingStatus.getByText('Ready to continue processing', { exact: true })
			).toBeVisible();

			await page.setViewportSize({ width: 390, height: 844 });
			await page.getByRole('switch', { name: 'Use dark theme' }).click();
			await page.getByRole('combobox', { name: 'Interface language' }).selectOption('fr');
			await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
			await expect(page.locator('html')).toHaveClass(/dark/);
			const frenchProcessingStatus = page.getByRole('region', {
				name: 'État du traitement'
			});
			await expect(
				frenchProcessingStatus.getByText('Prêt à reprendre le traitement', { exact: true })
			).toBeVisible();
			await captureSurface(page, 'US024-T006-mobile-fr-dark-renewed.png');

			await page.getByRole('button', { name: 'Relancer le traitement' }).click();
			await expect(
				frenchProcessingStatus.getByText(/Démarrage du traitement|Transcription en cours/)
			).toBeVisible();

			await expect
				.poll(() => countRows(database, 'session_processing_queue_jobs', memberSession), {
					timeout: 5_000
				})
				.toBe(1);
			const retainedDuringRetry = await retainedAudioFor(database, memberSession);
			expect(retainedDuringRetry).toStrictEqual(retainedBeforeRetry);
			expect((await stat(retainedPath)).size).toBe(retainedBeforeStat.size);
			expect(await sha256(retainedPath)).toBe(retainedBeforeHash);
			expect(await countRows(database, 'campaign_record_upload_attempts', memberSession)).toBe(1);
			expect(
				await countRows(database, 'campaign_record_accepted_upload_history', memberSession)
			).toBe(1);

			await expect
				.poll(
					async () =>
						(
							await queryOne<{ state: string }>(
								database,
								`select state
								 from session_processing_queue_jobs
								 where campaign_id = $1 and session_id = $2`,
								[memberSession.campaignId, memberSession.sessionId]
							)
						).state,
					{ timeout: 25_000, intervals: [750, 1_000, 1_500] }
				)
				.toBe('completed');
			await page.goto('about:blank');
			await page.goto(memberSession.sessionUrl);
			await expect(
				page
					.getByRole('region', { name: 'État du traitement' })
					.getByText('Prêt à réviser', { exact: true })
			).toBeVisible();
			await expect(page.getByRole('tab', { name: 'Chronique' })).toBeVisible();
			await page.getByRole('tab', { name: 'Chronique' }).click();
			await expect(
				page.getByRole('heading', { name: 'Chronique de campagne provisoire' })
			).toBeVisible();
			await page.setViewportSize({ width: 1280, height: 900 });
			await captureSurface(page, 'US024-T006-desktop-fr-dark-ready-for-review.png');

			const terminalJob = await queryOne<{ state: string; attempt_count: number }>(
				database,
				`select state, attempt_count
				 from session_processing_queue_jobs
				 where campaign_id = $1 and session_id = $2`,
				[memberSession.campaignId, memberSession.sessionId]
			);
			expect(terminalJob).toMatchObject({ state: 'completed', attempt_count: 1 });
			expect(
				await countRows(database, 'session_processing_allowance_reservations', memberSession)
			).toBe(2);
			expect(await countRows(database, 'session_processing_allowance_usage', memberSession)).toBe(
				2
			);
			const terminalUsage = await database.query<{
				step: string;
				processed_audio_seconds: number;
				cost_minor_units: number;
				occurred_at: string;
			}>(
				`select step, processed_audio_seconds, cost_minor_units, occurred_at
				 from session_processing_allowance_usage
				 where campaign_id = $1 and session_id = $2
				 order by step desc`,
				[memberSession.campaignId, memberSession.sessionId]
			);
			expect(terminalUsage.rows).toEqual(
				expect.arrayContaining([
					expect.objectContaining({
						step: 'transcription',
						processed_audio_seconds: 7_200,
						cost_minor_units: 1
					}),
					expect.objectContaining({
						step: 'campaign_log_generation',
						processed_audio_seconds: 0,
						cost_minor_units: 1
					})
				])
			);
			for (const usage of terminalUsage.rows) {
				expect(Date.parse(usage.occurred_at)).toBeGreaterThan(Date.now() - 30_000);
			}
			expect(await sha256(retainedPath)).toBe(retainedBeforeHash);
			await assertPrivateDenials(browser, memberSession, privateFileName);

			if (runtime.workerPid === null) {
				throw new Error(
					'The isolated queue worker PID is required for deterministic deletion proof.'
				);
			}
			process.kill(runtime.workerPid, 'SIGSTOP');
			isolatedWorkerPaused = true;

			const deletionContext = await browser.newContext({
				locale: 'en-GB',
				viewport: { width: 390, height: 844 }
			});
			try {
				const deletionPersonId = `person-us024-deletion-${runId}`;
				await authenticateAs(deletionContext, deletionPersonId);
				const deletionPage = await deletionContext.newPage();
				const deletionSession = await createSession(deletionPage, {
					campaignTitle: 'Sealed Lantern Ledger',
					sessionTitle: 'The Unfinished Watch'
				});
				const deletionFileName = 'unfinished-watch.webm';
				await uploadRecording(deletionPage, {
					fileName: deletionFileName,
					bytes: Buffer.from('sanitized retained recording for deletion')
				});
				await expect
					.poll(() => countRows(database, 'session_processing_queue_jobs', deletionSession), {
						timeout: 5_000
					})
					.toBe(1);
				const activeReservation = await queryOne<{ status: string }>(
					database,
					`select status
					 from session_processing_allowance_reservations
					 where campaign_id = $1 and session_id = $2`,
					[deletionSession.campaignId, deletionSession.sessionId]
				);
				expect(activeReservation.status).toBe('active');

				await openSessionControls(deletionPage);
				const deleteAction = deletionPage.getByRole('button', {
					name: /^Delete (?:unpublished|in-progress) draft$/
				});
				await expect(deleteAction).toBeVisible();
				await deleteAction.click();
				await expect(
					deletionPage.getByRole('heading', { name: 'Delete in-progress draft?' })
				).toBeVisible();
				await captureSurface(deletionPage, 'US024-T006-mobile-en-light-deletion-confirmation.png');
				await deletionPage.getByRole('button', { name: 'Delete in-progress draft' }).click();
				await expect(
					deletionPage.getByText(/In-progress draft deleted\.|Session unavailable/)
				).toBeVisible();
				await expect(deletionPage.getByText(deletionFileName)).not.toBeVisible();

				const deletedActivation = await queryOne<{ state: string }>(
					database,
					`select state
					 from session_processing_activation_states
					 where campaign_id = $1 and session_id = $2`,
					[deletionSession.campaignId, deletionSession.sessionId]
				);
				expect(deletedActivation.state).toBe('deleted');
				const releasedReservation = await queryOne<{
					status: string;
					release_reason: string | null;
				}>(
					database,
					`select status, release_reason
					 from session_processing_allowance_reservations
					 where campaign_id = $1 and session_id = $2`,
					[deletionSession.campaignId, deletionSession.sessionId]
				);
				expect(releasedReservation).toMatchObject({
					status: 'released',
					release_reason: 'abandoned_before_provider_dispatch'
				});
				const abandonedJob = await queryOne<{ state: string }>(
					database,
					`select state
					 from session_processing_queue_jobs
					 where campaign_id = $1 and session_id = $2`,
					[deletionSession.campaignId, deletionSession.sessionId]
				);
				expect(abandonedJob.state).toBe('abandoned');
				expect(
					await countRows(
						database,
						'campaign_record_retained_raw_audio_references',
						deletionSession
					)
				).toBe(0);
				expect(
					await countRows(database, 'campaign_record_raw_audio_cleanup_intents', deletionSession)
				).toBe(1);
				await expectNoPrivateRuntimeLeak(deletionPage, runtime.privateStorageRoot);
			} finally {
				await deletionContext.close();
			}
		} finally {
			if (isolatedWorkerPaused && runtime.workerPid !== null) {
				process.kill(runtime.workerPid, 'SIGCONT');
			}
			await database.end();
		}
	});
});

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
	await expect(page.getByText(input.campaignTitle, { exact: true })).toBeVisible();

	await page.getByLabel('Session title').fill(input.sessionTitle);
	await page.getByRole('button', { name: 'Create session' }).click();
	await expect(page).toHaveURL(/\/campaigns\/[^/]+\/sessions\/[^/]+$/);
	const sessionUrl = page.url();
	const sessionId = decodeURIComponent(new URL(sessionUrl).pathname.split('/').at(-1) ?? '');
	await expect(page.getByRole('heading', { name: input.sessionTitle })).toBeVisible();

	return {
		campaignId,
		campaignTitle: input.campaignTitle,
		campaignUrl,
		sessionId,
		sessionTitle: input.sessionTitle,
		sessionUrl
	};
}

async function uploadRecording(page: Page, input: { fileName: string; bytes: Buffer }) {
	await page.getByLabel('Session audio file').setInputFiles({
		name: input.fileName,
		mimeType: 'audio/webm',
		buffer: input.bytes
	});
	await page.getByRole('button', { name: 'Start upload' }).click();
	await expect
		.poll(() => page.locator('body').innerText())
		.toMatch(/Upload accepted|Waiting for processing|Processing is starting|Transcribing/);
}

async function seedCompetingReliableUsage(
	database: pg.Client,
	input: { personId: string; campaignId: string; sessionId: string }
) {
	const suffix = `${runId}-${input.sessionId}`;
	const reservationId = `reservation-race-${suffix}`;
	const attemptId = `attempt-race-${suffix}`;
	const jobId = `job-race-${suffix}`;
	const idempotencyKey = `allowance-race-${suffix}`;
	const usageId = `usage-race-${suffix}`;
	const priorCampaignId = `campaign-capacity-race-${runId}`;
	const priorSessionId = `session-prior-usage-${runId}`;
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
			) values ($1, $2, $3, $4, $5, $6, $7, 'transcription', 2, 0, 'EUR', 'reconciled',
				null, null, null, null, null, $8, $8)`,
			[
				reservationId,
				idempotencyKey,
				input.personId,
				priorCampaignId,
				priorSessionId,
				jobId,
				attemptId,
				now
			]
		);
		await database.query(
			`insert into session_processing_allowance_attempts (
				attempt_id, reservation_id, person_id, campaign_id, session_id, job_id, step, state,
				provider_attempt_key, provider_dispatch_started_at, created_at, updated_at
			) values ($1, $2, $3, $4, $5, $6, 'transcription', 'reconciled', null, null, $7, $7)`,
			[attemptId, reservationId, input.personId, priorCampaignId, priorSessionId, jobId, now]
		);
		await database.query(
			`insert into session_processing_allowance_usage (
				usage_id, reservation_id, idempotency_key, person_id, campaign_id, session_id,
				job_id, attempt_id, step, outcome, processed_audio_seconds, cost_minor_units,
				currency, occurred_at, created_at
			) values ($1, $2, $3, $4, $5, $6, $7, $8, 'transcription', 'succeeded', 2, 0,
				'EUR', $9, $9)`,
			[
				usageId,
				reservationId,
				idempotencyKey,
				input.personId,
				priorCampaignId,
				priorSessionId,
				jobId,
				attemptId,
				now
			]
		);
		await database.query('commit');
	} catch (error) {
		await database.query('rollback');
		throw error;
	}
}

async function retainedAudioFor(
	database: pg.Client,
	session: Pick<CreatedSession, 'campaignId' | 'sessionId'>
): Promise<RetainedAudioRow> {
	return queryOne<RetainedAudioRow>(
		database,
		`select reference_id, storage_key, file_name, size_bytes, duration_seconds
		 from campaign_record_retained_raw_audio_references
		 where campaign_id = $1 and session_id = $2`,
		[session.campaignId, session.sessionId]
	);
}

async function expectMultipartDirectoryRemoved(
	privateStorageRoot: string,
	database: pg.Client,
	session: Pick<CreatedSession, 'campaignId' | 'sessionId'>
) {
	const upload = await queryOne<{ id: string }>(
		database,
		`select id from campaign_record_upload_attempts
		 where campaign_id = $1 and session_id = $2`,
		[session.campaignId, session.sessionId]
	);
	const multipartDirectory = path.join(privateStorageRoot, '.multipart', upload.id);
	await expect(access(multipartDirectory)).rejects.toMatchObject({ code: 'ENOENT' });
}

async function countRows(
	database: pg.Client,
	table: string,
	session: Pick<CreatedSession, 'campaignId' | 'sessionId'>
): Promise<number> {
	const allowedTables = new Set([
		'campaign_record_accepted_upload_history',
		'campaign_record_raw_audio_cleanup_intents',
		'campaign_record_retained_raw_audio_references',
		'campaign_record_upload_attempts',
		'session_processing_allowance_reservations',
		'session_processing_allowance_usage',
		'session_processing_queue_jobs'
	]);
	if (!allowedTables.has(table)) throw new Error(`Unsupported E2E table ${table}`);
	const result = await database.query<{ count: string }>(
		`select count(*)::text as count from ${table} where campaign_id = $1 and session_id = $2`,
		[session.campaignId, session.sessionId]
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

async function assertPrivateDenials(
	browser: Browser,
	session: CreatedSession,
	privateFileName: string
) {
	for (const identity of ['non-member', 'unauthenticated'] as const) {
		const deniedContext = await browser.newContext({ locale: 'en-GB' });
		try {
			if (identity === 'non-member') {
				await authenticateAs(deniedContext, `person-us024-outsider-${runId}`);
			}
			const deniedPage = await deniedContext.newPage();
			await deniedPage.goto(session.sessionUrl);
			await expect(deniedPage.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
			await expect(deniedPage.getByText(session.campaignTitle)).not.toBeVisible();
			await expect(deniedPage.getByText(session.sessionTitle)).not.toBeVisible();
			await expect(deniedPage.getByText(privateFileName)).not.toBeVisible();
			await expect(deniedPage.getByText('Waiting for processing')).not.toBeVisible();
			await expect(deniedPage.getByText('Ready to continue processing')).not.toBeVisible();
			await expectNoPrivateRuntimeLeak(deniedPage);
		} finally {
			await deniedContext.close();
		}
	}
}

async function openSessionControls(page: Page) {
	const overview = page.getByRole('tab', { name: 'Overview' });
	await overview.click();
	await expect(overview).toHaveAttribute('aria-selected', 'true');
	const controls = page.getByText('Session controls', { exact: true });
	await expect(controls).toBeVisible();
	const deletionPanel = page.locator('[aria-labelledby="unpublished-session-deletion-heading"]');
	if (!(await deletionPanel.isVisible())) await controls.click();
	await expect(deletionPanel).toBeVisible();
}

async function authenticateAs(context: BrowserContext, personId: string) {
	await context.clearCookies();
	await context.addCookies([{ name: 'mementos_person_id', value: personId, url: appUrl }]);
}

async function captureSurface(page: Page, fileName: string) {
	await expectNoHorizontalOverflow(page);
	await mkdir(evidenceDirectory, { recursive: true });
	await page.screenshot({ fullPage: true, path: path.join(evidenceDirectory, fileName) });
}

async function expectNoHorizontalOverflow(page: Page) {
	const noHorizontalOverflow = await page.evaluate(
		() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
	);
	expect(noHorizontalOverflow).toBe(true);
}

async function expectNoPrivateRuntimeLeak(page: Page, privateStorageRoot?: string) {
	const body = page.locator('body');
	await expect(body).not.toContainText('private/raw-audio');
	await expect(body).not.toContainText('storageKey');
	await expect(body).not.toContainText('providerCorrelationId');
	await expect(body).not.toContainText('MISTRAL_API_KEY');
	await expect(body).not.toContainText('BETTER_AUTH_SECRET');
	if (privateStorageRoot !== undefined) await expect(body).not.toContainText(privateStorageRoot);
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

async function sha256(filePath: string): Promise<string> {
	return createHash('sha256')
		.update(await readFile(filePath))
		.digest('hex');
}
