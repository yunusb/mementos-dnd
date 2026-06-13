import { describe, expect, it } from 'vitest';

import { createCampaignRecordServiceApi } from './service';
import { authenticatedPerson, type CampaignSessionSummary } from './domain/entities';
import { authenticatedPersonId, campaignId, campaignSessionId } from './domain/value-objects';
import type {
	CampaignMaterialReadAuthorization,
	CampaignRecordAccessDecision,
	CampaignRecordAccessPort,
	CampaignSessionReadAuthorization,
	VisibleCampaignSessionsAuthorization,
	DraftTranscriptSearchLookup,
	DraftTranscriptSearchReader,
	DraftTranscriptSearchRecord
} from './spi';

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

class FakeDraftTranscriptSearchReader implements DraftTranscriptSearchReader {
	readonly lookups: DraftTranscriptSearchLookup[] = [];

	constructor(private readonly record: DraftTranscriptSearchRecord) {}

	async searchDraftTranscript(
		lookup: DraftTranscriptSearchLookup
	): Promise<DraftTranscriptSearchRecord> {
		this.lookups.push(lookup);
		return this.record;
	}
}

describe('Campaign Record draft transcript search core', () => {
	it('lets a member search one draft transcript and returns ordered matching segments', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const search = new FakeDraftTranscriptSearchReader(searchRecord());
		const access = new FakeCampaignRecordAccessPort();
		const service = createCampaignRecordServiceApi({
			access,
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			draftTranscriptSearch: search
		});

		await expect(
			service.searchDraftTranscript({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				term: ' old bridge '
			})
		).resolves.toStrictEqual({
			ok: true,
			search: {
				term: 'old bridge',
				matchCount: 2,
				language: 'fr',
				speakerLabelState: 'best_effort',
				matches: [
					{
						segmentIndex: 0,
						text: 'We reached the old bridge before dawn.',
						startOffsetSeconds: 12,
						endOffsetSeconds: 18,
						speakerLabel: { kind: 'placeholder', label: 'Speaker 1' }
					},
					{
						segmentIndex: 2,
						text: 'The old bridge crosses the ravine.',
						startOffsetSeconds: 44,
						endOffsetSeconds: 49,
						speakerLabel: { kind: 'named', label: 'Clara' }
					}
				]
			}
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
		expect(search.lookups).toStrictEqual([
			{
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				term: 'old bridge'
			}
		]);
	});

	it('returns an explicit no-match result for an authorized member', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			draftTranscriptSearch: new FakeDraftTranscriptSearchReader({
				status: 'found',
				language: 'fr',
				speakerLabelState: 'best_effort',
				matches: []
			})
		});

		await expect(
			service.searchDraftTranscript({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				term: 'silver key'
			})
		).resolves.toStrictEqual({
			ok: true,
			search: {
				term: 'silver key',
				matchCount: 0,
				language: 'fr',
				speakerLabelState: 'best_effort',
				matches: []
			}
		});
	});

	it('rejects blank search terms before looking up transcript content', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const search = new FakeDraftTranscriptSearchReader(searchRecord());
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: {
				getSessionMaterials: async () => null,
				listCampaignSessions: async () => []
			},
			publishedRecords: { getLatestPublishedSessionRecord: async () => null },
			draftTranscriptSearch: search
		});

		await expect(
			service.searchDraftTranscript({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				term: '   '
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'invalid_search_term'
		});
		expect(search.lookups).toStrictEqual([]);
	});

	it('denies non-members without looking up transcript content or match counts', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const search = new FakeDraftTranscriptSearchReader(searchRecord());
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
			draftTranscriptSearch: search
		});

		const result = await service.searchDraftTranscript({
			person: authenticatedPerson(ids.nonMemberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			term: 'old bridge'
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(search.lookups).toStrictEqual([]);
		expect(JSON.stringify(result)).not.toContain('old bridge');
		expect(JSON.stringify(result)).not.toContain('matchCount');
	});

	it.each([
		['missing session', { status: 'session_not_found' }, { ok: false, reason: 'not_found' }],
		[
			'missing draft transcript',
			{ status: 'draft_transcript_unavailable' },
			{ ok: false, reason: 'draft_transcript_unavailable' }
		]
	] satisfies readonly [string, DraftTranscriptSearchRecord, unknown][])(
		'returns a UI-safe result when the transcript search target is %s',
		async (_name, record, expected) => {
			expect.hasAssertions();

			const ids = testIds();
			const service = createCampaignRecordServiceApi({
				access: new FakeCampaignRecordAccessPort(),
				sessionMaterials: {
					getSessionMaterials: async () => null,
					listCampaignSessions: async () => []
				},
				publishedRecords: { getLatestPublishedSessionRecord: async () => null },
				draftTranscriptSearch: new FakeDraftTranscriptSearchReader(record)
			});

			await expect(
				service.searchDraftTranscript({
					person: authenticatedPerson(ids.memberId),
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					term: 'old bridge'
				})
			).resolves.toStrictEqual(expected);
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

function searchRecord(): DraftTranscriptSearchRecord {
	return {
		status: 'found',
		language: 'fr',
		speakerLabelState: 'best_effort',
		matches: [
			{
				segmentIndex: 0,
				text: 'We reached the old bridge before dawn.',
				startOffsetSeconds: 12,
				endOffsetSeconds: 18,
				speakerLabel: { kind: 'placeholder', label: 'Speaker 1' }
			},
			{
				segmentIndex: 2,
				text: 'The old bridge crosses the ravine.',
				startOffsetSeconds: 44,
				endOffsetSeconds: 49,
				speakerLabel: { kind: 'named', label: 'Clara' }
			}
		]
	};
}
