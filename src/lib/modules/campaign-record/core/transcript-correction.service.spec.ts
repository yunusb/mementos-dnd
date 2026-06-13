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
	DraftTranscriptCorrectionRecord,
	DraftTranscriptCorrectionRepository,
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

class FakeDraftTranscriptCorrectionRepository implements DraftTranscriptCorrectionRepository {
	readonly lookups: SessionMaterialsLookup[] = [];
	readonly saves: DraftTranscriptMaterialWrite[] = [];

	constructor(private record: DraftTranscriptCorrectionRecord) {}

	async getCurrentDraftTranscript(
		lookup: SessionMaterialsLookup
	): Promise<DraftTranscriptCorrectionRecord> {
		this.lookups.push(lookup);
		return this.record;
	}

	async saveCorrectedDraftTranscriptMaterial(write: DraftTranscriptMaterialWrite): Promise<void> {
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

describe('Campaign Record draft transcript correction core', () => {
	it('lets a member save corrected transcript text as the current draft transcript', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const access = new FakeCampaignRecordAccessPort();
		const corrections = new FakeDraftTranscriptCorrectionRepository({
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
			draftTranscriptCorrections: corrections,
			clock: new FixedClock('2026-06-14T10:00:00.000Z')
		});

		const result = await service.correctDraftTranscriptText({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			correctedSegments: [
				{ text: 'Nous avons atteint le vieux pont avant l aube.' },
				{ text: 'Clara examine les runes sur le pilier.' }
			]
		});

		const correctedTranscript = {
			content:
				'Nous avons atteint le vieux pont avant l aube.\nClara examine les runes sur le pilier.',
			language: 'fr',
			updatedAt: '2026-06-14T10:00:00.000Z',
			sourceRawAudioReferenceId: 'raw-audio-session-001',
			speakerLabelState: 'best_effort',
			segments: [
				{
					startOffsetSeconds: 0,
					endOffsetSeconds: 4,
					speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
					text: 'Nous avons atteint le vieux pont avant l aube.'
				},
				{
					startOffsetSeconds: 4,
					endOffsetSeconds: 8,
					speakerLabel: { kind: 'named', label: 'Clara' },
					text: 'Clara examine les runes sur le pilier.'
				}
			]
		};
		expect(result).toStrictEqual({
			ok: true,
			transcript: correctedTranscript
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
		expect(corrections.lookups).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			}
		]);
		expect(corrections.saves).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				transcript: correctedTranscript
			}
		]);
	});

	it('rejects blank corrected text without saving transcript content', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const access = new FakeCampaignRecordAccessPort();
		const corrections = new FakeDraftTranscriptCorrectionRepository({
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
			draftTranscriptCorrections: corrections
		});

		const result = await service.correctDraftTranscriptText({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			correctedSegments: [{ text: '   ' }, { text: 'Clara examines the runes.' }]
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'invalid_transcript_correction'
		});
		expect(access.materialChecks).toStrictEqual([]);
		expect(corrections.lookups).toStrictEqual([]);
		expect(corrections.saves).toStrictEqual([]);
	});

	it('rejects a correction that does not match the current transcript segment shape', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const corrections = new FakeDraftTranscriptCorrectionRepository({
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
			draftTranscriptCorrections: corrections
		});

		const result = await service.correctDraftTranscriptText({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			correctedSegments: [{ text: 'Only one corrected segment.' }]
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'invalid_transcript_correction'
		});
		expect(corrections.saves).toStrictEqual([]);
	});

	it('denies non-members without loading or saving private transcript content', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const corrections = new FakeDraftTranscriptCorrectionRepository({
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
			draftTranscriptCorrections: corrections
		});

		const result = await service.correctDraftTranscriptText({
			person: authenticatedPerson(ids.nonMemberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			correctedSegments: [
				{ text: 'Secret corrected bridge detail.' },
				{ text: 'Secret corrected rune detail.' }
			]
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(corrections.lookups).toStrictEqual([]);
		expect(corrections.saves).toStrictEqual([]);
		expect(JSON.stringify(result)).not.toContain('Secret corrected');
	});

	it.each([
		['missing session', { status: 'session_not_found' }, { ok: false, reason: 'not_found' }],
		[
			'missing draft transcript',
			{ status: 'draft_transcript_unavailable' },
			{ ok: false, reason: 'draft_transcript_unavailable' }
		]
	] satisfies readonly [string, DraftTranscriptCorrectionRecord, unknown][])(
		'returns a UI-safe result when the correction target is %s',
		async (_name, record, expected) => {
			expect.hasAssertions();

			const ids = testIds();
			const corrections = new FakeDraftTranscriptCorrectionRepository(record);
			const service = createCampaignRecordServiceApi({
				access: new FakeCampaignRecordAccessPort(),
				sessionMaterials: {
					getSessionMaterials: async () => null,
					listCampaignSessions: async () => []
				},
				publishedRecords: { getLatestPublishedSessionRecord: async () => null },
				draftTranscriptCorrections: corrections
			});

			await expect(
				service.correctDraftTranscriptText({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					correctedSegments: [
						{ text: 'Corrected bridge detail.' },
						{ text: 'Corrected rune detail.' }
					]
				})
			).resolves.toStrictEqual(expected);
			expect(corrections.saves).toStrictEqual([]);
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
			}
		]
	}).transcript;
}
