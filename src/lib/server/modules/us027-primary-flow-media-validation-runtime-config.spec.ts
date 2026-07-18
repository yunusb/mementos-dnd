import { describe, expect, it } from 'vitest';

import { createCampaignRecordUploadRuntime } from '$lib/server/modules/campaign-record/wiring';

const requiredPostgresValues = {
	APP_TARGET_MODE: 'local_real_provider',
	DATABASE_URL: 'postgres://unused:unused@127.0.0.1:1/unused',
	SESSION_PROCESSING_QUEUE_ADAPTER: 'postgres',
	SESSION_PROCESSING_QUEUE_MAX_ATTEMPTS: '1',
	SESSION_PROCESSING_ALLOWANCE_ROLLING_WINDOW_SECONDS: '2592000',
	SESSION_PROCESSING_USER_AUDIO_LIMIT_SECONDS: '108000',
	SESSION_PROCESSING_DEPLOYMENT_COST_LIMIT_MINOR_UNITS: '1000',
	SESSION_PROCESSING_ALLOWANCE_CURRENCY: 'EUR',
	SESSION_PROCESSING_TRANSCRIPTION_RESERVATION_COST_MINOR_UNITS: '1',
	CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER: 'private_local',
	CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT: '/tmp/mementos-unused-us027-runtime-config'
} as const;

describe('US027 primary-flow media-validation runtime configuration', () => {
	it.each(['0', '-1', '1.5', 'unsafe'])(
		'rejects invalid verified fake-media duration %s before opening the database',
		(value) => {
			expect(() =>
				createCampaignRecordUploadRuntime({
					env: {
						...requiredPostgresValues,
						CAMPAIGN_RECORD_FAKE_MEDIA_DURATION_SECONDS: value
					}
				})
			).toThrow('CAMPAIGN_RECORD_FAKE_MEDIA_DURATION_SECONDS must be a positive integer.');
		}
	);
});
