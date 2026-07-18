import { createPostgresDrizzleConnection } from '$lib/server/db/postgres';

import { DrizzleReliableUsageBackfill } from './infra/reliable-usage-backfill-drizzle';

void main().catch(() => {
	console.error(JSON.stringify({ ok: false, reason: 'reliable_usage_backfill_failed' }));
	process.exitCode = 1;
});

async function main(): Promise<void> {
	const databaseUrl = requiredEnvironment('DATABASE_URL');
	const currency = process.env.SESSION_PROCESSING_ALLOWANCE_CURRENCY?.trim() || 'EUR';
	const maxSources = positiveInteger(process.env.RELIABLE_USAGE_BACKFILL_MAX_SOURCES ?? '100');
	const connection = createPostgresDrizzleConnection(databaseUrl);

	try {
		const backfill = new DrizzleReliableUsageBackfill(connection.db);
		const result = await backfill.run({ currency, maxSources });
		const ambiguitySummary = await backfill.listAmbiguitySummary();
		console.log(JSON.stringify({ ok: true, ...result, ambiguitySummary }));
	} finally {
		await connection.close();
	}
}

function requiredEnvironment(name: string): string {
	const value = process.env[name]?.trim();
	if (value === undefined || value === '') throw new Error(`${name} is required.`);
	return value;
}

function positiveInteger(value: string): number {
	const parsed = Number(value);
	if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > 1_000) {
		throw new Error('RELIABLE_USAGE_BACKFILL_MAX_SOURCES must be an integer from 1 to 1000.');
	}
	return parsed;
}
