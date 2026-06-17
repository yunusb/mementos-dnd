import { spawnSync } from 'node:child_process';

const SMOKE_FLAG = '--smoke';
const smokeOnly = process.argv.includes(SMOKE_FLAG);

const ffmpeg = spawnSync('ffmpeg', ['-version'], {
	encoding: 'utf8',
	stdio: ['ignore', 'pipe', 'pipe']
});

if (ffmpeg.status !== 0) {
	const detail = firstLine(ffmpeg.stderr) ?? firstLine(ffmpeg.stdout) ?? 'ffmpeg is unavailable';
	console.error(`[session-processing-worker] ffmpeg check failed: ${detail}`);
	process.exit(ffmpeg.status ?? 1);
}

const version = firstLine(ffmpeg.stdout) ?? 'ffmpeg version unavailable';
console.log(`[session-processing-worker] ${version}`);
console.log('[session-processing-worker] sanitized runtime config', sanitizedRuntimeConfig());

if (smokeOnly) {
	process.exit(0);
}

console.log(
	'[session-processing-worker] idle: fake/default worker has no queue to poll; Postgres queue orchestration is available through server wiring.'
);

const interval = setInterval(() => undefined, 60_000);
const stop = (signal) => {
	console.log(`[session-processing-worker] received ${signal}; stopping`);
	clearInterval(interval);
	process.exit(0);
};

process.once('SIGINT', () => stop('SIGINT'));
process.once('SIGTERM', () => stop('SIGTERM'));

function firstLine(value) {
	const line = value
		.split('\n')
		.map((entry) => entry.trim())
		.find((entry) => entry.length > 0);
	return line ?? null;
}

function sanitizedRuntimeConfig() {
	return {
		appTargetMode: readEnv('APP_TARGET_MODE', 'fake_local'),
		workerEnabled: readEnv('SESSION_PROCESSING_WORKER_ENABLED', 'false') === 'true',
		queueAdapter: readEnv('SESSION_PROCESSING_QUEUE_ADAPTER', 'fake_local'),
		storageAdapter: readEnv('CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER', 'fake_local'),
		privateStorageRootPresent: readEnv('CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT', '') !== '',
		contentLoggingDisabled: readEnv('US020_CONTENT_LOGGING_DISABLED', 'true') === 'true',
		databaseUrlPresent: readEnv('DATABASE_URL', '') !== ''
	};
}

function readEnv(variable, fallback) {
	const value = process.env[variable]?.trim();
	return value === undefined || value === '' ? fallback : value;
}
