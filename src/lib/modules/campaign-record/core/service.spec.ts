import { describe, expect, it } from 'vitest';

import {
	authenticatedPerson,
	campaignSession,
	campaignMaterialTypes,
	draftCampaignLogMaterial,
	type CampaignSummary,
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
	sessionAudioUploadAttemptId,
	campaignVocabularyHintId,
	type CampaignId,
	type CampaignSessionId
} from './domain/value-objects';
import { createCampaignRecordServiceApi } from './service';
import type {
	CampaignMaterialReadAuthorization,
	CampaignRecordAccessDeniedEvent,
	CampaignRecordAccessDecision,
	CampaignRecordAccessPort,
	CampaignRecordObservabilityPort,
	CampaignRecordCreatorMembershipPort,
	CampaignStartRepository,
	CampaignSessionReadAuthorization,
	CampaignSessionsMaintainAuthorization,
	CampaignSessionsLookup,
	CreateCampaignRequest,
	CreateCampaignSessionRequest,
	LatestPublishedSessionRecordLookup,
	LatestPublishedSessionRecordReader,
	SessionProcessingStatusLookup,
	SessionProcessingActivationReader,
	SessionProcessingActivationSnapshot,
	SessionProcessingStatusReader,
	SessionProcessingStatusSnapshot,
	SessionMaterialReader,
	SessionMaterialsLookup,
	VisibleCampaignsAuthorization,
	VisibleCampaignSessionsAuthorization
} from './spi';
import { emptyLatestPublishedSessionRecordReader, emptySessionMaterialReader } from './spi';

class FakeCampaignRecordAccessPort implements CampaignRecordAccessPort {
	readonly campaignChecks: CampaignSessionsMaintainAuthorization[] = [];
	readonly materialChecks: CampaignMaterialReadAuthorization[] = [];
	readonly sessionChecks: CampaignSessionReadAuthorization[] = [];

	private readonly visibleCampaignIds: ReadonlySet<CampaignId> | null;
	private readonly visibleSessionIds: ReadonlySet<CampaignSessionId> | null;

	constructor(
		private readonly sessionDecision: CampaignRecordAccessDecision = {
			allowed: true,
			reason: 'campaign_member'
		},
		visibleSessionIds: readonly CampaignSessionId[] | null = null,
		private readonly materialDecision: CampaignRecordAccessDecision = sessionDecision,
		visibleCampaignIds: readonly CampaignId[] | null = null,
		private readonly campaignDecision: CampaignRecordAccessDecision = sessionDecision
	) {
		this.visibleCampaignIds = visibleCampaignIds === null ? null : new Set(visibleCampaignIds);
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

	async authorizeCampaignSessions(
		query: CampaignSessionsMaintainAuthorization
	): Promise<CampaignRecordAccessDecision> {
		this.campaignChecks.push(query);
		return this.campaignDecision;
	}

	async filterVisibleCampaigns(
		query: VisibleCampaignsAuthorization
	): Promise<{ visibleCampaigns: CampaignSummary[] }> {
		if (this.visibleCampaignIds === null) {
			return this.sessionDecision.allowed
				? { visibleCampaigns: [...query.campaigns] }
				: { visibleCampaigns: [] };
		}

		return {
			visibleCampaigns: query.campaigns.filter((campaign) =>
				this.visibleCampaignIds?.has(campaign.campaignId)
			)
		};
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

class FakeCampaignStartRepository implements CampaignStartRepository, SessionMaterialReader {
	readonly campaigns: CampaignSummary[];
	readonly sessions: CampaignSessionMaterials[];

	constructor(
		input: {
			campaigns?: readonly CampaignSummary[];
			sessions?: readonly CampaignSessionMaterials[];
		} = {}
	) {
		this.campaigns = [...(input.campaigns ?? [])];
		this.sessions =
			input.sessions?.map((session) => ({ ...session, materials: [...session.materials] })) ?? [];
	}

	async listCampaigns(): Promise<CampaignSummary[]> {
		return [...this.campaigns];
	}

	async createCampaign(request: CreateCampaignRequest): Promise<CampaignSummary> {
		const campaign = {
			campaignId: request.campaignId,
			title: request.title
		};
		this.campaigns.push(campaign);
		return campaign;
	}

	async createCampaignSession(
		request: CreateCampaignSessionRequest
	): Promise<CampaignSessionSummary | null> {
		if (!this.campaigns.some((campaign) => campaign.campaignId === request.campaignId)) {
			return null;
		}

		const session = {
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			title: request.title,
			materials: []
		};
		this.sessions.push(session);
		return {
			campaignId: session.campaignId,
			sessionId: session.sessionId,
			title: session.title
		};
	}

	async getSessionMaterials(
		lookup: SessionMaterialsLookup
	): Promise<CampaignSessionMaterials | null> {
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

class FakeCampaignRecordCreatorMembershipPort implements CampaignRecordCreatorMembershipPort {
	readonly grants: { personId: string; campaignId: string }[] = [];

	async grantCreatorMembership(input: {
		personId: ReturnType<typeof authenticatedPersonId>;
		campaignId: CampaignId;
	}): Promise<void> {
		this.grants.push({
			personId: input.personId,
			campaignId: input.campaignId
		});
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

class FakeSessionProcessingActivationReader implements SessionProcessingActivationReader {
	constructor(private readonly activation: SessionProcessingActivationSnapshot | null) {}

	async getRetainedAudioProcessingActivation(): Promise<SessionProcessingActivationSnapshot | null> {
		return this.activation;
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

	it('adds member-safe retained-audio allowance recovery to session detail', async () => {
		const ids = testIds();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: new FakeSessionMaterialReader([completeSessionMaterials(ids)]),
			publishedRecords: new FakeLatestPublishedSessionRecordReader(),
			processingActivations: new FakeSessionProcessingActivationReader({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				status: 'user_allowance_unavailable',
				remainingAudioSeconds: 300,
				nextAudioRenewalAt: '2026-07-19T12:00:00.000Z',
				retryAvailable: false,
				updatedAt: '2026-07-18T12:00:00.000Z'
			})
		});

		const result = await service.openCampaignSession({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toMatchObject({
			ok: true,
			session: {
				processingActivation: {
					status: 'user_allowance_unavailable',
					remainingAudioSeconds: 300,
					nextAudioRenewalAt: '2026-07-19T12:00:00.000Z',
					retryAvailable: false,
					updatedAt: '2026-07-18T12:00:00.000Z'
				}
			}
		});
	});

	it('maps an unknown provider result to member-safe reconciliation attention', async () => {
		const ids = testIds();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: new FakeSessionMaterialReader([completeSessionMaterials(ids)]),
			publishedRecords: new FakeLatestPublishedSessionRecordReader(),
			processingStatuses: new FakeSessionProcessingStatusReader([
				{
					...processingStatus('failed', 'transcription'),
					failureClass: 'provider_outcome_unknown'
				}
			])
		});

		const result = await service.openCampaignSession({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(result).toMatchObject({
			ok: true,
			session: {
				processingStatus: {
					status: 'failed',
					attention: 'reconciliation'
				},
				processingActivation: null
			}
		});
		expect(JSON.stringify(result)).not.toContain('provider_outcome_unknown');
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
				},
				processingActivation: null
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

	it('creates a campaign and grants creator membership without seeded campaign prerequisites', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const starts = new FakeCampaignStartRepository();
		const creatorMemberships = new FakeCampaignRecordCreatorMembershipPort();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: starts,
			publishedRecords: emptyLatestPublishedSessionRecordReader,
			campaignStarts: starts,
			creatorMemberships,
			ids: deterministicStartIds(ids)
		});

		const result = await service.createCampaign({
			person: authenticatedPerson(ids.memberId),
			title: '  Ashen Coast  '
		});

		expect(result).toStrictEqual({
			ok: true,
			campaign: {
				campaignId: ids.campaignId,
				title: 'Ashen Coast'
			}
		});
		expect(creatorMemberships.grants).toStrictEqual([
			{
				personId: ids.memberId,
				campaignId: ids.campaignId
			}
		]);

		await expect(
			service.listVisibleCampaigns({
				person: authenticatedPerson(ids.memberId)
			})
		).resolves.toStrictEqual({
			campaigns: [
				{
					campaignId: ids.campaignId,
					title: 'Ashen Coast'
				}
			]
		});
	});

	it('denies campaign creation for unauthenticated callers without creating private records', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const starts = new FakeCampaignStartRepository();
		const creatorMemberships = new FakeCampaignRecordCreatorMembershipPort();
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: starts,
			publishedRecords: emptyLatestPublishedSessionRecordReader,
			campaignStarts: starts,
			creatorMemberships,
			ids: deterministicStartIds(ids)
		});

		const result = await service.createCampaign({
			person: null,
			title: 'Ashen Coast'
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
		expect(starts.campaigns).toStrictEqual([]);
		expect(creatorMemberships.grants).toStrictEqual([]);
	});

	it('lists only campaigns visible to the current member', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const otherCampaignId = campaignId('campaign-hidden');
		const starts = new FakeCampaignStartRepository({
			campaigns: [
				{ campaignId: ids.campaignId, title: 'Ashen Coast' },
				{ campaignId: otherCampaignId, title: 'Hidden campaign' }
			]
		});
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(
				{ allowed: true, reason: 'campaign_member' },
				null,
				{ allowed: true, reason: 'campaign_member' },
				[ids.campaignId]
			),
			sessionMaterials: starts,
			publishedRecords: emptyLatestPublishedSessionRecordReader,
			campaignStarts: starts,
			ids: deterministicStartIds(ids)
		});

		const result = await service.listVisibleCampaigns({
			person: authenticatedPerson(ids.memberId)
		});

		expect(result).toStrictEqual({
			campaigns: [{ campaignId: ids.campaignId, title: 'Ashen Coast' }]
		});
	});

	it('creates a campaign session for a member and makes the upload surface reachable', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const starts = new FakeCampaignStartRepository({
			campaigns: [{ campaignId: ids.campaignId, title: 'Ashen Coast' }]
		});
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(),
			sessionMaterials: starts,
			publishedRecords: emptyLatestPublishedSessionRecordReader,
			campaignStarts: starts,
			ids: deterministicStartIds(ids)
		});

		const created = await service.createCampaignSession({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			title: '  Session zero  '
		});

		expect(created).toStrictEqual({
			ok: true,
			session: {
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				title: 'Session zero'
			}
		});

		const opened = await service.openCampaignSession({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId
		});

		expect(opened).toStrictEqual({
			ok: true,
			session: {
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				title: 'Session zero',
				materials: [],
				processingStatus: null,
				processingActivation: null
			}
		});
	});

	it('denies campaign session creation for non-members without revealing campaign details', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const starts = new FakeCampaignStartRepository({
			campaigns: [{ campaignId: ids.campaignId, title: 'Ashen Coast' }]
		});
		const service = createCampaignRecordServiceApi({
			access: new FakeCampaignRecordAccessPort(
				{ allowed: true, reason: 'campaign_member' },
				null,
				{ allowed: true, reason: 'campaign_member' },
				null,
				{
					allowed: false,
					reason: 'not_campaign_member',
					denialBehavior: 'conceal_resource'
				}
			),
			sessionMaterials: starts,
			publishedRecords: emptyLatestPublishedSessionRecordReader,
			campaignStarts: starts,
			ids: deterministicStartIds(ids)
		});

		const result = await service.createCampaignSession({
			person: authenticatedPerson(ids.nonMemberId),
			campaignId: ids.campaignId,
			title: 'Session zero'
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect(starts.sessions).toStrictEqual([]);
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

function deterministicStartIds(ids: ReturnType<typeof testIds>) {
	return {
		nextCampaignId: () => ids.campaignId,
		nextCampaignSessionId: () => ids.sessionId,
		nextSessionAudioUploadAttemptId: () => sessionAudioUploadAttemptId('upload-attempt-unused'),
		nextCampaignVocabularyHintId: () => campaignVocabularyHintId('vocabulary-hint-unused')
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
