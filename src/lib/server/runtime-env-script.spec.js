import { afterEach, describe, expect, it } from 'vitest';

import { composeRuntimeEnv, localRuntimeEnv } from '../../../scripts/runtime-env.mjs';

const managedKeys = [
	'MISTRAL_API_KEY',
	'MISTRAL_TRANSCRIPTION_PROVIDER_MAX_REQUEST_SECONDS',
	'MISTRAL_TRANSCRIPTION_TARGET_CHUNK_SECONDS',
	'MISTRAL_TRANSCRIPTION_CHUNK_OVERLAP_SECONDS',
	'MISTRAL_TRANSCRIPTION_CHUNK_SAFETY_MARGIN_SECONDS',
	'MISTRAL_TRANSCRIPTION_CHUNK_CONCURRENCY',
	'SESSION_PROCESSING_CHUNK_AUDIO_FILTER',
	'MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP',
	'MISTRAL_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER',
	'SESSION_PROCESSING_ALLOWANCE_ROLLING_WINDOW_SECONDS',
	'SESSION_PROCESSING_USER_AUDIO_LIMIT_SECONDS',
	'SESSION_PROCESSING_DEPLOYMENT_COST_LIMIT_MINOR_UNITS',
	'SESSION_PROCESSING_ALLOWANCE_CURRENCY',
	'SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS',
	'SESSION_PROCESSING_CAMPAIGN_LOG_RESERVATION_COST_MINOR_UNITS',
	'CAMPAIGN_RECORD_UPLOAD_REQUEST_THROTTLE_MAX_REQUESTS',
	'CAMPAIGN_RECORD_UPLOAD_REQUEST_THROTTLE_WINDOW_SECONDS',
	'MEMENTOS_PUBLIC_URL',
	'BETTER_AUTH_URL',
	'BETTER_AUTH_TRUSTED_ORIGINS'
];

const savedEnvironment = new Map();

for (const key of managedKeys) {
	savedEnvironment.set(key, process.env[key]);
}

afterEach(() => {
	for (const key of managedKeys) {
		const value = savedEnvironment.get(key);
		if (value === undefined) {
			delete process.env[key];
		} else {
			process.env[key] = value;
		}
	}
});

describe('local stack runtime env helper', () => {
	it('defaults Mistral local runtime to provider-safe chunking and normalization', () => {
		for (const key of managedKeys) {
			delete process.env[key];
		}
		process.env.MISTRAL_API_KEY = 'placeholder-mistral-key';

		const env = localRuntimeEnv({
			provider: 'mistral',
			appUrl: 'http://127.0.0.1:56000',
			root: process.cwd()
		});
		const composeEnv = composeRuntimeEnv({
			provider: 'mistral',
			appPort: 56003,
			postgresPort: 56032,
			root: process.cwd()
		});

		expect(env).toMatchObject({
			ENABLE_REAL_MISTRAL_VOXTRAL: 'true',
			ENABLE_REAL_MISTRAL_SUMMARY: 'true',
			MISTRAL_TRANSCRIPTION_PROVIDER_MAX_REQUEST_SECONDS: '60',
			MISTRAL_TRANSCRIPTION_TARGET_CHUNK_SECONDS: '60',
			MISTRAL_TRANSCRIPTION_CHUNK_OVERLAP_SECONDS: '5',
			MISTRAL_TRANSCRIPTION_CHUNK_SAFETY_MARGIN_SECONDS: '0',
			MISTRAL_TRANSCRIPTION_CHUNK_CONCURRENCY: '1',
			SESSION_PROCESSING_CHUNK_AUDIO_FILTER: 'loudnorm=I=-18:LRA=11:TP=-1.5',
			MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP: '12000',
			MISTRAL_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER: '0.1',
			SESSION_PROCESSING_ALLOWANCE_ROLLING_WINDOW_SECONDS: '2592000',
			SESSION_PROCESSING_USER_AUDIO_LIMIT_SECONDS: '108000',
			SESSION_PROCESSING_DEPLOYMENT_COST_LIMIT_MINOR_UNITS: '1000',
			SESSION_PROCESSING_ALLOWANCE_CURRENCY: 'EUR',
			SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS: '1',
			SESSION_PROCESSING_CAMPAIGN_LOG_RESERVATION_COST_MINOR_UNITS: '1',
			CAMPAIGN_RECORD_UPLOAD_REQUEST_THROTTLE_MAX_REQUESTS: '6',
			CAMPAIGN_RECORD_UPLOAD_REQUEST_THROTTLE_WINDOW_SECONDS: '60'
		});
		expect(composeEnv).toMatchObject({
			ENABLE_REAL_MISTRAL_VOXTRAL: 'true',
			ENABLE_REAL_MISTRAL_SUMMARY: 'true',
			MISTRAL_TRANSCRIPTION_PROVIDER_MAX_REQUEST_SECONDS: '60',
			MISTRAL_TRANSCRIPTION_TARGET_CHUNK_SECONDS: '60',
			MISTRAL_TRANSCRIPTION_CHUNK_OVERLAP_SECONDS: '5',
			MISTRAL_TRANSCRIPTION_CHUNK_SAFETY_MARGIN_SECONDS: '0',
			MISTRAL_TRANSCRIPTION_CHUNK_CONCURRENCY: '1',
			SESSION_PROCESSING_CHUNK_AUDIO_FILTER: 'loudnorm=I=-18:LRA=11:TP=-1.5',
			MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP: '12000',
			MISTRAL_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER: '0.1',
			SESSION_PROCESSING_ALLOWANCE_ROLLING_WINDOW_SECONDS: '2592000',
			SESSION_PROCESSING_USER_AUDIO_LIMIT_SECONDS: '108000',
			SESSION_PROCESSING_DEPLOYMENT_COST_LIMIT_MINOR_UNITS: '1000',
			SESSION_PROCESSING_ALLOWANCE_CURRENCY: 'EUR',
			SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS: '1',
			SESSION_PROCESSING_CAMPAIGN_LOG_RESERVATION_COST_MINOR_UNITS: '1',
			CAMPAIGN_RECORD_UPLOAD_REQUEST_THROTTLE_MAX_REQUESTS: '6',
			CAMPAIGN_RECORD_UPLOAD_REQUEST_THROTTLE_WINDOW_SECONDS: '60'
		});
	});

	it('uses the configured public URL as the canonical Compose origin', () => {
		delete process.env.BETTER_AUTH_URL;
		delete process.env.BETTER_AUTH_TRUSTED_ORIGINS;
		process.env.MEMENTOS_PUBLIC_URL = 'http://192.0.2.10:56003';

		const env = composeRuntimeEnv({
			provider: 'fake',
			appPort: 56003,
			postgresPort: 56032,
			root: process.cwd()
		});

		expect(env).toMatchObject({
			ORIGIN: 'http://192.0.2.10:56003',
			BETTER_AUTH_URL: 'http://192.0.2.10:56003'
		});
		expect(env.BETTER_AUTH_TRUSTED_ORIGINS.split(',')).toContain('http://192.0.2.10:56003');
	});

	it('keeps the canonical Compose origin aligned when stale auth URLs are present', () => {
		process.env.BETTER_AUTH_URL = 'http://localhost:56003';
		process.env.BETTER_AUTH_TRUSTED_ORIGINS = 'http://localhost:56003';

		const env = composeRuntimeEnv({
			provider: 'fake',
			appPort: 56003,
			postgresPort: 56032,
			appUrl: 'http://192.0.2.10:56003/',
			root: process.cwd()
		});

		expect(env).toMatchObject({
			ORIGIN: 'http://192.0.2.10:56003',
			BETTER_AUTH_URL: 'http://192.0.2.10:56003'
		});
		expect(env.BETTER_AUTH_TRUSTED_ORIGINS.split(',')).toEqual(
			expect.arrayContaining(['http://192.0.2.10:56003', 'http://localhost:56003'])
		);
	});
});
