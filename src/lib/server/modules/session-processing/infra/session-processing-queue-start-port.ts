import type {
	SessionProcessingStartPort,
	SessionProcessingStartRequest
} from '$lib/modules/campaign-record/core/spi';
import type { SessionProcessingServiceApi } from '$lib/modules/session-processing/core/api';
import type {
	ProcessingJobReference,
	ProcessingRawAudioReference
} from '$lib/modules/session-processing/core/domain/entities';
import {
	campaignId,
	campaignSessionId,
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
}

const systemClock: ClockPort = {
	now: () => new Date().toISOString()
};

export class SessionProcessingQueueStartPort implements SessionProcessingStartPort {
	private readonly clock: ClockPort;

	constructor(private readonly options: SessionProcessingQueueStartPortOptions) {
		this.clock = options.clock ?? systemClock;
	}

	async startProcessing(request: SessionProcessingStartRequest): Promise<void> {
		const jobReference = processingJobReferenceForUpload(request);

		await this.options.sessionProcessing.startProcessingJob(jobReference);
		await this.options.queue.enqueueProcessingJob({
			...jobReference,
			rawAudio: rawAudioReferenceForProcessing(request),
			vocabularyContext: request.vocabularyContext,
			queuedAt: this.clock.now(),
			maxAttempts: this.options.maxAttempts
		});
	}
}

function processingJobReferenceForUpload(
	request: SessionProcessingStartRequest
): ProcessingJobReference {
	return {
		jobId: processingJobId(`processing-job-${String(request.upload.uploadAttemptId)}`),
		campaignId: campaignId(String(request.upload.campaignId)),
		sessionId: campaignSessionId(String(request.upload.sessionId))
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
