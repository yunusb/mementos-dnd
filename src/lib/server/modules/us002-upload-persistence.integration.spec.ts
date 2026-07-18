import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { drizzle } from 'drizzle-orm/pglite';

import {
	authenticatedPerson,
	type CampaignRecordUploadActor,
	type CampaignSessionSummary
} from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignVocabularyHintId,
	campaignSessionId,
	sessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import { createCampaignRecordServiceApi } from '$lib/modules/campaign-record/core/service';
import {
	emptyLatestPublishedSessionRecordReader,
	emptySessionMaterialReader,
	type CampaignRecordAccessDecision,
	type CampaignRecordAccessPort,
	type CompletedMultipartUpload,
	type CompletedUploadPart,
	type MediaValidationResult,
	type MediaValidationPort,
	type MultipartObjectStoragePort,
	type MultipartUploadCompletion,
	type MultipartUploadInitiation,
	type SessionProcessingStartRequest,
	type SessionProcessingStartPort,
	type VisibleCampaignSessionsAuthorization
} from '$lib/modules/campaign-record/core/spi';
import * as schema from '$lib/server/db/schema';
import { DrizzleSessionAudioUploadRepository } from '$lib/server/modules/campaign-record/infra/repo-upload-drizzle';

describe('US-002 upload persistence adapters', () => {
	it('applies US-002 upload migrations with explicit Campaign Record owned tables', async () => {
		expect.hasAssertions();

		const { client } = await createMigratedDatabase();

		const tables = await client.query<{ table_name: string }>(
			`
				select table_name
				from information_schema.tables
				where table_schema = 'public'
				order by table_name
			`
		);

		expect(tables.rows.map((row) => row.table_name)).toEqual(
			expect.arrayContaining([
				'campaign_record_upload_attempts',
				'campaign_record_retained_raw_audio_references',
				'campaign_record_accepted_uploads',
				'campaign_record_upload_operational_records'
			])
		);
	});

	it('persists the upload lifecycle and accepted-upload count through core contracts', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		const ids = testIds();
		const repository = new DrizzleSessionAudioUploadRepository(db, deterministicOptions());
		const processing = new FakeSessionProcessingStartPort();
		const service = createUploadService({ ids, repository, processing });

		const initiated = await service.initiateSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			file: acceptedFile()
		});

		expect(initiated).toMatchObject({
			ok: true,
			upload: { state: 'pending_multipart_upload' }
		});
		if (!initiated.ok) {
			return;
		}

		await expect(
			repository.getUploadAttempt({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				uploadAttemptId: initiated.upload.uploadAttemptId
			})
		).resolves.toMatchObject({
			state: 'pending_multipart_upload',
			file: {
				fileName: 'session-001.webm',
				contentType: 'audio/webm',
				sizeBytes: 50_000_000
			}
		});

		const completed = await service.completeSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: initiated.upload.uploadAttemptId,
			completedParts: completeParts(3)
		});

		expect(completed).toMatchObject({
			ok: true,
			upload: {
				state: 'uploaded',
				rawAudio: {
					referenceId: 'raw-audio-upload-attempt-001',
					storageKey: 'private/raw-audio/upload-attempt-001',
					fileName: 'session-001.webm',
					contentType: 'audio/webm',
					sizeBytes: 50_000_000,
					durationSeconds: 7200
				}
			}
		});
		expect(processing.starts).toHaveLength(1);

		await expect(
			repository.countAcceptedUploads({
				personId: ids.memberId,
				campaignId: ids.campaignId
			})
		).resolves.toBe(1);

		const records = await db.select().from(schema.campaignRecordUploadOperationalRecords);
		expect(records).toEqual([
			expect.objectContaining({
				eventType: 'upload_attempt_created',
				personId: 'person-member',
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				uploadAttemptId: 'upload-attempt-001',
				uploadState: 'pending_multipart_upload',
				fileName: 'session-001.webm',
				contentType: 'audio/webm',
				sizeBytes: 50_000_000,
				durationSeconds: null,
				failureClass: null,
				failureReason: null
			}),
			expect.objectContaining({
				eventType: 'upload_accepted',
				personId: 'person-member',
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				uploadAttemptId: 'upload-attempt-001',
				uploadState: 'uploaded',
				fileName: 'session-001.webm',
				contentType: 'audio/webm',
				sizeBytes: 50_000_000,
				durationSeconds: 7200,
				failureClass: null,
				failureReason: null
			})
		]);
		expect(records.map((record) => record.eventType)).toStrictEqual([
			'upload_attempt_created',
			'upload_accepted'
		]);
		const retained = await db.select().from(schema.campaignRecordRetainedRawAudioReferences);
		expect(retained).toEqual([
			expect.objectContaining({
				referenceId: 'raw-audio-upload-attempt-001',
				storageKey: 'private/raw-audio/upload-attempt-001',
				fileName: 'session-001.webm',
				contentType: 'audio/webm',
				sizeBytes: 50_000_000,
				durationSeconds: 7200
			})
		]);
		for (const record of records) {
			expect(Object.keys(record)).not.toContain('storageKey');
			expect(Object.keys(record)).not.toContain('rawAudioStorageKey');
			expect(Object.keys(record)).not.toContain('objectUrl');
		}
		expect(JSON.stringify(records)).not.toContain('private/raw-audio/upload-attempt-001');
		expect(JSON.stringify(records)).not.toContain('downloadUrl');
		expect(JSON.stringify(records)).not.toContain('raw audio bytes');
	});

	it('uses persisted accepted-upload count to deny a fourth non-admin upload without counting rejected attempts', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		const ids = testIds();
		const repository = new DrizzleSessionAudioUploadRepository(db, deterministicOptions());
		await seedAcceptedUploadCount(repository, ids, 3);
		const storage = new FakeMultipartObjectStoragePort();
		const service = createUploadService({ ids, repository, storage });

		const initiated = await service.initiateSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			file: acceptedFile()
		});

		expect(initiated.ok).toBe(true);
		if (!initiated.ok) {
			return;
		}

		const denied = await service.completeSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: initiated.upload.uploadAttemptId,
			completedParts: completeParts(3)
		});

		expect(denied).toStrictEqual({
			ok: false,
			reason: 'upload_limit_exceeded'
		});
		expect(storage.completions).toStrictEqual([]);
		await expect(
			repository.countAcceptedUploads({
				personId: ids.memberId,
				campaignId: ids.campaignId
			})
		).resolves.toBe(3);

		const records = await db.select().from(schema.campaignRecordUploadOperationalRecords);
		const guardrailRecord = records.at(-1);
		expect(guardrailRecord).toMatchObject({
			eventType: 'upload_guardrail_denied',
			personId: 'person-member',
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			uploadAttemptId: 'upload-attempt-001',
			uploadState: 'rejected',
			fileName: 'session-001.webm',
			contentType: 'audio/webm',
			sizeBytes: 50_000_000,
			durationSeconds: null,
			failureClass: 'guardrail_denied',
			failureReason: 'upload_limit_exceeded'
		});
		expect(JSON.stringify(guardrailRecord)).not.toContain('private/raw-audio');
		expect(JSON.stringify(guardrailRecord)).not.toContain('downloadUrl');
	});

	it('lets an admin or billing-exempt actor bypass persisted guardrail count', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		const ids = testIds();
		const repository = new DrizzleSessionAudioUploadRepository(db, deterministicOptions());
		await seedAcceptedUploadCount(repository, ids, 3);
		const service = createUploadService({ ids, repository });

		const initiated = await service.initiateSessionAudioUpload({
			actor: exemptActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			file: acceptedFile()
		});

		expect(initiated.ok).toBe(true);
		if (!initiated.ok) {
			return;
		}

		const completed = await service.completeSessionAudioUpload({
			actor: exemptActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: initiated.upload.uploadAttemptId,
			completedParts: completeParts(3)
		});

		expect(completed).toMatchObject({ ok: true, upload: { state: 'uploaded' } });
		await expect(
			repository.countAcceptedUploads({
				personId: ids.memberId,
				campaignId: ids.campaignId
			})
		).resolves.toBe(4);
	});

	it('records failed validation and abort operational records without private content', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		const ids = testIds();
		const repository = new DrizzleSessionAudioUploadRepository(db, deterministicOptions());
		const failingValidation = new FakeMediaValidationPort({
			ok: false,
			reason: 'duration_too_long',
			durationSeconds: 21_601
		});
		const service = createUploadService({ ids, repository, mediaValidation: failingValidation });
		const initiated = await service.initiateSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			file: acceptedFile()
		});

		expect(initiated.ok).toBe(true);
		if (!initiated.ok) {
			return;
		}

		await service.completeSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: initiated.upload.uploadAttemptId,
			completedParts: completeParts(3)
		});

		const abortService = createUploadService({
			ids,
			repository,
			idsPortValue: sessionAudioUploadAttemptId('upload-attempt-aborted')
		});
		const abortInitiated = await abortService.initiateSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			file: acceptedFile()
		});

		expect(abortInitiated.ok).toBe(true);
		if (!abortInitiated.ok) {
			return;
		}

		await abortService.abortSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: abortInitiated.upload.uploadAttemptId
		});

		const records = await db.select().from(schema.campaignRecordUploadOperationalRecords);
		expect(records.map((record) => record.eventType)).toContain('upload_validation_failed');
		expect(records.map((record) => record.eventType)).toContain('upload_aborted');
		const serialized = JSON.stringify(records);
		expect(serialized).not.toContain('private/raw-audio/upload-attempt-001');
		expect(serialized).not.toContain('downloadUrl');
		expect(serialized).not.toContain('raw audio bytes');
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
		'../db/migrations/0014_us019_abandoned_processing_columns.sql'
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

function createUploadService(input: {
	ids: ReturnType<typeof testIds>;
	repository: DrizzleSessionAudioUploadRepository;
	storage?: FakeMultipartObjectStoragePort;
	mediaValidation?: FakeMediaValidationPort;
	processing?: FakeSessionProcessingStartPort;
	idsPortValue?: ReturnType<typeof sessionAudioUploadAttemptId>;
}) {
	return createCampaignRecordServiceApi({
		access: new FakeCampaignRecordUploadAccessPort(),
		sessionMaterials: emptySessionMaterialReader,
		publishedRecords: emptyLatestPublishedSessionRecordReader,
		uploads: input.repository,
		acceptedUploads: input.repository,
		objectStorage: input.storage ?? new FakeMultipartObjectStoragePort(),
		mediaValidation: input.mediaValidation ?? new FakeMediaValidationPort(),
		sessionProcessing: input.processing ?? new FakeSessionProcessingStartPort(),
		clock: { now: () => '2026-06-07T12:00:00.000Z' },
		ids: {
			nextSessionAudioUploadAttemptId: () =>
				input.idsPortValue ?? sessionAudioUploadAttemptId('upload-attempt-001'),
			nextCampaignVocabularyHintId: () => campaignVocabularyHintId('vocabulary-hint-unused')
		}
	});
}

async function seedAcceptedUploadCount(
	repository: DrizzleSessionAudioUploadRepository,
	ids: ReturnType<typeof testIds>,
	count: number
) {
	for (let index = 1; index <= count; index += 1) {
		const uploadAttemptId = sessionAudioUploadAttemptId(`accepted-upload-${index}`);
		await repository.createPendingUpload({
			state: 'pending_multipart_upload',
			campaignId: ids.campaignId,
			sessionId: campaignSessionId(`seed-session-${index}`),
			uploadAttemptId,
			file: acceptedFile(),
			initiatedBy: ids.memberId,
			initiatedAt: '2026-06-07T11:00:00.000Z'
		});
		await repository.markUploadAccepted({
			state: 'uploaded',
			campaignId: ids.campaignId,
			sessionId: campaignSessionId(`seed-session-${index}`),
			uploadAttemptId,
			file: acceptedFile(),
			rawAudio: {
				referenceId: `raw-audio-seed-${index}`,
				storageKey: `private/raw-audio/seed-${index}`,
				fileName: 'session-001.webm',
				contentType: 'audio/webm',
				sizeBytes: 50_000_000,
				durationSeconds: 7200
			},
			uploadedBy: ids.memberId,
			uploadedAt: '2026-06-07T11:30:00.000Z'
		});
	}
}

function deterministicOptions() {
	let nextRecord = 1;
	return {
		createOperationalRecordId: () => `upload-op-${nextRecord++}`
	};
}

class FakeCampaignRecordUploadAccessPort implements CampaignRecordAccessPort {
	async authorizeSessionRead(): Promise<CampaignRecordAccessDecision> {
		return { allowed: true, reason: 'campaign_member' };
	}

	async authorizeMaterialRead(): Promise<CampaignRecordAccessDecision> {
		return { allowed: true, reason: 'campaign_member' };
	}

	async authorizeSessionUpload(): Promise<CampaignRecordAccessDecision> {
		return { allowed: true, reason: 'campaign_member' };
	}

	async filterVisibleSessions(
		query: VisibleCampaignSessionsAuthorization
	): Promise<{ visibleSessions: CampaignSessionSummary[] }> {
		return { visibleSessions: [...query.sessions] };
	}
}

class FakeMultipartObjectStoragePort implements MultipartObjectStoragePort {
	readonly completions: MultipartUploadCompletion[] = [];

	async initiateMultipartUpload(initiation: MultipartUploadInitiation) {
		return {
			uploadAttemptId: initiation.uploadAttemptId,
			parts: Array.from({ length: initiation.file.partCount }, (_, index) => ({
				partNumber: index + 1,
				uploadToken: `part-${index + 1}-token`,
				expiresAt: '2026-06-07T12:15:00.000Z'
			})),
			expiresAt: '2026-06-07T12:15:00.000Z'
		};
	}

	async completeMultipartUpload(
		completion: MultipartUploadCompletion
	): Promise<CompletedMultipartUpload> {
		this.completions.push(completion);
		return {
			ok: true,
			retainedObject: {
				referenceId: `raw-audio-${String(completion.uploadAttemptId)}`,
				storageKey: `private/raw-audio/${String(completion.uploadAttemptId)}`,
				fileName: 'session-001.webm',
				contentType: 'audio/webm',
				sizeBytes: 50_000_000
			}
		};
	}

	async abortMultipartUpload(): Promise<void> {}
}

class FakeMediaValidationPort implements MediaValidationPort {
	constructor(
		private readonly result: MediaValidationResult = {
			ok: true as const,
			metadata: {
				contentType: 'audio/webm',
				sizeBytes: 50_000_000,
				durationSeconds: 7200
			}
		}
	) {}

	async validateRetainedAudio(): Promise<MediaValidationResult> {
		return this.result;
	}
}

class FakeSessionProcessingStartPort implements SessionProcessingStartPort {
	readonly starts: SessionProcessingStartRequest[] = [];

	async startProcessing(request: SessionProcessingStartRequest) {
		this.starts.push(request);
		return { status: 'processing_started' as const, idempotentReplay: false };
	}
}

function standardActor(
	personId: ReturnType<typeof authenticatedPersonId>
): CampaignRecordUploadActor {
	return {
		person: authenticatedPerson(personId),
		uploadLimitExempt: false
	};
}

function exemptActor(
	personId: ReturnType<typeof authenticatedPersonId>
): CampaignRecordUploadActor {
	return {
		person: authenticatedPerson(personId),
		uploadLimitExempt: true
	};
}

function acceptedFile() {
	return {
		fileName: 'session-001.webm',
		contentType: 'audio/webm',
		sizeBytes: 50_000_000,
		partCount: 3
	};
}

function completeParts(count: number): CompletedUploadPart[] {
	return Array.from({ length: count }, (_, index) => ({
		partNumber: index + 1,
		etag: `etag-${index + 1}`,
		sizeBytes: 10_000_000
	}));
}

function testIds() {
	return {
		memberId: authenticatedPersonId('person-member'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
	};
}
