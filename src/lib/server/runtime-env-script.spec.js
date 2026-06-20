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
	'MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP'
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
			MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP: '12000'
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
			MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP: '12000'
		});
	});
});
