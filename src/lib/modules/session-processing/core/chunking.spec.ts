import { describe, expect, it } from 'vitest';

import {
	aggregateAudioChunkUsage,
	evaluateAudioChunkProgress,
	planAudioChunks,
	reconstructDraftTranscriptFromChunks,
	redactAudioChunkOperationalMetadata,
	resolveAudioChunkPolicy
} from './chunking';
import { campaignId, campaignSessionId, processingJobId } from './domain/value-objects';
import { InvalidSessionProcessingValueError } from './errors';

describe('Session Processing audio chunking policy', () => {
	it('resolves provider-limit-aware policy from capability and configuration', () => {
		const policy = resolveAudioChunkPolicy({
			providerCapability: {
				maxRequestDurationSeconds: 1800
			},
			configuration: {
				targetChunkDurationSeconds: 2000,
				overlapSeconds: 30,
				safetyMarginSeconds: 60,
				concurrency: 3
			}
		});

		expect(policy).toStrictEqual({
			maxRequestDurationSeconds: 1800,
			effectiveMaxDurationSeconds: 1740,
			targetChunkDurationSeconds: 1740,
			overlapSeconds: 30,
			safetyMarginSeconds: 60,
			concurrency: 3
		});
	});

	it('rejects unsafe or ambiguous provider chunk policies', () => {
		expect(() =>
			resolveAudioChunkPolicy({
				providerCapability: { maxRequestDurationSeconds: 120 },
				configuration: {
					targetChunkDurationSeconds: 30,
					overlapSeconds: 30,
					safetyMarginSeconds: 0,
					concurrency: 1
				}
			})
		).toThrow(InvalidSessionProcessingValueError);
		expect(() =>
			resolveAudioChunkPolicy({
				providerCapability: { maxRequestDurationSeconds: 120 },
				configuration: {
					targetChunkDurationSeconds: 60,
					overlapSeconds: 10,
					safetyMarginSeconds: 120,
					concurrency: 1
				}
			})
		).toThrow(InvalidSessionProcessingValueError);
	});
});

describe('Session Processing audio chunk planning', () => {
	it('keeps recordings within the effective provider limit on a single request path', () => {
		const plan = planAudioChunks({
			...jobReference(),
			sourceRawAudioReferenceId: 'raw-audio-001',
			totalDurationSeconds: 900,
			policy: resolveAudioChunkPolicy({
				providerCapability: { maxRequestDurationSeconds: 1200 },
				configuration: {
					targetChunkDurationSeconds: 600,
					overlapSeconds: 15,
					safetyMarginSeconds: 30,
					concurrency: 2
				}
			})
		});

		expect(plan.requiresChunking).toBe(false);
		expect(plan.chunks).toStrictEqual([
			expect.objectContaining({
				chunkId: 'processing-job-001-chunk-0001',
				chunkIndex: 0,
				requestStartSeconds: 0,
				requestEndSeconds: 900,
				coreStartSeconds: 0,
				coreEndSeconds: 900,
				leadingOverlapSeconds: 0,
				trailingOverlapSeconds: 0
			})
		]);
	});

	it('plans overlapping chunks with deterministic non-overlap core windows', () => {
		const plan = longAudioPlan();

		expect(plan.requiresChunking).toBe(true);
		expect(plan.chunks).toStrictEqual([
			expect.objectContaining({
				chunkId: 'processing-job-001-chunk-0001',
				chunkIndex: 0,
				requestStartSeconds: 0,
				requestEndSeconds: 120,
				coreStartSeconds: 0,
				coreEndSeconds: 115,
				leadingOverlapSeconds: 0,
				trailingOverlapSeconds: 10
			}),
			expect.objectContaining({
				chunkId: 'processing-job-001-chunk-0002',
				chunkIndex: 1,
				requestStartSeconds: 110,
				requestEndSeconds: 230,
				coreStartSeconds: 115,
				coreEndSeconds: 225,
				leadingOverlapSeconds: 10,
				trailingOverlapSeconds: 10
			}),
			expect.objectContaining({
				chunkId: 'processing-job-001-chunk-0003',
				chunkIndex: 2,
				requestStartSeconds: 220,
				requestEndSeconds: 300,
				coreStartSeconds: 225,
				coreEndSeconds: 300,
				leadingOverlapSeconds: 10,
				trailingOverlapSeconds: 0
			})
		]);
	});
});

describe('Session Processing deterministic transcript reconstruction', () => {
	it('reconstructs globally ordered transcript segments from out-of-order and duplicate chunk outcomes', () => {
		const plan = longAudioPlan();

		const result = reconstructDraftTranscriptFromChunks({
			...jobReference(),
			attemptId: 'processing-attempt-001',
			transcriptReferenceId: 'transcript-draft-001',
			sourceRawAudioReferenceId: 'raw-audio-001',
			language: 'fr',
			producedAt: '2026-06-18T10:00:00.000Z',
			plan,
			chunkOutcomes: [
				completedChunk(plan.chunks[1], {
					segments: [
						{
							text: 'duplicate overlap from the second chunk',
							startOffsetSeconds: 0,
							endOffsetSeconds: 8
						},
						{
							text: 'second chunk core segment',
							startOffsetSeconds: 6,
							endOffsetSeconds: 50
						}
					]
				}),
				completedChunk(plan.chunks[0], {
					segments: [
						{
							text: 'first chunk core segment',
							startOffsetSeconds: 100,
							endOffsetSeconds: 118
						}
					]
				}),
				completedChunk(plan.chunks[0], {
					segments: [
						{
							text: 'first chunk core segment',
							startOffsetSeconds: 100,
							endOffsetSeconds: 118
						}
					]
				}),
				completedChunk(plan.chunks[2], {
					segments: [
						{
							text: 'last chunk tail segment',
							startOffsetSeconds: 10,
							endOffsetSeconds: 70
						}
					]
				})
			]
		});

		expect(result).toStrictEqual(
			expect.objectContaining({
				status: 'reconstructed',
				warnings: []
			})
		);
		expect(result.status === 'reconstructed' ? result.transcript.segments : []).toStrictEqual([
			{
				text: 'first chunk core segment',
				startOffsetSeconds: 100,
				endOffsetSeconds: 118
			},
			{
				text: 'second chunk core segment',
				startOffsetSeconds: 116,
				endOffsetSeconds: 160
			},
			{
				text: 'last chunk tail segment',
				startOffsetSeconds: 230,
				endOffsetSeconds: 290
			}
		]);
	});

	it('returns an abandoned reconstruction result without exposing partial transcript content', () => {
		const plan = longAudioPlan();

		const result = reconstructDraftTranscriptFromChunks({
			...jobReference(),
			attemptId: 'processing-attempt-001',
			transcriptReferenceId: 'transcript-draft-001',
			sourceRawAudioReferenceId: 'raw-audio-001',
			language: 'fr',
			producedAt: '2026-06-18T10:00:00.000Z',
			plan,
			chunkOutcomes: [
				completedChunk(plan.chunks[0], {
					segments: [
						{
							text: 'private transcript content',
							startOffsetSeconds: 0,
							endOffsetSeconds: 10
						}
					]
				})
			],
			abandoned: true
		});

		expect(result).toStrictEqual({
			status: 'abandoned',
			missingChunkIds: [],
			warnings: ['job_abandoned']
		});
		expect(JSON.stringify(result)).not.toContain('private transcript content');
	});

	it('keeps ambiguous placeholder speaker continuity provisional across chunks', () => {
		const plan = longAudioPlan();

		const result = reconstructDraftTranscriptFromChunks({
			...jobReference(),
			attemptId: 'processing-attempt-001',
			transcriptReferenceId: 'transcript-draft-001',
			sourceRawAudioReferenceId: 'raw-audio-001',
			language: 'fr',
			producedAt: '2026-06-18T10:00:00.000Z',
			plan,
			chunkOutcomes: [
				completedChunk(plan.chunks[0], {
					segments: [
						{
							text: 'first speaker turn',
							startOffsetSeconds: 10,
							endOffsetSeconds: 20,
							speakerLabel: { kind: 'placeholder', label: 'Speaker 1' }
						}
					]
				}),
				completedChunk(plan.chunks[1], {
					segments: [
						{
							text: 'ambiguous second chunk speaker turn',
							startOffsetSeconds: 10,
							endOffsetSeconds: 20,
							speakerLabel: { kind: 'placeholder', label: 'Speaker 1' }
						}
					]
				}),
				completedChunk(plan.chunks[2], {
					segments: [
						{
							text: 'named label remains stable',
							startOffsetSeconds: 20,
							endOffsetSeconds: 30,
							speakerLabel: { kind: 'named', label: 'Clara' }
						}
					]
				})
			]
		});

		expect(result.status).toBe('reconstructed');
		expect(result.status === 'reconstructed' ? result.warnings : []).toContain(
			'speaker_label_continuity_ambiguous'
		);
		expect(result.status === 'reconstructed' ? result.transcript.segments : []).toStrictEqual([
			expect.objectContaining({
				speakerLabel: { kind: 'placeholder', label: 'Speaker 1' }
			}),
			expect.objectContaining({
				speakerLabel: { kind: 'placeholder', label: 'Chunk 2 Speaker 1' }
			}),
			expect.objectContaining({
				speakerLabel: { kind: 'named', label: 'Clara' }
			})
		]);
	});
});

describe('Session Processing chunk progress and cost metadata', () => {
	it('requests retry for failed chunks independently before failing the job', () => {
		const plan = longAudioPlan();

		expect(
			evaluateAudioChunkProgress({
				plan,
				chunkOutcomes: [
					completedChunk(plan.chunks[0]),
					{
						chunkId: plan.chunks[1].chunkId,
						attemptNumber: 1,
						status: 'failed',
						failureClass: 'provider_timeout'
					}
				],
				maxAttemptsPerChunk: 2,
				jobAbandoned: false
			})
		).toStrictEqual({
			status: 'retry_required',
			retryChunkIds: [plan.chunks[1].chunkId],
			missingChunkIds: [plan.chunks[2].chunkId],
			failedChunkIds: []
		});

		expect(
			evaluateAudioChunkProgress({
				plan,
				chunkOutcomes: [
					completedChunk(plan.chunks[0]),
					{
						chunkId: plan.chunks[1].chunkId,
						attemptNumber: 2,
						status: 'failed',
						failureClass: 'provider_timeout'
					}
				],
				maxAttemptsPerChunk: 2,
				jobAbandoned: false
			})
		).toStrictEqual({
			status: 'failed',
			retryChunkIds: [],
			missingChunkIds: [plan.chunks[2].chunkId],
			failedChunkIds: [plan.chunks[1].chunkId]
		});
	});

	it('marks chunk progress abandoned without scheduling more provider work', () => {
		const plan = longAudioPlan();

		expect(
			evaluateAudioChunkProgress({
				plan,
				chunkOutcomes: [
					{
						chunkId: plan.chunks[0].chunkId,
						attemptNumber: 1,
						status: 'failed',
						failureClass: 'provider_timeout'
					}
				],
				maxAttemptsPerChunk: 2,
				jobAbandoned: true
			})
		).toStrictEqual({
			status: 'abandoned',
			retryChunkIds: [],
			missingChunkIds: [plan.chunks[1].chunkId, plan.chunks[2].chunkId],
			failedChunkIds: [plan.chunks[0].chunkId]
		});
	});

	it('aggregates usage and estimated cost across selected completed chunk outcomes', () => {
		const plan = longAudioPlan();

		expect(
			aggregateAudioChunkUsage([
				completedChunk(plan.chunks[0], {
					usage: {
						audioDurationSeconds: 120,
						inputTokens: 10,
						outputTokens: 20,
						estimatedCostMinorUnits: 30,
						currency: 'EUR'
					}
				}),
				completedChunk(plan.chunks[1], {
					usage: {
						audioDurationSeconds: 120,
						inputTokens: 5,
						outputTokens: 7,
						estimatedCostMinorUnits: 11,
						currency: 'EUR'
					}
				})
			])
		).toStrictEqual({
			audioDurationSeconds: 240,
			inputTokens: 15,
			outputTokens: 27,
			totalTokens: 0,
			estimatedCostMinorUnits: 41,
			currency: 'EUR'
		});
	});

	it('redacts raw audio keys, transcript text, and provider responses from chunk diagnostics', () => {
		const plan = longAudioPlan();

		const diagnostics = redactAudioChunkOperationalMetadata({
			chunk: {
				...plan.chunks[0],
				artifactStorageKey: 'private/session-processing/chunks/raw-audio-001/chunk-0001.wav'
			},
			outcome: completedChunk(plan.chunks[0], {
				providerCorrelationId: 'provider-correlation-001',
				providerResponseJson: {
					text: 'private transcript content from provider'
				},
				segments: [
					{
						text: 'private transcript content from segment',
						startOffsetSeconds: 0,
						endOffsetSeconds: 10
					}
				],
				usage: {
					audioDurationSeconds: 120,
					estimatedCostMinorUnits: 10,
					currency: 'EUR'
				}
			}),
			attemptCount: 1
		});

		const serialized = JSON.stringify(diagnostics);
		expect(diagnostics).toStrictEqual(
			expect.objectContaining({
				chunkId: 'processing-job-001-chunk-0001',
				chunkIndex: 0,
				status: 'completed',
				attemptCount: 1,
				providerCorrelationIdPresent: true
			})
		);
		expect(serialized).not.toContain('private/session-processing');
		expect(serialized).not.toContain('private transcript content');
		expect(serialized).not.toContain('provider-correlation-001');
	});
});

function longAudioPlan() {
	return planAudioChunks({
		...jobReference(),
		sourceRawAudioReferenceId: 'raw-audio-001',
		totalDurationSeconds: 300,
		policy: resolveAudioChunkPolicy({
			providerCapability: { maxRequestDurationSeconds: 120 },
			configuration: {
				targetChunkDurationSeconds: 120,
				overlapSeconds: 10,
				safetyMarginSeconds: 0,
				concurrency: 2
			}
		})
	});
}

function completedChunk(
	chunk: ReturnType<typeof longAudioPlan>['chunks'][number],
	overrides: {
		segments?: readonly {
			text: string;
			startOffsetSeconds: number;
			endOffsetSeconds: number;
			speakerLabel?: { kind: 'named' | 'placeholder'; label: string };
		}[];
		usage?: {
			audioDurationSeconds?: number;
			inputTokens?: number;
			outputTokens?: number;
			estimatedCostMinorUnits?: number;
			currency?: string;
		};
		providerCorrelationId?: string;
		providerResponseJson?: unknown;
	} = {}
) {
	return {
		chunkId: chunk.chunkId,
		attemptNumber: 1,
		status: 'completed' as const,
		segments: overrides.segments ?? [
			{
				text: `transcript for ${chunk.chunkId}`,
				startOffsetSeconds: 0,
				endOffsetSeconds: Math.max(1, chunk.requestEndSeconds - chunk.requestStartSeconds)
			}
		],
		usage: overrides.usage,
		providerCorrelationId: overrides.providerCorrelationId,
		providerResponseJson: overrides.providerResponseJson
	};
}

function jobReference() {
	return {
		jobId: processingJobId('processing-job-001'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
	};
}
