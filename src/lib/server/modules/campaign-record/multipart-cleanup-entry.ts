import { createMultipartCleanupService } from '$lib/modules/campaign-record/core/multipart-cleanup';
import { createPostgresDrizzleConnection } from '$lib/server/db/postgres';

import { PrivateLocalMultipartObjectStorageAdapter } from './infra/object-storage-private-local';
import { DrizzleMultipartCleanupRepository } from './infra/repo-multipart-cleanup-drizzle';

void main().catch(() => {
	console.error(JSON.stringify({ ok: false, reason: 'terminal_multipart_cleanup_failed' }));
	process.exitCode = 1;
});

async function main(): Promise<void> {
	const databaseUrl = requiredEnvironment('DATABASE_URL');
	const rootDirectory = requiredEnvironment('CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT');
	const maxArtifacts = positiveInteger(process.env.MULTIPART_CLEANUP_MAX_ARTIFACTS ?? '100');
	const cutoff = process.env.MULTIPART_CLEANUP_CUTOFF?.trim() || new Date().toISOString();
	const mode = process.env.MULTIPART_CLEANUP_EXECUTE === 'true' ? 'execute' : 'dry_run';
	const connection = createPostgresDrizzleConnection(databaseUrl);

	try {
		const service = createMultipartCleanupService({
			repository: new DrizzleMultipartCleanupRepository(connection.db),
			storage: new PrivateLocalMultipartObjectStorageAdapter({ rootDirectory })
		});
		const result = await service.run({ mode, cutoff, maxArtifacts });
		console.log(JSON.stringify({ ok: true, ...result }));
		if (result.failedArtifacts > 0) process.exitCode = 2;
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
		throw new Error('MULTIPART_CLEANUP_MAX_ARTIFACTS must be an integer from 1 to 1000.');
	}
	return parsed;
}
