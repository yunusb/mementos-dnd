import { describe, expect, it } from 'vitest';

import { createCampaignRecordUploadRuntime } from '$lib/server/modules/campaign-record/wiring';

const requiredAllowanceValues = {
	SESSION_PROCESSING_ALLOWANCE_ROLLING_WINDOW_SECONDS: '2592000',
	SESSION_PROCESSING_USER_AUDIO_LIMIT_SECONDS: '108000',
	SESSION_PROCESSING_DEPLOYMENT_COST_LIMIT_MINOR_UNITS: '1000',
	SESSION_PROCESSING_ALLOWANCE_CURRENCY: 'EUR',
	SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS: '1'
} as const;

describe('US024 Postgres processing-allowance runtime configuration', () => {
	it.each(Object.keys(requiredAllowanceValues))(
		'fails closed before opening the database when %s is absent',
		(variable) => {
			const env: Record<string, string> = {
				APP_TARGET_MODE: 'fake_local',
				DATABASE_URL: 'postgres://unused:unused@127.0.0.1:1/unused',
				SESSION_PROCESSING_QUEUE_ADAPTER: 'postgres',
				CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER: 'private_local',
				CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT: '/tmp/mementos-unused-runtime-config',
				...requiredAllowanceValues
			};
			delete env[variable];

			expect(() => createCampaignRecordUploadRuntime({ env })).toThrow(
				`${variable} is required for Postgres-backed processing allowance.`
			);
		}
	);

	it.each([
		['SESSION_PROCESSING_ALLOWANCE_ROLLING_WINDOW_SECONDS', '0'],
		['SESSION_PROCESSING_USER_AUDIO_LIMIT_SECONDS', '-1'],
		['SESSION_PROCESSING_DEPLOYMENT_COST_LIMIT_MINOR_UNITS', '-1'],
		['SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS', '-1']
	])('rejects invalid bounded integer %s=%s', (variable, value) => {
		expect(() =>
			createCampaignRecordUploadRuntime({
				env: {
					APP_TARGET_MODE: 'fake_local',
					DATABASE_URL: 'postgres://unused:unused@127.0.0.1:1/unused',
					SESSION_PROCESSING_QUEUE_ADAPTER: 'postgres',
					CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER: 'private_local',
					CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT: '/tmp/mementos-unused-runtime-config',
					...requiredAllowanceValues,
					[variable]: value
				}
			})
		).toThrow(variable);
	});
});
