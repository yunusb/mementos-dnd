import { describe, expect, it } from 'vitest';

import { createSessionProcessingServiceApi } from './service';
import type { ProcessingStatusLookup, ProcessingStatusRepository } from './spi';
import type { ProcessingJobStatus } from './domain/entities';
import { campaignId, campaignSessionId, processingJobId } from './domain/value-objects';

const fixedNow = '2026-06-12T11:00:00.000Z';
const fixedClock = { now: () => fixedNow };

class FakeProcessingStatusRepository implements ProcessingStatusRepository {
	readonly saves: ProcessingJobStatus[] = [];
	private readonly statuses = new Map<string, ProcessingJobStatus>();

	async getLatestProcessingStatus(
		lookup: ProcessingStatusLookup
	): Promise<ProcessingJobStatus | null> {
		const status = [...this.statuses.values()].find(
			(candidate) =>
				candidate.campaignId === lookup.campaignId && candidate.sessionId === lookup.sessionId
		);

		return status === undefined ? null : cloneStatus(status);
	}

	async saveProcessingStatus(status: ProcessingJobStatus): Promise<void> {
		this.saves.push(cloneStatus(status));
		this.statuses.set(String(status.jobId), cloneStatus(status));
	}
}

describe('Session Processing durable status lifecycle', () => {
	it('starts a processing job in the transcribing state and can inspect the latest status', async () => {
		expect.hasAssertions();

		const statuses = new FakeProcessingStatusRepository();
		const service = createSessionProcessingServiceApi({ statuses, clock: fixedClock });

		const started = await service.startProcessingJob(jobReference());

		expect(started).toStrictEqual({
			ok: true,
			status: {
				...jobReference(),
				status: 'transcribing',
				updatedAt: fixedNow
			}
		});
		await expect(
			service.inspectProcessingStatus({
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001')
			})
		).resolves.toStrictEqual({
			ok: true,
			status: started.status
		});
	});

	it('moves from transcription to campaign-log generation and then ready for review', async () => {
		expect.hasAssertions();

		const statuses = new FakeProcessingStatusRepository();
		const service = createSessionProcessingServiceApi({ statuses, clock: fixedClock });
		await service.startProcessingJob(jobReference());
		await service.markTranscriptionSucceeded(jobReference());

		await expect(service.markCampaignLogGenerationStarted(jobReference())).resolves.toStrictEqual({
			ok: true,
			status: {
				...jobReference(),
				status: 'generating_campaign_log',
				updatedAt: fixedNow
			}
		});
		await expect(service.markCampaignLogGenerationSucceeded(jobReference())).resolves.toStrictEqual(
			{
				ok: true,
				status: {
					...jobReference(),
					status: 'ready_for_review',
					updatedAt: fixedNow
				}
			}
		);
	});

	it('records failed transcription and campaign-log generation with the failed step identified', async () => {
		expect.hasAssertions();

		const statuses = new FakeProcessingStatusRepository();
		const service = createSessionProcessingServiceApi({ statuses, clock: fixedClock });
		await service.startProcessingJob(jobReference());

		await expect(
			service.recordProcessingStepFailure({
				...jobReference(),
				failedStep: 'transcription',
				failureClass: 'provider_unavailable',
				failureReason: 'transcription provider timed out'
			})
		).resolves.toStrictEqual({
			ok: true,
			status: {
				...jobReference(),
				status: 'failed',
				failedStep: 'transcription',
				failureClass: 'provider_unavailable',
				failureReason: 'transcription provider timed out',
				updatedAt: fixedNow
			}
		});

		const secondJob = {
			jobId: processingJobId('processing-job-002'),
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-002')
		};
		await service.startProcessingJob(secondJob);

		await expect(
			service.recordProcessingStepFailure({
				...secondJob,
				failedStep: 'campaign_log_generation',
				failureClass: 'invalid_structured_output'
			})
		).resolves.toMatchObject({
			ok: true,
			status: {
				status: 'failed',
				failedStep: 'campaign_log_generation',
				failureClass: 'invalid_structured_output'
			}
		});
	});

	it('distinguishes a session with no processing status yet', async () => {
		expect.hasAssertions();

		const service = createSessionProcessingServiceApi({
			statuses: new FakeProcessingStatusRepository(),
			clock: fixedClock
		});

		await expect(
			service.inspectProcessingStatus({
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001')
			})
		).resolves.toStrictEqual({
			ok: true,
			status: null
		});
	});

	it('does not regress a later status when a duplicate processing start arrives', async () => {
		expect.hasAssertions();

		const statuses = new FakeProcessingStatusRepository();
		const service = createSessionProcessingServiceApi({ statuses, clock: fixedClock });

		await service.startProcessingJob(jobReference());
		await service.markCampaignLogGenerationStarted(jobReference());
		await service.startProcessingJob(jobReference());

		await expect(
			service.inspectProcessingStatus({
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001')
			})
		).resolves.toMatchObject({
			ok: true,
			status: {
				status: 'generating_campaign_log'
			}
		});
	});

	it('treats ready and failed statuses as terminal for late transition events', async () => {
		expect.hasAssertions();

		const statuses = new FakeProcessingStatusRepository();
		const service = createSessionProcessingServiceApi({ statuses, clock: fixedClock });

		await service.startProcessingJob(jobReference());
		await service.markCampaignLogGenerationStarted(jobReference());
		await service.markCampaignLogGenerationSucceeded(jobReference());

		await expect(
			service.recordProcessingStepFailure({
				...jobReference(),
				failedStep: 'campaign_log_generation',
				failureClass: 'late_provider_callback'
			})
		).resolves.toMatchObject({
			ok: true,
			status: {
				status: 'ready_for_review'
			}
		});

		const failedJob = {
			jobId: processingJobId('processing-job-003'),
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-003')
		};

		await service.startProcessingJob(failedJob);
		await service.recordProcessingStepFailure({
			...failedJob,
			failedStep: 'transcription',
			failureClass: 'provider_unavailable'
		});

		await expect(service.markCampaignLogGenerationSucceeded(failedJob)).resolves.toMatchObject({
			ok: true,
			status: {
				status: 'failed',
				failedStep: 'transcription',
				failureClass: 'provider_unavailable'
			}
		});
		await expect(
			service.recordProcessingStepFailure({
				...failedJob,
				failedStep: 'campaign_log_generation',
				failureClass: 'late_provider_callback'
			})
		).resolves.toMatchObject({
			ok: true,
			status: {
				status: 'failed',
				failedStep: 'transcription',
				failureClass: 'provider_unavailable'
			}
		});
	});
});

function jobReference() {
	return {
		jobId: processingJobId('processing-job-001'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
	};
}

function cloneStatus(status: ProcessingJobStatus): ProcessingJobStatus {
	return {
		...status
	};
}
