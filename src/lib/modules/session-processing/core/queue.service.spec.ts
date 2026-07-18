import { describe, expect, it } from 'vitest';

import {
	draftCampaignLogOutcome,
	draftTranscriptOutcome,
	type ProcessingJobStatus
} from './domain/entities';
import {
	campaignId,
	campaignLogDraftReferenceId,
	campaignSessionId,
	processingAttemptId,
	processingJobId,
	transcriptDraftReferenceId
} from './domain/value-objects';
import { createSessionProcessingQueueWorker } from './queue';
import { createSessionProcessingServiceApi } from './service';
import type {
	CampaignLogGenerationProviderPort,
	ProcessingAttemptAccountingPort,
	ProcessingQueueClaim,
	ProcessingQueueRepository,
	ProcessingStatusLookup,
	ProcessingStatusRepository,
	TranscriptionProviderPort
} from './spi';

describe('Session Processing queue orchestration', () => {
	it('enqueues durable processing work and runs it through providers with idempotent completion', async () => {
		expect.hasAssertions();

		const queue = new FakeProcessingQueueRepository();
		const statuses = new FakeProcessingStatusRepository();
		const transcription = new FakeTranscriptionProvider();
		const campaignLog = new FakeCampaignLogGenerationProvider();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription,
			campaignLogGeneration: campaignLog,
			clock: sequenceClock([
				'2026-06-17T10:00:00.000Z',
				'2026-06-17T10:01:00.000Z',
				'2026-06-17T10:02:00.000Z'
			])
		});
		const worker = createSessionProcessingQueueWorker({
			queue,
			sessionProcessing: service,
			workerId: 'worker-a',
			clock: { now: () => '2026-06-17T10:00:00.000Z' },
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await service.startProcessingJob(jobReference());
		await queue.enqueueProcessingJob({
			...jobReference(),
			rawAudio: rawAudio(),
			vocabularyContext: vocabularyContext(),
			queuedAt: '2026-06-17T10:00:00.000Z',
			maxAttempts: 2
		});

		await expect(worker.runOnce()).resolves.toStrictEqual({
			claimed: true,
			jobId: processingJobId('processing-job-001'),
			outcome: 'completed'
		});
		await expect(worker.runOnce()).resolves.toStrictEqual({ claimed: false });

		expect(transcription.requests).toHaveLength(1);
		expect(campaignLog.requests).toHaveLength(1);
		expect(queue.completedJobIds()).toStrictEqual(['processing-job-001']);
		expect(statuses.statusFor(jobReference().jobId)).toMatchObject({
			status: 'ready_for_review',
			updatedAt: '2026-06-17T10:02:00.000Z'
		});
	});

	it('schedules retryable failures and fails closed after max attempts without logging content', async () => {
		expect.hasAssertions();

		const queue = new FakeProcessingQueueRepository();
		const statuses = new FakeProcessingStatusRepository();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription: new FailingTranscriptionProvider(),
			clock: sequenceClock([
				'2026-06-17T10:00:00.000Z',
				'2026-06-17T10:01:00.000Z',
				'2026-06-17T10:02:00.000Z'
			])
		});
		const worker = createSessionProcessingQueueWorker({
			queue,
			sessionProcessing: service,
			workerId: 'worker-a',
			clock: sequenceClock([
				'2026-06-17T10:00:00.000Z',
				'2026-06-17T10:00:00.000Z',
				'2026-06-17T10:02:00.000Z',
				'2026-06-17T10:02:00.000Z'
			]),
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await service.startProcessingJob(jobReference());
		await queue.enqueueProcessingJob({
			...jobReference(),
			rawAudio: rawAudio(),
			vocabularyContext: vocabularyContext(),
			queuedAt: '2026-06-17T10:00:00.000Z',
			maxAttempts: 2
		});

		await expect(worker.runOnce()).resolves.toMatchObject({
			claimed: true,
			outcome: 'retry_scheduled'
		});
		expect(queue.availableAt(jobReference().jobId)).toBe('2026-06-17T10:01:00.000Z');

		await expect(worker.runOnce()).resolves.toMatchObject({
			claimed: true,
			outcome: 'failed'
		});
		expect(statuses.statusFor(jobReference().jobId)).toMatchObject({
			status: 'failed',
			failedStep: 'transcription',
			failureClass: 'provider_failure'
		});
		expect(JSON.stringify(queue.attempts())).not.toContain('private/raw-audio');
		expect(JSON.stringify(queue.attempts())).not.toContain('transcript content');
		expect(JSON.stringify(queue.attempts())).not.toContain('campaign log content');
	});

	it('schedules retry delay from failure time instead of claim time for long provider attempts', async () => {
		expect.hasAssertions();

		const queue = new FakeProcessingQueueRepository();
		const statuses = new FakeProcessingStatusRepository();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription: new FailingTranscriptionProvider(),
			clock: sequenceClock(['2026-06-17T10:00:00.000Z', '2026-06-17T10:05:00.000Z'])
		});
		const worker = createSessionProcessingQueueWorker({
			queue,
			sessionProcessing: service,
			workerId: 'worker-a',
			clock: sequenceClock(['2026-06-17T10:00:00.000Z', '2026-06-17T10:05:00.000Z']),
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await service.startProcessingJob(jobReference());
		await queue.enqueueProcessingJob({
			...jobReference(),
			rawAudio: rawAudio(),
			vocabularyContext: vocabularyContext(),
			queuedAt: '2026-06-17T10:00:00.000Z',
			maxAttempts: 2
		});

		await expect(worker.runOnce()).resolves.toMatchObject({
			claimed: true,
			outcome: 'retry_scheduled'
		});
		expect(queue.availableAt(jobReference().jobId)).toBe('2026-06-17T10:06:00.000Z');
	});

	it('classifies thrown campaign-log provider failures on the campaign-log step', async () => {
		expect.hasAssertions();

		const queue = new FakeProcessingQueueRepository();
		const statuses = new FakeProcessingStatusRepository();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription: new FakeTranscriptionProvider(),
			campaignLogGeneration: new ThrowingCampaignLogGenerationProvider(),
			clock: sequenceClock([
				'2026-06-17T10:00:00.000Z',
				'2026-06-17T10:01:00.000Z',
				'2026-06-17T10:02:00.000Z'
			])
		});
		const worker = createSessionProcessingQueueWorker({
			queue,
			sessionProcessing: service,
			workerId: 'worker-a',
			clock: { now: () => '2026-06-17T10:00:00.000Z' },
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await service.startProcessingJob(jobReference());
		await queue.enqueueProcessingJob({
			...jobReference(),
			rawAudio: rawAudio(),
			vocabularyContext: vocabularyContext(),
			queuedAt: '2026-06-17T10:00:00.000Z',
			maxAttempts: 1
		});

		await expect(worker.runOnce()).resolves.toMatchObject({
			claimed: true,
			outcome: 'failed'
		});
		expect(statuses.statusFor(jobReference().jobId)).toMatchObject({
			status: 'failed',
			failedStep: 'campaign_log_generation',
			failureClass: 'provider_failure'
		});
		expect(queue.failedAttempts()).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					failureClass: 'provider_failure'
				})
			])
		);
	});

	it('preserves redacted provider failure classes from thrown provider errors', async () => {
		expect.hasAssertions();

		const queue = new FakeProcessingQueueRepository();
		const statuses = new FakeProcessingStatusRepository();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription: new FakeTranscriptionProvider(),
			campaignLogGeneration: new RateLimitedCampaignLogGenerationProvider(),
			clock: sequenceClock([
				'2026-06-17T10:00:00.000Z',
				'2026-06-17T10:01:00.000Z',
				'2026-06-17T10:02:00.000Z'
			])
		});
		const worker = createSessionProcessingQueueWorker({
			queue,
			sessionProcessing: service,
			workerId: 'worker-a',
			clock: { now: () => '2026-06-17T10:00:00.000Z' },
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await service.startProcessingJob(jobReference());
		await queue.enqueueProcessingJob({
			...jobReference(),
			rawAudio: rawAudio(),
			vocabularyContext: vocabularyContext(),
			queuedAt: '2026-06-17T10:00:00.000Z',
			maxAttempts: 1
		});

		await expect(worker.runOnce()).resolves.toMatchObject({
			claimed: true,
			outcome: 'failed'
		});
		expect(statuses.statusFor(jobReference().jobId)).toMatchObject({
			status: 'failed',
			failedStep: 'campaign_log_generation',
			failureClass: 'provider_http_429',
			failureReason: 'Provider request failed before a valid campaign log was produced.'
		});
		expect(queue.failedAttempts()).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					failureClass: 'provider_http_429',
					failureReason: 'Provider request failed before a valid campaign log was produced.'
				})
			])
		);
		expect(JSON.stringify(queue.attempts())).not.toContain('provider body');
		expect(JSON.stringify(queue.attempts())).not.toContain('transcript content');
	});

	it('retries campaign-log generation from the stored transcript without retranscribing', async () => {
		expect.hasAssertions();

		const queue = new FakeProcessingQueueRepository();
		const statuses = new FakeProcessingStatusRepository();
		const transcription = new FakeTranscriptionProvider();
		const campaignLog = new FailingOnceCampaignLogGenerationProvider();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription,
			campaignLogGeneration: campaignLog,
			clock: sequenceClock([
				'2026-06-17T10:00:00.000Z',
				'2026-06-17T10:01:00.000Z',
				'2026-06-17T10:02:00.000Z',
				'2026-06-17T10:03:00.000Z',
				'2026-06-17T10:04:00.000Z'
			])
		});
		const worker = createSessionProcessingQueueWorker({
			queue,
			sessionProcessing: service,
			workerId: 'worker-a',
			clock: sequenceClock([
				'2026-06-17T10:00:00.000Z',
				'2026-06-17T10:00:00.000Z',
				'2026-06-17T10:02:00.000Z',
				'2026-06-17T10:02:00.000Z'
			]),
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await service.startProcessingJob(jobReference());
		await queue.enqueueProcessingJob({
			...jobReference(),
			rawAudio: rawAudio(),
			vocabularyContext: vocabularyContext(),
			queuedAt: '2026-06-17T10:00:00.000Z',
			maxAttempts: 2
		});

		await expect(worker.runOnce()).resolves.toMatchObject({
			claimed: true,
			outcome: 'retry_scheduled'
		});
		await expect(worker.runOnce()).resolves.toMatchObject({
			claimed: true,
			outcome: 'completed'
		});

		expect(transcription.requests).toHaveLength(1);
		expect(campaignLog.requests).toHaveLength(2);
		expect(statuses.statusFor(jobReference().jobId)).toMatchObject({
			status: 'ready_for_review',
			updatedAt: '2026-06-17T10:04:00.000Z'
		});
	});

	it('marks abandoned queued work terminal and ignores provider execution', async () => {
		expect.hasAssertions();

		const queue = new FakeProcessingQueueRepository();
		const statuses = new FakeProcessingStatusRepository();
		const transcription = new FakeTranscriptionProvider();
		const accounting = new FakeProcessingAttemptAccountingPort();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription,
			clock: sequenceClock(['2026-06-17T10:00:00.000Z', '2026-06-17T10:01:00.000Z'])
		});
		const worker = createSessionProcessingQueueWorker({
			queue,
			sessionProcessing: service,
			attemptAccounting: accounting,
			workerId: 'worker-a',
			clock: { now: () => '2026-06-17T10:02:00.000Z' },
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await service.startProcessingJob(jobReference());
		await queue.enqueueProcessingJob({
			...jobReference(),
			rawAudio: rawAudio(),
			vocabularyContext: vocabularyContext(),
			queuedAt: '2026-06-17T10:00:00.000Z',
			maxAttempts: 2
		});
		await service.abandonProcessingJob({
			...jobReference(),
			activeStep: 'transcription',
			abandonedBy: 'person-member'
		});

		await expect(worker.runOnce()).resolves.toStrictEqual({
			claimed: true,
			jobId: processingJobId('processing-job-001'),
			outcome: 'abandoned'
		});
		expect(transcription.requests).toHaveLength(0);
		expect(queue.abandonedJobIds()).toStrictEqual(['processing-job-001']);
		expect(accounting.events).toStrictEqual(['abandon:queue-attempt-1']);
	});

	it('prepares and settles transcription and campaign-log provider attempts', async () => {
		const queue = new FakeProcessingQueueRepository();
		const statuses = new FakeProcessingStatusRepository();
		const accounting = new FakeProcessingAttemptAccountingPort();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription: new FakeTranscriptionProvider(),
			campaignLogGeneration: new FakeCampaignLogGenerationProvider(),
			clock: sequenceClock([
				'2026-06-17T10:00:00.000Z',
				'2026-06-17T10:01:00.000Z',
				'2026-06-17T10:02:00.000Z'
			])
		});
		const worker = createSessionProcessingQueueWorker({
			queue,
			sessionProcessing: service,
			attemptAccounting: accounting,
			workerId: 'worker-a',
			clock: { now: () => '2026-06-17T10:00:00.000Z' },
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await service.startProcessingJob(jobReference());
		await queue.enqueueProcessingJob({
			...jobReference(),
			rawAudio: rawAudio(),
			vocabularyContext: vocabularyContext(),
			queuedAt: '2026-06-17T10:00:00.000Z',
			maxAttempts: 2
		});

		await expect(worker.runOnce()).resolves.toMatchObject({ outcome: 'completed' });
		expect(accounting.events).toStrictEqual([
			'prepare:transcription:queue-attempt-1',
			'settle:transcription:succeeded:queue-attempt-1',
			'prepare:campaign_log_generation:queue-attempt-1',
			'settle:campaign_log_generation:succeeded:queue-attempt-1'
		]);
	});

	it('parks an unknown provider outcome without scheduling another paid attempt', async () => {
		const queue = new FakeProcessingQueueRepository();
		const statuses = new FakeProcessingStatusRepository();
		const accounting = new FakeProcessingAttemptAccountingPort({
			settlement: 'outcome_unknown'
		});
		const transcription = new FailingTranscriptionProvider();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription,
			clock: sequenceClock(['2026-06-17T10:00:00.000Z', '2026-06-17T10:01:00.000Z'])
		});
		const worker = createSessionProcessingQueueWorker({
			queue,
			sessionProcessing: service,
			attemptAccounting: accounting,
			workerId: 'worker-a',
			clock: { now: () => '2026-06-17T10:00:00.000Z' },
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await service.startProcessingJob(jobReference());
		await queue.enqueueProcessingJob({
			...jobReference(),
			rawAudio: rawAudio(),
			vocabularyContext: vocabularyContext(),
			queuedAt: '2026-06-17T10:00:00.000Z',
			maxAttempts: 3
		});

		await expect(worker.runOnce()).resolves.toMatchObject({ outcome: 'failed' });
		expect(queue.failedAttempts()).toStrictEqual([
			expect.objectContaining({ failureClass: 'provider_outcome_unknown' })
		]);
		expect(queue.availableAt(jobReference().jobId)).toBe('2026-06-17T10:00:00.000Z');
	});

	it('recovers transcription accounting before reusing a durable transcript on retry', async () => {
		const queue = new FakeProcessingQueueRepository();
		const statuses = new FakeProcessingStatusRepository();
		const accounting = new FakeProcessingAttemptAccountingPort();
		const transcription = new FakeTranscriptionProvider();
		const campaignLog = new FailingOnceCampaignLogGenerationProvider();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription,
			campaignLogGeneration: campaignLog,
			clock: sequenceClock([
				'2026-06-17T10:00:00.000Z',
				'2026-06-17T10:01:00.000Z',
				'2026-06-17T10:02:00.000Z',
				'2026-06-17T10:03:00.000Z',
				'2026-06-17T10:04:00.000Z'
			])
		});
		const worker = createSessionProcessingQueueWorker({
			queue,
			sessionProcessing: service,
			attemptAccounting: accounting,
			workerId: 'worker-a',
			clock: sequenceClock([
				'2026-06-17T10:00:00.000Z',
				'2026-06-17T10:00:00.000Z',
				'2026-06-17T10:02:00.000Z',
				'2026-06-17T10:02:00.000Z'
			]),
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await service.startProcessingJob(jobReference());
		await queue.enqueueProcessingJob({
			...jobReference(),
			rawAudio: rawAudio(),
			vocabularyContext: vocabularyContext(),
			queuedAt: '2026-06-17T10:00:00.000Z',
			maxAttempts: 2
		});
		await worker.runOnce();
		await worker.runOnce();

		expect(transcription.requests).toHaveLength(1);
		expect(accounting.events).toContain('recover:transcription:queue-attempt-2');
	});

	it('recovers accounting and completes without repeating already stored campaign-log generation', async () => {
		const queue = new FakeProcessingQueueRepository();
		const statuses = new FakeProcessingStatusRepository();
		const accounting = new FakeProcessingAttemptAccountingPort();
		const transcription = new FakeTranscriptionProvider();
		const campaignLog = new FakeCampaignLogGenerationProvider();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription,
			campaignLogGeneration: campaignLog,
			clock: sequenceClock(['2026-06-17T10:00:00.000Z', '2026-06-17T10:01:00.000Z'])
		});
		const worker = createSessionProcessingQueueWorker({
			queue,
			sessionProcessing: service,
			attemptAccounting: accounting,
			workerId: 'worker-recovery',
			clock: { now: () => '2026-06-17T10:02:00.000Z' },
			leaseSeconds: 30,
			retryDelaySeconds: 60
		});

		await service.startProcessingJob(jobReference());
		await queue.enqueueProcessingJob({
			...jobReference(),
			rawAudio: rawAudio(),
			vocabularyContext: vocabularyContext(),
			queuedAt: '2026-06-17T10:00:00.000Z',
			maxAttempts: 2
		});
		queue.seedStoredProviderMaterials(jobReference().jobId, {
			transcriptReferenceId: transcriptDraftReferenceId('transcript-already-stored'),
			language: 'fr'
		});

		await expect(worker.runOnce()).resolves.toMatchObject({ outcome: 'completed' });
		expect(transcription.requests).toHaveLength(0);
		expect(campaignLog.requests).toHaveLength(0);
		expect(accounting.events).toEqual(
			expect.arrayContaining([
				'recover:transcription:queue-attempt-1',
				'recover:campaign_log_generation:queue-attempt-1'
			])
		);
	});
});

class FakeProcessingAttemptAccountingPort implements ProcessingAttemptAccountingPort {
	readonly events: string[] = [];

	constructor(
		private readonly options: {
			settlement?: 'reconciled' | 'released' | 'outcome_unknown';
		} = {}
	) {}

	async prepareProcessingAttempt(
		input: Parameters<ProcessingAttemptAccountingPort['prepareProcessingAttempt']>[0]
	) {
		this.events.push(`prepare:${input.step}:${String(input.claim.attemptId)}`);
		return { status: 'ready' as const };
	}

	async recoverProcessingAttempts(
		input: Parameters<ProcessingAttemptAccountingPort['prepareProcessingAttempt']>[0]
	) {
		this.events.push(`recover:${input.step}:${String(input.claim.attemptId)}`);
		return { status: 'recovered' as const };
	}

	async abandonProcessingAttempts(
		input: Parameters<ProcessingAttemptAccountingPort['abandonProcessingAttempts']>[0]
	): Promise<void> {
		this.events.push(`abandon:${String(input.claim.attemptId)}`);
	}

	async settleProcessingAttempt(
		input: Parameters<ProcessingAttemptAccountingPort['settleProcessingAttempt']>[0]
	) {
		this.events.push(`settle:${input.step}:${input.outcome}:${String(input.claim.attemptId)}`);
		return {
			status: this.options.settlement ?? 'reconciled',
			idempotentReplay: false
		} as const;
	}
}

class FakeProcessingStatusRepository implements ProcessingStatusRepository {
	private readonly statuses = new Map<string, ProcessingJobStatus>();

	async getLatestProcessingStatus(
		lookup: ProcessingStatusLookup
	): Promise<ProcessingJobStatus | null> {
		const [status] = [...this.statuses.values()].filter(
			(candidate) =>
				candidate.campaignId === lookup.campaignId && candidate.sessionId === lookup.sessionId
		);

		return status ?? null;
	}

	async saveProcessingStatus(status: ProcessingJobStatus): Promise<void> {
		this.statuses.set(String(status.jobId), { ...status });
	}

	statusFor(jobId: ReturnType<typeof processingJobId>): ProcessingJobStatus | undefined {
		return this.statuses.get(String(jobId));
	}
}

class FakeProcessingQueueRepository implements ProcessingQueueRepository {
	private readonly jobs = new Map<
		string,
		Parameters<ProcessingQueueRepository['enqueueProcessingJob']>[0] & {
			state: 'queued' | 'leased' | 'completed' | 'failed' | 'abandoned';
			availableAt: string;
			attemptCount: number;
			transcript?: ProcessingQueueClaim['transcript'];
			campaignLogGenerated: boolean;
		}
	>();
	private readonly attemptRecords: Array<{
		jobId: string;
		attemptId: string;
		outcome: string;
		failureClass: string | null;
		failureReason: string | null;
	}> = [];

	async enqueueProcessingJob(
		job: Parameters<ProcessingQueueRepository['enqueueProcessingJob']>[0]
	): Promise<void> {
		this.jobs.set(String(job.jobId), {
			...job,
			state: 'queued',
			availableAt: job.queuedAt,
			attemptCount: 0,
			campaignLogGenerated: false
		});
	}

	async requeueFailedProcessingJob(
		job: Parameters<ProcessingQueueRepository['requeueFailedProcessingJob']>[0]
	): Promise<boolean> {
		const existing = this.jobs.get(String(job.jobId));
		if (existing === undefined || existing.state !== 'failed') {
			return false;
		}

		this.jobs.set(String(job.jobId), {
			...existing,
			rawAudio: job.rawAudio ?? existing.rawAudio,
			vocabularyContext: job.vocabularyContext,
			transcript: job.transcript,
			state: 'queued',
			availableAt: job.queuedAt,
			attemptCount: 0,
			maxAttempts: job.maxAttempts
		});
		return true;
	}

	async claimNextProcessingJob(request: {
		workerId: string;
		claimedAt: string;
		leaseExpiresAt: string;
	}): Promise<ProcessingQueueClaim | null> {
		const job = [...this.jobs.values()].find(
			(candidate) => candidate.state === 'queued' && candidate.availableAt <= request.claimedAt
		);
		if (job === undefined) {
			return null;
		}

		job.state = 'leased';
		job.attemptCount += 1;
		return {
			...job,
			attemptId: processingAttemptId(`queue-attempt-${job.attemptCount}`),
			attemptNumber: job.attemptCount,
			workerId: request.workerId,
			claimedAt: request.claimedAt,
			leaseExpiresAt: request.leaseExpiresAt
		};
	}

	async completeProcessingJob(claim: ProcessingQueueClaim): Promise<void> {
		this.jobs.get(String(claim.jobId))!.state = 'completed';
		this.attemptRecords.push(this.attemptRecord(claim, 'completed'));
	}

	async recordProcessingJobTranscript(
		claim: ProcessingQueueClaim,
		transcript: NonNullable<ProcessingQueueClaim['transcript']>
	): Promise<void> {
		this.jobs.get(String(claim.jobId))!.transcript = transcript;
	}

	async recordProcessingJobCampaignLogGenerated(claim: ProcessingQueueClaim): Promise<void> {
		this.jobs.get(String(claim.jobId))!.campaignLogGenerated = true;
	}

	async scheduleProcessingJobRetry(
		claim: ProcessingQueueClaim,
		input: {
			availableAt: string;
			failureClass: string;
			failureReason?: string;
			transcript?: ProcessingQueueClaim['transcript'];
		}
	): Promise<void> {
		const job = this.jobs.get(String(claim.jobId))!;
		job.state = 'queued';
		job.availableAt = input.availableAt;
		job.transcript = input.transcript;
		this.attemptRecords.push(
			this.attemptRecord(claim, 'retry_scheduled', input.failureClass, input.failureReason)
		);
	}

	async failProcessingJob(
		claim: ProcessingQueueClaim,
		input: { failureClass: string; failureReason?: string }
	): Promise<void> {
		this.jobs.get(String(claim.jobId))!.state = 'failed';
		this.attemptRecords.push(
			this.attemptRecord(claim, 'failed', input.failureClass, input.failureReason)
		);
	}

	async abandonProcessingJob(claim: ProcessingQueueClaim): Promise<void> {
		this.jobs.get(String(claim.jobId))!.state = 'abandoned';
		this.attemptRecords.push(this.attemptRecord(claim, 'abandoned'));
	}

	completedJobIds(): string[] {
		return [...this.jobs.values()]
			.filter((job) => job.state === 'completed')
			.map((job) => String(job.jobId));
	}

	abandonedJobIds(): string[] {
		return [...this.jobs.values()]
			.filter((job) => job.state === 'abandoned')
			.map((job) => String(job.jobId));
	}

	availableAt(jobId: ReturnType<typeof processingJobId>): string | undefined {
		return this.jobs.get(String(jobId))?.availableAt;
	}

	attempts() {
		return this.attemptRecords.map((attempt) => ({ ...attempt }));
	}

	failedAttempts() {
		return this.attemptRecords.filter((attempt) => attempt.outcome === 'failed');
	}

	seedStoredProviderMaterials(
		jobId: ReturnType<typeof processingJobId>,
		transcript: NonNullable<ProcessingQueueClaim['transcript']>
	): void {
		const job = this.jobs.get(String(jobId))!;
		job.transcript = transcript;
		job.campaignLogGenerated = true;
	}

	private attemptRecord(
		claim: ProcessingQueueClaim,
		outcome: string,
		failureClass: string | null = null,
		failureReason: string | null = null
	) {
		return {
			jobId: String(claim.jobId),
			attemptId: String(claim.attemptId),
			outcome,
			failureClass,
			failureReason
		};
	}
}

class FakeTranscriptionProvider implements TranscriptionProviderPort {
	readonly requests: unknown[] = [];

	async startTranscription(
		request: Parameters<TranscriptionProviderPort['startTranscription']>[0]
	) {
		this.requests.push(request);
		return draftTranscriptOutcome({
			...jobReference(),
			attemptId: request.attemptId,
			transcriptReferenceId: transcriptDraftReferenceId('transcript-draft-001'),
			sourceRawAudioReferenceId: request.rawAudio.referenceId,
			language: request.vocabularyContext.primaryLanguage,
			producedAt: '2026-06-17T10:10:00.000Z',
			segments: [{ text: 'transcript content' }]
		});
	}
}

class FailingTranscriptionProvider implements TranscriptionProviderPort {
	async startTranscription(): Promise<never> {
		throw new Error('transient provider failure with no private content');
	}
}

class FakeCampaignLogGenerationProvider implements CampaignLogGenerationProviderPort {
	readonly requests: unknown[] = [];

	async generateCampaignLog(
		request: Parameters<CampaignLogGenerationProviderPort['generateCampaignLog']>[0]
	) {
		this.requests.push(request);
		return draftCampaignLogOutcome({
			...jobReference(),
			attemptId: request.attemptId,
			campaignLogReferenceId: campaignLogDraftReferenceId('campaign-log-draft-001'),
			sourceTranscriptReferenceId: request.transcript.transcriptReferenceId,
			schemaVersion: 'campaign_log.v1',
			language: request.transcript.language,
			producedAt: '2026-06-17T10:11:00.000Z',
			sections: {
				recap: { description: 'campaign log content' },
				keyEvents: [],
				npcsEncountered: [],
				locationsVisited: [],
				questUpdates: [],
				lootRewards: [],
				characterMoments: [],
				unresolvedQuestions: [],
				nextSessionHooks: []
			},
			uncertainties: []
		});
	}
}

class ThrowingCampaignLogGenerationProvider implements CampaignLogGenerationProviderPort {
	async generateCampaignLog(): Promise<never> {
		throw new Error('transient campaign-log provider failure with no private content');
	}
}

class RateLimitedCampaignLogGenerationProvider implements CampaignLogGenerationProviderPort {
	async generateCampaignLog(): Promise<never> {
		throw Object.assign(
			new Error('provider body may include private diagnostics and must not be recorded'),
			{
				failureClass: 'provider_http_429',
				failureReason: 'Provider request failed before a valid campaign log was produced.'
			}
		);
	}
}

class FailingOnceCampaignLogGenerationProvider extends FakeCampaignLogGenerationProvider {
	private remainingFailures = 1;

	override async generateCampaignLog(
		request: Parameters<CampaignLogGenerationProviderPort['generateCampaignLog']>[0]
	) {
		this.requests.push(request);
		if (this.remainingFailures > 0) {
			this.remainingFailures -= 1;
			throw new Error('single transient campaign-log provider failure');
		}

		return draftCampaignLogOutcome({
			...jobReference(),
			attemptId: request.attemptId,
			campaignLogReferenceId: campaignLogDraftReferenceId('campaign-log-draft-001'),
			sourceTranscriptReferenceId: request.transcript.transcriptReferenceId,
			schemaVersion: 'campaign_log.v1',
			language: request.transcript.language,
			producedAt: '2026-06-17T10:11:00.000Z',
			sections: {
				recap: { description: 'campaign log content' },
				keyEvents: [],
				npcsEncountered: [],
				locationsVisited: [],
				questUpdates: [],
				lootRewards: [],
				characterMoments: [],
				unresolvedQuestions: [],
				nextSessionHooks: []
			},
			uncertainties: []
		});
	}
}

function jobReference() {
	return {
		jobId: processingJobId('processing-job-001'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
	};
}

function rawAudio() {
	return {
		referenceId: 'raw-audio-upload-attempt-001',
		storageKey: 'private/raw-audio/campaign-m001/session-001/session-001.webm',
		fileName: 'session-001.webm',
		contentType: 'audio/webm',
		sizeBytes: 50_000_000,
		durationSeconds: 7200
	};
}

function vocabularyContext() {
	return {
		primaryLanguage: 'fr',
		preferredVocabulary: [{ text: 'Barovie' }]
	};
}

function sequenceClock(values: string[]) {
	let next = 0;
	return {
		now: () => values[next++] ?? values.at(-1) ?? '2026-06-17T10:00:00.000Z'
	};
}
