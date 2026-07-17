import assert from 'node:assert/strict';
import test from 'node:test';

import { waitForRequiredDatabaseSchema } from './runtime-schema-readiness.mjs';

const runningProcess = { exitCode: null, signalCode: null };

test('waits for the required schema before allowing app startup', async () => {
	let attempts = 0;

	await waitForRequiredDatabaseSchema({
		processHandle: runningProcess,
		checkSchema: async () => {
			attempts += 1;
			return attempts === 3;
		},
		delay: async () => {},
		timeoutMs: 1_000
	});

	assert.equal(attempts, 3);
});

test('stops waiting when the migration worker exits', async () => {
	await assert.rejects(
		waitForRequiredDatabaseSchema({
			processHandle: { exitCode: 1, signalCode: null },
			checkSchema: async () => false,
			delay: async () => {},
			timeoutMs: 1_000
		}),
		/migration worker exited before the required database schema was ready/
	);
});
