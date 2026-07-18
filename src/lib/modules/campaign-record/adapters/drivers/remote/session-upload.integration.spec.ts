import { describe, expect, it } from 'vitest';

import { getAuthenticatedCallerFromEvent } from '$lib/server/auth/fake-local';
import {
	createFakeUs002CampaignRecordServiceApi,
	type FakeUs002CampaignRecordServiceOptions
} from '$lib/server/modules/campaign-record/wiring';
import { FakeLocalMultipartObjectStorageAdapter } from '$lib/server/modules/campaign-record/infra/object-storage-fake';
import { FakeMediaValidationAdapter } from '$lib/server/modules/campaign-record/infra/media-validation-fake';
import { FakeSessionAudioUploadRepository } from '$lib/server/modules/campaign-record/infra/fake-session-audio-upload-repository';
import {
	authenticatedPersonId,
	campaignId,
	campaignSessionId,
	sessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';

import { createCampaignRecordUploadRemoteHandlers } from './session-upload.adapter';
import {
	abortSessionAudioUpload,
	completeSessionAudioUpload,
	initiateSessionAudioUpload,
	inspectSessionAudioUploadAvailability,
	readSessionAudioUploadState,
	uploadLocalSessionAudioPart
} from './session-upload.remote';

describe('Campaign Record upload remote driver adapter', () => {
	it('exports SvelteKit command and query remote functions for US-002 uploads', () => {
		expect.hasAssertions();

		expect(remoteTypeOf(initiateSessionAudioUpload)).toBe('command');
		expect(remoteTypeOf(inspectSessionAudioUploadAvailability)).toBe('query');
		expect(remoteTypeOf(uploadLocalSessionAudioPart)).toBe('command');
		expect(remoteTypeOf(completeSessionAudioUpload)).toBe('command');
		expect(remoteTypeOf(abortSessionAudioUpload)).toBe('command');
		expect(remoteTypeOf(readSessionAudioUploadState)).toBe('query');
	});

	it('maps member availability and dependency failure through a caller-only query', async () => {
		const available = createHandlers({
			serviceOptions: {
				processingAvailability: {
					inspectProcessingAvailability: async () => ({
						status: 'available',
						remainingAudioSeconds: 4_200,
						nextAudioRenewalAt: '2026-07-19T10:30:00.000Z'
					})
				}
			},
			getCaller: async () => ({ personId: 'person-member' })
		});

		await expect(
			available.inspectSessionAudioUploadAvailability({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				estimatedAudioSeconds: 3_600
			})
		).resolves.toStrictEqual({
			ok: true,
			availability: {
				state: 'appears_available',
				estimatedAudioSeconds: 3_600,
				remainingAudioSeconds: 4_200,
				nextAudioRenewalAt: '2026-07-19T10:30:00.000Z'
			}
		});

		const unavailable = createHandlers({
			serviceOptions: {
				processingAvailability: {
					inspectProcessingAvailability: async () => {
						throw new Error('private dependency detail');
					}
				}
			},
			getCaller: async () => ({ personId: 'person-member' })
		});
		const failure = await unavailable.inspectSessionAudioUploadAvailability({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			estimatedAudioSeconds: null
		});
		expect(failure).toStrictEqual({
			ok: false,
			code: 'PROCESSING_AVAILABILITY_UNAVAILABLE'
		});
		expect(JSON.stringify(failure)).not.toContain('private dependency detail');
	});

	it('keeps the default fake-local upload path available with a deterministic allowance fixture', async () => {
		const handlers = createHandlers({
			getCaller: async () => ({ personId: 'person-member' })
		});

		await expect(
			handlers.inspectSessionAudioUploadAvailability({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				estimatedAudioSeconds: 7_200
			})
		).resolves.toStrictEqual({
			ok: true,
			availability: {
				state: 'appears_available',
				estimatedAudioSeconds: 7_200,
				remainingAudioSeconds: 108_000,
				nextAudioRenewalAt: null
			}
		});
	});

	it('rejects invalid availability input before caller extraction and conceals non-members', async () => {
		let callerExtractions = 0;
		const invalid = createHandlers({
			getCaller: async () => {
				callerExtractions += 1;
				return { personId: 'person-member' };
			}
		});
		await expect(
			invalid.inspectSessionAudioUploadAvailability({
				campaignId: 'campaign-m001',
				sessionId: '',
				estimatedAudioSeconds: 600
			})
		).resolves.toStrictEqual({ ok: false, code: 'INVALID_INPUT' });
		expect(callerExtractions).toBe(0);

		const denied = createHandlers({
			getCaller: async () => ({ personId: 'person-non-member' })
		});
		await expect(
			denied.inspectSessionAudioUploadAvailability({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				estimatedAudioSeconds: 600
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
	});

	it('rejects invalid transport input before extracting the caller', async () => {
		expect.hasAssertions();

		let callerExtractions = 0;
		const handlers = createHandlers({
			getCaller: async () => {
				callerExtractions += 1;
				return { personId: 'person-member' };
			}
		});

		await expect(
			handlers.initiateSessionAudioUpload({
				campaignId: 'campaign-m001',
				sessionId: '',
				file: acceptedRemoteFile()
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'INVALID_INPUT'
		});
		expect(callerExtractions).toBe(0);
	});

	it('extracts a fake local caller and completes an accepted upload with UI-safe data', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const storage = new FakeLocalMultipartObjectStorageAdapter({
			now: () => '2026-06-07T12:00:00.000Z'
		});
		const handlers = createHandlers({
			storage,
			getCaller: async () =>
				getAuthenticatedCallerFromEvent({
					locals: {},
					request: new Request('http://local.test', {
						headers: { 'x-mementos-person-id': 'person-member' }
					})
				})
		});

		const initiated = await handlers.initiateSessionAudioUpload({
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			file: acceptedRemoteFile()
		});

		expect(initiated).toMatchObject({
			ok: true,
			upload: { state: 'pending_multipart_upload' },
			uploadInstructions: { uploadAttemptId: ids.uploadAttemptId }
		});
		if (!initiated.ok) {
			return;
		}
		expect(initiated.uploadInstructions.parts).toHaveLength(3);
		expect(JSON.stringify(initiated)).not.toMatch(/https?:\/\//);
		expect(JSON.stringify(initiated)).not.toContain('private/raw-audio');

		const uploadedPartResults = await Promise.all(
			initiated.uploadInstructions.parts.map((part) =>
				handlers.uploadLocalSessionAudioPart({
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					uploadAttemptId: initiated.upload.uploadAttemptId,
					partNumber: part.partNumber,
					uploadToken: part.uploadToken,
					sizeBytes: 10_000_000
				})
			)
		);
		const completedParts = uploadedPartResults.map((result) => {
			expect(result.ok).toBe(true);
			if (!result.ok) {
				throw new Error(`Expected local part upload to succeed with ${result.code}`);
			}
			return result.part;
		});
		const completed = await handlers.completeSessionAudioUpload({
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
		const serialized = JSON.stringify(completed);
		expect(serialized).not.toContain('storageKey');
		expect(serialized).not.toContain('private/raw-audio');
		expect(serialized).not.toMatch(/https?:\/\//);
		expect(serialized).not.toContain('raw audio bytes');
	});

	it('maps non-member initiation and completion to typed access denials', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const storage = new FakeLocalMultipartObjectStorageAdapter({
			now: () => '2026-06-07T12:00:00.000Z'
		});
		const memberHandlers = createHandlers({
			storage,
			getCaller: async () => ({ personId: 'person-member' })
		});
		const nonMemberHandlers = createHandlers({
			storage,
			serviceOptions: memberHandlers.serviceOptions,
			getCaller: async () => ({ personId: 'person-non-member' })
		});
		const initiated = await memberHandlers.initiateSessionAudioUpload({
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			file: acceptedRemoteFile()
		});

		expect(initiated.ok).toBe(true);
		if (!initiated.ok) {
			return;
		}

		await expect(
			nonMemberHandlers.initiateSessionAudioUpload({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				file: acceptedRemoteFile()
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		await expect(
			nonMemberHandlers.completeSessionAudioUpload({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				uploadAttemptId: initiated.upload.uploadAttemptId,
				completedParts: []
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
	});

	it('maps advisory allowance denial and request throttling before multipart state is created', async () => {
		const ids = testIds();
		const uploads = new FakeSessionAudioUploadRepository();
		const knownInsufficient = createHandlers({
			uploads,
			serviceOptions: {
				processingAvailability: {
					inspectProcessingAvailability: async () => ({
						status: 'user_allowance_unavailable',
						remainingAudioSeconds: 300,
						nextAudioRenewalAt: '2026-07-19T12:00:00.000Z'
					})
				}
			},
			getCaller: async () => ({ personId: 'person-member' })
		});

		await expect(
			knownInsufficient.initiateSessionAudioUpload({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				file: acceptedRemoteFile(),
				estimatedAudioSeconds: 600
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'PROCESSING_ALLOWANCE_INSUFFICIENT',
			remainingAudioSeconds: 300,
			nextAudioRenewalAt: '2026-07-19T12:00:00.000Z'
		});
		expect(
			await uploads.getUploadAttempt({
				campaignId: campaignId(ids.campaignId),
				sessionId: campaignSessionId(ids.sessionId),
				uploadAttemptId: sessionAudioUploadAttemptId(ids.uploadAttemptId)
			})
		).toBeNull();

		const throttled = createHandlers({
			uploads,
			serviceOptions: {
				requestThrottle: {
					consumeRequest: async () => ({
						allowed: false,
						retryAt: '2026-07-18T12:00:30.000Z'
					})
				}
			},
			getCaller: async () => ({ personId: 'person-member' })
		});
		await expect(
			throttled.initiateSessionAudioUpload({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				file: acceptedRemoteFile(),
				estimatedAudioSeconds: 600
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'REQUEST_THROTTLED',
			retryAt: '2026-07-18T12:00:30.000Z'
		});
		expect(
			await uploads.getUploadAttempt({
				campaignId: campaignId(ids.campaignId),
				sessionId: campaignSessionId(ids.sessionId),
				uploadAttemptId: sessionAudioUploadAttemptId(ids.uploadAttemptId)
			})
		).toBeNull();
	});

	it.each([
		[
			'unsupported format',
			{ ...acceptedRemoteFile(), fileName: 'session-001.wav', contentType: 'audio/wav' },
			'UNSUPPORTED_FORMAT'
		],
		['oversized file', { ...acceptedRemoteFile(), sizeBytes: 1_073_741_825 }, 'FILE_TOO_LARGE'],
		['missing parts', { ...acceptedRemoteFile(), partCount: 0 }, 'INCOMPLETE_MULTIPART_UPLOAD']
	])('maps %s failures to UI-safe codes', async (_label, file, code) => {
		expect.hasAssertions();

		const handlers = createHandlers({
			getCaller: async () => ({ personId: 'person-member' })
		});

		await expect(
			handlers.initiateSessionAudioUpload({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				file
			})
		).resolves.toStrictEqual({
			ok: false,
			code
		});
	});

	it('maps over-duration, incomplete completion, and guardrail denial to UI-safe codes', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const tooLongHandlers = createHandlers({
			mediaValidation: new FakeMediaValidationAdapter({ defaultDurationSeconds: 21_601 }),
			getCaller: async () => ({ personId: 'person-member' })
		});
		const tooLongInitiated = await tooLongHandlers.initiateSessionAudioUpload({
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			file: acceptedRemoteFile()
		});

		expect(tooLongInitiated.ok).toBe(true);
		if (!tooLongInitiated.ok) {
			return;
		}
		await expect(
			tooLongHandlers.completeSessionAudioUpload({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				uploadAttemptId: tooLongInitiated.upload.uploadAttemptId,
				completedParts: []
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'INCOMPLETE_MULTIPART_UPLOAD'
		});

		const tooLongParts = await Promise.all(
			tooLongInitiated.uploadInstructions.parts.map((part) =>
				tooLongHandlers.storage.uploadPart({
					uploadAttemptId: sessionAudioUploadAttemptId(tooLongInitiated.upload.uploadAttemptId),
					partNumber: part.partNumber,
					uploadToken: part.uploadToken,
					sizeBytes: 10_000_000
				})
			)
		);
		await expect(
			tooLongHandlers.completeSessionAudioUpload({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				uploadAttemptId: tooLongInitiated.upload.uploadAttemptId,
				completedParts: tooLongParts
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'DURATION_TOO_LONG'
		});

		const guardrailUploads = new FakeSessionAudioUploadRepository();
		await seedAcceptedUploadCount(guardrailUploads, 3);
		const guardrailHandlers = createHandlers({
			uploads: guardrailUploads,
			getCaller: async () => ({ personId: 'person-member' })
		});
		const guardrailInitiated = await guardrailHandlers.initiateSessionAudioUpload({
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			file: acceptedRemoteFile()
		});

		expect(guardrailInitiated.ok).toBe(true);
		if (!guardrailInitiated.ok) {
			return;
		}
		await expect(
			guardrailHandlers.completeSessionAudioUpload({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				uploadAttemptId: guardrailInitiated.upload.uploadAttemptId,
				completedParts: []
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'UPLOAD_LIMIT_EXCEEDED'
		});
	});

	it('maps abort and read-state behavior without exposing private object data', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const handlers = createHandlers({
			getCaller: async () => ({ personId: 'person-member' })
		});
		const initiated = await handlers.initiateSessionAudioUpload({
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			file: acceptedRemoteFile()
		});

		expect(initiated.ok).toBe(true);
		if (!initiated.ok) {
			return;
		}

		const aborted = await handlers.abortSessionAudioUpload({
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			uploadAttemptId: initiated.upload.uploadAttemptId
		});

		expect(aborted).toMatchObject({
			ok: true,
			upload: { state: 'aborted' }
		});
		await expect(
			handlers.readSessionAudioUploadState({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				uploadAttemptId: initiated.upload.uploadAttemptId
			})
		).resolves.toMatchObject({
			ok: true,
			upload: { state: 'aborted' }
		});
		await expect(
			handlers.completeSessionAudioUpload({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				uploadAttemptId: initiated.upload.uploadAttemptId,
				completedParts: []
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'UPLOAD_ABORTED'
		});
		await expect(
			handlers.readSessionAudioUploadState({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				uploadAttemptId: 'missing-upload'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'UPLOAD_NOT_FOUND'
		});
	});
});

function createHandlers(input: {
	getCaller: () => { personId: string } | null | Promise<{ personId: string } | null>;
	uploads?: FakeSessionAudioUploadRepository;
	storage?: FakeLocalMultipartObjectStorageAdapter;
	mediaValidation?: FakeMediaValidationAdapter;
	serviceOptions?: FakeUs002CampaignRecordServiceOptions;
}) {
	const storage =
		input.storage ??
		(input.serviceOptions?.objectStorage instanceof FakeLocalMultipartObjectStorageAdapter
			? input.serviceOptions.objectStorage
			: new FakeLocalMultipartObjectStorageAdapter({
					now: () => '2026-06-07T12:00:00.000Z'
				}));
	const serviceOptions = {
		...(input.serviceOptions ?? {}),
		uploads:
			input.uploads ?? input.serviceOptions?.uploads ?? new FakeSessionAudioUploadRepository(),
		objectStorage: storage,
		mediaValidation:
			input.mediaValidation ??
			input.serviceOptions?.mediaValidation ??
			new FakeMediaValidationAdapter({ defaultDurationSeconds: 7200 }),
		nextUploadAttemptId: () => sessionAudioUploadAttemptId('upload-attempt-001')
	};
	const handlers = createCampaignRecordUploadRemoteHandlers({
		campaignRecord: createFakeUs002CampaignRecordServiceApi(serviceOptions),
		localPartUploader: storage,
		getCaller: input.getCaller
	});

	return {
		...handlers,
		serviceOptions,
		storage
	};
}

async function seedAcceptedUploadCount(
	uploads: FakeSessionAudioUploadRepository,
	count: number
): Promise<void> {
	for (let index = 1; index <= count; index += 1) {
		const uploadAttemptId = sessionAudioUploadAttemptId(`accepted-upload-${index}`);
		await uploads.createPendingUpload({
			state: 'pending_multipart_upload',
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId(`seed-session-${index}`),
			uploadAttemptId,
			file: acceptedRemoteFile(),
			initiatedBy: authenticatedPersonId('person-member'),
			initiatedAt: '2026-06-07T11:00:00.000Z'
		});
		await uploads.markUploadAccepted({
			state: 'uploaded',
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId(`seed-session-${index}`),
			uploadAttemptId,
			file: acceptedRemoteFile(),
			rawAudio: {
				referenceId: `raw-audio-seed-${index}`,
				storageKey: `private/raw-audio/seed-${index}`,
				fileName: 'session-001.webm',
				contentType: 'audio/webm',
				sizeBytes: 50_000_000,
				durationSeconds: 7200
			},
			uploadedBy: authenticatedPersonId('person-member'),
			uploadedAt: '2026-06-07T11:30:00.000Z'
		});
	}
}

function acceptedRemoteFile() {
	return {
		fileName: 'session-001.webm',
		contentType: 'audio/webm',
		sizeBytes: 50_000_000,
		partCount: 3
	};
}

function testIds() {
	return {
		campaignId: 'campaign-m001',
		sessionId: 'session-001',
		uploadAttemptId: 'upload-attempt-001'
	};
}

function remoteTypeOf(remoteFunction: unknown): string | undefined {
	return (remoteFunction as { __?: { type?: string } }).__?.type;
}
