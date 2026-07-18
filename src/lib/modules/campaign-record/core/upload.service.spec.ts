import { describe, expect, it } from 'vitest';

import {
	authenticatedPerson,
	type CampaignRecordUploadActor,
	type CampaignSessionSummary,
	type CampaignVocabularyHint,
	type SessionAudioUploadState
} from './domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignVocabularyHintId,
	campaignSessionId,
	sessionAudioUploadAttemptId
} from './domain/value-objects';
import { createCampaignRecordServiceApi } from './service';
import { emptyLatestPublishedSessionRecordReader, emptySessionMaterialReader } from './spi';
import type {
	AcceptedUploadCounter,
	CampaignRecordAccessDecision,
	CampaignRecordAccessPort,
	CampaignSessionUploadAuthorization,
	ClockPort,
	CompletedMultipartUpload,
	CompletedUploadPart,
	MediaValidationPort,
	MediaValidationResult,
	MultipartObjectStoragePort,
	MultipartUploadCompletion,
	MultipartUploadInitiation,
	CampaignVocabularyHintsLookup,
	CampaignVocabularyHintRepository,
	SessionAudioUploadRepository,
	SessionProcessingStartPort,
	SessionProcessingStartRequest,
	SessionProcessingActivationResult,
	UploadAttemptLookup,
	VisibleCampaignSessionsAuthorization
} from './spi';

class FakeCampaignRecordUploadAccessPort implements CampaignRecordAccessPort {
	readonly uploadChecks: CampaignSessionUploadAuthorization[] = [];

	constructor(
		private readonly decision: CampaignRecordAccessDecision = {
			allowed: true,
			reason: 'campaign_member'
		}
	) {}

	async authorizeSessionRead(): Promise<CampaignRecordAccessDecision> {
		return this.decision;
	}

	async authorizeMaterialRead(): Promise<CampaignRecordAccessDecision> {
		return this.decision;
	}

	async authorizeSessionUpload(
		query: CampaignSessionUploadAuthorization
	): Promise<CampaignRecordAccessDecision> {
		this.uploadChecks.push(query);
		return this.decision;
	}

	async filterVisibleSessions(
		query: VisibleCampaignSessionsAuthorization
	): Promise<{ visibleSessions: CampaignSessionSummary[] }> {
		return this.decision.allowed
			? { visibleSessions: [...query.sessions] }
			: { visibleSessions: [] };
	}
}

class FakeSessionAudioUploadRepository implements SessionAudioUploadRepository {
	readonly uploadStates = new Map<string, SessionAudioUploadState>();
	readonly acceptedUploads: SessionAudioUploadState[] = [];

	async createPendingUpload(state: SessionAudioUploadState): Promise<void> {
		this.uploadStates.set(String(state.uploadAttemptId), state);
	}

	async getUploadAttempt(lookup: UploadAttemptLookup): Promise<SessionAudioUploadState | null> {
		return this.uploadStates.get(String(lookup.uploadAttemptId)) ?? null;
	}

	async markUploadRejected(state: SessionAudioUploadState): Promise<void> {
		this.uploadStates.set(String(state.uploadAttemptId), state);
	}

	async markUploadFailedValidation(state: SessionAudioUploadState): Promise<void> {
		this.uploadStates.set(String(state.uploadAttemptId), state);
	}

	async markUploadAborted(state: SessionAudioUploadState): Promise<void> {
		this.uploadStates.set(String(state.uploadAttemptId), state);
	}

	async markUploadAccepted(state: SessionAudioUploadState): Promise<void> {
		this.uploadStates.set(String(state.uploadAttemptId), state);
		this.acceptedUploads.push(state);
	}
}

class FakeMultipartObjectStoragePort implements MultipartObjectStoragePort {
	readonly initiations: MultipartUploadInitiation[] = [];
	readonly completions: MultipartUploadCompletion[] = [];
	readonly aborts: UploadAttemptLookup[] = [];

	async initiateMultipartUpload(initiation: MultipartUploadInitiation) {
		this.initiations.push(initiation);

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

		const initiation = this.initiations.find(
			(candidate) => candidate.uploadAttemptId === completion.uploadAttemptId
		);
		const expectedPartCount = initiation?.file.partCount ?? completion.completedParts.length;

		if (completion.completedParts.length < expectedPartCount) {
			return { ok: false, reason: 'incomplete_multipart_upload' };
		}

		return {
			ok: true,
			retainedObject: {
				referenceId: `raw-audio-${String(completion.uploadAttemptId)}`,
				storageKey: `private/raw-audio/${String(completion.uploadAttemptId)}`,
				fileName: initiation?.file.fileName ?? 'session.webm',
				contentType: initiation?.file.contentType ?? 'audio/webm',
				sizeBytes: initiation?.file.sizeBytes ?? 0
			}
		};
	}

	async abortMultipartUpload(lookup: UploadAttemptLookup): Promise<void> {
		this.aborts.push(lookup);
	}
}

class FakeMediaValidationPort implements MediaValidationPort {
	constructor(private readonly result: MediaValidationResult = acceptedMedia()) {}

	async validateRetainedAudio(): Promise<MediaValidationResult> {
		return this.result;
	}
}

class FakeAcceptedUploadCounter implements AcceptedUploadCounter {
	constructor(private readonly count: number = 0) {}

	async countAcceptedUploads(): Promise<number> {
		return this.count;
	}
}

class FakeCampaignVocabularyHintRepository implements CampaignVocabularyHintRepository {
	readonly listLookups: CampaignVocabularyHintsLookup[] = [];

	constructor(private readonly hints: readonly CampaignVocabularyHint[] = []) {}

	async listCampaignVocabularyHints(
		lookup: CampaignVocabularyHintsLookup
	): Promise<CampaignVocabularyHint[]> {
		this.listLookups.push(lookup);
		return this.hints.filter((hint) => hint.campaignId === lookup.campaignId);
	}

	async getCampaignVocabularyHint(): Promise<CampaignVocabularyHint | null> {
		return null;
	}

	async saveCampaignVocabularyHint(): Promise<void> {}

	async deleteCampaignVocabularyHint(): Promise<void> {}
}

class FakeSessionProcessingStartPort implements SessionProcessingStartPort {
	readonly starts: SessionProcessingStartRequest[] = [];

	constructor(
		private readonly result: SessionProcessingActivationResult = {
			status: 'processing_started' as const,
			idempotentReplay: false
		}
	) {}

	async startProcessing(request: SessionProcessingStartRequest) {
		this.starts.push(request);
		return this.result;
	}
}

const fixedClock: ClockPort = {
	now: () => '2026-06-07T12:00:00.000Z'
};

describe('Campaign Record upload core', () => {
	it('retains validated audio and returns a recoverable allowance denial', async () => {
		const ids = testIds();
		const uploads = new FakeSessionAudioUploadRepository();
		const processing = new FakeSessionProcessingStartPort({
			status: 'user_allowance_unavailable',
			remainingAudioSeconds: 300,
			nextAudioRenewalAt: '2026-07-09T12:00:00.000Z'
		});
		const service = uploadService({ ids, uploads, processing });
		const initiated = await mustInitiate(service, ids);

		const completed = await service.completeSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: initiated.upload.uploadAttemptId,
			completedParts: completeParts(3)
		});

		expect(completed).toMatchObject({
			ok: true,
			upload: { state: 'uploaded' },
			processing: {
				status: 'user_allowance_unavailable',
				remainingAudioSeconds: 300,
				nextAudioRenewalAt: '2026-07-09T12:00:00.000Z'
			}
		});
		expect(uploads.acceptedUploads).toHaveLength(1);
		if (!completed.ok) {
			return;
		}
		expect(JSON.stringify(completed.processing)).not.toContain('private/raw-audio');
	});

	it('keeps accepted audio recoverable when Session Processing is temporarily unavailable', async () => {
		const ids = testIds();
		const uploads = new FakeSessionAudioUploadRepository();
		const service = uploadService({
			ids,
			uploads,
			processing: {
				startProcessing: async () => {
					throw new Error('simulated cross-context outage');
				}
			}
		});
		const initiated = await mustInitiate(service, ids);

		await expect(
			service.completeSessionAudioUpload({
				actor: standardActor(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				uploadAttemptId: initiated.upload.uploadAttemptId,
				completedParts: completeParts(3)
			})
		).resolves.toMatchObject({
			ok: true,
			upload: { state: 'uploaded' },
			processing: { status: 'processing_temporarily_unavailable' }
		});
		expect(uploads.acceptedUploads).toHaveLength(1);
	});

	it('lets an invited table member initiate and complete an accepted compressed upload', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const uploads = new FakeSessionAudioUploadRepository();
		const storage = new FakeMultipartObjectStoragePort();
		const processing = new FakeSessionProcessingStartPort();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordUploadAccessPort(),
			sessionMaterials: emptySessionMaterialReader,
			publishedRecords: emptyLatestPublishedSessionRecordReader,
			uploads,
			objectStorage: storage,
			mediaValidation: new FakeMediaValidationPort(),
			acceptedUploads: new FakeAcceptedUploadCounter(),
			sessionProcessing: processing,
			clock: fixedClock,
			ids: {
				nextSessionAudioUploadAttemptId: () => sessionAudioUploadAttemptId('upload-attempt-001'),
				nextCampaignVocabularyHintId: () => campaignVocabularyHintId('vocabulary-hint-unused')
			}
		});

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
		expect(initiated.upload.state).toBe('pending_multipart_upload');
		expect(initiated.uploadInstructions.parts).toHaveLength(3);
		expect(JSON.stringify(initiated)).not.toContain('url');

		const completed = await service.completeSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: initiated.upload.uploadAttemptId,
			completedParts: completeParts(3)
		});

		expect(completed.ok).toBe(true);
		if (!completed.ok) {
			return;
		}
		expect(completed.upload).toMatchObject({
			state: 'uploaded',
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			rawAudio: {
				referenceId: 'raw-audio-upload-attempt-001',
				fileName: 'session-001.webm',
				contentType: 'audio/webm',
				sizeBytes: acceptedFile().sizeBytes,
				durationSeconds: 7200
			}
		});
		expect(uploads.acceptedUploads).toHaveLength(1);
		expect(processing.starts).toStrictEqual([
			{
				upload: completed.upload,
				vocabularyContext: {
					primaryLanguage: 'fr',
					preferredVocabulary: []
				}
			}
		]);
		expect(JSON.stringify(completed)).not.toContain('url');
		expect(JSON.stringify(completed)).not.toContain('downloadUrl');

		await expect(
			service.readSessionAudioUploadState({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				uploadAttemptId: initiated.upload.uploadAttemptId
			})
		).resolves.toStrictEqual({
			ok: true,
			upload: completed.upload
		});
	});

	it('denies upload initiation and completion for a non-member without touching private storage', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const uploads = new FakeSessionAudioUploadRepository();
		const storage = new FakeMultipartObjectStoragePort();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordUploadAccessPort({
				allowed: false,
				reason: 'not_campaign_member',
				denialBehavior: 'conceal_resource'
			}),
			sessionMaterials: emptySessionMaterialReader,
			publishedRecords: emptyLatestPublishedSessionRecordReader,
			uploads,
			objectStorage: storage,
			mediaValidation: new FakeMediaValidationPort(),
			acceptedUploads: new FakeAcceptedUploadCounter(),
			sessionProcessing: new FakeSessionProcessingStartPort(),
			clock: fixedClock,
			ids: {
				nextSessionAudioUploadAttemptId: () => sessionAudioUploadAttemptId('upload-attempt-denied'),
				nextCampaignVocabularyHintId: () => campaignVocabularyHintId('vocabulary-hint-unused')
			}
		});

		const initiated = await service.initiateSessionAudioUpload({
			actor: standardActor(ids.nonMemberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			file: acceptedFile()
		});

		expect(initiated).toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(uploads.uploadStates.size).toBe(0);
		expect(storage.initiations).toStrictEqual([]);

		const completed = await service.completeSessionAudioUpload({
			actor: standardActor(ids.nonMemberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: sessionAudioUploadAttemptId('upload-attempt-existing'),
			completedParts: completeParts(3)
		});

		expect(completed).toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(storage.completions).toStrictEqual([]);
	});

	it('does not read saved vocabulary hints when upload is denied or invalid', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const deniedHints = new FakeCampaignVocabularyHintRepository([
			existingHint(ids, 'vocabulary-hint-denied', 'Secret Name')
		]);
		const deniedProcessing = new FakeSessionProcessingStartPort();
		const deniedService = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordUploadAccessPort({
				allowed: false,
				reason: 'not_campaign_member',
				denialBehavior: 'conceal_resource'
			}),
			sessionMaterials: emptySessionMaterialReader,
			publishedRecords: emptyLatestPublishedSessionRecordReader,
			uploads: new FakeSessionAudioUploadRepository(),
			vocabularyHints: deniedHints,
			objectStorage: new FakeMultipartObjectStoragePort(),
			mediaValidation: new FakeMediaValidationPort(),
			acceptedUploads: new FakeAcceptedUploadCounter(),
			sessionProcessing: deniedProcessing,
			clock: fixedClock,
			ids: {
				nextSessionAudioUploadAttemptId: () => sessionAudioUploadAttemptId('upload-attempt-denied'),
				nextCampaignVocabularyHintId: () => campaignVocabularyHintId('vocabulary-hint-unused')
			}
		});

		await deniedService.completeSessionAudioUpload({
			actor: standardActor(ids.nonMemberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: sessionAudioUploadAttemptId('upload-attempt-existing'),
			completedParts: completeParts(3)
		});

		expect(deniedHints.listLookups).toStrictEqual([]);
		expect(deniedProcessing.starts).toStrictEqual([]);

		const invalidHints = new FakeCampaignVocabularyHintRepository([
			existingHint(ids, 'vocabulary-hint-invalid', 'Secret Name')
		]);
		const invalidProcessing = new FakeSessionProcessingStartPort();
		const invalidService = uploadService({
			ids,
			hints: invalidHints,
			processing: invalidProcessing
		});

		await invalidService.initiateSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			file: { ...acceptedFile(), fileName: 'session.wav', contentType: 'audio/wav' }
		});

		expect(invalidHints.listLookups).toStrictEqual([]);
		expect(invalidProcessing.starts).toStrictEqual([]);
	});

	it('defaults to deny upload safely when upload authorization is not wired', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const service = createCampaignRecordServiceApi({
			access: {
				authorizeSessionRead: async () => ({
					allowed: true,
					reason: 'campaign_member'
				}),
				authorizeMaterialRead: async () => ({
					allowed: true,
					reason: 'campaign_member'
				}),
				filterVisibleSessions: async (query) => ({
					visibleSessions: [...query.sessions]
				})
			},
			sessionMaterials: emptySessionMaterialReader,
			publishedRecords: emptyLatestPublishedSessionRecordReader
		});

		await expect(
			service.initiateSessionAudioUpload({
				actor: standardActor(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				file: acceptedFile()
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	});

	it.each([
		['mp3/mpeg', { fileName: 'session.mp3', contentType: 'audio/mpeg' }],
		['mp3/mp3', { fileName: 'session.mp3', contentType: 'audio/mp3' }],
		['m4a/mp4', { fileName: 'session.m4a', contentType: 'audio/mp4' }],
		['mp4/x-m4a', { fileName: 'session.mp4', contentType: 'audio/x-m4a' }],
		['ogg', { fileName: 'session.ogg', contentType: 'audio/ogg' }],
		['opus', { fileName: 'session.opus', contentType: 'audio/opus' }]
	] as const)('accepts supported compressed audio metadata for %s', async (_caseName, file) => {
		expect.hasAssertions();

		const ids = testIds();
		const service = uploadService({ ids });

		const result = await service.initiateSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			file: { ...acceptedFile(), ...file }
		});

		expect(result).toMatchObject({ ok: true, upload: { state: 'pending_multipart_upload' } });
	});

	it.each([
		['wav audio', { fileName: 'session.wav', contentType: 'audio/wav' }, 'unsupported_format'],
		[
			'unknown audio',
			{ fileName: 'session.flac', contentType: 'audio/flac' },
			'unsupported_format'
		],
		[
			'oversized audio',
			{ fileName: 'session.webm', contentType: 'audio/webm', sizeBytes: 1_073_741_825 },
			'file_too_large'
		],
		[
			'zero-part audio',
			{ fileName: 'session.webm', contentType: 'audio/webm', partCount: 0 },
			'incomplete_multipart_upload'
		]
	] as const)(
		'rejects %s before creating a multipart upload',
		async (_caseName, fileOverride, reason) => {
			expect.hasAssertions();

			const ids = testIds();
			const uploads = new FakeSessionAudioUploadRepository();
			const storage = new FakeMultipartObjectStoragePort();
			const service = createCampaignRecordServiceApi({
				access: new FakeCampaignRecordUploadAccessPort(),
				sessionMaterials: emptySessionMaterialReader,
				publishedRecords: emptyLatestPublishedSessionRecordReader,
				uploads,
				objectStorage: storage,
				mediaValidation: new FakeMediaValidationPort(),
				acceptedUploads: new FakeAcceptedUploadCounter(),
				sessionProcessing: new FakeSessionProcessingStartPort(),
				clock: fixedClock,
				ids: {
					nextSessionAudioUploadAttemptId: () =>
						sessionAudioUploadAttemptId('upload-attempt-invalid'),
					nextCampaignVocabularyHintId: () => campaignVocabularyHintId('vocabulary-hint-unused')
				}
			});

			const result = await service.initiateSessionAudioUpload({
				actor: standardActor(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				file: { ...acceptedFile(), ...fileOverride }
			});

			expect(result).toMatchObject({ ok: false, reason });
			expect(uploads.uploadStates.size).toBe(0);
			expect(storage.initiations).toStrictEqual([]);
		}
	);

	it('rejects over-duration media after multipart completion without starting processing', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const uploads = new FakeSessionAudioUploadRepository();
		const processing = new FakeSessionProcessingStartPort();
		const service = uploadService({
			ids,
			uploads,
			mediaValidation: new FakeMediaValidationPort({
				ok: false,
				reason: 'duration_too_long',
				durationSeconds: 21_601
			}),
			processing
		});

		const initiated = await mustInitiate(service, ids);
		const completed = await service.completeSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: initiated.upload.uploadAttemptId,
			completedParts: completeParts(3)
		});

		expect(completed).toMatchObject({ ok: false, reason: 'duration_too_long' });
		expect(uploads.uploadStates.get(String(initiated.upload.uploadAttemptId))).toMatchObject({
			state: 'failed_validation',
			validationFailureReason: 'duration_too_long'
		});
		expect(uploads.acceptedUploads).toStrictEqual([]);
		expect(processing.starts).toStrictEqual([]);
	});

	it('does not create a usable session for incomplete or aborted multipart uploads', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const uploads = new FakeSessionAudioUploadRepository();
		const processing = new FakeSessionProcessingStartPort();
		const service = uploadService({ ids, uploads, processing });
		const initiated = await mustInitiate(service, ids);

		const incomplete = await service.completeSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: initiated.upload.uploadAttemptId,
			completedParts: completeParts(2)
		});

		expect(incomplete).toMatchObject({ ok: false, reason: 'incomplete_multipart_upload' });
		expect(uploads.acceptedUploads).toStrictEqual([]);

		const aborted = await service.abortSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: initiated.upload.uploadAttemptId
		});

		expect(aborted).toMatchObject({ ok: true, upload: { state: 'aborted' } });

		const completedAfterAbort = await service.completeSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: initiated.upload.uploadAttemptId,
			completedParts: completeParts(3)
		});

		expect(completedAfterAbort).toMatchObject({ ok: false, reason: 'upload_aborted' });
		expect(processing.starts).toStrictEqual([]);
	});

	it('returns not found when reading an unknown upload state for an authorized member', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const service = uploadService({ ids });

		await expect(
			service.readSessionAudioUploadState({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				uploadAttemptId: sessionAudioUploadAttemptId('upload-attempt-missing')
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'not_found'
		});
	});

	it('maps media validation oversized failures without starting processing', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const uploads = new FakeSessionAudioUploadRepository();
		const processing = new FakeSessionProcessingStartPort();
		const service = uploadService({
			ids,
			uploads,
			mediaValidation: new FakeMediaValidationPort({
				ok: false,
				reason: 'file_too_large',
				sizeBytes: 1_073_741_825
			}),
			processing
		});
		const initiated = await mustInitiate(service, ids);

		const result = await service.completeSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: initiated.upload.uploadAttemptId,
			completedParts: completeParts(3)
		});

		expect(result).toMatchObject({ ok: false, reason: 'file_too_large' });
		expect(uploads.acceptedUploads).toStrictEqual([]);
		expect(processing.starts).toStrictEqual([]);
	});

	it('denies the fourth accepted upload for a non-admin actor', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const uploads = new FakeSessionAudioUploadRepository();
		const processing = new FakeSessionProcessingStartPort();
		const storage = new FakeMultipartObjectStoragePort();
		const service = uploadService({
			ids,
			uploads,
			storage,
			acceptedUploads: new FakeAcceptedUploadCounter(3),
			processing
		});
		const initiated = await mustInitiate(service, ids);

		const result = await service.completeSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: initiated.upload.uploadAttemptId,
			completedParts: completeParts(3)
		});

		expect(result).toMatchObject({ ok: false, reason: 'upload_limit_exceeded' });
		expect(uploads.uploadStates.get(String(initiated.upload.uploadAttemptId))).toMatchObject({
			state: 'rejected',
			rejectionReason: 'upload_limit_exceeded'
		});
		expect(storage.completions).toStrictEqual([]);
		expect(uploads.acceptedUploads).toStrictEqual([]);
		expect(processing.starts).toStrictEqual([]);
	});

	it('lets an admin or billing-exempt actor bypass the accepted-upload guardrail', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const processing = new FakeSessionProcessingStartPort();
		const service = uploadService({
			ids,
			acceptedUploads: new FakeAcceptedUploadCounter(99),
			processing
		});
		const initiated = await mustInitiate(service, ids, exemptActor(ids.memberId));

		const result = await service.completeSessionAudioUpload({
			actor: exemptActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: initiated.upload.uploadAttemptId,
			completedParts: completeParts(3)
		});

		expect(result).toMatchObject({ ok: true, upload: { state: 'uploaded' } });
		expect(processing.starts).toHaveLength(1);
	});

	it('supplies saved campaign vocabulary hints when processing starts after an accepted upload', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const hints = new FakeCampaignVocabularyHintRepository([
			existingHint(ids, 'vocabulary-hint-001', 'Barovie'),
			existingHint(ids, 'vocabulary-hint-002', 'Strahd von Zarovich')
		]);
		const processing = new FakeSessionProcessingStartPort();
		const service = uploadService({ ids, hints, processing });
		const initiated = await mustInitiate(service, ids);

		const completed = await service.completeSessionAudioUpload({
			actor: standardActor(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: initiated.upload.uploadAttemptId,
			completedParts: completeParts(3)
		});

		expect(completed.ok).toBe(true);
		if (!completed.ok) {
			return;
		}
		expect(hints.listLookups).toStrictEqual([{ campaignId: ids.campaignId }]);
		expect(processing.starts).toStrictEqual([
			{
				upload: completed.upload,
				vocabularyContext: {
					primaryLanguage: 'fr',
					preferredVocabulary: [{ text: 'Barovie' }, { text: 'Strahd von Zarovich' }]
				}
			}
		]);
	});
});

function uploadService(input: {
	ids: ReturnType<typeof testIds>;
	uploads?: FakeSessionAudioUploadRepository;
	storage?: FakeMultipartObjectStoragePort;
	mediaValidation?: FakeMediaValidationPort;
	acceptedUploads?: FakeAcceptedUploadCounter;
	hints?: FakeCampaignVocabularyHintRepository;
	processing?: SessionProcessingStartPort;
}) {
	return createCampaignRecordServiceApi({
		access: new FakeCampaignRecordUploadAccessPort(),
		sessionMaterials: emptySessionMaterialReader,
		publishedRecords: emptyLatestPublishedSessionRecordReader,
		uploads: input.uploads ?? new FakeSessionAudioUploadRepository(),
		vocabularyHints: input.hints ?? new FakeCampaignVocabularyHintRepository(),
		objectStorage: input.storage ?? new FakeMultipartObjectStoragePort(),
		mediaValidation: input.mediaValidation ?? new FakeMediaValidationPort(),
		acceptedUploads: input.acceptedUploads ?? new FakeAcceptedUploadCounter(),
		sessionProcessing: input.processing ?? new FakeSessionProcessingStartPort(),
		clock: fixedClock,
		ids: {
			nextSessionAudioUploadAttemptId: () => sessionAudioUploadAttemptId('upload-attempt-001'),
			nextCampaignVocabularyHintId: () => campaignVocabularyHintId('vocabulary-hint-unused')
		}
	});
}

async function mustInitiate(
	service: ReturnType<typeof createCampaignRecordServiceApi>,
	ids: ReturnType<typeof testIds>,
	actor: CampaignRecordUploadActor = standardActor(ids.memberId)
) {
	const result = await service.initiateSessionAudioUpload({
		actor,
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		file: acceptedFile()
	});

	expect(result.ok).toBe(true);
	if (!result.ok) {
		throw new Error(`Expected upload initiation to succeed, got ${result.reason}`);
	}

	return result;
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

function acceptedMedia(): MediaValidationResult {
	return {
		ok: true,
		metadata: {
			contentType: 'audio/webm',
			sizeBytes: acceptedFile().sizeBytes,
			durationSeconds: 7200
		}
	};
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

function existingHint(
	ids: ReturnType<typeof testIds>,
	hintId: string,
	text: string
): CampaignVocabularyHint {
	return {
		hintId: campaignVocabularyHintId(hintId),
		campaignId: ids.campaignId,
		text,
		createdBy: ids.memberId,
		createdAt: fixedClock.now(),
		updatedBy: ids.memberId,
		updatedAt: fixedClock.now()
	};
}

function testIds() {
	return {
		memberId: authenticatedPersonId('person-member'),
		nonMemberId: authenticatedPersonId('person-non-member'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
	};
}
