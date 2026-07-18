import { networkInterfaces } from 'node:os';
import path from 'node:path';
import process from 'node:process';

/**
 * @typedef {'fake' | 'mistral'} ProviderMode
 * @typedef {'fake_local' | 'better_auth'} AuthMode
 * @typedef {'MISTRAL_TRANSCRIPTION_PROVIDER_MAX_REQUEST_SECONDS' | 'MISTRAL_TRANSCRIPTION_TARGET_CHUNK_SECONDS' | 'MISTRAL_TRANSCRIPTION_CHUNK_OVERLAP_SECONDS' | 'MISTRAL_TRANSCRIPTION_CHUNK_SAFETY_MARGIN_SECONDS' | 'MISTRAL_TRANSCRIPTION_CHUNK_CONCURRENCY' | 'SESSION_PROCESSING_CHUNK_AUDIO_FILTER' | 'SESSION_PROCESSING_CHUNK_OUTPUT_EXTENSION'} MistralLocalDefaultKey
 * @typedef {{
 *   provider?: ProviderMode;
 *   authMode?: AuthMode;
 *   appPort?: string | number;
 *   postgresPort?: string | number;
 *   appUrl?: string;
 *   privateStorageRoot?: string;
 *   databaseUrl?: string;
 *   root?: string;
 * }} LocalRuntimeEnvInput
 * @typedef {{
 *   provider?: ProviderMode;
 *   authMode?: AuthMode;
 *   appPort?: string | number;
 *   postgresPort?: string | number;
 *   appUrl?: string;
 *   root?: string;
 * }} ComposeRuntimeEnvInput
 */

/** @type {ReadonlySet<string>} */
export const providerModes = new Set(['fake', 'mistral']);
/** @type {ReadonlySet<string>} */
export const authModes = new Set(['fake_local', 'better_auth']);

/** @type {Record<MistralLocalDefaultKey, string>} */
const mistralLocalDefaults = {
	MISTRAL_TRANSCRIPTION_PROVIDER_MAX_REQUEST_SECONDS: '60',
	MISTRAL_TRANSCRIPTION_TARGET_CHUNK_SECONDS: '60',
	MISTRAL_TRANSCRIPTION_CHUNK_OVERLAP_SECONDS: '5',
	MISTRAL_TRANSCRIPTION_CHUNK_SAFETY_MARGIN_SECONDS: '0',
	MISTRAL_TRANSCRIPTION_CHUNK_CONCURRENCY: '1',
	SESSION_PROCESSING_CHUNK_AUDIO_FILTER: 'loudnorm=I=-18:LRA=11:TP=-1.5',
	SESSION_PROCESSING_CHUNK_OUTPUT_EXTENSION: 'm4a'
};

/**
 * @param {readonly string[]} args
 * @param {string} name
 * @param {string} fallback
 * @returns {string}
 */
export function readOption(args, name, fallback) {
	const prefix = `--${name}=`;
	const value = args.find((arg) => arg.startsWith(prefix))?.slice(prefix.length);
	return value === undefined || value.trim() === '' ? fallback : value.trim();
}

/** @param {string} provider */
export function assertProviderMode(provider) {
	if (!providerModes.has(provider)) {
		throw new Error(`Provider mode must be "fake" or "mistral", got "${provider}".`);
	}
}

/** @param {string} authMode */
export function assertAuthMode(authMode) {
	if (!authModes.has(authMode)) {
		throw new Error(`Auth mode must be "fake_local" or "better_auth", got "${authMode}".`);
	}
}

/**
 * @param {string | number} port
 * @param {string} [host]
 * @returns {string}
 */
export function localAppUrl(port, host = '127.0.0.1') {
	return `http://${host}:${port}`;
}

/**
 * @param {string | number} port
 * @returns {string}
 */
export function hostDatabaseUrl(port) {
	return `postgres://mementos@127.0.0.1:${port}/mementos`;
}

/** @returns {string} */
export function containerDatabaseUrl() {
	return 'postgres://mementos@postgres:5432/mementos';
}

/**
 * @param {LocalRuntimeEnvInput} input
 * @returns {Record<string, string>}
 */
export function localRuntimeEnv(input) {
	const provider = input.provider ?? 'fake';
	const authMode = input.authMode ?? 'better_auth';
	assertProviderMode(provider);
	assertAuthMode(authMode);

	if (provider === 'mistral' && empty(process.env.MISTRAL_API_KEY)) {
		throw new Error('MISTRAL_API_KEY is required when provider=mistral.');
	}

	const appUrl = input.appUrl ?? localAppUrl(input.appPort ?? 56000);
	const trustedOrigins =
		process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? localTrustedOrigins(appUrl).join(',');
	const root = input.root ?? process.cwd();
	const privateStorageRoot =
		input.privateStorageRoot ??
		process.env.CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT ??
		path.join(root, '.local', 'private-storage');
	const databaseUrl =
		input.databaseUrl ??
		(input.postgresPort === undefined ? undefined : hostDatabaseUrl(input.postgresPort));
	const betterAuthSecret =
		process.env.BETTER_AUTH_SECRET ?? 'mementos-local-better-auth-secret-32-chars';
	const betterAuthEnabled = authMode === 'better_auth';
	const mistralEnabled = provider === 'mistral';

	return {
		APP_TARGET_MODE: 'local_real_provider',
		ENABLE_REAL_BETTER_AUTH: String(betterAuthEnabled),
		BETTER_AUTH_SECRET: betterAuthEnabled
			? betterAuthSecret
			: (process.env.BETTER_AUTH_SECRET ?? ''),
		BETTER_AUTH_URL: process.env.BETTER_AUTH_URL ?? appUrl,
		BETTER_AUTH_TRUSTED_ORIGINS: trustedOrigins,
		BETTER_AUTH_DATABASE_ADAPTER: process.env.BETTER_AUTH_DATABASE_ADAPTER ?? 'drizzle_postgres',
		...(databaseUrl === undefined ? {} : { DATABASE_URL: databaseUrl }),
		SESSION_PROCESSING_QUEUE_ADAPTER: 'postgres',
		SESSION_PROCESSING_QUEUE_MAX_ATTEMPTS: process.env.SESSION_PROCESSING_QUEUE_MAX_ATTEMPTS ?? '3',
		SESSION_PROCESSING_ALLOWANCE_ROLLING_WINDOW_SECONDS:
			process.env.SESSION_PROCESSING_ALLOWANCE_ROLLING_WINDOW_SECONDS ?? '2592000',
		SESSION_PROCESSING_USER_AUDIO_LIMIT_SECONDS:
			process.env.SESSION_PROCESSING_USER_AUDIO_LIMIT_SECONDS ?? '108000',
		SESSION_PROCESSING_DEPLOYMENT_COST_LIMIT_MINOR_UNITS:
			process.env.SESSION_PROCESSING_DEPLOYMENT_COST_LIMIT_MINOR_UNITS ?? '1000',
		SESSION_PROCESSING_ALLOWANCE_CURRENCY:
			process.env.SESSION_PROCESSING_ALLOWANCE_CURRENCY ?? 'EUR',
		SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS:
			process.env.SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS ?? '1',
		SESSION_PROCESSING_CAMPAIGN_LOG_RESERVATION_COST_MINOR_UNITS:
			process.env.SESSION_PROCESSING_CAMPAIGN_LOG_RESERVATION_COST_MINOR_UNITS ?? '1',
		CAMPAIGN_RECORD_UPLOAD_REQUEST_THROTTLE_MAX_REQUESTS:
			process.env.CAMPAIGN_RECORD_UPLOAD_REQUEST_THROTTLE_MAX_REQUESTS ?? '6',
		CAMPAIGN_RECORD_UPLOAD_REQUEST_THROTTLE_WINDOW_SECONDS:
			process.env.CAMPAIGN_RECORD_UPLOAD_REQUEST_THROTTLE_WINDOW_SECONDS ?? '60',
		SESSION_PROCESSING_QUEUE_LEASE_SECONDS:
			process.env.SESSION_PROCESSING_QUEUE_LEASE_SECONDS ?? '30',
		SESSION_PROCESSING_QUEUE_RETRY_DELAY_SECONDS:
			process.env.SESSION_PROCESSING_QUEUE_RETRY_DELAY_SECONDS ?? '60',
		SESSION_PROCESSING_WORKER_POLL_INTERVAL_MILLIS:
			process.env.SESSION_PROCESSING_WORKER_POLL_INTERVAL_MILLIS ?? '1000',
		CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER: 'private_local',
		CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT: privateStorageRoot,
		DB_MIGRATIONS_DIR:
			process.env.DB_MIGRATIONS_DIR ?? path.join(root, 'src/lib/server/db/migrations'),
		US020_APPLY_MIGRATIONS_ON_START: 'true',
		US020_CONTENT_LOGGING_DISABLED: 'true',
		ENABLE_REAL_MISTRAL_VOXTRAL: String(mistralEnabled),
		ENABLE_REAL_MISTRAL_SUMMARY: String(mistralEnabled),
		MISTRAL_API_KEY: mistralEnabled ? (process.env.MISTRAL_API_KEY ?? '') : '',
		MISTRAL_VOXTRAL_MODEL: process.env.MISTRAL_VOXTRAL_MODEL ?? 'voxtral-mini-2602',
		MISTRAL_TRANSCRIPTION_AUDIO_MINUTE_CAP:
			process.env.MISTRAL_TRANSCRIPTION_AUDIO_MINUTE_CAP ?? '3',
		MISTRAL_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR:
			process.env.MISTRAL_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR ?? '0.003',
		MISTRAL_TRANSCRIPTION_SPEND_CAP_EUR: process.env.MISTRAL_TRANSCRIPTION_SPEND_CAP_EUR ?? '0.02',
		...optionalMistralDefault('MISTRAL_TRANSCRIPTION_PROVIDER_MAX_REQUEST_SECONDS', mistralEnabled),
		...optionalMistralDefault('MISTRAL_TRANSCRIPTION_TARGET_CHUNK_SECONDS', mistralEnabled),
		...optionalMistralDefault('MISTRAL_TRANSCRIPTION_CHUNK_OVERLAP_SECONDS', mistralEnabled),
		...optionalMistralDefault('MISTRAL_TRANSCRIPTION_CHUNK_SAFETY_MARGIN_SECONDS', mistralEnabled),
		...optionalMistralDefault('MISTRAL_TRANSCRIPTION_CHUNK_CONCURRENCY', mistralEnabled),
		...optionalMistralDefault('SESSION_PROCESSING_CHUNK_AUDIO_FILTER', mistralEnabled),
		...optionalMistralDefault('SESSION_PROCESSING_CHUNK_OUTPUT_EXTENSION', mistralEnabled),
		MISTRAL_SUMMARY_MODEL: process.env.MISTRAL_SUMMARY_MODEL ?? 'mistral-small-2603',
		MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP: process.env.MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP ?? '12000',
		MISTRAL_SUMMARY_INPUT_PRICE_PER_MILLION_TOKENS_EUR:
			process.env.MISTRAL_SUMMARY_INPUT_PRICE_PER_MILLION_TOKENS_EUR ?? '0.15',
		MISTRAL_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER:
			process.env.MISTRAL_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER ?? '0.1',
		MISTRAL_SUMMARY_OUTPUT_PRICE_PER_MILLION_TOKENS_EUR:
			process.env.MISTRAL_SUMMARY_OUTPUT_PRICE_PER_MILLION_TOKENS_EUR ?? '0.6',
		MISTRAL_SUMMARY_SPEND_CAP_EUR: process.env.MISTRAL_SUMMARY_SPEND_CAP_EUR ?? '0.05',
		BODY_SIZE_LIMIT: 'Infinity',
		ORIGIN: appUrl
	};
}

/**
 * @param {ComposeRuntimeEnvInput} input
 * @returns {Record<string, string>}
 */
export function composeRuntimeEnv(input) {
	const provider = input.provider ?? 'fake';
	assertProviderMode(provider);

	const appPort = String(input.appPort ?? process.env.MEMENTOS_APP_PORT ?? '56003');
	const postgresPort = String(input.postgresPort ?? process.env.MEMENTOS_POSTGRES_PORT ?? '56032');
	const appUrl = new URL(
		input.appUrl ?? process.env.MEMENTOS_PUBLIC_URL ?? `http://localhost:${appPort}`
	).origin;
	const runtime = localRuntimeEnv({
		provider,
		authMode: input.authMode ?? 'better_auth',
		appUrl,
		databaseUrl: containerDatabaseUrl(),
		privateStorageRoot: '/var/lib/mementos/private-storage',
		root: input.root
	});

	return {
		...runtime,
		MEMENTOS_APP_PORT: appPort,
		MEMENTOS_POSTGRES_PORT: postgresPort,
		BETTER_AUTH_URL: appUrl,
		BETTER_AUTH_TRUSTED_ORIGINS: canonicalTrustedOrigins(
			runtime.BETTER_AUTH_TRUSTED_ORIGINS,
			appUrl
		)
	};
}

/**
 * @param {string} configuredOrigins
 * @param {string} appUrl
 * @returns {string}
 */
function canonicalTrustedOrigins(configuredOrigins, appUrl) {
	return [
		...new Set([
			new URL(appUrl).origin,
			...configuredOrigins
				.split(',')
				.map((origin) => origin.trim())
				.filter(Boolean)
		])
	].join(',');
}

/**
 * @param {string | undefined} value
 * @returns {boolean}
 */
function empty(value) {
	return value === undefined || value.trim() === '';
}

/**
 * @param {MistralLocalDefaultKey} variable
 * @param {boolean} mistralEnabled
 * @returns {Record<string, string>}
 */
function optionalMistralDefault(variable, mistralEnabled) {
	const value =
		process.env[variable] ?? (mistralEnabled ? mistralLocalDefaults[variable] : undefined);
	return value === undefined ? {} : { [variable]: value };
}

/**
 * @param {string} appUrl
 * @returns {string[]}
 */
function localTrustedOrigins(appUrl) {
	const url = new URL(appUrl);
	const port = url.port;
	const origins = new Set([url.origin]);

	if (port !== '') {
		origins.add(`http://localhost:${port}`);
		origins.add(`http://127.0.0.1:${port}`);

		for (const entries of Object.values(networkInterfaces())) {
			for (const entry of entries ?? []) {
				if (entry.family === 'IPv4' && !entry.internal) {
					origins.add(`http://${entry.address}:${port}`);
				}
			}
		}
	}

	return [...origins];
}
