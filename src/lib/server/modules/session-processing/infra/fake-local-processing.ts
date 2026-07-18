import {
	draftCampaignLogMaterial,
	draftTranscriptMaterial
} from '$lib/modules/campaign-record/core/api';
import {
	campaignId as recordCampaignId,
	campaignSessionId as recordCampaignSessionId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import type {
	DraftTranscriptProcessingReferenceReader,
	DraftCampaignLogMaterialWriter,
	DraftTranscriptMaterialWriter,
	SessionProcessingStartRequest,
	SessionProcessingStartPort,
	SessionProcessingRetryPort,
	SessionProcessingRetryRequest,
	SessionProcessingRetryResult
} from '$lib/modules/campaign-record/core/spi';
import type { SessionProcessingServiceApi } from '$lib/modules/session-processing/core/api';
import type {
	RunCampaignLogGenerationStepCommand,
	RunTranscriptionStepCommand
} from '$lib/modules/session-processing/core/commands';
import type {
	DraftCampaignLogOutcome,
	DraftCampaignLogSections,
	DraftTranscriptOutcome,
	DraftTranscriptSegment,
	ProcessingJobReference,
	ProcessingJobStatus,
	ProcessingStep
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
	CampaignLogGenerationAttemptRepository,
	AudioChunkRepository,
	TranscriptionProviderPort,
	TranscriptionProviderRequest
} from '$lib/modules/session-processing/core/spi';

export type FakeLocalSessionProcessingDiagnosticStep = 'transcription' | 'campaign_log_generation';

export type FakeLocalSessionProcessingDiagnosticRecord =
	| FakeLocalSessionProcessingProviderDiagnosticRecord
	| FakeLocalSessionProcessingAbandonmentDiagnosticRecord
	| FakeLocalSessionProcessingLateOutcomeDiagnosticRecord;

export interface FakeLocalSessionProcessingProviderDiagnosticRecord {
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

export interface FakeLocalSessionProcessingAbandonmentDiagnosticRecord {
	event: 'processing_abandonment';
	campaignId: string;
	sessionId: string;
	jobId: string;
	activeStep: ProcessingStep;
	abandonedAt: string;
	abandonedBy: string;
	cancellationAttempted: false;
	cancellationResult: 'not_supported';
}

export interface FakeLocalSessionProcessingLateOutcomeDiagnosticRecord {
	event: 'late_outcome_ignored';
	step: FakeLocalSessionProcessingDiagnosticStep;
	campaignId: string;
	sessionId: string;
	jobId: string;
	ignoredLateOutcomeCount: number;
}

export interface FakeLocalTranscriptionProviderOptions {
	producedAt?: string;
	segments?: readonly DraftTranscriptSegment[];
	attemptRepository?: AudioChunkRepository;
	estimatedCostMinorUnits?: number;
	currency?: string;
	now?: () => string;
}

export interface FakeLocalCampaignLogGenerationProviderOptions {
	producedAt?: string;
	sections?: DraftCampaignLogSections;
	uncertainties?: DraftCampaignLogOutcome['uncertainties'];
	attemptRepository?: CampaignLogGenerationAttemptRepository;
	estimatedCostMinorUnits?: number;
	currency?: string;
	now?: () => string;
}

export interface FakeLocalProcessingFailure {
	failureClass?: string;
	failureReason?: string;
}

export type FakeLocalLateTranscriptionOutcomeRequest = RunTranscriptionStepCommand;
export type FakeLocalLateCampaignLogOutcomeRequest = RunCampaignLogGenerationStepCommand;

export interface FakeLocalSessionProcessingControlOptions {
	initialFailureStep?: ProcessingStep;
	retryFailures?: Partial<Record<ProcessingStep, FakeLocalProcessingFailure>>;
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
		const recordedAt =
			this.options.now?.() ?? this.options.producedAt ?? '2026-06-12T15:00:00.000Z';
		await this.options.attemptRepository?.recordAudioChunkAttempt({
			jobId: request.jobId,
			chunkId: `${String(request.jobId)}-fake-chunk-1`,
			attemptId: `${String(request.attemptId)}-fake-chunk-1-attempt-1`,
			attemptNumber: 1,
			status: 'completed',
			providerName: 'fake_local',
			providerModel: 'fake-transcription-v1',
			providerCorrelationId: `fake-${String(request.attemptId)}`,
			usage: {
				audioDurationSeconds: request.rawAudio.durationSeconds ?? 0,
				estimatedCostMinorUnits: this.options.estimatedCostMinorUnits ?? 0,
				currency: this.options.currency ?? 'EUR'
			},
			startedAt: recordedAt,
			finishedAt: recordedAt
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
		const recordedAt =
			this.options.now?.() ?? this.options.producedAt ?? '2026-06-12T16:00:00.000Z';
		await this.options.attemptRepository?.recordCampaignLogGenerationAttempt({
			jobId: request.jobId,
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			attemptId: processingAttemptId(`${String(request.attemptId)}-fake-summary-1`),
			attemptNumber: 1,
			status: 'completed',
			providerName: 'fake_local',
			providerModel: 'fake-summary-v1',
			providerCorrelationId: `fake-${String(request.attemptId)}`,
			usage: {
				inputTokens: 0,
				outputTokens: 0,
				estimatedCostMinorUnits: this.options.estimatedCostMinorUnits ?? 0,
				currency: this.options.currency ?? 'EUR'
			},
			startedAt: recordedAt,
			finishedAt: recordedAt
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
		private readonly draftCampaignLogs?: DraftCampaignLogMaterialWriter,
		private readonly transcriptReferences: Map<
			string,
			{ transcriptReferenceId: string; language: string }
		> = new Map(),
		private readonly controls: FakeLocalSessionProcessingControlOptions = {}
	) {}

	async startProcessing(request: SessionProcessingStartRequest) {
		const jobId = processingJobId(`processing-job-${String(request.upload.uploadAttemptId)}`);
		const jobReference: ProcessingJobReference = {
			jobId,
			campaignId: campaignId(String(request.upload.campaignId)),
			sessionId: campaignSessionId(String(request.upload.sessionId))
		};
		const initialFailureStep =
			this.controls.initialFailureStep ??
			initialFailureStepFromFileName(request.upload.rawAudio.fileName);

		await this.sessionProcessing.startProcessingJob(jobReference);

		if (initialFailureStep === 'transcription') {
			await this.sessionProcessing.recordProcessingStepFailure({
				...jobReference,
				failedStep: 'transcription',
				failureClass: 'fake_local_initial_failure'
			});
			return { status: 'processing_started' as const, idempotentReplay: false };
		}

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

		if (initialFailureStep === 'campaign_log_generation') {
			await this.sessionProcessing.recordProcessingStepFailure({
				...jobReference,
				failedStep: 'campaign_log_generation',
				failureClass: 'fake_local_initial_failure'
			});
			return { status: 'processing_started' as const, idempotentReplay: false };
		}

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
		return { status: 'processing_started' as const, idempotentReplay: false };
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
		this.transcriptReferences.set(sessionKey(request.upload), {
			transcriptReferenceId: String(outcome.transcriptReferenceId),
			language: outcome.language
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

export class FakeLocalSessionProcessingRetryPort
	implements SessionProcessingRetryPort, DraftTranscriptProcessingReferenceReader
{
	constructor(
		private readonly sessionProcessing: SessionProcessingServiceApi,
		private readonly transcriptReferences: Map<
			string,
			{ transcriptReferenceId: string; language: string }
		>,
		private readonly draftTranscripts?: DraftTranscriptMaterialWriter,
		private readonly draftCampaignLogs?: DraftCampaignLogMaterialWriter,
		private readonly controls: FakeLocalSessionProcessingControlOptions = {}
	) {}

	async getDraftTranscriptProcessingReference(lookup: { campaignId: string; sessionId: string }) {
		const reference = this.transcriptReferences.get(sessionKey(lookup));

		return reference === undefined ? null : { ...reference };
	}

	async retryFailedProcessingStep(
		request: SessionProcessingRetryRequest
	): Promise<SessionProcessingRetryResult> {
		const jobReference = await this.currentJobReference(request);

		if (jobReference === null) {
			return {
				ok: false,
				reason: 'retry_not_allowed',
				step: request.failedStep
			};
		}

		if (request.failedStep === 'transcription') {
			return this.retryTranscription(jobReference, request);
		}

		return this.retryCampaignLogGeneration(jobReference, request);
	}

	private async retryTranscription(
		jobReference: ProcessingJobReference,
		request: Extract<SessionProcessingRetryRequest, { failedStep: 'transcription' }>
	): Promise<SessionProcessingRetryResult> {
		const transcriptionResult = await this.sessionProcessing.retryProcessingStep({
			...jobReference,
			attemptId: retryAttemptId(jobReference, 'transcription'),
			failedStep: 'transcription',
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

		if (!transcriptionResult.ok) {
			return transcriptionResult;
		}
		if (!('transcript' in transcriptionResult)) {
			return {
				ok: false,
				reason: 'provider_unavailable',
				step: 'transcription'
			};
		}

		const retryFailure = this.controls.retryFailures?.transcription;
		if (retryFailure !== undefined) {
			await this.recordRetryFailure(jobReference, 'transcription', retryFailure);
			return { ok: true };
		}

		await this.storeDraftTranscriptOutcome(request, transcriptionResult.transcript);
		await this.sessionProcessing.markCampaignLogGenerationStarted(jobReference);

		const campaignLogResult = await this.sessionProcessing.runCampaignLogGenerationStep({
			...jobReference,
			attemptId: retryAttemptId(jobReference, 'campaign_log_generation'),
			transcript: {
				transcriptReferenceId: transcriptionResult.transcript.transcriptReferenceId,
				language: transcriptionResult.transcript.language
			},
			vocabularyContext: request.vocabularyContext
		});

		if (!campaignLogResult.ok) {
			return campaignLogResult;
		}
		if (!('campaignLog' in campaignLogResult)) {
			return {
				ok: false,
				reason: 'provider_unavailable',
				step: 'campaign_log_generation'
			};
		}

		const campaignRetryFailure = this.controls.retryFailures?.campaign_log_generation;
		if (campaignRetryFailure !== undefined) {
			await this.recordRetryFailure(jobReference, 'campaign_log_generation', campaignRetryFailure);
			return { ok: true };
		}

		const storedCampaignLog = await this.storeDraftCampaignLogOutcome(
			request,
			campaignLogResult.campaignLog
		);
		if (storedCampaignLog) {
			await this.sessionProcessing.markCampaignLogGenerationSucceeded(jobReference);
		}

		return { ok: true };
	}

	private async retryCampaignLogGeneration(
		jobReference: ProcessingJobReference,
		request: Extract<SessionProcessingRetryRequest, { failedStep: 'campaign_log_generation' }>
	): Promise<SessionProcessingRetryResult> {
		const campaignLogResult = await this.sessionProcessing.retryProcessingStep({
			...jobReference,
			attemptId: retryAttemptId(jobReference, 'campaign_log_generation'),
			failedStep: 'campaign_log_generation',
			transcript: {
				transcriptReferenceId: transcriptDraftReferenceId(request.transcript.transcriptReferenceId),
				language: request.transcript.language
			},
			vocabularyContext: request.vocabularyContext
		});

		if (!campaignLogResult.ok) {
			return campaignLogResult;
		}
		if (!('campaignLog' in campaignLogResult)) {
			return {
				ok: false,
				reason: 'provider_unavailable',
				step: 'campaign_log_generation'
			};
		}

		const retryFailure = this.controls.retryFailures?.campaign_log_generation;
		if (retryFailure !== undefined) {
			await this.recordRetryFailure(jobReference, 'campaign_log_generation', retryFailure);
			return { ok: true };
		}

		const storedCampaignLog = await this.storeDraftCampaignLogOutcome(
			request,
			campaignLogResult.campaignLog
		);
		if (storedCampaignLog) {
			await this.sessionProcessing.markCampaignLogGenerationSucceeded(jobReference);
		}

		return { ok: true };
	}

	private async currentJobReference(request: {
		campaignId: string;
		sessionId: string;
	}): Promise<ProcessingJobReference | null> {
		const status = await this.sessionProcessing.inspectProcessingStatus({
			campaignId: campaignId(String(request.campaignId)),
			sessionId: campaignSessionId(String(request.sessionId))
		});

		if (status.status === null) {
			return null;
		}

		return {
			jobId: status.status.jobId,
			campaignId: status.status.campaignId,
			sessionId: status.status.sessionId
		};
	}

	private async storeDraftTranscriptOutcome(
		request: SessionProcessingRetryRequest,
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
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			transcript: material.transcript
		});
		this.transcriptReferences.set(sessionKey(request), {
			transcriptReferenceId: String(outcome.transcriptReferenceId),
			language: outcome.language
		});
	}

	private async storeDraftCampaignLogOutcome(
		request: SessionProcessingRetryRequest,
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
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			campaignLog: material.campaignLog
		});
		return true;
	}

	private async recordRetryFailure(
		jobReference: ProcessingJobReference,
		failedStep: ProcessingStep,
		failure: FakeLocalProcessingFailure
	): Promise<void> {
		await this.sessionProcessing.recordProcessingStepFailure({
			...jobReference,
			failedStep,
			failureClass: failure.failureClass ?? 'fake_local_retry_failure',
			failureReason: failure.failureReason
		});
	}
}

export class FakeLocalLateOutcomeControls {
	private readonly ignoredLateOutcomeCounts = new Map<string, number>();

	constructor(
		private readonly sessionProcessing: SessionProcessingServiceApi,
		private readonly draftTranscripts: DraftTranscriptMaterialWriter | undefined,
		private readonly draftCampaignLogs: DraftCampaignLogMaterialWriter | undefined,
		private readonly transcriptReferences: Map<
			string,
			{ transcriptReferenceId: string; language: string }
		>,
		private readonly diagnosticRecords: FakeLocalSessionProcessingDiagnosticRecord[]
	) {}

	async deliverLateTranscriptionOutcome(
		request: FakeLocalLateTranscriptionOutcomeRequest
	): Promise<void> {
		const transcriptionResult = await this.sessionProcessing.runTranscriptionStep(request);
		if (!transcriptionResult.ok || !('transcript' in transcriptionResult)) {
			return;
		}

		const currentStatus = await this.currentStatus(request);
		if (currentStatus?.status === 'abandoned') {
			const transition = await this.sessionProcessing.markCampaignLogGenerationStarted(request);
			this.recordIgnoredLateOutcome('transcription', request, transition.status);
			return;
		}

		await this.storeDraftTranscriptOutcome(request, transcriptionResult.transcript);
		await this.sessionProcessing.markCampaignLogGenerationStarted(request);
	}

	async deliverLateCampaignLogOutcome(
		request: FakeLocalLateCampaignLogOutcomeRequest
	): Promise<void> {
		const campaignLogResult = await this.sessionProcessing.runCampaignLogGenerationStep(request);
		if (!campaignLogResult.ok || !('campaignLog' in campaignLogResult)) {
			return;
		}

		const currentStatus = await this.currentStatus(request);
		if (currentStatus?.status === 'abandoned') {
			const transition = await this.sessionProcessing.markCampaignLogGenerationSucceeded(request);
			this.recordIgnoredLateOutcome('campaign_log_generation', request, transition.status);
			return;
		}

		const storedCampaignLog = await this.storeDraftCampaignLogOutcome(
			request,
			campaignLogResult.campaignLog
		);
		if (storedCampaignLog) {
			await this.sessionProcessing.markCampaignLogGenerationSucceeded(request);
		}
	}

	private async currentStatus(
		request: ProcessingJobReference
	): Promise<ProcessingJobStatus | null> {
		const result = await this.sessionProcessing.inspectProcessingStatus({
			campaignId: request.campaignId,
			sessionId: request.sessionId
		});

		return result.status;
	}

	private async storeDraftTranscriptOutcome(
		request: FakeLocalLateTranscriptionOutcomeRequest,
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
			campaignId: recordCampaignId(String(request.campaignId)),
			sessionId: recordCampaignSessionId(String(request.sessionId)),
			transcript: material.transcript
		});
		this.transcriptReferences.set(sessionKey(request), {
			transcriptReferenceId: String(outcome.transcriptReferenceId),
			language: outcome.language
		});
	}

	private async storeDraftCampaignLogOutcome(
		request: FakeLocalLateCampaignLogOutcomeRequest,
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
			campaignId: recordCampaignId(String(request.campaignId)),
			sessionId: recordCampaignSessionId(String(request.sessionId)),
			campaignLog: material.campaignLog
		});
		return true;
	}

	private recordIgnoredLateOutcome(
		step: FakeLocalSessionProcessingDiagnosticStep,
		request: ProcessingJobReference,
		status: ProcessingJobStatus
	): void {
		if (status.status !== 'abandoned') {
			return;
		}

		const key = `${String(request.campaignId)}:${String(request.sessionId)}:${String(
			request.jobId
		)}:${step}`;
		const ignoredLateOutcomeCount = (this.ignoredLateOutcomeCounts.get(key) ?? 0) + 1;
		this.ignoredLateOutcomeCounts.set(key, ignoredLateOutcomeCount);
		this.diagnosticRecords.push({
			event: 'late_outcome_ignored',
			step,
			campaignId: String(request.campaignId),
			sessionId: String(request.sessionId),
			jobId: String(request.jobId),
			ignoredLateOutcomeCount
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

function sessionKey(lookup: { campaignId: string; sessionId: string }): string {
	return `${String(lookup.campaignId)}:${String(lookup.sessionId)}`;
}

function retryAttemptId(jobReference: ProcessingJobReference, step: ProcessingStep) {
	return processingAttemptId(`processing-attempt-retry-${String(jobReference.jobId)}-${step}`);
}

function initialFailureStepFromFileName(fileName: string): ProcessingStep | undefined {
	const normalized = fileName.toLowerCase();

	if (normalized.includes('fail-transcription')) {
		return 'transcription';
	}

	if (normalized.includes('fail-campaign-log')) {
		return 'campaign_log_generation';
	}

	return undefined;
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
				name: 'Mara Venn',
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
