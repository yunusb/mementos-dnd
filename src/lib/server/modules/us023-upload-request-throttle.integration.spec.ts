import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';

import { authenticatedPersonId } from '$lib/modules/campaign-record/core/domain/value-objects';
import { applyPostgresMigrations, createPostgresDrizzleConnection } from '$lib/server/db/postgres';
import * as schema from '$lib/server/db/schema';
import { DrizzleUploadRequestThrottle } from '$lib/server/modules/campaign-record/infra/upload-request-throttle-drizzle';

describe('US023-T001 upload request throttling persistence', () => {
	it('adds one content-free per-person action window', async () => {
		const { client } = await createMigratedDatabase();
		const columns = await client.query<{ column_name: string }>(`
			select column_name
			from information_schema.columns
			where table_schema = 'public'
				and table_name = 'campaign_record_upload_request_throttle_windows'
			order by ordinal_position
		`);

		expect(columns.rows.map((row) => row.column_name)).toStrictEqual([
			'person_id',
			'action',
			'window_started_at',
			'request_count',
			'updated_at'
		]);
		expect(JSON.stringify(columns.rows)).not.toMatch(
			/campaign|session|file|audio|transcript|chronicle|provider|prompt|reason/i
		);
	});

	it('distinguishes the temporary limit and resets at the exact expiry boundary', async () => {
		const { db } = await createMigratedDatabase();
		const throttle = new DrizzleUploadRequestThrottle(db, {
			maxRequests: 2,
			windowSeconds: 60
		});
		const base = {
			personId: authenticatedPersonId('person-member'),
			action: 'upload_initiation' as const
		};

		await expect(
			throttle.consumeRequest({ ...base, requestedAt: '2026-07-18T12:00:00.000Z' })
		).resolves.toStrictEqual({ allowed: true });
		await expect(
			throttle.consumeRequest({ ...base, requestedAt: '2026-07-18T12:00:10.000Z' })
		).resolves.toStrictEqual({ allowed: true });
		await expect(
			throttle.consumeRequest({ ...base, requestedAt: '2026-07-18T12:00:20.000Z' })
		).resolves.toStrictEqual({
			allowed: false,
			retryAt: '2026-07-18T12:01:00.000Z'
		});
		await expect(
			throttle.consumeRequest({ ...base, requestedAt: '2026-07-18T12:01:00.000Z' })
		).resolves.toStrictEqual({ allowed: true });
	});

	it('atomically allows at most the configured requests and scopes retry separately', async () => {
		const { db } = await createMigratedDatabase();
		const throttle = new DrizzleUploadRequestThrottle(db, {
			maxRequests: 1,
			windowSeconds: 30
		});
		const personId = authenticatedPersonId('person-concurrent');
		const requestedAt = '2026-07-18T12:00:00.000Z';

		const uploadOutcomes = await Promise.all([
			throttle.consumeRequest({ personId, action: 'upload_initiation', requestedAt }),
			throttle.consumeRequest({ personId, action: 'upload_initiation', requestedAt })
		]);
		expect(uploadOutcomes.filter((outcome) => outcome.allowed)).toHaveLength(1);
		expect(uploadOutcomes.filter((outcome) => !outcome.allowed)).toStrictEqual([
			{ allowed: false, retryAt: '2026-07-18T12:00:30.000Z' }
		]);
		await expect(
			throttle.consumeRequest({ personId, action: 'retained_audio_retry', requestedAt })
		).resolves.toStrictEqual({ allowed: true });

		const rows = await db.select().from(schema.campaignRecordUploadRequestThrottleWindows);
		expect(rows).toHaveLength(2);
		expect(rows.map((row) => row.requestCount).toSorted()).toStrictEqual([1, 2]);
	});
});

const realPostgresUrl = process.env.US023_POSTGRES_TEST_URL;

describe.skipIf(realPostgresUrl === undefined)(
	'US023-T001 real PostgreSQL upload request throttling',
	() => {
		it('serializes concurrent commands from independent connection pools', async () => {
			if (realPostgresUrl === undefined) throw new Error('US023_POSTGRES_TEST_URL is required.');
			const firstConnection = createPostgresDrizzleConnection(realPostgresUrl);
			const secondConnection = createPostgresDrizzleConnection(realPostgresUrl);
			try {
				await applyPostgresMigrations({
					pool: firstConnection.pool,
					migrationsDirectory: fileURLToPath(new URL('../db/migrations', import.meta.url))
				});
				await firstConnection.pool.query(
					'TRUNCATE TABLE campaign_record_upload_request_throttle_windows'
				);
				const policy = { maxRequests: 1, windowSeconds: 45 };
				const firstThrottle = new DrizzleUploadRequestThrottle(firstConnection.db, policy);
				const secondThrottle = new DrizzleUploadRequestThrottle(secondConnection.db, policy);
				const command = {
					personId: authenticatedPersonId('person-real-postgres-race'),
					action: 'upload_initiation' as const,
					requestedAt: '2026-07-18T12:00:00.000Z'
				};

				const outcomes = await Promise.all([
					firstThrottle.consumeRequest(command),
					secondThrottle.consumeRequest(command)
				]);

				expect(outcomes.filter((outcome) => outcome.allowed)).toHaveLength(1);
				expect(outcomes.filter((outcome) => !outcome.allowed)).toStrictEqual([
					{ allowed: false, retryAt: '2026-07-18T12:00:45.000Z' }
				]);
				const rows = await firstConnection.db
					.select()
					.from(schema.campaignRecordUploadRequestThrottleWindows);
				expect(rows).toStrictEqual([
					expect.objectContaining({
						personId: 'person-real-postgres-race',
						action: 'upload_initiation',
						requestCount: 2
					})
				]);
			} finally {
				await Promise.all([firstConnection.close(), secondConnection.close()]);
			}
		});
	}
);

async function createMigratedDatabase() {
	const client = new PGlite();
	const db = drizzle(client, { schema });
	const migrationsDirectory = fileURLToPath(new URL('../db/migrations', import.meta.url));
	for (const fileName of (await readdir(migrationsDirectory)).toSorted()) {
		if (!fileName.endsWith('.sql')) continue;
		await client.exec(await readFile(`${migrationsDirectory}/${fileName}`, 'utf8'));
	}
	return { client, db };
}
