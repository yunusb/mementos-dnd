import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';

import { createMultipartCleanupService } from '$lib/modules/campaign-record/core/multipart-cleanup';
import {
	campaignId,
	campaignSessionId,
	sessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import * as schema from '$lib/server/db/schema';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { DrizzleMultipartCleanupRepository } from '$lib/server/modules/campaign-record/infra/repo-multipart-cleanup-drizzle';
import { PrivateLocalMultipartObjectStorageAdapter } from '$lib/server/modules/campaign-record/infra/object-storage-private-local';

describe('US026-T002 terminal multipart cleanup', () => {
	it('dry-runs then removes terminal and expired artifacts without changing retained audio', async () => {
		const root = await mkdtemp(path.join(tmpdir(), 'mementos-us026-cleanup-'));
		try {
			const { db } = await createMigratedDatabase();
			const storage = new PrivateLocalMultipartObjectStorageAdapter({
				rootDirectory: root,
				uploadTtlSeconds: 900,
				createUploadToken: ({ uploadAttemptId, partNumber }) =>
					`token-${uploadAttemptId}-${partNumber}`
			});
			const repository = new DrizzleMultipartCleanupRepository(db);
			const service = createMultipartCleanupService({ repository, storage });
			const retained = reference('accepted-attempt');
			const retainedBytes = new TextEncoder().encode('accepted private recording bytes');
			const retainedUpload = await createMultipart(
				storage,
				retained,
				'2026-07-18T19:00:00.000Z',
				retainedBytes
			);
			const completed = await storage.completeMultipartUpload({
				...retained,
				completedParts: [retainedUpload]
			});
			expect(completed.ok).toBe(true);
			if (!completed.ok) return;
			const retainedPath = path.join(root, completed.retainedObject.storageKey);
			const retainedHash = await sha256(retainedPath);
			await seedUploadAttempt(db, retained, 'uploaded', '2026-07-18T19:00:00.000Z');

			// Simulate a stale multipart directory left beside an accepted retained object.
			await createMultipart(
				storage,
				retained,
				'2026-07-18T19:00:00.000Z',
				new Uint8Array([1, 2, 3])
			);
			const rejected = reference('rejected-attempt');
			await createMultipart(storage, rejected, '2026-07-18T20:19:00.000Z', new Uint8Array([4, 5]));
			await seedUploadAttempt(db, rejected, 'rejected', '2026-07-18T20:19:00.000Z');
			const orphan = reference('expired-orphan');
			await createMultipart(storage, orphan, '2026-07-18T19:00:00.000Z', new Uint8Array([6]));
			const active = reference('active-attempt');
			await createMultipart(storage, active, '2026-07-18T20:19:00.000Z', new Uint8Array([7]));
			await seedUploadAttempt(db, active, 'pending_multipart_upload', '2026-07-18T20:19:00.000Z');

			const command = {
				cutoff: '2026-07-18T20:20:00.000Z',
				maxArtifacts: 10
			} as const;
			await expect(service.run({ mode: 'dry_run', ...command })).resolves.toMatchObject({
				eligibleArtifacts: 3,
				wouldRemoveArtifacts: 3,
				removedArtifacts: 0,
				failedArtifacts: 0,
				hasMore: false
			});
			expect(await directoryExists(multipartDirectory(root, rejected))).toBe(true);
			expect(await directoryExists(multipartDirectory(root, orphan))).toBe(true);
			expect(await directoryExists(multipartDirectory(root, retained))).toBe(true);
			expect(await db.select().from(schema.campaignRecordMultipartCleanupRecords)).toHaveLength(0);

			await expect(service.run({ mode: 'execute', ...command })).resolves.toMatchObject({
				eligibleArtifacts: 3,
				removedArtifacts: 3,
				alreadyAbsentArtifacts: 0,
				failedArtifacts: 0,
				hasMore: false
			});
			expect(await directoryExists(multipartDirectory(root, rejected))).toBe(false);
			expect(await directoryExists(multipartDirectory(root, orphan))).toBe(false);
			expect(await directoryExists(multipartDirectory(root, retained))).toBe(false);
			expect(await directoryExists(multipartDirectory(root, active))).toBe(true);
			expect(await sha256(retainedPath)).toBe(retainedHash);
			expect(await readFile(retainedPath)).toStrictEqual(Buffer.from(retainedBytes));

			const records = await db.select().from(schema.campaignRecordMultipartCleanupRecords);
			expect(records).toHaveLength(3);
			expect(records.map((record) => record.reason).sort()).toStrictEqual([
				'expired_multipart_upload',
				'expired_multipart_upload',
				'terminal_rejected'
			]);
			expect(records.every((record) => record.outcome === 'removed')).toBe(true);
			const serialized = JSON.stringify(records);
			expect(serialized).not.toContain('private/raw-audio');
			expect(serialized).not.toContain('.multipart');
			expect(serialized).not.toContain('accepted private recording bytes');
			expect(records.flatMap((record) => Object.keys(record))).not.toContain('storageKey');

			await expect(service.run({ mode: 'execute', ...command })).resolves.toMatchObject({
				eligibleArtifacts: 0,
				removedArtifacts: 0,
				alreadyAbsentArtifacts: 0,
				failedArtifacts: 0,
				hasMore: false
			});
			expect(await db.select().from(schema.campaignRecordMultipartCleanupRecords)).toHaveLength(3);
		} finally {
			await rm(root, { recursive: true, force: true });
		}
	});

	it('resumes bounded terminal work and records an already-absent artifact once', async () => {
		const root = await mkdtemp(path.join(tmpdir(), 'mementos-us026-bounded-'));
		try {
			const { db } = await createMigratedDatabase();
			const storage = new PrivateLocalMultipartObjectStorageAdapter({ rootDirectory: root });
			const repository = new DrizzleMultipartCleanupRepository(db);
			const service = createMultipartCleanupService({ repository, storage });
			const first = reference('first-terminal');
			const second = reference('second-terminal');
			await createMultipart(storage, first, '2026-07-18T20:00:00.000Z', new Uint8Array([1]));
			await seedUploadAttempt(db, first, 'aborted', '2026-07-18T20:00:00.000Z');
			await seedUploadAttempt(db, second, 'failed_validation', '2026-07-18T20:01:00.000Z');

			const command = {
				mode: 'execute' as const,
				cutoff: '2026-07-18T20:30:00.000Z',
				maxArtifacts: 1
			};
			await expect(service.run(command)).resolves.toMatchObject({
				eligibleArtifacts: 1,
				removedArtifacts: 1,
				hasMore: true
			});
			await expect(service.run(command)).resolves.toMatchObject({
				eligibleArtifacts: 1,
				alreadyAbsentArtifacts: 1,
				hasMore: true
			});
			await expect(service.run(command)).resolves.toMatchObject({
				eligibleArtifacts: 0,
				hasMore: false
			});
			const records = await db.select().from(schema.campaignRecordMultipartCleanupRecords);
			expect(records).toHaveLength(2);
			expect(records.map((record) => record.outcome).sort()).toStrictEqual([
				'already_absent',
				'removed'
			]);
		} finally {
			await rm(root, { recursive: true, force: true });
		}
	});

	it('advances a durable bounded storage cursor past active artifacts', async () => {
		const root = await mkdtemp(path.join(tmpdir(), 'mementos-us026-cursor-'));
		try {
			const { db } = await createMigratedDatabase();
			const storage = new PrivateLocalMultipartObjectStorageAdapter({
				rootDirectory: root,
				uploadTtlSeconds: 900
			});
			const repository = new DrizzleMultipartCleanupRepository(db);
			const service = createMultipartCleanupService({ repository, storage });
			const active = reference('a-active');
			const expired = reference('b-expired');
			await createMultipart(storage, active, '2026-07-18T20:19:00.000Z', new Uint8Array([1]));
			await createMultipart(storage, expired, '2026-07-18T19:00:00.000Z', new Uint8Array([2]));

			const command = {
				mode: 'execute' as const,
				cutoff: '2026-07-18T20:20:00.000Z',
				maxArtifacts: 1
			};
			await expect(service.run(command)).resolves.toMatchObject({
				scannedArtifacts: 1,
				eligibleArtifacts: 0,
				hasMore: true
			});
			expect(await repository.loadStorageScanCursor()).toBe('a-active');
			expect(await directoryExists(multipartDirectory(root, active))).toBe(true);
			expect(await directoryExists(multipartDirectory(root, expired))).toBe(true);

			await expect(service.run(command)).resolves.toMatchObject({
				scannedArtifacts: 1,
				eligibleArtifacts: 1,
				removedArtifacts: 1,
				hasMore: false
			});
			expect(await repository.loadStorageScanCursor()).toBeNull();
			expect(await directoryExists(multipartDirectory(root, active))).toBe(true);
			expect(await directoryExists(multipartDirectory(root, expired))).toBe(false);
		} finally {
			await rm(root, { recursive: true, force: true });
		}
	});
});

async function createMultipart(
	storage: PrivateLocalMultipartObjectStorageAdapter,
	artifact: ReturnType<typeof reference>,
	initiatedAt: string,
	bytes: Uint8Array
) {
	const instructions = await storage.initiateMultipartUpload({
		...artifact,
		file: {
			fileName: `${artifact.uploadAttemptId}.webm`,
			contentType: 'audio/webm',
			sizeBytes: bytes.byteLength,
			partCount: 1
		},
		initiatedAt
	});
	return storage.uploadPart({
		uploadAttemptId: artifact.uploadAttemptId,
		partNumber: 1,
		uploadToken: instructions.parts[0]!.uploadToken,
		sizeBytes: bytes.byteLength,
		value: bytes
	});
}

async function seedUploadAttempt(
	db: Us001DrizzleDatabase,
	artifact: ReturnType<typeof reference>,
	state: 'pending_multipart_upload' | 'uploaded' | 'rejected' | 'aborted' | 'failed_validation',
	createdAt: string
) {
	await db.insert(schema.campaignRecordUploadAttempts).values({
		id: artifact.uploadAttemptId,
		campaignId: artifact.campaignId,
		sessionId: artifact.sessionId,
		state,
		fileName: `${artifact.uploadAttemptId}.webm`,
		contentType: 'audio/webm',
		sizeBytes: 1,
		partCount: 1,
		initiatedBy: 'person-member',
		initiatedAt: createdAt,
		...(state === 'rejected'
			? { rejectionReason: 'upload_limit_exceeded', rejectedAt: createdAt }
			: {}),
		...(state === 'aborted' ? { abortedBy: 'person-member', abortedAt: createdAt } : {}),
		...(state === 'failed_validation'
			? { validationFailureReason: 'duration_too_long', failedAt: createdAt }
			: {}),
		updatedAt: createdAt,
		createdAt
	});
}

function reference(uploadAttemptId: string) {
	return {
		campaignId: campaignId('campaign-m002'),
		sessionId: campaignSessionId('session-m002'),
		uploadAttemptId: sessionAudioUploadAttemptId(uploadAttemptId)
	};
}

function multipartDirectory(root: string, artifact: ReturnType<typeof reference>) {
	return path.join(root, '.multipart', artifact.uploadAttemptId);
}

async function directoryExists(directory: string): Promise<boolean> {
	return stat(directory)
		.then(() => true)
		.catch(() => false);
}

async function sha256(filePath: string): Promise<string> {
	return createHash('sha256')
		.update(await readFile(filePath))
		.digest('hex');
}

async function createMigratedDatabase(): Promise<{ db: Us001DrizzleDatabase }> {
	const client = new PGlite();
	const db = drizzle(client, { schema });
	const migrations = [
		'0001_us001_access_materials.sql',
		'0002_campaign_record_access_denial_events.sql',
		'0003_us002_uploads.sql',
		'0004_us003_vocabulary_hints.sql',
		'0005_us005_processing_status.sql',
		'0006_us006_draft_transcripts.sql',
		'0007_us007_draft_campaign_logs.sql',
		'0008_us013_campaign_log_draft_revisions.sql',
		'0009_us015_publication_snapshots.sql',
		'0010_us016_correction_drafts.sql',
		'0011_us017_corrected_publications.sql',
		'0012_us018_unpublished_session_deletions.sql',
		'0013_us019_abandoned_processing_state.sql',
		'0014_us019_abandoned_processing_columns.sql',
		'0026_us026_reliable_usage_backfill.sql',
		'0027_us026_terminal_multipart_cleanup.sql'
	];
	for (const migration of migrations) {
		await client.exec(
			await readFile(new URL(`../db/migrations/${migration}`, import.meta.url), 'utf8')
		);
	}
	return { db };
}
