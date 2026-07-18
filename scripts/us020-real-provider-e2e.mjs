import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const env = { ...loadDotEnv(path.join(root, '.env')), ...process.env };

requireGate('US020_RUN_REAL_PROVIDER_E2E');
requireGate('US020_FIXTURE_CONSENT_CONFIRMED');
requireGate('US020_FIXTURE_HANDLING_ACKNOWLEDGED');
requirePresent('MISTRAL_API_KEY');

const fixturePath = requirePresent('US020_FIXTURE_LOCAL_PATH');
if (/^https?:\/\//i.test(fixturePath)) {
	throw new Error('US020_FIXTURE_LOCAL_PATH must be a private local path, not a URL.');
}
const absoluteFixturePath = path.resolve(root, fixturePath);
if (!existsSync(absoluteFixturePath)) {
	throw new Error('US020_FIXTURE_LOCAL_PATH does not exist.');
}

const appPort = env.MEMENTOS_APP_PORT ?? '56003';
const postgresPort = env.MEMENTOS_POSTGRES_PORT ?? '56032';
const appUrl = env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${appPort}`;
const fixtureContainerPath = '/tmp/us020-real-provider-e2e-fixture.m4a';
const composeProject = env.US020_REAL_PROVIDER_E2E_COMPOSE_PROJECT ?? 'mementos-us020-e2e';

setDefault('MEMENTOS_APP_PORT', appPort);
setDefault('MEMENTOS_POSTGRES_PORT', postgresPort);
setDefault('APP_TARGET_MODE', 'local_real_provider');
setDefault('ENABLE_REAL_BETTER_AUTH', 'true');
setDefault('BETTER_AUTH_SECRET', `local-real-provider-e2e-${randomBytes(24).toString('hex')}`);
setDefault('BETTER_AUTH_URL', appUrl);
setDefault('BETTER_AUTH_DATABASE_ADAPTER', 'drizzle_postgres');
setDefault('ENABLE_REAL_MISTRAL_VOXTRAL', 'true');
setDefault('ENABLE_REAL_MISTRAL_SUMMARY', 'true');
setDefault('ENABLE_REAL_SESSION_FIXTURE', 'true');
setDefault('SESSION_PROCESSING_WORKER_ENABLED', 'true');
setDefault('SESSION_PROCESSING_QUEUE_ADAPTER', 'postgres');
setDefault('SESSION_PROCESSING_ALLOWANCE_ROLLING_WINDOW_SECONDS', '2592000');
setDefault('SESSION_PROCESSING_USER_AUDIO_LIMIT_SECONDS', '108000');
setDefault('SESSION_PROCESSING_DEPLOYMENT_COST_LIMIT_MINOR_UNITS', '1000');
setDefault('SESSION_PROCESSING_ALLOWANCE_CURRENCY', 'EUR');
setDefault('SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS', '1');
setDefault('SESSION_PROCESSING_CAMPAIGN_LOG_RESERVATION_COST_MINOR_UNITS', '1');
setDefault('CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER', 'private_local');
setDefault('US020_CONTENT_LOGGING_DISABLED', 'true');
setDefault('US020_FIXTURE_ID', 'us020-real-provider-e2e-excerpt');
setDefault('US020_FIXTURE_MAX_AUDIO_MINUTES', '3');
setDefault('US020_FIXTURE_MAX_SPEND_EUR', '0.10');
setDefault('MISTRAL_VOXTRAL_MODEL', 'voxtral-mini-2602');
setDefault('MISTRAL_TRANSCRIPTION_AUDIO_MINUTE_CAP', '3');
setDefault('MISTRAL_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR', '0.003');
setDefault('MISTRAL_TRANSCRIPTION_SPEND_CAP_EUR', '0.02');
setDefault('MISTRAL_TRANSCRIPTION_PROVIDER_MAX_REQUEST_SECONDS', '60');
setDefault('MISTRAL_TRANSCRIPTION_TARGET_CHUNK_SECONDS', '60');
setDefault('MISTRAL_TRANSCRIPTION_CHUNK_OVERLAP_SECONDS', '5');
setDefault('MISTRAL_TRANSCRIPTION_CHUNK_SAFETY_MARGIN_SECONDS', '0');
setDefault('MISTRAL_TRANSCRIPTION_CHUNK_CONCURRENCY', '1');
setDefault('SESSION_PROCESSING_CHUNK_AUDIO_FILTER', 'loudnorm=I=-18:LRA=11:TP=-1.5');
setDefault('MISTRAL_SUMMARY_MODEL', 'mistral-small-2603');
setDefault('MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP', '12000');
setDefault('MISTRAL_SUMMARY_INPUT_PRICE_PER_MILLION_TOKENS_EUR', '0.15');
setDefault('MISTRAL_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER', '0.1');
setDefault('MISTRAL_SUMMARY_OUTPUT_PRICE_PER_MILLION_TOKENS_EUR', '0.6');
setDefault('MISTRAL_SUMMARY_SPEND_CAP_EUR', '0.05');

try {
	if (env.US020_REAL_PROVIDER_E2E_SKIP_BUILD !== 'true') {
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
		'-e',
		'MISTRAL_API_KEY',
		'-e',
		'APP_TARGET_MODE',
		'-e',
		'ENABLE_REAL_BETTER_AUTH',
		'-e',
		'BETTER_AUTH_SECRET',
		'-e',
		'BETTER_AUTH_URL',
		'-e',
		'BETTER_AUTH_DATABASE_ADAPTER',
		'-e',
		'ENABLE_REAL_MISTRAL_VOXTRAL',
		'-e',
		'ENABLE_REAL_MISTRAL_SUMMARY',
		'-e',
		'ENABLE_REAL_SESSION_FIXTURE',
		'-e',
		'SESSION_PROCESSING_WORKER_ENABLED',
		'-e',
		'SESSION_PROCESSING_QUEUE_ADAPTER',
		'-e',
		'CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER',
		'-e',
		'US020_CONTENT_LOGGING_DISABLED',
		'-e',
		'US020_FIXTURE_ID',
		'-e',
		'US020_FIXTURE_MAX_AUDIO_MINUTES',
		'-e',
		'US020_FIXTURE_MAX_SPEND_EUR',
		'-e',
		'US020_FIXTURE_CONSENT_CONFIRMED',
		'-e',
		'US020_FIXTURE_HANDLING_ACKNOWLEDGED',
		'-e',
		'MISTRAL_VOXTRAL_MODEL',
		'-e',
		'MISTRAL_TRANSCRIPTION_AUDIO_MINUTE_CAP',
		'-e',
		'MISTRAL_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR',
		'-e',
		'MISTRAL_TRANSCRIPTION_SPEND_CAP_EUR',
		'-e',
		'MISTRAL_TRANSCRIPTION_PROVIDER_MAX_REQUEST_SECONDS',
		'-e',
		'MISTRAL_TRANSCRIPTION_TARGET_CHUNK_SECONDS',
		'-e',
		'MISTRAL_TRANSCRIPTION_CHUNK_OVERLAP_SECONDS',
		'-e',
		'MISTRAL_TRANSCRIPTION_CHUNK_SAFETY_MARGIN_SECONDS',
		'-e',
		'MISTRAL_TRANSCRIPTION_CHUNK_CONCURRENCY',
		'-e',
		'SESSION_PROCESSING_CHUNK_AUDIO_FILTER',
		'-e',
		'MISTRAL_SUMMARY_MODEL',
		'-e',
		'MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP',
		'-e',
		'MISTRAL_SUMMARY_INPUT_PRICE_PER_MILLION_TOKENS_EUR',
		'-e',
		'MISTRAL_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER',
		'-e',
		'MISTRAL_SUMMARY_OUTPUT_PRICE_PER_MILLION_TOKENS_EUR',
		'-e',
		'MISTRAL_SUMMARY_SPEND_CAP_EUR',
		'worker',
		'node',
		'build-worker/worker-entry.js',
		'--real-fixture-runtime'
	);

	await run(
		'npx',
		['playwright', 'test', 'e2e/tests/campaign-record/real-provider-materials.spec.ts'],
		{
			env: {
				PLAYWRIGHT_SKIP_WEB_SERVER: 'true',
				PLAYWRIGHT_BASE_URL: appUrl,
				US020_RUN_REAL_PROVIDER_E2E: 'true',
				US020_REAL_PROVIDER_E2E_DATABASE_URL: `postgres://mementos@localhost:${postgresPort}/mementos`,
				US020_REAL_PROVIDER_E2E_SESSION_ID: 'session-us020-real-provider-excerpt'
			}
		}
	);
} finally {
	if (env.US020_REAL_PROVIDER_E2E_KEEP_CONTAINERS !== 'true') {
		await compose('down', '--volumes', { allowFailure: true });
	}
}

function compose(...args) {
	const options = args.length > 0 && isRunOptions(args.at(-1)) ? args.pop() : {};
	return run(
		'docker',
		['compose', '--project-name', composeProject, '-f', 'compose.local.yml', ...args],
		options
	);
}

function loadDotEnv(filePath) {
	if (!existsSync(filePath)) {
		return {};
	}

	const parsed = {};
	for (const rawLine of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
		const line = rawLine.trim();
		if (line === '' || line.startsWith('#')) {
			continue;
		}

		const match = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line);
		if (match === null) {
			continue;
		}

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

function requireGate(name) {
	if (env[name] !== 'true') {
		throw new Error(`${name}=true is required for gated real-provider E2E.`);
	}
}

function requirePresent(name) {
	const value = env[name]?.trim();
	if (value === undefined || value === '') {
		throw new Error(`${name} is required for gated real-provider E2E.`);
	}
	return value;
}

function setDefault(name, value) {
	if (env[name] === undefined || env[name] === '') {
		env[name] = value;
	}
}

function run(command, args, options = {}) {
	return new Promise((resolve, reject) => {
		const child = spawn(command, args, {
			cwd: root,
			env: { ...env, ...(options.env ?? {}) },
			stdio: 'inherit'
		});

		child.on('error', reject);
		child.on('exit', (code, signal) => {
			if (code === 0) {
				resolve();
				return;
			}

			if (options.allowFailure) {
				resolve();
				return;
			}

			reject(new Error(`${command} ${args.join(' ')} failed with ${signal ?? code}.`));
		});
	});
}

function isRunOptions(value) {
	return typeof value === 'object' && value !== null && ('allowFailure' in value || 'env' in value);
}
