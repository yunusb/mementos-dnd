import { describe, expect, it } from 'vitest';

import { createSessionProcessingServiceApi } from './service';
import type {
	CampaignLogGenerationProviderPort,
	CampaignLogGenerationProviderRequest,
	ProcessingStatusLookup,
	ProcessingStatusRepository,
	TranscriptionProviderPort,
	TranscriptionProviderRequest
} from './spi';
import {
	draftCampaignLogOutcome,
	draftTranscriptOutcome,
	type DraftCampaignLogOutcome,
	type DraftTranscriptOutcome,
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

class FakeTranscriptionProvider implements TranscriptionProviderPort {
	readonly requests: TranscriptionProviderRequest[] = [];

	async startTranscription(request: TranscriptionProviderRequest): Promise<DraftTranscriptOutcome> {
		this.requests.push(request);
		return draftTranscriptOutcome({
			...request,
			transcriptReferenceId: transcriptDraftReferenceId('transcript-draft-retry-001'),
			sourceRawAudioReferenceId: request.rawAudio.referenceId,
			language: 'fr',
			producedAt: fixedNow,
			segments: [{ text: 'The retry transcript is ready.' }]
		});
	}
}

class FakeCampaignLogGenerationProvider implements CampaignLogGenerationProviderPort {
	readonly requests: CampaignLogGenerationProviderRequest[] = [];

	async generateCampaignLog(
		request: CampaignLogGenerationProviderRequest
	): Promise<DraftCampaignLogOutcome> {
		this.requests.push(request);
		return draftCampaignLogOutcome({
			...request,
			campaignLogReferenceId: campaignLogDraftReferenceId('campaign-log-retry-001'),
			sourceTranscriptReferenceId: request.transcript.transcriptReferenceId,
			schemaVersion: 'campaign_log.v1',
			language: request.transcript.language,
			producedAt: fixedNow,
			sections: {
				recap: { description: 'The retry campaign log is ready.' },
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

	it('abandons active transcription jobs and treats late outcomes as no-ops', async () => {
		expect.hasAssertions();

		const statuses = new FakeProcessingStatusRepository();
		const service = createSessionProcessingServiceApi({ statuses, clock: fixedClock });
		await service.startProcessingJob(jobReference());

		await expect(
			service.abandonProcessingJob({
				...jobReference(),
				activeStep: 'transcription',
				abandonedBy: 'person-member'
			})
		).resolves.toStrictEqual({
			ok: true,
			status: {
				...jobReference(),
				status: 'abandoned',
				abandonedStep: 'transcription',
				abandonedAt: fixedNow,
				abandonedBy: 'person-member',
				updatedAt: fixedNow
			}
		});
		await expect(service.markTranscriptionSucceeded(jobReference())).resolves.toStrictEqual({
			ok: true,
			status: {
				...jobReference(),
				status: 'abandoned',
				abandonedStep: 'transcription',
				abandonedAt: fixedNow,
				abandonedBy: 'person-member',
				updatedAt: fixedNow
			}
		});
		await expect(service.markCampaignLogGenerationStarted(jobReference())).resolves.toStrictEqual({
			ok: true,
			status: {
				...jobReference(),
				status: 'abandoned',
				abandonedStep: 'transcription',
				abandonedAt: fixedNow,
				abandonedBy: 'person-member',
				updatedAt: fixedNow
			}
		});
		await expect(
			service.recordProcessingStepFailure({
				...jobReference(),
				failedStep: 'transcription',
				failureClass: 'late_provider_callback'
			})
		).resolves.toStrictEqual({
			ok: true,
			status: {
				...jobReference(),
				status: 'abandoned',
				abandonedStep: 'transcription',
				abandonedAt: fixedNow,
				abandonedBy: 'person-member',
				updatedAt: fixedNow
			}
		});
		expect(statuses.saves).toHaveLength(2);
	});

	it('abandons active campaign-log generation jobs with the active step recorded', async () => {
		expect.hasAssertions();

		const statuses = new FakeProcessingStatusRepository();
		const service = createSessionProcessingServiceApi({ statuses, clock: fixedClock });
		await service.startProcessingJob(jobReference());
		await service.markCampaignLogGenerationStarted(jobReference());

		await expect(
			service.abandonProcessingJob({
				...jobReference(),
				activeStep: 'campaign_log_generation',
				abandonedBy: 'person-member'
			})
		).resolves.toStrictEqual({
			ok: true,
			status: {
				...jobReference(),
				status: 'abandoned',
				abandonedStep: 'campaign_log_generation',
				abandonedAt: fixedNow,
				abandonedBy: 'person-member',
				updatedAt: fixedNow
			}
		});
		await expect(service.markCampaignLogGenerationSucceeded(jobReference())).resolves.toStrictEqual(
			{
				ok: true,
				status: {
					...jobReference(),
					status: 'abandoned',
					abandonedStep: 'campaign_log_generation',
					abandonedAt: fixedNow,
					abandonedBy: 'person-member',
					updatedAt: fixedNow
				}
			}
		);
		expect(statuses.saves).toHaveLength(3);
	});

	it('retries failed transcription by returning the job to transcribing with a retry provider request', async () => {
		expect.hasAssertions();

		const statuses = new FakeProcessingStatusRepository();
		const transcription = new FakeTranscriptionProvider();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription,
			clock: fixedClock
		});
		await service.startProcessingJob(jobReference());
		await service.recordProcessingStepFailure({
			...jobReference(),
			failedStep: 'transcription',
			failureClass: 'provider_unavailable'
		});

		await expect(
			service.retryProcessingStep({
				...transcriptionRetryCommand(),
				failedStep: 'transcription'
			})
		).resolves.toMatchObject({ ok: true });
		await expect(service.inspectProcessingStatus(jobReference())).resolves.toStrictEqual({
			ok: true,
			status: {
				...jobReference(),
				status: 'transcribing',
				updatedAt: fixedNow
			}
		});
		expect(transcription.requests).toStrictEqual([
			expect.objectContaining({
				attemptKind: 'retry',
				rawAudio: expect.objectContaining({
					referenceId: 'raw-audio-001'
				})
			})
		]);
		await expect(
			service.retryProcessingStep({
				...transcriptionRetryCommand(),
				failedStep: 'transcription'
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'retry_not_allowed',
			step: 'transcription'
		});
		expect(transcription.requests).toHaveLength(1);
	});

	it('retries failed campaign-log generation by returning the job to generating without rerunning transcription', async () => {
		expect.hasAssertions();

		const statuses = new FakeProcessingStatusRepository();
		const transcription = new FakeTranscriptionProvider();
		const campaignLogGeneration = new FakeCampaignLogGenerationProvider();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription,
			campaignLogGeneration,
			clock: fixedClock
		});
		await service.startProcessingJob(jobReference());
		await service.markCampaignLogGenerationStarted(jobReference());
		await service.recordProcessingStepFailure({
			...jobReference(),
			failedStep: 'campaign_log_generation',
			failureClass: 'invalid_structured_output'
		});

		await expect(
			service.retryProcessingStep({
				...campaignLogRetryCommand(),
				failedStep: 'campaign_log_generation'
			})
		).resolves.toMatchObject({ ok: true });
		await expect(service.inspectProcessingStatus(jobReference())).resolves.toStrictEqual({
			ok: true,
			status: {
				...jobReference(),
				status: 'generating_campaign_log',
				updatedAt: fixedNow
			}
		});
		expect(transcription.requests).toStrictEqual([]);
		expect(campaignLogGeneration.requests).toStrictEqual([
			expect.objectContaining({
				attemptKind: 'retry',
				transcript: {
					transcriptReferenceId: transcriptDraftReferenceId('transcript-draft-001'),
					language: 'fr'
				}
			})
		]);
	});

	it('rejects retry requests when the latest status is not the matching failed step', async () => {
		expect.hasAssertions();

		const missingStatusTranscription = new FakeTranscriptionProvider();
		const missingStatusService = createSessionProcessingServiceApi({
			statuses: new FakeProcessingStatusRepository(),
			transcription: missingStatusTranscription,
			clock: fixedClock
		});
		await expect(
			missingStatusService.retryProcessingStep({
				...transcriptionRetryCommand(),
				failedStep: 'transcription'
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'retry_not_allowed',
			step: 'transcription'
		});
		expect(missingStatusTranscription.requests).toStrictEqual([]);

		const statuses = new FakeProcessingStatusRepository();
		const transcription = new FakeTranscriptionProvider();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription,
			clock: fixedClock
		});
		await service.startProcessingJob(jobReference());

		await expect(
			service.retryProcessingStep({
				...transcriptionRetryCommand(),
				failedStep: 'transcription'
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'retry_not_allowed',
			step: 'transcription'
		});
		expect(transcription.requests).toStrictEqual([]);

		const readyStatusTranscription = new FakeTranscriptionProvider();
		const readyStatusService = createSessionProcessingServiceApi({
			statuses: new FakeProcessingStatusRepository(),
			transcription: readyStatusTranscription,
			clock: fixedClock
		});
		await readyStatusService.startProcessingJob(jobReference());
		await readyStatusService.markCampaignLogGenerationStarted(jobReference());
		await readyStatusService.markCampaignLogGenerationSucceeded(jobReference());
		await expect(
			readyStatusService.retryProcessingStep({
				...transcriptionRetryCommand(),
				failedStep: 'transcription'
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'retry_not_allowed',
			step: 'transcription'
		});
		expect(readyStatusTranscription.requests).toStrictEqual([]);

		await service.recordProcessingStepFailure({
			...jobReference(),
			failedStep: 'campaign_log_generation',
			failureClass: 'invalid_structured_output'
		});
		await expect(
			service.retryProcessingStep({
				...transcriptionRetryCommand(),
				failedStep: 'transcription'
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'retry_not_allowed',
			step: 'transcription'
		});
		expect(transcription.requests).toStrictEqual([]);
	});

	it('records a repeated retry failure as the same visible failed step', async () => {
		expect.hasAssertions();

		const statuses = new FakeProcessingStatusRepository();
		const transcription = new FakeTranscriptionProvider();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription,
			clock: fixedClock
		});
		await service.startProcessingJob(jobReference());
		await service.recordProcessingStepFailure({
			...jobReference(),
			failedStep: 'transcription',
			failureClass: 'provider_unavailable'
		});
		await service.retryProcessingStep({
			...transcriptionRetryCommand(),
			failedStep: 'transcription'
		});

		await expect(
			service.recordProcessingStepFailure({
				...jobReference(),
				failedStep: 'transcription',
				failureClass: 'provider_unavailable',
				failureReason: 'retry transcription failed'
			})
		).resolves.toStrictEqual({
			ok: true,
			status: {
				...jobReference(),
				status: 'failed',
				failedStep: 'transcription',
				failureClass: 'provider_unavailable',
				failureReason: 'retry transcription failed',
				updatedAt: fixedNow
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

function transcriptionRetryCommand() {
	return {
		...jobReference(),
		attemptId: processingAttemptId('processing-attempt-retry-transcription-001'),
		rawAudio: {
			referenceId: 'raw-audio-001',
			storageKey: 'private/campaign-m001/session-001/audio.webm',
			fileName: 'session-001.webm',
			contentType: 'audio/webm',
			sizeBytes: 128_000_000,
			durationSeconds: 10_800
		},
		vocabularyContext: {
			primaryLanguage: 'fr',
			preferredVocabulary: [{ text: 'Barovie' }]
		}
	};
}

function campaignLogRetryCommand() {
	return {
		...jobReference(),
		attemptId: processingAttemptId('processing-attempt-retry-campaign-log-001'),
		transcript: {
			transcriptReferenceId: transcriptDraftReferenceId('transcript-draft-001'),
			language: 'fr'
		},
		vocabularyContext: {
			primaryLanguage: 'fr',
			preferredVocabulary: [{ text: 'Barovie' }]
		}
	};
}

function cloneStatus(status: ProcessingJobStatus): ProcessingJobStatus {
	return {
		...status
	};
}
