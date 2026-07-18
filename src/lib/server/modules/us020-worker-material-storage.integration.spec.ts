import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';

import { createSessionProcessingQueueWorker } from '$lib/modules/session-processing/core/queue';
import {
	campaignId,
	campaignSessionId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import * as schema from '$lib/server/db/schema';
import { DrizzleCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/repo-drizzle';
import { DrizzleProcessingQueueRepository } from '$lib/server/modules/session-processing/infra/repo-processing-queue-drizzle';
import { DrizzleProcessingStatusRepository } from '$lib/server/modules/session-processing/infra/repo-processing-status-drizzle';
import {
	FakeLocalCampaignLogGenerationProviderAdapter,
	FakeLocalTranscriptionProviderAdapter,
	type FakeLocalSessionProcessingDiagnosticRecord
} from '$lib/server/modules/session-processing/infra/fake-local-processing';
import {
	DraftCampaignLogMaterialStorageProvider,
	DraftTranscriptMaterialStorageProvider
} from '$lib/server/modules/session-processing/infra/material-storage-providers';
import { createSessionProcessingServiceApi } from '$lib/modules/session-processing/core/service';

describe('US-020 local worker material-storage runtime', () => {
	it('stores draft materials from a queued worker run through Campaign Record writers', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		await seedCampaignSession(db);

		const materials = new DrizzleCampaignSessionMaterialRepository(db);
		const queue = new DrizzleProcessingQueueRepository(db, deterministicQueueOptions());
		const statuses = new DrizzleProcessingStatusRepository(db, deterministicStatusOptions());
		const diagnostics: FakeLocalSessionProcessingDiagnosticRecord[] = [];
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription: new DraftTranscriptMaterialStorageProvider({
				delegate: new FakeLocalTranscriptionProviderAdapter(diagnostics),
				draftTranscripts: materials
			}),
			campaignLogGeneration: new DraftCampaignLogMaterialStorageProvider({
				delegate: new FakeLocalCampaignLogGenerationProviderAdapter(diagnostics),
				draftCampaignLogs: materials
			}),
			clock: sequenceClock([
				'2026-06-19T08:00:00.000Z',
				'2026-06-19T08:01:00.000Z',
				'2026-06-19T08:02:00.000Z'
			])
		});
		const worker = createSessionProcessingQueueWorker({
			queue,
			sessionProcessing: service,
			workerId: 'local-container-worker-test',
			clock: { now: () => '2026-06-19T08:00:00.000Z' },
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await service.startProcessingJob(jobReference());
		await queue.enqueueProcessingJob({
			...jobReference(),
			rawAudio: {
				referenceId: 'raw-audio-container-smoke',
				storageKey: 'private/raw-audio/campaign-m001/session-container-smoke/audio.webm',
				fileName: 'audio.webm',
				contentType: 'audio/webm',
				sizeBytes: 12_000,
				durationSeconds: 12
			},
			vocabularyContext: {
				primaryLanguage: 'fr',
				preferredVocabulary: [{ text: 'Barovie' }]
			},
			queuedAt: '2026-06-19T08:00:00.000Z',
			maxAttempts: 2
		});

		await expect(worker.runOnce()).resolves.toStrictEqual({
			claimed: true,
			jobId: processingJobId('processing-job-container-smoke'),
			outcome: 'completed'
		});

		const transcriptRows = await db.select().from(schema.campaignRecordDraftTranscripts);
		const transcriptSegments = await db.select().from(schema.campaignRecordDraftTranscriptSegments);
		const campaignLogRows = await db.select().from(schema.campaignRecordDraftCampaignLogs);
		const campaignLogSections = await db
			.select()
			.from(schema.campaignRecordDraftCampaignLogSections);
		const queueAttempts = await db.select().from(schema.sessionProcessingQueueAttempts);
		const operationalRecords = await db.select().from(schema.sessionProcessingOperationalRecords);

		expect(transcriptRows).toHaveLength(1);
		expect(transcriptSegments).toHaveLength(1);
		expect(campaignLogRows).toHaveLength(1);
		expect(campaignLogSections).toHaveLength(9);
		expect(queueAttempts).toEqual([
			expect.objectContaining({
				jobId: 'processing-job-container-smoke',
				workerId: 'local-container-worker-test',
				outcome: 'completed'
			})
		]);
		expect(operationalRecords).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ status: 'transcribing' }),
				expect.objectContaining({ status: 'generating_campaign_log' }),
				expect.objectContaining({ status: 'ready_for_review' })
			])
		);

		const redactedRecords = JSON.stringify({ queueAttempts, operationalRecords, diagnostics });
		expect(redactedRecords).not.toContain('A draft transcript for the table.');
		expect(redactedRecords).not.toContain('The party crossed the old bridge before dawn.');
		expect(redactedRecords).not.toContain('Barovie');
	});
});

async function createMigratedDatabase() {
	const client = new PGlite();
	const db = drizzle(client, { schema });
	const migrationFiles = [
		'../db/migrations/0001_us001_access_materials.sql',
		'../db/migrations/0002_campaign_record_access_denial_events.sql',
		'../db/migrations/0003_us002_uploads.sql',
		'../db/migrations/0004_us003_vocabulary_hints.sql',
		'../db/migrations/0005_us005_processing_status.sql',
		'../db/migrations/0006_us006_draft_transcripts.sql',
		'../db/migrations/0007_us007_draft_campaign_logs.sql',
		'../db/migrations/0008_us013_campaign_log_draft_revisions.sql',
		'../db/migrations/0009_us015_publication_snapshots.sql',
		'../db/migrations/0010_us016_correction_drafts.sql',
		'../db/migrations/0011_us017_corrected_publications.sql',
		'../db/migrations/0012_us018_unpublished_session_deletions.sql',
		'../db/migrations/0013_us019_abandoned_processing_state.sql',
		'../db/migrations/0014_us019_abandoned_processing_columns.sql',
		'../db/migrations/0015_us020_processing_queue.sql',
		'../db/migrations/0016_us020_audio_chunks.sql',
		'../db/migrations/0017_us020_audio_chunk_provider_metadata.sql',
		'../db/migrations/0018_us020_campaign_log_generation_attempts.sql',
		'../db/migrations/0019_us020_better_auth_identity.sql',
		'../db/migrations/0020_us024_processing_allowance.sql',
		'../db/migrations/0021_us024_retained_audio_activation.sql',
		'../db/migrations/0022_us024_worker_attempt_accounting.sql'
	];

	for (const migrationFile of migrationFiles) {
		const migrationSql = await readFile(
			fileURLToPath(new URL(migrationFile, import.meta.url)),
			'utf8'
		);
		await client.exec(migrationSql);
	}

	return { client, db };
}

async function seedCampaignSession(db: ReturnType<typeof drizzle<typeof schema>>) {
	await db.insert(schema.campaignRecordCampaigns).values({
		id: 'campaign-m001',
		title: 'Campaign M001',
		createdAt: '2026-06-19T07:55:00.000Z'
	});
	await db.insert(schema.campaignRecordSessions).values({
		campaignId: 'campaign-m001',
		id: 'session-container-smoke',
		title: 'Container smoke session',
		createdAt: '2026-06-19T07:56:00.000Z'
	});
}

function deterministicQueueOptions() {
	return {
		createAttemptId: () => 'queue-attempt-container-smoke',
		now: () => '2026-06-19T08:00:00.000Z'
	};
}

function deterministicStatusOptions() {
	let nextRecord = 1;

	return {
		createOperationalRecordId: () => `processing-op-container-smoke-${nextRecord++}`,
		now: () => '2026-06-19T08:00:00.000Z'
	};
}

function sequenceClock(values: string[]) {
	let next = 0;

	return {
		now: () => values[next++] ?? values.at(-1) ?? '2026-06-19T08:00:00.000Z'
	};
}

function jobReference() {
	return {
		jobId: processingJobId('processing-job-container-smoke'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-container-smoke')
	};
}
