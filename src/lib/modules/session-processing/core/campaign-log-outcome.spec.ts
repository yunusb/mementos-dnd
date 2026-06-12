import { describe, expect, it } from 'vitest';

import { createSessionProcessingServiceApi } from './service';
import type { RunCampaignLogGenerationStepCommand } from './commands';
import {
	draftCampaignLogOutcome,
	type DraftCampaignLogOutcome,
	type DraftCampaignLogSections
} from './domain/entities';
import {
	campaignId,
	campaignLogDraftReferenceId,
	campaignSessionId,
	processingAttemptId,
	processingJobId,
	transcriptDraftReferenceId
} from './domain/value-objects';
import { InvalidSessionProcessingValueError } from './errors';
import type {
	CampaignLogGenerationProviderPort,
	CampaignLogGenerationProviderRequest
} from './spi';

class SuccessfulCampaignLogProvider implements CampaignLogGenerationProviderPort {
	readonly requests: CampaignLogGenerationProviderRequest[] = [];

	constructor(private readonly outcome: DraftCampaignLogOutcome) {}

	async generateCampaignLog(
		request: CampaignLogGenerationProviderRequest
	): Promise<DraftCampaignLogOutcome> {
		this.requests.push(request);
		return this.outcome;
	}
}

describe('Session Processing campaign log outcome contract', () => {
	it('returns a normalized campaign_log.v1 draft outcome from successful generation', async () => {
		const outcome = campaignLogOutcome();
		const campaignLogGeneration = new SuccessfulCampaignLogProvider(outcome);
		const service = createSessionProcessingServiceApi({ campaignLogGeneration });

		const result = await service.runCampaignLogGenerationStep(campaignLogCommand());

		expect(result).toStrictEqual({
			ok: true,
			campaignLog: outcome
		});
		expect(campaignLogGeneration.requests).toStrictEqual([
			expect.objectContaining({
				transcript: {
					transcriptReferenceId: transcriptDraftReferenceId('transcript-draft-001'),
					language: 'fr'
				},
				vocabularyContext: {
					primaryLanguage: 'fr',
					preferredVocabulary: [{ text: 'Barovie' }]
				}
			})
		]);
	});

	it('keeps required sections explicit when a section has no detected items', () => {
		const outcome = campaignLogOutcome({
			lootRewards: []
		});

		expect(outcome.schemaVersion).toBe('campaign_log.v1');
		expect(outcome.sections.lootRewards).toStrictEqual([]);
		expect(outcome.sections.keyEvents).toStrictEqual([
			expect.objectContaining({
				title: 'Ravens above the road',
				confidence: 'medium'
			})
		]);
	});

	it('represents uncertainties without turning them into facts', () => {
		const outcome = campaignLogOutcome(undefined, [
			{
				description: 'The transcript does not identify who sent the raven warning.',
				confidence: 'low',
				sourceReferences: [{ transcriptSegmentId: 'segment-003' }]
			}
		]);

		expect(outcome.uncertainties).toStrictEqual([
			{
				description: 'The transcript does not identify who sent the raven warning.',
				confidence: 'low',
				sourceReferences: [{ transcriptSegmentId: 'segment-003' }]
			}
		]);
	});

	it('rejects omitted required sections and blank generated content', () => {
		expect(() =>
			draftCampaignLogOutcome({
				...campaignLogOutcomeInput(),
				sections: {
					...campaignLogSections(),
					nextSessionHooks: undefined
				} as unknown as DraftCampaignLogSections,
				uncertainties: []
			})
		).toThrow(InvalidSessionProcessingValueError);

		expect(() =>
			campaignLogOutcome({
				recap: {
					description: '   '
				}
			})
		).toThrow(InvalidSessionProcessingValueError);
	});

	it('rejects invalid confidence and malformed source references', () => {
		expect(() =>
			campaignLogOutcome({
				keyEvents: [
					{
						description: 'The ravens circled above the road.',
						confidence: 'certain' as 'medium'
					}
				]
			})
		).toThrow(InvalidSessionProcessingValueError);

		expect(() =>
			campaignLogOutcome({
				keyEvents: [
					{
						description: 'The ravens circled above the road.',
						sourceReferences: [
							{
								startOffsetSeconds: 8,
								endOffsetSeconds: 4
							}
						]
					}
				]
			})
		).toThrow(InvalidSessionProcessingValueError);

		expect(() =>
			draftCampaignLogOutcome({
				...campaignLogOutcomeInput(),
				sections: campaignLogSections(),
				uncertainties: undefined as unknown as []
			})
		).toThrow(InvalidSessionProcessingValueError);
	});
});

function campaignLogOutcome(
	sectionOverrides: Partial<DraftCampaignLogSections> = {},
	uncertainties: Parameters<typeof draftCampaignLogOutcome>[0]['uncertainties'] = []
): DraftCampaignLogOutcome {
	return draftCampaignLogOutcome({
		...campaignLogOutcomeInput(),
		sections: {
			...campaignLogSections(),
			...sectionOverrides
		},
		uncertainties
	});
}

function campaignLogOutcomeInput(): Omit<
	Parameters<typeof draftCampaignLogOutcome>[0],
	'sections' | 'uncertainties'
> {
	return {
		jobId: processingJobId('processing-job-001'),
		attemptId: processingAttemptId('processing-attempt-001'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		campaignLogReferenceId: campaignLogDraftReferenceId('campaign-log-draft-001'),
		sourceTranscriptReferenceId: transcriptDraftReferenceId('transcript-draft-001'),
		schemaVersion: 'campaign_log.v1',
		language: 'fr',
		producedAt: '2026-06-12T16:00:00.000Z'
	};
}

function campaignLogSections(): DraftCampaignLogSections {
	return {
		recap: {
			description: 'The party crossed the old bridge before dawn.',
			confidence: 'high',
			sourceReferences: [{ transcriptSegmentId: 'segment-001' }]
		},
		keyEvents: [
			{
				title: 'Ravens above the road',
				description: 'The ravens circled while the party approached the bridge.',
				confidence: 'medium',
				sourceReferences: [{ transcriptSegmentId: 'segment-002' }]
			}
		],
		npcsEncountered: [
			{
				name: 'Ireena',
				description: 'Helped the party interpret the warning.',
				confidence: 'high'
			}
		],
		locationsVisited: [
			{
				name: 'Old bridge',
				description: 'A crossing marked by worn pillar runes.',
				confidence: 'high'
			}
		],
		questUpdates: [
			{
				title: 'Find the relic',
				description: 'The runes pointed toward the chapel.',
				confidence: 'medium'
			}
		],
		lootRewards: [
			{
				title: 'Silver key',
				description: 'Recovered from the raven-marked satchel.',
				confidence: 'medium'
			}
		],
		characterMoments: [
			{
				title: 'Nadia refused the bargain',
				description: 'Nadia chose not to trade the relic map.',
				involvedNames: ['Nadia'],
				confidence: 'high'
			}
		],
		unresolvedQuestions: [
			{
				title: 'Raven warning',
				description: 'The sender of the warning remains unknown.',
				confidence: 'low'
			}
		],
		nextSessionHooks: [
			{
				title: 'Return to the chapel',
				description: 'Follow the rune clue before nightfall.',
				confidence: 'medium'
			}
		]
	};
}

function campaignLogCommand(): RunCampaignLogGenerationStepCommand {
	return {
		jobId: processingJobId('processing-job-001'),
		attemptId: processingAttemptId('processing-attempt-001'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		transcript: {
			transcriptReferenceId: transcriptDraftReferenceId('transcript-draft-001'),
			language: 'fr'
		},
		vocabularyContext: {
			primaryLanguage: 'fr',
			preferredVocabulary: [{ text: 'Barovie' }]
		}
	};
}
