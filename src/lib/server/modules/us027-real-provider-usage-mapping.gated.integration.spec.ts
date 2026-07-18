import { stat } from 'node:fs/promises';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import {
	campaignId,
	campaignSessionId,
	processingAttemptId,
	processingJobId,
	transcriptDraftReferenceId
} from '$lib/modules/session-processing/core/domain/value-objects';
import type {
	AudioChunkRepository,
	CampaignLogGenerationAttemptRepository,
	PersistedAudioChunk,
	PersistedAudioChunkAttempt,
	PersistedCampaignLogGenerationAttempt,
	RecordAudioChunkAttemptRequest,
	RecordCampaignLogGenerationAttemptRequest,
	SaveAudioChunkPlanRequest
} from '$lib/modules/session-processing/core/spi';
import { parseRuntimeTargetConfig } from '$lib/server/runtime-target-config';
import { MistralSmallCampaignLogGenerationAdapter } from '$lib/server/modules/session-processing/infra/mistral-small-campaign-log-generation';
import { MistralVoxtralTranscriptionAdapter } from '$lib/server/modules/session-processing/infra/mistral-voxtral-transcription';

const runAuthorizedMapping =
	process.env.US027_RUN_REAL_PROVIDER_USAGE_MAPPING === 'true' &&
	process.env.US027_PROVIDER_EXECUTION_AUTHORIZED === 'true';
const describeRealProvider = runAuthorizedMapping ? describe : describe.skip;

describeRealProvider('US027-T001 gated real-provider usage mapping', () => {
	it('maps both provider families to metadata-only usage within one cumulative cap', async () => {
		requireExactEnv('APP_TARGET_MODE', 'local_real_provider');
		requireExactEnv('ENABLE_REAL_MISTRAL_VOXTRAL', 'true');
		requireExactEnv('ENABLE_REAL_MISTRAL_SUMMARY', 'true');
		requireExactEnv('US027_CONTENT_LOGGING_DISABLED', 'true');
		requiredEnv('US027_PROVIDER_AUTHORIZATION_ID');

		const parsed = parseRuntimeTargetConfig(process.env);
		if (!parsed.ok) {
			throw new Error(
				`US027 provider runtime config rejected: ${parsed.errors
					.map((error) => `${error.code}:${error.variable}`)
					.join(',')}`
			);
		}
		if (
			parsed.config.transcription.provider !== 'mistral_voxtral' ||
			parsed.config.summary.provider !== 'mistral'
		) {
			throw new Error('US027 requires both accepted real-provider adapters.');
		}

		const cumulativeCapEur = positiveNumberEnv('US027_PROVIDER_CUMULATIVE_CAP_EUR');
		const alreadySpentEur = nonNegativeNumberEnv('US027_PROVIDER_ALREADY_SPENT_EUR');
		const maximumPlannedSpendEur =
			parsed.config.transcription.spendCapEur + parsed.config.summary.spendCapEur;
		if (alreadySpentEur + maximumPlannedSpendEur > cumulativeCapEur) {
			throw new Error('US027 cumulative provider cap would be exceeded before dispatch.');
		}

		const fixturePath = path.resolve(requiredEnv('US027_FIXTURE_LOCAL_PATH'));
		const fixture = await stat(fixturePath);
		if (!fixture.isFile() || fixture.size < 1) {
			throw new Error('US027 fixture must be a non-empty private local file.');
		}
		const fixtureDurationSeconds = positiveNumberEnv('US027_FIXTURE_DURATION_SECONDS');
		const apiKey = requiredEnv('MISTRAL_API_KEY');
		const audioAttempts = new InMemoryAudioChunkRepository();
		const transcription = new MistralVoxtralTranscriptionAdapter({
			apiKey,
			model: parsed.config.transcription.model,
			audioMinuteCap: parsed.config.transcription.audioMinuteCap,
			spendCapEur: parsed.config.transcription.spendCapEur,
			pricePerAudioMinuteEur: parsed.config.transcription.pricePerAudioMinuteEur,
			audioChunkRepository: audioAttempts,
			resolveLocalAudioPath: () => fixturePath,
			now: () => '2026-07-18T20:00:00.000Z',
			createTranscriptReferenceId: () => 'transcript-us027-provider-mapping-001'
		});

		await transcription.startTranscription({
			jobId: processingJobId('processing-job-us027-provider-mapping-001'),
			attemptId: processingAttemptId('processing-attempt-us027-provider-mapping-001'),
			campaignId: campaignId('campaign-us027-provider-mapping'),
			sessionId: campaignSessionId('session-us027-provider-mapping'),
			attemptKind: 'initial',
			rawAudio: {
				referenceId: 'raw-audio-us027-provider-mapping-001',
				storageKey: 'private/validation/us027-provider-mapping',
				fileName: path.basename(fixturePath),
				contentType: contentTypeForFixture(fixturePath),
				sizeBytes: fixture.size,
				durationSeconds: fixtureDurationSeconds
			},
			vocabularyContext: { primaryLanguage: 'fr', preferredVocabulary: [] }
		});

		const campaignLogAttempts = new InMemoryCampaignLogAttemptRepository();
		const campaignLog = new MistralSmallCampaignLogGenerationAdapter({
			apiKey,
			model: parsed.config.summary.model,
			outputTokenCap: parsed.config.summary.outputTokenCap,
			inputPricePerMillionTokensEur: parsed.config.summary.inputPricePerMillionTokensEur,
			cachedInputPriceMultiplier: parsed.config.summary.cachedInputPriceMultiplier,
			outputPricePerMillionTokensEur: parsed.config.summary.outputPricePerMillionTokensEur,
			spendCapEur: parsed.config.summary.spendCapEur,
			attemptRepository: campaignLogAttempts,
			transcriptReader: {
				readTranscriptForCampaignLog: async () => ({
					language: 'fr',
					segments: [
						{
							segmentId: 'segment-safe-001',
							text: 'Le groupe entre dans une auberge et accepte une mission.',
							startOffsetSeconds: 0,
							endOffsetSeconds: 4
						},
						{
							segmentId: 'segment-safe-002',
							text: 'La prochaine etape est de retrouver une carte perdue.',
							startOffsetSeconds: 4,
							endOffsetSeconds: 8
						}
					]
				})
			},
			maxRepairAttempts: 0,
			now: () => '2026-07-18T20:00:05.000Z',
			createCampaignLogReferenceId: () => 'campaign-log-us027-provider-mapping-001'
		});

		await campaignLog.generateCampaignLog({
			jobId: processingJobId('processing-job-us027-provider-mapping-001'),
			attemptId: processingAttemptId('processing-attempt-us027-provider-mapping-001'),
			campaignId: campaignId('campaign-us027-provider-mapping'),
			sessionId: campaignSessionId('session-us027-provider-mapping'),
			attemptKind: 'initial',
			transcript: {
				transcriptReferenceId: transcriptDraftReferenceId('transcript-us027-provider-mapping-001'),
				language: 'fr'
			},
			vocabularyContext: { primaryLanguage: 'fr', preferredVocabulary: [] }
		});

		const completedAudio = audioAttempts.attempts.filter(
			(attempt) => attempt.status === 'completed'
		);
		const completedCampaignLog = campaignLogAttempts.attempts.find(
			(attempt) => attempt.status === 'completed'
		);
		expect(completedAudio).toHaveLength(1);
		for (const attempt of completedAudio) {
			expect(attempt).toEqual(
				expect.objectContaining({
					attemptId: expect.any(String),
					providerName: 'mistral_voxtral',
					usage: expect.objectContaining({
						audioDurationSeconds: expect.any(Number),
						totalTokens: expect.any(Number),
						estimatedCostMinorUnits: expect.any(Number),
						currency: 'EUR'
					})
				})
			);
			expect(
				attempt.providerCorrelationId === undefined || attempt.providerCorrelationId.length > 0
			).toBe(true);
		}
		expect(completedCampaignLog).toEqual(
			expect.objectContaining({
				providerName: 'mistral',
				providerCorrelationId: expect.any(String),
				usage: expect.objectContaining({
					inputTokens: expect.any(Number),
					outputTokens: expect.any(Number),
					totalTokens: expect.any(Number),
					estimatedCostMinorUnits: expect.any(Number),
					currency: 'EUR'
				})
			})
		);
		expect(campaignLogAttempts.attempts).toHaveLength(1);

		const observedCostEur =
			[
				...completedAudio.map((attempt) => attempt.usage?.estimatedCostMinorUnits ?? 0),
				completedCampaignLog?.usage?.estimatedCostMinorUnits ?? 0
			].reduce((sum, value) => sum + value, 0) / 100;
		expect(alreadySpentEur + observedCostEur).toBeLessThanOrEqual(cumulativeCapEur);

		const metadata = JSON.stringify({
			audioAttempts: audioAttempts.attempts,
			campaignLogAttempts: campaignLogAttempts.attempts
		});
		expect(metadata).not.toContain(fixturePath);
		expect(metadata).not.toContain(apiKey);
		expect(metadata).not.toContain('Le groupe entre');
		expect(metadata).not.toContain('La prochaine etape');

		console.log('[us027-provider-usage-mapping] metadata-only evidence', {
			providerFamilies: ['mistral_voxtral', 'mistral'],
			providerModels: [parsed.config.transcription.model, parsed.config.summary.model],
			fixtureDurationSeconds,
			audioAttemptCount: completedAudio.length,
			audioUsage: completedAudio.map((attempt) => attempt.usage),
			audioCorrelationStatus: completedAudio.every(
				(attempt) => attempt.providerCorrelationId !== undefined
			)
				? 'reported'
				: 'provider_unavailable',
			campaignLogAttemptCount: campaignLogAttempts.attempts.length,
			campaignLogUsage: completedCampaignLog?.usage,
			campaignLogCorrelationPresent: completedCampaignLog?.providerCorrelationId !== undefined,
			alreadySpentEur,
			observedCostEur,
			cumulativeCapEur,
			contentLoggingDisabled: true
		});
	}, 120_000);
});

function requiredEnv(name: string): string {
	const value = process.env[name]?.trim();
	if (value === undefined || value === '') {
		throw new Error(`${name} is required for the authorized US027 provider gate.`);
	}
	return value;
}

function requireExactEnv(name: string, expected: string): void {
	if (requiredEnv(name) !== expected) {
		throw new Error(`${name}=${expected} is required for the authorized US027 provider gate.`);
	}
}

function positiveNumberEnv(name: string): number {
	const value = Number(requiredEnv(name));
	if (!Number.isFinite(value) || value <= 0) {
		throw new Error(`${name} must be a positive finite number.`);
	}
	return value;
}

function nonNegativeNumberEnv(name: string): number {
	const value = Number(requiredEnv(name));
	if (!Number.isFinite(value) || value < 0) {
		throw new Error(`${name} must be a non-negative finite number.`);
	}
	return value;
}

function contentTypeForFixture(filePath: string): string {
	switch (path.extname(filePath).toLowerCase()) {
		case '.wav':
			return 'audio/wav';
		case '.mp3':
			return 'audio/mpeg';
		case '.ogg':
			return 'audio/ogg';
		case '.webm':
			return 'audio/webm';
		default:
			return 'audio/mp4';
	}
}

class InMemoryAudioChunkRepository implements AudioChunkRepository {
	readonly attempts: RecordAudioChunkAttemptRequest[] = [];

	async saveAudioChunkPlan(input: SaveAudioChunkPlanRequest): Promise<void> {
		void input;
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
