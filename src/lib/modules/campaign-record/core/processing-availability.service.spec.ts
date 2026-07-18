import { describe, expect, it, vi } from 'vitest';

import { authenticatedPerson } from './domain/entities';
import { InvalidCampaignRecordValueError } from './domain/errors';
import {
	authenticatedPersonId,
	campaignId,
	campaignSessionId,
	sessionAudioUploadAttemptId
} from './domain/value-objects';
import { createCampaignRecordServiceApi } from './service';
import {
	denyAllCampaignRecordSpi,
	type AcceptedUploadCounter,
	type MultipartObjectStoragePort,
	type ProcessingAvailabilityPort,
	type SessionAudioUploadRepository,
	type UploadRequestThrottlePort
} from './spi';

const personId = authenticatedPersonId('person-member');
const person = authenticatedPerson(personId);
const selectedCampaignId = campaignId('campaign-selected');
const selectedSessionId = campaignSessionId('session-selected');
const now = '2026-07-18T12:00:00.000Z';

describe('Campaign Record processing availability preflight', () => {
	it('composes the authorized member with caller-only cross-campaign allowance facts', async () => {
		const processingAvailability: ProcessingAvailabilityPort = {
			inspectProcessingAvailability: vi.fn(async () => ({
				status: 'available' as const,
				remainingAudioSeconds: 4_200,
				nextAudioRenewalAt: '2026-07-19T10:30:00.000Z'
			}))
		};
		const service = availabilityService({ processingAvailability });

		const result = await service.inspectSessionAudioUploadAvailability({
			person,
			campaignId: selectedCampaignId,
			sessionId: selectedSessionId,
			estimatedAudioSeconds: 3_600
		});

		expect(result).toStrictEqual({
			ok: true,
			availability: {
				state: 'appears_available',
				estimatedAudioSeconds: 3_600,
				remainingAudioSeconds: 4_200,
				nextAudioRenewalAt: '2026-07-19T10:30:00.000Z'
			}
		});
		expect(processingAvailability.inspectProcessingAvailability).toHaveBeenCalledWith({
			personId,
			estimatedAudioSeconds: 3_600
		});
		expect(JSON.stringify(result)).not.toMatch(/campaign-other|deployment|cost|currency|provider/i);
	});

	it('keeps a missing browser duration indeterminate instead of promising approval', async () => {
		const service = availabilityService({
			processingAvailability: availabilityPort({
				status: 'available',
				remainingAudioSeconds: 7_200,
				nextAudioRenewalAt: null
			})
		});

		await expect(
			service.inspectSessionAudioUploadAvailability({
				person,
				campaignId: selectedCampaignId,
				sessionId: selectedSessionId,
				estimatedAudioSeconds: null
			})
		).resolves.toStrictEqual({
			ok: true,
			availability: {
				state: 'indeterminate',
				estimatedAudioSeconds: null,
				remainingAudioSeconds: 7_200,
				nextAudioRenewalAt: null
			}
		});
	});

	it('conceals allowance facts from a non-member without calling Session Processing', async () => {
		const inspectProcessingAvailability = vi.fn();
		const service = createCampaignRecordServiceApi({
			...denyAllCampaignRecordSpi,
			processingAvailability: { inspectProcessingAvailability }
		});

		const result = await service.inspectSessionAudioUploadAvailability({
			person,
			campaignId: selectedCampaignId,
			sessionId: selectedSessionId,
			estimatedAudioSeconds: 600
		});

		expect(result).toMatchObject({
			ok: false,
			reason: 'access_denied',
			denialBehavior: 'conceal_resource'
		});
		expect(inspectProcessingAvailability).not.toHaveBeenCalled();
		expect(JSON.stringify(result)).not.toMatch(/remaining|renewal|estimated/i);
	});

	it('blocks a known-insufficient initiation before creating multipart state or bytes', async () => {
		const createPendingUpload = vi.fn();
		const initiateMultipartUpload = vi.fn();
		const acceptedUploadCount = vi.fn(async () => 99);
		const service = availabilityService({
			processingAvailability: availabilityPort({
				status: 'user_allowance_unavailable',
				remainingAudioSeconds: 900,
				nextAudioRenewalAt: '2026-07-20T12:00:00.000Z'
			}),
			requestThrottle: allowingThrottle(),
			createPendingUpload,
			initiateMultipartUpload,
			acceptedUploadCount
		});

		const result = await service.initiateSessionAudioUpload({
			actor: { person, uploadLimitExempt: false },
			campaignId: selectedCampaignId,
			sessionId: selectedSessionId,
			file: supportedFile(),
			estimatedAudioSeconds: 1_800
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'processing_allowance_insufficient',
			remainingAudioSeconds: 900,
			nextAudioRenewalAt: '2026-07-20T12:00:00.000Z'
		});
		expect(createPendingUpload).not.toHaveBeenCalled();
		expect(initiateMultipartUpload).not.toHaveBeenCalled();
		expect(acceptedUploadCount).not.toHaveBeenCalled();
	});

	it('keeps request throttling distinct from allowance and consumes no allowance inspection', async () => {
		const inspectProcessingAvailability = vi.fn();
		const service = availabilityService({
			processingAvailability: { inspectProcessingAvailability },
			requestThrottle: {
				consumeRequest: vi.fn(async () => ({
					allowed: false as const,
					retryAt: '2026-07-18T12:00:30.000Z'
				}))
			}
		});

		const result = await service.initiateSessionAudioUpload({
			actor: { person, uploadLimitExempt: false },
			campaignId: selectedCampaignId,
			sessionId: selectedSessionId,
			file: supportedFile(),
			estimatedAudioSeconds: 600
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'request_throttled',
			retryAt: '2026-07-18T12:00:30.000Z'
		});
		expect(inspectProcessingAvailability).not.toHaveBeenCalled();
	});

	it('maps a dependency outage to a content-safe retriable result', async () => {
		const service = availabilityService({
			processingAvailability: {
				inspectProcessingAvailability: vi.fn(async () => {
					throw new Error('database host and private operational detail');
				})
			}
		});

		const result = await service.inspectSessionAudioUploadAvailability({
			person,
			campaignId: selectedCampaignId,
			sessionId: selectedSessionId,
			estimatedAudioSeconds: 600
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'processing_availability_unavailable'
		});
		expect(JSON.stringify(result)).not.toContain('database host');
	});

	it('throttles retained-audio and failed-step retries as separate edge actions', async () => {
		const consumeRequest = vi.fn(async () => ({
			allowed: false as const,
			retryAt: '2026-07-18T12:00:45.000Z'
		}));
		const service = createCampaignRecordServiceApi({
			...denyAllCampaignRecordSpi,
			access: {
				...denyAllCampaignRecordSpi.access,
				authorizeSessionRead: async () => ({
					allowed: true,
					reason: 'campaign_member' as const
				})
			},
			requestThrottle: { consumeRequest },
			clock: { now: () => now }
		});

		await expect(
			service.retryRetainedAudioProcessing({
				person,
				campaignId: selectedCampaignId,
				sessionId: selectedSessionId
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'request_throttled',
			retryAt: '2026-07-18T12:00:45.000Z'
		});
		await expect(
			service.retryFailedProcessingStep({
				person,
				campaignId: selectedCampaignId,
				sessionId: selectedSessionId,
				failedStep: 'transcription'
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'request_throttled',
			retryAt: '2026-07-18T12:00:45.000Z'
		});
		expect(consumeRequest).toHaveBeenNthCalledWith(1, {
			personId,
			action: 'retained_audio_retry',
			requestedAt: now
		});
		expect(consumeRequest).toHaveBeenNthCalledWith(2, {
			personId,
			action: 'failed_step_retry',
			requestedAt: now
		});
	});

	it('rejects an invalid browser estimate before inspecting or transferring anything', async () => {
		const inspectProcessingAvailability = vi.fn();
		const consumeRequest = vi.fn();
		const initiateMultipartUpload = vi.fn();
		const service = availabilityService({
			processingAvailability: { inspectProcessingAvailability },
			requestThrottle: { consumeRequest },
			initiateMultipartUpload
		});

		await expect(
			service.initiateSessionAudioUpload({
				actor: { person, uploadLimitExempt: false },
				campaignId: selectedCampaignId,
				sessionId: selectedSessionId,
				file: supportedFile(),
				estimatedAudioSeconds: 1.5
			})
		).rejects.toBeInstanceOf(InvalidCampaignRecordValueError);
		expect(consumeRequest).not.toHaveBeenCalled();
		expect(inspectProcessingAvailability).not.toHaveBeenCalled();
		expect(initiateMultipartUpload).not.toHaveBeenCalled();
	});
});

function availabilityService(input: {
	processingAvailability: ProcessingAvailabilityPort;
	requestThrottle?: UploadRequestThrottlePort;
	createPendingUpload?: SessionAudioUploadRepository['createPendingUpload'];
	initiateMultipartUpload?: MultipartObjectStoragePort['initiateMultipartUpload'];
	acceptedUploadCount?: AcceptedUploadCounter['countAcceptedUploads'];
}) {
	return createCampaignRecordServiceApi({
		...denyAllCampaignRecordSpi,
		access: {
			...denyAllCampaignRecordSpi.access,
			authorizeSessionUpload: async () => ({
				allowed: true,
				reason: 'campaign_member' as const
			})
		},
		processingAvailability: input.processingAvailability,
		requestThrottle: input.requestThrottle ?? allowingThrottle(),
		uploads: {
			...denyAllCampaignRecordSpi.uploads!,
			createPendingUpload: input.createPendingUpload ?? vi.fn()
		},
		objectStorage: {
			...denyAllCampaignRecordSpi.objectStorage!,
			initiateMultipartUpload:
				input.initiateMultipartUpload ??
				vi.fn(async (request) => ({
					uploadAttemptId: request.uploadAttemptId,
					parts: [],
					expiresAt: now
				}))
		},
		acceptedUploads: {
			countAcceptedUploads: input.acceptedUploadCount ?? vi.fn(async () => 0)
		},
		clock: { now: () => now },
		ids: {
			...denyAllCampaignRecordSpi.ids!,
			nextSessionAudioUploadAttemptId: () => sessionAudioUploadAttemptId('upload-attempt-001')
		}
	});
}

function availabilityPort(
	result: Awaited<ReturnType<ProcessingAvailabilityPort['inspectProcessingAvailability']>>
): ProcessingAvailabilityPort {
	return { inspectProcessingAvailability: vi.fn(async () => result) };
}

function allowingThrottle(): UploadRequestThrottlePort {
	return { consumeRequest: vi.fn(async () => ({ allowed: true as const })) };
}

function supportedFile() {
	return {
		fileName: 'selected-session.webm',
		contentType: 'audio/webm',
		sizeBytes: 8_192,
		partCount: 1
	};
}
