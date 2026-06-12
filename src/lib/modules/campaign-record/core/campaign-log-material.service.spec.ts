import { describe, expect, it } from 'vitest';

import { createCampaignRecordServiceApi } from './service';
import {
	draftCampaignLogMaterial,
	type DraftCampaignLogSections,
	type DraftCampaignLogMaterialWrite
} from './domain/entities';
import { campaignId, campaignSessionId } from './domain/value-objects';
import { InvalidCampaignRecordValueError } from './domain/errors';
import { denyAllCampaignRecordSpi, type DraftCampaignLogMaterialWriter } from './spi';

class FakeDraftCampaignLogMaterialWriter implements DraftCampaignLogMaterialWriter {
	readonly writes: DraftCampaignLogMaterialWrite[] = [];

	async saveDraftCampaignLogMaterial(write: DraftCampaignLogMaterialWrite): Promise<void> {
		this.writes.push(write);
	}
}

describe('Campaign Record draft campaign-log material core', () => {
	it('stores structured draft campaign-log material with all MVP sections', async () => {
		const ids = testIds();
		const draftCampaignLogs = new FakeDraftCampaignLogMaterialWriter();
		const service = createCampaignRecordServiceApi({
			...denyAllCampaignRecordSpi,
			draftCampaignLogs
		});
		const campaignLog = draftCampaignLogMaterial({
			schemaVersion: 'campaign_log.v1',
			language: 'fr',
			updatedAt: '2026-06-12T16:00:00.000Z',
			sourceTranscriptReferenceId: 'transcript-draft-001',
			sections: campaignLogSections(),
			uncertainties: [
				{
					description: 'The transcript does not identify who sent the raven warning.',
					confidence: 'low',
					sourceReferences: [{ transcriptSegmentId: 'segment-003' }]
				}
			]
		}).campaignLog;

		const result = await service.storeDraftCampaignLog({
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			campaignLog
		});

		expect(result).toStrictEqual({ ok: true });
		expect(draftCampaignLogs.writes).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				campaignLog
			}
		]);
	});

	it('keeps empty required sections explicit', () => {
		const material = draftCampaignLogMaterial({
			schemaVersion: 'campaign_log.v1',
			language: 'fr',
			sections: {
				...campaignLogSections(),
				lootRewards: []
			},
			uncertainties: []
		});

		expect(material.campaignLog.sections.lootRewards).toStrictEqual([]);
		expect(material.campaignLog.content).toContain('Loot / rewards');
	});

	it('rejects omitted sections and blank generated content', () => {
		expect(() =>
			draftCampaignLogMaterial({
				schemaVersion: 'campaign_log.v1',
				language: 'fr',
				sections: {
					...campaignLogSections(),
					keyEvents: undefined
				} as unknown as DraftCampaignLogSections,
				uncertainties: []
			})
		).toThrow(InvalidCampaignRecordValueError);

		expect(() =>
			draftCampaignLogMaterial({
				schemaVersion: 'campaign_log.v1',
				language: 'fr',
				sections: {
					...campaignLogSections(),
					recap: { description: '   ' }
				},
				uncertainties: []
			})
		).toThrow(InvalidCampaignRecordValueError);
	});

	it('rejects invalid confidence and malformed source references', () => {
		expect(() =>
			draftCampaignLogMaterial({
				schemaVersion: 'campaign_log.v1',
				language: 'fr',
				sections: {
					...campaignLogSections(),
					keyEvents: [
						{
							description: 'The ravens circled above the road.',
							confidence: 'certain' as 'medium'
						}
					]
				},
				uncertainties: []
			})
		).toThrow(InvalidCampaignRecordValueError);

		expect(() =>
			draftCampaignLogMaterial({
				schemaVersion: 'campaign_log.v1',
				language: 'fr',
				sections: {
					...campaignLogSections(),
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
				},
				uncertainties: []
			})
		).toThrow(InvalidCampaignRecordValueError);

		expect(() =>
			draftCampaignLogMaterial({
				schemaVersion: 'campaign_log.v1',
				language: 'fr',
				sections: campaignLogSections(),
				uncertainties: undefined as unknown as []
			})
		).toThrow(InvalidCampaignRecordValueError);
	});
});

function testIds() {
	return {
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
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
