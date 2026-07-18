import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';

import {
	draftCampaignLogOutcome,
	draftTranscriptOutcome
} from '$lib/modules/session-processing/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId as recordCampaignId,
	campaignSessionId as recordCampaignSessionId,
	sessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import {
	campaignId,
	campaignLogDraftReferenceId,
	campaignSessionId,
	processingJobId,
	transcriptDraftReferenceId
} from '$lib/modules/session-processing/core/domain/value-objects';
import { createSessionProcessingQueueWorker } from '$lib/modules/session-processing/core/queue';
import { createSessionProcessingServiceApi } from '$lib/modules/session-processing/core/service';
import type {
	CampaignLogGenerationProviderPort,
	TranscriptionProviderPort
} from '$lib/modules/session-processing/core/spi';
import * as schema from '$lib/server/db/schema';
import { DrizzleCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/repo-drizzle';
import { DrizzleProcessingStatusRepository } from '$lib/server/modules/session-processing/infra/repo-processing-status-drizzle';
import { DrizzleProcessingQueueRepository } from '$lib/server/modules/session-processing/infra/repo-processing-queue-drizzle';
import { DrizzleDraftTranscriptProcessingReferenceReader } from '$lib/server/modules/campaign-record/infra/draft-transcript-processing-reference-reader-drizzle';
import { SessionProcessingQueueRetryPort } from '$lib/server/modules/session-processing/infra/session-processing-queue-retry-port';
import { SessionProcessingQueueStartPort } from '$lib/server/modules/session-processing/infra/session-processing-queue-start-port';

describe('US-020 Postgres-backed processing queue', () => {
	it('applies the queue migration with Session Processing-owned durable queue tables', async () => {
		expect.hasAssertions();

		const { client } = await createMigratedDatabase();

		const tables = await client.query<{ table_name: string }>(
			`
				select table_name
				from information_schema.tables
				where table_schema = 'public'
					and table_name like 'session_processing_queue%'
				order by table_name
			`
		);

		expect(tables.rows.map((row) => row.table_name)).toStrictEqual([
			'session_processing_queue_attempts',
			'session_processing_queue_jobs'
		]);

		const jobColumns = await client.query<{ column_name: string }>(
			`
				select column_name
				from information_schema.columns
				where table_schema = 'public'
					and table_name = 'session_processing_queue_jobs'
				order by ordinal_position
			`
		);
		expect(jobColumns.rows.map((row) => row.column_name)).toStrictEqual([
			'job_id',
			'campaign_id',
			'session_id',
			'state',
			'raw_audio_json',
			'vocabulary_context_json',
			'transcript_json',
			'attempt_count',
			'max_attempts',
			'available_at',
			'lease_owner',
			'lease_expires_at',
			'last_failure_class',
			'last_failure_reason',
			'created_at',
			'updated_at',
			'completed_at',
			'campaign_log_generated_at'
		]);
	});

	it('claims due work once, respects leases, schedules retries, and persists redacted attempts', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		const queue = new DrizzleProcessingQueueRepository(db, deterministicQueueOptions());

		await queue.enqueueProcessingJob({
			...jobReference(),
			rawAudio: rawAudio(),
			vocabularyContext: vocabularyContext(),
			queuedAt: '2026-06-17T10:00:00.000Z',
			maxAttempts: 3
		});

		const firstClaim = await queue.claimNextProcessingJob({
			workerId: 'worker-a',
			claimedAt: '2026-06-17T10:00:00.000Z',
			leaseExpiresAt: '2026-06-17T10:00:30.000Z'
		});
		expect(firstClaim).toMatchObject({
			...jobReference(),
			attemptId: 'queue-attempt-001',
			attemptNumber: 1,
			workerId: 'worker-a'
		});
		expect(firstClaim?.rawAudio.storageKey).toContain('private/raw-audio');

		await expect(
			queue.claimNextProcessingJob({
				workerId: 'worker-b',
				claimedAt: '2026-06-17T10:00:10.000Z',
				leaseExpiresAt: '2026-06-17T10:00:40.000Z'
			})
		).resolves.toBeNull();

		const expiredClaim = await queue.claimNextProcessingJob({
			workerId: 'worker-b',
			claimedAt: '2026-06-17T10:00:31.000Z',
			leaseExpiresAt: '2026-06-17T10:01:01.000Z'
		});
		expect(expiredClaim).toMatchObject({
			attemptId: 'queue-attempt-002',
			attemptNumber: 2,
			workerId: 'worker-b'
		});
		if (expiredClaim === null) {
			throw new Error('expected expired claim to be available');
		}

		await queue.scheduleProcessingJobRetry(expiredClaim, {
			availableAt: '2026-06-17T10:02:00.000Z',
			failureClass: 'provider_timeout',
			failureReason: 'redacted timeout'
		});
		await expect(
			queue.claimNextProcessingJob({
				workerId: 'worker-c',
				claimedAt: '2026-06-17T10:01:30.000Z',
				leaseExpiresAt: '2026-06-17T10:02:00.000Z'
			})
		).resolves.toBeNull();

		const retryClaim = await queue.claimNextProcessingJob({
			workerId: 'worker-c',
			claimedAt: '2026-06-17T10:02:00.000Z',
			leaseExpiresAt: '2026-06-17T10:02:30.000Z'
		});
		expect(retryClaim).toMatchObject({
			attemptId: 'queue-attempt-003',
			attemptNumber: 3,
			workerId: 'worker-c'
		});
		if (retryClaim === null) {
			throw new Error('expected retry claim to be available');
		}

		await queue.completeProcessingJob(retryClaim);

		const attempts = await db
			.select({
				jobId: schema.sessionProcessingQueueAttempts.jobId,
				attemptId: schema.sessionProcessingQueueAttempts.attemptId,
				outcome: schema.sessionProcessingQueueAttempts.outcome,
				failureClass: schema.sessionProcessingQueueAttempts.failureClass,
				failureReason: schema.sessionProcessingQueueAttempts.failureReason
			})
			.from(schema.sessionProcessingQueueAttempts);

		expect(attempts).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					attemptId: 'queue-attempt-002',
					outcome: 'retry_scheduled',
					failureClass: 'provider_timeout',
					failureReason: 'redacted timeout'
				}),
				expect.objectContaining({
					attemptId: 'queue-attempt-003',
					outcome: 'completed',
					failureClass: null,
					failureReason: null
				})
			])
		);
		expect(JSON.stringify(attempts)).not.toContain('private/raw-audio');
		expect(JSON.stringify(attempts)).not.toContain('transcript content');
		expect(JSON.stringify(attempts)).not.toContain('campaign log content');
	});

	it('ignores stale outcomes from expired claims after another worker reclaims the job', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		const queue = new DrizzleProcessingQueueRepository(db, deterministicQueueOptions());

		await queue.enqueueProcessingJob({
			...jobReference(),
			rawAudio: rawAudio(),
			vocabularyContext: vocabularyContext(),
			queuedAt: '2026-06-17T10:00:00.000Z',
			maxAttempts: 3
		});

		const staleClaim = await queue.claimNextProcessingJob({
			workerId: 'worker-a',
			claimedAt: '2026-06-17T10:00:00.000Z',
			leaseExpiresAt: '2026-06-17T10:00:30.000Z'
		});
		const currentClaim = await queue.claimNextProcessingJob({
			workerId: 'worker-b',
			claimedAt: '2026-06-17T10:00:31.000Z',
			leaseExpiresAt: '2026-06-17T10:01:01.000Z'
		});
		if (staleClaim === null || currentClaim === null) {
			throw new Error('expected stale and current claims');
		}

		await queue.completeProcessingJob(staleClaim);

		const rowsAfterStaleCompletion = await db.select().from(schema.sessionProcessingQueueJobs);
		expect(rowsAfterStaleCompletion).toEqual([
			expect.objectContaining({
				jobId: 'processing-job-001',
				state: 'leased',
				leaseOwner: 'worker-b',
				leaseExpiresAt: '2026-06-17T10:01:01.000Z',
				completedAt: null
			})
		]);

		const attemptsAfterStaleCompletion = await db
			.select({
				attemptId: schema.sessionProcessingQueueAttempts.attemptId,
				outcome: schema.sessionProcessingQueueAttempts.outcome
			})
			.from(schema.sessionProcessingQueueAttempts);
		expect(attemptsAfterStaleCompletion).toEqual(
			expect.arrayContaining([
				{ attemptId: 'queue-attempt-001', outcome: 'lease_expired' },
				{ attemptId: 'queue-attempt-002', outcome: 'claimed' }
			])
		);

		await queue.completeProcessingJob(currentClaim);

		const rowsAfterCurrentCompletion = await db.select().from(schema.sessionProcessingQueueJobs);
		expect(rowsAfterCurrentCompletion).toEqual([
			expect.objectContaining({
				jobId: 'processing-job-001',
				state: 'completed',
				leaseOwner: null,
				leaseExpiresAt: null,
				completedAt: '2026-06-17T10:00:00.000Z'
			})
		]);
	});

	it('runs queued work through the worker with fake providers and durable status records', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		const queue = new DrizzleProcessingQueueRepository(db, deterministicQueueOptions());
		const statuses = new DrizzleProcessingStatusRepository(db, deterministicStatusOptions());
		const transcription = new FakeTranscriptionProvider();
		const campaignLog = new FakeCampaignLogGenerationProvider();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription,
			campaignLogGeneration: campaignLog,
			clock: sequenceClock([
				'2026-06-17T10:00:00.000Z',
				'2026-06-17T10:01:00.000Z',
				'2026-06-17T10:02:00.000Z'
			])
		});
		const worker = createSessionProcessingQueueWorker({
			queue,
			sessionProcessing: service,
			workerId: 'worker-a',
			clock: { now: () => '2026-06-17T10:00:00.000Z' },
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await service.startProcessingJob(jobReference());
		await queue.enqueueProcessingJob({
			...jobReference(),
			rawAudio: rawAudio(),
			vocabularyContext: vocabularyContext(),
			queuedAt: '2026-06-17T10:00:00.000Z',
			maxAttempts: 2
		});

		await expect(worker.runOnce()).resolves.toStrictEqual({
			claimed: true,
			jobId: processingJobId('processing-job-001'),
			outcome: 'completed'
		});

		await expect(service.inspectProcessingStatus(sessionLookup())).resolves.toMatchObject({
			ok: true,
			status: {
				...jobReference(),
				status: 'ready_for_review',
				updatedAt: '2026-06-17T10:02:00.000Z'
			}
		});
		expect(transcription.requests).toHaveLength(1);
		expect(campaignLog.requests).toHaveLength(1);

		const queueAttempts = await db.select().from(schema.sessionProcessingQueueAttempts);
		expect(queueAttempts).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					jobId: 'processing-job-001',
					workerId: 'worker-a',
					outcome: 'completed'
				})
			])
		);
		expect(JSON.stringify(queueAttempts)).not.toContain('private/raw-audio');
		expect(JSON.stringify(queueAttempts)).not.toContain('Strahd');
		expect(JSON.stringify(queueAttempts)).not.toContain('campaign log content');
	});

	it('starts accepted upload processing by creating status and durable queued work', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		const queue = new DrizzleProcessingQueueRepository(db, deterministicQueueOptions());
		const statuses = new DrizzleProcessingStatusRepository(db, deterministicStatusOptions());
		const service = createSessionProcessingServiceApi({
			statuses,
			clock: { now: () => '2026-06-17T10:00:00.000Z' }
		});
		const startPort = new SessionProcessingQueueStartPort({
			queue,
			sessionProcessing: service,
			clock: { now: () => '2026-06-17T10:00:05.000Z' },
			maxAttempts: 3
		});

		await startPort.startProcessing({
			upload: acceptedUpload(),
			vocabularyContext: vocabularyContext()
		});

		await expect(service.inspectProcessingStatus(sessionLookup())).resolves.toMatchObject({
			ok: true,
			status: {
				...queuedUploadJobReference(),
				status: 'transcribing',
				updatedAt: '2026-06-17T10:00:00.000Z'
			}
		});

		const claim = await queue.claimNextProcessingJob({
			workerId: 'worker-a',
			claimedAt: '2026-06-17T10:00:05.000Z',
			leaseExpiresAt: '2026-06-17T10:00:35.000Z'
		});

		expect(claim).toMatchObject({
			...queuedUploadJobReference(),
			rawAudio: rawAudio(),
			vocabularyContext: vocabularyContext(),
			queuedAt: '2026-06-17T10:00:05.000Z',
			maxAttempts: 3
		});

		const queueAttempts = await db.select().from(schema.sessionProcessingQueueAttempts);
		expect(JSON.stringify(queueAttempts)).not.toContain('private/raw-audio');
		expect(JSON.stringify(queueAttempts)).not.toContain('Barovie');
	});

	it('requeues failed transcription retry from retained raw audio without requiring a new upload', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		const queue = new DrizzleProcessingQueueRepository(db, deterministicQueueOptions());
		const statuses = new DrizzleProcessingStatusRepository(db, deterministicStatusOptions());
		const transcription = new FakeTranscriptionProvider();
		const campaignLog = new FakeCampaignLogGenerationProvider();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription,
			campaignLogGeneration: campaignLog,
			clock: sequenceClock([
				'2026-06-17T10:00:00.000Z',
				'2026-06-17T10:01:00.000Z',
				'2026-06-17T10:06:00.000Z',
				'2026-06-17T10:07:00.000Z',
				'2026-06-17T10:08:00.000Z'
			])
		});

		await service.startProcessingJob(jobReference());
		await queue.enqueueProcessingJob({
			...jobReference(),
			rawAudio: rawAudio(),
			vocabularyContext: vocabularyContext(),
			queuedAt: '2026-06-17T10:00:00.000Z',
			maxAttempts: 3
		});
		const failedClaim = await queue.claimNextProcessingJob({
			workerId: 'worker-before-retry',
			claimedAt: '2026-06-17T10:00:00.000Z',
			leaseExpiresAt: '2026-06-17T10:00:30.000Z'
		});
		if (failedClaim === null) {
			throw new Error('expected failed claim setup');
		}
		await service.recordProcessingStepFailure({
			...jobReference(),
			failedStep: 'transcription',
			failureClass: 'provider_failure'
		});
		await queue.failProcessingJob(failedClaim, {
			failureClass: 'provider_failure'
		});

		const retryPort = new SessionProcessingQueueRetryPort({
			queue,
			sessionProcessing: service,
			clock: { now: () => '2026-06-17T10:05:00.000Z' },
			maxAttempts: 3
		});

		await expect(
			retryPort.retryFailedProcessingStep({
				campaignId: recordCampaignId('campaign-m001'),
				sessionId: recordCampaignSessionId('session-001'),
				failedStep: 'transcription',
				rawAudio: rawAudio(),
				vocabularyContext: vocabularyContext()
			})
		).resolves.toStrictEqual({
			ok: true
		});

		const worker = createSessionProcessingQueueWorker({
			queue,
			sessionProcessing: service,
			workerId: 'worker-retry',
			clock: { now: () => '2026-06-17T10:05:00.000Z' },
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await expect(worker.runOnce()).resolves.toStrictEqual({
			claimed: true,
			jobId: processingJobId('processing-job-001'),
			outcome: 'completed'
		});
		expect(transcription.requests).toStrictEqual([
			expect.objectContaining({
				attemptKind: 'retry',
				rawAudio: expect.objectContaining({
					referenceId: 'raw-audio-upload-attempt-001'
				})
			})
		]);

		await expect(service.inspectProcessingStatus(sessionLookup())).resolves.toMatchObject({
			ok: true,
			status: {
				...jobReference(),
				status: 'ready_for_review',
				updatedAt: '2026-06-17T10:08:00.000Z'
			}
		});

		const queueJobs = await db.select().from(schema.sessionProcessingQueueJobs);
		expect(queueJobs).toStrictEqual([
			expect.objectContaining({
				jobId: 'processing-job-001',
				state: 'completed',
				attemptCount: 1,
				maxAttempts: 3,
				availableAt: '2026-06-17T10:05:00.000Z'
			})
		]);
		const queueAttempts = await db.select().from(schema.sessionProcessingQueueAttempts);
		expect(JSON.stringify(queueAttempts)).not.toContain('private/raw-audio');
		expect(JSON.stringify(queueAttempts)).not.toContain('Barovie');
	});

	it('reads a stored draft transcript processing reference for campaign-log retry', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		await db.insert(schema.campaignRecordCampaigns).values({
			id: 'campaign-m001',
			title: 'Campaign M001',
			createdAt: '2026-06-17T10:00:00.000Z'
		});
		await db.insert(schema.campaignRecordSessions).values({
			campaignId: 'campaign-m001',
			id: 'session-001',
			title: 'Session 1',
			createdAt: '2026-06-17T10:00:00.000Z'
		});
		const materials = new DrizzleCampaignSessionMaterialRepository(db);
		await materials.saveDraftTranscriptMaterial({
			campaignId: recordCampaignId('campaign-m001'),
			sessionId: recordCampaignSessionId('session-001'),
			transcript: {
				content: 'The transcript content must not be copied into the retry reference.',
				language: 'fr',
				sourceRawAudioReferenceId: 'raw-audio-upload-attempt-001',
				speakerLabelState: 'unavailable',
				updatedAt: '2026-06-17T10:10:00.000Z',
				segments: [
					{
						text: 'The transcript content must not be copied into the retry reference.'
					}
				]
			}
		});

		const reader = new DrizzleDraftTranscriptProcessingReferenceReader(db);

		await expect(
			reader.getDraftTranscriptProcessingReference({
				campaignId: recordCampaignId('campaign-m001'),
				sessionId: recordCampaignSessionId('session-001')
			})
		).resolves.toStrictEqual({
			transcriptReferenceId: 'transcript-draft-campaign-m001-session-001',
			language: 'fr'
		});
		await expect(
			reader.getDraftTranscriptProcessingReference({
				campaignId: recordCampaignId('campaign-m001'),
				sessionId: recordCampaignSessionId('missing-session')
			})
		).resolves.toBeNull();
	});
});

class FakeTranscriptionProvider implements TranscriptionProviderPort {
	readonly requests: unknown[] = [];

	async startTranscription(
		request: Parameters<TranscriptionProviderPort['startTranscription']>[0]
	) {
		this.requests.push(request);
		return draftTranscriptOutcome({
			...jobReference(),
			attemptId: request.attemptId,
			transcriptReferenceId: transcriptDraftReferenceId('transcript-draft-001'),
			sourceRawAudioReferenceId: request.rawAudio.referenceId,
			language: request.vocabularyContext.primaryLanguage,
			producedAt: '2026-06-17T10:10:00.000Z',
			segments: [{ text: 'transcript content mentions Strahd' }]
		});
	}
}

class FakeCampaignLogGenerationProvider implements CampaignLogGenerationProviderPort {
	readonly requests: unknown[] = [];

	async generateCampaignLog(
		request: Parameters<CampaignLogGenerationProviderPort['generateCampaignLog']>[0]
	) {
		this.requests.push(request);
		return draftCampaignLogOutcome({
			...jobReference(),
			attemptId: request.attemptId,
			campaignLogReferenceId: campaignLogDraftReferenceId('campaign-log-draft-001'),
			sourceTranscriptReferenceId: request.transcript.transcriptReferenceId,
			schemaVersion: 'campaign_log.v1',
			language: request.transcript.language,
			producedAt: '2026-06-17T10:11:00.000Z',
			sections: {
				recap: { description: 'campaign log content' },
				keyEvents: [],
				npcsEncountered: [],
				locationsVisited: [],
				questUpdates: [],
				lootRewards: [],
				characterMoments: [],
				unresolvedQuestions: [],
				nextSessionHooks: []
			},
			uncertainties: []
		});
	}
}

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

function deterministicQueueOptions() {
	let nextAttempt = 1;

	return {
		createAttemptId: () => `queue-attempt-${String(nextAttempt++).padStart(3, '0')}`,
		now: () => '2026-06-17T10:00:00.000Z'
	};
}

function deterministicStatusOptions() {
	let nextRecord = 1;

	return {
		createOperationalRecordId: () => `processing-op-${nextRecord++}`,
		now: () => '2026-06-17T10:00:00.000Z'
	};
}

function sequenceClock(values: string[]) {
	let next = 0;

	return {
		now: () => values[next++] ?? values.at(-1) ?? '2026-06-17T10:00:00.000Z'
	};
}

function jobReference() {
	return {
		jobId: processingJobId('processing-job-001'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
	};
}

function sessionLookup() {
	return {
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
	};
}

function queuedUploadJobReference() {
	return {
		jobId: processingJobId('processing-job-upload-attempt-001'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
	};
}

function rawAudio() {
	return {
		referenceId: 'raw-audio-upload-attempt-001',
		storageKey: 'private/raw-audio/campaign-m001/session-001/session-001.webm',
		fileName: 'session-001.webm',
		contentType: 'audio/webm',
		sizeBytes: 50_000_000,
		durationSeconds: 7200
	};
}

function acceptedUpload() {
	return {
		state: 'uploaded' as const,
		campaignId: recordCampaignId('campaign-m001'),
		sessionId: recordCampaignSessionId('session-001'),
		uploadAttemptId: sessionAudioUploadAttemptId('upload-attempt-001'),
		file: {
			fileName: 'session-001.webm',
			contentType: 'audio/webm',
			sizeBytes: 50_000_000,
			partCount: 5
		},
		rawAudio: rawAudio(),
		uploadedBy: authenticatedPersonId('person-001'),
		uploadedAt: '2026-06-17T09:59:00.000Z'
	};
}

function vocabularyContext() {
	return {
		primaryLanguage: 'fr',
		preferredVocabulary: [{ text: 'Barovie' }]
	};
}
