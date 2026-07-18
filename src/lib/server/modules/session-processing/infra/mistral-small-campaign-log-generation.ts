import {
	draftCampaignLogOutcome,
	type DraftCampaignLogSectionItem,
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
const DEFAULT_TRANSCRIPT_BATCH_CHARACTER_CAP = 30_000;
const DEFAULT_EVIDENCE_OUTPUT_TOKEN_CAP = 4_000;
const FINAL_SECTION_ITEM_CAP = 3;
const FINAL_UNCERTAINTY_CAP = 4;
const FINAL_SOURCE_REFERENCE_CAP = 3;
const FINAL_INVOLVED_NAMES_CAP = 6;
const FINAL_EVIDENCE_NOTES_PER_SECTION_CAP = 6;
const FINAL_EVIDENCE_UNCERTAINTY_CAP = 8;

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

type CampaignLogFinalSource =
	| {
			kind: 'transcript';
			transcript: MistralSmallTranscriptForCampaignLog;
	  }
	| {
			kind: 'evidence';
			language: string;
			evidenceNotes: readonly ProviderCampaignLogEvidenceNote[];
			evidenceUncertainties: readonly ProviderCampaignLogEvidenceUncertainty[];
	  };

export interface MistralSmallCampaignLogGenerationAdapterOptions {
	apiKey: string;
	model: 'mistral-small-2603';
	outputTokenCap: number;
	inputPricePerMillionTokensEur: number;
	outputPricePerMillionTokensEur: number;
	cachedInputPriceMultiplier: number;
	spendCapEur: number;
	transcriptReader: MistralSmallTranscriptReader;
	attemptRepository: CampaignLogGenerationAttemptRepository;
	apiBaseUrl?: string;
	fetch?: MistralSmallCampaignLogFetch;
	now?: () => string;
	createCampaignLogReferenceId?: (request: CampaignLogGenerationProviderRequest) => string;
	maxRepairAttempts?: number;
	transcriptBatchCharacterCap?: number;
	evidenceOutputTokenCap?: number;
	requestDelayMs?: number;
	repairDelayMs?: number;
	sleep?: (delayMs: number) => Promise<void>;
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
	readonly failureReason = 'Provider request failed before a valid campaign log was produced.';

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
	readonly failureClass = FAILURE_INVALID_STRUCTURED_OUTPUT;

	constructor(
		readonly providerCorrelationId?: string,
		readonly validationDetail?: string,
		readonly usage?: CampaignLogGenerationUsage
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
	private readonly transcriptBatchCharacterCap: number;
	private readonly evidenceOutputTokenCap: number;
	private readonly requestDelayMs: number;
	private readonly repairDelayMs: number;
	private readonly sleep: (delayMs: number) => Promise<void>;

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
		this.transcriptBatchCharacterCap =
			options.transcriptBatchCharacterCap ?? DEFAULT_TRANSCRIPT_BATCH_CHARACTER_CAP;
		this.evidenceOutputTokenCap = Math.min(
			options.evidenceOutputTokenCap ?? DEFAULT_EVIDENCE_OUTPUT_TOKEN_CAP,
			options.outputTokenCap
		);
		this.requestDelayMs = options.requestDelayMs ?? 0;
		this.repairDelayMs = options.repairDelayMs ?? 0;
		this.sleep = options.sleep ?? sleep;
	}

	async generateCampaignLog(
		request: CampaignLogGenerationProviderRequest
	): Promise<DraftCampaignLogOutcome> {
		const transcript = await this.options.transcriptReader.readTranscriptForCampaignLog(request);
		const batches = splitTranscriptIntoBatches(transcript, this.transcriptBatchCharacterCap);
		this.assertCostCaps({ request, transcript, batches });
		const allocateUsageCost = createCumulativeTokenCostAllocator({
			inputPricePerMillionTokensEur: this.options.inputPricePerMillionTokensEur,
			outputPricePerMillionTokensEur: this.options.outputPricePerMillionTokensEur,
			cachedInputPriceMultiplier: this.options.cachedInputPriceMultiplier
		});
		let nextAttemptNumber = 1;
		const takeAttemptNumber = () => nextAttemptNumber++;

		if (batches.length <= 1) {
			return this.generateFinalCampaignLog({
				request,
				source: {
					kind: 'transcript',
					transcript
				},
				nextAttemptNumber: takeAttemptNumber,
				allocateUsageCost
			});
		}

		const evidencePayloads: ProviderCampaignLogEvidencePayload[] = [];
		for (const [batchIndex, batch] of batches.entries()) {
			evidencePayloads.push(
				await this.generateCampaignLogEvidence({
					request,
					batch,
					batchIndex,
					totalBatches: batches.length,
					nextAttemptNumber: takeAttemptNumber,
					allocateUsageCost
				})
			);
			await this.waitBetweenRequests();
		}

		return this.generateFinalCampaignLog({
			request,
			source: compactFinalEvidenceSource({
				kind: 'evidence',
				language: transcript.language,
				evidenceNotes: evidencePayloads.flatMap((payload) => [...payload.notes]),
				evidenceUncertainties: evidencePayloads.flatMap((payload) => [...payload.uncertainties])
			}),
			nextAttemptNumber: takeAttemptNumber,
			allocateUsageCost
		});
	}

	private async waitBetweenRequests(): Promise<void> {
		if (this.requestDelayMs > 0) {
			await this.sleep(this.requestDelayMs);
		}
	}

	private assertCostCaps(input: {
		request: CampaignLogGenerationProviderRequest;
		transcript: MistralSmallTranscriptForCampaignLog;
		batches: readonly MistralSmallTranscriptForCampaignLog[];
	}): void {
		const { request, transcript, batches } = input;
		if (transcript.segments.length === 0) {
			throw new MistralSmallCampaignLogCostCapError(
				'summary_input_required',
				'Transcript segments are required before real Mistral campaign-log generation.'
			);
		}

		const estimatedSpend = this.estimateSpendForRequestPlan({ request, transcript, batches });
		if (estimatedSpend > this.options.spendCapEur) {
			throw new MistralSmallCampaignLogCostCapError(
				'summary_spend_cap_exceeded',
				'Real Mistral campaign-log generation spend cap would be exceeded.'
			);
		}
	}

	private estimateSpendForRequestPlan(input: {
		request: CampaignLogGenerationProviderRequest;
		transcript: MistralSmallTranscriptForCampaignLog;
		batches: readonly MistralSmallTranscriptForCampaignLog[];
	}): number {
		const maxProviderAttempts = this.maxRepairAttempts + 1;
		let inputTokens = 0;
		let outputTokens = 0;

		if (input.batches.length <= 1) {
			inputTokens += estimateRequestInputTokens(
				this.createCampaignLogRequestBody({
					request: input.request,
					source: {
						kind: 'transcript',
						transcript: input.transcript
					}
				})
			);
			outputTokens += this.options.outputTokenCap;
		} else {
			for (const [batchIndex, batch] of input.batches.entries()) {
				inputTokens += estimateRequestInputTokens(
					this.createEvidenceRequestBody({
						request: input.request,
						batch,
						batchIndex,
						totalBatches: input.batches.length
					})
				);
				outputTokens += this.evidenceOutputTokenCap;
			}

			const estimatedEvidenceOutputTokens = input.batches.length * this.evidenceOutputTokenCap;
			inputTokens +=
				estimateRequestInputTokens(
					this.createCampaignLogRequestBody({
						request: input.request,
						source: {
							kind: 'evidence',
							language: input.transcript.language,
							evidenceNotes: [],
							evidenceUncertainties: []
						}
					})
				) + estimatedEvidenceOutputTokens;
			outputTokens += this.options.outputTokenCap;
		}

		return estimateCostEur({
			inputTokens: inputTokens * maxProviderAttempts,
			outputTokens: outputTokens * maxProviderAttempts,
			inputPricePerMillionTokensEur: this.options.inputPricePerMillionTokensEur,
			outputPricePerMillionTokensEur: this.options.outputPricePerMillionTokensEur
		});
	}

	private async generateCampaignLogEvidence(input: {
		request: CampaignLogGenerationProviderRequest;
		batch: MistralSmallTranscriptForCampaignLog;
		batchIndex: number;
		totalBatches: number;
		nextAttemptNumber: () => number;
		allocateUsageCost(
			usage: CampaignLogGenerationUsage | undefined
		): CampaignLogGenerationUsage | undefined;
	}): Promise<ProviderCampaignLogEvidencePayload> {
		return this.runStructuredProviderRequest({
			request: input.request,
			purpose: `campaign-log-evidence-${input.batchIndex + 1}`,
			outputTokenCap: this.evidenceOutputTokenCap,
			nextAttemptNumber: input.nextAttemptNumber,
			allocateUsageCost: input.allocateUsageCost,
			createRequestBody: (repairInstruction) =>
				this.createEvidenceRequestBody({
					...input,
					repairInstruction
				}),
			parseProviderResponse: (response, providerCorrelationId) =>
				this.parseEvidenceProviderResponse(response, providerCorrelationId),
			validatePayload: (payload, providerCorrelationId) => {
				validateCampaignLogEvidencePayload(payload, input.batch, providerCorrelationId);
			},
			repairInstruction:
				'Return only a valid compact JSON object matching campaign_log_evidence.v1.'
		});
	}

	private async generateFinalCampaignLog(input: {
		request: CampaignLogGenerationProviderRequest;
		source: CampaignLogFinalSource;
		nextAttemptNumber: () => number;
		allocateUsageCost(
			usage: CampaignLogGenerationUsage | undefined
		): CampaignLogGenerationUsage | undefined;
	}): Promise<DraftCampaignLogOutcome> {
		const payload = await this.runStructuredProviderRequest({
			request: input.request,
			purpose: 'campaign-log-generation',
			outputTokenCap: this.options.outputTokenCap,
			nextAttemptNumber: input.nextAttemptNumber,
			allocateUsageCost: input.allocateUsageCost,
			createRequestBody: (repairInstruction) =>
				this.createCampaignLogRequestBody({
					...input,
					repairInstruction
				}),
			parseProviderResponse: (response, providerCorrelationId) =>
				this.parseCampaignLogProviderResponse(response, providerCorrelationId),
			validatePayload: (payload, providerCorrelationId) => {
				const outcome = this.toDraftCampaignLogOutcome(
					input.request,
					payload,
					providerCorrelationId
				);
				validateCampaignLogSourceReferences(input.source, outcome, providerCorrelationId);
			},
			repairInstruction:
				'Return only a valid JSON object matching campaign_log.v1 with every required section present.'
		});

		const outcome = this.toDraftCampaignLogOutcome(input.request, payload);
		validateCampaignLogSourceReferences(input.source, outcome);
		return outcome;
	}

	private async runStructuredProviderRequest<
		T extends { usage?: ProviderUsagePayload; providerCorrelationId?: string }
	>(input: {
		request: CampaignLogGenerationProviderRequest;
		purpose: string;
		outputTokenCap: number;
		nextAttemptNumber: () => number;
		allocateUsageCost(
			usage: CampaignLogGenerationUsage | undefined
		): CampaignLogGenerationUsage | undefined;
		createRequestBody: (repairInstruction?: string) => unknown;
		parseProviderResponse: (response: Response, providerCorrelationId?: string) => Promise<T>;
		validatePayload?: (payload: T, providerCorrelationId?: string) => void;
		repairInstruction: string;
	}): Promise<T> {
		const maxAttempts = this.maxRepairAttempts + 1;
		let repairInstruction: string | undefined;
		let lastInvalidResponse: MistralSmallCampaignLogProviderResponseError | undefined;

		for (let localAttemptNumber = 1; localAttemptNumber <= maxAttempts; localAttemptNumber += 1) {
			const attemptNumber = input.nextAttemptNumber();
			const requestBody = input.createRequestBody(repairInstruction);
			const startedAt = this.now();
			const providerAttemptId = providerAttemptIdFor(input.request, input.purpose, attemptNumber);
			let observedUsage: CampaignLogGenerationUsage | undefined;
			try {
				const { response, providerCorrelationId } = await this.submitStructuredRequest({
					request: input.request,
					purpose: input.purpose,
					attemptNumber,
					body: requestBody
				});
				const payload = await input.parseProviderResponse(response, providerCorrelationId);
				const effectiveProviderCorrelationId =
					payload.providerCorrelationId ?? providerCorrelationId;
				observedUsage = input.allocateUsageCost(usageFromPayload(payload.usage));
				input.validatePayload?.(payload, effectiveProviderCorrelationId);
				await this.options.attemptRepository.recordCampaignLogGenerationAttempt({
					jobId: input.request.jobId,
					campaignId: input.request.campaignId,
					sessionId: input.request.sessionId,
					attemptId: providerAttemptId,
					attemptNumber,
					status: 'completed',
					providerName: PROVIDER_NAME,
					providerModel: this.options.model,
					providerCorrelationId: effectiveProviderCorrelationId,
					...(observedUsage === undefined ? {} : { usage: observedUsage }),
					startedAt,
					finishedAt: this.now()
				});
				return payload;
			} catch (error) {
				const failure = failureFromError(error);
				const recordedUsage = observedUsage ?? input.allocateUsageCost(failure.usage);
				await this.options.attemptRepository.recordCampaignLogGenerationAttempt({
					jobId: input.request.jobId,
					campaignId: input.request.campaignId,
					sessionId: input.request.sessionId,
					attemptId: providerAttemptId,
					attemptNumber,
					status: 'failed',
					providerName: PROVIDER_NAME,
					providerModel: this.options.model,
					providerCorrelationId: failure.providerCorrelationId,
					failureClass: failure.failureClass,
					failureReason: failure.failureReason,
					...(recordedUsage === undefined ? {} : { usage: recordedUsage }),
					startedAt,
					finishedAt: this.now()
				});

				if (
					error instanceof MistralSmallCampaignLogProviderResponseError &&
					localAttemptNumber < maxAttempts
				) {
					lastInvalidResponse = error;
					repairInstruction = input.repairInstruction;
					if (this.repairDelayMs > 0) {
						await this.sleep(this.repairDelayMs);
					}
					continue;
				}

				throw error;
			}
		}

		throw lastInvalidResponse ?? new MistralSmallCampaignLogProviderResponseError();
	}

	private async submitStructuredRequest(input: {
		request: CampaignLogGenerationProviderRequest;
		purpose: string;
		attemptNumber: number;
		body: unknown;
	}): Promise<{ response: Response; providerCorrelationId?: string }> {
		const clientRequestId = `mementos-${String(input.request.attemptId)}-${input.purpose}-${input.attemptNumber}`;
		const response = await this.fetch(`${this.apiBaseUrl}/v1/chat/completions`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${this.options.apiKey}`,
				'Content-Type': 'application/json',
				'X-Request-ID': clientRequestId
			},
			body: JSON.stringify(input.body)
		});
		const providerCorrelationId = correlationIdFromHeaders(response.headers);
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

	private createCampaignLogRequestBody(input: {
		request: CampaignLogGenerationProviderRequest;
		source: CampaignLogFinalSource;
		repairInstruction?: string;
	}) {
		const schema = campaignLogJsonSchema();
		const content =
			input.source.kind === 'transcript'
				? {
						task: 'Generate campaign_log.v1 JSON from the transcript.',
						language: input.request.transcript.language,
						vocabulary: input.request.vocabularyContext.preferredVocabulary.map(
							(term) => term.text
						),
						transcript: input.source.transcript.segments.map(toTranscriptPromptSegment),
						repairInstruction: input.repairInstruction
					}
				: {
						task: 'Generate campaign_log.v1 JSON from compact evidence notes extracted from the transcript.',
						language: input.source.language,
						vocabulary: input.request.vocabularyContext.preferredVocabulary.map(
							(term) => term.text
						),
						evidenceNotes: input.source.evidenceNotes,
						evidenceUncertainties: input.source.evidenceUncertainties,
						repairInstruction: input.repairInstruction
					};

		return {
			model: this.options.model,
			max_tokens: this.options.outputTokenCap,
			temperature: 0,
			response_format: {
				type: 'json_schema',
				json_schema: {
					name: 'campaign_log_v1',
					strict: true,
					schema
				}
			},
			messages: [
				{
					role: 'system',
					content: campaignLogSystemPrompt(schema)
				},
				{
					role: 'user',
					content: JSON.stringify(content)
				}
			]
		};
	}

	private createEvidenceRequestBody(input: {
		request: CampaignLogGenerationProviderRequest;
		batch: MistralSmallTranscriptForCampaignLog;
		batchIndex: number;
		totalBatches: number;
		repairInstruction?: string;
	}) {
		const schema = campaignLogEvidenceJsonSchema();
		return {
			model: this.options.model,
			max_tokens: this.evidenceOutputTokenCap,
			temperature: 0,
			response_format: {
				type: 'json_schema',
				json_schema: {
					name: 'campaign_log_evidence_v1',
					strict: true,
					schema
				}
			},
			messages: [
				{
					role: 'system',
					content: campaignLogEvidenceSystemPrompt(schema)
				},
				{
					role: 'user',
					content: JSON.stringify({
						task: 'Extract compact campaign-log evidence notes from this transcript batch.',
						language: input.batch.language,
						batch: {
							index: input.batchIndex + 1,
							total: input.totalBatches
						},
						vocabulary: input.request.vocabularyContext.preferredVocabulary.map(
							(term) => term.text
						),
						transcript: input.batch.segments.map(toTranscriptPromptSegment),
						repairInstruction: input.repairInstruction
					})
				}
			]
		};
	}

	private async parseCampaignLogProviderResponse(
		response: Response,
		providerCorrelationId?: string
	): Promise<
		ProviderCampaignLogPayload & { usage?: ProviderUsagePayload; providerCorrelationId?: string }
	> {
		const parsed = await this.parseStructuredProviderContent(response, providerCorrelationId);

		if (!isProviderCampaignLogPayload(parsed.contentPayload)) {
			throw new MistralSmallCampaignLogProviderResponseError(
				parsed.providerCorrelationId,
				'provider_campaign_log_payload_shape',
				this.mapProviderUsage(parsed.usage)
			);
		}

		return {
			...parsed.contentPayload,
			usage: parsed.usage,
			providerCorrelationId: parsed.providerCorrelationId
		};
	}

	private async parseEvidenceProviderResponse(
		response: Response,
		providerCorrelationId?: string
	): Promise<
		ProviderCampaignLogEvidencePayload & {
			usage?: ProviderUsagePayload;
			providerCorrelationId?: string;
		}
	> {
		const parsed = await this.parseStructuredProviderContent(response, providerCorrelationId);

		if (!isProviderCampaignLogEvidencePayload(parsed.contentPayload)) {
			throw new MistralSmallCampaignLogProviderResponseError(
				parsed.providerCorrelationId,
				'provider_campaign_log_evidence_payload_shape',
				this.mapProviderUsage(parsed.usage)
			);
		}

		return {
			...parsed.contentPayload,
			usage: parsed.usage,
			providerCorrelationId: parsed.providerCorrelationId
		};
	}

	private async parseStructuredProviderContent(
		response: Response,
		providerCorrelationId?: string
	): Promise<{
		contentPayload: unknown;
		usage?: ProviderUsagePayload;
		providerCorrelationId?: string;
	}> {
		let body: unknown;
		try {
			body = await response.json();
		} catch {
			throw new MistralSmallCampaignLogProviderResponseError(
				providerCorrelationId,
				'provider_response_json_parse_failed'
			);
		}

		const effectiveProviderCorrelationId =
			providerCorrelationId ?? providerCorrelationIdFromChatResponse(body);
		const providerUsage =
			isRecord(body) && isProviderUsagePayload(body.usage) ? body.usage : undefined;
		const observedUsage = this.mapProviderUsage(providerUsage);
		if (!isProviderChatResponse(body)) {
			throw new MistralSmallCampaignLogProviderResponseError(
				effectiveProviderCorrelationId,
				'provider_chat_response_shape',
				observedUsage
			);
		}
		const content = body.choices[0]?.message.content;

		let contentPayload: unknown;
		if (typeof content === 'string') {
			contentPayload = parseStructuredContent(
				content,
				effectiveProviderCorrelationId,
				observedUsage
			);
		} else if (isRecord(content)) {
			contentPayload = content;
		} else {
			throw new MistralSmallCampaignLogProviderResponseError(
				effectiveProviderCorrelationId,
				`provider_message_content_${typeof content}`,
				observedUsage
			);
		}

		return {
			contentPayload,
			usage: providerUsage,
			providerCorrelationId: effectiveProviderCorrelationId
		};
	}

	private mapProviderUsage(
		usage: ProviderUsagePayload | undefined
	): CampaignLogGenerationUsage | undefined {
		return usageFromPayload(usage);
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

function campaignLogSystemPrompt(schema: unknown): string {
	return [
		'Generate a French-first DnD campaign log as JSON.',
		'Return only one JSON object. Do not use Markdown, prose wrappers, code fences, comments, or trailing text.',
		'Use only transcript evidence or compact evidence notes supplied by the user. Mark weak evidence as uncertainty. Keep all campaign_log.v1 sections explicit; use empty arrays when a list has no supported evidence. Never use empty strings.',
		'Keep the recap concise and keep each list to the strongest three entries. Every source reference must include a transcriptSegmentId from the transcript.',
		`Your output should be an instance of a JSON object following this schema: ${JSON.stringify(schema)}`
	].join('\n\n');
}

function campaignLogEvidenceSystemPrompt(schema: unknown): string {
	return [
		'Extract compact French-first DnD campaign-log evidence as JSON.',
		'Return only one JSON object. Do not use Markdown, prose wrappers, code fences, comments, or trailing text.',
		'Preserve transcriptSegmentId values exactly. Keep notes short, evidence-backed, and useful for a later campaign_log.v1 reduction. Use uncertainties for weak or ambiguous evidence.',
		'Prefer the strongest events, locations, NPCs, quest changes, rewards, character moments, unresolved questions, and next-session hooks in this batch.',
		`Your output should be an instance of a JSON object following this schema: ${JSON.stringify(schema)}`
	].join('\n\n');
}

function parseStructuredContent(
	content: string,
	providerCorrelationId?: string,
	usage?: CampaignLogGenerationUsage
): unknown {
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
		'provider_message_content_json_parse_failed',
		usage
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
	id?: unknown;
	choices: readonly { message: { content?: unknown } }[];
	usage?: unknown;
}

interface ProviderUsagePayload {
	prompt_tokens?: unknown;
	completion_tokens?: unknown;
	total_tokens?: unknown;
	prompt_tokens_details?: unknown;
}

interface ProviderCampaignLogPayload {
	schemaVersion: 'campaign_log.v1';
	language: string;
	sections: DraftCampaignLogSections;
	uncertainties: readonly DraftCampaignLogUncertainty[];
}

type ProviderCampaignLogEvidenceNote = DraftCampaignLogSectionItem & {
	section: keyof DraftCampaignLogSections;
};

type ProviderCampaignLogEvidenceUncertainty = DraftCampaignLogUncertainty;

interface ProviderCampaignLogEvidencePayload {
	schemaVersion: 'campaign_log_evidence.v1';
	language: string;
	notes: readonly ProviderCampaignLogEvidenceNote[];
	uncertainties: readonly ProviderCampaignLogEvidenceUncertainty[];
}

const CAMPAIGN_LOG_EVIDENCE_SECTIONS = [
	'recap',
	'keyEvents',
	'npcsEncountered',
	'locationsVisited',
	'questUpdates',
	'lootRewards',
	'characterMoments',
	'unresolvedQuestions',
	'nextSessionHooks'
] as const satisfies readonly (keyof DraftCampaignLogSections)[];

const CAMPAIGN_LOG_ITEM_SECTIONS = [
	'keyEvents',
	'npcsEncountered',
	'locationsVisited',
	'questUpdates',
	'lootRewards',
	'characterMoments',
	'unresolvedQuestions',
	'nextSessionHooks'
] as const satisfies readonly Exclude<keyof DraftCampaignLogSections, 'recap'>[];

function compactFinalEvidenceSource(input: Extract<CampaignLogFinalSource, { kind: 'evidence' }>) {
	return {
		kind: 'evidence' as const,
		language: input.language,
		evidenceNotes: selectFinalEvidenceNotes(input.evidenceNotes),
		evidenceUncertainties: input.evidenceUncertainties
			.slice(0, FINAL_EVIDENCE_UNCERTAINTY_CAP)
			.map(compactEvidenceUncertainty)
	};
}

function selectFinalEvidenceNotes(
	notes: readonly ProviderCampaignLogEvidenceNote[]
): readonly ProviderCampaignLogEvidenceNote[] {
	return CAMPAIGN_LOG_EVIDENCE_SECTIONS.flatMap((section) =>
		notes
			.map((note, index) => ({ note, index }))
			.filter(({ note }) => note.section === section)
			.sort((left, right) => {
				const confidenceDifference =
					confidenceWeight(right.note.confidence) - confidenceWeight(left.note.confidence);
				return confidenceDifference === 0 ? left.index - right.index : confidenceDifference;
			})
			.slice(0, FINAL_EVIDENCE_NOTES_PER_SECTION_CAP)
			.map(({ note }) => compactEvidenceNote(note))
	);
}

function compactEvidenceNote(
	note: ProviderCampaignLogEvidenceNote
): ProviderCampaignLogEvidenceNote {
	return {
		section: note.section,
		...(note.title === undefined ? {} : { title: note.title }),
		...(note.name === undefined ? {} : { name: note.name }),
		description: note.description,
		...(note.involvedNames === undefined
			? {}
			: { involvedNames: note.involvedNames.slice(0, FINAL_INVOLVED_NAMES_CAP) }),
		...(note.confidence === undefined ? {} : { confidence: note.confidence }),
		...(note.sourceReferences === undefined
			? {}
			: { sourceReferences: note.sourceReferences.slice(0, FINAL_SOURCE_REFERENCE_CAP) })
	};
}

function compactEvidenceUncertainty(
	uncertainty: ProviderCampaignLogEvidenceUncertainty
): ProviderCampaignLogEvidenceUncertainty {
	return {
		description: uncertainty.description,
		...(uncertainty.confidence === undefined ? {} : { confidence: uncertainty.confidence }),
		...(uncertainty.sourceReferences === undefined
			? {}
			: { sourceReferences: uncertainty.sourceReferences.slice(0, FINAL_SOURCE_REFERENCE_CAP) })
	};
}

function confidenceWeight(confidence: DraftCampaignLogSectionItem['confidence']): number {
	switch (confidence) {
		case 'high':
			return 3;
		case 'medium':
			return 2;
		case 'low':
			return 1;
		default:
			return 0;
	}
}

function validateCampaignLogEvidencePayload(
	payload: ProviderCampaignLogEvidencePayload,
	batch: MistralSmallTranscriptForCampaignLog,
	providerCorrelationId?: string
): void {
	assertMaxArrayItems('notes', payload.notes, 12, providerCorrelationId);
	assertMaxArrayItems('uncertainties', payload.uncertainties, 4, providerCorrelationId);
	const allowedSegmentIds = new Set(batch.segments.map((segment) => segment.segmentId));

	for (const [index, note] of (payload.notes as readonly unknown[]).entries()) {
		assertRecordValue(`notes.${index}`, note, providerCorrelationId);
		assertEvidenceSection(`notes.${index}.section`, note.section, providerCorrelationId);
		assertOptionalNonEmptyString(`notes.${index}.title`, note.title, providerCorrelationId);
		assertOptionalNonEmptyString(`notes.${index}.name`, note.name, providerCorrelationId);
		assertNonEmptyString(`notes.${index}.description`, note.description, providerCorrelationId);
		assertOptionalStringArray(
			`notes.${index}.involvedNames`,
			note.involvedNames,
			providerCorrelationId
		);
		assertOptionalConfidence(`notes.${index}.confidence`, note.confidence, providerCorrelationId);
		validateProviderSourceReferences(
			`notes.${index}.sourceReferences`,
			note.sourceReferences,
			allowedSegmentIds,
			providerCorrelationId
		);
	}

	for (const [index, uncertainty] of (payload.uncertainties as readonly unknown[]).entries()) {
		assertRecordValue(`uncertainties.${index}`, uncertainty, providerCorrelationId);
		assertNonEmptyString(
			`uncertainties.${index}.description`,
			uncertainty.description,
			providerCorrelationId
		);
		assertOptionalConfidence(
			`uncertainties.${index}.confidence`,
			uncertainty.confidence,
			providerCorrelationId
		);
		validateProviderSourceReferences(
			`uncertainties.${index}.sourceReferences`,
			uncertainty.sourceReferences,
			allowedSegmentIds,
			providerCorrelationId
		);
	}
}

function validateCampaignLogSourceReferences(
	source: CampaignLogFinalSource,
	outcome: DraftCampaignLogOutcome,
	providerCorrelationId?: string
): void {
	const allowedSegmentIds =
		source.kind === 'transcript'
			? new Set(source.transcript.segments.map((segment) => segment.segmentId))
			: sourceReferenceIdsFromEvidence(source);

	validateProviderSourceReferences(
		'sections.recap.sourceReferences',
		outcome.sections.recap.sourceReferences,
		allowedSegmentIds,
		providerCorrelationId
	);

	for (const section of CAMPAIGN_LOG_ITEM_SECTIONS) {
		outcome.sections[section].forEach((item, index) => {
			validateProviderSourceReferences(
				`sections.${section}.${index}.sourceReferences`,
				item.sourceReferences,
				allowedSegmentIds,
				providerCorrelationId
			);
		});
	}

	outcome.uncertainties.forEach((uncertainty, index) => {
		validateProviderSourceReferences(
			`uncertainties.${index}.sourceReferences`,
			uncertainty.sourceReferences,
			allowedSegmentIds,
			providerCorrelationId
		);
	});
}

function sourceReferenceIdsFromEvidence(
	source: Extract<CampaignLogFinalSource, { kind: 'evidence' }>
): Set<string> {
	const ids = new Set<string>();
	for (const item of [...source.evidenceNotes, ...source.evidenceUncertainties]) {
		for (const reference of item.sourceReferences ?? []) {
			if (
				typeof reference.transcriptSegmentId === 'string' &&
				reference.transcriptSegmentId !== ''
			) {
				ids.add(reference.transcriptSegmentId);
			}
		}
	}
	return ids;
}

function assertMaxArrayItems(
	fieldName: string,
	value: readonly unknown[],
	maxItems: number,
	providerCorrelationId?: string
): void {
	if (value.length > maxItems) {
		throwInvalidStructuredOutput(providerCorrelationId, fieldName);
	}
}

function assertRecordValue(
	fieldName: string,
	value: unknown,
	providerCorrelationId?: string
): asserts value is Record<string, unknown> {
	if (!isRecord(value)) {
		throwInvalidStructuredOutput(providerCorrelationId, fieldName);
	}
}

function assertEvidenceSection(
	fieldName: string,
	value: unknown,
	providerCorrelationId?: string
): asserts value is keyof DraftCampaignLogSections {
	if (
		typeof value !== 'string' ||
		!CAMPAIGN_LOG_EVIDENCE_SECTIONS.includes(value as keyof DraftCampaignLogSections)
	) {
		throwInvalidStructuredOutput(providerCorrelationId, fieldName);
	}
}

function assertNonEmptyString(
	fieldName: string,
	value: unknown,
	providerCorrelationId?: string
): asserts value is string {
	if (typeof value !== 'string' || value.trim() === '') {
		throwInvalidStructuredOutput(providerCorrelationId, fieldName);
	}
}

function assertOptionalNonEmptyString(
	fieldName: string,
	value: unknown,
	providerCorrelationId?: string
): void {
	if (value !== undefined) {
		assertNonEmptyString(fieldName, value, providerCorrelationId);
	}
}

function assertOptionalStringArray(
	fieldName: string,
	value: unknown,
	providerCorrelationId?: string
): void {
	if (value === undefined) {
		return;
	}
	if (!Array.isArray(value)) {
		throwInvalidStructuredOutput(providerCorrelationId, fieldName);
	}
	for (const [index, item] of value.entries()) {
		assertNonEmptyString(`${fieldName}.${index}`, item, providerCorrelationId);
	}
}

function assertOptionalConfidence(
	fieldName: string,
	value: unknown,
	providerCorrelationId?: string
): void {
	if (value !== undefined && value !== 'low' && value !== 'medium' && value !== 'high') {
		throwInvalidStructuredOutput(providerCorrelationId, fieldName);
	}
}

function validateProviderSourceReferences(
	fieldName: string,
	value: unknown,
	allowedSegmentIds: ReadonlySet<string>,
	providerCorrelationId?: string
): void {
	if (value === undefined) {
		return;
	}
	if (!Array.isArray(value)) {
		throwInvalidStructuredOutput(providerCorrelationId, fieldName);
	}

	for (const [index, reference] of value.entries()) {
		assertRecordValue(`${fieldName}.${index}`, reference, providerCorrelationId);
		const segmentId = reference.transcriptSegmentId;
		if (
			typeof segmentId !== 'string' ||
			segmentId.trim() === '' ||
			!allowedSegmentIds.has(segmentId)
		) {
			throwInvalidStructuredOutput(
				providerCorrelationId,
				`${fieldName}.${index}.transcriptSegmentId`
			);
		}
		assertOptionalNumber(
			`${fieldName}.${index}.startOffsetSeconds`,
			reference.startOffsetSeconds,
			providerCorrelationId
		);
		assertOptionalNumber(
			`${fieldName}.${index}.endOffsetSeconds`,
			reference.endOffsetSeconds,
			providerCorrelationId
		);
		if (
			typeof reference.startOffsetSeconds === 'number' &&
			typeof reference.endOffsetSeconds === 'number' &&
			reference.endOffsetSeconds < reference.startOffsetSeconds
		) {
			throwInvalidStructuredOutput(providerCorrelationId, `${fieldName}.${index}.endOffsetSeconds`);
		}
	}
}

function assertOptionalNumber(
	fieldName: string,
	value: unknown,
	providerCorrelationId?: string
): void {
	if (value !== undefined && (typeof value !== 'number' || !Number.isFinite(value) || value < 0)) {
		throwInvalidStructuredOutput(providerCorrelationId, fieldName);
	}
}

function throwInvalidStructuredOutput(
	providerCorrelationId: string | undefined,
	validationDetail: string
): never {
	throw new MistralSmallCampaignLogProviderResponseError(providerCorrelationId, validationDetail);
}

function providerAttemptIdFor(
	request: CampaignLogGenerationProviderRequest,
	purpose: string,
	attemptNumber: number
) {
	return processingAttemptId(`${String(request.attemptId)}-${purpose}-${attemptNumber}`);
}

function estimateRequestInputTokens(requestBody: unknown): number {
	return Math.ceil(JSON.stringify(requestBody).length / 4);
}

function splitTranscriptIntoBatches(
	transcript: MistralSmallTranscriptForCampaignLog,
	characterCap: number
): readonly MistralSmallTranscriptForCampaignLog[] {
	const safeCharacterCap = Math.max(1, Math.floor(characterCap));
	const batches: MistralSmallTranscriptForCampaignLog[] = [];
	let current: MistralSmallTranscriptSegment[] = [];
	let currentCharacters = transcript.language.length;

	for (const segment of transcript.segments) {
		const segmentCharacters = transcriptSegmentPromptCharacterCount(segment);
		if (current.length > 0 && currentCharacters + segmentCharacters > safeCharacterCap) {
			batches.push({ language: transcript.language, segments: current });
			current = [];
			currentCharacters = transcript.language.length;
		}

		current.push(segment);
		currentCharacters += segmentCharacters;
	}

	if (current.length > 0) {
		batches.push({ language: transcript.language, segments: current });
	}

	return batches;
}

function transcriptSegmentPromptCharacterCount(segment: MistralSmallTranscriptSegment): number {
	return JSON.stringify(toTranscriptPromptSegment(segment)).length;
}

function toTranscriptPromptSegment(segment: MistralSmallTranscriptSegment) {
	return {
		id: segment.segmentId,
		startOffsetSeconds: segment.startOffsetSeconds,
		endOffsetSeconds: segment.endOffsetSeconds,
		speakerLabel: segment.speakerLabel?.label,
		text: segment.text
	};
}

function usageFromPayload(
	usage: ProviderUsagePayload | undefined
): CampaignLogGenerationUsage | undefined {
	const inputTokens = isNonNegativeInteger(usage?.prompt_tokens) ? usage.prompt_tokens : undefined;
	const promptTokenDetails = isRecord(usage?.prompt_tokens_details)
		? usage.prompt_tokens_details
		: undefined;
	const cachedInputTokens = isNonNegativeInteger(promptTokenDetails?.cached_tokens)
		? promptTokenDetails.cached_tokens
		: undefined;
	const outputTokens = isNonNegativeInteger(usage?.completion_tokens)
		? usage.completion_tokens
		: undefined;
	const totalTokens = isNonNegativeInteger(usage?.total_tokens) ? usage.total_tokens : undefined;
	if (
		inputTokens === undefined &&
		cachedInputTokens === undefined &&
		outputTokens === undefined &&
		totalTokens === undefined
	) {
		return undefined;
	}

	return {
		...(inputTokens === undefined ? {} : { inputTokens }),
		...(cachedInputTokens === undefined ? {} : { cachedInputTokens }),
		...(outputTokens === undefined ? {} : { outputTokens }),
		...(totalTokens === undefined ? {} : { totalTokens })
	};
}

function createCumulativeTokenCostAllocator(input: {
	inputPricePerMillionTokensEur: number;
	outputPricePerMillionTokensEur: number;
	cachedInputPriceMultiplier: number;
}) {
	let cumulativeUncachedInputTokens = 0;
	let cumulativeCachedInputTokens = 0;
	let cumulativeOutputTokens = 0;
	let allocatedCostMinorUnits = 0;

	return (
		usage: CampaignLogGenerationUsage | undefined
	): CampaignLogGenerationUsage | undefined => {
		if (
			usage?.inputTokens === undefined ||
			usage.outputTokens === undefined ||
			(usage.cachedInputTokens !== undefined && usage.cachedInputTokens > usage.inputTokens)
		) {
			return usage;
		}
		const cachedInputTokens = usage.cachedInputTokens ?? 0;
		cumulativeUncachedInputTokens += usage.inputTokens - cachedInputTokens;
		cumulativeCachedInputTokens += cachedInputTokens;
		cumulativeOutputTokens += usage.outputTokens;
		const cumulativeCostMinorUnits = estimateCostMinorUnits({
			inputTokens: cumulativeUncachedInputTokens,
			cachedInputTokens: cumulativeCachedInputTokens,
			outputTokens: cumulativeOutputTokens,
			inputPricePerMillionTokensEur: input.inputPricePerMillionTokensEur,
			outputPricePerMillionTokensEur: input.outputPricePerMillionTokensEur,
			cachedInputPriceMultiplier: input.cachedInputPriceMultiplier
		});
		const estimatedCostMinorUnits = cumulativeCostMinorUnits - allocatedCostMinorUnits;
		allocatedCostMinorUnits = cumulativeCostMinorUnits;
		return {
			...usage,
			estimatedCostMinorUnits,
			currency: 'EUR'
		};
	};
}

function isNonNegativeInteger(value: unknown): value is number {
	return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function estimateCostMinorUnits(input: {
	inputTokens: number;
	cachedInputTokens?: number;
	outputTokens: number;
	inputPricePerMillionTokensEur: number;
	outputPricePerMillionTokensEur: number;
	cachedInputPriceMultiplier?: number;
}): number {
	return Math.ceil(estimateCostEur(input) * 100);
}

function estimateCostEur(input: {
	inputTokens: number;
	cachedInputTokens?: number;
	outputTokens: number;
	inputPricePerMillionTokensEur: number;
	outputPricePerMillionTokensEur: number;
	cachedInputPriceMultiplier?: number;
}): number {
	const cachedInputTokens = input.cachedInputTokens ?? 0;
	return (
		(input.inputTokens / 1_000_000) * input.inputPricePerMillionTokensEur +
		(cachedInputTokens / 1_000_000) *
			input.inputPricePerMillionTokensEur *
			(input.cachedInputPriceMultiplier ?? 1) +
		(input.outputTokens / 1_000_000) * input.outputPricePerMillionTokensEur
	);
}

function failureFromError(error: unknown): {
	failureClass: string;
	failureReason: string;
	providerCorrelationId?: string;
	usage?: CampaignLogGenerationUsage;
} {
	if (error instanceof MistralSmallCampaignLogProviderResponseError) {
		return {
			failureClass: FAILURE_INVALID_STRUCTURED_OUTPUT,
			failureReason:
				error.validationDetail === undefined
					? 'Provider response did not validate against campaign_log.v1.'
					: `Provider response did not validate against campaign_log.v1: ${error.validationDetail}.`,
			providerCorrelationId: error.providerCorrelationId,
			usage: error.usage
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
	if (!isRecord(input) || !Array.isArray(input.choices)) {
		return false;
	}
	const firstChoice = input.choices[0];
	return isRecord(firstChoice) && isRecord(firstChoice.message);
}

function isProviderUsagePayload(input: unknown): input is ProviderUsagePayload {
	return isRecord(input);
}

function providerCorrelationIdFromChatResponse(input: unknown): string | undefined {
	if (!isRecord(input) || typeof input.id !== 'string') {
		return undefined;
	}
	const normalized = input.id.trim();
	return normalized.length === 0 ? undefined : normalized;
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

function isProviderCampaignLogEvidencePayload(
	input: unknown
): input is ProviderCampaignLogEvidencePayload {
	return (
		isRecord(input) &&
		input.schemaVersion === 'campaign_log_evidence.v1' &&
		typeof input.language === 'string' &&
		Array.isArray(input.notes) &&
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
			involvedNames: {
				type: 'array',
				maxItems: FINAL_INVOLVED_NAMES_CAP,
				items: nonEmptyStringSchema
			},
			confidence: confidenceSchema,
			sourceReferences: {
				type: 'array',
				maxItems: FINAL_SOURCE_REFERENCE_CAP,
				items: sourceReferenceSchema
			}
		}
	};
	const uncertaintySchema = {
		type: 'object',
		additionalProperties: false,
		required: ['description'],
		properties: {
			description: nonEmptyStringSchema,
			confidence: confidenceSchema,
			sourceReferences: {
				type: 'array',
				maxItems: FINAL_SOURCE_REFERENCE_CAP,
				items: sourceReferenceSchema
			}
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
			sourceReferences: {
				type: 'array',
				maxItems: FINAL_SOURCE_REFERENCE_CAP,
				items: sourceReferenceSchema
			}
		}
	};
	const sectionListSchema = {
		type: 'array',
		maxItems: FINAL_SECTION_ITEM_CAP,
		items: itemSchema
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
					keyEvents: sectionListSchema,
					npcsEncountered: sectionListSchema,
					locationsVisited: sectionListSchema,
					questUpdates: sectionListSchema,
					lootRewards: sectionListSchema,
					characterMoments: sectionListSchema,
					unresolvedQuestions: sectionListSchema,
					nextSessionHooks: sectionListSchema
				}
			},
			uncertainties: {
				type: 'array',
				maxItems: FINAL_UNCERTAINTY_CAP,
				items: uncertaintySchema
			}
		}
	};
}

function campaignLogEvidenceJsonSchema() {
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
	const evidenceNoteSchema = {
		type: 'object',
		additionalProperties: false,
		required: ['section', 'description'],
		properties: {
			section: {
				type: 'string',
				enum: [
					'recap',
					'keyEvents',
					'npcsEncountered',
					'locationsVisited',
					'questUpdates',
					'lootRewards',
					'characterMoments',
					'unresolvedQuestions',
					'nextSessionHooks'
				]
			},
			title: nonEmptyStringSchema,
			name: nonEmptyStringSchema,
			description: nonEmptyStringSchema,
			involvedNames: { type: 'array', items: nonEmptyStringSchema },
			confidence: confidenceSchema,
			sourceReferences: { type: 'array', items: sourceReferenceSchema }
		}
	};
	const uncertaintySchema = {
		type: 'object',
		additionalProperties: false,
		required: ['description'],
		properties: {
			description: nonEmptyStringSchema,
			confidence: confidenceSchema,
			sourceReferences: { type: 'array', items: sourceReferenceSchema }
		}
	};

	return {
		type: 'object',
		additionalProperties: false,
		required: ['schemaVersion', 'language', 'notes', 'uncertainties'],
		properties: {
			schemaVersion: { const: 'campaign_log_evidence.v1' },
			language: nonEmptyStringSchema,
			notes: { type: 'array', maxItems: 12, items: evidenceNoteSchema },
			uncertainties: { type: 'array', maxItems: 4, items: uncertaintySchema }
		}
	};
}

function sleep(delayMs: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, delayMs));
}
