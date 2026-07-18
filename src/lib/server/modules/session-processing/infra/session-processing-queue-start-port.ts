import type {
	SessionProcessingRetainedAudioStartRequest,
	SessionProcessingStartPort,
	SessionProcessingStartRequest
} from '$lib/modules/campaign-record/core/spi';
import type { SessionProcessingServiceApi } from '$lib/modules/session-processing/core/api';
import {
	allowancePersonId,
	moneyMinorUnits,
	processingAllowanceIdempotencyKey,
	processingAllowanceReservationId,
	type ProcessingAllowancePolicy,
	type ProcessingAllowanceServiceApi
} from '$lib/modules/session-processing/core/api';
import type { ProcessingAllowancePolicyRepositoryPort } from '$lib/modules/session-processing/core/allowance.spi';
import type {
	ProcessingJobReference,
	ProcessingRawAudioReference
} from '$lib/modules/session-processing/core/domain/entities';
import {
	campaignId,
	campaignSessionId,
	processingAttemptId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import type {
	ClockPort,
	ProcessingQueueRepository
} from '$lib/modules/session-processing/core/spi';

export interface SessionProcessingQueueStartPortOptions {
	sessionProcessing: SessionProcessingServiceApi;
	queue: ProcessingQueueRepository;
	clock?: ClockPort;
	maxAttempts: number;
	allowance?: ProcessingAllowanceServiceApi;
	allowancePolicyRepository?: ProcessingAllowancePolicyRepositoryPort;
	allowancePolicy?: ProcessingAllowancePolicy;
	transcriptionReservationCostMinorUnits?: number;
}

const systemClock: ClockPort = {
	now: () => new Date().toISOString()
};

export class SessionProcessingQueueStartPort implements SessionProcessingStartPort {
	private readonly clock: ClockPort;
	private policyReady: Promise<void> | null = null;

	constructor(private readonly options: SessionProcessingQueueStartPortOptions) {
		this.clock = options.clock ?? systemClock;
	}

	async startProcessing(request: SessionProcessingStartRequest) {
		return this.activateRetainedAudio({
			personId: String(request.upload.uploadedBy),
			campaignId: String(request.upload.campaignId),
			sessionId: String(request.upload.sessionId),
			rawAudio: rawAudioReferenceForProcessing(request),
			vocabularyContext: request.vocabularyContext,
			legacyJobId: processingJobId(`processing-job-${String(request.upload.uploadAttemptId)}`)
		});
	}

	async retryRetainedAudioProcessing(request: SessionProcessingRetainedAudioStartRequest) {
		return this.activateRetainedAudio({
			personId: String(request.personId),
			campaignId: String(request.campaignId),
			sessionId: String(request.sessionId),
			rawAudio: {
				referenceId: request.rawAudio.referenceId,
				storageKey: request.rawAudio.storageKey,
				fileName: request.rawAudio.fileName,
				contentType: request.rawAudio.contentType,
				sizeBytes: request.rawAudio.sizeBytes,
				durationSeconds: request.rawAudio.durationSeconds
			},
			vocabularyContext: request.vocabularyContext
		});
	}

	private async activateRetainedAudio(request: RetainedAudioActivationRequest) {
		const jobReference = processingJobReferenceForRetainedAudio(
			request,
			this.options.allowance === undefined
		);
		if (this.options.allowance !== undefined) {
			await this.ensureAllowancePolicy();
			const attemptId = processingAttemptId(
				`processing-attempt-${request.rawAudio.referenceId}-transcription`
			);
			const result = await this.options.allowance.activateRetainedAudioProcessing({
				personId: allowancePersonId(request.personId),
				...jobReference,
				attemptId,
				reservationId: processingAllowanceReservationId(
					`processing-reservation-${request.rawAudio.referenceId}-transcription`
				),
				idempotencyKey: processingAllowanceIdempotencyKey({
					jobId: jobReference.jobId,
					step: 'transcription',
					attemptId
				}),
				rawAudio: request.rawAudio,
				vocabularyContext: request.vocabularyContext,
				requestedCostMinorUnits: moneyMinorUnits(
					this.options.transcriptionReservationCostMinorUnits ?? 0
				),
				currency: this.requiredAllowancePolicy().currency,
				queuedAt: this.clock.now(),
				maxAttempts: this.options.maxAttempts
			});
			return memberActivationResult(result);
		}

		await this.options.sessionProcessing.startProcessingJob(jobReference);
		await this.options.queue.enqueueProcessingJob({
			...jobReference,
			rawAudio: request.rawAudio,
			vocabularyContext: request.vocabularyContext,
			queuedAt: this.clock.now(),
			maxAttempts: this.options.maxAttempts
		});
		return { status: 'processing_started' as const, idempotentReplay: false };
	}

	private ensureAllowancePolicy(): Promise<void> {
		if (this.options.allowancePolicyRepository === undefined) {
			return Promise.resolve();
		}
		this.policyReady ??= this.options.allowancePolicyRepository.saveProcessingAllowancePolicy(
			this.requiredAllowancePolicy(),
			this.clock.now()
		);
		return this.policyReady;
	}

	private requiredAllowancePolicy(): ProcessingAllowancePolicy {
		if (this.options.allowancePolicy === undefined) {
			throw new Error('Allowance policy is required for allowance-backed queue activation.');
		}
		return this.options.allowancePolicy;
	}
}

interface RetainedAudioActivationRequest {
	personId: string;
	campaignId: string;
	sessionId: string;
	rawAudio: ProcessingRawAudioReference;
	vocabularyContext: SessionProcessingStartRequest['vocabularyContext'];
	legacyJobId?: ProcessingJobReference['jobId'];
}

function memberActivationResult(
	result: Awaited<ReturnType<ProcessingAllowanceServiceApi['activateRetainedAudioProcessing']>>
) {
	switch (result.status) {
		case 'processing_started':
			return {
				status: result.status,
				idempotentReplay: result.idempotentReplay
			} as const;
		case 'user_allowance_unavailable':
			return {
				status: result.status,
				remainingAudioSeconds: Number(result.remainingAudioSeconds),
				nextAudioRenewalAt: result.nextAudioRenewalAt
			} as const;
		case 'deployment_ceiling_reached':
			return { status: result.status } as const;
		case 'activation_conflict':
			return { status: 'processing_temporarily_unavailable' } as const;
	}
}

function processingJobReferenceForRetainedAudio(
	request: RetainedAudioActivationRequest,
	useLegacyJobId: boolean
): ProcessingJobReference {
	return {
		jobId:
			useLegacyJobId && request.legacyJobId !== undefined
				? request.legacyJobId
				: processingJobId(`processing-job-${request.rawAudio.referenceId}`),
		campaignId: campaignId(request.campaignId),
		sessionId: campaignSessionId(request.sessionId)
	};
}

function rawAudioReferenceForProcessing(
	request: SessionProcessingStartRequest
): ProcessingRawAudioReference {
	return {
		referenceId: request.upload.rawAudio.referenceId,
		storageKey: request.upload.rawAudio.storageKey,
		fileName: request.upload.rawAudio.fileName,
		contentType: request.upload.rawAudio.contentType,
		sizeBytes: request.upload.rawAudio.sizeBytes,
		durationSeconds: request.upload.rawAudio.durationSeconds
	};
}
