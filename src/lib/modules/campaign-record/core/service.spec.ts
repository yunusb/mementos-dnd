import { describe, expect, it } from 'vitest';

import {
	authenticatedPerson,
	campaignSession,
	campaignMaterialTypes,
	draftCampaignLogMaterial,
	type CampaignRecordMaterial,
	type DraftCampaignLogSections,
	type CampaignSessionMaterials,
	type CampaignSessionSummary,
	type PublishedSessionRecord
} from './domain/entities';
import { InvalidCampaignRecordValueError } from './domain/errors';
import {
	authenticatedPersonId,
	campaignId,
	campaignRecordVersionNumber,
	campaignSessionId,
	publishedSessionRecordId,
	type CampaignSessionId
} from './domain/value-objects';
import { createCampaignRecordServiceApi } from './service';
import type {
	CampaignMaterialReadAuthorization,
	CampaignRecordAccessDeniedEvent,
	CampaignRecordAccessDecision,
	CampaignRecordAccessPort,
	CampaignRecordObservabilityPort,
	CampaignSessionReadAuthorization,
	CampaignSessionsLookup,
	LatestPublishedSessionRecordLookup,
	LatestPublishedSessionRecordReader,
	SessionProcessingStatusLookup,
	SessionProcessingStatusReader,
	SessionProcessingStatusSnapshot,
	SessionMaterialReader,
	SessionMaterialsLookup,
	VisibleCampaignSessionsAuthorization
} from './spi';
import { emptyLatestPublishedSessionRecordReader, emptySessionMaterialReader } from './spi';

class FakeCampaignRecordAccessPort implements CampaignRecordAccessPort {
	readonly materialChecks: CampaignMaterialReadAuthorization[] = [];
	readonly sessionChecks: CampaignSessionReadAuthorization[] = [];

	private readonly visibleSessionIds: ReadonlySet<CampaignSessionId> | null;

	constructor(
		private readonly sessionDecision: CampaignRecordAccessDecision = {
			allowed: true,
			reason: 'campaign_member'
		},
		visibleSessionIds: readonly CampaignSessionId[] | null = null,
		private readonly materialDecision: CampaignRecordAccessDecision = sessionDecision
	) {
		this.visibleSessionIds = visibleSessionIds === null ? null : new Set(visibleSessionIds);
	}

	async authorizeSessionRead(
		query: CampaignSessionReadAuthorization
	): Promise<CampaignRecordAccessDecision> {
		this.sessionChecks.push(query);
		return this.sessionDecision;
	}

	async authorizeMaterialRead(
		query: CampaignMaterialReadAuthorization
	): Promise<CampaignRecordAccessDecision> {
		this.materialChecks.push(query);
		return this.materialDecision;
	}

	async filterVisibleSessions(
		query: VisibleCampaignSessionsAuthorization
	): Promise<{ visibleSessions: CampaignSessionSummary[] }> {
		if (this.visibleSessionIds === null) {
			return this.sessionDecision.allowed
				? { visibleSessions: [...query.sessions] }
				: { visibleSessions: [] };
		}

		return {
			visibleSessions: query.sessions.filter((session) =>
				this.visibleSessionIds?.has(session.sessionId)
			)
		};
	}
}

class FakeSessionMaterialReader implements SessionMaterialReader {
	getSessionMaterialsCalls = 0;

	constructor(private readonly sessions: readonly CampaignSessionMaterials[] = []) {}

	async getSessionMaterials(
		lookup: SessionMaterialsLookup
	): Promise<CampaignSessionMaterials | null> {
		this.getSessionMaterialsCalls += 1;
		return (
			this.sessions.find(
				(session) =>
					session.campaignId === lookup.campaignId && session.sessionId === lookup.sessionId
			) ?? null
		);
	}

	async listCampaignSessions(lookup: CampaignSessionsLookup): Promise<CampaignSessionSummary[]> {
		return this.sessions
			.filter((session) => session.campaignId === lookup.campaignId)
			.map((session) => ({
				campaignId: session.campaignId,
				sessionId: session.sessionId,
				title: session.title
			}));
	}
}

class FakeLatestPublishedSessionRecordReader implements LatestPublishedSessionRecordReader {
	constructor(private readonly records: readonly PublishedSessionRecord[] = []) {}

	async getLatestPublishedSessionRecord(
		lookup: LatestPublishedSessionRecordLookup
	): Promise<PublishedSessionRecord | null> {
		return (
			this.records.find(
				(record) => record.campaignId === lookup.campaignId && record.sessionId === lookup.sessionId
			) ?? null
		);
	}
}

class FakeSessionProcessingStatusReader implements SessionProcessingStatusReader {
	readonly lookups: SessionProcessingStatusLookup[] = [];

	constructor(private readonly statuses: readonly SessionProcessingStatusSnapshot[] = []) {}

	async getLatestProcessingStatus(
		lookup: SessionProcessingStatusLookup
	): Promise<SessionProcessingStatusSnapshot | null> {
		this.lookups.push(lookup);
		return (
			this.statuses.find(
				(status) => status.campaignId === lookup.campaignId && status.sessionId === lookup.sessionId
			) ?? null
		);
	}
}

class FakeCampaignRecordObservabilityPort implements CampaignRecordObservabilityPort {
	readonly accessDeniedEvents: CampaignRecordAccessDeniedEvent[] = [];

	async recordAccessDenied(event: CampaignRecordAccessDeniedEvent): Promise<void> {
		this.accessDeniedEvents.push(event);
	}
}

describe('Campaign Record access-gated query core', () => {
	it('defaults to deny access safely when no driven adapters are wired', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const service = createCampaignRecordServiceApi();
		const person = authenticatedPerson(ids.memberId);

		await expect(
			service.openCampaignSession({
				person,
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
		await expect(
			service.listVisibleCampaignSessions({ person, campaignId: ids.campaignId })
		).resolves.toStrictEqual({ sessions: [] });
		await expect(
			service.readLatestPublishedSessionRecord({
				person,
				campaignId: ids.campaignId,
				sessionId: ids.sessionId
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	});

	it('lets an invited table member open every US-001 session material when present', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const access = new FakeCampaignRecordAccessPort();
		const service = createCampaignRecordServiceApi({
			access,
			sessionMaterials: new FakeSessionMaterialReader([completeSessionMaterials(ids)]),
			publishedRecords: new FakeLatestPublishedSessionRecordReader()
		});

		const result = await service.openCampaignSession({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result.ok).toBe(true);
		if (!result.ok) {
			return;
		}

		expect(result.session.materials.map((material) => material.materialType)).toStrictEqual([
			...campaignMaterialTypes
		]);
		expect(access.materialChecks.map((check) => check.material.materialType)).toStrictEqual([
			...campaignMaterialTypes
		]);
		expect(result.session.materials[0]).toMatchObject({
			materialType: 'raw_audio',
			rawAudio: {
				referenceId: 'raw-audio-session-001',
				fileName: 'session-001.webm',
				contentType: 'audio/webm',
				durationSeconds: 7200
			}
		});
		expect('url' in result.session.materials[0]).toBe(false);
		expect('downloadUrl' in result.session.materials[0]).toBe(false);
		const transcriptMaterial = result.session.materials.find(
			(material) => material.materialType === 'draft_transcript'
		);
		expect(transcriptMaterial).toMatchObject({
			materialType: 'draft_transcript',
			transcript: {
				content: 'A draft transcript for the table.',
				language: 'fr',
				updatedAt: '2026-06-06T18:30:00.000Z',
				sourceRawAudioReferenceId: 'raw-audio-session-001',
				speakerLabelState: 'best_effort',
				segments: [
					{
						startOffsetSeconds: 0,
						endOffsetSeconds: 4,
						speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
						text: 'A draft transcript for the table.'
					}
				]
			}
		});
		const campaignLogMaterial = result.session.materials.find(
			(material) => material.materialType === 'draft_campaign_log'
		);
		expect(campaignLogMaterial).toMatchObject({
			materialType: 'draft_campaign_log',
			campaignLog: {
				title: 'The ambush at dawn',
				content: expect.stringContaining('Next-session hooks'),
				updatedAt: '2026-06-06T19:00:00.000Z',
				schemaVersion: 'campaign_log.v1',
				language: 'fr',
				sourceTranscriptReferenceId: 'transcript-draft-session-001',
				isOfficial: false,
				sections: {
					recap: {
						description: 'The party crossed the old bridge.'
					},
					keyEvents: [
						{
							title: 'Old bridge crossing',
							description: 'The party crossed the old bridge before dawn.'
						}
					],
					lootRewards: [],
					nextSessionHooks: [
						{
							title: 'Return to the chapel',
							description: 'Follow the rune clue before nightfall.'
						}
					]
				},
				uncertainties: []
			}
		});
	});

	it.each([
		[
			'transcribing',
			processingStatus('transcribing'),
			{
				status: 'transcribing',
				label: 'Transcribing',
				updatedAt: '2026-06-12T15:00:00.000Z'
			}
		],
		[
			'generating campaign log',
			processingStatus('generating_campaign_log'),
			{
				status: 'generating_campaign_log',
				label: 'Generating Campaign Log',
				updatedAt: '2026-06-12T15:00:00.000Z'
			}
		],
		[
			'ready for review',
			processingStatus('ready_for_review'),
			{
				status: 'ready_for_review',
				label: 'Ready for Review',
				updatedAt: '2026-06-12T15:00:00.000Z'
			}
		],
		[
			'failed transcription',
			processingStatus('failed', 'transcription'),
			{
				status: 'failed',
				label: 'Failed',
				failedStep: 'transcription',
				failedStepLabel: 'Transcription',
				updatedAt: '2026-06-12T15:00:00.000Z'
			}
		],
		[
			'failed campaign-log generation',
			processingStatus('failed', 'campaign_log_generation'),
			{
				status: 'failed',
				label: 'Failed',
				failedStep: 'campaign_log_generation',
				failedStepLabel: 'Campaign Log Generation',
				updatedAt: '2026-06-12T15:00:00.000Z'
			}
		]
	])('adds %s processing status to member session detail', async (_, status, expectedView) => {
		expect.hasAssertions();

		const ids = testIds();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: new FakeSessionMaterialReader([completeSessionMaterials(ids)]),
			publishedRecords: new FakeLatestPublishedSessionRecordReader(),
			processingStatuses: new FakeSessionProcessingStatusReader([status])
		});

		const result = await service.openCampaignSession({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toMatchObject({
			ok: true,
			session: {
				processingStatus: expectedView
			}
		});
	});

	it('returns not found when an authorized member opens an unknown session', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: emptySessionMaterialReader,
			publishedRecords: new FakeLatestPublishedSessionRecordReader()
		});

		const result = await service.openCampaignSession({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'not_found'
		});
	});

	it('denies direct session open for a non-member without loading private materials', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const materials = new FakeSessionMaterialReader([completeSessionMaterials(ids)]);
		const statuses = new FakeSessionProcessingStatusReader([processingStatus('transcribing')]);
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort({
				allowed: false,
				reason: 'not_campaign_member',
				denialBehavior: 'conceal_resource'
			}),
			sessionMaterials: materials,
			publishedRecords: new FakeLatestPublishedSessionRecordReader(),
			processingStatuses: statuses
		});

		const result = await service.openCampaignSession({
			person: authenticatedPerson(ids.nonMemberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(materials.getSessionMaterialsCalls).toBe(0);
		expect(statuses.lookups).toStrictEqual([]);
	});

	it('records redacted access-denial observability without private material content', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const observability = new FakeCampaignRecordObservabilityPort();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort({
				allowed: false,
				reason: 'not_campaign_member',
				denialBehavior: 'conceal_resource'
			}),
			sessionMaterials: new FakeSessionMaterialReader([completeSessionMaterials(ids)]),
			publishedRecords: new FakeLatestPublishedSessionRecordReader(),
			observability
		});

		await service.openCampaignSession({
			person: authenticatedPerson(ids.nonMemberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(observability.accessDeniedEvents).toStrictEqual([
			{
				personId: ids.nonMemberId,
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				targetType: 'campaign_session',
				action: 'read',
				accessReason: 'not_campaign_member',
				denialBehavior: 'conceal_resource',
				failureClass: 'authorization_denied'
			}
		]);
		expect(JSON.stringify(observability.accessDeniedEvents)).not.toContain(
			'A draft transcript for the table.'
		);
		expect(JSON.stringify(observability.accessDeniedEvents)).not.toContain(
			'The party crossed the old bridge.'
		);
		expect(JSON.stringify(observability.accessDeniedEvents)).not.toContain(
			'Latest official account.'
		);
	});

	it('denies a session open when a present material fails authorization', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const observability = new FakeCampaignRecordObservabilityPort();
		const access = new FakeCampaignRecordAccessPort(
			{
				allowed: true,
				reason: 'campaign_member'
			},
			null,
			{
				allowed: false,
				reason: 'not_campaign_member',
				denialBehavior: 'conceal_resource'
			}
		);
		const service = createCampaignRecordServiceApi({
			access,
			sessionMaterials: new FakeSessionMaterialReader([completeSessionMaterials(ids)]),
			publishedRecords: new FakeLatestPublishedSessionRecordReader(),
			observability
		});

		const result = await service.openCampaignSession({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(access.materialChecks).toHaveLength(1);
		expect(observability.accessDeniedEvents).toStrictEqual([
			{
				personId: ids.memberId,
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				targetType: 'campaign_material',
				materialType: 'raw_audio',
				action: 'read',
				accessReason: 'not_campaign_member',
				denialBehavior: 'conceal_resource',
				failureClass: 'authorization_denied'
			}
		]);
		expect(JSON.stringify(observability.accessDeniedEvents)).not.toContain(
			'A draft transcript for the table.'
		);
		expect(JSON.stringify(observability.accessDeniedEvents)).not.toContain(
			'The party crossed the old bridge.'
		);
	});

	it('excludes private sessions from non-member discovery and listing paths', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const hiddenSessionId = campaignSessionId('session-hidden');
		const statuses = new FakeSessionProcessingStatusReader([processingStatus('transcribing')]);
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(
				{
					allowed: false,
					reason: 'not_campaign_member',
					denialBehavior: 'conceal_resource'
				},
				[]
			),
			sessionMaterials: new FakeSessionMaterialReader([
				completeSessionMaterials(ids),
				{
					campaignId: ids.campaignId,
					sessionId: hiddenSessionId,
					title: 'Hidden session',
					materials: []
				}
			]),
			publishedRecords: new FakeLatestPublishedSessionRecordReader(),
			processingStatuses: statuses
		});

		const result = await service.listVisibleCampaignSessions({
			person: authenticatedPerson(ids.nonMemberId),
			campaignId: ids.campaignId
		});

		expect(result.sessions).toStrictEqual([]);
		expect(statuses.lookups).toStrictEqual([]);
	});

	it('lists visible member sessions with latest official published metadata', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const latestRecord = latestPublishedRecord(ids);
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(
				{
					allowed: true,
					reason: 'campaign_member'
				},
				[ids.sessionId]
			),
			sessionMaterials: new FakeSessionMaterialReader([completeSessionMaterials(ids)]),
			publishedRecords: new FakeLatestPublishedSessionRecordReader([latestRecord]),
			processingStatuses: new FakeSessionProcessingStatusReader([
				processingStatus('ready_for_review')
			])
		});

		const result = await service.listVisibleCampaignSessions({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId
		});

		expect(result.sessions).toStrictEqual([
			{
				...campaignSession({
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					title: 'Session 1'
				}),
				latestPublishedRecord: {
					recordId: latestRecord.recordId,
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					versionNumber: campaignRecordVersionNumber(2),
					title: 'The ambush at dawn',
					publishedAt: '2026-06-06T19:30:00.000Z',
					isOfficial: true
				},
				processingStatus: {
					status: 'ready_for_review',
					label: 'Ready for Review',
					updatedAt: '2026-06-12T15:00:00.000Z'
				}
			}
		]);
		expect(JSON.stringify(result)).not.toContain('The party crossed the old bridge');
		expect(JSON.stringify(result)).not.toContain('Return to the chapel');
	});

	it('marks the latest published version as the official member-facing session record', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const latestRecord = latestPublishedRecord(ids);
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: new FakeSessionMaterialReader([completeSessionMaterials(ids)]),
			publishedRecords: new FakeLatestPublishedSessionRecordReader([latestRecord])
		});

		const result = await service.readLatestPublishedSessionRecord({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result.ok).toBe(true);
		if (!result.ok) {
			return;
		}

		expect(result.record).toStrictEqual({
			recordId: latestRecord.recordId,
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			versionNumber: campaignRecordVersionNumber(2),
			title: 'The ambush at dawn',
			publishedAt: '2026-06-06T19:30:00.000Z',
			isOfficial: true
		});
	});

	it('returns no latest published record metadata when the session has no publication yet', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: new FakeSessionMaterialReader([completeSessionMaterials(ids)]),
			publishedRecords: emptyLatestPublishedSessionRecordReader
		});

		const result = await service.readLatestPublishedSessionRecord({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toStrictEqual({
			ok: true,
			record: null
		});
	});

	it('rejects invalid campaign record value objects', () => {
		expect.hasAssertions();

		expect(() => campaignId('   ')).toThrow(InvalidCampaignRecordValueError);
		expect(() => campaignRecordVersionNumber(0)).toThrow(InvalidCampaignRecordValueError);
	});
});

function testIds() {
	return {
		memberId: authenticatedPersonId('person-member'),
		nonMemberId: authenticatedPersonId('person-non-member'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
	};
}

function completeSessionMaterials(ids: ReturnType<typeof testIds>): CampaignSessionMaterials {
	return {
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		title: 'Session 1',
		materials: [
			{
				materialType: 'raw_audio',
				rawAudio: {
					referenceId: 'raw-audio-session-001',
					fileName: 'session-001.webm',
					contentType: 'audio/webm',
					durationSeconds: 7200
				}
			},
			{
				materialType: 'draft_transcript',
				transcript: {
					content: 'A draft transcript for the table.',
					language: 'fr',
					updatedAt: '2026-06-06T18:30:00.000Z',
					sourceRawAudioReferenceId: 'raw-audio-session-001',
					speakerLabelState: 'best_effort',
					segments: [
						{
							startOffsetSeconds: 0,
							endOffsetSeconds: 4,
							speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
							text: 'A draft transcript for the table.'
						}
					]
				}
			},
			{
				materialType: 'draft_campaign_log',
				campaignLog: draftCampaignLogMaterial({
					schemaVersion: 'campaign_log.v1',
					title: 'The ambush at dawn',
					language: 'fr',
					updatedAt: '2026-06-06T19:00:00.000Z',
					sourceTranscriptReferenceId: 'transcript-draft-session-001',
					sections: campaignLogSections(),
					uncertainties: []
				}).campaignLog
			},
			{
				materialType: 'published_session_record',
				publishedRecord: latestPublishedRecord(ids)
			}
		] satisfies CampaignRecordMaterial[]
	};
}

function campaignLogSections(): DraftCampaignLogSections {
	return {
		recap: {
			description: 'The party crossed the old bridge.'
		},
		keyEvents: [
			{
				title: 'Old bridge crossing',
				description: 'The party crossed the old bridge before dawn.'
			}
		],
		npcsEncountered: [
			{
				name: 'Ireena',
				description: 'Helped the party interpret the warning.'
			}
		],
		locationsVisited: [
			{
				name: 'Old bridge',
				description: 'A crossing marked by worn pillar runes.'
			}
		],
		questUpdates: [
			{
				title: 'Find the relic',
				description: 'The runes pointed toward the chapel.'
			}
		],
		lootRewards: [],
		characterMoments: [
			{
				title: 'Nadia refused the bargain',
				description: 'Nadia chose not to trade the relic map.',
				involvedNames: ['Nadia']
			}
		],
		unresolvedQuestions: [
			{
				title: 'Raven warning',
				description: 'The sender of the warning remains unknown.'
			}
		],
		nextSessionHooks: [
			{
				title: 'Return to the chapel',
				description: 'Follow the rune clue before nightfall.'
			}
		]
	};
}

function latestPublishedRecord(ids: ReturnType<typeof testIds>): PublishedSessionRecord {
	return {
		recordId: publishedSessionRecordId('published-session-record-002'),
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		versionNumber: campaignRecordVersionNumber(2),
		title: 'The ambush at dawn',
		body: 'The official account of session 1.',
		publishedAt: '2026-06-06T19:30:00.000Z'
	};
}

function processingStatus(
	status: SessionProcessingStatusSnapshot['status'],
	failedStep?: SessionProcessingStatusSnapshot['failedStep']
): SessionProcessingStatusSnapshot {
	const ids = testIds();

	return {
		campaignId: ids.campaignId,
		sessionId: ids.sessionId,
		status,
		failedStep,
		updatedAt: '2026-06-12T15:00:00.000Z'
	};
}
