import { describe, expect, it } from 'vitest';

import { createCampaignRecordUploadRuntime } from '$lib/server/modules/campaign-record/wiring';

const requiredPostgresValues = {
	APP_TARGET_MODE: 'fake_local',
	DATABASE_URL: 'postgres://unused:unused@127.0.0.1:1/unused',
	SESSION_PROCESSING_QUEUE_ADAPTER: 'postgres',
	CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER: 'private_local',
	CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT: '/tmp/mementos-unused-runtime-config',
	SESSION_PROCESSING_ALLOWANCE_ROLLING_WINDOW_SECONDS: '2592000',
	SESSION_PROCESSING_USER_AUDIO_LIMIT_SECONDS: '108000',
	SESSION_PROCESSING_DEPLOYMENT_COST_LIMIT_MINOR_UNITS: '1000',
	SESSION_PROCESSING_ALLOWANCE_CURRENCY: 'EUR',
	SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS: '1'
} as const;

describe('US023 upload request throttle runtime configuration', () => {
	it.each([
		['CAMPAIGN_RECORD_UPLOAD_REQUEST_THROTTLE_MAX_REQUESTS', '0'],
		['CAMPAIGN_RECORD_UPLOAD_REQUEST_THROTTLE_WINDOW_SECONDS', '-1'],
		['CAMPAIGN_RECORD_UPLOAD_REQUEST_THROTTLE_MAX_REQUESTS', '1.5'],
		['CAMPAIGN_RECORD_UPLOAD_REQUEST_THROTTLE_WINDOW_SECONDS', 'unsafe']
	])(
		'rejects invalid positive-integer policy %s=%s before opening the database',
		(variable, value) => {
			expect(() =>
				createCampaignRecordUploadRuntime({
					env: {
						...requiredPostgresValues,
						[variable]: value
					}
				})
			).toThrow(`${variable} must be a positive integer.`);
		}
	);
});
