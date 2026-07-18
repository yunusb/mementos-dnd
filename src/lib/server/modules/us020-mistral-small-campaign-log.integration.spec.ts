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
		expect(JSON.stringify(capturedBody)).toContain(
			'Your output should be an instance of a JSON object following this schema'
		);
		expect(JSON.stringify(capturedBody)).toContain('Return only one JSON object');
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
					totalTokens: 1100,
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

	it('preserves partial provider usage and body correlation without inventing missing values', async () => {
		const repository = new InMemoryCampaignLogAttemptRepository();
		const adapter = createAdapter({
			repository,
			fetch: async () =>
				jsonResponse(providerCampaignLogPayload(), {
					usage: { prompt_tokens: 37, total_tokens: 61 }
				})
		});

		await adapter.generateCampaignLog(providerRequest());

		expect(repository.attempts).toStrictEqual([
			expect.objectContaining({
				status: 'completed',
				providerCorrelationId: 'chatcmpl-test',
				usage: {
					inputTokens: 37,
					totalTokens: 61
				}
			})
		]);
	});

	it('preserves every valid usage field when a sibling provider field is malformed', async () => {
		const repository = new InMemoryCampaignLogAttemptRepository();
		const adapter = createAdapter({
			repository,
			fetch: async () =>
				new Response(
					JSON.stringify({
						id: 'chatcmpl-partial-malformed-usage',
						choices: [{ message: { content: JSON.stringify(providerCampaignLogPayload()) } }],
						usage: {
							prompt_tokens: 37,
							completion_tokens: 'not-a-provider-number',
							total_tokens: 61
						}
					}),
					{ status: 200 }
				)
		});

		await adapter.generateCampaignLog(providerRequest());

		expect(repository.attempts[0]).toEqual(
			expect.objectContaining({
				providerCorrelationId: 'chatcmpl-partial-malformed-usage',
				usage: {
					inputTokens: 37,
					totalTokens: 61
				}
			})
		);
	});

	it('preserves paid usage and correlation when the provider choices shape is malformed', async () => {
		const repository = new InMemoryCampaignLogAttemptRepository();
		const adapter = createAdapter({
			repository,
			maxRepairAttempts: 0,
			fetch: async () =>
				new Response(
					JSON.stringify({
						id: 'chatcmpl-malformed-choices',
						choices: [{}],
						usage: { prompt_tokens: 300, completion_tokens: 50, total_tokens: 350 }
					}),
					{ status: 200 }
				)
		});

		await expect(adapter.generateCampaignLog(providerRequest())).rejects.toBeInstanceOf(
			MistralSmallCampaignLogProviderResponseError
		);
		expect(repository.attempts[0]).toEqual(
			expect.objectContaining({
				status: 'failed',
				providerCorrelationId: 'chatcmpl-malformed-choices',
				usage: {
					inputTokens: 300,
					outputTokens: 50,
					totalTokens: 350,
					estimatedCostMinorUnits: 1,
					currency: 'EUR'
				}
			})
		);
	});

	it('maps provider-reported cached input tokens into the configured cost estimate', async () => {
		const repository = new InMemoryCampaignLogAttemptRepository();
		const adapter = createAdapter({
			repository,
			fetch: async () =>
				jsonResponse(providerCampaignLogPayload(), {
					usage: {
						prompt_tokens: 100_000,
						completion_tokens: 10_000,
						total_tokens: 110_000,
						prompt_tokens_details: { cached_tokens: 90_000 }
					}
				})
		});

		await adapter.generateCampaignLog(providerRequest());

		expect(repository.attempts[0]?.usage).toStrictEqual({
			inputTokens: 100_000,
			cachedInputTokens: 90_000,
			outputTokens: 10_000,
			totalTokens: 110_000,
			estimatedCostMinorUnits: 1,
			currency: 'EUR'
		});
	});

	it('retains reported token usage for an invalid paid structured response', async () => {
		const repository = new InMemoryCampaignLogAttemptRepository();
		const adapter = createAdapter({
			repository,
			maxRepairAttempts: 0,
			fetch: async () =>
				jsonResponse(
					{
						...providerCampaignLogPayload(),
						sections: {
							...providerCampaignLogPayload().sections,
							recap: { description: '   ' }
						}
					},
					{
						usage: { prompt_tokens: 600, completion_tokens: 100, total_tokens: 700 },
						headers: { 'x-request-id': 'mistral-summary-invalid-paid' }
					}
				)
		});

		await expect(adapter.generateCampaignLog(providerRequest())).rejects.toBeInstanceOf(
			MistralSmallCampaignLogProviderResponseError
		);
		expect(repository.attempts).toStrictEqual([
			expect.objectContaining({
				status: 'failed',
				providerCorrelationId: 'mistral-summary-invalid-paid',
				usage: {
					inputTokens: 600,
					outputTokens: 100,
					totalTokens: 700,
					estimatedCostMinorUnits: 1,
					currency: 'EUR'
				}
			})
		]);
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

	it('stages long transcripts through compact evidence requests before final campaign-log generation', async () => {
		const capturedBodies: unknown[] = [];
		const repository = new InMemoryCampaignLogAttemptRepository();
		const fetch: MistralSmallCampaignLogFetch = async (_url, init) => {
			const body = JSON.parse(String(init.body));
			capturedBodies.push(body);
			const schemaName = structuredOutputSchemaName(body);
			if (schemaName === 'campaign_log_evidence_v1') {
				const prompt = userJsonContent(body);
				return jsonResponse(evidencePayloadForSegment(firstTranscriptSegmentId(prompt)), {
					usage: { prompt_tokens: 500, completion_tokens: 120, total_tokens: 620 }
				});
			}

			return jsonResponse(
				providerCampaignLogPayload({
					firstSegmentId: 'segment-long-1',
					secondSegmentId: 'segment-long-2'
				}),
				{
					usage: { prompt_tokens: 700, completion_tokens: 200, total_tokens: 900 }
				}
			);
		};
		const adapter = createAdapter({
			repository,
			fetch,
			transcriptBatchCharacterCap: 700,
			transcriptReader: {
				readTranscriptForCampaignLog: async () => ({
					language: 'fr',
					segments: Array.from({ length: 5 }, (_, index) => ({
						segmentId: `segment-long-${index + 1}`,
						text: `LONG_TRANSCRIPT_MARKER_${index + 1} ${'texte de session '.repeat(30)}`,
						startOffsetSeconds: index * 60,
						endOffsetSeconds: index * 60 + 45
					}))
				})
			}
		});

		const outcome = await adapter.generateCampaignLog(providerRequest());

		expect(outcome.schemaVersion).toBe('campaign_log.v1');
		expect(capturedBodies.map(structuredOutputSchemaName)).toStrictEqual([
			'campaign_log_evidence_v1',
			'campaign_log_evidence_v1',
			'campaign_log_evidence_v1',
			'campaign_log_evidence_v1',
			'campaign_log_evidence_v1',
			'campaign_log_v1'
		]);
		const finalBody = capturedBodies.at(-1);
		expect(JSON.stringify(finalBody)).toContain('evidenceNotes');
		expect(JSON.stringify(finalBody)).not.toContain('LONG_TRANSCRIPT_MARKER');
		const evidenceSchema = structuredOutputSchema(capturedBodies[0]);
		expect(evidenceSchema.properties.notes.maxItems).toBe(12);
		expect(
			repository.attempts.reduce(
				(sum, attempt) => sum + (attempt.usage?.estimatedCostMinorUnits ?? 0),
				0
			)
		).toBe(1);
	});

	it('bounds final campaign-log output and prunes staged evidence before final reduction', async () => {
		const capturedBodies: unknown[] = [];
		let evidenceCall = 0;
		const fetch: MistralSmallCampaignLogFetch = async (_url, init) => {
			const body = JSON.parse(String(init.body));
			capturedBodies.push(body);
			const schemaName = structuredOutputSchemaName(body);
			if (schemaName === 'campaign_log_evidence_v1') {
				evidenceCall += 1;
				return jsonResponse(evidencePayloadWithManyNotes(evidenceCall), {
					usage: { prompt_tokens: 500, completion_tokens: 120, total_tokens: 620 }
				});
			}

			return jsonResponse(
				providerCampaignLogPayload({
					firstSegmentId: 'segment-many-1',
					secondSegmentId: 'segment-many-2'
				}),
				{
					usage: { prompt_tokens: 700, completion_tokens: 200, total_tokens: 900 }
				}
			);
		};
		const adapter = createAdapter({
			fetch,
			transcriptBatchCharacterCap: 700,
			transcriptReader: {
				readTranscriptForCampaignLog: async () => ({
					language: 'fr',
					segments: Array.from({ length: 4 }, (_, index) => ({
						segmentId: `segment-many-${index + 1}`,
						text: `long batch ${index + 1} ${'texte de session '.repeat(30)}`
					}))
				})
			}
		});

		await adapter.generateCampaignLog(providerRequest());

		const finalBody = capturedBodies.at(-1);
		const finalSchema = structuredOutputSchema(finalBody);
		const finalSections = finalSchema.properties.sections.properties;
		expect(finalSections.keyEvents.maxItems).toBe(3);
		expect(finalSections.nextSessionHooks.maxItems).toBe(3);
		expect(finalSchema.properties.uncertainties.maxItems).toBe(4);
		expect(finalSections.recap.properties.sourceReferences.maxItems).toBeLessThanOrEqual(3);
		expect(finalSections.keyEvents.items.properties.sourceReferences.maxItems).toBeLessThanOrEqual(
			3
		);

		const finalPrompt = userJsonContent(finalBody);
		expect(finalPrompt.evidenceNotes).toHaveLength(6);
		expect(
			finalPrompt.evidenceNotes.map((note: { description: string }) => note.description)
		).toStrictEqual([
			'high evidence 1',
			'high evidence 2',
			'high evidence 3',
			'high evidence 4',
			'high evidence 5',
			'high evidence 6'
		]);
		expect(finalPrompt.evidenceUncertainties).toHaveLength(8);
		expect(finalPrompt.evidenceNotes[0].sourceReferences).toHaveLength(3);
	});

	it('repairs invalid staged evidence payloads before accepting evidence attempts', async () => {
		const repository = new InMemoryCampaignLogAttemptRepository();
		let evidenceCalls = 0;
		const adapter = createAdapter({
			repository,
			transcriptBatchCharacterCap: 700,
			transcriptReader: {
				readTranscriptForCampaignLog: async () => ({
					language: 'fr',
					segments: Array.from({ length: 2 }, (_, index) => ({
						segmentId: `segment-evidence-${index + 1}`,
						text: `evidence validation ${index + 1} ${'texte de session '.repeat(30)}`
					}))
				})
			},
			fetch: async (_url, init) => {
				const body = JSON.parse(String(init.body));
				if (structuredOutputSchemaName(body) === 'campaign_log_evidence_v1') {
					evidenceCalls += 1;
					const prompt = userJsonContent(body);
					if (evidenceCalls === 1) {
						return jsonResponse({
							schemaVersion: 'campaign_log_evidence.v1',
							language: 'fr',
							notes: [
								{
									section: 'keyEvents',
									description: 'Invalid source reference should trigger repair.',
									sourceReferences: [{ transcriptSegmentId: 'segment-outside-batch' }]
								}
							],
							uncertainties: []
						});
					}

					return jsonResponse(evidencePayloadForSegment(firstTranscriptSegmentId(prompt)));
				}

				return jsonResponse(
					providerCampaignLogPayload({
						firstSegmentId: 'segment-evidence-1',
						secondSegmentId: 'segment-evidence-2'
					})
				);
			}
		});

		await adapter.generateCampaignLog(providerRequest());

		expect(evidenceCalls).toBe(3);
		expect(repository.attempts).toStrictEqual([
			expect.objectContaining({
				status: 'failed',
				attemptNumber: 1,
				failureClass: 'invalid_structured_output',
				failureReason: expect.stringContaining('notes.0.sourceReferences.0.transcriptSegmentId')
			}),
			expect.objectContaining({
				status: 'completed',
				attemptNumber: 2
			}),
			expect.objectContaining({
				status: 'completed',
				attemptNumber: 3
			}),
			expect.objectContaining({
				status: 'completed',
				attemptNumber: 4
			})
		]);
	});

	it('rejects final campaign logs that cite transcript segments outside the supplied source', async () => {
		const repository = new InMemoryCampaignLogAttemptRepository();
		const adapter = createAdapter({
			repository,
			maxRepairAttempts: 0,
			fetch: async () =>
				jsonResponse(
					providerCampaignLogPayload({
						firstSegmentId: 'segment-hallucinated',
						secondSegmentId: 'segment-hallucinated'
					})
				)
		});

		await expect(adapter.generateCampaignLog(providerRequest())).rejects.toBeInstanceOf(
			MistralSmallCampaignLogProviderResponseError
		);
		expect(repository.attempts).toStrictEqual([
			expect.objectContaining({
				status: 'failed',
				failureClass: 'invalid_structured_output',
				failureReason: expect.stringContaining(
					'sections.recap.sourceReferences.0.transcriptSegmentId'
				)
			})
		]);
	});

	it('waits before repairing invalid structured provider responses when configured', async () => {
		const repository = new InMemoryCampaignLogAttemptRepository();
		const repairDelays: number[] = [];
		let calls = 0;
		const adapter = createAdapter({
			repository,
			repairDelayMs: 1234,
			sleep: async (delayMs) => {
				repairDelays.push(delayMs);
			},
			fetch: async () => {
				calls += 1;
				if (calls === 1) {
					return jsonResponseWithContent('not-json-provider-content');
				}

				return jsonResponse(providerCampaignLogPayload());
			}
		});

		const outcome = await adapter.generateCampaignLog(providerRequest());

		expect(outcome.schemaVersion).toBe('campaign_log.v1');
		expect(repairDelays).toStrictEqual([1234]);
		expect(repository.attempts).toStrictEqual([
			expect.objectContaining({
				status: 'failed',
				failureClass: 'invalid_structured_output'
			}),
			expect.objectContaining({
				status: 'completed'
			})
		]);
	});

	it('waits between staged evidence requests and final campaign-log generation when configured', async () => {
		const requestDelays: number[] = [];
		const capturedBodies: unknown[] = [];
		const adapter = createAdapter({
			transcriptBatchCharacterCap: 700,
			requestDelayMs: 25,
			sleep: async (delayMs) => {
				requestDelays.push(delayMs);
			},
			transcriptReader: {
				readTranscriptForCampaignLog: async () => ({
					language: 'fr',
					segments: Array.from({ length: 2 }, (_, index) => ({
						segmentId: `segment-delay-${index + 1}`,
						text: `delay ${index + 1} ${'texte de session '.repeat(30)}`
					}))
				})
			},
			fetch: async (_url, init) => {
				const body = JSON.parse(String(init.body));
				capturedBodies.push(body);
				if (structuredOutputSchemaName(body) === 'campaign_log_evidence_v1') {
					const prompt = userJsonContent(body);
					return jsonResponse(evidencePayloadForSegment(firstTranscriptSegmentId(prompt)));
				}

				return jsonResponse(
					providerCampaignLogPayload({
						firstSegmentId: 'segment-delay-1',
						secondSegmentId: 'segment-delay-2'
					})
				);
			}
		});

		await adapter.generateCampaignLog(providerRequest());

		expect(capturedBodies.map(structuredOutputSchemaName)).toStrictEqual([
			'campaign_log_evidence_v1',
			'campaign_log_evidence_v1',
			'campaign_log_v1'
		]);
		expect(requestDelays).toStrictEqual([25, 25]);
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

	it('counts staged request envelopes in the spend cap before submitting provider requests', async () => {
		let submitted = false;
		const adapter = createAdapter({
			spendCapEur: 0.055,
			transcriptBatchCharacterCap: 1,
			transcriptReader: {
				readTranscriptForCampaignLog: async () => ({
					language: 'fr',
					segments: Array.from({ length: 15 }, (_, index) => ({
						segmentId: `segment-cost-${index + 1}`,
						text: `cost ${index + 1}`
					}))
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
		expect(repository.attempts[0]).not.toHaveProperty('usage');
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
			fetch: async () =>
				jsonResponseWithContent('not-json-provider-content', {
					usage: { prompt_tokens: 300, completion_tokens: 50, total_tokens: 350 },
					headers: { 'x-request-id': 'mistral-summary-parser-failure' }
				})
		});

		await expect(adapter.generateCampaignLog(providerRequest())).rejects.toBeInstanceOf(
			MistralSmallCampaignLogProviderResponseError
		);
		expect(repository.attempts).toStrictEqual([
			expect.objectContaining({
				status: 'failed',
				failureClass: 'invalid_structured_output',
				failureReason: expect.stringContaining('provider_message_content_json_parse_failed'),
				providerCorrelationId: 'mistral-summary-parser-failure',
				usage: {
					inputTokens: 300,
					outputTokens: 50,
					totalTokens: 350,
					estimatedCostMinorUnits: 1,
					currency: 'EUR'
				}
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
	transcriptBatchCharacterCap?: number;
	requestDelayMs?: number;
	repairDelayMs?: number;
	sleep?: (delayMs: number) => Promise<void>;
}): MistralSmallCampaignLogGenerationAdapter {
	return new MistralSmallCampaignLogGenerationAdapter({
		apiKey: 'test-api-key',
		model: 'mistral-small-2603',
		outputTokenCap: 12000,
		inputPricePerMillionTokensEur: 0.15,
		cachedInputPriceMultiplier: 0.1,
		outputPricePerMillionTokensEur: 0.6,
		spendCapEur: options.spendCapEur ?? 2,
		attemptRepository: options.repository ?? new InMemoryCampaignLogAttemptRepository(),
		transcriptReader: options.transcriptReader ?? transcriptReader(),
		fetch: options.fetch ?? (async () => jsonResponse(providerCampaignLogPayload())),
		now: () => '2026-06-18T20:00:00.000Z',
		createCampaignLogReferenceId: () => 'campaign-log-draft-processing-attempt-001',
		maxRepairAttempts: options.maxRepairAttempts,
		transcriptBatchCharacterCap: options.transcriptBatchCharacterCap,
		requestDelayMs: options.requestDelayMs,
		repairDelayMs: options.repairDelayMs,
		sleep: options.sleep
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

function providerCampaignLogPayload(
	options: {
		firstSegmentId?: string;
		secondSegmentId?: string;
	} = {}
) {
	const firstSegmentId = options.firstSegmentId ?? 'segment-001';
	const secondSegmentId = options.secondSegmentId ?? 'segment-002';

	return {
		schemaVersion: 'campaign_log.v1',
		language: 'fr',
		sections: {
			recap: {
				description: 'La compagnie traverse le vieux pont avant la nuit.',
				confidence: 'high',
				sourceReferences: [{ transcriptSegmentId: firstSegmentId }]
			},
			keyEvents: [
				{
					title: 'Le pont ancien',
					description: 'La compagnie traverse le vieux pont.',
					confidence: 'high',
					sourceReferences: [{ transcriptSegmentId: firstSegmentId }]
				}
			],
			npcsEncountered: [],
			locationsVisited: [
				{
					name: 'Vieux pont',
					description: 'Un passage important avant la forêt.',
					confidence: 'medium',
					sourceReferences: [{ transcriptSegmentId: firstSegmentId }]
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
					sourceReferences: [{ transcriptSegmentId: secondSegmentId }]
				}
			],
			nextSessionHooks: [
				{
					title: 'Explorer la chapelle',
					description: 'Le groupe peut continuer vers la chapelle.',
					confidence: 'medium',
					sourceReferences: [{ transcriptSegmentId: secondSegmentId }]
				}
			]
		},
		uncertainties: []
	};
}

function evidencePayloadForSegment(segmentId = 'segment-long-1') {
	return {
		schemaVersion: 'campaign_log_evidence.v1',
		language: 'fr',
		notes: [
			{
				section: 'keyEvents',
				title: 'Moment extrait',
				description: 'Une note compacte issue du lot de transcript.',
				confidence: 'medium',
				sourceReferences: [{ transcriptSegmentId: segmentId }]
			}
		],
		uncertainties: []
	};
}

function evidencePayloadWithManyNotes(batchIndex: number) {
	return {
		schemaVersion: 'campaign_log_evidence.v1',
		language: 'fr',
		notes: Array.from({ length: 12 }, (_, index) => ({
			section: 'keyEvents',
			title: `Evidence ${batchIndex}-${index + 1}`,
			description:
				index < 2
					? `high evidence ${(batchIndex - 1) * 2 + index + 1}`
					: `lower evidence ${batchIndex}-${index + 1}`,
			confidence: index < 2 ? 'high' : 'low',
			sourceReferences: [
				{ transcriptSegmentId: `segment-many-${batchIndex}` },
				{ transcriptSegmentId: `segment-many-${batchIndex}` },
				{ transcriptSegmentId: `segment-many-${batchIndex}` },
				{ transcriptSegmentId: `segment-many-${batchIndex}` }
			]
		})),
		uncertainties: Array.from({ length: 4 }, (_, index) => ({
			description: `uncertainty ${batchIndex}-${index + 1}`,
			confidence: 'low',
			sourceReferences: [{ transcriptSegmentId: `segment-many-${batchIndex}` }]
		}))
	};
}

function jsonResponse(
	payload: unknown,
	options: {
		usage?: {
			prompt_tokens?: number;
			completion_tokens?: number;
			total_tokens?: number;
			prompt_tokens_details?: { cached_tokens?: number };
		};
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
		usage?: {
			prompt_tokens?: number;
			completion_tokens?: number;
			total_tokens?: number;
			prompt_tokens_details?: { cached_tokens?: number };
		};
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
			uncertainties: {
				maxItems?: number;
			};
			notes: {
				maxItems?: number;
			};
			sections: {
				properties: {
					recap: {
						properties: {
							sourceReferences: {
								maxItems?: number;
								items: unknown;
							};
						};
					};
					keyEvents: ArraySchema;
					nextSessionHooks: ArraySchema;
				};
			};
		};
	};
}

interface ArraySchema {
	maxItems?: number;
	items: {
		properties: {
			sourceReferences: {
				maxItems?: number;
			};
		};
	};
}

function userJsonContent(body: unknown) {
	if (!isRecord(body) || !Array.isArray(body.messages)) {
		throw new Error('expected body messages');
	}
	const userMessage = body.messages.find(
		(message): message is { role: string; content: string } =>
			isRecord(message) && message.role === 'user' && typeof message.content === 'string'
	);
	if (userMessage === undefined) {
		throw new Error('expected user message');
	}
	return JSON.parse(userMessage.content) as Record<string, unknown> & {
		evidenceNotes: Array<{
			description: string;
			sourceReferences?: unknown[];
		}>;
		evidenceUncertainties: unknown[];
	};
}

function firstTranscriptSegmentId(prompt: Record<string, unknown>): string {
	if (!Array.isArray(prompt.transcript)) {
		throw new Error('expected transcript prompt');
	}
	const firstSegment = prompt.transcript[0];
	if (!isRecord(firstSegment) || typeof firstSegment.id !== 'string') {
		throw new Error('expected transcript segment id');
	}
	return firstSegment.id;
}

function structuredOutputSchemaName(body: unknown): string {
	if (!isRecord(body)) {
		throw new Error('expected request body object');
	}
	const responseFormat = body.response_format;
	if (!isRecord(responseFormat)) {
		throw new Error('expected response_format object');
	}
	const jsonSchema = responseFormat.json_schema;
	if (!isRecord(jsonSchema) || typeof jsonSchema.name !== 'string') {
		throw new Error('expected json_schema name');
	}
	return jsonSchema.name;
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
