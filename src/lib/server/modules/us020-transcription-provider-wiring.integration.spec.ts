import { describe, expect, it } from 'vitest';

import { parseRuntimeTargetConfig } from '$lib/server/runtime-target-config';
import {
	createSessionProcessingCampaignLogProviderForRuntimeTarget,
	createSessionProcessingTranscriptionProviderForRuntimeTarget,
	resolvePrivateLocalStoragePath
} from '$lib/server/modules/session-processing/wiring';
import type {
	AudioChunkRepository,
	CampaignLogGenerationAttemptRepository,
	PersistedAudioChunk,
	PersistedAudioChunkAttempt,
	PersistedCampaignLogGenerationAttempt
} from '$lib/modules/session-processing/core/spi';
import {
	FakeLocalCampaignLogGenerationProviderAdapter,
	FakeLocalTranscriptionProviderAdapter
} from '$lib/server/modules/session-processing/infra/fake-local-processing';
import { MistralSmallCampaignLogGenerationAdapter } from '$lib/server/modules/session-processing/infra/mistral-small-campaign-log-generation';
import { MistralVoxtralTranscriptionAdapter } from '$lib/server/modules/session-processing/infra/mistral-voxtral-transcription';

describe('US020 transcription provider runtime wiring', () => {
	it('keeps fake/local transcription selected by default even when secrets are present', () => {
		const parsed = parseRuntimeTargetConfig({
			MISTRAL_API_KEY: 'placeholder-mistral-key'
		});
		if (!parsed.ok) {
			throw new Error('expected runtime config to parse');
		}

		const provider = createSessionProcessingTranscriptionProviderForRuntimeTarget({
			config: parsed.config,
			env: {
				MISTRAL_API_KEY: 'placeholder-mistral-key'
			},
			audioChunkRepository: new InMemoryAudioChunkRepository()
		});

		expect(provider).toBeInstanceOf(FakeLocalTranscriptionProviderAdapter);
	});

	it('selects Mistral Voxtral only for explicit local real-provider transcription config', () => {
		const parsed = parseRuntimeTargetConfig({
			APP_TARGET_MODE: 'local_real_provider',
			ENABLE_REAL_MISTRAL_VOXTRAL: 'true',
			MISTRAL_API_KEY: 'placeholder-mistral-key',
			MISTRAL_VOXTRAL_MODEL: 'voxtral-mini-2602',
			MISTRAL_TRANSCRIPTION_AUDIO_MINUTE_CAP: '30',
			MISTRAL_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR: '0.003',
			MISTRAL_TRANSCRIPTION_SPEND_CAP_EUR: '2'
		});
		if (!parsed.ok) {
			throw new Error('expected runtime config to parse');
		}

		const provider = createSessionProcessingTranscriptionProviderForRuntimeTarget({
			config: parsed.config,
			env: {
				MISTRAL_API_KEY: 'placeholder-mistral-key',
				CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT: '/tmp/mementos-private-storage'
			},
			audioChunkRepository: new InMemoryAudioChunkRepository(),
			fetch: async () => new Response('{}'),
			chunkWorkspaceDirectory: '/tmp/mementos-private-storage/.chunks'
		});

		expect(provider).toBeInstanceOf(MistralVoxtralTranscriptionAdapter);
		expect(JSON.stringify(parsed.config)).not.toContain('placeholder-mistral-key');
		expect(() =>
			createSessionProcessingTranscriptionProviderForRuntimeTarget({
				config: parsed.config,
				env: {
					MISTRAL_API_KEY: 'placeholder-mistral-key',
					CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT: '/tmp/mementos-private-storage'
				},
				audioChunkRepository: new InMemoryAudioChunkRepository(),
				fetch: async () => new Response('{}'),
				chunkWorkspaceDirectory: '/tmp/outside-chunks'
			})
		).toThrow('Invalid private local storage key');
	});

	it('resolves private local storage keys under the configured root only', () => {
		expect(
			resolvePrivateLocalStoragePath('/tmp/mementos-private-storage', 'private/raw-audio/a.wav')
		).toBe('/tmp/mementos-private-storage/private/raw-audio/a.wav');
		expect(() =>
			resolvePrivateLocalStoragePath('/tmp/mementos-private-storage', '../outside.wav')
		).toThrow('Invalid private local storage key');
		expect(() =>
			resolvePrivateLocalStoragePath('/tmp/mementos-private-storage', '/tmp/outside.wav')
		).toThrow('Invalid private local storage key');
	});

	it('selects Mistral Small campaign-log generation only for explicit local real-provider summary config', () => {
		const fakeParsed = parseRuntimeTargetConfig({
			MISTRAL_API_KEY: 'placeholder-mistral-key'
		});
		if (!fakeParsed.ok) {
			throw new Error('expected fake runtime config to parse');
		}
		expect(
			createSessionProcessingCampaignLogProviderForRuntimeTarget({
				config: fakeParsed.config,
				env: { MISTRAL_API_KEY: 'placeholder-mistral-key' },
				transcriptReader: fakeTranscriptReader(),
				campaignLogAttemptRepository: new InMemoryCampaignLogAttemptRepository()
			})
		).toBeInstanceOf(FakeLocalCampaignLogGenerationProviderAdapter);

		const parsed = parseRuntimeTargetConfig({
			APP_TARGET_MODE: 'local_real_provider',
			ENABLE_REAL_MISTRAL_SUMMARY: 'true',
			MISTRAL_API_KEY: 'placeholder-mistral-key',
			MISTRAL_SUMMARY_MODEL: 'mistral-small-2603',
			MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP: '12000',
			MISTRAL_SUMMARY_INPUT_PRICE_PER_MILLION_TOKENS_EUR: '0.15',
			MISTRAL_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER: '0.1',
			MISTRAL_SUMMARY_OUTPUT_PRICE_PER_MILLION_TOKENS_EUR: '0.6',
			MISTRAL_SUMMARY_SPEND_CAP_EUR: '2'
		});
		if (!parsed.ok) {
			throw new Error('expected runtime config to parse');
		}

		const provider = createSessionProcessingCampaignLogProviderForRuntimeTarget({
			config: parsed.config,
			env: { MISTRAL_API_KEY: 'placeholder-mistral-key' },
			transcriptReader: fakeTranscriptReader(),
			campaignLogAttemptRepository: new InMemoryCampaignLogAttemptRepository(),
			fetch: async () => new Response('{}')
		});

		expect(provider).toBeInstanceOf(MistralSmallCampaignLogGenerationAdapter);
		expect(JSON.stringify(parsed.config)).not.toContain('placeholder-mistral-key');
		expect(() =>
			createSessionProcessingCampaignLogProviderForRuntimeTarget({
				config: parsed.config,
				env: { MISTRAL_API_KEY: 'placeholder-mistral-key' },
				campaignLogAttemptRepository: new InMemoryCampaignLogAttemptRepository(),
				fetch: async () => new Response('{}')
			})
		).toThrow('Transcript reader is required for local real-provider campaign-log generation.');
	});
});

class InMemoryAudioChunkRepository implements AudioChunkRepository {
	async saveAudioChunkPlan(): Promise<void> {
		return undefined;
	}

	async recordAudioChunkAttempt(): Promise<void> {
		return undefined;
	}

	async listAudioChunks(): Promise<readonly PersistedAudioChunk[]> {
		return [];
	}

	async listAudioChunkAttempts(): Promise<readonly PersistedAudioChunkAttempt[]> {
		return [];
	}
}

class InMemoryCampaignLogAttemptRepository implements CampaignLogGenerationAttemptRepository {
	async recordCampaignLogGenerationAttempt(): Promise<void> {
		return undefined;
	}

	async listCampaignLogGenerationAttempts(): Promise<
		readonly PersistedCampaignLogGenerationAttempt[]
	> {
		return [];
	}
}

function fakeTranscriptReader() {
	return {
		readTranscriptForCampaignLog: async () => ({
			language: 'fr',
			segments: [{ segmentId: 'segment-001', text: 'private transcript text' }]
		})
	};
}
