import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { afterEach, describe, expect, it } from 'vitest';

import { authenticatedPerson } from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignSessionId,
	sessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import {
	allowancePersonId,
	moneyMinorUnits,
	processedAudioSeconds,
	processingAllowanceIdempotencyKey,
	processingAllowancePolicy,
	processingAllowanceReservationId,
	processingUsageId
} from '$lib/modules/session-processing/core/api';
import { createSessionProcessingServiceApi } from '$lib/modules/session-processing/core/service';
import {
	processingAttemptId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import * as schema from '$lib/server/db/schema';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import { FakeMediaValidationAdapter } from '$lib/server/modules/campaign-record/infra/media-validation-fake';
import { PrivateLocalMultipartObjectStorageAdapter } from '$lib/server/modules/campaign-record/infra/object-storage-private-local';
import { SessionProcessingServiceAbandonmentPort } from '$lib/server/modules/campaign-record/infra/session-processing-abandonment-port';
import { SessionProcessingServiceStatusReader } from '$lib/server/modules/campaign-record/infra/session-processing-status-reader';
import { createDrizzleCampaignRecordServiceApi } from '$lib/server/modules/campaign-record/wiring';
import { DrizzleProcessingQueueRepository } from '$lib/server/modules/session-processing/infra/repo-processing-queue-drizzle';
import { DrizzleProcessingStatusRepository } from '$lib/server/modules/session-processing/infra/repo-processing-status-drizzle';
import { SessionProcessingQueueStartPort } from '$lib/server/modules/session-processing/infra/session-processing-queue-start-port';
import { createDrizzleProcessingAllowanceRuntime } from '$lib/server/modules/session-processing/wiring';

const roots: string[] = [];

describe('US024-T003 retained-audio recovery composition', () => {
	afterEach(async () => {
		await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
	});

	it('retains denied audio, retries after renewal without transfer, and releases queued work on deletion', async () => {
		const { db } = await createMigratedDatabase();
		await seedCampaign(db);
		const root = await mkdtemp(path.join(tmpdir(), 'mementos-us024-recovery-'));
		roots.push(root);
		const clock = new MutableClock('2026-07-18T12:00:00.000Z');
		const policy = processingAllowancePolicy({
			rollingWindowSeconds: 30 * 24 * 60 * 60,
			userAudioLimitSeconds: processedAudioSeconds(3_600),
			deploymentCostLimitMinorUnits: moneyMinorUnits(10_000),
			currency: 'EUR'
		});
		const allowance = createDrizzleProcessingAllowanceRuntime({ db, clock, policy });
		await persistPriorUsage(allowance.service);
		const statuses = new DrizzleProcessingStatusRepository(db, { now: clock.now.bind(clock) });
		const queue = new DrizzleProcessingQueueRepository(db, { now: clock.now.bind(clock) });
		const sessionProcessing = createSessionProcessingServiceApi({ statuses, clock });
		const storage = new PrivateLocalMultipartObjectStorageAdapter({
			rootDirectory: root,
			now: clock.now.bind(clock),
			createUploadToken: ({ uploadAttemptId, partNumber }) =>
				`token-${String(uploadAttemptId)}-${partNumber}`
		});
		const activation = new SessionProcessingQueueStartPort({
			sessionProcessing,
			queue,
			clock,
			maxAttempts: 3,
			allowance: allowance.service,
			allowancePolicyRepository: allowance.ledger,
			allowancePolicy: policy,
			transcriptionReservationCostMinorUnits: 100
		});
		const processingReader = new SessionProcessingServiceStatusReader(
			sessionProcessing,
			allowance.service
		);
		const campaignRecord = createDrizzleCampaignRecordServiceApi(db, {
			clock,
			nextUploadAttemptId: () => sessionAudioUploadAttemptId('upload-recovery-001'),
			createUploadOperationalRecordId: sequentialId('upload-operational'),
			objectStorage: storage,
			mediaValidation: new FakeMediaValidationAdapter({ defaultDurationSeconds: 600 }),
			processingStatuses: processingReader,
			processingActivations: processingReader,
			sessionProcessing: activation,
			sessionProcessingAbandonment: new SessionProcessingServiceAbandonmentPort(
				sessionProcessing,
				undefined,
				allowance.service
			)
		});
		const actor = {
			person: authenticatedPerson(authenticatedPersonId('person-member')),
			isAdmin: false,
			billingControlsEnabled: false
		};
		const initiated = await campaignRecord.initiateSessionAudioUpload({
			actor,
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-001'),
			file: {
				fileName: 'renewal.webm',
				contentType: 'audio/webm',
				sizeBytes: 12,
				partCount: 2
			}
		});
		expect(initiated.ok).toBe(true);
		if (!initiated.ok) throw new Error('expected upload initiation');
		const first = await storage.uploadPart({
			uploadAttemptId: initiated.upload.uploadAttemptId,
			partNumber: 1,
			uploadToken: initiated.uploadInstructions.parts[0]?.uploadToken ?? '',
			sizeBytes: 6,
			value: new Uint8Array([1, 2, 3, 4, 5, 6])
		});
		const second = await storage.uploadPart({
			uploadAttemptId: initiated.upload.uploadAttemptId,
			partNumber: 2,
			uploadToken: initiated.uploadInstructions.parts[1]?.uploadToken ?? '',
			sizeBytes: 6,
			value: new Uint8Array([7, 8, 9, 10, 11, 12])
		});

		const completed = await campaignRecord.completeSessionAudioUpload({
			actor,
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-001'),
			uploadAttemptId: initiated.upload.uploadAttemptId,
			completedParts: [first, second]
		});
		expect(completed).toMatchObject({
			ok: true,
			processing: {
				status: 'user_allowance_unavailable',
				remainingAudioSeconds: 300,
				nextAudioRenewalAt: '2026-08-16T12:00:00.000Z'
			}
		});
		if (!completed.ok || completed.upload.state !== 'uploaded') {
			throw new Error('expected retained upload completion');
		}
		const retainedPath = path.join(root, completed.upload.rawAudio.storageKey);
		await expect(readFile(retainedPath)).resolves.toEqual(
			Buffer.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
		);
		await expect(stat(path.join(root, '.multipart', 'upload-recovery-001'))).rejects.toMatchObject({
			code: 'ENOENT'
		});
		expect(await db.select().from(schema.sessionProcessingQueueJobs)).toHaveLength(0);
		await expect(
			campaignRecord.openCampaignSession({
				person: actor.person,
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001')
			})
		).resolves.toMatchObject({
			ok: true,
			session: {
				processingStatus: null,
				processingActivation: {
					status: 'user_allowance_unavailable',
					remainingAudioSeconds: 300,
					nextAudioRenewalAt: '2026-08-16T12:00:00.000Z',
					retryAvailable: false,
					updatedAt: '2026-07-18T12:00:00.000Z'
				}
			}
		});

		clock.value = '2026-08-16T12:00:00.001Z';
		await expect(
			campaignRecord.openCampaignSession({
				person: actor.person,
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001')
			})
		).resolves.toMatchObject({
			ok: true,
			session: {
				processingActivation: {
					status: 'user_allowance_unavailable',
					retryAvailable: true
				}
			}
		});
		await expect(
			campaignRecord.retryRetainedAudioProcessing({
				person: actor.person,
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001')
			})
		).resolves.toMatchObject({
			ok: true,
			processing: { status: 'processing_started', idempotentReplay: false }
		});
		await expect(
			campaignRecord.retryRetainedAudioProcessing({
				person: actor.person,
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001')
			})
		).resolves.toMatchObject({
			ok: true,
			processing: { status: 'processing_started', idempotentReplay: true }
		});
		expect(await db.select().from(schema.sessionProcessingQueueJobs)).toHaveLength(1);
		expect(
			(await db.select().from(schema.sessionProcessingAllowanceReservations)).filter(
				(record) => record.status === 'active'
			)
		).toHaveLength(1);

		await expect(
			campaignRecord.deleteUnpublishedSessionDraft({
				person: actor.person,
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001')
			})
		).resolves.toMatchObject({ ok: true, deletion: { sessionId: 'session-001' } });
		expect(await db.select().from(schema.campaignRecordRetainedRawAudioReferences)).toHaveLength(0);
		expect(await db.select().from(schema.campaignRecordRawAudioCleanupIntents)).toStrictEqual([
			expect.objectContaining({
				referenceId: completed.upload.rawAudio.referenceId,
				reason: 'unpublished_session_deleted'
			})
		]);
		expect(await db.select().from(schema.sessionProcessingQueueJobs)).toStrictEqual([
			expect.objectContaining({ state: 'abandoned' })
		]);
		expect(
			(await db.select().from(schema.sessionProcessingAllowanceReservations)).filter((record) =>
				record.idempotencyKey.includes('raw-audio-upload-recovery-001')
			)
		).toStrictEqual([
			expect.objectContaining({
				status: 'released',
				releaseReason: 'abandoned_before_provider_dispatch'
			})
		]);
	});
});

async function persistPriorUsage(
	service: ReturnType<typeof createDrizzleProcessingAllowanceRuntime>['service']
) {
	const jobId = processingJobId('processing-job-prior');
	const attemptId = processingAttemptId('processing-attempt-prior');
	const idempotencyKey = processingAllowanceIdempotencyKey({
		jobId,
		step: 'transcription',
		attemptId
	});
	await service.reserveProcessingAllowance({
		personId: allowancePersonId('person-member'),
		campaignId: campaignId('campaign-other'),
		sessionId: campaignSessionId('session-prior'),
		jobId,
		attemptId,
		step: 'transcription',
		reservationId: processingAllowanceReservationId('reservation-prior'),
		idempotencyKey,
		requestedAudioSeconds: processedAudioSeconds(3_300),
		requestedCostMinorUnits: moneyMinorUnits(100),
		currency: 'EUR'
	});
	await service.reconcileProcessingAllowance({
		personId: allowancePersonId('person-member'),
		idempotencyKey,
		usageId: processingUsageId('usage-prior'),
		outcome: 'succeeded',
		processedAudioSeconds: processedAudioSeconds(3_300),
		costMinorUnits: moneyMinorUnits(100),
		currency: 'EUR',
		occurredAt: '2026-07-17T12:00:00.000Z'
	});
}

async function seedCampaign(db: Us001DrizzleDatabase) {
	await db.insert(schema.campaignRecordCampaigns).values({
		id: 'campaign-m001',
		title: 'The Ashen Coast'
	});
	await db.insert(schema.campaignRecordSessions).values({
		campaignId: 'campaign-m001',
		id: 'session-001',
		title: 'The Broken Bridge'
	});
	await db.insert(schema.membershipCampaignMemberships).values({
		personId: 'person-member',
		campaignId: 'campaign-m001',
		status: 'active'
	});
}

class MutableClock {
	constructor(public value: string) {}
	now = () => this.value;
}

function sequentialId(prefix: string) {
	let next = 1;
	return () => `${prefix}-${String(next++).padStart(3, '0')}`;
}

async function createMigratedDatabase() {
	const client = new PGlite();
	const db = drizzle(client, { schema });
	const migrationFiles = [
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
		'0015_us020_processing_queue.sql',
		'0016_us020_audio_chunks.sql',
		'0017_us020_audio_chunk_provider_metadata.sql',
		'0018_us020_campaign_log_generation_attempts.sql',
		'0019_us020_better_auth_identity.sql',
		'0020_us024_processing_allowance.sql',
		'0021_us024_retained_audio_activation.sql',
		'0022_us024_worker_attempt_accounting.sql',
		'0024_us025_processing_safety.sql',
		'0026_us026_reliable_usage_backfill.sql'
	];
	for (const migrationFile of migrationFiles) {
		await client.exec(
			await readFile(
				fileURLToPath(new URL(`../db/migrations/${migrationFile}`, import.meta.url)),
				'utf8'
			)
		);
	}
	return { client, db };
}
