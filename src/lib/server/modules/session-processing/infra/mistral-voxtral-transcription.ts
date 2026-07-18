import { readFile } from 'node:fs/promises';
import path from 'node:path';

import {
	planAudioChunks,
	reconstructDraftTranscriptFromChunks,
	resolveAudioChunkPolicy,
	type AudioChunkOutcome,
	type AudioChunkPlan,
	type AudioChunkPlanChunk,
	type AudioChunkPolicyConfiguration,
	type AudioChunkProviderCapability,
	type AudioChunkUsage
} from '$lib/modules/session-processing/core/chunking';
import type {
	DraftTranscriptSegment,
	ProcessingRawAudioReference
} from '$lib/modules/session-processing/core/domain/entities';
import { transcriptDraftReferenceId } from '$lib/modules/session-processing/core/domain/value-objects';
import type {
	AudioChunkRepository,
	TranscriptionProviderPort,
	TranscriptionProviderRequest
} from '$lib/modules/session-processing/core/spi';

const DEFAULT_API_BASE_URL = 'https://api.mistral.ai';
const DEFAULT_PROVIDER_CAPABILITY: AudioChunkProviderCapability = {
	maxRequestDurationSeconds: 3 * 60 * 60
};
const PROVIDER_NAME = 'mistral_voxtral';

export type MistralVoxtralFetch = (
	input: string | URL | Request,
	init?: RequestInit
) => Promise<Response>;

export interface MistralVoxtralAudioChunkArtifact {
	chunkId: string;
	chunkIndex: number;
	outputPath: string;
	startOffsetSeconds: number;
	endOffsetSeconds: number;
	durationSeconds: number;
	processingMode: 'stream_copy' | 'reencoded_audio';
	privateArtifact: true;
	cleanupRequired: true;
}

export interface MistralVoxtralAudioChunker {
	segmentAudio(input: {
		inputPath: string;
		outputDirectory: string;
		plan: AudioChunkPlan;
		outputExtension?: string;
	}): Promise<{ artifacts: readonly MistralVoxtralAudioChunkArtifact[] }>;
	cleanupArtifacts?(artifacts: readonly MistralVoxtralAudioChunkArtifact[]): Promise<void>;
}

export interface MistralVoxtralTranscriptionAdapterOptions {
	apiKey: string;
	model: string;
	audioMinuteCap: number;
	spendCapEur: number;
	pricePerAudioMinuteEur: number;
	audioChunkRepository: AudioChunkRepository;
	resolveLocalAudioPath(rawAudio: ProcessingRawAudioReference): string | Promise<string>;
	apiBaseUrl?: string;
	providerCapability?: AudioChunkProviderCapability;
	chunkPolicyConfiguration?: AudioChunkPolicyConfiguration;
	chunker?: MistralVoxtralAudioChunker;
	chunkWorkspaceDirectory?(request: TranscriptionProviderRequest): string | Promise<string>;
	chunkOutputExtension?: string;
	fetch?: MistralVoxtralFetch;
	now?: () => string;
	createTranscriptReferenceId?: (request: TranscriptionProviderRequest) => string;
}

export type MistralVoxtralCostCapCode =
	| 'audio_duration_required'
	| 'audio_minute_cap_exceeded'
	| 'spend_cap_exceeded';

export class MistralVoxtralCostCapError extends Error {
	constructor(
		readonly code: MistralVoxtralCostCapCode,
		message: string
	) {
		super(message);
		this.name = 'MistralVoxtralCostCapError';
	}
}

export class MistralVoxtralProviderResponseError extends Error {
	readonly failureClass = 'provider_response_shape_mismatch';
	readonly failureReason = 'Invalid Mistral Voxtral transcription response.';
	readonly providerCorrelationId?: string;

	constructor(
		providerCorrelationId?: string,
		readonly usage?: AudioChunkUsage
	) {
		super('Invalid Mistral Voxtral transcription response.');
		this.name = 'MistralVoxtralProviderResponseError';
		this.providerCorrelationId = providerCorrelationId;
	}
}

export class MistralVoxtralProviderRequestError extends Error {
	constructor(
		message: string,
		readonly failureClass: string,
		readonly retryable: boolean,
		readonly providerCorrelationId?: string
	) {
		super(message);
		this.name = 'MistralVoxtralProviderRequestError';
	}
}

interface ProviderTranscriptionChunkResult {
	segments: readonly DraftTranscriptSegment[];
	language: string;
	usage?: AudioChunkUsage;
	providerCorrelationId?: string;
}

interface ProviderUsagePayload {
	prompt_tokens?: number;
	completion_tokens?: number;
	total_tokens?: number;
	prompt_audio_seconds?: number;
}

interface ProviderResponsePayload {
	id?: string;
	model?: string;
	text?: string;
	language?: string;
	segments?: unknown;
	usage?: ProviderUsagePayload;
}

export class MistralVoxtralTranscriptionAdapter implements TranscriptionProviderPort {
	private readonly apiBaseUrl: string;
	private readonly providerCapability: AudioChunkProviderCapability;
	private readonly fetch: MistralVoxtralFetch;
	private readonly now: () => string;
	private readonly createTranscriptReferenceId: (request: TranscriptionProviderRequest) => string;

	constructor(private readonly options: MistralVoxtralTranscriptionAdapterOptions) {
		this.apiBaseUrl = options.apiBaseUrl ?? DEFAULT_API_BASE_URL;
		this.providerCapability = options.providerCapability ?? DEFAULT_PROVIDER_CAPABILITY;
		this.fetch = options.fetch ?? globalThis.fetch.bind(globalThis);
		this.now = options.now ?? (() => new Date().toISOString());
		this.createTranscriptReferenceId =
			options.createTranscriptReferenceId ??
			((request) => `transcript-draft-${String(request.attemptId)}`);
	}

	async startTranscription(
		request: TranscriptionProviderRequest
	): Promise<Awaited<ReturnType<TranscriptionProviderPort['startTranscription']>>> {
		this.assertAudioCaps(request.rawAudio);
		const policy = resolveAudioChunkPolicy({
			providerCapability: this.providerCapability,
			configuration: this.options.chunkPolicyConfiguration
		});
		const plan = planAudioChunks({
			jobId: request.jobId,
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			sourceRawAudioReferenceId: request.rawAudio.referenceId,
			totalDurationSeconds: request.rawAudio.durationSeconds!,
			policy
		});
		this.assertSpendCap(plan);

		const inputPath = await this.options.resolveLocalAudioPath(request.rawAudio);
		const { artifacts, pathByChunkId } = await this.prepareArtifacts(request, plan, inputPath);
		await this.options.audioChunkRepository.saveAudioChunkPlan({
			plan,
			createdAt: this.now(),
			artifactStorageKeys: artifactStorageKeys(plan, this.options.chunkOutputExtension ?? 'wav')
		});

		const outcomes: AudioChunkOutcome[] = [];
		let language = normalizeLanguage(request.vocabularyContext.primaryLanguage);
		const allocateUsageCost = createCumulativeAudioCostAllocator(
			this.options.pricePerAudioMinuteEur
		);
		try {
			for (const chunk of plan.chunks) {
				const chunkPath = pathByChunkId.get(chunk.chunkId) ?? inputPath;
				const result = await this.transcribeChunk({
					request,
					chunk,
					chunkPath,
					fileName: plan.requiresChunking
						? path.basename(chunkPath)
						: chunkFileName(request.rawAudio, chunkPath),
					attemptNumber: 1,
					allocateUsageCost
				});
				language = result.language;
				outcomes.push({
					chunkId: chunk.chunkId,
					attemptNumber: 1,
					status: 'completed',
					segments: result.segments,
					...(result.usage === undefined ? {} : { usage: result.usage }),
					providerCorrelationId: result.providerCorrelationId
				});
			}
		} finally {
			if (artifacts.length > 0) {
				await this.options.chunker?.cleanupArtifacts?.(artifacts);
			}
		}

		const transcriptReferenceId = transcriptDraftReferenceId(
			this.createTranscriptReferenceId(request)
		);
		const result = reconstructDraftTranscriptFromChunks({
			jobId: request.jobId,
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			attemptId: request.attemptId,
			transcriptReferenceId,
			sourceRawAudioReferenceId: request.rawAudio.referenceId,
			language,
			producedAt: this.now(),
			plan,
			chunkOutcomes: outcomes
		});

		if (result.status !== 'reconstructed') {
			throw new MistralVoxtralProviderResponseError();
		}

		return result.transcript;
	}

	private assertAudioCaps(rawAudio: ProcessingRawAudioReference): void {
		if (rawAudio.durationSeconds === undefined) {
			throw new MistralVoxtralCostCapError(
				'audio_duration_required',
				'Audio duration is required before real Voxtral transcription.'
			);
		}

		const audioMinutes = rawAudio.durationSeconds / 60;
		if (audioMinutes > this.options.audioMinuteCap) {
			throw new MistralVoxtralCostCapError(
				'audio_minute_cap_exceeded',
				'Real Voxtral transcription audio minute cap would be exceeded.'
			);
		}
	}

	private assertSpendCap(plan: AudioChunkPlan): void {
		const billedAudioSeconds = plan.chunks.reduce(
			(total, chunk) => total + chunk.durationSeconds,
			0
		);
		const estimatedSpend = (billedAudioSeconds / 60) * this.options.pricePerAudioMinuteEur;
		if (estimatedSpend > this.options.spendCapEur) {
			throw new MistralVoxtralCostCapError(
				'spend_cap_exceeded',
				'Real Voxtral transcription spend cap would be exceeded.'
			);
		}
	}

	private async prepareArtifacts(
		request: TranscriptionProviderRequest,
		plan: AudioChunkPlan,
		inputPath: string
	): Promise<{
		artifacts: readonly MistralVoxtralAudioChunkArtifact[];
		pathByChunkId: Map<string, string>;
	}> {
		if (!plan.requiresChunking) {
			return {
				artifacts: [],
				pathByChunkId: new Map(plan.chunks.map((chunk) => [chunk.chunkId, inputPath]))
			};
		}
		if (this.options.chunker === undefined) {
			throw new MistralVoxtralProviderRequestError(
				'Audio chunking is required before real Voxtral transcription.',
				'audio_chunker_unavailable',
				false
			);
		}
		if (this.options.chunkWorkspaceDirectory === undefined) {
			throw new MistralVoxtralProviderRequestError(
				'Audio chunk workspace is required before real Voxtral transcription.',
				'audio_chunk_workspace_unavailable',
				false
			);
		}

		const outputDirectory = await this.options.chunkWorkspaceDirectory(request);
		const { artifacts } = await this.options.chunker.segmentAudio({
			inputPath,
			outputDirectory,
			plan,
			outputExtension: this.options.chunkOutputExtension ?? 'wav'
		});

		return {
			artifacts,
			pathByChunkId: new Map(artifacts.map((artifact) => [artifact.chunkId, artifact.outputPath]))
		};
	}

	private async transcribeChunk(input: {
		request: TranscriptionProviderRequest;
		chunk: AudioChunkPlanChunk;
		chunkPath: string;
		fileName: string;
		attemptNumber: number;
		allocateUsageCost(usage: AudioChunkUsage | undefined): AudioChunkUsage | undefined;
	}): Promise<ProviderTranscriptionChunkResult> {
		const startedAt = this.now();
		try {
			const { response, providerCorrelationId } = await this.submitTranscriptionRequest(input);
			const result = await this.normalizeResponse(response, {
				chunk: input.chunk,
				fallbackLanguage: input.request.vocabularyContext.primaryLanguage,
				providerCorrelationId
			});
			const usage = input.allocateUsageCost(result.usage);
			await this.options.audioChunkRepository.recordAudioChunkAttempt({
				jobId: input.request.jobId,
				chunkId: input.chunk.chunkId,
				attemptId: chunkAttemptId(input.request, input.chunk, input.attemptNumber),
				attemptNumber: input.attemptNumber,
				status: 'completed',
				providerName: PROVIDER_NAME,
				providerModel: this.options.model,
				providerCorrelationId: result.providerCorrelationId,
				...(usage === undefined ? {} : { usage }),
				startedAt,
				finishedAt: this.now()
			});
			return { ...result, ...(usage === undefined ? {} : { usage }) };
		} catch (error) {
			const failure = failureFromError(error);
			const usage = input.allocateUsageCost(failure.usage);
			await this.options.audioChunkRepository.recordAudioChunkAttempt({
				jobId: input.request.jobId,
				chunkId: input.chunk.chunkId,
				attemptId: chunkAttemptId(input.request, input.chunk, input.attemptNumber),
				attemptNumber: input.attemptNumber,
				status: 'failed',
				providerName: PROVIDER_NAME,
				providerModel: this.options.model,
				providerCorrelationId: failure.providerCorrelationId,
				failureClass: failure.failureClass,
				failureReason: failure.failureReason,
				...(usage === undefined ? {} : { usage }),
				startedAt,
				finishedAt: this.now()
			});
			throw error;
		}
	}

	private async submitTranscriptionRequest(input: {
		request: TranscriptionProviderRequest;
		chunk: AudioChunkPlanChunk;
		chunkPath: string;
		fileName: string;
		attemptNumber: number;
	}): Promise<{ response: Response; providerCorrelationId?: string }> {
		const clientRequestId = `mementos-${chunkAttemptId(
			input.request,
			input.chunk,
			input.attemptNumber
		)}`;
		const response = await this.fetch(`${this.apiBaseUrl}/v1/audio/transcriptions`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${this.options.apiKey}`,
				'X-Request-ID': clientRequestId
			},
			body: await this.createFormData(input)
		});
		const providerCorrelationId = correlationIdFromHeaders(response.headers);
		if (!response.ok) {
			throw new MistralVoxtralProviderRequestError(
				'Real Voxtral transcription provider request failed.',
				httpFailureClass(response.status),
				isRetryableStatus(response.status),
				providerCorrelationId
			);
		}

		return { response, providerCorrelationId };
	}

	private async createFormData(input: {
		request: TranscriptionProviderRequest;
		chunkPath: string;
		fileName: string;
	}): Promise<FormData> {
		const form = new FormData();
		form.append('model', this.options.model);
		form.append('language', normalizeLanguage(input.request.vocabularyContext.primaryLanguage));
		form.append('diarize', 'true');
		form.append('timestamp_granularities', 'segment');
		for (const term of providerSafeContextBias(
			input.request.vocabularyContext.preferredVocabulary
		)) {
			form.append('context_bias', term);
		}

		const bytes = await readFile(input.chunkPath);
		const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
		form.append(
			'file',
			new File([arrayBuffer], input.fileName, {
				type: contentTypeForFileName(input.fileName, input.request.rawAudio.contentType)
			})
		);

		return form;
	}

	private async normalizeResponse(
		response: Response,
		input: {
			chunk: AudioChunkPlanChunk;
			fallbackLanguage: string;
			providerCorrelationId?: string;
		}
	): Promise<ProviderTranscriptionChunkResult> {
		let payload: unknown;
		try {
			payload = await response.json();
		} catch {
			throw new MistralVoxtralProviderResponseError(input.providerCorrelationId);
		}

		const effectiveProviderCorrelationId =
			input.providerCorrelationId ?? providerCorrelationIdFromPayload(payload);
		const usage = isProviderResponsePayload(payload)
			? usageFromProviderPayload({
					usage: payload.usage
				})
			: undefined;
		if (!isProviderResponsePayload(payload) || !Array.isArray(payload.segments)) {
			throw new MistralVoxtralProviderResponseError(effectiveProviderCorrelationId, usage);
		}

		let segments: DraftTranscriptSegment[];
		try {
			segments = payload.segments.map((segment) =>
				normalizeProviderSegment(segment, effectiveProviderCorrelationId)
			);
		} catch (error) {
			if (error instanceof MistralVoxtralProviderResponseError) {
				throw new MistralVoxtralProviderResponseError(effectiveProviderCorrelationId, usage);
			}
			throw error;
		}
		const language = normalizeLanguage(payload.language ?? input.fallbackLanguage);

		return {
			segments,
			language,
			...(usage === undefined ? {} : { usage }),
			providerCorrelationId: effectiveProviderCorrelationId
		};
	}
}

function providerCorrelationIdFromPayload(payload: unknown): string | undefined {
	if (!isProviderResponsePayload(payload) || typeof payload.id !== 'string') {
		return undefined;
	}
	const normalized = payload.id.trim();
	return normalized.length === 0 ? undefined : normalized;
}

function failureFromError(error: unknown): {
	failureClass: string;
	failureReason: string;
	providerCorrelationId?: string;
	usage?: AudioChunkUsage;
} {
	if (error instanceof MistralVoxtralProviderResponseError) {
		return {
			failureClass: error.failureClass,
			failureReason: error.failureReason,
			providerCorrelationId: error.providerCorrelationId,
			usage: error.usage
		};
	}
	if (error instanceof MistralVoxtralProviderRequestError) {
		return {
			failureClass: error.failureClass,
			failureReason: error.retryable ? 'Retryable provider request failure.' : error.message,
			providerCorrelationId: error.providerCorrelationId
		};
	}
	return {
		failureClass: 'provider_failure',
		failureReason: 'Real Voxtral transcription failed.'
	};
}

function normalizeProviderSegment(
	segment: unknown,
	providerCorrelationId?: string
): DraftTranscriptSegment {
	if (!isRecord(segment)) {
		throw new MistralVoxtralProviderResponseError(providerCorrelationId);
	}
	const text = typeof segment.text === 'string' ? segment.text.trim() : '';
	const start = segment.start;
	const end = segment.end;
	if (
		text.length === 0 ||
		!Number.isFinite(start) ||
		!Number.isFinite(end) ||
		typeof start !== 'number' ||
		typeof end !== 'number' ||
		start < 0 ||
		end < start
	) {
		throw new MistralVoxtralProviderResponseError(providerCorrelationId);
	}

	const speakerLabel =
		typeof segment.speaker_id === 'string'
			? speakerLabelFromProvider(segment.speaker_id)
			: undefined;

	return {
		text,
		startOffsetSeconds: roundSeconds(start),
		endOffsetSeconds: roundSeconds(end),
		...(speakerLabel === undefined ? {} : { speakerLabel })
	};
}

function speakerLabelFromProvider(speakerId: string): DraftTranscriptSegment['speakerLabel'] {
	const normalized = speakerId
		.trim()
		.replace(/^speaker[_\s-]*/i, '')
		.replace(/_/g, ' ')
		.trim();
	return {
		kind: 'placeholder',
		label: normalized.length === 0 ? 'Speaker' : `Speaker ${normalized}`
	};
}

function usageFromProviderPayload(input: {
	usage: ProviderUsagePayload | undefined;
}): AudioChunkUsage | undefined {
	const audioDurationSeconds = isNonNegativeFiniteNumber(input.usage?.prompt_audio_seconds)
		? roundSeconds(input.usage.prompt_audio_seconds)
		: undefined;
	const inputTokens = isNonNegativeInteger(input.usage?.prompt_tokens)
		? input.usage.prompt_tokens
		: undefined;
	const outputTokens = isNonNegativeInteger(input.usage?.completion_tokens)
		? input.usage.completion_tokens
		: undefined;
	const totalTokens = isNonNegativeInteger(input.usage?.total_tokens)
		? input.usage.total_tokens
		: undefined;
	if (
		audioDurationSeconds === undefined &&
		inputTokens === undefined &&
		outputTokens === undefined &&
		totalTokens === undefined
	) {
		return undefined;
	}

	return {
		...(audioDurationSeconds === undefined ? {} : { audioDurationSeconds }),
		...(inputTokens === undefined ? {} : { inputTokens }),
		...(outputTokens === undefined ? {} : { outputTokens }),
		...(totalTokens === undefined ? {} : { totalTokens })
	};
}

function createCumulativeAudioCostAllocator(pricePerAudioMinuteEur: number) {
	let cumulativeAudioDurationSeconds = 0;
	let allocatedCostMinorUnits = 0;

	return (usage: AudioChunkUsage | undefined): AudioChunkUsage | undefined => {
		if (usage?.audioDurationSeconds === undefined) {
			return usage;
		}
		cumulativeAudioDurationSeconds += usage.audioDurationSeconds;
		const cumulativeCostMinorUnits = estimateCostMinorUnits(
			cumulativeAudioDurationSeconds,
			pricePerAudioMinuteEur
		);
		const estimatedCostMinorUnits = cumulativeCostMinorUnits - allocatedCostMinorUnits;
		allocatedCostMinorUnits = cumulativeCostMinorUnits;
		return {
			...usage,
			estimatedCostMinorUnits,
			currency: 'EUR'
		};
	};
}

function isNonNegativeFiniteNumber(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isNonNegativeInteger(value: unknown): value is number {
	return Number.isInteger(value) && typeof value === 'number' && value >= 0;
}

function estimateCostMinorUnits(
	audioDurationSeconds: number,
	pricePerAudioMinuteEur: number
): number {
	return Math.ceil((audioDurationSeconds / 60) * pricePerAudioMinuteEur * 100);
}

function isProviderResponsePayload(payload: unknown): payload is ProviderResponsePayload {
	return isRecord(payload);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function providerSafeContextBias(terms: readonly { text: string }[]): readonly string[] {
	const seen = new Set<string>();
	const result: string[] = [];
	for (const term of terms) {
		const normalized = term.text.trim();
		if (!/^[^,\s]+$/.test(normalized) || seen.has(normalized)) {
			continue;
		}
		seen.add(normalized);
		result.push(normalized);
		if (result.length >= 50) {
			break;
		}
	}
	return result;
}

function artifactStorageKeys(
	plan: AudioChunkPlan,
	extension: string
): Readonly<Record<string, string>> | undefined {
	if (!plan.requiresChunking) {
		return undefined;
	}
	return Object.fromEntries(
		plan.chunks.map((chunk) => [
			chunk.chunkId,
			`private/session-processing/chunks/${String(plan.jobId)}/${chunk.chunkId}.${extension}`
		])
	);
}

function chunkAttemptId(
	request: TranscriptionProviderRequest,
	chunk: AudioChunkPlanChunk,
	attemptNumber: number
): string {
	return `${String(request.attemptId)}-${chunk.chunkId}-attempt-${attemptNumber}`;
}

function chunkFileName(rawAudio: ProcessingRawAudioReference, filePath: string): string {
	const extension = path.extname(filePath);
	const baseName = path.basename(rawAudio.fileName, path.extname(rawAudio.fileName));
	return `${baseName}${extension}`;
}

function contentTypeForFileName(fileName: string, fallback: string): string {
	switch (path.extname(fileName).toLowerCase()) {
		case '.wav':
			return 'audio/wav';
		case '.m4a':
		case '.mp4':
			return 'audio/mp4';
		case '.mp3':
			return 'audio/mpeg';
		case '.ogg':
			return 'audio/ogg';
		case '.webm':
			return 'audio/webm';
		default:
			return fallback;
	}
}

function correlationIdFromHeaders(headers: Headers): string | undefined {
	return (
		headers.get('x-request-id') ??
		headers.get('x-correlation-id') ??
		headers.get('x-mistral-request-id') ??
		undefined
	);
}

function httpFailureClass(status: number): string {
	return status === 429 || status >= 500
		? 'provider_retryable_http_failure'
		: 'provider_http_failure';
}

function isRetryableStatus(status: number): boolean {
	return status === 408 || status === 409 || status === 425 || status === 429 || status >= 500;
}

function normalizeLanguage(language: string): string {
	const normalized = language.trim().toLowerCase();
	return normalized.length === 0 ? 'fr' : normalized;
}

function roundSeconds(value: number): number {
	return Math.round(value * 1000) / 1000;
}
