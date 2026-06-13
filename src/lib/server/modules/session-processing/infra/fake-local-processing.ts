import {
	draftCampaignLogMaterial,
	draftTranscriptMaterial
} from '$lib/modules/campaign-record/core/api';
import type {
	DraftCampaignLogMaterialWriter,
	DraftTranscriptMaterialWriter,
	SessionProcessingStartRequest,
	SessionProcessingStartPort
} from '$lib/modules/campaign-record/core/spi';
import type { SessionProcessingServiceApi } from '$lib/modules/session-processing/core/api';
import type {
	DraftCampaignLogOutcome,
	DraftCampaignLogSections,
	DraftTranscriptOutcome,
	DraftTranscriptSegment,
	ProcessingJobReference
} from '$lib/modules/session-processing/core/domain/entities';
import {
	draftCampaignLogOutcome,
	draftTranscriptOutcome
} from '$lib/modules/session-processing/core/domain/entities';
import {
	campaignId,
	campaignLogDraftReferenceId,
	campaignSessionId,
	processingAttemptId,
	processingJobId,
	transcriptDraftReferenceId
} from '$lib/modules/session-processing/core/domain/value-objects';
import type {
	CampaignLogGenerationProviderPort,
	CampaignLogGenerationProviderRequest,
	TranscriptionProviderPort,
	TranscriptionProviderRequest
} from '$lib/modules/session-processing/core/spi';

export type FakeLocalSessionProcessingDiagnosticStep = 'transcription' | 'campaign_log_generation';

export interface FakeLocalSessionProcessingDiagnosticRecord {
	step: FakeLocalSessionProcessingDiagnosticStep;
	campaignId: string;
	sessionId: string;
	jobId: string;
	attemptId: string;
	attemptKind: 'initial' | 'retry';
	primaryLanguage: string;
	preferredVocabularyTermCount: number;
	rawAudioReferenceId?: string;
	transcriptReferenceId?: string;
	schemaVersion?: 'campaign_log.v1';
	campaignLogSectionCount?: number;
}

export interface FakeLocalTranscriptionProviderOptions {
	producedAt?: string;
	segments?: readonly DraftTranscriptSegment[];
}

export interface FakeLocalCampaignLogGenerationProviderOptions {
	producedAt?: string;
	sections?: DraftCampaignLogSections;
	uncertainties?: DraftCampaignLogOutcome['uncertainties'];
}

export class FakeLocalTranscriptionProviderAdapter implements TranscriptionProviderPort {
	readonly requests: TranscriptionProviderRequest[] = [];

	constructor(
		private readonly diagnosticRecords: FakeLocalSessionProcessingDiagnosticRecord[],
		private readonly options: FakeLocalTranscriptionProviderOptions = {}
	) {}

	async startTranscription(request: TranscriptionProviderRequest): Promise<DraftTranscriptOutcome> {
		this.requests.push(cloneTranscriptionRequest(request));
		this.diagnosticRecords.push({
			step: 'transcription',
			campaignId: String(request.campaignId),
			sessionId: String(request.sessionId),
			jobId: String(request.jobId),
			attemptId: String(request.attemptId),
			attemptKind: request.attemptKind,
			primaryLanguage: request.vocabularyContext.primaryLanguage,
			preferredVocabularyTermCount: request.vocabularyContext.preferredVocabulary.length,
			rawAudioReferenceId: request.rawAudio.referenceId
		});

		return draftTranscriptOutcome({
			jobId: request.jobId,
			attemptId: request.attemptId,
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			transcriptReferenceId: transcriptDraftReferenceId(
				`transcript-draft-${String(request.attemptId)}`
			),
			sourceRawAudioReferenceId: request.rawAudio.referenceId,
			language: request.vocabularyContext.primaryLanguage,
			producedAt: this.options.producedAt ?? '2026-06-12T15:00:00.000Z',
			segments: this.options.segments ?? defaultTranscriptSegments()
		});
	}
}

export class FakeLocalCampaignLogGenerationProviderAdapter implements CampaignLogGenerationProviderPort {
	readonly requests: CampaignLogGenerationProviderRequest[] = [];

	constructor(
		private readonly diagnosticRecords: FakeLocalSessionProcessingDiagnosticRecord[],
		private readonly options: FakeLocalCampaignLogGenerationProviderOptions = {}
	) {}

	async generateCampaignLog(
		request: CampaignLogGenerationProviderRequest
	): Promise<DraftCampaignLogOutcome> {
		const sections = this.options.sections ?? defaultCampaignLogSections();
		this.requests.push(cloneCampaignLogGenerationRequest(request));
		this.diagnosticRecords.push({
			step: 'campaign_log_generation',
			campaignId: String(request.campaignId),
			sessionId: String(request.sessionId),
			jobId: String(request.jobId),
			attemptId: String(request.attemptId),
			attemptKind: request.attemptKind,
			primaryLanguage: request.vocabularyContext.primaryLanguage,
			preferredVocabularyTermCount: request.vocabularyContext.preferredVocabulary.length,
			transcriptReferenceId: String(request.transcript.transcriptReferenceId),
			schemaVersion: 'campaign_log.v1',
			campaignLogSectionCount: campaignLogSectionCount(sections)
		});

		return draftCampaignLogOutcome({
			jobId: request.jobId,
			attemptId: request.attemptId,
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			campaignLogReferenceId: campaignLogDraftReferenceId(
				`campaign-log-draft-${String(request.attemptId)}`
			),
			sourceTranscriptReferenceId: request.transcript.transcriptReferenceId,
			schemaVersion: 'campaign_log.v1',
			language: request.transcript.language,
			producedAt: this.options.producedAt ?? '2026-06-12T16:00:00.000Z',
			sections,
			uncertainties: this.options.uncertainties ?? []
		});
	}
}

export class FakeLocalSessionProcessingStartPort implements SessionProcessingStartPort {
	constructor(
		private readonly sessionProcessing: SessionProcessingServiceApi,
		private readonly draftTranscripts?: DraftTranscriptMaterialWriter,
		private readonly draftCampaignLogs?: DraftCampaignLogMaterialWriter
	) {}

	async startProcessing(request: SessionProcessingStartRequest): Promise<void> {
		const jobId = processingJobId(`processing-job-${String(request.upload.uploadAttemptId)}`);
		const jobReference: ProcessingJobReference = {
			jobId,
			campaignId: campaignId(String(request.upload.campaignId)),
			sessionId: campaignSessionId(String(request.upload.sessionId))
		};

		await this.sessionProcessing.startProcessingJob(jobReference);

		const transcriptionResult = await this.sessionProcessing.runTranscriptionStep({
			...jobReference,
			attemptId: processingAttemptId(
				`processing-attempt-${String(request.upload.uploadAttemptId)}-transcription`
			),
			rawAudio: {
				referenceId: request.upload.rawAudio.referenceId,
				storageKey: request.upload.rawAudio.storageKey,
				fileName: request.upload.rawAudio.fileName,
				contentType: request.upload.rawAudio.contentType,
				sizeBytes: request.upload.rawAudio.sizeBytes,
				durationSeconds: request.upload.rawAudio.durationSeconds
			},
			vocabularyContext: request.vocabularyContext
		});
		if (!transcriptionResult.ok) {
			throw new Error(
				`Fake local Session Processing ${transcriptionResult.step} provider unavailable`
			);
		}
		if (!('transcript' in transcriptionResult)) {
			throw new Error('Fake local Session Processing transcription produced no transcript outcome');
		}
		await this.storeDraftTranscriptOutcome(request, transcriptionResult.transcript);
		await this.sessionProcessing.markCampaignLogGenerationStarted(jobReference);

		const campaignLogResult = await this.sessionProcessing.runCampaignLogGenerationStep({
			...jobReference,
			attemptId: processingAttemptId(
				`processing-attempt-${String(request.upload.uploadAttemptId)}-campaign-log-generation`
			),
			transcript: {
				transcriptReferenceId: transcriptDraftReferenceId(
					`transcript-draft-${String(request.upload.uploadAttemptId)}`
				),
				language: request.vocabularyContext.primaryLanguage
			},
			vocabularyContext: request.vocabularyContext
		});
		if (!campaignLogResult.ok) {
			throw new Error(
				`Fake local Session Processing ${campaignLogResult.step} provider unavailable`
			);
		}
		if (!('campaignLog' in campaignLogResult)) {
			throw new Error('Fake local Session Processing campaign-log generation produced no outcome');
		}
		const storedCampaignLog = await this.storeDraftCampaignLogOutcome(
			request,
			campaignLogResult.campaignLog
		);
		if (storedCampaignLog) {
			await this.sessionProcessing.markCampaignLogGenerationSucceeded(jobReference);
		}
	}

	private async storeDraftTranscriptOutcome(
		request: SessionProcessingStartRequest,
		outcome: DraftTranscriptOutcome
	): Promise<void> {
		if (this.draftTranscripts === undefined) {
			return;
		}

		const material = draftTranscriptMaterial({
			language: outcome.language,
			sourceRawAudioReferenceId: outcome.sourceRawAudioReferenceId,
			updatedAt: outcome.producedAt,
			segments: outcome.segments.map((segment) => ({
				text: segment.text,
				startOffsetSeconds: segment.startOffsetSeconds,
				endOffsetSeconds: segment.endOffsetSeconds,
				speakerLabel:
					segment.speakerLabel === undefined
						? undefined
						: {
								kind: segment.speakerLabel.kind,
								label: segment.speakerLabel.label
							}
			}))
		});

		await this.draftTranscripts.saveDraftTranscriptMaterial({
			campaignId: request.upload.campaignId,
			sessionId: request.upload.sessionId,
			transcript: material.transcript
		});
	}

	private async storeDraftCampaignLogOutcome(
		request: SessionProcessingStartRequest,
		outcome: DraftCampaignLogOutcome
	): Promise<boolean> {
		if (this.draftCampaignLogs === undefined) {
			return false;
		}

		const material = draftCampaignLogMaterial({
			schemaVersion: outcome.schemaVersion,
			language: outcome.language,
			updatedAt: outcome.producedAt,
			sourceTranscriptReferenceId: String(outcome.sourceTranscriptReferenceId),
			sections: outcome.sections,
			uncertainties: outcome.uncertainties
		});

		await this.draftCampaignLogs.saveDraftCampaignLogMaterial({
			campaignId: request.upload.campaignId,
			sessionId: request.upload.sessionId,
			campaignLog: material.campaignLog
		});
		return true;
	}
}

function cloneTranscriptionRequest(
	request: TranscriptionProviderRequest
): TranscriptionProviderRequest {
	return {
		...request,
		rawAudio: { ...request.rawAudio },
		vocabularyContext: cloneVocabularyContext(request)
	};
}

function cloneCampaignLogGenerationRequest(
	request: CampaignLogGenerationProviderRequest
): CampaignLogGenerationProviderRequest {
	return {
		...request,
		transcript: { ...request.transcript },
		vocabularyContext: cloneVocabularyContext(request)
	};
}

function cloneVocabularyContext(
	request: TranscriptionProviderRequest | CampaignLogGenerationProviderRequest
) {
	return {
		primaryLanguage: request.vocabularyContext.primaryLanguage,
		preferredVocabulary: request.vocabularyContext.preferredVocabulary.map((term) => ({
			text: term.text
		}))
	};
}

function defaultTranscriptSegments(): readonly DraftTranscriptSegment[] {
	return [
		{
			startOffsetSeconds: 0,
			endOffsetSeconds: 4,
			speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
			text: 'A draft transcript for the table.'
		}
	];
}

function defaultCampaignLogSections(): DraftCampaignLogSections {
	return {
		recap: {
			description: 'The party crossed the old bridge before dawn.',
			confidence: 'high'
		},
		keyEvents: [
			{
				title: 'Ravens above the road',
				description: 'The ravens circled while the party approached the bridge.',
				confidence: 'medium'
			}
		],
		npcsEncountered: [
			{
				name: 'Ireena',
				description: 'Helped the party interpret the warning.',
				confidence: 'high'
			}
		],
		locationsVisited: [
			{
				name: 'Old bridge',
				description: 'A crossing marked by worn pillar runes.',
				confidence: 'high'
			}
		],
		questUpdates: [
			{
				title: 'Find the relic',
				description: 'The runes pointed toward the chapel.',
				confidence: 'medium'
			}
		],
		lootRewards: [],
		characterMoments: [
			{
				title: 'Nadia refused the bargain',
				description: 'Nadia chose not to trade the relic map.',
				involvedNames: ['Nadia'],
				confidence: 'high'
			}
		],
		unresolvedQuestions: [
			{
				title: 'Raven warning',
				description: 'The sender of the warning remains unknown.',
				confidence: 'low'
			}
		],
		nextSessionHooks: [
			{
				title: 'Return to the chapel',
				description: 'Follow the rune clue before nightfall.',
				confidence: 'medium'
			}
		]
	};
}

function campaignLogSectionCount(sections: DraftCampaignLogSections): number {
	return (
		1 +
		sections.keyEvents.length +
		sections.npcsEncountered.length +
		sections.locationsVisited.length +
		sections.questUpdates.length +
		sections.lootRewards.length +
		sections.characterMoments.length +
		sections.unresolvedQuestions.length +
		sections.nextSessionHooks.length
	);
}
