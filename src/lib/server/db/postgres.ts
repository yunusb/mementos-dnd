import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';

import * as schema from './schema';
import type { Us001DrizzleDatabase } from './types';

const migrationLedgerTable = 'mementos_schema_migrations';

export interface PostgresDrizzleConnection {
	db: Us001DrizzleDatabase;
	pool: pg.Pool;
	close(): Promise<void>;
}

export function createPostgresDrizzleConnection(databaseUrl: string): PostgresDrizzleConnection {
	const pool = new pg.Pool({ connectionString: databaseUrl });
	const db = drizzle(pool, { schema });

	return {
		db,
		pool,
		close: () => pool.end()
	};
}

export async function applyPostgresMigrations(input: {
	pool: pg.Pool;
	migrationsDirectory: string;
}): Promise<readonly string[]> {
	const migrationsDirectory = path.resolve(input.migrationsDirectory);
	const migrationFiles = (await readdir(migrationsDirectory))
		.filter((fileName) => fileName.endsWith('.sql'))
		.sort((left, right) => left.localeCompare(right));

	await input.pool.query(`
		CREATE TABLE IF NOT EXISTS ${migrationLedgerTable} (
			file_name text PRIMARY KEY,
			applied_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP)
		)
	`);

	const applied = await input.pool.query<{ file_name: string }>(
		`SELECT file_name FROM ${migrationLedgerTable}`
	);
	const appliedFiles = new Set(applied.rows.map((row) => row.file_name));
	const newlyApplied: string[] = [];

	for (const fileName of migrationFiles) {
		if (appliedFiles.has(fileName)) {
			continue;
		}

		const migrationSql = await readFile(path.join(migrationsDirectory, fileName), 'utf8');
		await input.pool.query('BEGIN');
		try {
			await input.pool.query(migrationSql);
			await input.pool.query(`INSERT INTO ${migrationLedgerTable} (file_name) VALUES ($1)`, [
				fileName
			]);
			await input.pool.query('COMMIT');
			newlyApplied.push(fileName);
		} catch (error) {
			await input.pool.query('ROLLBACK');
			throw error;
		}
	}

	return newlyApplied;
}
