import { describe, expect, it } from 'vitest';

import {
	resolveUs027WorkerPipelineGate,
	us027ComposeCleanupContract
} from '../../../scripts/us027-worker-pipeline-gate.mjs';

describe('US027-T002 paid worker-pipeline gate', () => {
	it('skips unless both execution switches are affirmative', () => {
		expect(resolveUs027WorkerPipelineGate({})).toStrictEqual({ status: 'skipped' });
		expect(
			resolveUs027WorkerPipelineGate({ US027_RUN_REAL_PROVIDER_WORKER_PIPELINE: 'true' })
		).toStrictEqual({ status: 'skipped' });
	});

	it('rejects a paid run that would exceed the cumulative authorization before dispatch', () => {
		expect(() =>
			resolveUs027WorkerPipelineGate(
				authorizedEnvironment({
					US027_PROVIDER_CUMULATIVE_CAP_EUR: '0.02',
					US027_PROVIDER_ALREADY_SPENT_EUR: '0.01',
					MISTRAL_TRANSCRIPTION_SPEND_CAP_EUR: '0.007',
					MISTRAL_SUMMARY_SPEND_CAP_EUR: '0.01'
				})
			)
		).toThrow('cumulative provider cap would be exceeded before dispatch');
	});

	it('accepts only a fully authorized metadata-only local pipeline envelope', () => {
		expect(resolveUs027WorkerPipelineGate(authorizedEnvironment())).toStrictEqual({
			status: 'authorized',
			authorizationId: 'user-authorization-reference',
			alreadySpentEur: 0,
			cumulativeCapEur: 0.02,
			plannedEnvelopeEur: 0.02,
			fixtureDurationSeconds: 120,
			fixturePath: 'private-fixture.m4a'
		});
	});

	it('removes and verifies project-scoped images with the isolated runtime resources', () => {
		expect(us027ComposeCleanupContract('mementos-us027-t002-123')).toStrictEqual({
			downArguments: ['down', '--volumes', '--remove-orphans', '--rmi', 'local'],
			imageNames: ['mementos-us027-t002-123-app:latest', 'mementos-us027-t002-123-worker:latest']
		});
	});
});

function authorizedEnvironment(overrides = {}) {
	return {
		US027_RUN_REAL_PROVIDER_WORKER_PIPELINE: 'true',
		US027_PROVIDER_EXECUTION_AUTHORIZED: 'true',
		US027_PROVIDER_AUTHORIZATION_ID: 'user-authorization-reference',
		US027_PROVIDER_CUMULATIVE_CAP_EUR: '0.02',
		US027_PROVIDER_ALREADY_SPENT_EUR: '0',
		US027_FIXTURE_LOCAL_PATH: 'private-fixture.m4a',
		US027_FIXTURE_DURATION_SECONDS: '120',
		US027_FIXTURE_CONSENT_CONFIRMED: 'true',
		US027_FIXTURE_HANDLING_ACKNOWLEDGED: 'true',
		US027_CONTENT_LOGGING_DISABLED: 'true',
		APP_TARGET_MODE: 'local_real_provider',
		ENABLE_REAL_MISTRAL_VOXTRAL: 'true',
		ENABLE_REAL_MISTRAL_SUMMARY: 'true',
		MISTRAL_API_KEY: 'placeholder-test-key',
		MISTRAL_TRANSCRIPTION_SPEND_CAP_EUR: '0.007',
		MISTRAL_SUMMARY_SPEND_CAP_EUR: '0.01',
		...overrides
	};
}
