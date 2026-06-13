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
	draftTranscriptOutcome,
	type DraftTranscriptOutcome,
	type ProcessingJobStatus
} from './domain/entities';
import { draftCampaignLogOutcome, type DraftCampaignLogOutcome } from './domain/entities';
import {
	campaignId,
	campaignLogDraftReferenceId,
	campaignSessionId,
	processingAttemptId,
	processingJobId,
	transcriptDraftReferenceId
} from './domain/value-objects';
import type { RunCampaignLogGenerationStepCommand, RunTranscriptionStepCommand } from './commands';

class FakeTranscriptionProvider implements TranscriptionProviderPort {
	readonly requests: TranscriptionProviderRequest[] = [];

	constructor(private readonly outcome: DraftTranscriptOutcome = defaultTranscriptOutcome()) {}

	async startTranscription(request: TranscriptionProviderRequest): Promise<DraftTranscriptOutcome> {
		this.requests.push(request);
		return this.outcome;
	}
}

class FakeCampaignLogGenerationProvider implements CampaignLogGenerationProviderPort {
	readonly requests: CampaignLogGenerationProviderRequest[] = [];

	constructor(private readonly outcome: DraftCampaignLogOutcome = defaultCampaignLogOutcome()) {}

	async generateCampaignLog(
		request: CampaignLogGenerationProviderRequest
	): Promise<DraftCampaignLogOutcome> {
		this.requests.push(request);
		return this.outcome;
	}
}

class FakeProcessingStatusRepository implements ProcessingStatusRepository {
	private readonly statuses = new Map<string, ProcessingJobStatus>();

	async getLatestProcessingStatus(
		lookup: ProcessingStatusLookup
	): Promise<ProcessingJobStatus | null> {
		const status = [...this.statuses.values()].find(
			(candidate) =>
				candidate.campaignId === lookup.campaignId && candidate.sessionId === lookup.sessionId
		);

		return status === undefined ? null : { ...status };
	}

	async saveProcessingStatus(status: ProcessingJobStatus): Promise<void> {
		this.statuses.set(String(status.jobId), { ...status });
	}
}

describe('Session Processing vocabulary context', () => {
	it('supplies preferred vocabulary context when transcription starts', async () => {
		const transcription = new FakeTranscriptionProvider();
		const service = createSessionProcessingServiceApi({ transcription });

		const result = await service.runTranscriptionStep(transcriptionCommand());

		expect(result).toMatchObject({ ok: true });
		expect(transcription.requests).toStrictEqual([
			expect.objectContaining({
				attemptKind: 'initial',
				vocabularyContext: {
					primaryLanguage: 'fr',
					preferredVocabulary: [{ text: 'Barovie' }, { text: 'Strahd' }]
				}
			})
		]);
	});

	it('supplies preferred vocabulary context when campaign-log generation starts', async () => {
		const campaignLogGeneration = new FakeCampaignLogGenerationProvider();
		const service = createSessionProcessingServiceApi({ campaignLogGeneration });

		const result = await service.runCampaignLogGenerationStep(campaignLogCommand());

		expect(result).toMatchObject({ ok: true, campaignLog: defaultCampaignLogOutcome() });
		expect(campaignLogGeneration.requests).toStrictEqual([
			expect.objectContaining({
				attemptKind: 'initial',
				vocabularyContext: {
					primaryLanguage: 'fr',
					preferredVocabulary: [{ text: 'Barovie' }, { text: 'Strahd' }]
				}
			})
		]);
	});

	it('continues transcription and campaign-log generation when no vocabulary hints exist', async () => {
		const transcription = new FakeTranscriptionProvider();
		const campaignLogGeneration = new FakeCampaignLogGenerationProvider();
		const service = createSessionProcessingServiceApi({ transcription, campaignLogGeneration });

		const transcriptionResult = await service.runTranscriptionStep(
			transcriptionCommand(emptyVocabularyContext())
		);
		const campaignLogResult = await service.runCampaignLogGenerationStep(
			campaignLogCommand(emptyVocabularyContext())
		);

		expect(transcriptionResult).toMatchObject({ ok: true });
		expect(campaignLogResult).toMatchObject({ ok: true, campaignLog: defaultCampaignLogOutcome() });
		expect(transcription.requests[0]?.vocabularyContext.preferredVocabulary).toStrictEqual([]);
		expect(campaignLogGeneration.requests[0]?.vocabularyContext.preferredVocabulary).toStrictEqual(
			[]
		);
	});

	it('uses the same vocabulary context contract for retry-shaped processing requests', async () => {
		const statuses = new FakeProcessingStatusRepository();
		const transcription = new FakeTranscriptionProvider();
		const campaignLogGeneration = new FakeCampaignLogGenerationProvider();
		const service = createSessionProcessingServiceApi({
			statuses,
			transcription,
			campaignLogGeneration
		});

		await service.startProcessingJob(processingJobReference());
		await service.recordProcessingStepFailure({
			...processingJobReference(),
			failedStep: 'transcription'
		});
		await service.retryProcessingStep({
			...transcriptionCommand(),
			failedStep: 'transcription'
		});
		await service.recordProcessingStepFailure({
			...processingJobReference(),
			failedStep: 'campaign_log_generation'
		});
		await service.retryProcessingStep({
			...campaignLogCommand(),
			failedStep: 'campaign_log_generation'
		});

		expect(transcription.requests).toStrictEqual([
			expect.objectContaining({
				attemptKind: 'retry',
				vocabularyContext: {
					primaryLanguage: 'fr',
					preferredVocabulary: [{ text: 'Barovie' }, { text: 'Strahd' }]
				}
			})
		]);
		expect(campaignLogGeneration.requests).toStrictEqual([
			expect.objectContaining({
				attemptKind: 'retry',
				vocabularyContext: {
					primaryLanguage: 'fr',
					preferredVocabulary: [{ text: 'Barovie' }, { text: 'Strahd' }]
				}
			})
		]);
	});
});

function processingJobReference() {
	return {
		jobId: processingJobId('processing-job-001'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
	};
}

function transcriptionCommand(
	vocabularyContext: RunTranscriptionStepCommand['vocabularyContext'] = defaultVocabularyContext()
): RunTranscriptionStepCommand {
	return {
		...processingJobReference(),
		attemptId: processingAttemptId('processing-attempt-001'),
		rawAudio: {
			referenceId: 'raw-audio-001',
			storageKey: 'private/campaign-m001/session-001/audio.webm',
			fileName: 'session-001.webm',
			contentType: 'audio/webm',
			sizeBytes: 256_000_000,
			durationSeconds: 14_400
		},
		vocabularyContext
	};
}

function campaignLogCommand(
	vocabularyContext: RunCampaignLogGenerationStepCommand['vocabularyContext'] = defaultVocabularyContext()
): RunCampaignLogGenerationStepCommand {
	return {
		...processingJobReference(),
		attemptId: processingAttemptId('processing-attempt-002'),
		transcript: {
			transcriptReferenceId: transcriptDraftReferenceId('transcript-draft-001'),
			language: 'fr'
		},
		vocabularyContext
	};
}

function defaultVocabularyContext() {
	return {
		primaryLanguage: 'fr',
		preferredVocabulary: [{ text: 'Barovie' }, { text: 'Strahd' }]
	};
}

function emptyVocabularyContext() {
	return {
		primaryLanguage: 'fr',
		preferredVocabulary: []
	};
}

function defaultTranscriptOutcome(): DraftTranscriptOutcome {
	return draftTranscriptOutcome({
		jobId: processingJobId('processing-job-001'),
		attemptId: processingAttemptId('processing-attempt-001'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		transcriptReferenceId: transcriptDraftReferenceId('transcript-draft-001'),
		sourceRawAudioReferenceId: 'raw-audio-001',
		language: 'fr',
		producedAt: '2026-06-12T15:00:00.000Z',
		segments: [
			{
				startOffsetSeconds: 0,
				endOffsetSeconds: 4,
				speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
				text: 'A draft transcript for the table.'
			}
		]
	});
}

function defaultCampaignLogOutcome(): DraftCampaignLogOutcome {
	return draftCampaignLogOutcome({
		jobId: processingJobId('processing-job-001'),
		attemptId: processingAttemptId('processing-attempt-002'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		campaignLogReferenceId: campaignLogDraftReferenceId('campaign-log-draft-001'),
		sourceTranscriptReferenceId: transcriptDraftReferenceId('transcript-draft-001'),
		schemaVersion: 'campaign_log.v1',
		language: 'fr',
		producedAt: '2026-06-12T16:00:00.000Z',
		sections: {
			recap: {
				description: 'The party crossed the old bridge before dawn.',
				confidence: 'high'
			},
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
