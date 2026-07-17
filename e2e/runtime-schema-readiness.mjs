export async function waitForRequiredDatabaseSchema({
	processHandle,
	checkSchema,
	delay = defaultDelay,
	timeoutMs = 120_000,
	pollIntervalMs = 100
}) {
	const startedAt = Date.now();

	while (Date.now() - startedAt < timeoutMs) {
		if (processHandle.exitCode !== null || processHandle.signalCode !== null) {
			throw new Error('migration worker exited before the required database schema was ready.');
		}

		try {
			if (await checkSchema()) {
				return;
			}
		} catch {
			// Postgres may still be accepting its first connections while the worker starts.
		}

		await delay(pollIntervalMs);
	}

	throw new Error('required database schema was not ready before app startup timed out.');
}

function defaultDelay(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
