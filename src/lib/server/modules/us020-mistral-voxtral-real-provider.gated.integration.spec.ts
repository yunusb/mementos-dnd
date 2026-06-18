import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

import { describe, expect, it } from 'vitest';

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
import { parseRuntimeTargetConfig } from '$lib/server/runtime-target-config';
import { MistralVoxtralTranscriptionAdapter } from '$lib/server/modules/session-processing/infra/mistral-voxtral-transcription';

const execFileAsync = promisify(execFile);
const describeRealProvider =
	process.env.US020_RUN_REAL_VOXTRAL_TRANSCRIPTION_BENCHMARK === 'true' ? describe : describe.skip;

describeRealProvider('US020 gated Mistral Voxtral real-provider benchmark', () => {
	it('transcribes a generated safe local speech fixture without committing private content', async () => {
		const parsed = parseRuntimeTargetConfig(process.env);
		if (!parsed.ok) {
			throw new Error(
				`real-provider runtime config rejected: ${redactedErrorCodes(parsed.errors)}`
			);
		}
		if (parsed.config.transcription.provider !== 'mistral_voxtral') {
			throw new Error('real Voxtral transcription gate is not enabled');
		}

		const workspace = await mkdtemp(path.join(tmpdir(), 'mementos-us020-real-voxtral-'));
		try {
			const sourcePath = path.join(workspace, 'safe-speech.aiff');
			const wavPath = path.join(workspace, 'safe-speech.wav');
			await generateSafeSpeechFixture(sourcePath, wavPath);
			const repository = new InMemoryAudioChunkRepository();
			const adapter = new MistralVoxtralTranscriptionAdapter({
				apiKey: requiredEnv('MISTRAL_API_KEY'),
				model: parsed.config.transcription.model,
				audioMinuteCap: parsed.config.transcription.audioMinuteCap,
				pricePerAudioMinuteEur: parsed.config.transcription.pricePerAudioMinuteEur,
				spendCapEur: parsed.config.transcription.spendCapEur,
				audioChunkRepository: repository,
				resolveLocalAudioPath: () => wavPath,
				now: () => '2026-06-18T12:30:00.000Z',
				createTranscriptReferenceId: () => 'transcript-real-provider-benchmark-001'
			});

			const outcome = await adapter.startTranscription({
				jobId: processingJobId('processing-job-real-provider-benchmark-001'),
				attemptId: processingAttemptId('processing-attempt-real-provider-benchmark-001'),
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-real-provider-benchmark-001'),
				attemptKind: 'initial',
				rawAudio: {
					referenceId: 'raw-audio-real-provider-benchmark-001',
					storageKey: 'private/raw-audio/generated-safe-speech.wav',
					fileName: 'generated-safe-speech.wav',
					contentType: 'audio/wav',
					sizeBytes: 1,
					durationSeconds: 10
				},
				vocabularyContext: {
					primaryLanguage: 'fr',
					preferredVocabulary: [{ text: 'Mementos' }]
				}
			});

			expect(outcome.segments.length).toBeGreaterThan(0);
			expect(repository.attempts).toStrictEqual([
				expect.objectContaining({
					status: 'completed',
					providerName: 'mistral_voxtral',
					providerModel: parsed.config.transcription.model,
					providerCorrelationId: expect.any(String),
					usage: expect.objectContaining({
						currency: 'EUR'
					})
				})
			]);
			const operationalMetadata = JSON.stringify(repository.attempts);
			expect(operationalMetadata).not.toContain('Bonjour');
			expect(operationalMetadata).not.toContain(wavPath);
			expect(operationalMetadata).not.toContain(requiredEnv('MISTRAL_API_KEY'));
		} finally {
			await rm(workspace, { recursive: true, force: true });
		}
	});
});

async function generateSafeSpeechFixture(sourcePath: string, wavPath: string): Promise<void> {
	await execFileAsync('say', [
		'-o',
		sourcePath,
		'Bonjour les aventuriers. La session commence dans la taverne.'
	]);
	await execFileAsync('ffmpeg', [
		'-hide_banner',
		'-loglevel',
		'error',
		'-y',
		'-i',
		sourcePath,
		'-ac',
		'1',
		'-ar',
		'16000',
		wavPath
	]);
}

function requiredEnv(variable: string): string {
	const value = process.env[variable]?.trim();
	if (value === undefined || value === '') {
		throw new Error(`${variable} is required for the gated real-provider benchmark`);
	}
	return value;
}

function redactedErrorCodes(errors: readonly { code: string; variable: string }[]): string {
	return errors.map((error) => `${error.code}:${error.variable}`).join(',');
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
