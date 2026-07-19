import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import pg from 'pg';

const { Client } = pg;

const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56003';
const enabled = process.env.US027_RUN_REAL_PROVIDER_PRIMARY_FLOW === 'true';
const deterministicEnabled = process.env.US027_RUN_DETERMINISTIC_PRIMARY_FLOW === 'true';
const provider = process.env.E2E_PROVIDER;
const authMode = process.env.E2E_AUTH_MODE;
const runId = process.env.US027_PRIMARY_FLOW_RUN_ID ?? `${Date.now()}`;
const evidenceDirectory = path.join(process.cwd(), 'docs/work/M002-US-027/evidence');
const writeEvidence = process.env.US027_WRITE_PRIMARY_FLOW_EVIDENCE === 'true';

interface SessionIdentity {
	campaignId: string;
	campaignTitle: string;
	sessionId: string;
	sessionTitle: string;
	sessionUrl: string;
}

interface PersonIdentity {
	personId: string;
	email: string;
}

test.describe('Real-provider private recording primary flow', () => {
	test.skip(
		(!(enabled && provider === 'mistral') && !(deterministicEnabled && provider === 'fake')) ||
			authMode !== 'better_auth',
		'Requires the explicitly gated Better Auth, private storage, Postgres, worker, Voxtral, and Mistral runtime.'
	);

	test('an invited member uploads private audio, reaches review, and campaign access remains membership-gated', async ({
		browser,
		context,
		page
	}) => {
		test.setTimeout(240_000);
		const fixturePath = requiredEnvironment('US027_PRIMARY_FLOW_FIXTURE_LOCAL_PATH');
		const fixtureBytes = await readFile(fixturePath);
		const expectedFixtureBytes = Number(requiredEnvironment('US027_PRIMARY_FLOW_FIXTURE_BYTES'));
		const expectedDurationSeconds = Number(
			requiredEnvironment('US027_PRIMARY_FLOW_FIXTURE_DURATION_SECONDS')
		);
		const maximumCostMinorUnits = Number(
			requiredEnvironment('US027_PRIMARY_FLOW_EXPECTED_MAX_COST_MINOR_UNITS')
		);
		expect(fixtureBytes.byteLength).toBe(expectedFixtureBytes);
		expect(expectedDurationSeconds).toBeGreaterThan(0);
		expect(maximumCostMinorUnits).toBe(2);
		const realProvider = provider === 'mistral';

		const database = new Client({ connectionString: databaseUrl() });
		await database.connect();
		const nonMemberContext = await browser.newContext({ locale: 'en-GB' });
		const operatorContext = await browser.newContext({
			locale: 'en-GB',
			viewport: { width: 390, height: 844 }
		});

		try {
			const member = await signUp(context, 'invited-member');
			const session = await createSession(page, {
				campaignTitle: 'Bounded Provider Chronicle',
				sessionTitle: 'The Verified Table Record'
			});
			await uploadApprovedRecording(page, fixtureBytes);

			await expect
				.poll(() => processingStatus(database, session), {
					timeout: 200_000,
					intervals: [1_000, 2_000, 3_000, 5_000]
				})
				.toMatch(/^(failed|ready_for_review)$/);
			const terminalStatus = await processingStatus(database, session);
			if (terminalStatus === 'failed') {
				console.log(
					'[us027-primary-flow] sanitized failure evidence',
					JSON.stringify(await sanitizedFailureEvidence(database, session))
				);
			}
			expect(terminalStatus).toBe('ready_for_review');

			await page.goto(session.sessionUrl);
			const processingRegion = page.getByRole('region', { name: 'Processing status' });
			await expect(processingRegion.getByText('Ready for review', { exact: true })).toBeVisible();
			await expectNoPrivateRuntimeLeak(page, [fixturePath]);
			await captureSurface(page, 'US027-T003-desktop-en-light-ready-for-review.png');

			await page.getByRole('tab', { name: 'Chronicle' }).click();
			await expect(page.getByRole('heading', { name: 'Draft campaign log' })).toBeVisible();
			const campaignLog = page.locator('[aria-labelledby="draft-campaign-log-heading"]');
			for (const heading of [
				'Recap',
				'Key events',
				'NPCs encountered',
				'Locations visited',
				'Quest updates',
				'Loot / rewards',
				'Character moments',
				'Unresolved questions',
				'Next-session hooks'
			]) {
				await expect(campaignLog.getByRole('heading', { name: heading })).toBeVisible();
			}
			await expectNoPrivateRuntimeLeak(page, [fixturePath]);

			await page.getByRole('tab', { name: 'Evidence' }).click();
			await expect(page.getByRole('heading', { name: 'Draft transcript' })).toBeVisible();
			const transcriptList = page.getByRole('list', { name: 'Draft transcript segments' });
			await expect(transcriptList).toBeVisible();
			expect(await transcriptList.getByRole('listitem').count()).toBeGreaterThan(0);
			await expectNoPrivateRuntimeLeak(page, [fixturePath]);

			const evidence = await assertDurableTerminalState(database, session, {
				expectedFixtureBytes,
				expectedDurationSeconds,
				maximumCostMinorUnits,
				realProvider
			});
			await assertRetainedObject(
				evidence.storageKey,
				expectedFixtureBytes,
				createHash('sha256').update(fixtureBytes).digest('hex'),
				realProvider
			);

			await assertDeniedActor(browser, session);
			await signUp(nonMemberContext, 'non-member');
			await assertDeniedPage(await nonMemberContext.newPage(), session);

			const operator = await signUp(operatorContext, 'operator-only');
			bootstrapOperator(operator.personId);
			const operatorPage = await operatorContext.newPage();
			await operatorPage.goto(`${appUrl}/operations/processing-safety`);
			await expect(
				operatorPage.getByRole('heading', { name: 'Keep processing within its limits' })
			).toBeVisible();
			await expect(
				operatorPage.getByText('Operator authority never grants access to campaign content.')
			).toBeVisible();
			await expect(
				operatorPage
					.getByText(`€${(evidence.observedCostMinorUnits / 100).toFixed(2)}`, { exact: true })
					.first()
			).toBeVisible();
			await expect(operatorPage.getByText('Succeeded', { exact: true }).first()).toBeVisible();
			await expectOperatorPrivacy(operatorPage, session, member, fixturePath);
			await operatorPage.getByRole('switch', { name: 'Use dark theme' }).click();
			await waitForDarkThemePaint(operatorPage);
			await captureSurface(operatorPage, 'US027-T003-mobile-en-dark-operator-metadata.png');
			await operatorPage.goto(session.sessionUrl);
			await assertDeniedPage(operatorPage, session);

			console.log(
				'[us027-primary-flow] sanitized evidence',
				JSON.stringify({
					terminalStatus: 'ready_for_review',
					queueAttempts: evidence.queueAttemptCount,
					reservations: evidence.reservationCount,
					usageRows: evidence.usageCount,
					audioChunks: evidence.audioChunkCount,
					campaignLogAttempts: evidence.campaignLogAttemptCount,
					transcriptSegments: evidence.transcriptSegmentCount,
					campaignLogSections: evidence.campaignLogSectionCount,
					processedAudioSeconds: evidence.processedAudioSeconds,
					observedCostMinorUnits: evidence.observedCostMinorUnits,
					retainedBytes: expectedFixtureBytes,
					providerMode: realProvider ? 'real' : 'deterministic',
					contentLoggingDisabled: true
				})
			);
		} finally {
			await database.end();
			await nonMemberContext.close();
			await operatorContext.close();
		}
	});
});

async function signUp(context: BrowserContext, label: string): Promise<PersonIdentity> {
	const email = `us027-${label}-${runId}-${Math.random().toString(16).slice(2)}@example.invalid`;
	const response = await context.request.post(`${appUrl}/api/auth/sign-up/email`, {
		data: {
			name: `US027 ${label}`,
			email,
			password: 'correct horse battery staple'
		}
	});
	expect(response.status()).toBe(200);
	const body = (await response.json()) as { user: { id: string } };
	return { personId: body.user.id, email };
}

async function createSession(
	page: Page,
	input: { campaignTitle: string; sessionTitle: string }
): Promise<SessionIdentity> {
	await page.goto(appUrl);
	await expect(page.getByRole('heading', { name: 'Start a campaign record' })).toBeVisible();
	await page.getByLabel('Campaign name').fill(input.campaignTitle);
	await page.getByRole('button', { name: 'Create campaign' }).click();
	await expect(page).toHaveURL(/\/campaigns\/[^/]+$/);
	const campaignId = decodeURIComponent(new URL(page.url()).pathname.split('/').at(-1) ?? '');
	await page.getByLabel('Session title').fill(input.sessionTitle);
	await page.getByRole('button', { name: 'Create session' }).click();
	await expect(page).toHaveURL(/\/campaigns\/[^/]+\/sessions\/[^/]+$/);
	const sessionUrl = page.url();
	const sessionId = decodeURIComponent(new URL(sessionUrl).pathname.split('/').at(-1) ?? '');
	await expect(page.getByRole('heading', { name: input.sessionTitle })).toBeVisible();
	return {
		campaignId,
		campaignTitle: input.campaignTitle,
		sessionId,
		sessionTitle: input.sessionTitle,
		sessionUrl
	};
}

async function uploadApprovedRecording(page: Page, bytes: Buffer): Promise<void> {
	await page.getByLabel('Session audio file').setInputFiles({
		name: 'bounded-session-recording.m4a',
		mimeType: 'audio/mp4',
		buffer: bytes
	});
	await expect(page.getByText(/appears to fit/i)).toBeVisible({ timeout: 15_000 });
	await page.getByRole('button', { name: 'Start upload' }).click();
	await expect
		.poll(() => page.locator('body').innerText(), { timeout: 20_000 })
		.toMatch(/Upload accepted|Processing is starting|Transcribing|Generating the Chronicle/);
}

async function processingStatus(database: pg.Client, session: SessionIdentity): Promise<string> {
	const result = await database.query<{ status: string }>(
		`select status from session_processing_jobs
		 where campaign_id = $1 and session_id = $2
		 order by updated_at desc limit 1`,
		[session.campaignId, session.sessionId]
	);
	return result.rows[0]?.status ?? 'missing';
}

async function sanitizedFailureEvidence(database: pg.Client, session: SessionIdentity) {
	const job = await queryOne<{
		status: string;
		failed_step: string | null;
		failure_class: string | null;
	}>(
		database,
		`select status, failed_step, failure_class from session_processing_jobs
		 where campaign_id = $1 and session_id = $2`,
		[session.campaignId, session.sessionId]
	);
	const queue = await queryOne<{
		state: string;
		attempt_count: number;
		max_attempts: number;
		last_failure_class: string | null;
	}>(
		database,
		`select state, attempt_count, max_attempts, last_failure_class
		 from session_processing_queue_jobs where job_id =
		 (select id from session_processing_jobs where campaign_id = $1 and session_id = $2)`,
		[session.campaignId, session.sessionId]
	);
	const allowanceAttempts = await database.query<{
		step: string;
		state: string;
		provider_dispatched: boolean;
	}>(
		`select step, state, provider_dispatch_started_at is not null as provider_dispatched
		 from session_processing_allowance_attempts where campaign_id = $1 and session_id = $2
		 order by step`,
		[session.campaignId, session.sessionId]
	);
	const usage = await database.query<{
		step: string;
		outcome: string;
		processed_audio_seconds: number;
		cost_minor_units: number;
	}>(
		`select step, outcome, processed_audio_seconds, cost_minor_units
		 from session_processing_allowance_usage where campaign_id = $1 and session_id = $2
		 order by step`,
		[session.campaignId, session.sessionId]
	);
	const queueAttempts = await database.query<{
		attempt_number: number;
		outcome: string;
		failure_class: string | null;
	}>(
		`select attempt_number, outcome, failure_class from session_processing_queue_attempts
		 where job_id = (select id from session_processing_jobs
		 where campaign_id = $1 and session_id = $2) order by attempt_number`,
		[session.campaignId, session.sessionId]
	);
	const audioAttempts = await database.query<{
		attempt_number: number;
		status: string;
		provider_name: string | null;
		provider_model: string | null;
		failure_class: string | null;
		audio_duration_millis: number | null;
		estimated_cost_minor_units: number | null;
		cost_currency: string | null;
	}>(
		`select attempt_number, status, provider_name, provider_model, failure_class,
		 audio_duration_millis, estimated_cost_minor_units, cost_currency
		 from session_processing_audio_chunk_attempts where job_id =
		 (select id from session_processing_jobs where campaign_id = $1 and session_id = $2)
		 order by started_at`,
		[session.campaignId, session.sessionId]
	);
	const campaignLogAttempts = await database.query<{
		attempt_number: number;
		status: string;
		provider_name: string | null;
		provider_model: string | null;
		failure_class: string | null;
		input_tokens: number | null;
		cached_input_tokens: number | null;
		output_tokens: number | null;
		total_tokens: number | null;
		estimated_cost_minor_units: number | null;
		cost_currency: string | null;
	}>(
		`select attempt_number, status, provider_name, provider_model, failure_class,
		 input_tokens, cached_input_tokens, output_tokens, total_tokens,
		 estimated_cost_minor_units, cost_currency
		 from session_processing_campaign_log_generation_attempts where job_id =
		 (select id from session_processing_jobs where campaign_id = $1 and session_id = $2)
		 order by started_at`,
		[session.campaignId, session.sessionId]
	);

	return {
		job,
		queue,
		allowanceAttempts: allowanceAttempts.rows,
		usage: usage.rows,
		queueAttempts: queueAttempts.rows,
		audioAttempts: audioAttempts.rows,
		campaignLogAttempts: campaignLogAttempts.rows,
		contentLoggingDisabled: true
	};
}

async function assertDurableTerminalState(
	database: pg.Client,
	session: SessionIdentity,
	expected: {
		expectedFixtureBytes: number;
		expectedDurationSeconds: number;
		maximumCostMinorUnits: number;
		realProvider: boolean;
	}
) {
	const job = await queryOne<{ id: string; status: string }>(
		database,
		`select id, status from session_processing_jobs
		 where campaign_id = $1 and session_id = $2`,
		[session.campaignId, session.sessionId]
	);
	expect(job.status).toBe('ready_for_review');

	const queue = await queryOne<{
		state: string;
		attempt_count: number;
		max_attempts: number;
	}>(
		database,
		`select state, attempt_count, max_attempts from session_processing_queue_jobs
		 where job_id = $1`,
		[job.id]
	);
	expect(queue).toStrictEqual({ state: 'completed', attempt_count: 1, max_attempts: 1 });

	const queueAttempts = await database.query<{ outcome: string }>(
		`select outcome from session_processing_queue_attempts where job_id = $1`,
		[job.id]
	);
	expect(queueAttempts.rows).toStrictEqual([{ outcome: 'completed' }]);

	const reservations = await database.query<{ step: string; status: string }>(
		`select step, status from session_processing_allowance_reservations
		 where job_id = $1 order by step`,
		[job.id]
	);
	expect(
		reservations.rows.toSorted((left, right) => left.step.localeCompare(right.step))
	).toStrictEqual([
		{ step: 'campaign_log_generation', status: 'reconciled' },
		{ step: 'transcription', status: 'reconciled' }
	]);

	const usage = await database.query<{
		step: string;
		outcome: string;
		processed_audio_seconds: number;
		cost_minor_units: number;
	}>(
		`select step, outcome, processed_audio_seconds, cost_minor_units
		 from session_processing_allowance_usage where job_id = $1 order by step`,
		[job.id]
	);
	expect(
		usage.rows
			.map(({ step, outcome }) => ({ step, outcome }))
			.toSorted((left, right) => left.step.localeCompare(right.step))
	).toStrictEqual([
		{ step: 'campaign_log_generation', outcome: 'succeeded' },
		{ step: 'transcription', outcome: 'succeeded' }
	]);

	const audioChunks = await database.query<{ status: string }>(
		`select status
		 from session_processing_audio_chunks where job_id = $1 order by chunk_index`,
		[job.id]
	);
	if (expected.realProvider) expect(audioChunks.rows).toHaveLength(3);
	for (const chunk of audioChunks.rows) {
		expect(chunk).toStrictEqual({ status: 'completed' });
	}

	const audioAttempts = await database.query<{
		status: string;
		provider_name: string;
		provider_model: string;
		audio_duration_millis: number;
		estimated_cost_minor_units: number;
		cost_currency: string;
	}>(
		`select status, provider_name, provider_model, audio_duration_millis,
		 estimated_cost_minor_units, cost_currency
		 from session_processing_audio_chunk_attempts where job_id = $1 order by attempt_id`,
		[job.id]
	);
	if (expected.realProvider) {
		expect(audioAttempts.rows).toHaveLength(audioChunks.rows.length);
	} else {
		expect(audioAttempts.rows.length).toBeGreaterThan(0);
	}
	for (const attempt of audioAttempts.rows) {
		expect(attempt.status).toBe('completed');
		expect(attempt.provider_name).toBe(expected.realProvider ? 'mistral_voxtral' : 'fake_local');
		if (expected.realProvider) expect(attempt.provider_model).toBe('voxtral-mini-2602');
		expect(attempt.audio_duration_millis).toBeGreaterThan(0);
		expect(attempt.estimated_cost_minor_units).toBeGreaterThanOrEqual(0);
		expect(attempt.cost_currency).toBe('EUR');
	}

	const campaignLogAttempts = await database.query<{
		status: string;
		provider_name: string;
		provider_model: string;
		provider_correlation_id: string | null;
		input_tokens: number | null;
		cached_input_tokens: number | null;
		output_tokens: number | null;
		total_tokens: number | null;
		estimated_cost_minor_units: number;
		cost_currency: string;
	}>(
		`select status, provider_name, provider_model, provider_correlation_id,
		 input_tokens, cached_input_tokens, output_tokens, total_tokens,
		 estimated_cost_minor_units, cost_currency
		 from session_processing_campaign_log_generation_attempts where job_id = $1`,
		[job.id]
	);
	expect(campaignLogAttempts.rows).toHaveLength(1);
	const campaignLogAttempt = campaignLogAttempts.rows[0]!;
	expect(campaignLogAttempt.status).toBe('completed');
	expect(campaignLogAttempt.provider_name).toBe(expected.realProvider ? 'mistral' : 'fake_local');
	expect(campaignLogAttempt.cost_currency).toBe('EUR');
	if (expected.realProvider) {
		expect(campaignLogAttempt).toMatchObject({
			provider_model: 'mistral-small-2603',
			cached_input_tokens: 0
		});
		expect(campaignLogAttempt.provider_correlation_id).not.toBeNull();
		expect(campaignLogAttempt.input_tokens).not.toBeNull();
		expect(campaignLogAttempt.output_tokens).not.toBeNull();
		expect(campaignLogAttempt.input_tokens!).toBeGreaterThan(0);
		expect(campaignLogAttempt.output_tokens!).toBeGreaterThan(0);
		expect(campaignLogAttempt.total_tokens).toBe(
			campaignLogAttempt.input_tokens! + campaignLogAttempt.output_tokens!
		);
	}

	const transcriptionUsage = usage.rows.find((record) => record.step === 'transcription')!;
	const campaignLogUsage = usage.rows.find((record) => record.step === 'campaign_log_generation')!;
	const processedAudioSeconds = Math.ceil(
		audioAttempts.rows.reduce((sum, row) => sum + row.audio_duration_millis, 0) / 1_000
	);
	expect(transcriptionUsage.processed_audio_seconds).toBe(processedAudioSeconds);
	expect(processedAudioSeconds).toBeGreaterThanOrEqual(expected.expectedDurationSeconds);
	expect(campaignLogUsage.processed_audio_seconds).toBe(0);
	expect(transcriptionUsage.cost_minor_units).toBe(
		audioAttempts.rows.reduce((sum, row) => sum + row.estimated_cost_minor_units, 0)
	);
	expect(campaignLogUsage.cost_minor_units).toBe(campaignLogAttempt.estimated_cost_minor_units);
	const observedCostMinorUnits = usage.rows.reduce((sum, row) => sum + row.cost_minor_units, 0);
	expect(observedCostMinorUnits).toBeLessThanOrEqual(expected.maximumCostMinorUnits);

	const materials = await queryOne<{
		transcript_segments: number;
		campaign_log_sections: number;
	}>(
		database,
		`select
		 (select count(*)::int from campaign_record_draft_transcript_segments
		  where campaign_id = $1 and session_id = $2) as transcript_segments,
		 (select count(*)::int from campaign_record_draft_campaign_log_sections
		  where campaign_id = $1 and session_id = $2) as campaign_log_sections`,
		[session.campaignId, session.sessionId]
	);
	expect(materials.transcript_segments).toBeGreaterThan(0);
	expect(materials.campaign_log_sections).toBe(9);

	const retained = await queryOne<{
		storage_key: string;
		file_name: string;
		size_bytes: number;
		duration_seconds: number;
	}>(
		database,
		`select storage_key, file_name, size_bytes, duration_seconds
		 from campaign_record_retained_raw_audio_references
		 where campaign_id = $1 and session_id = $2`,
		[session.campaignId, session.sessionId]
	);
	expect(retained).toMatchObject({
		file_name: 'bounded-session-recording.m4a',
		size_bytes: expected.expectedFixtureBytes,
		duration_seconds: Math.round(expected.expectedDurationSeconds)
	});

	expect(await countSessionRows(database, 'campaign_record_upload_attempts', session)).toBe(1);
	expect(await countSessionRows(database, 'campaign_record_accepted_upload_history', session)).toBe(
		1
	);
	expect(
		await countSessionRows(database, 'session_processing_operational_records', session)
	).toBeGreaterThanOrEqual(2);

	return {
		storageKey: retained.storage_key,
		queueAttemptCount: queueAttempts.rows.length,
		reservationCount: reservations.rows.length,
		usageCount: usage.rows.length,
		audioChunkCount: audioChunks.rows.length,
		campaignLogAttemptCount: campaignLogAttempts.rows.length,
		transcriptSegmentCount: materials.transcript_segments,
		campaignLogSectionCount: materials.campaign_log_sections,
		processedAudioSeconds,
		observedCostMinorUnits
	};
}

async function assertRetainedObject(
	storageKey: string,
	expectedBytes: number,
	expectedSha256: string,
	realProvider: boolean
): Promise<void> {
	if (!realProvider) {
		const statePath = requiredEnvironment('E2E_RUNTIME_STATE_PATH');
		const state = JSON.parse(await readFile(statePath, 'utf8')) as {
			privateStorageRoot: string;
		};
		const storageRoot = path.resolve(state.privateStorageRoot);
		const filePath = path.resolve(storageRoot, storageKey);
		if (!filePath.startsWith(`${storageRoot}${path.sep}`)) {
			throw new Error('T003 retained object escaped the deterministic storage root.');
		}
		const bytes = await readFile(filePath);
		expect(bytes.byteLength).toBe(expectedBytes);
		expect(createHash('sha256').update(bytes).digest('hex')).toBe(expectedSha256);
		return;
	}
	const composeProject = requiredEnvironment('US027_PRIMARY_FLOW_COMPOSE_PROJECT');
	const result = spawnSync(
		'docker',
		[
			'compose',
			'--project-name',
			composeProject,
			'-f',
			'compose.local.yml',
			'exec',
			'-T',
			'app',
			'sh',
			'-c',
			'IFS= read -r key; test -f "/var/lib/mementos/private-storage/$key"; wc -c < "/var/lib/mementos/private-storage/$key"; sha256sum "/var/lib/mementos/private-storage/$key" | cut -d " " -f 1'
		],
		{
			cwd: process.cwd(),
			encoding: 'utf8',
			input: `${storageKey}\n`,
			stdio: ['pipe', 'pipe', 'pipe']
		}
	);
	expect(result.status, result.stderr).toBe(0);
	const [actualBytes, actualSha256] = result.stdout.trim().split(/\r?\n/);
	expect(Number(actualBytes?.trim())).toBe(expectedBytes);
	expect(actualSha256?.trim()).toBe(expectedSha256);
}

async function assertDeniedActor(browser: Browser, session: SessionIdentity): Promise<void> {
	const context = await browser.newContext({ locale: 'en-GB' });
	try {
		await assertDeniedPage(await context.newPage(), session);
	} finally {
		await context.close();
	}
}

async function assertDeniedPage(page: Page, session: SessionIdentity): Promise<void> {
	await page.goto(session.sessionUrl);
	await expect(page.getByRole('heading', { name: 'Session unavailable' })).toBeVisible();
	await expect(page.getByText(session.campaignTitle)).not.toBeVisible();
	await expect(page.getByText(session.sessionTitle)).not.toBeVisible();
	await expect(page.getByText('bounded-session-recording.m4a')).not.toBeVisible();
	await expect(page.getByRole('tab', { name: 'Chronicle' })).not.toBeVisible();
	await expect(page.getByRole('tab', { name: 'Evidence' })).not.toBeVisible();
	await expectNoPrivateRuntimeLeak(page);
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
	expect(result.stdout).not.toContain(personId);
}

async function expectOperatorPrivacy(
	page: Page,
	session: SessionIdentity,
	member: PersonIdentity,
	fixturePath: string
): Promise<void> {
	for (const value of [
		session.campaignId,
		session.campaignTitle,
		session.sessionId,
		session.sessionTitle,
		member.personId,
		member.email,
		'bounded-session-recording.m4a',
		fixturePath
	]) {
		await expect(page.locator('body')).not.toContainText(value);
	}
	await expectNoPrivateRuntimeLeak(page, [fixturePath]);
}

async function captureSurface(page: Page, fileName: string): Promise<void> {
	await expectNoHorizontalOverflow(page);
	if (!writeEvidence) return;
	await mkdir(evidenceDirectory, { recursive: true });
	await page.screenshot({ fullPage: true, path: path.join(evidenceDirectory, fileName) });
}

async function waitForDarkThemePaint(page: Page): Promise<void> {
	await expect(page.locator('html')).toHaveClass(/dark/);
	await expect
		.poll(
			async () => ({
				language: await page
					.getByRole('combobox', { name: 'Interface language' })
					.evaluate((element) => getComputedStyle(element).color),
				action: await page
					.getByRole('button', { name: 'Change ceiling' })
					.evaluate((element) => getComputedStyle(element).color),
				inactiveTab: await page
					.getByRole('tab', { name: 'Operator access' })
					.evaluate((element) => getComputedStyle(element).color)
			}),
			{ timeout: 2_000 }
		)
		.toStrictEqual({
			language: 'rgb(242, 240, 232)',
			action: 'rgb(242, 240, 232)',
			inactiveTab: 'rgb(184, 189, 181)'
		});
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
	const noOverflow = await page.evaluate(
		() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
	);
	expect(noOverflow).toBe(true);
}

async function expectNoPrivateRuntimeLeak(page: Page, privateValues: readonly string[] = []) {
	const body = page.locator('body');
	for (const value of privateValues) await expect(body).not.toContainText(value);
	await expect(body).not.toContainText('private/raw-audio');
	await expect(body).not.toContainText('storageKey');
	await expect(body).not.toContainText('downloadUrl');
	await expect(body).not.toContainText('providerCorrelationId');
	await expect(body).not.toContainText('MISTRAL_API_KEY');
	await expect(body).not.toContainText('BETTER_AUTH_SECRET');
	await expect(page.locator('a[href*="raw-audio"]')).toHaveCount(0);
	await expect(page.locator('a[href*="upload-token"]')).toHaveCount(0);
}

async function countSessionRows(
	database: pg.Client,
	table: string,
	session: SessionIdentity
): Promise<number> {
	const allowedTables = new Set([
		'campaign_record_upload_attempts',
		'campaign_record_accepted_upload_history',
		'session_processing_operational_records'
	]);
	if (!allowedTables.has(table)) throw new Error(`Unsupported T003 evidence table ${table}`);
	const result = await database.query<{ count: number }>(
		`select count(*)::int as count from ${table}
		 where campaign_id = $1 and session_id = $2`,
		[session.campaignId, session.sessionId]
	);
	return result.rows[0]?.count ?? 0;
}

async function queryOne<T extends pg.QueryResultRow>(
	database: pg.Client,
	text: string,
	values: readonly unknown[]
): Promise<T> {
	const result = await database.query<T>(text, [...values]);
	expect(result.rows).toHaveLength(1);
	return result.rows[0]!;
}

function databaseUrl(): string {
	const explicit = process.env.US027_PRIMARY_FLOW_DATABASE_URL?.trim();
	if (explicit !== undefined && explicit !== '') return explicit;
	const postgresPort = requiredEnvironment('MEMENTOS_POSTGRES_PORT');
	return `postgres://mementos@127.0.0.1:${postgresPort}/mementos`;
}

function requiredEnvironment(name: string): string {
	const value = process.env[name]?.trim();
	if (value === undefined || value === '') throw new Error(`${name} is required.`);
	return value;
}
