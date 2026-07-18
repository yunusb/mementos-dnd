import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import type { TranscriptSpeakerLabel } from '$lib/modules/session-processing/core/domain/entities';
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
	PersistedCampaignLogGenerationAttempt,
	RecordCampaignLogGenerationAttemptRequest
} from '$lib/modules/session-processing/core/spi';
import { parseRuntimeTargetConfig } from '$lib/server/runtime-target-config';
import { MistralSmallCampaignLogGenerationAdapter } from '$lib/server/modules/session-processing/infra/mistral-small-campaign-log-generation';

const PRIVATE_TRANSCRIPT_EXPORT_PATH = path.join(
	process.cwd(),
	'test-results/us020-private/logs/real-drive-transcript-export.json'
);
const PRIVATE_EVIDENCE_PATH = path.join(
	process.cwd(),
	'test-results/us020-private/logs/real-drive-mistral-small-smoke.json'
);
const describeRealProvider =
	process.env.US020_RUN_REAL_MISTRAL_SUMMARY_BENCHMARK === 'true' ? describe : describe.skip;

describeRealProvider('US020 gated Mistral Small real-provider benchmark', () => {
	it('generates a structured campaign log from the private real-session transcript export', async () => {
		const parsed = parseRuntimeTargetConfig(process.env);
		if (!parsed.ok) {
			throw new Error(
				`real-provider runtime config rejected: ${redactedErrorCodes(parsed.errors)}`
			);
		}
		if (parsed.config.summary.provider !== 'mistral') {
			throw new Error('real Mistral campaign-log generation gate is not enabled');
		}

		const transcriptExport = await readPrivateTranscriptExport(PRIVATE_TRANSCRIPT_EXPORT_PATH);
		const repository = new InMemoryCampaignLogAttemptRepository();
		const adapter = new MistralSmallCampaignLogGenerationAdapter({
			apiKey: requiredEnv('MISTRAL_API_KEY'),
			model: parsed.config.summary.model,
			outputTokenCap: parsed.config.summary.outputTokenCap,
			inputPricePerMillionTokensEur: parsed.config.summary.inputPricePerMillionTokensEur,
			cachedInputPriceMultiplier: parsed.config.summary.cachedInputPriceMultiplier,
			outputPricePerMillionTokensEur: parsed.config.summary.outputPricePerMillionTokensEur,
			spendCapEur: parsed.config.summary.spendCapEur,
			attemptRepository: repository,
			transcriptReader: {
				readTranscriptForCampaignLog: async () => ({
					language: transcriptExport.language,
					segments: transcriptExport.segments
				})
			},
			now: () => '2026-06-18T21:30:00.000Z',
			createCampaignLogReferenceId: () => 'campaign-log-real-provider-benchmark-001'
		});

		const outcome = await adapter.generateCampaignLog({
			jobId: processingJobId('processing-job-real-mistral-summary-benchmark-001'),
			attemptId: processingAttemptId('processing-attempt-real-mistral-summary-benchmark-001'),
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-real-mistral-summary-benchmark-001'),
			attemptKind: 'initial',
			transcript: {
				transcriptReferenceId: transcriptDraftReferenceId(
					'transcript-draft-real-drive-excerpt-001'
				),
				language: transcriptExport.language
			},
			vocabularyContext: {
				primaryLanguage: transcriptExport.language,
				preferredVocabulary: []
			}
		});

		const completedAttempt = repository.attempts.find((attempt) => attempt.status === 'completed');
		expect(outcome).toMatchObject({
			campaignLogReferenceId: campaignLogDraftReferenceId(
				'campaign-log-real-provider-benchmark-001'
			),
			sourceTranscriptReferenceId: transcriptDraftReferenceId(
				'transcript-draft-real-drive-excerpt-001'
			),
			schemaVersion: 'campaign_log.v1',
			language: expect.any(String)
		});
		expect(outcome.sections.recap.description.length).toBeGreaterThan(0);
		expect(completedAttempt).toEqual(
			expect.objectContaining({
				status: 'completed',
				providerName: 'mistral',
				providerModel: 'mistral-small-2603',
				providerCorrelationId: expect.any(String),
				usage: expect.objectContaining({
					inputTokens: expect.any(Number),
					outputTokens: expect.any(Number),
					currency: 'EUR'
				})
			})
		);
		expect(
			repository.attempts.filter((attempt) => attempt.status === 'failed').length
		).toBeLessThanOrEqual(1);

		await writeMetadataEvidence(PRIVATE_EVIDENCE_PATH, {
			fixture_id: transcriptExport.fixtureId,
			fixture_form: 'bounded_real_session_excerpt_transcript',
			duration_seconds: transcriptExport.durationSeconds,
			transcript_segment_count: transcriptExport.segments.length,
			provider_models: {
				transcription: transcriptExport.providerModel,
				summary: parsed.config.summary.model
			},
			attempt_count: repository.attempts.length,
			failed_attempt_count: repository.attempts.filter((attempt) => attempt.status === 'failed')
				.length,
			completed_attempt_present: completedAttempt !== undefined,
			summary_input_tokens: completedAttempt?.usage?.inputTokens ?? null,
			summary_output_tokens: completedAttempt?.usage?.outputTokens ?? null,
			estimated_cost_minor_units: completedAttempt?.usage?.estimatedCostMinorUnits ?? null,
			estimated_cost_currency: completedAttempt?.usage?.currency ?? null,
			schema_valid: outcome.schemaVersion === 'campaign_log.v1',
			section_counts: {
				recap_present: outcome.sections.recap.description.length > 0,
				key_events: outcome.sections.keyEvents.length,
				npcs_encountered: outcome.sections.npcsEncountered.length,
				locations_visited: outcome.sections.locationsVisited.length,
				quest_updates: outcome.sections.questUpdates.length,
				loot_rewards: outcome.sections.lootRewards.length,
				character_moments: outcome.sections.characterMoments.length,
				unresolved_questions: outcome.sections.unresolvedQuestions.length,
				next_session_hooks: outcome.sections.nextSessionHooks.length,
				uncertainties: outcome.uncertainties.length
			}
		});
	}, 120_000);
});

interface PrivateTranscriptExport {
	fixtureId: string;
	durationSeconds: number;
	providerModel: string;
	language: string;
	segments: readonly {
		segmentId: string;
		text: string;
		speakerLabel?: TranscriptSpeakerLabel;
	}[];
}

interface PrivateTranscriptExportPayload {
	fixture_id?: unknown;
	duration_seconds?: unknown;
	provider_model?: unknown;
	segments?: unknown;
}

interface PrivateTranscriptSegmentPayload {
	text?: unknown;
	speaker_label?: unknown;
}

async function readPrivateTranscriptExport(filePath: string): Promise<PrivateTranscriptExport> {
	const payload = JSON.parse(await readFile(filePath, 'utf8')) as PrivateTranscriptExportPayload;
	if (!Array.isArray(payload.segments) || payload.segments.length === 0) {
		throw new Error('Private transcript export must contain transcript segments.');
	}

	return {
		fixtureId:
			typeof payload.fixture_id === 'string' ? payload.fixture_id : 'us020-private-transcript',
		durationSeconds: typeof payload.duration_seconds === 'number' ? payload.duration_seconds : 0,
		providerModel:
			typeof payload.provider_model === 'string'
				? payload.provider_model
				: 'unknown-transcription-model',
		language: 'fr',
		segments: payload.segments.map((segment, index) => {
			const normalized = segment as PrivateTranscriptSegmentPayload;
			if (typeof normalized.text !== 'string' || normalized.text.trim() === '') {
				throw new Error('Private transcript export contains an invalid transcript segment.');
			}

			return {
				segmentId: `segment-${String(index + 1).padStart(3, '0')}`,
				text: normalized.text,
				...speakerLabelField(normalized.speaker_label)
			};
		})
	};
}

function speakerLabelField(input: unknown): { speakerLabel?: TranscriptSpeakerLabel } {
	if (!isRecord(input) || typeof input.label !== 'string' || input.label.trim() === '') {
		return {};
	}
	return {
		speakerLabel: {
			kind: input.kind === 'named' ? 'named' : 'placeholder',
			label: input.label
		}
	};
}

function isRecord(input: unknown): input is Record<string, unknown> {
	return typeof input === 'object' && input !== null;
}

async function writeMetadataEvidence(filePath: string, evidence: Record<string, unknown>) {
	await mkdir(path.dirname(filePath), { recursive: true });
	await writeFile(filePath, `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');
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
