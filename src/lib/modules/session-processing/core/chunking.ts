import {
	draftTranscriptOutcome,
	type DraftTranscriptOutcome,
	type DraftTranscriptSegment,
	type TranscriptSpeakerLabel
} from './domain/entities';
import {
	processingAttemptId,
	transcriptDraftReferenceId,
	type CampaignId,
	type CampaignSessionId,
	type ProcessingAttemptId,
	type ProcessingJobId,
	type TranscriptDraftReferenceId
} from './domain/value-objects';
import { InvalidSessionProcessingValueError } from './errors';

export interface AudioChunkProviderCapability {
	maxRequestDurationSeconds: number;
}

export interface AudioChunkPolicyConfiguration {
	targetChunkDurationSeconds?: number;
	overlapSeconds?: number;
	safetyMarginSeconds?: number;
	concurrency?: number;
}

export interface ResolveAudioChunkPolicyInput {
	providerCapability: AudioChunkProviderCapability;
	configuration?: AudioChunkPolicyConfiguration;
}

export interface AudioChunkPolicy {
	maxRequestDurationSeconds: number;
	effectiveMaxDurationSeconds: number;
	targetChunkDurationSeconds: number;
	overlapSeconds: number;
	safetyMarginSeconds: number;
	concurrency: number;
}

export interface PlanAudioChunksInput {
	jobId: ProcessingJobId;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	sourceRawAudioReferenceId: string;
	totalDurationSeconds: number;
	policy: AudioChunkPolicy;
}

export interface AudioChunkPlanChunk {
	jobId: ProcessingJobId;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	sourceRawAudioReferenceId: string;
	chunkId: string;
	chunkIndex: number;
	requestStartSeconds: number;
	requestEndSeconds: number;
	coreStartSeconds: number;
	coreEndSeconds: number;
	leadingOverlapSeconds: number;
	trailingOverlapSeconds: number;
	durationSeconds: number;
}

export interface AudioChunkPlan {
	jobId: ProcessingJobId;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	sourceRawAudioReferenceId: string;
	totalDurationSeconds: number;
	policy: AudioChunkPolicy;
	requiresChunking: boolean;
	chunks: readonly AudioChunkPlanChunk[];
}

export interface AudioChunkUsage {
	audioDurationSeconds?: number;
	inputTokens?: number;
	outputTokens?: number;
	totalTokens?: number;
	estimatedCostMinorUnits?: number;
	currency?: string;
}

export interface AudioChunkUsageSummary {
	audioDurationSeconds: number;
	inputTokens: number;
	outputTokens: number;
	totalTokens: number;
	estimatedCostMinorUnits: number;
	currency?: string;
}

export interface CompletedAudioChunkOutcome {
	chunkId: string;
	attemptNumber: number;
	status: 'completed';
	segments: readonly DraftTranscriptSegment[];
	usage?: AudioChunkUsage;
	providerCorrelationId?: string;
	providerResponseJson?: unknown;
}

export interface FailedAudioChunkOutcome {
	chunkId: string;
	attemptNumber: number;
	status: 'failed';
	failureClass: string;
	failureReason?: string;
	providerCorrelationId?: string;
	providerResponseJson?: unknown;
}

export interface AbandonedAudioChunkOutcome {
	chunkId: string;
	attemptNumber: number;
	status: 'abandoned';
}

export type AudioChunkOutcome =
	| CompletedAudioChunkOutcome
	| FailedAudioChunkOutcome
	| AbandonedAudioChunkOutcome;

export type AudioChunkProgressStatus =
	| 'ready_for_reconstruction'
	| 'retry_required'
	| 'failed'
	| 'waiting_for_chunks'
	| 'abandoned';

export interface AudioChunkProgress {
	status: AudioChunkProgressStatus;
	retryChunkIds: string[];
	missingChunkIds: string[];
	failedChunkIds: string[];
}

export type ReconstructionWarning = 'job_abandoned' | 'speaker_label_continuity_ambiguous';

export type ReconstructedDraftTranscriptResult =
	| {
			status: 'reconstructed';
			transcript: DraftTranscriptOutcome;
			usage: AudioChunkUsageSummary;
			missingChunkIds: string[];
			warnings: ReconstructionWarning[];
	  }
	| {
			status: 'incomplete';
			missingChunkIds: string[];
			warnings: ReconstructionWarning[];
	  }
	| {
			status: 'abandoned';
			missingChunkIds: string[];
			warnings: ReconstructionWarning[];
	  };

export interface ReconstructDraftTranscriptFromChunksInput {
	jobId: ProcessingJobId;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	attemptId: ProcessingAttemptId | string;
	transcriptReferenceId: TranscriptDraftReferenceId | string;
	sourceRawAudioReferenceId: string;
	language: string;
	producedAt: string;
	plan: AudioChunkPlan;
	chunkOutcomes: readonly AudioChunkOutcome[];
	abandoned?: boolean;
}

export interface EvaluateAudioChunkProgressInput {
	plan: AudioChunkPlan;
	chunkOutcomes: readonly AudioChunkOutcome[];
	maxAttemptsPerChunk: number;
	jobAbandoned: boolean;
}

export interface RedactAudioChunkOperationalMetadataInput {
	chunk: AudioChunkPlanChunk & {
		artifactStorageKey?: string;
	};
	outcome?: AudioChunkOutcome;
	attemptCount: number;
}

export interface RedactedAudioChunkOperationalMetadata {
	chunkId: string;
	chunkIndex: number;
	status: 'planned' | AudioChunkOutcome['status'];
	attemptCount: number;
	requestStartSeconds: number;
	requestEndSeconds: number;
	coreStartSeconds: number;
	coreEndSeconds: number;
	providerCorrelationIdPresent: boolean;
	failureClass?: string;
	usage?: AudioChunkUsageSummary;
}

export function resolveAudioChunkPolicy(input: ResolveAudioChunkPolicyInput): AudioChunkPolicy {
	const maxRequestDurationSeconds = positiveNumber(
		'providerCapability.maxRequestDurationSeconds',
		input.providerCapability.maxRequestDurationSeconds
	);
	const safetyMarginSeconds = nonNegativeNumber(
		'configuration.safetyMarginSeconds',
		input.configuration?.safetyMarginSeconds ?? 0
	);
	if (safetyMarginSeconds >= maxRequestDurationSeconds) {
		throw new InvalidSessionProcessingValueError('configuration.safetyMarginSeconds');
	}

	const effectiveMaxDurationSeconds = roundSeconds(maxRequestDurationSeconds - safetyMarginSeconds);
	const configuredTarget = input.configuration?.targetChunkDurationSeconds;
	const requestedTarget =
		configuredTarget === undefined
			? effectiveMaxDurationSeconds
			: positiveNumber('configuration.targetChunkDurationSeconds', configuredTarget);
	const overlapSeconds = nonNegativeNumber(
		'configuration.overlapSeconds',
		input.configuration?.overlapSeconds ?? 0
	);
	const targetChunkDurationSeconds = roundSeconds(
		Math.min(requestedTarget, effectiveMaxDurationSeconds)
	);

	if (targetChunkDurationSeconds <= overlapSeconds) {
		throw new InvalidSessionProcessingValueError('configuration.overlapSeconds');
	}

	return {
		maxRequestDurationSeconds,
		effectiveMaxDurationSeconds,
		targetChunkDurationSeconds,
		overlapSeconds,
		safetyMarginSeconds,
		concurrency: positiveInteger('configuration.concurrency', input.configuration?.concurrency ?? 1)
	};
}

export function planAudioChunks(input: PlanAudioChunksInput): AudioChunkPlan {
	const totalDurationSeconds = positiveNumber('totalDurationSeconds', input.totalDurationSeconds);
	const sourceRawAudioReferenceId = nonEmptyString(
		'sourceRawAudioReferenceId',
		input.sourceRawAudioReferenceId
	);

	if (totalDurationSeconds <= input.policy.effectiveMaxDurationSeconds) {
		return {
			jobId: input.jobId,
			campaignId: input.campaignId,
			sessionId: input.sessionId,
			sourceRawAudioReferenceId,
			totalDurationSeconds,
			policy: input.policy,
			requiresChunking: false,
			chunks: [
				chunkMetadata(input, {
					chunkIndex: 0,
					requestStartSeconds: 0,
					requestEndSeconds: totalDurationSeconds,
					coreStartSeconds: 0,
					coreEndSeconds: totalDurationSeconds,
					leadingOverlapSeconds: 0,
					trailingOverlapSeconds: 0
				})
			]
		};
	}

	const requestWindows = buildRequestWindows(totalDurationSeconds, input.policy);
	const chunks = requestWindows.map((requestWindow, index) => {
		const previous = requestWindows[index - 1];
		const next = requestWindows[index + 1];
		const leadingOverlapSeconds =
			previous === undefined ? 0 : roundSeconds(Math.max(0, previous.end - requestWindow.start));
		const trailingOverlapSeconds =
			next === undefined ? 0 : roundSeconds(Math.max(0, requestWindow.end - next.start));

		return chunkMetadata(input, {
			chunkIndex: index,
			requestStartSeconds: requestWindow.start,
			requestEndSeconds: requestWindow.end,
			coreStartSeconds:
				previous === undefined ? 0 : roundSeconds((previous.end + requestWindow.start) / 2),
			coreEndSeconds:
				next === undefined
					? totalDurationSeconds
					: roundSeconds((requestWindow.end + next.start) / 2),
			leadingOverlapSeconds,
			trailingOverlapSeconds
		});
	});

	return {
		jobId: input.jobId,
		campaignId: input.campaignId,
		sessionId: input.sessionId,
		sourceRawAudioReferenceId,
		totalDurationSeconds,
		policy: input.policy,
		requiresChunking: true,
		chunks
	};
}

export function reconstructDraftTranscriptFromChunks(
	input: ReconstructDraftTranscriptFromChunksInput
): ReconstructedDraftTranscriptResult {
	const selectedOutcomes = latestOutcomeByChunk(input.chunkOutcomes);
	const missingChunkIds = input.plan.chunks
		.filter((chunk) => selectedOutcomes.get(chunk.chunkId)?.status !== 'completed')
		.map((chunk) => chunk.chunkId);

	if (input.abandoned === true) {
		return {
			status: 'abandoned',
			missingChunkIds: [],
			warnings: ['job_abandoned']
		};
	}

	if (missingChunkIds.length > 0) {
		return {
			status: 'incomplete',
			missingChunkIds,
			warnings: []
		};
	}

	const speakerAmbiguity = analyzePlaceholderSpeakerAmbiguity(input.plan, selectedOutcomes);
	const warnings: ReconstructionWarning[] = speakerAmbiguity.ambiguous
		? ['speaker_label_continuity_ambiguous']
		: [];
	const segments = input.plan.chunks.flatMap((chunk) => {
		const outcome = selectedOutcomes.get(chunk.chunkId);
		if (outcome?.status !== 'completed') {
			return [];
		}

		return outcome.segments
			.map((segment) => globalSegment(chunk, segment, speakerAmbiguity))
			.filter((segment) => segmentBelongsToCoreWindow(input.plan, chunk, segment))
			.sort(compareSegments);
	});

	const transcript = draftTranscriptOutcome({
		jobId: input.jobId,
		attemptId:
			typeof input.attemptId === 'string' ? processingAttemptId(input.attemptId) : input.attemptId,
		campaignId: input.campaignId,
		sessionId: input.sessionId,
		transcriptReferenceId:
			typeof input.transcriptReferenceId === 'string'
				? transcriptDraftReferenceId(input.transcriptReferenceId)
				: input.transcriptReferenceId,
		sourceRawAudioReferenceId: input.sourceRawAudioReferenceId,
		language: input.language,
		producedAt: input.producedAt,
		segments: segments.sort(compareSegments)
	});

	return {
		status: 'reconstructed',
		transcript,
		usage: aggregateAudioChunkUsage([...selectedOutcomes.values()]),
		missingChunkIds: [],
		warnings
	};
}

export function evaluateAudioChunkProgress(
	input: EvaluateAudioChunkProgressInput
): AudioChunkProgress {
	const latest = latestOutcomeByChunk(input.chunkOutcomes);
	const missingChunkIds = input.plan.chunks
		.filter((chunk) => !latest.has(chunk.chunkId))
		.map((chunk) => chunk.chunkId);
	const failedChunkIds = input.plan.chunks
		.filter((chunk) => latest.get(chunk.chunkId)?.status === 'failed')
		.map((chunk) => chunk.chunkId);
	const retryChunkIds = input.plan.chunks
		.filter((chunk) => {
			const outcome = latest.get(chunk.chunkId);
			return outcome?.status === 'failed' && outcome.attemptNumber < input.maxAttemptsPerChunk;
		})
		.map((chunk) => chunk.chunkId);

	if (input.jobAbandoned) {
		return {
			status: 'abandoned',
			retryChunkIds: [],
			missingChunkIds,
			failedChunkIds
		};
	}

	if (retryChunkIds.length > 0) {
		return {
			status: 'retry_required',
			retryChunkIds,
			missingChunkIds,
			failedChunkIds: failedChunkIds.filter((chunkId) => !retryChunkIds.includes(chunkId))
		};
	}

	if (failedChunkIds.length > 0) {
		return {
			status: 'failed',
			retryChunkIds: [],
			missingChunkIds,
			failedChunkIds
		};
	}

	if (missingChunkIds.length > 0) {
		return {
			status: 'waiting_for_chunks',
			retryChunkIds: [],
			missingChunkIds,
			failedChunkIds: []
		};
	}

	return {
		status: 'ready_for_reconstruction',
		retryChunkIds: [],
		missingChunkIds: [],
		failedChunkIds: []
	};
}

export function aggregateAudioChunkUsage(
	outcomes: readonly AudioChunkOutcome[]
): AudioChunkUsageSummary {
	const completed = outcomes.filter(
		(outcome): outcome is CompletedAudioChunkOutcome => outcome.status === 'completed'
	);
	return completed.reduce<AudioChunkUsageSummary>(
		(summary, outcome) => {
			const usage = outcome.usage;
			if (usage === undefined) {
				return summary;
			}

			const currency = resolveCurrency(summary.currency, usage.currency);
			return {
				audioDurationSeconds: roundSeconds(
					summary.audioDurationSeconds + (usage.audioDurationSeconds ?? 0)
				),
				inputTokens: summary.inputTokens + (usage.inputTokens ?? 0),
				outputTokens: summary.outputTokens + (usage.outputTokens ?? 0),
				totalTokens: summary.totalTokens + (usage.totalTokens ?? 0),
				estimatedCostMinorUnits:
					summary.estimatedCostMinorUnits + (usage.estimatedCostMinorUnits ?? 0),
				...(currency === undefined ? {} : { currency })
			};
		},
		{
			audioDurationSeconds: 0,
			inputTokens: 0,
			outputTokens: 0,
			totalTokens: 0,
			estimatedCostMinorUnits: 0
		}
	);
}

export function redactAudioChunkOperationalMetadata(
	input: RedactAudioChunkOperationalMetadataInput
): RedactedAudioChunkOperationalMetadata {
	const outcome = input.outcome;
	const usage =
		outcome?.status === 'completed' && outcome.usage !== undefined
			? aggregateAudioChunkUsage([outcome])
			: undefined;

	return {
		chunkId: input.chunk.chunkId,
		chunkIndex: input.chunk.chunkIndex,
		status: outcome?.status ?? 'planned',
		attemptCount: input.attemptCount,
		requestStartSeconds: input.chunk.requestStartSeconds,
		requestEndSeconds: input.chunk.requestEndSeconds,
		coreStartSeconds: input.chunk.coreStartSeconds,
		coreEndSeconds: input.chunk.coreEndSeconds,
		providerCorrelationIdPresent:
			outcome !== undefined &&
			'providerCorrelationId' in outcome &&
			outcome.providerCorrelationId !== undefined,
		...(outcome?.status === 'failed' ? { failureClass: outcome.failureClass } : {}),
		...(usage === undefined ? {} : { usage })
	};
}

function buildRequestWindows(
	totalDurationSeconds: number,
	policy: AudioChunkPolicy
): Array<{ start: number; end: number }> {
	const stepSeconds = roundSeconds(policy.targetChunkDurationSeconds - policy.overlapSeconds);
	if (stepSeconds <= 0) {
		throw new InvalidSessionProcessingValueError('policy.overlapSeconds');
	}

	const windows: Array<{ start: number; end: number }> = [];
	let start = 0;
	for (let guard = 0; start < totalDurationSeconds && guard < 10_000; guard += 1) {
		const end = roundSeconds(
			Math.min(totalDurationSeconds, start + policy.targetChunkDurationSeconds)
		);
		windows.push({ start, end });
		if (end >= totalDurationSeconds) {
			return windows;
		}
		start = roundSeconds(start + stepSeconds);
	}

	throw new InvalidSessionProcessingValueError('totalDurationSeconds');
}

function chunkMetadata(
	input: PlanAudioChunksInput,
	window: {
		chunkIndex: number;
		requestStartSeconds: number;
		requestEndSeconds: number;
		coreStartSeconds: number;
		coreEndSeconds: number;
		leadingOverlapSeconds: number;
		trailingOverlapSeconds: number;
	}
): AudioChunkPlanChunk {
	return {
		jobId: input.jobId,
		campaignId: input.campaignId,
		sessionId: input.sessionId,
		sourceRawAudioReferenceId: input.sourceRawAudioReferenceId,
		chunkId: `${String(input.jobId)}-chunk-${String(window.chunkIndex + 1).padStart(4, '0')}`,
		chunkIndex: window.chunkIndex,
		requestStartSeconds: roundSeconds(window.requestStartSeconds),
		requestEndSeconds: roundSeconds(window.requestEndSeconds),
		coreStartSeconds: roundSeconds(window.coreStartSeconds),
		coreEndSeconds: roundSeconds(window.coreEndSeconds),
		leadingOverlapSeconds: roundSeconds(window.leadingOverlapSeconds),
		trailingOverlapSeconds: roundSeconds(window.trailingOverlapSeconds),
		durationSeconds: roundSeconds(window.requestEndSeconds - window.requestStartSeconds)
	};
}

function latestOutcomeByChunk(
	outcomes: readonly AudioChunkOutcome[]
): Map<string, AudioChunkOutcome> {
	const latest = new Map<string, AudioChunkOutcome>();
	for (const outcome of outcomes) {
		const current = latest.get(outcome.chunkId);
		if (current === undefined || compareOutcomeFreshness(outcome, current) > 0) {
			latest.set(outcome.chunkId, outcome);
		}
	}

	return latest;
}

function compareOutcomeFreshness(candidate: AudioChunkOutcome, current: AudioChunkOutcome): number {
	if (candidate.attemptNumber !== current.attemptNumber) {
		return candidate.attemptNumber - current.attemptNumber;
	}

	return outcomePriority(candidate.status) - outcomePriority(current.status);
}

function outcomePriority(status: AudioChunkOutcome['status']): number {
	switch (status) {
		case 'completed':
			return 3;
		case 'failed':
			return 2;
		case 'abandoned':
			return 1;
	}
}

function globalSegment(
	chunk: AudioChunkPlanChunk,
	segment: DraftTranscriptSegment,
	speakerAmbiguity: PlaceholderSpeakerAmbiguity
): DraftTranscriptSegment {
	const startOffsetSeconds = optionalGlobalOffset(
		'segment.startOffsetSeconds',
		chunk,
		segment.startOffsetSeconds
	);
	const endOffsetSeconds = optionalGlobalOffset(
		'segment.endOffsetSeconds',
		chunk,
		segment.endOffsetSeconds
	);

	return {
		text: segment.text,
		...(startOffsetSeconds === undefined ? {} : { startOffsetSeconds }),
		...(endOffsetSeconds === undefined ? {} : { endOffsetSeconds }),
		...(segment.speakerLabel === undefined
			? {}
			: { speakerLabel: normalizeSpeakerLabel(chunk, segment.speakerLabel, speakerAmbiguity) })
	};
}

function optionalGlobalOffset(
	fieldName: string,
	chunk: AudioChunkPlanChunk,
	value: number | undefined
): number | undefined {
	if (value === undefined) {
		return undefined;
	}

	return roundSeconds(chunk.requestStartSeconds + nonNegativeNumber(fieldName, value));
}

function segmentBelongsToCoreWindow(
	plan: AudioChunkPlan,
	chunk: AudioChunkPlanChunk,
	segment: DraftTranscriptSegment
): boolean {
	if (segment.startOffsetSeconds === undefined || segment.endOffsetSeconds === undefined) {
		return !plan.requiresChunking;
	}

	if (segment.endOffsetSeconds < segment.startOffsetSeconds) {
		throw new InvalidSessionProcessingValueError('segment.endOffsetSeconds');
	}

	const midpoint = roundSeconds((segment.startOffsetSeconds + segment.endOffsetSeconds) / 2);
	if (midpoint < chunk.coreStartSeconds) {
		return false;
	}

	const lastChunk = chunk.chunkIndex === plan.chunks.length - 1;
	return lastChunk ? midpoint <= chunk.coreEndSeconds : midpoint < chunk.coreEndSeconds;
}

function compareSegments(left: DraftTranscriptSegment, right: DraftTranscriptSegment): number {
	const leftStart = left.startOffsetSeconds ?? Number.POSITIVE_INFINITY;
	const rightStart = right.startOffsetSeconds ?? Number.POSITIVE_INFINITY;
	if (leftStart !== rightStart) {
		return leftStart - rightStart;
	}

	const leftEnd = left.endOffsetSeconds ?? Number.POSITIVE_INFINITY;
	const rightEnd = right.endOffsetSeconds ?? Number.POSITIVE_INFINITY;
	if (leftEnd !== rightEnd) {
		return leftEnd - rightEnd;
	}

	return left.text.localeCompare(right.text);
}

interface PlaceholderSpeakerAmbiguity {
	ambiguous: boolean;
	firstChunkIndexByLabel: Map<string, number>;
	ambiguousLabels: Set<string>;
}

function analyzePlaceholderSpeakerAmbiguity(
	plan: AudioChunkPlan,
	outcomes: Map<string, AudioChunkOutcome>
): PlaceholderSpeakerAmbiguity {
	const chunkIndexesByLabel = new Map<string, Set<number>>();
	for (const chunk of plan.chunks) {
		const outcome = outcomes.get(chunk.chunkId);
		if (outcome?.status !== 'completed') {
			continue;
		}

		for (const segment of outcome.segments) {
			if (segment.speakerLabel?.kind !== 'placeholder') {
				continue;
			}

			const indexes = chunkIndexesByLabel.get(segment.speakerLabel.label) ?? new Set<number>();
			indexes.add(chunk.chunkIndex);
			chunkIndexesByLabel.set(segment.speakerLabel.label, indexes);
		}
	}

	const firstChunkIndexByLabel = new Map<string, number>();
	const ambiguousLabels = new Set<string>();
	for (const [label, chunkIndexes] of chunkIndexesByLabel.entries()) {
		const sorted = [...chunkIndexes].sort((left, right) => left - right);
		firstChunkIndexByLabel.set(label, sorted[0]);
		if (sorted.length > 1) {
			ambiguousLabels.add(label);
		}
	}

	return {
		ambiguous: ambiguousLabels.size > 0,
		firstChunkIndexByLabel,
		ambiguousLabels
	};
}

function normalizeSpeakerLabel(
	chunk: AudioChunkPlanChunk,
	label: TranscriptSpeakerLabel,
	speakerAmbiguity: PlaceholderSpeakerAmbiguity
): TranscriptSpeakerLabel {
	if (label.kind !== 'placeholder' || !speakerAmbiguity.ambiguousLabels.has(label.label)) {
		return label;
	}

	const firstChunkIndex = speakerAmbiguity.firstChunkIndexByLabel.get(label.label);
	if (firstChunkIndex === undefined || chunk.chunkIndex === firstChunkIndex) {
		return label;
	}

	return {
		kind: 'placeholder',
		label: `Chunk ${chunk.chunkIndex + 1} ${label.label}`
	};
}

function resolveCurrency(
	current: string | undefined,
	next: string | undefined
): string | undefined {
	if (next === undefined) {
		return current;
	}

	if (current !== undefined && current !== next) {
		throw new InvalidSessionProcessingValueError('usage.currency');
	}

	return next;
}

function positiveInteger(fieldName: string, value: number): number {
	if (!Number.isInteger(value) || value <= 0) {
		throw new InvalidSessionProcessingValueError(fieldName);
	}

	return value;
}

function positiveNumber(fieldName: string, value: number): number {
	if (!Number.isFinite(value) || value <= 0) {
		throw new InvalidSessionProcessingValueError(fieldName);
	}

	return roundSeconds(value);
}

function nonNegativeNumber(fieldName: string, value: number): number {
	if (!Number.isFinite(value) || value < 0) {
		throw new InvalidSessionProcessingValueError(fieldName);
	}

	return roundSeconds(value);
}

function nonEmptyString(fieldName: string, value: string): string {
	const normalized = value.trim();
	if (normalized.length === 0) {
		throw new InvalidSessionProcessingValueError(fieldName);
	}

	return normalized;
}

function roundSeconds(value: number): number {
	return Number(value.toFixed(6));
}
