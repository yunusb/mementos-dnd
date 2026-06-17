import type { SessionProcessingServiceApi } from './api';
import type { ProcessingStep, TranscriptProcessingReference } from './domain/entities';
import type { ProcessingJobId } from './domain/value-objects';
import type { ClockPort, ProcessingQueueClaim, ProcessingQueueRepository } from './spi';

export type QueuedProcessingOutcome = 'completed' | 'retry_scheduled' | 'failed' | 'abandoned';

export type RunQueuedProcessingResult =
	| { claimed: false }
	| {
			claimed: true;
			jobId: ProcessingJobId;
			outcome: QueuedProcessingOutcome;
	  };

export interface SessionProcessingQueueWorkerOptions {
	queue: ProcessingQueueRepository;
	sessionProcessing: SessionProcessingServiceApi;
	workerId: string;
	clock?: ClockPort;
	leaseSeconds: number;
	retryDelaySeconds: number;
}

export interface SessionProcessingQueueWorker {
	runOnce(): Promise<RunQueuedProcessingResult>;
}

const systemClock: ClockPort = {
	now: () => new Date().toISOString()
};

export function createSessionProcessingQueueWorker(
	options: SessionProcessingQueueWorkerOptions
): SessionProcessingQueueWorker {
	const clock = options.clock ?? systemClock;

	return {
		runOnce: async () => {
			const claimedAt = clock.now();
			const claim = await options.queue.claimNextProcessingJob({
				workerId: options.workerId,
				claimedAt,
				leaseExpiresAt: addSeconds(claimedAt, options.leaseSeconds)
			});

			if (claim === null) {
				return { claimed: false };
			}

			const outcome = await runClaimedJob(options, claim);
			return { claimed: true, jobId: claim.jobId, outcome };
		}
	};
}

async function runClaimedJob(
	options: SessionProcessingQueueWorkerOptions,
	claim: ProcessingQueueClaim
): Promise<QueuedProcessingOutcome> {
	const latestStatus = await options.sessionProcessing.inspectProcessingStatus(claim);
	if (latestStatus.status?.status === 'abandoned') {
		await options.queue.abandonProcessingJob(claim);
		return 'abandoned';
	}

	let activeStep: ProcessingStep = 'transcription';
	let transcriptForRetry = claim.transcript;

	try {
		const transcript = transcriptForRetry ?? (await runTranscription(options, claim));
		if (transcript === null) {
			return handleFailure(options, claim, 'transcription', {
				failureClass: 'provider_unavailable'
			});
		}
		transcriptForRetry = transcript;

		activeStep = 'campaign_log_generation';
		const campaignLogGenerated = await runCampaignLogGeneration(options, claim, transcript);
		if (!campaignLogGenerated) {
			return handleFailure(options, claim, 'campaign_log_generation', {
				failureClass: 'provider_unavailable',
				transcript
			});
		}

		await options.sessionProcessing.markCampaignLogGenerationSucceeded(claim);
		await options.queue.completeProcessingJob(claim);
		return 'completed';
	} catch {
		return handleFailure(options, claim, activeStep, {
			failureClass: 'provider_failure',
			transcript: transcriptForRetry
		});
	}
}

async function runTranscription(
	options: SessionProcessingQueueWorkerOptions,
	claim: ProcessingQueueClaim
): Promise<TranscriptProcessingReference | null> {
	const status = await options.sessionProcessing.inspectProcessingStatus(claim);
	const result =
		status.status?.status === 'failed' && status.status.failedStep === 'transcription'
			? await options.sessionProcessing.retryProcessingStep({
					...claim,
					failedStep: 'transcription',
					rawAudio: claim.rawAudio,
					vocabularyContext: claim.vocabularyContext
				})
			: await options.sessionProcessing.runTranscriptionStep({
					...claim,
					rawAudio: claim.rawAudio,
					vocabularyContext: claim.vocabularyContext
				});

	if (!result.ok || !('transcript' in result)) {
		return null;
	}

	return {
		transcriptReferenceId: result.transcript.transcriptReferenceId,
		language: result.transcript.language
	};
}

async function runCampaignLogGeneration(
	options: SessionProcessingQueueWorkerOptions,
	claim: ProcessingQueueClaim,
	transcript: TranscriptProcessingReference
): Promise<boolean> {
	await options.sessionProcessing.markCampaignLogGenerationStarted(claim);
	const status = await options.sessionProcessing.inspectProcessingStatus(claim);
	const result =
		status.status?.status === 'failed' && status.status.failedStep === 'campaign_log_generation'
			? await options.sessionProcessing.retryProcessingStep({
					...claim,
					failedStep: 'campaign_log_generation',
					transcript,
					vocabularyContext: claim.vocabularyContext
				})
			: await options.sessionProcessing.runCampaignLogGenerationStep({
					...claim,
					transcript,
					vocabularyContext: claim.vocabularyContext
				});

	return result.ok && 'campaignLog' in result;
}

async function handleFailure(
	options: SessionProcessingQueueWorkerOptions,
	claim: ProcessingQueueClaim,
	failedStep: ProcessingStep,
	failure: {
		failureClass: string;
		failureReason?: string;
		transcript?: TranscriptProcessingReference;
	}
): Promise<QueuedProcessingOutcome> {
	await options.sessionProcessing.recordProcessingStepFailure({
		...claim,
		failedStep,
		failureClass: failure.failureClass,
		failureReason: failure.failureReason
	});

	if (claim.attemptNumber < claim.maxAttempts) {
		await options.queue.scheduleProcessingJobRetry(claim, {
			availableAt: addSeconds(claim.claimedAt, options.retryDelaySeconds),
			failureClass: failure.failureClass,
			failureReason: failure.failureReason,
			transcript: failure.transcript
		});
		return 'retry_scheduled';
	}

	await options.queue.failProcessingJob(claim, failure);
	return 'failed';
}

function addSeconds(timestamp: string, seconds: number): string {
	return new Date(new Date(timestamp).getTime() + seconds * 1000).toISOString();
}
