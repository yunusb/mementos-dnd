import { describe, expect, it } from 'vitest';

import { createCampaignRecordServiceApi } from './service';
import {
	authenticatedPerson,
	draftTranscriptMaterial,
	type CampaignSessionSummary,
	type DraftTranscriptMaterialWrite
} from './domain/entities';
import { authenticatedPersonId, campaignId, campaignSessionId } from './domain/value-objects';
import type {
	CampaignMaterialReadAuthorization,
	CampaignRecordAccessDecision,
	CampaignRecordAccessPort,
	CampaignSessionReadAuthorization,
	DraftTranscriptSpeakerLabelMappingRecord,
	DraftTranscriptSpeakerLabelMappingRepository,
	SessionMaterialsLookup,
	VisibleCampaignSessionsAuthorization
} from './spi';
import type { ClockPort } from './spi';

class FakeCampaignRecordAccessPort implements CampaignRecordAccessPort {
	readonly materialChecks: CampaignMaterialReadAuthorization[] = [];
	readonly sessionChecks: CampaignSessionReadAuthorization[] = [];

	constructor(
		private readonly decision: CampaignRecordAccessDecision = {
			allowed: true,
			reason: 'campaign_member'
		}
	) {}

	async authorizeSessionRead(
		query: CampaignSessionReadAuthorization
	): Promise<CampaignRecordAccessDecision> {
		this.sessionChecks.push(query);
		return this.decision;
	}

	async authorizeMaterialRead(
		query: CampaignMaterialReadAuthorization
	): Promise<CampaignRecordAccessDecision> {
		this.materialChecks.push(query);
		return this.decision;
	}

	async filterVisibleSessions(
		query: VisibleCampaignSessionsAuthorization
	): Promise<{ visibleSessions: CampaignSessionSummary[] }> {
		return {
			visibleSessions: this.decision.allowed ? [...query.sessions] : []
		};
	}
}

class FakeDraftTranscriptSpeakerLabelMappingRepository implements DraftTranscriptSpeakerLabelMappingRepository {
	readonly lookups: SessionMaterialsLookup[] = [];
	readonly saves: DraftTranscriptMaterialWrite[] = [];

	constructor(private record: DraftTranscriptSpeakerLabelMappingRecord) {}

	async getCurrentDraftTranscript(
		lookup: SessionMaterialsLookup
	): Promise<DraftTranscriptSpeakerLabelMappingRecord> {
		this.lookups.push(lookup);
		return this.record;
	}

	async saveMappedDraftTranscriptSpeakerLabels(write: DraftTranscriptMaterialWrite): Promise<void> {
		this.saves.push(write);
		this.record = {
			status: 'found',
			transcript: write.transcript
		};
	}
}

class FixedClock implements ClockPort {
	constructor(private readonly timestamp: string) {}

	now(): string {
		return this.timestamp;
	}
}

describe('Campaign Record draft transcript speaker-label mapping core', () => {
	it('lets a member map current speaker labels as the saved draft transcript labels', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const access = new FakeCampaignRecordAccessPort();
		const speakerLabels = new FakeDraftTranscriptSpeakerLabelMappingRepository({
			status: 'found',
			transcript: currentTranscript()
		});
		const service = createCampaignRecordServiceApi({
			access,
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			draftTranscriptSpeakerLabels: speakerLabels,
			clock: new FixedClock('2026-06-14T11:00:00.000Z')
		});

		const result = await service.mapDraftTranscriptSpeakerLabels({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			mappings: [
				{
					currentLabel: { kind: 'placeholder', label: 'Speaker 1' },
					mappedLabel: 'Ysolde'
				},
				{
					currentLabel: { kind: 'named', label: 'Clara' },
					mappedLabel: 'Lady Clara'
				}
			]
		});

		const mappedTranscript = {
			content:
				'We reached the old bridge before dawn.\nI checked the runes on the pillar.\nThe ravens circled above the road.',
			language: 'fr',
			updatedAt: '2026-06-14T11:00:00.000Z',
			sourceRawAudioReferenceId: 'raw-audio-session-001',
			speakerLabelState: 'best_effort',
			segments: [
				{
					startOffsetSeconds: 0,
					endOffsetSeconds: 4,
					speakerLabel: { kind: 'named', label: 'Ysolde' },
					text: 'We reached the old bridge before dawn.'
				},
				{
					startOffsetSeconds: 4,
					endOffsetSeconds: 8,
					speakerLabel: { kind: 'named', label: 'Lady Clara' },
					text: 'I checked the runes on the pillar.'
				},
				{
					startOffsetSeconds: 8,
					endOffsetSeconds: 12,
					speakerLabel: { kind: 'placeholder', label: 'Speaker 2' },
					text: 'The ravens circled above the road.'
				}
			]
		};
		expect(result).toStrictEqual({
			ok: true,
			transcript: mappedTranscript
		});
		expect(access.materialChecks).toStrictEqual([
			{
				person: authenticatedPerson(ids.memberId),
				material: {
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					materialType: 'draft_transcript'
				},
				action: 'read'
			}
		]);
		expect(speakerLabels.lookups).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			}
		]);
		expect(speakerLabels.saves).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				transcript: mappedTranscript
			}
		]);
	});

	it('allows multiple current labels to map to the same displayed name', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const speakerLabels = new FakeDraftTranscriptSpeakerLabelMappingRepository({
			status: 'found',
			transcript: currentTranscript()
		});
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			draftTranscriptSpeakerLabels: speakerLabels,
			clock: new FixedClock('2026-06-14T11:05:00.000Z')
		});

		const result = await service.mapDraftTranscriptSpeakerLabels({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			mappings: [
				{
					currentLabel: { kind: 'placeholder', label: 'Speaker 1' },
					mappedLabel: 'Ysolde'
				},
				{
					currentLabel: { kind: 'placeholder', label: 'Speaker 2' },
					mappedLabel: 'Ysolde'
				}
			]
		});

		expect(result.ok).toBe(true);
		expect(
			speakerLabels.saves[0]?.transcript.segments.map((segment) => segment.speakerLabel)
		).toStrictEqual([
			{ kind: 'named', label: 'Ysolde' },
			{ kind: 'named', label: 'Clara' },
			{ kind: 'named', label: 'Ysolde' }
		]);
	});

	it('returns unavailable without saving when no reliable speaker labels exist', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const speakerLabels = new FakeDraftTranscriptSpeakerLabelMappingRepository({
			status: 'found',
			transcript: noSpeakerLabelsTranscript()
		});
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			draftTranscriptSpeakerLabels: speakerLabels
		});

		const result = await service.mapDraftTranscriptSpeakerLabels({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			mappings: [
				{
					currentLabel: { kind: 'placeholder', label: 'Speaker 1' },
					mappedLabel: 'Ysolde'
				}
			]
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'draft_transcript_unavailable'
		});
		expect(speakerLabels.saves).toStrictEqual([]);
	});

	it('rejects blank and unsupported label mappings without saving', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const access = new FakeCampaignRecordAccessPort();
		const speakerLabels = new FakeDraftTranscriptSpeakerLabelMappingRepository({
			status: 'found',
			transcript: currentTranscript()
		});
		const service = createCampaignRecordServiceApi({
			access,
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			draftTranscriptSpeakerLabels: speakerLabels
		});

		await expect(
			service.mapDraftTranscriptSpeakerLabels({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				mappings: [
					{
						currentLabel: { kind: 'placeholder', label: 'Speaker 1' },
						mappedLabel: '   '
					}
				]
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'invalid_speaker_label_mapping'
		});
		expect(access.materialChecks).toStrictEqual([]);
		expect(speakerLabels.lookups).toStrictEqual([]);

		await expect(
			service.mapDraftTranscriptSpeakerLabels({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				mappings: [
					{
						currentLabel: { kind: 'placeholder', label: 'Speaker 99' },
						mappedLabel: 'Ysolde'
					}
				]
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'invalid_speaker_label_mapping'
		});
		expect(speakerLabels.saves).toStrictEqual([]);
	});

	it('denies non-members without loading or saving private transcript labels', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const speakerLabels = new FakeDraftTranscriptSpeakerLabelMappingRepository({
			status: 'found',
			transcript: currentTranscript()
		});
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort({
				allowed: false,
				reason: 'not_campaign_member',
				denialBehavior: 'conceal_resource'
			}),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			draftTranscriptSpeakerLabels: speakerLabels
		});

		const result = await service.mapDraftTranscriptSpeakerLabels({
			person: authenticatedPerson(ids.nonMemberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			mappings: [
				{
					currentLabel: { kind: 'placeholder', label: 'Speaker 1' },
					mappedLabel: 'Secret label'
				}
			]
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(speakerLabels.lookups).toStrictEqual([]);
		expect(speakerLabels.saves).toStrictEqual([]);
		expect(JSON.stringify(result)).not.toContain('Secret label');
	});

	it.each([
		['missing session', { status: 'session_not_found' }, { ok: false, reason: 'not_found' }],
		[
			'missing draft transcript',
			{ status: 'draft_transcript_unavailable' },
			{ ok: false, reason: 'draft_transcript_unavailable' }
		]
	] satisfies readonly [string, DraftTranscriptSpeakerLabelMappingRecord, unknown][])(
		'returns a UI-safe result when the speaker-label mapping target is %s',
		async (_name, record, expected) => {
			expect.hasAssertions();

			const ids = testIds();
			const speakerLabels = new FakeDraftTranscriptSpeakerLabelMappingRepository(record);
			const service = createCampaignRecordServiceApi({
				access: new FakeCampaignRecordAccessPort(),
				sessionMaterials: {
					getSessionMaterials: async () => null,
					listCampaignSessions: async () => []
				},
				publishedRecords: { getLatestPublishedSessionRecord: async () => null },
				draftTranscriptSpeakerLabels: speakerLabels
			});

			await expect(
				service.mapDraftTranscriptSpeakerLabels({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					mappings: [
						{
							currentLabel: { kind: 'placeholder', label: 'Speaker 1' },
							mappedLabel: 'Ysolde'
						}
					]
				})
			).resolves.toStrictEqual(expected);
			expect(speakerLabels.saves).toStrictEqual([]);
		}
	);
});

function testIds() {
	return {
		memberId: authenticatedPersonId('person-member-001'),
		nonMemberId: authenticatedPersonId('person-non-member-001'),
		campaignId: campaignId('campaign-001'),
		sessionId: campaignSessionId('session-001')
	};
}

function currentTranscript() {
	return draftTranscriptMaterial({
		language: 'fr',
		updatedAt: '2026-06-13T10:00:00.000Z',
		sourceRawAudioReferenceId: 'raw-audio-session-001',
		segments: [
			{
				startOffsetSeconds: 0,
				endOffsetSeconds: 4,
				speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
				text: 'We reached the old bridge before dawn.'
			},
			{
				startOffsetSeconds: 4,
				endOffsetSeconds: 8,
				speakerLabel: { kind: 'named', label: 'Clara' },
				text: 'I checked the runes on the pillar.'
			},
			{
				startOffsetSeconds: 8,
				endOffsetSeconds: 12,
				speakerLabel: { kind: 'placeholder', label: 'Speaker 2' },
				text: 'The ravens circled above the road.'
			}
		]
	}).transcript;
}

function noSpeakerLabelsTranscript() {
	return draftTranscriptMaterial({
		language: 'fr',
		updatedAt: '2026-06-13T10:00:00.000Z',
		sourceRawAudioReferenceId: 'raw-audio-session-001',
		segments: [
			{
				startOffsetSeconds: 0,
				endOffsetSeconds: 4,
				text: 'We reached the old bridge before dawn.'
			}
		]
	}).transcript;
}
