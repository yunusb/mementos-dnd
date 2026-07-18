import { describe, expect, it } from 'vitest';

import {
	authenticatedPerson,
	type CampaignRecordUploadActor,
	type CampaignSessionSummary,
	type SessionAudioUploadState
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
	type SessionProcessingStartRequest,
	type SessionProcessingStartPort,
	type UploadAttemptLookup,
	type VisibleCampaignSessionsAuthorization
} from '$lib/modules/campaign-record/core/spi';
import {
	FakeLocalMultipartObjectStorageAdapter,
	type LocalMultipartPartUploadInput
} from '$lib/server/modules/campaign-record/infra/object-storage-fake';
import {
	FakeMediaValidationAdapter,
	maxLocalSessionAudioDurationSeconds,
	maxLocalSessionAudioSizeBytes
} from '$lib/server/modules/campaign-record/infra/media-validation-fake';

describe('US-002 storage and media adapters', () => {
	it('initiates bounded local multipart instructions and completes to a private retained object', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const storage = new FakeLocalMultipartObjectStorageAdapter({
			now: () => '2026-06-07T12:00:00.000Z',
			uploadTtlSeconds: 900
		});

		const instructions = await storage.initiateMultipartUpload(uploadInitiation(ids));

		expect(instructions).toMatchObject({
			uploadAttemptId: ids.uploadAttemptId,
			expiresAt: '2026-06-07T12:15:00.000Z'
		});
		expect(instructions.parts.map((part) => part.partNumber)).toStrictEqual([1, 2, 3]);
		expect(new Set(instructions.parts.map((part) => part.uploadToken)).size).toBe(3);
		expect(JSON.stringify(instructions)).not.toMatch(/https?:\/\//);
		expect(JSON.stringify(instructions)).not.toContain('downloadUrl');

		const completedParts = await Promise.all(
			instructions.parts.map((part) =>
				storage.uploadPart({
					uploadAttemptId: ids.uploadAttemptId,
					partNumber: part.partNumber,
					uploadToken: part.uploadToken,
					sizeBytes: 10_000_000
				})
			)
		);
		const completed = await storage.completeMultipartUpload({
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: ids.uploadAttemptId,
			completedParts
		});

		expect(completed).toStrictEqual({
			ok: true,
			retainedObject: {
				referenceId: 'raw-audio-upload-attempt-001',
				storageKey:
					'private/raw-audio/campaign-m001/session-001/upload-attempt-001/session-001.webm',
				fileName: 'session-001.webm',
				contentType: 'audio/webm',
				sizeBytes: 50_000_000
			}
		});
		expect(JSON.stringify(completed)).not.toMatch(/https?:\/\//);
	});

	it('rejects incomplete local multipart completion and prevents completion after abort', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const storage = new FakeLocalMultipartObjectStorageAdapter({
			now: () => '2026-06-07T12:00:00.000Z'
		});
		const instructions = await storage.initiateMultipartUpload(uploadInitiation(ids));
		const firstPart = await storage.uploadPart(partUpload(ids, instructions.parts[0]));

		await expect(
			storage.completeMultipartUpload({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				uploadAttemptId: ids.uploadAttemptId,
				completedParts: [firstPart]
			})
		).resolves.toStrictEqual({ ok: false, reason: 'incomplete_multipart_upload' });

		const remainingParts = await Promise.all(
			instructions.parts.slice(1).map((part) => storage.uploadPart(partUpload(ids, part)))
		);
		await storage.abortMultipartUpload({
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: ids.uploadAttemptId
		});

		await expect(
			storage.completeMultipartUpload({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				uploadAttemptId: ids.uploadAttemptId,
				completedParts: [firstPart, ...remainingParts]
			})
		).resolves.toStrictEqual({ ok: false, reason: 'incomplete_multipart_upload' });
	});

	it('scans and removes expired multipart artifacts without exposing storage keys', async () => {
		expect.hasAssertions();

		let now = '2026-06-07T12:00:00.000Z';
		const ids = testIds();
		const storage = new FakeLocalMultipartObjectStorageAdapter({
			now: () => now,
			uploadTtlSeconds: 900
		});
		await storage.initiateMultipartUpload(uploadInitiation(ids));

		await expect(
			storage.scanExpiredMultipartArtifacts({
				cutoff: now,
				maxEntries: 10,
				afterCursor: null
			})
		).resolves.toMatchObject({ artifacts: [], scannedEntries: 1, hasMore: false });

		now = '2026-06-07T12:16:00.000Z';

		const scan = await storage.scanExpiredMultipartArtifacts({
			cutoff: now,
			maxEntries: 10,
			afterCursor: null
		});
		expect(scan).toMatchObject({
			artifacts: [
				{
					uploadAttemptId: ids.uploadAttemptId,
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				}
			],
			scannedEntries: 1,
			hasMore: false
		});
		expect(JSON.stringify(scan)).not.toContain('private/raw-audio');
		await expect(storage.cleanupMultipartArtifacts(scan.artifacts[0]!)).resolves.toStrictEqual({
			outcome: 'removed'
		});
		await expect(storage.cleanupMultipartArtifacts(scan.artifacts[0]!)).resolves.toStrictEqual({
			outcome: 'already_absent'
		});
	});

	it('validates fake media metadata and maps failures to core upload rejection reasons', async () => {
		expect.hasAssertions();

		const accepted = new FakeMediaValidationAdapter({ defaultDurationSeconds: 7200 });

		await expect(
			accepted.validateRetainedAudio({
				retainedObject: retainedObject(),
				expectedFile: acceptedFile()
			})
		).resolves.toStrictEqual({
			ok: true,
			metadata: {
				contentType: 'audio/webm',
				sizeBytes: 50_000_000,
				durationSeconds: 7200
			}
		});

		await expect(
			accepted.validateRetainedAudio({
				retainedObject: {
					...retainedObject(),
					fileName: 'session-001.wav',
					contentType: 'audio/wav'
				},
				expectedFile: { ...acceptedFile(), fileName: 'session-001.wav', contentType: 'audio/wav' }
			})
		).resolves.toStrictEqual({ ok: false, reason: 'unsupported_format' });

		await expect(
			accepted.validateRetainedAudio({
				retainedObject: { ...retainedObject(), sizeBytes: maxLocalSessionAudioSizeBytes + 1 },
				expectedFile: acceptedFile()
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'file_too_large',
			sizeBytes: maxLocalSessionAudioSizeBytes + 1
		});

		await expect(
			new FakeMediaValidationAdapter({
				defaultDurationSeconds: maxLocalSessionAudioDurationSeconds + 1
			}).validateRetainedAudio({
				retainedObject: retainedObject(),
				expectedFile: acceptedFile()
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'duration_too_long',
			durationSeconds: maxLocalSessionAudioDurationSeconds + 1
		});
	});

	it('lets the core upload service complete accepted uploads through deterministic local adapters', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const uploads = new InMemorySessionAudioUploadRepository();
		const storage = new FakeLocalMultipartObjectStorageAdapter({
			now: () => '2026-06-07T12:00:00.000Z'
		});
		const processing = new FakeSessionProcessingStartPort();
		const service = createUploadService({ ids, uploads, storage, processing });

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

		const completedParts = await Promise.all(
			initiated.uploadInstructions.parts.map((part) =>
				storage.uploadPart({
					uploadAttemptId: initiated.upload.uploadAttemptId,
					partNumber: part.partNumber,
					uploadToken: part.uploadToken,
					sizeBytes: 10_000_000
				})
			)
		);
		const completed = await service.completeSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: initiated.upload.uploadAttemptId,
			completedParts
		});

		expect(completed).toMatchObject({
			ok: true,
			upload: {
				state: 'uploaded',
				rawAudio: {
					referenceId: 'raw-audio-upload-attempt-001',
					fileName: 'session-001.webm',
					contentType: 'audio/webm',
					sizeBytes: 50_000_000,
					durationSeconds: 7200
				}
			}
		});
		expect(processing.starts).toHaveLength(1);
	});
});

class InMemorySessionAudioUploadRepository {
	private readonly uploadStates = new Map<string, SessionAudioUploadState>();

	async createPendingUpload(state: SessionAudioUploadState): Promise<void> {
		this.uploadStates.set(String(state.uploadAttemptId), state);
	}

	async getUploadAttempt(lookup: UploadAttemptLookup): Promise<SessionAudioUploadState | null> {
		return this.uploadStates.get(String(lookup.uploadAttemptId)) ?? null;
	}

	async markUploadFailedValidation(state: SessionAudioUploadState): Promise<void> {
		this.uploadStates.set(String(state.uploadAttemptId), state);
	}

	async markUploadAborted(state: SessionAudioUploadState): Promise<void> {
		this.uploadStates.set(String(state.uploadAttemptId), state);
	}

	async markUploadAccepted(state: SessionAudioUploadState): Promise<void> {
		this.uploadStates.set(String(state.uploadAttemptId), state);
	}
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

class FakeSessionProcessingStartPort implements SessionProcessingStartPort {
	readonly starts: SessionProcessingStartRequest[] = [];

	async startProcessing(request: SessionProcessingStartRequest) {
		this.starts.push(request);
		return { status: 'processing_started' as const, idempotentReplay: false };
	}
}

function createUploadService(input: {
	ids: ReturnType<typeof testIds>;
	uploads: InMemorySessionAudioUploadRepository;
	storage: FakeLocalMultipartObjectStorageAdapter;
	processing: FakeSessionProcessingStartPort;
}) {
	return createCampaignRecordServiceApi({
		access: new FakeCampaignRecordUploadAccessPort(),
		sessionMaterials: emptySessionMaterialReader,
		publishedRecords: emptyLatestPublishedSessionRecordReader,
		uploads: input.uploads,
		objectStorage: input.storage,
		mediaValidation: new FakeMediaValidationAdapter({ defaultDurationSeconds: 7200 }),
		sessionProcessing: input.processing,
		clock: { now: () => '2026-06-07T12:00:00.000Z' },
		ids: {
			nextSessionAudioUploadAttemptId: () => input.ids.uploadAttemptId,
			nextCampaignVocabularyHintId: () => campaignVocabularyHintId('vocabulary-hint-unused')
		}
	});
}

function uploadInitiation(ids: ReturnType<typeof testIds>) {
	return {
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		uploadAttemptId: ids.uploadAttemptId,
		file: acceptedFile(),
		initiatedAt: '2026-06-07T12:00:00.000Z'
	};
}

function partUpload(
	ids: ReturnType<typeof testIds>,
	part: { partNumber: number; uploadToken: string }
): LocalMultipartPartUploadInput {
	return {
		uploadAttemptId: ids.uploadAttemptId,
		partNumber: part.partNumber,
		uploadToken: part.uploadToken,
		sizeBytes: 10_000_000
	};
}

function retainedObject() {
	return {
		referenceId: 'raw-audio-upload-attempt-001',
		storageKey: 'private/raw-audio/campaign-m001/session-001/upload-attempt-001/session-001.webm',
		fileName: 'session-001.webm',
		contentType: 'audio/webm',
		sizeBytes: 50_000_000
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

function standardActor(
	personId: ReturnType<typeof authenticatedPersonId>
): CampaignRecordUploadActor {
	return {
		person: authenticatedPerson(personId)
	};
}

function testIds() {
	return {
		memberId: authenticatedPersonId('person-member'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		uploadAttemptId: sessionAudioUploadAttemptId('upload-attempt-001')
	};
}
