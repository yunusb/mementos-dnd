import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import type { AudioChunkPlan } from '$lib/modules/session-processing/core/chunking';
import {
	campaignId,
	campaignSessionId,
	processingAttemptId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import type {
	AudioChunkRepository,
	PersistedAudioChunk,
	PersistedAudioChunkAttempt,
	RecordAudioChunkAttemptRequest,
	SaveAudioChunkPlanRequest
} from '$lib/modules/session-processing/core/spi';
import {
	MistralVoxtralCostCapError,
	MistralVoxtralProviderResponseError,
	MistralVoxtralTranscriptionAdapter,
	type MistralVoxtralAudioChunker,
	type MistralVoxtralFetch
} from '$lib/server/modules/session-processing/infra/mistral-voxtral-transcription';

describe('US020 Mistral Voxtral transcription adapter', () => {
	it('posts local private audio to Mistral and normalizes diarized transcript segments', async () => {
		const workspace = await mkdtemp(path.join(tmpdir(), 'mementos-us020-voxtral-'));
		try {
			const rawAudioPath = path.join(workspace, 'private-session-audio.wav');
			await writeFile(rawAudioPath, Buffer.from('safe mocked audio bytes'));
			const repository = new InMemoryAudioChunkRepository();
			const calls: Array<{ url: string; init: RequestInit }> = [];
			const fetch: MistralVoxtralFetch = async (url, init) => {
				calls.push({ url: String(url), init: init ?? {} });
				return jsonResponse(
					{
						model: 'voxtral-mini-2602',
						text: 'provider transcript text must not be logged as operational metadata',
						language: 'fr',
						segments: [
							{
								type: 'transcription_segment',
								text: 'Bonjour les aventuriers',
								start: 0.2,
								end: 1.8,
								speaker_id: 'SPEAKER_00'
							},
							{
								type: 'transcription_segment',
								text: 'On lance un sort',
								start: 1.8,
								end: 3,
								speaker_id: 'SPEAKER_01'
							}
						],
						usage: {
							prompt_tokens: 11,
							completion_tokens: 13,
							total_tokens: 24,
							prompt_audio_seconds: 3.25
						}
					},
					{ 'x-request-id': 'mistral-request-001' }
				);
			};
			const adapter = createAdapter({
				fetch,
				audioChunkRepository: repository,
				resolveLocalAudioPath: () => rawAudioPath
			});

			const outcome = await adapter.startTranscription({
				...baseRequest(),
				rawAudio: {
					...baseRequest().rawAudio,
					durationSeconds: 3.25,
					storageKey: 'private/raw-audio/session-001.wav'
				},
				vocabularyContext: {
					primaryLanguage: 'fr',
					preferredVocabulary: [
						{ text: 'Voxtral' },
						{ text: 'Magic Missile' },
						{ text: 'Neverwinter' }
					]
				}
			});

			expect(outcome).toMatchObject({
				transcriptReferenceId: 'transcript-real-001',
				language: 'fr',
				speakerLabelState: 'best_effort',
				segments: [
					{
						text: 'Bonjour les aventuriers',
						startOffsetSeconds: 0.2,
						endOffsetSeconds: 1.8,
						speakerLabel: { kind: 'placeholder', label: 'Speaker 00' }
					},
					{
						text: 'On lance un sort',
						startOffsetSeconds: 1.8,
						endOffsetSeconds: 3,
						speakerLabel: { kind: 'placeholder', label: 'Speaker 01' }
					}
				]
			});
			expect(calls).toHaveLength(1);
			expect(calls[0].url).toBe('https://api.mistral.ai/v1/audio/transcriptions');
			expect(calls[0].init.method).toBe('POST');
			expect(calls[0].init.headers).toEqual({
				Authorization: 'Bearer test-api-key',
				'X-Request-ID': expect.stringMatching(/^mementos-processing-attempt-001-/)
			});
			const form = calls[0].init.body as FormData;
			expect(form.get('model')).toBe('voxtral-mini-2602');
			expect(form.get('language')).toBe('fr');
			expect(form.get('diarize')).toBe('true');
			expect(form.getAll('timestamp_granularities')).toStrictEqual(['segment']);
			expect(form.getAll('context_bias')).toStrictEqual(['Voxtral', 'Neverwinter']);
			expect(form.get('file')).toBeInstanceOf(File);
			expect(repository.savedPlans[0].plan.requiresChunking).toBe(false);
			expect(repository.attempts).toStrictEqual([
				expect.objectContaining({
					chunkId: 'processing-job-001-chunk-0001',
					status: 'completed',
					providerName: 'mistral_voxtral',
					providerModel: 'voxtral-mini-2602',
					providerCorrelationId: 'mistral-request-001',
					usage: {
						audioDurationSeconds: 3.25,
						inputTokens: 11,
						outputTokens: 13,
						totalTokens: 24,
						estimatedCostMinorUnits: 1,
						currency: 'EUR'
					}
				})
			]);
			const operationalMetadata = JSON.stringify(repository.attempts);
			expect(operationalMetadata).not.toContain('Bonjour');
			expect(operationalMetadata).not.toContain('provider transcript text');
			expect(operationalMetadata).not.toContain(rawAudioPath);
			expect(operationalMetadata).not.toContain('test-api-key');
		} finally {
			await rm(workspace, { recursive: true, force: true });
		}
	});

	it('chunks long audio, records provider usage per chunk, reconstructs global timestamps, and cleans artifacts', async () => {
		const workspace = await mkdtemp(path.join(tmpdir(), 'mementos-us020-voxtral-chunks-'));
		try {
			const rawAudioPath = path.join(workspace, 'private-session-audio.wav');
			await writeFile(rawAudioPath, Buffer.from('safe mocked audio bytes'));
			const repository = new InMemoryAudioChunkRepository();
			const chunker = new FakeChunker(workspace);
			let callCount = 0;
			const submittedFiles: Array<{ name: string; type: string }> = [];
			const fetch: MistralVoxtralFetch = async (_url, init) => {
				const file = (init?.body as FormData).get('file') as File;
				submittedFiles.push({ name: file.name, type: file.type });
				callCount += 1;
				if (callCount === 1) {
					return jsonResponse(
						{
							model: 'voxtral-mini-2602',
							text: 'redacted chunk one text',
							language: 'fr',
							segments: [
								{
									text: 'Premier segment',
									start: 0.5,
									end: 2.5,
									speaker_id: 'speaker_0'
								}
							],
							usage: { prompt_audio_seconds: 4, prompt_tokens: 3, completion_tokens: 5 }
						},
						{ 'x-request-id': 'mistral-request-chunk-001' }
					);
				}
				return jsonResponse(
					{
						model: 'voxtral-mini-2602',
						text: 'redacted chunk two text',
						language: 'fr',
						segments: [
							{
								text: 'Deuxieme segment',
								start: 0.7,
								end: 2,
								speaker_id: 'speaker_1'
							}
						],
						usage: { prompt_audio_seconds: 3, prompt_tokens: 7, completion_tokens: 11 }
					},
					{ 'x-request-id': 'mistral-request-chunk-002' }
				);
			};
			const adapter = createAdapter({
				fetch,
				audioChunkRepository: repository,
				resolveLocalAudioPath: () => rawAudioPath,
				chunker,
				chunkWorkspaceDirectory: () => path.join(workspace, 'chunk-work')
			});

			const outcome = await adapter.startTranscription({
				...baseRequest(),
				rawAudio: { ...baseRequest().rawAudio, contentType: 'audio/mp4', durationSeconds: 6 }
			});

			expect(outcome.segments).toStrictEqual([
				expect.objectContaining({
					text: 'Premier segment',
					startOffsetSeconds: 0.5,
					endOffsetSeconds: 2.5
				}),
				expect.objectContaining({
					text: 'Deuxieme segment',
					startOffsetSeconds: 3.7,
					endOffsetSeconds: 5
				})
			]);
			expect(repository.savedPlans[0].plan.requiresChunking).toBe(true);
			expect(repository.attempts).toStrictEqual([
				expect.objectContaining({
					chunkId: 'processing-job-001-chunk-0001',
					status: 'completed',
					providerName: 'mistral_voxtral',
					providerModel: 'voxtral-mini-2602',
					providerCorrelationId: 'mistral-request-chunk-001',
					usage: expect.objectContaining({
						audioDurationSeconds: 4,
						estimatedCostMinorUnits: 1
					})
				}),
				expect.objectContaining({
					chunkId: 'processing-job-001-chunk-0002',
					status: 'completed',
					providerName: 'mistral_voxtral',
					providerModel: 'voxtral-mini-2602',
					providerCorrelationId: 'mistral-request-chunk-002',
					usage: expect.objectContaining({
						audioDurationSeconds: 3,
						estimatedCostMinorUnits: 0
					})
				})
			]);
			expect(
				repository.attempts.reduce(
					(sum, attempt) => sum + (attempt.usage?.estimatedCostMinorUnits ?? 0),
					0
				)
			).toBe(1);
			expect(chunker.cleanupCalledWith).toStrictEqual([
				'processing-job-001-chunk-0001',
				'processing-job-001-chunk-0002'
			]);
			expect(submittedFiles).toStrictEqual([
				{ name: 'processing-job-001-chunk-0001.wav', type: 'audio/wav' },
				{ name: 'processing-job-001-chunk-0002.wav', type: 'audio/wav' }
			]);
		} finally {
			await rm(workspace, { recursive: true, force: true });
		}
	});

	it('preserves partial provider usage without inventing missing values or correlation', async () => {
		const workspace = await mkdtemp(path.join(tmpdir(), 'mementos-us027-voxtral-partial-'));
		try {
			const rawAudioPath = path.join(workspace, 'private-session-audio.wav');
			await writeFile(rawAudioPath, Buffer.from('safe mocked audio bytes'));
			const repository = new InMemoryAudioChunkRepository();
			const adapter = createAdapter({
				audioChunkRepository: repository,
				resolveLocalAudioPath: () => rawAudioPath,
				fetch: async () =>
					jsonResponse({
						model: 'voxtral-mini-2602',
						language: 'fr',
						segments: [{ text: 'Segment prive', start: 0, end: 2 }],
						usage: { prompt_tokens: 7, total_tokens: 19 }
					})
			});

			await adapter.startTranscription(baseRequest());

			expect(repository.attempts).toStrictEqual([
				expect.objectContaining({
					status: 'completed',
					providerCorrelationId: undefined,
					usage: {
						inputTokens: 7,
						totalTokens: 19
					}
				})
			]);
		} finally {
			await rm(workspace, { recursive: true, force: true });
		}
	});

	it('retains reported usage for an invalid paid response and does not estimate absent usage', async () => {
		const workspace = await mkdtemp(path.join(tmpdir(), 'mementos-us027-voxtral-failure-'));
		try {
			const rawAudioPath = path.join(workspace, 'private-session-audio.wav');
			await writeFile(rawAudioPath, Buffer.from('safe mocked audio bytes'));
			const reportedRepository = new InMemoryAudioChunkRepository();
			const reportedAdapter = createAdapter({
				audioChunkRepository: reportedRepository,
				resolveLocalAudioPath: () => rawAudioPath,
				fetch: async () =>
					jsonResponse(
						{
							model: 'voxtral-mini-2602',
							segments: [{ text: 42, start: 'bad', end: null }],
							usage: {
								prompt_audio_seconds: 3,
								prompt_tokens: 5,
								completion_tokens: 8,
								total_tokens: 13
							}
						},
						{ 'x-request-id': 'mistral-request-invalid-paid' }
					)
			});

			await expect(reportedAdapter.startTranscription(baseRequest())).rejects.toBeInstanceOf(
				MistralVoxtralProviderResponseError
			);
			expect(reportedRepository.attempts).toStrictEqual([
				expect.objectContaining({
					status: 'failed',
					providerCorrelationId: 'mistral-request-invalid-paid',
					usage: {
						audioDurationSeconds: 3,
						inputTokens: 5,
						outputTokens: 8,
						totalTokens: 13,
						estimatedCostMinorUnits: 1,
						currency: 'EUR'
					}
				})
			]);

			const absentRepository = new InMemoryAudioChunkRepository();
			const absentAdapter = createAdapter({
				audioChunkRepository: absentRepository,
				resolveLocalAudioPath: () => rawAudioPath,
				fetch: async () =>
					jsonResponse(
						{
							model: 'voxtral-mini-2602',
							segments: [{ text: 42, start: 'bad', end: null }]
						},
						{ 'x-request-id': 'mistral-request-invalid-no-usage' }
					)
			});

			await expect(absentAdapter.startTranscription(baseRequest())).rejects.toBeInstanceOf(
				MistralVoxtralProviderResponseError
			);
			expect(absentRepository.attempts[0]).not.toHaveProperty('usage');
		} finally {
			await rm(workspace, { recursive: true, force: true });
		}
	});

	it('enforces audio minute and spend caps before submitting provider requests', async () => {
		const fetch: MistralVoxtralFetch = async () => {
			throw new Error('fetch must not be called when caps fail');
		};
		const repository = new InMemoryAudioChunkRepository();
		const adapter = createAdapter({
			fetch,
			audioChunkRepository: repository,
			audioMinuteCap: 1,
			spendCapEur: 0.01,
			pricePerAudioMinuteEur: 0.03
		});

		await expect(
			adapter.startTranscription({
				...baseRequest(),
				rawAudio: { ...baseRequest().rawAudio, durationSeconds: 61 }
			})
		).rejects.toMatchObject({
			name: 'MistralVoxtralCostCapError',
			code: 'audio_minute_cap_exceeded'
		} satisfies Partial<MistralVoxtralCostCapError>);
		await expect(
			adapter.startTranscription({
				...baseRequest(),
				rawAudio: { ...baseRequest().rawAudio, durationSeconds: 21 }
			})
		).rejects.toMatchObject({
			name: 'MistralVoxtralCostCapError',
			code: 'spend_cap_exceeded'
		} satisfies Partial<MistralVoxtralCostCapError>);
		const overlapAwareAdapter = createAdapter({
			fetch,
			audioChunkRepository: repository,
			audioMinuteCap: 2,
			spendCapEur: 0.0101,
			pricePerAudioMinuteEur: 0.01
		});
		await expect(
			overlapAwareAdapter.startTranscription({
				...baseRequest(),
				rawAudio: { ...baseRequest().rawAudio, durationSeconds: 60 }
			})
		).rejects.toMatchObject({
			name: 'MistralVoxtralCostCapError',
			code: 'spend_cap_exceeded'
		} satisfies Partial<MistralVoxtralCostCapError>);
		expect(repository.savedPlans).toHaveLength(0);
		expect(repository.attempts).toHaveLength(0);
	});

	it('records a redacted failed attempt when the provider response shape is invalid', async () => {
		const workspace = await mkdtemp(path.join(tmpdir(), 'mementos-us020-voxtral-invalid-'));
		try {
			const rawAudioPath = path.join(workspace, 'private-session-audio.wav');
			await writeFile(rawAudioPath, Buffer.from('safe mocked audio bytes'));
			const repository = new InMemoryAudioChunkRepository();
			const adapter = createAdapter({
				audioChunkRepository: repository,
				resolveLocalAudioPath: () => rawAudioPath,
				fetch: async () =>
					jsonResponse(
						{
							model: 'voxtral-mini-2602',
							text: 'raw provider text must not be stored',
							language: 'fr',
							segments: [{ text: 42, start: 'bad', end: null }]
						},
						{ 'x-request-id': 'mistral-request-bad-shape' }
					)
			});

			await expect(adapter.startTranscription(baseRequest())).rejects.toBeInstanceOf(
				MistralVoxtralProviderResponseError
			);
			expect(repository.attempts).toStrictEqual([
				expect.objectContaining({
					status: 'failed',
					providerName: 'mistral_voxtral',
					providerModel: 'voxtral-mini-2602',
					providerCorrelationId: 'mistral-request-bad-shape',
					failureClass: 'provider_response_shape_mismatch',
					failureReason: 'Invalid Mistral Voxtral transcription response.'
				})
			]);
			expect(JSON.stringify(repository.attempts)).not.toContain('raw provider text');
			expect(JSON.stringify(repository.attempts)).not.toContain(rawAudioPath);
		} finally {
			await rm(workspace, { recursive: true, force: true });
		}
	});
});

function createAdapter(
	options: Partial<ConstructorParameters<typeof MistralVoxtralTranscriptionAdapter>[0]> = {}
): MistralVoxtralTranscriptionAdapter {
	return new MistralVoxtralTranscriptionAdapter({
		apiKey: 'test-api-key',
		model: 'voxtral-mini-2602',
		audioMinuteCap: 20,
		spendCapEur: 1,
		pricePerAudioMinuteEur: 0.003,
		providerCapability: { maxRequestDurationSeconds: 4 },
		chunkPolicyConfiguration: {
			targetChunkDurationSeconds: 4,
			overlapSeconds: 1,
			safetyMarginSeconds: 0,
			concurrency: 1
		},
		now: () => '2026-06-18T12:00:00.000Z',
		createTranscriptReferenceId: () => 'transcript-real-001',
		audioChunkRepository: new InMemoryAudioChunkRepository(),
		resolveLocalAudioPath: () => {
			throw new Error('resolveLocalAudioPath must be supplied by the test');
		},
		chunkWorkspaceDirectory: () => {
			throw new Error('chunkWorkspaceDirectory must be supplied by the test');
		},
		...options
	});
}

function baseRequest() {
	return {
		jobId: processingJobId('processing-job-001'),
		attemptId: processingAttemptId('processing-attempt-001'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		attemptKind: 'initial' as const,
		rawAudio: {
			referenceId: 'raw-audio-001',
			storageKey: 'private/raw-audio/session-001.wav',
			fileName: 'session-001.wav',
			contentType: 'audio/wav',
			sizeBytes: 1234,
			durationSeconds: 3
		},
		vocabularyContext: {
			primaryLanguage: 'fr',
			preferredVocabulary: []
		}
	};
}

function jsonResponse(body: unknown, headers: Record<string, string> = {}): Response {
	return new Response(JSON.stringify(body), {
		status: 200,
		headers: {
			'content-type': 'application/json',
			...headers
		}
	});
}

class FakeChunker implements MistralVoxtralAudioChunker {
	cleanupCalledWith: string[] = [];

	constructor(private readonly workspace: string) {}

	async segmentAudio(input: { plan: AudioChunkPlan }) {
		return {
			artifacts: await Promise.all(
				input.plan.chunks.map(async (chunk) => {
					const outputPath = path.join(this.workspace, `${chunk.chunkId}.wav`);
					await writeFile(outputPath, Buffer.from(`safe mocked bytes ${chunk.chunkId}`));
					return {
						chunkId: chunk.chunkId,
						chunkIndex: chunk.chunkIndex,
						outputPath,
						startOffsetSeconds: chunk.requestStartSeconds,
						endOffsetSeconds: chunk.requestEndSeconds,
						durationSeconds: chunk.durationSeconds,
						processingMode: 'stream_copy' as const,
						privateArtifact: true as const,
						cleanupRequired: true as const
					};
				})
			)
		};
	}

	async cleanupArtifacts(artifacts: readonly { chunkId: string }[]): Promise<void> {
		this.cleanupCalledWith = artifacts.map((artifact) => artifact.chunkId);
	}
}

class InMemoryAudioChunkRepository implements AudioChunkRepository {
	savedPlans: SaveAudioChunkPlanRequest[] = [];
	attempts: RecordAudioChunkAttemptRequest[] = [];

	async saveAudioChunkPlan(input: SaveAudioChunkPlanRequest): Promise<void> {
		this.savedPlans.push(input);
	}

	async recordAudioChunkAttempt(input: RecordAudioChunkAttemptRequest): Promise<void> {
		this.attempts.push(input);
	}

	async listAudioChunks(): Promise<readonly PersistedAudioChunk[]> {
		return [];
	}

	async listAudioChunkAttempts(): Promise<readonly PersistedAudioChunkAttempt[]> {
		return [];
	}
}
