import type {
	SessionProcessingRetryPort,
	SessionProcessingRetryRequest,
	SessionProcessingRetryResult
} from '$lib/modules/campaign-record/core/spi';
import type { SessionProcessingServiceApi } from '$lib/modules/session-processing/core/api';
import type { VocabularyContext } from '$lib/modules/session-processing/core/domain/entities';
import {
	campaignId,
	campaignSessionId,
	transcriptDraftReferenceId
} from '$lib/modules/session-processing/core/domain/value-objects';
import type {
	ClockPort,
	ProcessingQueueRepository
} from '$lib/modules/session-processing/core/spi';

export interface SessionProcessingQueueRetryPortOptions {
	sessionProcessing: SessionProcessingServiceApi;
	queue: ProcessingQueueRepository;
	clock?: ClockPort;
	maxAttempts: number;
}

const systemClock: ClockPort = {
	now: () => new Date().toISOString()
};

export class SessionProcessingQueueRetryPort implements SessionProcessingRetryPort {
	private readonly clock: ClockPort;

	constructor(private readonly options: SessionProcessingQueueRetryPortOptions) {
		this.clock = options.clock ?? systemClock;
	}

	async retryFailedProcessingStep(
		request: SessionProcessingRetryRequest
	): Promise<SessionProcessingRetryResult> {
		const lookup = {
			campaignId: campaignId(String(request.campaignId)),
			sessionId: campaignSessionId(String(request.sessionId))
		};
		const latest = await this.options.sessionProcessing.inspectProcessingStatus(lookup);

		if (latest.status?.status !== 'failed' || latest.status.failedStep !== request.failedStep) {
			return rejected(request);
		}

		const requeued = await this.options.queue.requeueFailedProcessingJob({
			...lookup,
			jobId: latest.status.jobId,
			rawAudio: request.failedStep === 'transcription' ? request.rawAudio : undefined,
			transcript:
				request.failedStep === 'campaign_log_generation'
					? {
							transcriptReferenceId: transcriptDraftReferenceId(
								String(request.transcript.transcriptReferenceId)
							),
							language: request.transcript.language
						}
					: undefined,
			vocabularyContext: copyVocabularyContext(request.vocabularyContext),
			queuedAt: this.clock.now(),
			maxAttempts: this.options.maxAttempts
		});

		return requeued ? { ok: true } : rejected(request);
	}
}

function rejected(request: SessionProcessingRetryRequest): SessionProcessingRetryResult {
	return {
		ok: false,
		reason: 'retry_not_allowed',
		step: request.failedStep
	};
}

function copyVocabularyContext(
	vocabularyContext: SessionProcessingRetryRequest['vocabularyContext']
): VocabularyContext {
	return {
		primaryLanguage: vocabularyContext.primaryLanguage,
		preferredVocabulary: vocabularyContext.preferredVocabulary.map((term) => ({ text: term.text }))
	};
}
