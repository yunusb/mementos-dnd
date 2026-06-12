import { describe, expect, it } from 'vitest';

import { createCampaignRecordServiceApi } from './service';
import { draftTranscriptMaterial, type DraftTranscriptMaterialWrite } from './domain/entities';
import { campaignId, campaignSessionId } from './domain/value-objects';
import { InvalidCampaignRecordValueError } from './domain/errors';
import type { DraftTranscriptMaterialWriter } from './spi';
import { denyAllCampaignRecordSpi } from './spi';

class FakeDraftTranscriptMaterialWriter implements DraftTranscriptMaterialWriter {
	readonly writes: DraftTranscriptMaterialWrite[] = [];

	async saveDraftTranscriptMaterial(write: DraftTranscriptMaterialWrite): Promise<void> {
		this.writes.push(write);
	}
}

describe('Campaign Record draft transcript material core', () => {
	it('stores draft transcript material with named and placeholder speaker labels', async () => {
		const ids = testIds();
		const draftTranscripts = new FakeDraftTranscriptMaterialWriter();
		const service = createCampaignRecordServiceApi({
			...denyAllCampaignRecordSpi,
			draftTranscripts
		});
		const transcript = draftTranscriptMaterial({
			language: 'fr',
			sourceRawAudioReferenceId: 'raw-audio-001',
			updatedAt: '2026-06-12T15:00:00.000Z',
			segments: [
				{
					startOffsetSeconds: 0,
					endOffsetSeconds: 4.5,
					speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
					text: 'We reached the old bridge before dawn.'
				},
				{
					startOffsetSeconds: 4.5,
					endOffsetSeconds: 8,
					speakerLabel: { kind: 'named', label: 'Clara' },
					text: 'I checked the runes on the pillar.'
				}
			]
		}).transcript;

		const result = await service.storeDraftTranscript({
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			transcript
		});

		expect(result).toStrictEqual({ ok: true });
		expect(draftTranscripts.writes).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				transcript
			}
		]);
	});

	it('keeps transcript availability when reliable speaker labels are unavailable', () => {
		const material = draftTranscriptMaterial({
			language: 'fr',
			updatedAt: '2026-06-12T15:00:00.000Z',
			segments: [
				{
					startOffsetSeconds: 0,
					endOffsetSeconds: 4.5,
					text: 'We reached the old bridge before dawn.'
				},
				{
					startOffsetSeconds: 4.5,
					endOffsetSeconds: 8,
					text: 'The ravens circled above the road.'
				}
			]
		});

		expect(material.transcript.speakerLabelState).toBe('unavailable');
		expect(material.transcript.content).toBe(
			'We reached the old bridge before dawn.\nThe ravens circled above the road.'
		);
	});

	it('rejects empty draft transcript material', () => {
		expect(() => draftTranscriptMaterial({ segments: [] })).toThrow(
			InvalidCampaignRecordValueError
		);
		expect(() =>
			draftTranscriptMaterial({
				segments: [
					{
						text: '   '
					}
				]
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
