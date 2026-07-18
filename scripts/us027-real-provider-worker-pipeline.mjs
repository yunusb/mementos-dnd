import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import {
	resolveUs027WorkerPipelineGate,
	us027ComposeCleanupContract
} from './us027-worker-pipeline-gate.mjs';

const root = process.cwd();
const env = { ...loadDotEnv(path.join(root, '.env')), ...process.env };
const gate = resolveUs027WorkerPipelineGate(env);

if (gate.status === 'skipped') {
	console.log('[us027-worker-pipeline] skipped; paid providers were not enabled');
} else {
	await runAuthorizedPipeline(gate);
}

async function runAuthorizedPipeline(gate) {
	const absoluteFixturePath = path.resolve(root, gate.fixturePath);
	const verifiedFixtureDurationSeconds = assertPrivateFixture(
		absoluteFixturePath,
		gate.fixtureDurationSeconds
	);
	const fixtureDurationCapMinutes = Math.ceil(verifiedFixtureDurationSeconds) / 60;

	const appPort = env.US027_WORKER_PIPELINE_APP_PORT ?? '56103';
	const postgresPort = env.US027_WORKER_PIPELINE_POSTGRES_PORT ?? '56132';
	const appUrl = `http://localhost:${appPort}`;
	const fixtureContainerPath = '/tmp/us027-worker-pipeline-fixture.m4a';
	const composeProject =
		env.US027_WORKER_PIPELINE_COMPOSE_PROJECT ?? `mementos-us027-t002-${process.pid}`;
	const cleanup = us027ComposeCleanupContract(composeProject);

	env.MEMENTOS_APP_PORT = appPort;
	env.MEMENTOS_POSTGRES_PORT = postgresPort;
	env.ORIGIN = appUrl;
	env.ENABLE_REAL_BETTER_AUTH = 'true';
	env.BETTER_AUTH_SECRET = `us027-worker-pipeline-${randomBytes(24).toString('hex')}`;
	env.BETTER_AUTH_URL = appUrl;
	env.BETTER_AUTH_TRUSTED_ORIGINS = appUrl;
	env.BETTER_AUTH_DATABASE_ADAPTER = 'drizzle_postgres';
	env.ENABLE_REAL_SESSION_FIXTURE = 'true';
	env.SESSION_PROCESSING_WORKER_ENABLED = 'true';
	env.SESSION_PROCESSING_QUEUE_ADAPTER = 'postgres';
	env.SESSION_PROCESSING_QUEUE_MAX_ATTEMPTS = '1';
	setDefault('SESSION_PROCESSING_ALLOWANCE_ROLLING_WINDOW_SECONDS', '2592000');
	setDefault('SESSION_PROCESSING_USER_AUDIO_LIMIT_SECONDS', '108000');
	setDefault('SESSION_PROCESSING_DEPLOYMENT_COST_LIMIT_MINOR_UNITS', '1000');
	setDefault('SESSION_PROCESSING_ALLOWANCE_CURRENCY', 'EUR');
	setDefault('SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS', '1');
	setDefault('SESSION_PROCESSING_CAMPAIGN_LOG_RESERVATION_COST_MINOR_UNITS', '1');
	setDefault('CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER', 'private_local');
	env.US020_APPLY_MIGRATIONS_ON_START = 'true';
	env.US020_CONTENT_LOGGING_DISABLED = 'true';
	env.US020_FIXTURE_ID = 'us027-worker-pipeline';
	env.US020_FIXTURE_MAX_AUDIO_MINUTES = String(fixtureDurationCapMinutes);
	env.US020_FIXTURE_MAX_SPEND_EUR = String(gate.plannedEnvelopeEur);
	env.US020_FIXTURE_CONSENT_CONFIRMED = 'true';
	env.US020_FIXTURE_HANDLING_ACKNOWLEDGED = 'true';
	env.US027_FIXTURE_ID = 'us027-worker-pipeline';
	env.MISTRAL_VOXTRAL_MODEL = 'voxtral-mini-2602';
	env.MISTRAL_TRANSCRIPTION_AUDIO_MINUTE_CAP = String(fixtureDurationCapMinutes);
	env.MISTRAL_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR = '0.003';
	env.MISTRAL_TRANSCRIPTION_PROVIDER_MAX_REQUEST_SECONDS = '60';
	env.MISTRAL_TRANSCRIPTION_TARGET_CHUNK_SECONDS = '60';
	env.MISTRAL_TRANSCRIPTION_CHUNK_OVERLAP_SECONDS = '5';
	env.MISTRAL_TRANSCRIPTION_CHUNK_SAFETY_MARGIN_SECONDS = '0';
	env.MISTRAL_TRANSCRIPTION_CHUNK_CONCURRENCY = '1';
	env.SESSION_PROCESSING_CHUNK_AUDIO_FILTER = 'loudnorm=I=-18:LRA=11:TP=-1.5';
	env.MISTRAL_SUMMARY_MODEL = 'mistral-small-2603';
	env.MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP = '4000';
	env.MISTRAL_SUMMARY_INPUT_PRICE_PER_MILLION_TOKENS_EUR = '0.15';
	env.MISTRAL_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER = '0.1';
	env.MISTRAL_SUMMARY_OUTPUT_PRICE_PER_MILLION_TOKENS_EUR = '0.6';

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
		if (env.US027_WORKER_PIPELINE_SKIP_BUILD !== 'true') {
			await compose('build', 'app', 'worker');
		}
		await compose('up', '-d', 'postgres', 'app');
		await compose(
			'run',
			'--rm',
			'--volume',
			`${absoluteFixturePath}:${fixtureContainerPath}:ro`,
			'-e',
			`US020_FIXTURE_LOCAL_PATH=${fixtureContainerPath}`,
			...environmentNames([
				'MISTRAL_API_KEY',
				'APP_TARGET_MODE',
				'ENABLE_REAL_MISTRAL_VOXTRAL',
				'ENABLE_REAL_MISTRAL_SUMMARY',
				'ENABLE_REAL_SESSION_FIXTURE',
				'SESSION_PROCESSING_WORKER_ENABLED',
				'SESSION_PROCESSING_QUEUE_ADAPTER',
				'SESSION_PROCESSING_QUEUE_MAX_ATTEMPTS',
				'SESSION_PROCESSING_ALLOWANCE_ROLLING_WINDOW_SECONDS',
				'SESSION_PROCESSING_USER_AUDIO_LIMIT_SECONDS',
				'SESSION_PROCESSING_DEPLOYMENT_COST_LIMIT_MINOR_UNITS',
				'SESSION_PROCESSING_ALLOWANCE_CURRENCY',
				'SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS',
				'SESSION_PROCESSING_CAMPAIGN_LOG_RESERVATION_COST_MINOR_UNITS',
				'CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER',
				'US020_APPLY_MIGRATIONS_ON_START',
				'US020_CONTENT_LOGGING_DISABLED',
				'US020_FIXTURE_ID',
				'US020_FIXTURE_MAX_AUDIO_MINUTES',
				'US020_FIXTURE_MAX_SPEND_EUR',
				'US020_FIXTURE_CONSENT_CONFIRMED',
				'US020_FIXTURE_HANDLING_ACKNOWLEDGED',
				'US027_FIXTURE_ID',
				'US027_FIXTURE_DURATION_SECONDS',
				'US027_CONTENT_LOGGING_DISABLED',
				'US027_PROVIDER_ALREADY_SPENT_EUR',
				'US027_PROVIDER_CUMULATIVE_CAP_EUR',
				'MISTRAL_VOXTRAL_MODEL',
				'MISTRAL_TRANSCRIPTION_AUDIO_MINUTE_CAP',
				'MISTRAL_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR',
				'MISTRAL_TRANSCRIPTION_SPEND_CAP_EUR',
				'MISTRAL_TRANSCRIPTION_PROVIDER_MAX_REQUEST_SECONDS',
				'MISTRAL_TRANSCRIPTION_TARGET_CHUNK_SECONDS',
				'MISTRAL_TRANSCRIPTION_CHUNK_OVERLAP_SECONDS',
				'MISTRAL_TRANSCRIPTION_CHUNK_SAFETY_MARGIN_SECONDS',
				'MISTRAL_TRANSCRIPTION_CHUNK_CONCURRENCY',
				'SESSION_PROCESSING_CHUNK_AUDIO_FILTER',
				'MISTRAL_SUMMARY_MODEL',
				'MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP',
				'MISTRAL_SUMMARY_INPUT_PRICE_PER_MILLION_TOKENS_EUR',
				'MISTRAL_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER',
				'MISTRAL_SUMMARY_OUTPUT_PRICE_PER_MILLION_TOKENS_EUR',
				'MISTRAL_SUMMARY_SPEND_CAP_EUR'
			]),
			'worker',
			'node',
			'build-worker/worker-entry.js',
			'--us027-real-provider-pipeline'
		);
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
	}
}

function assertPrivateFixture(filePath, declaredDurationSeconds) {
	if (!existsSync(filePath)) {
		throw new Error('US027 worker fixture does not exist.');
	}
	const metadata = statSync(filePath);
	if (!metadata.isFile() || metadata.size <= 0) {
		throw new Error('US027 worker fixture must be a non-empty private local file.');
	}
	const probe = spawnSync(
		'ffprobe',
		['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', filePath],
		{ encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
	);
	const actualDurationSeconds = Number(probe.stdout.trim());
	if (probe.status !== 0 || !Number.isFinite(actualDurationSeconds) || actualDurationSeconds <= 0) {
		throw new Error('US027 worker fixture duration could not be verified.');
	}
	if (Math.abs(actualDurationSeconds - declaredDurationSeconds) > 1) {
		throw new Error('US027 worker fixture duration differs from the authorized metadata.');
	}
	return actualDurationSeconds;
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
			throw new Error(`US027 isolated Compose ${kind} cleanup did not complete.`);
		}
	}
	for (const imageName of imageNames) {
		const result = spawnSync('docker', ['image', 'ls', '-q', imageName], {
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'pipe']
		});
		if (result.status !== 0 || result.stdout.trim() !== '') {
			throw new Error('US027 isolated Compose image cleanup did not complete.');
		}
	}
}

function environmentNames(names) {
	return names.flatMap((name) => ['-e', name]);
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

function setDefault(name, value) {
	if (env[name] === undefined || env[name] === '') env[name] = value;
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
