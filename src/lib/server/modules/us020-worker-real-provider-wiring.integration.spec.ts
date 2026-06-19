import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';

import * as schema from '$lib/server/db/schema';
import { parseRuntimeTargetConfig } from '$lib/server/runtime-target-config';
import { createLocalContainerQueueWorker } from '$lib/server/modules/session-processing/worker-runtime';

describe('US-020 local worker real-provider wiring', () => {
	it('composes real summary generation with a Campaign Record transcript reader', () => {
		const parsed = parseRuntimeTargetConfig({
			APP_TARGET_MODE: 'local_real_provider',
			ENABLE_REAL_MISTRAL_SUMMARY: 'true',
			MISTRAL_API_KEY: 'placeholder-mistral-key',
			MISTRAL_SUMMARY_MODEL: 'mistral-small-2603',
			MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP: '12000',
			MISTRAL_SUMMARY_INPUT_PRICE_PER_MILLION_TOKENS_EUR: '0.15',
			MISTRAL_SUMMARY_OUTPUT_PRICE_PER_MILLION_TOKENS_EUR: '0.6',
			MISTRAL_SUMMARY_SPEND_CAP_EUR: '2',
			SESSION_PROCESSING_WORKER_ENABLED: 'true',
			SESSION_PROCESSING_QUEUE_ADAPTER: 'postgres',
			CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER: 'private_local',
			US020_CONTENT_LOGGING_DISABLED: 'true'
		});
		if (!parsed.ok) {
			throw new Error('expected runtime config to parse');
		}

		const db = drizzle(new PGlite(), { schema });
		const worker = createLocalContainerQueueWorker({
			db,
			config: parsed.config,
			env: { MISTRAL_API_KEY: 'placeholder-mistral-key' },
			workerId: 'worker-real-summary-wiring'
		});

		expect(worker).toHaveProperty('runOnce');
		expect(JSON.stringify(parsed.config)).not.toContain('placeholder-mistral-key');
	});
});
