import { draftTranscriptMaterial } from '$lib/modules/campaign-record/core/api';
import type {
	DraftTranscriptMaterialWriter,
	SessionProcessingStartRequest,
	SessionProcessingStartPort
} from '$lib/modules/campaign-record/core/spi';
import type { SessionProcessingServiceApi } from '$lib/modules/session-processing/core/api';
import type {
	DraftTranscriptOutcome,
	DraftTranscriptSegment,
	ProcessingJobReference
} from '$lib/modules/session-processing/core/domain/entities';
import { draftTranscriptOutcome } from '$lib/modules/session-processing/core/domain/entities';
import {
	campaignId,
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
}

export interface FakeLocalTranscriptionProviderOptions {
	producedAt?: string;
	segments?: readonly DraftTranscriptSegment[];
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

	constructor(private readonly diagnosticRecords: FakeLocalSessionProcessingDiagnosticRecord[]) {}

	async generateCampaignLog(request: CampaignLogGenerationProviderRequest): Promise<void> {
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
			transcriptReferenceId: String(request.transcript.transcriptReferenceId)
		});
	}
}

export class FakeLocalSessionProcessingStartPort implements SessionProcessingStartPort {
	constructor(
		private readonly sessionProcessing: SessionProcessingServiceApi,
		private readonly draftTranscripts?: DraftTranscriptMaterialWriter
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
