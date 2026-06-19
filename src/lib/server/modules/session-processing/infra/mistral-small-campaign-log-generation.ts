import {
	draftCampaignLogOutcome,
	type DraftCampaignLogOutcome,
	type DraftCampaignLogSections,
	type DraftCampaignLogUncertainty,
	type TranscriptSpeakerLabel
} from '$lib/modules/session-processing/core/domain/entities';
import {
	campaignLogDraftReferenceId,
	processingAttemptId
} from '$lib/modules/session-processing/core/domain/value-objects';
import { InvalidSessionProcessingValueError } from '$lib/modules/session-processing/core/errors';
import type {
	CampaignLogGenerationAttemptRepository,
	CampaignLogGenerationProviderPort,
	CampaignLogGenerationProviderRequest,
	CampaignLogGenerationUsage
} from '$lib/modules/session-processing/core/spi';

const DEFAULT_API_BASE_URL = 'https://api.mistral.ai';
const PROVIDER_NAME = 'mistral';
const FAILURE_INVALID_STRUCTURED_OUTPUT = 'invalid_structured_output';

export type MistralSmallCampaignLogFetch = (
	url: string,
	init: RequestInit & { body: string }
) => Promise<Response>;

export interface MistralSmallTranscriptSegment {
	segmentId: string;
	text: string;
	startOffsetSeconds?: number;
	endOffsetSeconds?: number;
	speakerLabel?: TranscriptSpeakerLabel;
}

export interface MistralSmallTranscriptForCampaignLog {
	language: string;
	segments: readonly MistralSmallTranscriptSegment[];
}

export interface MistralSmallTranscriptReader {
	readTranscriptForCampaignLog(
		request: CampaignLogGenerationProviderRequest
	): Promise<MistralSmallTranscriptForCampaignLog>;
}

export interface MistralSmallCampaignLogGenerationAdapterOptions {
	apiKey: string;
	model: 'mistral-small-2603';
	outputTokenCap: number;
	inputPricePerMillionTokensEur: number;
	outputPricePerMillionTokensEur: number;
	spendCapEur: number;
	transcriptReader: MistralSmallTranscriptReader;
	attemptRepository: CampaignLogGenerationAttemptRepository;
	apiBaseUrl?: string;
	fetch?: MistralSmallCampaignLogFetch;
	now?: () => string;
	createCampaignLogReferenceId?: (request: CampaignLogGenerationProviderRequest) => string;
	maxRepairAttempts?: number;
}

export type MistralSmallCampaignLogCostCapCode =
	| 'summary_input_required'
	| 'summary_spend_cap_exceeded';

export class MistralSmallCampaignLogCostCapError extends Error {
	constructor(
		readonly code: MistralSmallCampaignLogCostCapCode,
		message: string
	) {
		super(message);
		this.name = 'MistralSmallCampaignLogCostCapError';
	}
}

export class MistralSmallCampaignLogProviderRequestError extends Error {
	constructor(
		message = 'Real Mistral campaign-log generation provider request failed.',
		readonly failureClass = 'provider_request_failed',
		readonly retryable = false,
		readonly providerCorrelationId?: string
	) {
		super(message);
		this.name = 'MistralSmallCampaignLogProviderRequestError';
	}
}

export class MistralSmallCampaignLogProviderResponseError extends Error {
	constructor(
		readonly providerCorrelationId?: string,
		readonly validationDetail?: string
	) {
		super('Real Mistral campaign-log generation provider response was invalid.');
		this.name = 'MistralSmallCampaignLogProviderResponseError';
	}
}

export class MistralSmallCampaignLogGenerationAdapter implements CampaignLogGenerationProviderPort {
	private readonly apiBaseUrl: string;
	private readonly fetch: MistralSmallCampaignLogFetch;
	private readonly now: () => string;
	private readonly createCampaignLogReferenceId: (
		request: CampaignLogGenerationProviderRequest
	) => string;
	private readonly maxRepairAttempts: number;

	constructor(private readonly options: MistralSmallCampaignLogGenerationAdapterOptions) {
		this.apiBaseUrl = options.apiBaseUrl ?? DEFAULT_API_BASE_URL;
		this.fetch =
			options.fetch ??
			((url, init) => globalThis.fetch(url, init) as ReturnType<MistralSmallCampaignLogFetch>);
		this.now = options.now ?? (() => new Date().toISOString());
		this.createCampaignLogReferenceId =
			options.createCampaignLogReferenceId ??
			((request) => `campaign-log-draft-${String(request.attemptId)}`);
		this.maxRepairAttempts = options.maxRepairAttempts ?? 1;
	}

	async generateCampaignLog(
		request: CampaignLogGenerationProviderRequest
	): Promise<DraftCampaignLogOutcome> {
		const transcript = await this.options.transcriptReader.readTranscriptForCampaignLog(request);
		this.assertCostCaps(transcript);
		const maxAttempts = this.maxRepairAttempts + 1;
		let repairInstruction: string | undefined;
		let lastInvalidResponse: MistralSmallCampaignLogProviderResponseError | undefined;

		for (let attemptNumber = 1; attemptNumber <= maxAttempts; attemptNumber += 1) {
			const startedAt = this.now();
			const providerAttemptId = providerAttemptIdFor(request, attemptNumber);
			try {
				const { response, providerCorrelationId } = await this.submitGenerationRequest({
					request,
					transcript,
					repairInstruction
				});
				const payload = await this.parseProviderResponse(response, providerCorrelationId);
				const campaignLog = this.toDraftCampaignLogOutcome(request, payload, providerCorrelationId);
				await this.options.attemptRepository.recordCampaignLogGenerationAttempt({
					jobId: request.jobId,
					campaignId: request.campaignId,
					sessionId: request.sessionId,
					attemptId: providerAttemptId,
					attemptNumber,
					status: 'completed',
					providerName: PROVIDER_NAME,
					providerModel: this.options.model,
					providerCorrelationId,
					usage: usageFromPayload(payload.usage, {
						estimatedInputTokens: estimateTranscriptInputTokens(transcript),
						estimatedOutputTokens: this.options.outputTokenCap,
						inputPricePerMillionTokensEur: this.options.inputPricePerMillionTokensEur,
						outputPricePerMillionTokensEur: this.options.outputPricePerMillionTokensEur
					}),
					startedAt,
					finishedAt: this.now()
				});
				return campaignLog;
			} catch (error) {
				const failure = failureFromError(error);
				await this.options.attemptRepository.recordCampaignLogGenerationAttempt({
					jobId: request.jobId,
					campaignId: request.campaignId,
					sessionId: request.sessionId,
					attemptId: providerAttemptId,
					attemptNumber,
					status: 'failed',
					providerName: PROVIDER_NAME,
					providerModel: this.options.model,
					providerCorrelationId: failure.providerCorrelationId,
					failureClass: failure.failureClass,
					failureReason: failure.failureReason,
					startedAt,
					finishedAt: this.now()
				});

				if (
					error instanceof MistralSmallCampaignLogProviderResponseError &&
					attemptNumber < maxAttempts
				) {
					lastInvalidResponse = error;
					repairInstruction =
						'Return only a valid JSON object matching campaign_log.v1 with every required section present.';
					continue;
				}

				throw error;
			}
		}

		throw lastInvalidResponse ?? new MistralSmallCampaignLogProviderResponseError();
	}

	private assertCostCaps(transcript: MistralSmallTranscriptForCampaignLog): void {
		if (transcript.segments.length === 0) {
			throw new MistralSmallCampaignLogCostCapError(
				'summary_input_required',
				'Transcript segments are required before real Mistral campaign-log generation.'
			);
		}

		const estimatedInputTokens = estimateTranscriptInputTokens(transcript);
		const estimatedSpend =
			(estimatedInputTokens / 1_000_000) * this.options.inputPricePerMillionTokensEur +
			(this.options.outputTokenCap / 1_000_000) * this.options.outputPricePerMillionTokensEur;
		if (estimatedSpend > this.options.spendCapEur) {
			throw new MistralSmallCampaignLogCostCapError(
				'summary_spend_cap_exceeded',
				'Real Mistral campaign-log generation spend cap would be exceeded.'
			);
		}
	}

	private async submitGenerationRequest(input: {
		request: CampaignLogGenerationProviderRequest;
		transcript: MistralSmallTranscriptForCampaignLog;
		repairInstruction?: string;
	}): Promise<{ response: Response; providerCorrelationId?: string }> {
		const clientRequestId = `mementos-${String(input.request.attemptId)}-campaign-log`;
		const response = await this.fetch(`${this.apiBaseUrl}/v1/chat/completions`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${this.options.apiKey}`,
				'Content-Type': 'application/json',
				'X-Request-ID': clientRequestId
			},
			body: JSON.stringify(this.createRequestBody(input))
		});
		const providerCorrelationId = correlationIdFromHeaders(response.headers) ?? clientRequestId;
		if (!response.ok) {
			throw new MistralSmallCampaignLogProviderRequestError(
				'Real Mistral campaign-log generation provider request failed.',
				httpFailureClass(response.status),
				isRetryableStatus(response.status),
				providerCorrelationId
			);
		}

		return { response, providerCorrelationId };
	}

	private createRequestBody(input: {
		request: CampaignLogGenerationProviderRequest;
		transcript: MistralSmallTranscriptForCampaignLog;
		repairInstruction?: string;
	}) {
		return {
			model: this.options.model,
			max_tokens: this.options.outputTokenCap,
			temperature: 0,
			response_format: {
				type: 'json_schema',
				json_schema: {
					name: 'campaign_log_v1',
					strict: true,
					schema: campaignLogJsonSchema()
				}
			},
			messages: [
				{
					role: 'system',
					content:
						'Generate a French-first DnD campaign log as JSON. Use only transcript evidence, mark weak evidence as uncertainty, keep all campaign_log.v1 sections explicit even when empty, never use empty strings, and every source reference must include a transcriptSegmentId from the transcript.'
				},
				{
					role: 'user',
					content: JSON.stringify({
						task: 'Generate campaign_log.v1 JSON from the transcript.',
						language: input.request.transcript.language,
						vocabulary: input.request.vocabularyContext.preferredVocabulary.map(
							(term) => term.text
						),
						transcript: input.transcript.segments.map((segment) => ({
							id: segment.segmentId,
							startOffsetSeconds: segment.startOffsetSeconds,
							endOffsetSeconds: segment.endOffsetSeconds,
							speakerLabel: segment.speakerLabel?.label,
							text: segment.text
						})),
						repairInstruction: input.repairInstruction
					})
				}
			]
		};
	}

	private async parseProviderResponse(
		response: Response,
		providerCorrelationId?: string
	): Promise<ProviderCampaignLogPayload & { usage?: ProviderUsagePayload }> {
		let body: unknown;
		try {
			body = await response.json();
		} catch {
			throw new MistralSmallCampaignLogProviderResponseError(
				providerCorrelationId,
				'provider_response_json_parse_failed'
			);
		}

		if (!isProviderChatResponse(body)) {
			throw new MistralSmallCampaignLogProviderResponseError(
				providerCorrelationId,
				'provider_chat_response_shape'
			);
		}
		const content = body.choices[0]?.message.content;

		let contentPayload: unknown;
		if (typeof content === 'string') {
			contentPayload = parseStructuredContent(content, providerCorrelationId);
		} else if (isRecord(content)) {
			contentPayload = content;
		} else {
			throw new MistralSmallCampaignLogProviderResponseError(
				providerCorrelationId,
				`provider_message_content_${typeof content}`
			);
		}
		if (!isProviderCampaignLogPayload(contentPayload)) {
			throw new MistralSmallCampaignLogProviderResponseError(
				providerCorrelationId,
				'provider_campaign_log_payload_shape'
			);
		}

		return {
			...contentPayload,
			usage: isProviderUsagePayload(body.usage) ? body.usage : undefined
		};
	}

	private toDraftCampaignLogOutcome(
		request: CampaignLogGenerationProviderRequest,
		payload: ProviderCampaignLogPayload,
		providerCorrelationId?: string
	): DraftCampaignLogOutcome {
		try {
			return draftCampaignLogOutcome({
				jobId: request.jobId,
				attemptId: request.attemptId,
				campaignId: request.campaignId,
				sessionId: request.sessionId,
				campaignLogReferenceId: campaignLogDraftReferenceId(
					this.createCampaignLogReferenceId(request)
				),
				sourceTranscriptReferenceId: request.transcript.transcriptReferenceId,
				schemaVersion: payload.schemaVersion,
				language: payload.language,
				producedAt: this.now(),
				sections: payload.sections,
				uncertainties: payload.uncertainties
			});
		} catch (error) {
			if (error instanceof InvalidSessionProcessingValueError) {
				throw new MistralSmallCampaignLogProviderResponseError(
					providerCorrelationId,
					error.message
				);
			}

			throw error;
		}
	}
}

function parseStructuredContent(content: string, providerCorrelationId?: string): unknown {
	try {
		return JSON.parse(content);
	} catch {
		const extracted = extractFirstJsonObject(content);
		if (extracted !== null) {
			try {
				return JSON.parse(extracted);
			} catch {
				// Fall through to the redacted parser error below.
			}
		}
	}

	throw new MistralSmallCampaignLogProviderResponseError(
		providerCorrelationId,
		'provider_message_content_json_parse_failed'
	);
}

function extractFirstJsonObject(content: string): string | null {
	const start = content.indexOf('{');
	if (start < 0) {
		return null;
	}

	let depth = 0;
	let inString = false;
	let escaping = false;

	for (let index = start; index < content.length; index += 1) {
		const character = content[index];

		if (inString) {
			if (escaping) {
				escaping = false;
			} else if (character === '\\') {
				escaping = true;
			} else if (character === '"') {
				inString = false;
			}
			continue;
		}

		if (character === '"') {
			inString = true;
			continue;
		}

		if (character === '{') {
			depth += 1;
			continue;
		}

		if (character === '}') {
			depth -= 1;
			if (depth === 0) {
				return content.slice(start, index + 1);
			}
		}
	}

	return null;
}

interface ProviderChatResponse {
	choices: readonly { message: { content?: unknown } }[];
	usage?: unknown;
}

interface ProviderUsagePayload {
	prompt_tokens?: number;
	completion_tokens?: number;
	total_tokens?: number;
}

interface ProviderCampaignLogPayload {
	schemaVersion: 'campaign_log.v1';
	language: string;
	sections: DraftCampaignLogSections;
	uncertainties: readonly DraftCampaignLogUncertainty[];
}

function providerAttemptIdFor(
	request: CampaignLogGenerationProviderRequest,
	attemptNumber: number
) {
	return processingAttemptId(
		`${String(request.attemptId)}-campaign-log-generation-${attemptNumber}`
	);
}

function estimateTranscriptInputTokens(transcript: MistralSmallTranscriptForCampaignLog): number {
	const characters = JSON.stringify(transcript.segments).length + transcript.language.length;
	return Math.ceil(characters / 4);
}

function usageFromPayload(
	usage: ProviderUsagePayload | undefined,
	fallback: {
		estimatedInputTokens: number;
		estimatedOutputTokens: number;
		inputPricePerMillionTokensEur: number;
		outputPricePerMillionTokensEur: number;
	}
): CampaignLogGenerationUsage {
	const inputTokens =
		typeof usage?.prompt_tokens === 'number' && Number.isFinite(usage.prompt_tokens)
			? usage.prompt_tokens
			: fallback.estimatedInputTokens;
	const outputTokens =
		typeof usage?.completion_tokens === 'number' && Number.isFinite(usage.completion_tokens)
			? usage.completion_tokens
			: fallback.estimatedOutputTokens;

	return {
		inputTokens,
		outputTokens,
		estimatedCostMinorUnits: estimateCostMinorUnits({
			inputTokens,
			outputTokens,
			inputPricePerMillionTokensEur: fallback.inputPricePerMillionTokensEur,
			outputPricePerMillionTokensEur: fallback.outputPricePerMillionTokensEur
		}),
		currency: 'EUR'
	};
}

function estimateCostMinorUnits(input: {
	inputTokens: number;
	outputTokens: number;
	inputPricePerMillionTokensEur: number;
	outputPricePerMillionTokensEur: number;
}): number {
	const eur =
		(input.inputTokens / 1_000_000) * input.inputPricePerMillionTokensEur +
		(input.outputTokens / 1_000_000) * input.outputPricePerMillionTokensEur;
	return Math.ceil(eur * 100);
}

function failureFromError(error: unknown): {
	failureClass: string;
	failureReason: string;
	providerCorrelationId?: string;
} {
	if (error instanceof MistralSmallCampaignLogProviderResponseError) {
		return {
			failureClass: FAILURE_INVALID_STRUCTURED_OUTPUT,
			failureReason:
				error.validationDetail === undefined
					? 'Provider response did not validate against campaign_log.v1.'
					: `Provider response did not validate against campaign_log.v1: ${error.validationDetail}.`,
			providerCorrelationId: error.providerCorrelationId
		};
	}

	if (error instanceof MistralSmallCampaignLogProviderRequestError) {
		return {
			failureClass: error.failureClass,
			failureReason: 'Provider request failed before a valid campaign log was produced.',
			providerCorrelationId: error.providerCorrelationId
		};
	}

	return {
		failureClass: 'provider_unknown_failure',
		failureReason: 'Provider campaign-log generation failed.'
	};
}

function isProviderChatResponse(input: unknown): input is ProviderChatResponse {
	return isRecord(input) && Array.isArray(input.choices);
}

function isProviderUsagePayload(input: unknown): input is ProviderUsagePayload {
	return (
		isRecord(input) &&
		(input.prompt_tokens === undefined || typeof input.prompt_tokens === 'number') &&
		(input.completion_tokens === undefined || typeof input.completion_tokens === 'number')
	);
}

function isProviderCampaignLogPayload(input: unknown): input is ProviderCampaignLogPayload {
	return (
		isRecord(input) &&
		input.schemaVersion === 'campaign_log.v1' &&
		typeof input.language === 'string' &&
		isRecord(input.sections) &&
		Array.isArray(input.uncertainties)
	);
}

function isRecord(input: unknown): input is Record<string, unknown> {
	return typeof input === 'object' && input !== null;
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
	return `provider_http_${status}`;
}

function isRetryableStatus(status: number): boolean {
	return status === 408 || status === 409 || status === 429 || status >= 500;
}

function campaignLogJsonSchema() {
	const sourceReferenceSchema = {
		type: 'object',
		additionalProperties: false,
		required: ['transcriptSegmentId'],
		properties: {
			transcriptSegmentId: { type: 'string', minLength: 1 },
			startOffsetSeconds: { type: 'number' },
			endOffsetSeconds: { type: 'number' }
		}
	};
	const confidenceSchema = { type: 'string', enum: ['low', 'medium', 'high'] };
	const nonEmptyStringSchema = { type: 'string', minLength: 1 };
	const itemSchema = {
		type: 'object',
		additionalProperties: false,
		required: ['description'],
		properties: {
			title: nonEmptyStringSchema,
			name: nonEmptyStringSchema,
			description: nonEmptyStringSchema,
			involvedNames: { type: 'array', items: nonEmptyStringSchema },
			confidence: confidenceSchema,
			sourceReferences: { type: 'array', items: sourceReferenceSchema }
		}
	};
	const recapSchema = {
		type: 'object',
		additionalProperties: false,
		required: ['description'],
		properties: {
			title: nonEmptyStringSchema,
			description: nonEmptyStringSchema,
			confidence: confidenceSchema,
			sourceReferences: { type: 'array', items: sourceReferenceSchema }
		}
	};

	return {
		type: 'object',
		additionalProperties: false,
		required: ['schemaVersion', 'language', 'sections', 'uncertainties'],
		properties: {
			schemaVersion: { const: 'campaign_log.v1' },
			language: nonEmptyStringSchema,
			sections: {
				type: 'object',
				additionalProperties: false,
				required: [
					'recap',
					'keyEvents',
					'npcsEncountered',
					'locationsVisited',
					'questUpdates',
					'lootRewards',
					'characterMoments',
					'unresolvedQuestions',
					'nextSessionHooks'
				],
				properties: {
					recap: recapSchema,
					keyEvents: { type: 'array', items: itemSchema },
					npcsEncountered: { type: 'array', items: itemSchema },
					locationsVisited: { type: 'array', items: itemSchema },
					questUpdates: { type: 'array', items: itemSchema },
					lootRewards: { type: 'array', items: itemSchema },
					characterMoments: { type: 'array', items: itemSchema },
					unresolvedQuestions: { type: 'array', items: itemSchema },
					nextSessionHooks: { type: 'array', items: itemSchema }
				}
			},
			uncertainties: { type: 'array', items: itemSchema }
		}
	};
}
