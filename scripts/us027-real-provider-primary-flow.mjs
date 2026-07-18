import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';

import { resolveUs027PrimaryFlowGate } from './us027-primary-flow-gate.mjs';
import { us027ComposeCleanupContract } from './us027-worker-pipeline-gate.mjs';

const root = process.cwd();
const env = { ...loadDotEnv(path.join(root, '.env')), ...process.env };
const gate = resolveUs027PrimaryFlowGate(env);

if (gate.status === 'skipped') {
	console.log('[us027-primary-flow] skipped; paid providers were not enabled');
} else {
	await runAuthorizedPrimaryFlow(gate);
}

async function runAuthorizedPrimaryFlow(gate) {
	const absoluteFixturePath = path.resolve(root, gate.fixturePath);
	const fixture = assertPrivateFixture(absoluteFixturePath, gate.fixtureDurationSeconds);
	const appPort = env.US027_PRIMARY_FLOW_APP_PORT ?? String(await getFreePort());
	const postgresPort =
		env.US027_PRIMARY_FLOW_POSTGRES_PORT ??
		String(await getFreePort({ exclude: new Set([appPort]) }));
	const appUrl = `http://127.0.0.1:${appPort}`;
	const composeProject =
		env.US027_PRIMARY_FLOW_COMPOSE_PROJECT ?? `mementos-us027-t003-${process.pid}`;
	assertSafeComposeProject(composeProject);
	const cleanup = us027ComposeCleanupContract(composeProject);

	Object.assign(env, {
		MEMENTOS_APP_PORT: appPort,
		MEMENTOS_POSTGRES_PORT: postgresPort,
		ORIGIN: appUrl,
		ENABLE_REAL_BETTER_AUTH: 'true',
		BETTER_AUTH_SECRET: `us027-primary-flow-${randomBytes(24).toString('hex')}`,
		BETTER_AUTH_URL: appUrl,
		BETTER_AUTH_TRUSTED_ORIGINS: appUrl,
		BETTER_AUTH_DATABASE_ADAPTER: 'drizzle_postgres',
		ENABLE_REAL_MISTRAL_VOXTRAL: 'true',
		ENABLE_REAL_MISTRAL_SUMMARY: 'true',
		SESSION_PROCESSING_QUEUE_MAX_ATTEMPTS: '1',
		SESSION_PROCESSING_ALLOWANCE_ROLLING_WINDOW_SECONDS: '2592000',
		SESSION_PROCESSING_USER_AUDIO_LIMIT_SECONDS: '108000',
		SESSION_PROCESSING_DEPLOYMENT_COST_LIMIT_MINOR_UNITS: '1000',
		SESSION_PROCESSING_ALLOWANCE_CURRENCY: 'EUR',
		SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS: '1',
		SESSION_PROCESSING_CAMPAIGN_LOG_RESERVATION_COST_MINOR_UNITS: '1',
		US020_CONTENT_LOGGING_DISABLED: 'true',
		CAMPAIGN_RECORD_FAKE_MEDIA_DURATION_SECONDS: String(Math.round(fixture.durationSeconds)),
		MISTRAL_VOXTRAL_MODEL: 'voxtral-mini-2602',
		MISTRAL_TRANSCRIPTION_AUDIO_MINUTE_CAP: String(Math.ceil(fixture.durationSeconds) / 60),
		MISTRAL_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR: '0.003',
		MISTRAL_TRANSCRIPTION_PROVIDER_MAX_REQUEST_SECONDS: '60',
		MISTRAL_TRANSCRIPTION_TARGET_CHUNK_SECONDS: '60',
		MISTRAL_TRANSCRIPTION_CHUNK_OVERLAP_SECONDS: '5',
		MISTRAL_TRANSCRIPTION_CHUNK_SAFETY_MARGIN_SECONDS: '0',
		MISTRAL_TRANSCRIPTION_CHUNK_CONCURRENCY: '1',
		SESSION_PROCESSING_CHUNK_AUDIO_FILTER: 'loudnorm=I=-18:LRA=11:TP=-1.5',
		SESSION_PROCESSING_CHUNK_OUTPUT_EXTENSION: 'm4a',
		MISTRAL_SUMMARY_MODEL: 'mistral-small-2603',
		MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP: '4000',
		MISTRAL_SUMMARY_INPUT_PRICE_PER_MILLION_TOKENS_EUR: '0.15',
		MISTRAL_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER: '0.1',
		MISTRAL_SUMMARY_OUTPUT_PRICE_PER_MILLION_TOKENS_EUR: '0.6',
		PLAYWRIGHT_SKIP_WEB_SERVER: 'true',
		PLAYWRIGHT_BASE_URL: appUrl,
		PLAYWRIGHT_WORKERS: '1',
		E2E_PROVIDER: 'mistral',
		E2E_AUTH_MODE: 'better_auth',
		E2E_RUNTIME_MODE: 'local_real_provider',
		US027_PRIMARY_FLOW_DATABASE_URL: `postgres://mementos@127.0.0.1:${postgresPort}/mementos`,
		US027_PRIMARY_FLOW_FIXTURE_LOCAL_PATH: absoluteFixturePath,
		US027_PRIMARY_FLOW_FIXTURE_DURATION_SECONDS: String(fixture.durationSeconds),
		US027_PRIMARY_FLOW_FIXTURE_BYTES: String(fixture.sizeBytes),
		US027_PRIMARY_FLOW_COMPOSE_PROJECT: composeProject,
		US027_PRIMARY_FLOW_EXPECTED_MAX_COST_MINOR_UNITS: String(
			Math.round(gate.plannedEnvelopeEur * 100)
		)
	});

	const compose = (...args) =>
		run('docker', [
			'compose',
			'--project-name',
			composeProject,
			'-f',
			'compose.local.yml',
			...args
		]);

	try {
		if (env.US027_PRIMARY_FLOW_SKIP_BUILD !== 'true') {
			await compose('build', 'app', 'worker');
		}
		await compose('up', '-d', 'postgres', 'app', 'worker');
		await waitForServer(appUrl);
		await run('npx', [
			'playwright',
			'test',
			'e2e/tests/campaign-record/real-provider-primary-flow.spec.ts'
		]);
	} finally {
		await run(
			'docker',
			[
				'compose',
				'--project-name',
				composeProject,
				'-f',
				'compose.local.yml',
				...cleanup.downArguments
			],
			{ allowFailure: true }
		);
		assertComposeCleanup(composeProject, cleanup.imageNames);
		await assertPortsReleased([appPort, postgresPort]);
	}
}

function assertPrivateFixture(filePath, declaredDurationSeconds) {
	if (!existsSync(filePath)) {
		throw new Error('US027 primary-flow fixture does not exist.');
	}
	const metadata = statSync(filePath);
	if (!metadata.isFile() || metadata.size <= 0) {
		throw new Error('US027 primary-flow fixture must be a non-empty private local file.');
	}
	const probe = spawnSync(
		'ffprobe',
		['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', filePath],
		{ encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
	);
	const actualDurationSeconds = Number(probe.stdout.trim());
	if (probe.status !== 0 || !Number.isFinite(actualDurationSeconds) || actualDurationSeconds <= 0) {
		throw new Error('US027 primary-flow fixture duration could not be verified.');
	}
	if (Math.abs(actualDurationSeconds - declaredDurationSeconds) > 1) {
		throw new Error('US027 primary-flow fixture duration differs from the authorized metadata.');
	}
	return { durationSeconds: actualDurationSeconds, sizeBytes: metadata.size };
}

function assertComposeCleanup(composeProject, imageNames) {
	const checks = [
		['container', ['ps', '-aq', '--filter', `label=com.docker.compose.project=${composeProject}`]],
		[
			'volume',
			['volume', 'ls', '-q', '--filter', `label=com.docker.compose.project=${composeProject}`]
		],
		[
			'network',
			['network', 'ls', '-q', '--filter', `label=com.docker.compose.project=${composeProject}`]
		]
	];
	for (const [kind, args] of checks) {
		const result = spawnSync('docker', args, {
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'pipe']
		});
		if (result.status !== 0 || result.stdout.trim() !== '') {
			throw new Error(`US027 primary-flow Compose ${kind} cleanup did not complete.`);
		}
	}
	for (const imageName of imageNames) {
		const result = spawnSync('docker', ['image', 'ls', '-q', imageName], {
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'pipe']
		});
		if (result.status !== 0 || result.stdout.trim() !== '') {
			throw new Error('US027 primary-flow Compose image cleanup did not complete.');
		}
	}
}

async function assertPortsReleased(ports) {
	for (const port of ports) {
		const server = net.createServer();
		await new Promise((resolve, reject) => {
			server.once('error', reject);
			server.listen(Number(port), '127.0.0.1', () => server.close(resolve));
		});
	}
}

function assertSafeComposeProject(composeProject) {
	if (!/^[a-z0-9][a-z0-9_-]*$/i.test(composeProject)) {
		throw new Error('US027 primary-flow Compose project name is unsafe.');
	}
}

async function waitForServer(url) {
	const startedAt = Date.now();
	let lastError = null;
	while (Date.now() - startedAt < 120_000) {
		try {
			const response = await fetch(url);
			if (response.ok || response.status === 404) return;
		} catch (error) {
			lastError = error;
		}
		await new Promise((resolve) => setTimeout(resolve, 250));
	}
	throw new Error(`US027 primary-flow app did not become ready: ${String(lastError)}`);
}

function getFreePort({ exclude = new Set() } = {}) {
	return new Promise((resolve, reject) => {
		const server = net.createServer();
		server.unref();
		server.on('error', reject);
		server.listen(0, '127.0.0.1', () => {
			const address = server.address();
			if (address === null || typeof address === 'string') {
				server.close(() => reject(new Error('Could not allocate a US027 local port.')));
				return;
			}
			const port = String(address.port);
			if (exclude.has(port)) {
				server.close(() => getFreePort({ exclude }).then(resolve, reject));
				return;
			}
			server.close(() => resolve(port));
		});
	});
}

function loadDotEnv(filePath) {
	if (!existsSync(filePath)) return {};
	const parsed = {};
	for (const rawLine of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
		const line = rawLine.trim();
		if (line === '' || line.startsWith('#')) continue;
		const match = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line);
		if (match === null) continue;
		parsed[match[1]] = unquoteEnvValue(match[2].trim());
	}
	return parsed;
}

function unquoteEnvValue(value) {
	if (
		(value.startsWith('"') && value.endsWith('"')) ||
		(value.startsWith("'") && value.endsWith("'"))
	) {
		return value.slice(1, -1);
	}
	return value;
}

function run(command, args, options = {}) {
	return new Promise((resolve, reject) => {
		const child = spawn(command, args, { cwd: root, env, stdio: 'inherit' });
		child.on('error', reject);
		child.on('exit', (code, signal) => {
			if (code === 0 || options.allowFailure) {
				resolve();
				return;
			}
			reject(new Error(`${command} failed with ${signal ?? code}.`));
		});
	});
}
