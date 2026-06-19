import { describe, expect, it } from 'vitest';

import {
	campaignId,
	campaignLogDraftReferenceId,
	campaignSessionId,
	processingAttemptId,
	processingJobId,
	transcriptDraftReferenceId
} from '$lib/modules/session-processing/core/domain/value-objects';
import type {
	CampaignLogGenerationAttemptRepository,
	CampaignLogGenerationProviderRequest,
	PersistedCampaignLogGenerationAttempt,
	RecordCampaignLogGenerationAttemptRequest
} from '$lib/modules/session-processing/core/spi';
import {
	MistralSmallCampaignLogCostCapError,
	MistralSmallCampaignLogGenerationAdapter,
	MistralSmallCampaignLogProviderRequestError,
	MistralSmallCampaignLogProviderResponseError,
	type MistralSmallCampaignLogFetch,
	type MistralSmallTranscriptReader
} from '$lib/server/modules/session-processing/infra/mistral-small-campaign-log-generation';

describe('US020 Mistral Small campaign-log generation adapter', () => {
	it('requests custom structured output, normalizes campaign_log.v1, and records redacted usage', async () => {
		const repository = new InMemoryCampaignLogAttemptRepository();
		let capturedBody: unknown;
		const fetch: MistralSmallCampaignLogFetch = async (_url, init) => {
			capturedBody = JSON.parse(String(init.body));
			return jsonResponse(providerCampaignLogPayload(), {
				usage: { prompt_tokens: 800, completion_tokens: 300, total_tokens: 1100 },
				headers: { 'x-request-id': 'mistral-summary-correlation-001' }
			});
		};
		const adapter = createAdapter({ repository, fetch });

		const outcome = await adapter.generateCampaignLog(providerRequest());

		expect(outcome).toMatchObject({
			campaignLogReferenceId: campaignLogDraftReferenceId(
				'campaign-log-draft-processing-attempt-001'
			),
			sourceTranscriptReferenceId: transcriptDraftReferenceId('transcript-draft-001'),
			schemaVersion: 'campaign_log.v1',
			language: 'fr',
			sections: {
				recap: expect.objectContaining({
					description: 'La compagnie traverse le vieux pont avant la nuit.',
					confidence: 'high',
					sourceReferences: [{ transcriptSegmentId: 'segment-001' }]
				}),
				keyEvents: [expect.objectContaining({ title: 'Le pont ancien' })],
				npcsEncountered: [],
				locationsVisited: [expect.objectContaining({ name: 'Vieux pont' })],
				questUpdates: [],
				lootRewards: [],
				characterMoments: [],
				unresolvedQuestions: [expect.objectContaining({ confidence: 'low' })],
				nextSessionHooks: [expect.objectContaining({ title: 'Explorer la chapelle' })]
			}
		});

		expect(capturedBody).toMatchObject({
			model: 'mistral-small-2603',
			max_tokens: 12000,
			temperature: 0,
			response_format: {
				type: 'json_schema',
				json_schema: expect.objectContaining({
					name: 'campaign_log_v1',
					strict: true,
					schema: expect.objectContaining({
						required: expect.arrayContaining(['schemaVersion', 'language', 'sections'])
					})
				})
			}
		});
		const responseSchema = structuredOutputSchema(capturedBody);
		const sourceReferenceSchema =
			responseSchema.properties.sections.properties.recap.properties.sourceReferences.items;
		expect(sourceReferenceSchema).toMatchObject({
			required: ['transcriptSegmentId'],
			properties: {
				transcriptSegmentId: { type: 'string', minLength: 1 }
			}
		});
		expect(JSON.stringify(capturedBody)).toContain('Donjons et Dragons');
		expect(repository.attempts).toStrictEqual([
			expect.objectContaining({
				status: 'completed',
				attemptNumber: 1,
				providerName: 'mistral',
				providerModel: 'mistral-small-2603',
				providerCorrelationId: 'mistral-summary-correlation-001',
				usage: {
					inputTokens: 800,
					outputTokens: 300,
					estimatedCostMinorUnits: 1,
					currency: 'EUR'
				}
			})
		]);

		const operationalMetadata = JSON.stringify(repository.attempts);
		expect(operationalMetadata).not.toContain('La compagnie traverse');
		expect(operationalMetadata).not.toContain('Le groupe entre dans la forêt');
		expect(operationalMetadata).not.toContain('test-api-key');
	});

	it('repairs one invalid structured response before returning a valid campaign log', async () => {
		const repository = new InMemoryCampaignLogAttemptRepository();
		let calls = 0;
		const fetch: MistralSmallCampaignLogFetch = async () => {
			calls += 1;
			if (calls === 1) {
				return jsonResponse(
					{
						...providerCampaignLogPayload(),
						sections: {
							...providerCampaignLogPayload().sections,
							nextSessionHooks: undefined
						}
					},
					{ usage: { prompt_tokens: 600, completion_tokens: 100, total_tokens: 700 } }
				);
			}

			return jsonResponse(providerCampaignLogPayload(), {
				usage: { prompt_tokens: 650, completion_tokens: 180, total_tokens: 830 },
				headers: { 'x-correlation-id': 'mistral-summary-correlation-002' }
			});
		};
		const adapter = createAdapter({ repository, fetch });

		const outcome = await adapter.generateCampaignLog(providerRequest());

		expect(outcome.sections.nextSessionHooks).toHaveLength(1);
		expect(calls).toBe(2);
		expect(repository.attempts).toStrictEqual([
			expect.objectContaining({
				status: 'failed',
				attemptNumber: 1,
				failureClass: 'invalid_structured_output'
			}),
			expect.objectContaining({
				status: 'completed',
				attemptNumber: 2,
				providerCorrelationId: 'mistral-summary-correlation-002'
			})
		]);
	});

	it('accepts object-form structured content from the provider transport', async () => {
		const adapter = createAdapter({
			fetch: async () => jsonResponseWithContent(providerCampaignLogPayload())
		});

		const outcome = await adapter.generateCampaignLog(providerRequest());

		expect(outcome.schemaVersion).toBe('campaign_log.v1');
		expect(outcome.sections.keyEvents).toHaveLength(1);
	});

	it('extracts a JSON object when structured content is wrapped in text', async () => {
		const adapter = createAdapter({
			fetch: async () =>
				jsonResponseWithContent(
					`Voici le journal structure:\n\n\`\`\`json\n${JSON.stringify(providerCampaignLogPayload())}\n\`\`\``
				)
		});

		const outcome = await adapter.generateCampaignLog(providerRequest());

		expect(outcome.schemaVersion).toBe('campaign_log.v1');
		expect(outcome.sections.nextSessionHooks).toHaveLength(1);
	});

	it('fails before provider submission when estimated token spend exceeds the cap', async () => {
		let submitted = false;
		const adapter = createAdapter({
			spendCapEur: 0.00001,
			transcriptReader: {
				readTranscriptForCampaignLog: async () => ({
					language: 'fr',
					segments: [
						{
							segmentId: 'segment-large',
							text: 'texte '.repeat(20_000),
							startOffsetSeconds: 0,
							endOffsetSeconds: 900
						}
					]
				})
			},
			fetch: async () => {
				submitted = true;
				return jsonResponse(providerCampaignLogPayload());
			}
		});

		await expect(adapter.generateCampaignLog(providerRequest())).rejects.toBeInstanceOf(
			MistralSmallCampaignLogCostCapError
		);
		expect(submitted).toBe(false);
	});

	it('records redacted provider failures', async () => {
		const repository = new InMemoryCampaignLogAttemptRepository();
		const adapter = createAdapter({
			repository,
			fetch: async () =>
				new Response(
					JSON.stringify({
						error: 'provider body may contain generated or diagnostic content'
					}),
					{
						status: 500,
						headers: { 'x-request-id': 'mistral-summary-correlation-500' }
					}
				)
		});

		await expect(adapter.generateCampaignLog(providerRequest())).rejects.toBeInstanceOf(
			MistralSmallCampaignLogProviderRequestError
		);
		expect(repository.attempts).toStrictEqual([
			expect.objectContaining({
				status: 'failed',
				failureClass: 'provider_http_500',
				providerCorrelationId: 'mistral-summary-correlation-500'
			})
		]);
		expect(JSON.stringify(repository.attempts)).not.toContain('provider body');
	});

	it('rejects exhausted invalid structured responses', async () => {
		const adapter = createAdapter({
			maxRepairAttempts: 0,
			fetch: async () =>
				jsonResponse({
					...providerCampaignLogPayload(),
					sections: {
						...providerCampaignLogPayload().sections,
						recap: { description: '   ' }
					}
				})
		});

		await expect(adapter.generateCampaignLog(providerRequest())).rejects.toBeInstanceOf(
			MistralSmallCampaignLogProviderResponseError
		);
	});

	it('records redacted field-level validation detail for invalid structured responses', async () => {
		const repository = new InMemoryCampaignLogAttemptRepository();
		const adapter = createAdapter({
			repository,
			maxRepairAttempts: 0,
			fetch: async () =>
				jsonResponse({
					...providerCampaignLogPayload(),
					sections: {
						...providerCampaignLogPayload().sections,
						recap: {
							description: 'La compagnie traverse le vieux pont.',
							sourceReferences: [{}]
						}
					}
				})
		});

		await expect(adapter.generateCampaignLog(providerRequest())).rejects.toBeInstanceOf(
			MistralSmallCampaignLogProviderResponseError
		);
		expect(repository.attempts).toStrictEqual([
			expect.objectContaining({
				status: 'failed',
				failureClass: 'invalid_structured_output',
				failureReason: expect.stringContaining('sections.recap.sourceReferences.0')
			})
		]);
		expect(JSON.stringify(repository.attempts)).not.toContain('La compagnie traverse');
	});

	it('records redacted parser failure categories without provider content', async () => {
		const repository = new InMemoryCampaignLogAttemptRepository();
		const adapter = createAdapter({
			repository,
			maxRepairAttempts: 0,
			fetch: async () => jsonResponseWithContent('not-json-provider-content')
		});

		await expect(adapter.generateCampaignLog(providerRequest())).rejects.toBeInstanceOf(
			MistralSmallCampaignLogProviderResponseError
		);
		expect(repository.attempts).toStrictEqual([
			expect.objectContaining({
				status: 'failed',
				failureClass: 'invalid_structured_output',
				failureReason: expect.stringContaining('provider_message_content_json_parse_failed')
			})
		]);
		expect(JSON.stringify(repository.attempts)).not.toContain('not-json-provider-content');
	});
});

function createAdapter(options: {
	repository?: CampaignLogGenerationAttemptRepository;
	transcriptReader?: MistralSmallTranscriptReader;
	fetch?: MistralSmallCampaignLogFetch;
	spendCapEur?: number;
	maxRepairAttempts?: number;
}): MistralSmallCampaignLogGenerationAdapter {
	return new MistralSmallCampaignLogGenerationAdapter({
		apiKey: 'test-api-key',
		model: 'mistral-small-2603',
		outputTokenCap: 12000,
		inputPricePerMillionTokensEur: 0.15,
		outputPricePerMillionTokensEur: 0.6,
		spendCapEur: options.spendCapEur ?? 2,
		attemptRepository: options.repository ?? new InMemoryCampaignLogAttemptRepository(),
		transcriptReader: options.transcriptReader ?? transcriptReader(),
		fetch: options.fetch ?? (async () => jsonResponse(providerCampaignLogPayload())),
		now: () => '2026-06-18T20:00:00.000Z',
		createCampaignLogReferenceId: () => 'campaign-log-draft-processing-attempt-001',
		maxRepairAttempts: options.maxRepairAttempts
	});
}

function providerRequest(): CampaignLogGenerationProviderRequest {
	return {
		jobId: processingJobId('processing-job-001'),
		attemptId: processingAttemptId('processing-attempt-001'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		attemptKind: 'initial',
		transcript: {
			transcriptReferenceId: transcriptDraftReferenceId('transcript-draft-001'),
			language: 'fr'
		},
		vocabularyContext: {
			primaryLanguage: 'fr',
			preferredVocabulary: [{ text: 'Barovie' }, { text: 'Donjons et Dragons' }]
		}
	};
}

function transcriptReader(): MistralSmallTranscriptReader {
	return {
		readTranscriptForCampaignLog: async () => ({
			language: 'fr',
			segments: [
				{
					segmentId: 'segment-001',
					text: 'La compagnie traverse le vieux pont avant la nuit.',
					startOffsetSeconds: 4,
					endOffsetSeconds: 11,
					speakerLabel: { kind: 'placeholder', label: 'Speaker 1' }
				},
				{
					segmentId: 'segment-002',
					text: 'Le groupe entre dans la forêt en cherchant la chapelle.',
					startOffsetSeconds: 20,
					endOffsetSeconds: 27
				}
			]
		})
	};
}

function providerCampaignLogPayload() {
	return {
		schemaVersion: 'campaign_log.v1',
		language: 'fr',
		sections: {
			recap: {
				description: 'La compagnie traverse le vieux pont avant la nuit.',
				confidence: 'high',
				sourceReferences: [{ transcriptSegmentId: 'segment-001' }]
			},
			keyEvents: [
				{
					title: 'Le pont ancien',
					description: 'La compagnie traverse le vieux pont.',
					confidence: 'high',
					sourceReferences: [{ transcriptSegmentId: 'segment-001' }]
				}
			],
			npcsEncountered: [],
			locationsVisited: [
				{
					name: 'Vieux pont',
					description: 'Un passage important avant la forêt.',
					confidence: 'medium',
					sourceReferences: [{ transcriptSegmentId: 'segment-001' }]
				}
			],
			questUpdates: [],
			lootRewards: [],
			characterMoments: [],
			unresolvedQuestions: [
				{
					title: 'Chapelle',
					description: 'La destination exacte dans la forêt reste incertaine.',
					confidence: 'low',
					sourceReferences: [{ transcriptSegmentId: 'segment-002' }]
				}
			],
			nextSessionHooks: [
				{
					title: 'Explorer la chapelle',
					description: 'Le groupe peut continuer vers la chapelle.',
					confidence: 'medium',
					sourceReferences: [{ transcriptSegmentId: 'segment-002' }]
				}
			]
		},
		uncertainties: []
	};
}

function jsonResponse(
	payload: unknown,
	options: {
		usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
		headers?: Record<string, string>;
	} = {}
): Response {
	return new Response(
		JSON.stringify({
			id: 'chatcmpl-test',
			choices: [{ message: { content: JSON.stringify(payload) } }],
			usage: options.usage
		}),
		{
			status: 200,
			headers: options.headers
		}
	);
}

function jsonResponseWithContent(
	content: unknown,
	options: {
		usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
		headers?: Record<string, string>;
	} = {}
): Response {
	return new Response(
		JSON.stringify({
			id: 'chatcmpl-test',
			choices: [{ message: { content } }],
			usage: options.usage
		}),
		{
			status: 200,
			headers: options.headers
		}
	);
}

function structuredOutputSchema(body: unknown) {
	if (!isRecord(body)) {
		throw new Error('expected request body object');
	}
	const responseFormat = body.response_format;
	if (!isRecord(responseFormat)) {
		throw new Error('expected response_format object');
	}
	const jsonSchema = responseFormat.json_schema;
	if (!isRecord(jsonSchema)) {
		throw new Error('expected json_schema object');
	}
	const schema = jsonSchema.schema;
	if (!isRecord(schema)) {
		throw new Error('expected structured output schema object');
	}
	return schema as {
		properties: {
			sections: {
				properties: {
					recap: {
						properties: {
							sourceReferences: {
								items: unknown;
							};
						};
					};
				};
			};
		};
	};
}

function isRecord(input: unknown): input is Record<string, unknown> {
	return typeof input === 'object' && input !== null;
}

class InMemoryCampaignLogAttemptRepository implements CampaignLogGenerationAttemptRepository {
	readonly attempts: RecordCampaignLogGenerationAttemptRequest[] = [];

	async recordCampaignLogGenerationAttempt(
		input: RecordCampaignLogGenerationAttemptRequest
	): Promise<void> {
		this.attempts.push(input);
	}

	async listCampaignLogGenerationAttempts(): Promise<
		readonly PersistedCampaignLogGenerationAttempt[]
	> {
		return [];
	}
}
