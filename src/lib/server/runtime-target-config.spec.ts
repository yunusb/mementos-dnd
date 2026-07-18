import { describe, expect, it } from 'vitest';

import { parseRuntimeTargetConfig } from './runtime-target-config';

describe('US-020 runtime target configuration gates', () => {
	it('uses fake/local defaults and does not enable real providers from secret presence alone', () => {
		const result = parseRuntimeTargetConfig({
			MISTRAL_API_KEY: 'placeholder-mistral-key',
			BETTER_AUTH_SECRET: 'placeholder-better-auth-secret'
		});

		expect(result.ok).toBe(true);
		if (!result.ok) {
			throw new Error('expected fake/local config to parse');
		}

		expect(result.config.mode).toBe('fake_local');
		expect(result.config.auth.provider).toBe('fake_local');
		expect(result.config.transcription.provider).toBe('fake_local');
		expect(result.config.summary.provider).toBe('fake_local');
		expect(result.config.queue.adapter).toBe('fake_local');
		expect(result.config.storage.adapter).toBe('fake_local');
		expect(result.config.ignoredSecretsPresent).toEqual(['MISTRAL_API_KEY', 'BETTER_AUTH_SECRET']);
		expect(JSON.stringify(result.config)).not.toContain('placeholder-mistral-key');
		expect(JSON.stringify(result.config)).not.toContain('placeholder-better-auth-secret');
	});

	it('rejects real provider flags unless local real-provider mode is explicit', () => {
		const result = parseRuntimeTargetConfig({
			ENABLE_REAL_MISTRAL_VOXTRAL: 'true'
		});

		expect(result.ok).toBe(false);
		if (result.ok) {
			throw new Error('expected config to fail closed');
		}

		expect(result.errors).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					code: 'real_gate_requires_local_real_provider_mode',
					variable: 'ENABLE_REAL_MISTRAL_VOXTRAL'
				})
			])
		);
	});

	it('rejects local real-provider Mistral gates when required secrets or caps are missing', () => {
		const result = parseRuntimeTargetConfig({
			APP_TARGET_MODE: 'local_real_provider',
			ENABLE_REAL_MISTRAL_VOXTRAL: 'true',
			ENABLE_REAL_MISTRAL_SUMMARY: 'true',
			MISTRAL_SUMMARY_MODEL: 'mistral-small-2603'
		});

		expect(result.ok).toBe(false);
		if (result.ok) {
			throw new Error('expected config to fail closed');
		}

		expect(result.errors).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ code: 'missing_required_secret', variable: 'MISTRAL_API_KEY' }),
				expect.objectContaining({
					code: 'missing_required_value',
					variable: 'MISTRAL_VOXTRAL_MODEL'
				}),
				expect.objectContaining({
					code: 'missing_required_value',
					variable: 'MISTRAL_TRANSCRIPTION_AUDIO_MINUTE_CAP'
				}),
				expect.objectContaining({
					code: 'missing_required_value',
					variable: 'MISTRAL_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR'
				}),
				expect.objectContaining({
					code: 'missing_required_value',
					variable: 'MISTRAL_TRANSCRIPTION_SPEND_CAP_EUR'
				}),
				expect.objectContaining({
					code: 'missing_required_value',
					variable: 'MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP'
				}),
				expect.objectContaining({
					code: 'missing_required_value',
					variable: 'MISTRAL_SUMMARY_INPUT_PRICE_PER_MILLION_TOKENS_EUR'
				}),
				expect.objectContaining({
					code: 'missing_required_value',
					variable: 'MISTRAL_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER'
				}),
				expect.objectContaining({
					code: 'missing_required_value',
					variable: 'MISTRAL_SUMMARY_OUTPUT_PRICE_PER_MILLION_TOKENS_EUR'
				}),
				expect.objectContaining({
					code: 'missing_required_value',
					variable: 'MISTRAL_SUMMARY_SPEND_CAP_EUR'
				})
			])
		);
	});

	it('accepts explicit cost-capped Mistral gates without returning secret values', () => {
		const result = parseRuntimeTargetConfig({
			APP_TARGET_MODE: 'local_real_provider',
			ENABLE_REAL_MISTRAL_VOXTRAL: 'true',
			ENABLE_REAL_MISTRAL_SUMMARY: 'true',
			MISTRAL_API_KEY: 'placeholder-mistral-key',
			MISTRAL_VOXTRAL_MODEL: 'voxtral-mini-latest',
			MISTRAL_TRANSCRIPTION_AUDIO_MINUTE_CAP: '30',
			MISTRAL_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR: '0.003',
			MISTRAL_TRANSCRIPTION_SPEND_CAP_EUR: '2',
			MISTRAL_SUMMARY_MODEL: 'mistral-small-2603',
			MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP: '12000',
			MISTRAL_SUMMARY_INPUT_PRICE_PER_MILLION_TOKENS_EUR: '0.15',
			MISTRAL_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER: '0.1',
			MISTRAL_SUMMARY_OUTPUT_PRICE_PER_MILLION_TOKENS_EUR: '0.6',
			MISTRAL_SUMMARY_SPEND_CAP_EUR: '2'
		});

		expect(result.ok).toBe(true);
		if (!result.ok) {
			throw new Error('expected config to parse');
		}

		expect(result.config.mode).toBe('local_real_provider');
		expect(result.config.transcription).toMatchObject({
			provider: 'mistral_voxtral',
			model: 'voxtral-mini-latest',
			audioMinuteCap: 30,
			pricePerAudioMinuteEur: 0.003,
			spendCapEur: 2,
			apiKeyPresent: true
		});
		expect(result.config.summary).toMatchObject({
			provider: 'mistral',
			model: 'mistral-small-2603',
			outputTokenCap: 12000,
			inputPricePerMillionTokensEur: 0.15,
			cachedInputPriceMultiplier: 0.1,
			outputPricePerMillionTokensEur: 0.6,
			spendCapEur: 2,
			apiKeyPresent: true
		});
		expect(JSON.stringify(result.config)).not.toContain('placeholder-mistral-key');
	});

	it('requires explicit Better Auth gate values without returning secret values', () => {
		const missingValues = parseRuntimeTargetConfig({
			APP_TARGET_MODE: 'local_real_provider',
			ENABLE_REAL_BETTER_AUTH: 'true'
		});

		expect(missingValues.ok).toBe(false);
		if (missingValues.ok) {
			throw new Error('expected Better Auth config to fail closed');
		}
		expect(missingValues.errors).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					code: 'missing_required_secret',
					variable: 'BETTER_AUTH_SECRET'
				}),
				expect.objectContaining({ code: 'missing_required_value', variable: 'BETTER_AUTH_URL' }),
				expect.objectContaining({
					code: 'missing_required_value',
					variable: 'BETTER_AUTH_DATABASE_ADAPTER'
				})
			])
		);

		const invalidValues = parseRuntimeTargetConfig({
			APP_TARGET_MODE: 'local_real_provider',
			ENABLE_REAL_BETTER_AUTH: 'true',
			BETTER_AUTH_SECRET: 'placeholder-better-auth-secret',
			BETTER_AUTH_URL: 'not-a-url',
			BETTER_AUTH_DATABASE_ADAPTER: 'sqlite'
		});

		expect(invalidValues.ok).toBe(false);
		if (invalidValues.ok) {
			throw new Error('expected Better Auth invalid config to fail closed');
		}
		expect(invalidValues.errors).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ code: 'invalid_better_auth_url', variable: 'BETTER_AUTH_URL' }),
				expect.objectContaining({
					code: 'invalid_auth_database_adapter',
					variable: 'BETTER_AUTH_DATABASE_ADAPTER'
				})
			])
		);

		const result = parseRuntimeTargetConfig({
			APP_TARGET_MODE: 'local_real_provider',
			ENABLE_REAL_BETTER_AUTH: 'true',
			BETTER_AUTH_SECRET: 'placeholder-better-auth-secret',
			BETTER_AUTH_URL: 'http://localhost:56000',
			BETTER_AUTH_DATABASE_ADAPTER: 'drizzle_postgres'
		});

		expect(result.ok).toBe(true);
		if (!result.ok) {
			throw new Error('expected Better Auth config to parse');
		}

		expect(result.config.auth).toEqual({
			provider: 'better_auth',
			secretPresent: true,
			urlPresent: true,
			databaseAdapter: 'drizzle_postgres'
		});
		expect(JSON.stringify(result.config)).not.toContain('placeholder-better-auth-secret');
	});

	it('rejects real fixture execution until consent, private storage, worker, queue, and caps are explicit', () => {
		const result = parseRuntimeTargetConfig({
			APP_TARGET_MODE: 'local_real_provider',
			ENABLE_REAL_SESSION_FIXTURE: 'true',
			SESSION_PROCESSING_QUEUE_ADAPTER: 'fake_local',
			CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER: 'fake_local'
		});

		expect(result.ok).toBe(false);
		if (result.ok) {
			throw new Error('expected config to fail closed');
		}

		expect(result.errors).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ variable: 'US020_FIXTURE_CONSENT_CONFIRMED' }),
				expect.objectContaining({ variable: 'US020_FIXTURE_HANDLING_ACKNOWLEDGED' }),
				expect.objectContaining({ variable: 'US020_FIXTURE_ID' }),
				expect.objectContaining({ variable: 'US020_FIXTURE_LOCAL_PATH' }),
				expect.objectContaining({ variable: 'US020_FIXTURE_MAX_AUDIO_MINUTES' }),
				expect.objectContaining({ variable: 'US020_FIXTURE_MAX_SPEND_EUR' }),
				expect.objectContaining({ variable: 'SESSION_PROCESSING_WORKER_ENABLED' }),
				expect.objectContaining({ variable: 'SESSION_PROCESSING_QUEUE_ADAPTER' }),
				expect.objectContaining({ variable: 'CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER' })
			])
		);
	});

	it('accepts a real fixture gate only with consent, caps, worker, postgres queue, and private storage', () => {
		const result = parseRuntimeTargetConfig({
			APP_TARGET_MODE: 'local_real_provider',
			ENABLE_REAL_MISTRAL_VOXTRAL: 'true',
			ENABLE_REAL_MISTRAL_SUMMARY: 'true',
			MISTRAL_API_KEY: 'placeholder-mistral-key',
			MISTRAL_VOXTRAL_MODEL: 'voxtral-mini-latest',
			MISTRAL_TRANSCRIPTION_AUDIO_MINUTE_CAP: '30',
			MISTRAL_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR: '0.003',
			MISTRAL_TRANSCRIPTION_SPEND_CAP_EUR: '2',
			MISTRAL_SUMMARY_MODEL: 'mistral-small-2603',
			MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP: '12000',
			MISTRAL_SUMMARY_INPUT_PRICE_PER_MILLION_TOKENS_EUR: '0.15',
			MISTRAL_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER: '0.1',
			MISTRAL_SUMMARY_OUTPUT_PRICE_PER_MILLION_TOKENS_EUR: '0.6',
			MISTRAL_SUMMARY_SPEND_CAP_EUR: '2',
			ENABLE_REAL_SESSION_FIXTURE: 'true',
			US020_FIXTURE_CONSENT_CONFIRMED: 'true',
			US020_FIXTURE_HANDLING_ACKNOWLEDGED: 'true',
			US020_FIXTURE_ID: 'us020-real-excerpt-001',
			US020_FIXTURE_LOCAL_PATH: 'test-results/us020-private/excerpt.m4a',
			US020_FIXTURE_MAX_AUDIO_MINUTES: '20',
			US020_FIXTURE_MAX_SPEND_EUR: '2',
			SESSION_PROCESSING_WORKER_ENABLED: 'true',
			SESSION_PROCESSING_QUEUE_ADAPTER: 'postgres',
			CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER: 'private_local',
			US020_CONTENT_LOGGING_DISABLED: 'true'
		});

		expect(result.ok).toBe(true);
		if (!result.ok) {
			throw new Error('expected config to parse');
		}

		expect(result.config.fixture).toMatchObject({
			enabled: true,
			fixtureId: 'us020-real-excerpt-001',
			localPath: 'test-results/us020-private/excerpt.m4a',
			maxAudioMinutes: 20,
			maxSpendEur: 2
		});
		expect(result.config.worker.enabled).toBe(true);
		expect(result.config.queue.adapter).toBe('postgres');
		expect(result.config.storage.adapter).toBe('private_local');
		expect(JSON.stringify(result.config)).not.toContain('placeholder-mistral-key');
	});

	it('accepts explicit Mistral chunk policy for bounded real-provider fixture validation', () => {
		const result = parseRuntimeTargetConfig({
			APP_TARGET_MODE: 'local_real_provider',
			ENABLE_REAL_MISTRAL_VOXTRAL: 'true',
			MISTRAL_API_KEY: 'placeholder-mistral-key',
			MISTRAL_VOXTRAL_MODEL: 'voxtral-mini-latest',
			MISTRAL_TRANSCRIPTION_AUDIO_MINUTE_CAP: '3',
			MISTRAL_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR: '0.003',
			MISTRAL_TRANSCRIPTION_SPEND_CAP_EUR: '2',
			MISTRAL_TRANSCRIPTION_TARGET_CHUNK_SECONDS: '60',
			MISTRAL_TRANSCRIPTION_CHUNK_OVERLAP_SECONDS: '5',
			MISTRAL_TRANSCRIPTION_CHUNK_SAFETY_MARGIN_SECONDS: '0',
			MISTRAL_TRANSCRIPTION_CHUNK_CONCURRENCY: '1'
		});

		expect(result.ok).toBe(true);
		if (!result.ok) {
			throw new Error('expected config to parse');
		}

		expect(result.config.transcription).toMatchObject({
			provider: 'mistral_voxtral',
			chunkPolicy: {
				targetChunkDurationSeconds: 60,
				overlapSeconds: 5,
				safetyMarginSeconds: 0,
				concurrency: 1
			}
		});
		expect(JSON.stringify(result.config)).not.toContain('placeholder-mistral-key');
	});

	it('keeps Hetzner as an explicit non-executable deployment placeholder for now', () => {
		expect(parseRuntimeTargetConfig({ APP_TARGET_MODE: 'hetzner' })).toEqual({
			ok: true,
			config: expect.objectContaining({
				mode: 'hetzner',
				execution: 'deployment_target_placeholder'
			})
		});
	});

	it('rejects deferred Cloudflare target plumbing until a future deployment target task adds it', () => {
		const cloudflareResult = parseRuntimeTargetConfig({
			APP_TARGET_MODE: 'cloudflare'
		});

		expect(cloudflareResult.ok).toBe(false);
		if (cloudflareResult.ok) {
			throw new Error('expected deferred cloud target to fail closed');
		}
		expect(cloudflareResult.errors).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					code: 'invalid_target_mode',
					variable: 'APP_TARGET_MODE'
				})
			])
		);

		const r2Result = parseRuntimeTargetConfig({
			CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER: 'r2'
		});

		expect(r2Result.ok).toBe(false);
		if (r2Result.ok) {
			throw new Error('expected deferred R2 adapter to fail closed');
		}
		expect(r2Result.errors).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					code: 'invalid_storage_adapter',
					variable: 'CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER'
				})
			])
		);
	});
});
