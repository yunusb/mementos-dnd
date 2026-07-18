import { describe, expect, it } from 'vitest';

import { resolveUs027PrimaryFlowGate } from '../../../scripts/us027-primary-flow-gate.mjs';

describe('US027-T003 paid primary-flow gate', () => {
	it('skips unless both execution switches are affirmative', () => {
		expect(resolveUs027PrimaryFlowGate({})).toStrictEqual({ status: 'skipped' });
		expect(
			resolveUs027PrimaryFlowGate({ US027_RUN_REAL_PROVIDER_PRIMARY_FLOW: 'true' })
		).toStrictEqual({ status: 'skipped' });
	});

	it('rejects dispatch when provider envelopes exceed the task authorization', () => {
		expect(() =>
			resolveUs027PrimaryFlowGate(
				authorizedEnvironment({ US027_PROVIDER_ALREADY_SPENT_EUR: '0.01' })
			)
		).toThrow('cumulative provider cap would be exceeded before dispatch');
	});

	it('accepts one metadata-only real-provider browser envelope', () => {
		expect(resolveUs027PrimaryFlowGate(authorizedEnvironment())).toStrictEqual({
			status: 'authorized',
			authorizationId: 'm002-standing-reference',
			alreadySpentEur: 0,
			cumulativeCapEur: 0.02,
			plannedEnvelopeEur: 0.02,
			fixtureDurationSeconds: 120,
			fixturePath: 'private-fixture.m4a'
		});
	});
});

function authorizedEnvironment(overrides = {}) {
	return {
		US027_RUN_REAL_PROVIDER_PRIMARY_FLOW: 'true',
		US027_PROVIDER_EXECUTION_AUTHORIZED: 'true',
		US027_PROVIDER_AUTHORIZATION_ID: 'm002-standing-reference',
		US027_PROVIDER_CUMULATIVE_CAP_EUR: '0.02',
		US027_PROVIDER_ALREADY_SPENT_EUR: '0',
		US027_FIXTURE_LOCAL_PATH: 'private-fixture.m4a',
		US027_FIXTURE_DURATION_SECONDS: '120',
		US027_FIXTURE_CONSENT_CONFIRMED: 'true',
		US027_FIXTURE_HANDLING_ACKNOWLEDGED: 'true',
		US027_CONTENT_LOGGING_DISABLED: 'true',
		US027_WRITE_PRIMARY_FLOW_EVIDENCE: 'true',
		APP_TARGET_MODE: 'local_real_provider',
		ENABLE_REAL_MISTRAL_VOXTRAL: 'true',
		ENABLE_REAL_MISTRAL_SUMMARY: 'true',
		MISTRAL_API_KEY: 'placeholder-test-key',
		MISTRAL_TRANSCRIPTION_SPEND_CAP_EUR: '0.007',
		MISTRAL_SUMMARY_SPEND_CAP_EUR: '0.01',
		...overrides
	};
}
