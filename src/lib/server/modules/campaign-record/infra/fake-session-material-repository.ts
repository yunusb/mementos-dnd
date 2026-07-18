import {
	draftCampaignLogMaterial,
	type CampaignLogDraftRevision,
	type CampaignLogDraftRevisionMetadata,
	type CampaignRecordMaterial,
	type CampaignSummary,
	type CampaignSessionMaterials,
	type CampaignSessionSummary,
	type DraftCampaignLogMaterialWrite,
	type DraftCampaignLogSections,
	type DraftTranscriptMaterialWrite,
	type StructuredDraftTranscript,
	type CorrectedPublishedSessionRecordVersion,
	type PublishedSessionRecord,
	type PublishedSessionRecordVersion,
	type UnpublishedSessionDeletion,
	type UnpublishedSessionDeletionMaterialClass
} from '$lib/modules/campaign-record/core/domain/entities';
import type {
	DeleteUnpublishedSessionDraftRequest,
	DeleteUnpublishedSessionDraftResultRecord,
	DraftCampaignLogMaterialWriter,
	DraftCampaignLogRevisionRepository,
	DraftCampaignLogRevisionSave,
	DraftCampaignLogRevisionSaveResult,
	DraftCampaignLogRevisionReadRecord,
	DraftTranscriptCorrectionRecord,
	DraftTranscriptCorrectionRepository,
	DraftTranscriptMaterialWriter,
	DraftTranscriptSpeakerLabelMappingRepository,
	DraftTranscriptSearchLookup,
	DraftTranscriptSearchMatch,
	DraftTranscriptSearchReader,
	DraftTranscriptSearchRecord,
	CampaignSessionsLookup,
	CampaignStartRepository,
	CreateCampaignRequest,
	CreateCampaignSessionRequest,
	LatestPublishedSessionRecordLookup,
	LatestPublishedSessionRecordReader,
	PublishCorrectedSessionRecordRequest,
	PublishCorrectedSessionRecordResultRecord,
	SessionMaterialReader,
	SessionMaterialsLookup,
	SessionCorrectedPublicationReadinessRecord,
	SessionCorrectedPublicationRepository,
	SessionPublicationReadinessRecord,
	SessionPublicationRepository,
	PublishSessionRecordRequest,
	PublishSessionRecordResultRecord,
	SessionCorrectionDraftReadinessRecord,
	SessionCorrectionDraftRecord,
	SessionCorrectionDraftRepository,
	StartSessionCorrectionDraftRequest,
	StartSessionCorrectionDraftResultRecord,
	SessionRecordVersionHistoryRecord,
	SessionProcessingAbandonmentReference,
	SessionProcessingStatusReader,
	SessionUnpublishedDraftDeletionReadinessRecord,
	SessionUnpublishedDraftDeletionRepository
} from '$lib/modules/campaign-record/core/spi';
import {
	authenticatedPersonId,
	campaignId,
	campaignLogDraftRevisionId,
	campaignRecordVersionNumber,
	campaignSessionId,
	type CampaignLogDraftRevisionId,
	publishedSessionRecordId
} from '$lib/modules/campaign-record/core/domain/value-objects';

export class FakeCampaignSessionMaterialRepository
	implements
		CampaignStartRepository,
		SessionMaterialReader,
		LatestPublishedSessionRecordReader,
		DraftTranscriptMaterialWriter,
		DraftTranscriptCorrectionRepository,
		DraftTranscriptSpeakerLabelMappingRepository,
		DraftTranscriptSearchReader,
		DraftCampaignLogMaterialWriter,
		DraftCampaignLogRevisionRepository,
		SessionPublicationRepository,
		SessionCorrectionDraftRepository,
		SessionCorrectedPublicationRepository,
		SessionUnpublishedDraftDeletionRepository
{
	private readonly campaigns: CampaignSummary[];
	private readonly sessions: CampaignSessionMaterials[];
	private readonly draftCampaignLogRevisions: CampaignLogDraftRevision[] = [];
	private readonly publishedRecords: PublishedSessionRecord[];
	private readonly correctionDrafts: SessionCorrectionDraftRecord[] = [];
	private readonly unpublishedSessionDeletions: UnpublishedSessionDeletion[] = [];
	private readonly rawAudioCleanupIntents: RawAudioCleanupIntent[] = [];

	constructor(
		sessions: readonly CampaignSessionMaterials[] = [],
		publishedRecords: readonly PublishedSessionRecord[] = [],
		private readonly options: {
			processingStatuses?: SessionProcessingStatusReader;
			campaignTitles?: Readonly<Record<string, string>>;
		} = {}
	) {
		this.sessions = sessions.map((session) => ({
			...session,
			materials: [...session.materials]
		}));
		this.campaigns = uniqueCampaigns(this.sessions, options.campaignTitles);
		this.publishedRecords = publishedRecords.map((record) => ({ ...record }));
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

	static withSeededSession(input: {
		campaignId: string;
		campaignTitle?: string;
		sessionId: string;
		title: string;
		processingStatuses?: SessionProcessingStatusReader;
	}): FakeCampaignSessionMaterialRepository {
		const ids = {
			campaignId: campaignId(input.campaignId),
			sessionId: campaignSessionId(input.sessionId)
		};
		const latestPublishedRecord: PublishedSessionRecordVersion = {
			recordId: publishedSessionRecordId('published-session-record-002'),
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			versionNumber: campaignRecordVersionNumber(2),
			title: 'The ambush at dawn',
			body: 'Latest official account.',
			publishedAt: '2026-06-06T19:30:00.000Z',
			publishedBy: authenticatedPersonId('person-member'),
			sourceDraftRevisionId: campaignLogDraftRevisionId(
				`draft-campaign-log-revision-generated-${ids.campaignId}-${ids.sessionId}`
			),
			supportingTranscriptSnapshotReferenceId:
				'draft-transcript-snapshot-campaign-m001-session-001-2026-06-06T18:30:00.000Z'
		};

		return new FakeCampaignSessionMaterialRepository(
			[
				{
					...ids,
					title: input.title,
					materials: defaultMaterials(latestPublishedRecord)
				}
			],
			[latestPublishedRecord],
			{
				processingStatuses: input.processingStatuses,
				campaignTitles: input.campaignTitle
					? { [input.campaignId]: input.campaignTitle }
					: undefined
			}
		);
	}

	static withSeededSessionAndUnpublishedDraft(input: {
		campaignId: string;
		campaignTitle?: string;
		sessionId: string;
		title: string;
		emptySessions?: readonly {
			sessionId: string;
			title: string;
		}[];
		unpublishedSessionId: string;
		unpublishedTitle: string;
		activeProcessingSessionId?: string;
		activeProcessingTitle?: string;
		activeProcessingSessions?: readonly {
			sessionId: string;
			title?: string;
		}[];
		processingStatuses?: SessionProcessingStatusReader;
	}): FakeCampaignSessionMaterialRepository {
		const publishedIds = {
			campaignId: campaignId(input.campaignId),
			sessionId: campaignSessionId(input.sessionId)
		};
		const unpublishedIds = {
			campaignId: campaignId(input.campaignId),
			sessionId: campaignSessionId(input.unpublishedSessionId)
		};
		const emptySessionSeeds = (input.emptySessions ?? []).map((session) => ({
			campaignId: campaignId(input.campaignId),
			sessionId: campaignSessionId(session.sessionId),
			title: session.title,
			materials: []
		}));
		const activeProcessingSeeds = [
			...(input.activeProcessingSessionId === undefined
				? []
				: [
						{
							sessionId: input.activeProcessingSessionId,
							title: input.activeProcessingTitle
						}
					]),
			...(input.activeProcessingSessions ?? [])
		].map((session) => {
			const ids = {
				campaignId: campaignId(input.campaignId),
				sessionId: campaignSessionId(session.sessionId)
			};
			return {
				...ids,
				title: session.title ?? 'Processing unpublished session',
				materials: unpublishedDraftMaterials(String(ids.sessionId))
			};
		});
		const latestPublishedRecord: PublishedSessionRecordVersion = {
			recordId: publishedSessionRecordId('published-session-record-002'),
			campaignId: publishedIds.campaignId,
			sessionId: publishedIds.sessionId,
			versionNumber: campaignRecordVersionNumber(2),
			title: 'The ambush at dawn',
			body: 'Latest official account.',
			publishedAt: '2026-06-06T19:30:00.000Z',
			publishedBy: authenticatedPersonId('person-member'),
			sourceDraftRevisionId: campaignLogDraftRevisionId(
				`draft-campaign-log-revision-generated-${publishedIds.campaignId}-${publishedIds.sessionId}`
			),
			supportingTranscriptSnapshotReferenceId:
				'draft-transcript-snapshot-campaign-m001-session-001-2026-06-06T18:30:00.000Z'
		};
		const unpublishedMaterials = unpublishedDraftMaterials(input.unpublishedSessionId);
		const repository = new FakeCampaignSessionMaterialRepository(
			[
				{
					...publishedIds,
					title: input.title,
					materials: defaultMaterials(latestPublishedRecord)
				},
				...emptySessionSeeds,
				{
					...unpublishedIds,
					title: input.unpublishedTitle,
					materials: unpublishedMaterials
				},
				...activeProcessingSeeds
			],
			[latestPublishedRecord],
			{
				processingStatuses: input.processingStatuses,
				campaignTitles: input.campaignTitle
					? { [input.campaignId]: input.campaignTitle }
					: undefined
			}
		);

		repository.seedInitialDraftRevision(unpublishedIds, unpublishedMaterials);
		for (const activeProcessingSeed of activeProcessingSeeds) {
			repository.seedInitialDraftRevision(activeProcessingSeed, activeProcessingSeed.materials);
		}

		return repository;
	}

	async getSessionMaterials(
		lookup: SessionMaterialsLookup
	): Promise<CampaignSessionMaterials | null> {
		const session = this.findSession(lookup);

		if (session === undefined) {
			return null;
		}

		const latestRevision = this.persistedDraftCampaignLogRevisions(lookup)[0] ?? null;
		if (latestRevision === null) {
			return session;
		}

		return {
			...session,
			materials: session.materials.map((material) =>
				material.materialType === 'draft_campaign_log'
					? {
							materialType: 'draft_campaign_log',
							campaignLog: latestRevision.campaignLog
						}
					: material
			)
		};
	}

	async listCampaignSessions(lookup: CampaignSessionsLookup): Promise<CampaignSessionSummary[]> {
		return this.sessions
			.filter(
				(session) =>
					session.campaignId === lookup.campaignId &&
					!this.isDeleted({ campaignId: session.campaignId, sessionId: session.sessionId })
			)
			.map((session) => ({
				campaignId: session.campaignId,
				sessionId: session.sessionId,
				title: session.title
			}));
	}

	async getLatestPublishedSessionRecord(
		lookup: LatestPublishedSessionRecordLookup
	): Promise<PublishedSessionRecord | null> {
		return (
			this.publishedRecords
				.filter(
					(record) =>
						record.campaignId === lookup.campaignId && record.sessionId === lookup.sessionId
				)
				.toSorted((left, right) => Number(right.versionNumber) - Number(left.versionNumber))[0] ??
			null
		);
	}

	async getUnpublishedSessionDeletionReadiness(
		lookup: SessionMaterialsLookup
	): Promise<SessionUnpublishedDraftDeletionReadinessRecord> {
		if (this.isDeleted(lookup)) {
			return { status: 'already_deleted' };
		}

		const session = this.findSessionIncludingDeleted(lookup);
		if (session === undefined) {
			return { status: 'session_not_found' };
		}

		if (await this.hasPublishedRecord(lookup)) {
			return { status: 'published_record_exists' };
		}

		const activeProcessing = await this.activeProcessingReference(lookup);
		if (activeProcessing === 'active_without_job_reference') {
			return { status: 'active_processing' };
		}

		return {
			status: 'ready',
			campaignId: lookup.campaignId,
			sessionId: lookup.sessionId,
			title: session.title,
			productAccessibleMaterials: this.deletionMaterialClasses(session),
			...(activeProcessing === null ? {} : { activeProcessing })
		};
	}

	async deleteUnpublishedSessionDraft(
		request: DeleteUnpublishedSessionDraftRequest
	): Promise<DeleteUnpublishedSessionDraftResultRecord> {
		if (this.isDeleted(request)) {
			return { status: 'already_deleted' };
		}

		const sessionIndex = this.sessions.findIndex(
			(session) =>
				session.campaignId === request.campaignId && session.sessionId === request.sessionId
		);
		if (sessionIndex < 0) {
			return { status: 'session_not_found' };
		}

		if (await this.hasPublishedRecord(request)) {
			return { status: 'published_record_exists' };
		}

		const activeProcessing = await this.activeProcessingReference(request);
		if (activeProcessing === 'active_without_job_reference') {
			return { status: 'active_processing' };
		}

		const session = this.sessions[sessionIndex];
		for (const material of session.materials) {
			if (material.materialType !== 'raw_audio') {
				continue;
			}

			if (
				!this.rawAudioCleanupIntents.some(
					(intent) => intent.referenceId === material.rawAudio.referenceId
				)
			) {
				this.rawAudioCleanupIntents.push({
					campaignId: request.campaignId,
					sessionId: request.sessionId,
					referenceId: material.rawAudio.referenceId,
					storageKey: material.rawAudio.storageKey,
					requestedAt: request.deletedAt,
					requestedBy: request.deletedBy
				});
			}
		}

		this.sessions[sessionIndex] = {
			...session,
			materials: session.materials.filter(
				(material) =>
					material.materialType !== 'raw_audio' &&
					material.materialType !== 'draft_transcript' &&
					material.materialType !== 'draft_campaign_log'
			)
		};
		deleteForSession(this.draftCampaignLogRevisions, request);
		this.unpublishedSessionDeletions.push({
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			deletedBy: request.deletedBy,
			deletedAt: request.deletedAt
		});

		return {
			status: 'deleted',
			deletion: {
				campaignId: request.campaignId,
				sessionId: request.sessionId,
				deletedBy: request.deletedBy,
				deletedAt: request.deletedAt
			},
			...(activeProcessing === null ? {} : { abandonedProcessing: activeProcessing })
		};
	}

	async rawAudioCleanupIntentCount(): Promise<number> {
		return this.rawAudioCleanupIntents.length;
	}

	async draftTranscriptStorageCount(lookup: SessionMaterialsLookup): Promise<number> {
		return (
			this.findSessionIncludingDeleted(lookup)?.materials.filter(
				(material) => material.materialType === 'draft_transcript'
			).length ?? 0
		);
	}

	async draftCampaignLogStorageCount(lookup: SessionMaterialsLookup): Promise<number> {
		return (
			this.findSessionIncludingDeleted(lookup)?.materials.filter(
				(material) => material.materialType === 'draft_campaign_log'
			).length ?? 0
		);
	}

	async getSessionPublicationReadiness(
		lookup: SessionMaterialsLookup
	): Promise<SessionPublicationReadinessRecord> {
		const session = this.findSession(lookup);
		if (session === undefined) {
			return { status: 'session_not_found' };
		}

		const latestRevision = this.latestDraftCampaignLogRevision(session);
		if (latestRevision === null) {
			return { status: 'draft_campaign_log_unavailable' };
		}

		const supportingTranscriptSnapshotReferenceId =
			this.supportingTranscriptSnapshotReferenceId(session);
		if (supportingTranscriptSnapshotReferenceId === null) {
			return { status: 'supporting_transcript_unavailable' };
		}

		const latestPublishedRecord = await this.getLatestPublishedSessionRecord(lookup);

		return {
			status: 'found',
			latestDraftRevision: draftCampaignLogRevisionMetadata(latestRevision),
			latestPublishedRecord,
			nextVersionNumber: campaignRecordVersionNumber(
				latestPublishedRecord === null ? 1 : Number(latestPublishedRecord.versionNumber) + 1
			),
			supportingTranscriptSnapshotReferenceId
		};
	}

	async publishSessionRecord(
		request: PublishSessionRecordRequest
	): Promise<PublishSessionRecordResultRecord> {
		const session = this.findSession(request);
		if (session === undefined) {
			return { status: 'session_not_found' };
		}

		const latestRevision = this.latestDraftCampaignLogRevision(session);
		if (latestRevision === null) {
			return { status: 'draft_campaign_log_unavailable' };
		}

		if (latestRevision.revisionId !== request.sourceDraftRevisionId) {
			return {
				status: 'source_draft_changed',
				latestDraftRevision: draftCampaignLogRevisionMetadata(latestRevision)
			};
		}

		const supportingTranscriptSnapshotReferenceId =
			this.supportingTranscriptSnapshotReferenceId(session);
		if (supportingTranscriptSnapshotReferenceId === null) {
			return { status: 'supporting_transcript_unavailable' };
		}

		const latestPublishedRecord = await this.getLatestPublishedSessionRecord(request);
		const record: PublishedSessionRecordVersion = {
			recordId: request.recordId,
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			versionNumber: campaignRecordVersionNumber(
				latestPublishedRecord === null ? 1 : Number(latestPublishedRecord.versionNumber) + 1
			),
			title: latestRevision.campaignLog.title ?? 'Official session record',
			body: latestRevision.campaignLog.content,
			publishedAt: request.publishedAt,
			publishedBy: request.publishedBy,
			sourceDraftRevisionId: request.sourceDraftRevisionId,
			supportingTranscriptSnapshotReferenceId
		};

		this.publishedRecords.push(record);
		this.replacePublishedRecordMaterial(session, record);

		return {
			status: 'published',
			record
		};
	}

	async getSessionCorrectionDraftReadiness(
		lookup: SessionMaterialsLookup
	): Promise<SessionCorrectionDraftReadinessRecord> {
		const session = this.findSession(lookup);
		if (session === undefined) {
			return { status: 'session_not_found' };
		}

		const activeCorrectionDraft = this.activeCorrectionDraft(lookup);
		if (activeCorrectionDraft !== null) {
			return {
				status: 'active',
				correctionDraft: activeCorrectionDraft
			};
		}

		const latestPublishedRecord = await this.getLatestPublishedSessionRecord(lookup);
		if (latestPublishedRecord === null) {
			return { status: 'no_published_session_record' };
		}

		const sourcePublishedRecord = publishedSessionRecordVersion(latestPublishedRecord);
		if (sourcePublishedRecord === null) {
			return { status: 'source_snapshot_unavailable' };
		}

		return {
			status: 'ready_to_start',
			latestPublishedRecord: sourcePublishedRecord,
			supportingTranscriptSnapshotReferenceId:
				sourcePublishedRecord.supportingTranscriptSnapshotReferenceId
		};
	}

	async startSessionCorrectionDraft(
		request: StartSessionCorrectionDraftRequest
	): Promise<StartSessionCorrectionDraftResultRecord> {
		const session = this.findSession(request);
		if (session === undefined) {
			return { status: 'session_not_found' };
		}

		const activeCorrectionDraft = this.activeCorrectionDraft(request);
		if (activeCorrectionDraft !== null) {
			return {
				...activeCorrectionDraft,
				status: 'active'
			};
		}

		const latestPublishedRecord = await this.getLatestPublishedSessionRecord(request);
		if (latestPublishedRecord === null) {
			return { status: 'no_published_session_record' };
		}

		const sourcePublishedRecord = publishedSessionRecordVersion(latestPublishedRecord);
		if (sourcePublishedRecord === null) {
			return { status: 'source_snapshot_unavailable' };
		}

		if (sourcePublishedRecord.recordId !== request.sourcePublishedRecordId) {
			return {
				status: 'source_published_record_changed',
				latestPublishedRecord: sourcePublishedRecord
			};
		}

		const draftRevision: CampaignLogDraftRevision = {
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			revisionId: request.draftRevisionId,
			origin: 'correction_started',
			createdBy: request.startedBy,
			createdAt: request.startedAt,
			campaignLog: correctionCampaignLogFromPublishedRecord(
				sourcePublishedRecord,
				request.startedAt
			)
		};
		const correctionDraft: SessionCorrectionDraftRecord = {
			status: 'started',
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			sourcePublishedRecord,
			supportingTranscriptSnapshotReferenceId:
				sourcePublishedRecord.supportingTranscriptSnapshotReferenceId,
			draftRevision
		};

		this.draftCampaignLogRevisions.push(draftRevision);
		this.correctionDrafts.push(correctionDraft);
		await this.saveDraftCampaignLogMaterial({
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			campaignLog: draftRevision.campaignLog
		});

		return correctionDraft;
	}

	async getSessionCorrectedPublicationReadiness(
		lookup: SessionMaterialsLookup
	): Promise<SessionCorrectedPublicationReadinessRecord> {
		const session = this.findSession(lookup);
		if (session === undefined) {
			return { status: 'session_not_found' };
		}

		const activeCorrectionDraft = this.activeCorrectionDraft(lookup);
		if (activeCorrectionDraft === null) {
			return { status: 'no_active_correction_draft' };
		}

		const latestCorrectionDraftRevision = this.latestDraftCampaignLogRevision(session);
		const latestPublishedRecord = await this.getLatestPublishedSessionRecord(lookup);
		const latestPublishedVersion =
			latestPublishedRecord === null ? null : publishedSessionRecordVersion(latestPublishedRecord);
		if (latestCorrectionDraftRevision === null || latestPublishedVersion === null) {
			return { status: 'source_snapshot_unavailable' };
		}

		return {
			status: 'found',
			correctionDraft: {
				...activeCorrectionDraft,
				draftRevision: latestCorrectionDraftRevision
			},
			latestPublishedRecord: latestPublishedVersion,
			nextVersionNumber: campaignRecordVersionNumber(
				Number(latestPublishedVersion.versionNumber) + 1
			),
			supportingTranscriptSnapshotReferenceId:
				activeCorrectionDraft.supportingTranscriptSnapshotReferenceId
		};
	}

	async publishCorrectedSessionRecord(
		request: PublishCorrectedSessionRecordRequest
	): Promise<PublishCorrectedSessionRecordResultRecord> {
		const session = this.findSession(request);
		if (session === undefined) {
			return { status: 'session_not_found' };
		}

		const activeCorrectionDraft = this.activeCorrectionDraft(request);
		if (activeCorrectionDraft === null) {
			return { status: 'no_active_correction_draft' };
		}

		const latestCorrectionDraftRevision = this.latestDraftCampaignLogRevision(session);
		if (latestCorrectionDraftRevision === null) {
			return { status: 'source_snapshot_unavailable' };
		}
		if (latestCorrectionDraftRevision.revisionId !== request.sourceCorrectionDraftRevisionId) {
			return {
				status: 'source_correction_draft_changed',
				latestCorrectionDraftRevision: draftCampaignLogRevisionMetadata(
					latestCorrectionDraftRevision
				)
			};
		}

		const latestPublishedRecord = await this.getLatestPublishedSessionRecord(request);
		const latestPublishedVersion =
			latestPublishedRecord === null ? null : publishedSessionRecordVersion(latestPublishedRecord);
		if (latestPublishedVersion === null) {
			return { status: 'source_snapshot_unavailable' };
		}
		if (latestPublishedVersion.recordId !== request.sourcePublishedRecordId) {
			return {
				status: 'source_published_record_changed',
				latestPublishedRecord: latestPublishedVersion
			};
		}

		const record: CorrectedPublishedSessionRecordVersion = {
			recordId: request.recordId,
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			versionNumber: campaignRecordVersionNumber(Number(latestPublishedVersion.versionNumber) + 1),
			title: latestCorrectionDraftRevision.campaignLog.title ?? 'Official session record',
			body: latestCorrectionDraftRevision.campaignLog.content,
			publishedAt: request.publishedAt,
			publishedBy: request.publishedBy,
			sourceDraftRevisionId: request.sourceCorrectionDraftRevisionId,
			supportingTranscriptSnapshotReferenceId:
				activeCorrectionDraft.supportingTranscriptSnapshotReferenceId,
			correctionSource: {
				correctionDraftRevisionId: request.sourceCorrectionDraftRevisionId,
				sourcePublishedRecord: activeCorrectionDraft.sourcePublishedRecord
			}
		};

		this.publishedRecords.push(record);
		this.replacePublishedRecordMaterial(session, record);
		this.closeActiveCorrectionDraft(request);

		return {
			status: 'published',
			record
		};
	}

	async getSessionRecordVersionHistory(
		lookup: SessionMaterialsLookup
	): Promise<SessionRecordVersionHistoryRecord> {
		const session = this.findSession(lookup);
		if (session === undefined) {
			return { status: 'session_not_found' };
		}

		return {
			status: 'found',
			campaignId: lookup.campaignId,
			sessionId: lookup.sessionId,
			versions: this.publishedRecords
				.filter(
					(record) =>
						record.campaignId === lookup.campaignId && record.sessionId === lookup.sessionId
				)
				.map(publishedSessionRecordVersion)
				.filter(
					(
						record
					): record is PublishedSessionRecordVersion | CorrectedPublishedSessionRecordVersion =>
						record !== null
				)
				.toSorted((left, right) => Number(right.versionNumber) - Number(left.versionNumber))
		};
	}

	async searchDraftTranscript(
		lookup: DraftTranscriptSearchLookup
	): Promise<DraftTranscriptSearchRecord> {
		const session = this.findSession(lookup);

		if (session === undefined) {
			return { status: 'session_not_found' };
		}

		const transcriptMaterial = session.materials.find(
			(material) => material.materialType === 'draft_transcript'
		);

		if (transcriptMaterial === undefined) {
			return { status: 'draft_transcript_unavailable' };
		}

		const transcript = transcriptMaterial.transcript;
		const segments = transcript.segments;

		if (segments === undefined || segments.length === 0) {
			return { status: 'draft_transcript_unavailable' };
		}

		const normalizedTerm = lookup.term.toLocaleLowerCase();

		return {
			status: 'found',
			language: transcript.language,
			updatedAt: transcript.updatedAt,
			speakerLabelState: transcript.speakerLabelState,
			matches: segments
				.map((segment, segmentIndex): DraftTranscriptSearchMatch => ({ ...segment, segmentIndex }))
				.filter((segment) => segment.text.toLocaleLowerCase().includes(normalizedTerm))
		};
	}

	async getCurrentDraftTranscript(
		lookup: SessionMaterialsLookup
	): Promise<DraftTranscriptCorrectionRecord> {
		const session = this.findSession(lookup);

		if (session === undefined) {
			return { status: 'session_not_found' };
		}

		const transcriptMaterial = session.materials.find(
			(material) => material.materialType === 'draft_transcript'
		);

		if (transcriptMaterial === undefined) {
			return { status: 'draft_transcript_unavailable' };
		}

		const transcript = transcriptMaterial.transcript;
		if (
			transcript.segments === undefined ||
			transcript.segments.length === 0 ||
			transcript.speakerLabelState === undefined
		) {
			return { status: 'draft_transcript_unavailable' };
		}

		const structuredTranscript: StructuredDraftTranscript = {
			...transcript,
			speakerLabelState: transcript.speakerLabelState,
			segments: transcript.segments
		};

		return {
			status: 'found',
			transcript: structuredTranscript
		};
	}

	async saveCorrectedDraftTranscriptMaterial(write: DraftTranscriptMaterialWrite): Promise<void> {
		await this.saveDraftTranscriptMaterial(write);
	}

	async saveMappedDraftTranscriptSpeakerLabels(write: DraftTranscriptMaterialWrite): Promise<void> {
		await this.saveDraftTranscriptMaterial(write);
	}

	async saveDraftTranscriptMaterial(write: DraftTranscriptMaterialWrite): Promise<void> {
		if (this.isDeleted(write)) {
			return;
		}

		const sessionIndex = this.sessions.findIndex(
			(session) => session.campaignId === write.campaignId && session.sessionId === write.sessionId
		);

		if (sessionIndex < 0) {
			throw new Error('Cannot save draft transcript for an unknown campaign session');
		}

		const session = this.sessions[sessionIndex];
		const material: CampaignRecordMaterial = {
			materialType: 'draft_transcript',
			transcript: write.transcript
		};
		const materialIndex = session.materials.findIndex(
			(existingMaterial) => existingMaterial.materialType === 'draft_transcript'
		);
		const materials =
			materialIndex < 0
				? [...session.materials, material]
				: session.materials.map((existingMaterial, index) =>
						index === materialIndex ? material : existingMaterial
					);

		this.sessions[sessionIndex] = {
			...session,
			materials
		};
	}

	async saveDraftCampaignLogMaterial(write: DraftCampaignLogMaterialWrite): Promise<void> {
		if (this.isDeleted(write)) {
			return;
		}

		const sessionIndex = this.sessions.findIndex(
			(session) => session.campaignId === write.campaignId && session.sessionId === write.sessionId
		);

		if (sessionIndex < 0) {
			throw new Error('Cannot save draft campaign log for an unknown campaign session');
		}

		const session = this.sessions[sessionIndex];
		const material: CampaignRecordMaterial = {
			materialType: 'draft_campaign_log',
			campaignLog: write.campaignLog
		};
		const materialIndex = session.materials.findIndex(
			(existingMaterial) => existingMaterial.materialType === 'draft_campaign_log'
		);
		const materials =
			materialIndex < 0
				? [...session.materials, material]
				: session.materials.map((existingMaterial, index) =>
						index === materialIndex ? material : existingMaterial
					);

		this.sessions[sessionIndex] = {
			...session,
			materials
		};
	}

	async getLatestDraftCampaignLogRevision(
		lookup: SessionMaterialsLookup
	): Promise<DraftCampaignLogRevisionReadRecord> {
		const session = this.findSession(lookup);

		if (session === undefined) {
			return { status: 'session_not_found' };
		}

		const persistedRevisions = this.persistedDraftCampaignLogRevisions(lookup);
		const latestRevision = persistedRevisions[0] ?? this.initialDraftCampaignLogRevision(session);

		if (latestRevision === null) {
			return { status: 'draft_campaign_log_unavailable' };
		}

		return {
			status: 'found',
			revision: latestRevision,
			revisionHistory: this.draftCampaignLogRevisionHistory(session)
		};
	}

	async saveDraftCampaignLogRevision(
		save: DraftCampaignLogRevisionSave
	): Promise<DraftCampaignLogRevisionSaveResult> {
		const session = this.findSession(save);

		if (session === undefined) {
			return { status: 'session_not_found' };
		}

		const persistedRevisions = this.persistedDraftCampaignLogRevisions(save);
		const initialRevision = this.initialDraftCampaignLogRevision(session);
		const latestRevision = persistedRevisions[0] ?? initialRevision;

		if (latestRevision === null) {
			return { status: 'draft_campaign_log_unavailable' };
		}

		if (latestRevision.revisionId !== save.baseRevisionId) {
			return {
				status: 'stale_conflict',
				latestRevision: draftCampaignLogRevisionMetadata(latestRevision)
			};
		}

		if (
			initialRevision !== null &&
			!this.draftCampaignLogRevisions.some(
				(revision) =>
					revision.campaignId === save.campaignId &&
					revision.sessionId === save.sessionId &&
					revision.revisionId === initialRevision.revisionId
			)
		) {
			this.draftCampaignLogRevisions.push(initialRevision);
		}

		const savedRevision: CampaignLogDraftRevision = {
			campaignId: save.campaignId,
			sessionId: save.sessionId,
			revisionId: save.revisionId,
			origin: 'member_saved',
			createdBy: save.savedBy,
			createdAt: save.savedAt,
			campaignLog: save.campaignLog
		};
		this.draftCampaignLogRevisions.push(savedRevision);
		await this.saveDraftCampaignLogMaterial({
			campaignId: save.campaignId,
			sessionId: save.sessionId,
			campaignLog: save.campaignLog
		});
		const activeCorrectionDraftIndex = this.correctionDrafts.findIndex(
			(correctionDraft) =>
				correctionDraft.campaignId === save.campaignId &&
				correctionDraft.sessionId === save.sessionId
		);
		if (activeCorrectionDraftIndex >= 0) {
			const activeCorrectionDraft = this.correctionDrafts[activeCorrectionDraftIndex];
			this.correctionDrafts[activeCorrectionDraftIndex] = {
				...activeCorrectionDraft,
				status: 'active',
				draftRevision: savedRevision
			};
		}

		return {
			status: 'found',
			revision: savedRevision,
			revisionHistory: this.draftCampaignLogRevisionHistory(this.findSession(save) ?? session)
		};
	}

	private findSession(lookup: SessionMaterialsLookup): CampaignSessionMaterials | undefined {
		const session = this.findSessionIncludingDeleted(lookup);
		if (session === undefined || this.isDeleted(lookup)) {
			return undefined;
		}

		return session;
	}

	private findSessionIncludingDeleted(
		lookup: SessionMaterialsLookup
	): CampaignSessionMaterials | undefined {
		return this.sessions.find(
			(session) =>
				session.campaignId === lookup.campaignId && session.sessionId === lookup.sessionId
		);
	}

	private isDeleted(lookup: SessionMaterialsLookup): boolean {
		return this.unpublishedSessionDeletions.some(
			(deletion) =>
				deletion.campaignId === lookup.campaignId && deletion.sessionId === lookup.sessionId
		);
	}

	private async hasPublishedRecord(lookup: SessionMaterialsLookup): Promise<boolean> {
		return (await this.getLatestPublishedSessionRecord(lookup)) !== null;
	}

	private async activeProcessingReference(
		lookup: SessionMaterialsLookup
	): Promise<SessionProcessingAbandonmentReference | 'active_without_job_reference' | null> {
		const status = await this.options.processingStatuses?.getLatestProcessingStatus(lookup);
		if (status?.status !== 'transcribing' && status?.status !== 'generating_campaign_log') {
			return null;
		}

		if (status.jobId === undefined) {
			return 'active_without_job_reference';
		}

		return {
			jobId: status.jobId,
			activeStep: status.status === 'transcribing' ? 'transcription' : 'campaign_log_generation'
		};
	}

	private deletionMaterialClasses(
		session: CampaignSessionMaterials
	): readonly UnpublishedSessionDeletionMaterialClass[] {
		const materialClasses: UnpublishedSessionDeletionMaterialClass[] = [];
		if (session.materials.some((material) => material.materialType === 'raw_audio')) {
			materialClasses.push('raw_audio');
		}
		if (session.materials.some((material) => material.materialType === 'draft_transcript')) {
			materialClasses.push('draft_transcript');
		}
		if (session.materials.some((material) => material.materialType === 'draft_campaign_log')) {
			materialClasses.push('draft_campaign_log');
		}
		if (this.persistedDraftCampaignLogRevisions(session).length > 0) {
			materialClasses.push('draft_revision');
		}

		return materialClasses;
	}

	private persistedDraftCampaignLogRevisions(
		lookup: SessionMaterialsLookup
	): CampaignLogDraftRevision[] {
		return this.draftCampaignLogRevisions
			.filter(
				(revision) =>
					revision.campaignId === lookup.campaignId && revision.sessionId === lookup.sessionId
			)
			.toSorted((left, right) => {
				const createdAtOrder = right.createdAt.localeCompare(left.createdAt);
				if (createdAtOrder !== 0) {
					return createdAtOrder;
				}

				const originOrder = revisionOriginRank(right.origin) - revisionOriginRank(left.origin);
				return originOrder === 0
					? String(right.revisionId).localeCompare(String(left.revisionId))
					: originOrder;
			});
	}

	private draftCampaignLogRevisionHistory(
		session: CampaignSessionMaterials
	): CampaignLogDraftRevision[] {
		const persistedRevisions = this.persistedDraftCampaignLogRevisions(session);

		if (
			persistedRevisions.some(
				(revision) => revision.revisionId === initialDraftCampaignLogRevisionId(session)
			)
		) {
			return persistedRevisions;
		}

		const initialRevision = this.initialDraftCampaignLogRevision(session);
		return initialRevision === null ? persistedRevisions : [...persistedRevisions, initialRevision];
	}

	private latestDraftCampaignLogRevision(
		session: CampaignSessionMaterials
	): CampaignLogDraftRevision | null {
		return (
			this.persistedDraftCampaignLogRevisions(session)[0] ??
			this.initialDraftCampaignLogRevision(session)
		);
	}

	private activeCorrectionDraft(
		lookup: SessionMaterialsLookup
	): SessionCorrectionDraftRecord | null {
		const correctionDraft =
			this.correctionDrafts.find(
				(candidate) =>
					candidate.campaignId === lookup.campaignId && candidate.sessionId === lookup.sessionId
			) ?? null;

		if (correctionDraft === null) {
			return null;
		}

		return {
			...correctionDraft,
			status: 'active'
		};
	}

	private closeActiveCorrectionDraft(lookup: SessionMaterialsLookup): void {
		const index = this.correctionDrafts.findIndex(
			(candidate) =>
				candidate.campaignId === lookup.campaignId && candidate.sessionId === lookup.sessionId
		);

		if (index >= 0) {
			this.correctionDrafts.splice(index, 1);
		}
	}

	private supportingTranscriptSnapshotReferenceId(
		session: CampaignSessionMaterials
	): string | null {
		const material = session.materials.find(
			(candidate) => candidate.materialType === 'draft_transcript'
		);

		if (
			material === undefined ||
			material.transcript.segments === undefined ||
			material.transcript.segments.length === 0
		) {
			return null;
		}

		return `draft-transcript-snapshot-${session.campaignId}-${session.sessionId}-${
			material.transcript.updatedAt ?? 'unversioned'
		}`;
	}

	private replacePublishedRecordMaterial(
		session: CampaignSessionMaterials,
		record: PublishedSessionRecord
	): void {
		const sessionIndex = this.sessions.findIndex(
			(candidate) =>
				candidate.campaignId === session.campaignId && candidate.sessionId === session.sessionId
		);

		if (sessionIndex < 0) {
			return;
		}

		const material: CampaignRecordMaterial = {
			materialType: 'published_session_record',
			publishedRecord: record
		};
		const materialIndex = session.materials.findIndex(
			(existingMaterial) => existingMaterial.materialType === 'published_session_record'
		);
		const materials =
			materialIndex < 0
				? [...session.materials, material]
				: session.materials.map((existingMaterial, index) =>
						index === materialIndex ? material : existingMaterial
					);

		this.sessions[sessionIndex] = {
			...session,
			materials
		};
	}

	private initialDraftCampaignLogRevision(
		session: CampaignSessionMaterials
	): CampaignLogDraftRevision | null {
		const material = session.materials.find(
			(candidate) => candidate.materialType === 'draft_campaign_log'
		);

		if (material === undefined) {
			return null;
		}

		const campaignLog = material.campaignLog;
		if (
			campaignLog.schemaVersion !== 'campaign_log.v1' ||
			campaignLog.language === undefined ||
			campaignLog.sections === undefined ||
			campaignLog.uncertainties === undefined
		) {
			return null;
		}

		return {
			campaignId: session.campaignId,
			sessionId: session.sessionId,
			revisionId: initialDraftCampaignLogRevisionId(session),
			origin: 'generated',
			createdAt: campaignLog.updatedAt ?? '1970-01-01T00:00:00.000Z',
			campaignLog: draftCampaignLogMaterial({
				schemaVersion: campaignLog.schemaVersion,
				title: campaignLog.title,
				language: campaignLog.language,
				updatedAt: campaignLog.updatedAt,
				sourceTranscriptReferenceId: campaignLog.sourceTranscriptReferenceId,
				sections: campaignLog.sections,
				uncertainties: campaignLog.uncertainties
			}).campaignLog
		};
	}

	private seedInitialDraftRevision(
		ids: SessionMaterialsLookup,
		materials: readonly CampaignRecordMaterial[]
	): void {
		const campaignLogMaterial = materials.find(
			(material) => material.materialType === 'draft_campaign_log'
		);
		if (campaignLogMaterial?.materialType !== 'draft_campaign_log') {
			return;
		}
		const campaignLog = campaignLogMaterial.campaignLog;
		if (
			campaignLog.schemaVersion !== 'campaign_log.v1' ||
			campaignLog.language === undefined ||
			campaignLog.sections === undefined ||
			campaignLog.uncertainties === undefined
		) {
			return;
		}

		this.draftCampaignLogRevisions.push({
			campaignId: ids.campaignId,
			sessionId: ids.sessionId,
			revisionId: initialDraftCampaignLogRevisionId(ids),
			origin: 'generated',
			createdAt: campaignLog.updatedAt ?? '1970-01-01T00:00:00.000Z',
			campaignLog: draftCampaignLogMaterial({
				schemaVersion: campaignLog.schemaVersion,
				title: campaignLog.title,
				language: campaignLog.language,
				updatedAt: campaignLog.updatedAt,
				sourceTranscriptReferenceId: campaignLog.sourceTranscriptReferenceId,
				sections: campaignLog.sections,
				uncertainties: campaignLog.uncertainties
			}).campaignLog
		});
	}
}

function initialDraftCampaignLogRevisionId(
	lookup: SessionMaterialsLookup
): CampaignLogDraftRevisionId {
	return campaignLogDraftRevisionId(
		`draft-campaign-log-revision-generated-${lookup.campaignId}-${lookup.sessionId}`
	);
}

function publishedSessionRecordVersion(
	record: PublishedSessionRecord
): PublishedSessionRecordVersion | CorrectedPublishedSessionRecordVersion | null {
	const candidate = record as Partial<PublishedSessionRecordVersion>;

	if (
		candidate.publishedBy === undefined ||
		candidate.sourceDraftRevisionId === undefined ||
		candidate.supportingTranscriptSnapshotReferenceId === undefined
	) {
		return null;
	}

	const version: PublishedSessionRecordVersion = {
		recordId: record.recordId,
		campaignId: record.campaignId,
		sessionId: record.sessionId,
		versionNumber: record.versionNumber,
		title: record.title,
		body: record.body,
		publishedAt: record.publishedAt,
		publishedBy: candidate.publishedBy,
		sourceDraftRevisionId: candidate.sourceDraftRevisionId,
		supportingTranscriptSnapshotReferenceId: candidate.supportingTranscriptSnapshotReferenceId
	};
	const correctedCandidate = record as Partial<CorrectedPublishedSessionRecordVersion>;
	if (correctedCandidate.correctionSource === undefined) {
		return version;
	}

	return {
		...version,
		correctionSource: correctedCandidate.correctionSource
	};
}

function correctionCampaignLogFromPublishedRecord(
	record: PublishedSessionRecordVersion,
	startedAt: string
): CampaignLogDraftRevision['campaignLog'] {
	const campaignLog = draftCampaignLogMaterial({
		schemaVersion: 'campaign_log.v1',
		title: record.title,
		language: 'fr',
		updatedAt: startedAt,
		sourceTranscriptReferenceId: record.supportingTranscriptSnapshotReferenceId,
		sections: {
			recap: {
				description: record.body
			},
			keyEvents: [],
			npcsEncountered: [],
			locationsVisited: [],
			questUpdates: [],
			lootRewards: [],
			characterMoments: [],
			unresolvedQuestions: [],
			nextSessionHooks: []
		},
		uncertainties: []
	}).campaignLog;

	return {
		...campaignLog,
		content: record.body
	};
}

function draftCampaignLogRevisionMetadata(
	revision: CampaignLogDraftRevisionMetadata
): CampaignLogDraftRevisionMetadata {
	return {
		campaignId: revision.campaignId,
		sessionId: revision.sessionId,
		revisionId: revision.revisionId,
		origin: revision.origin,
		createdAt: revision.createdAt,
		...(revision.createdBy === undefined ? {} : { createdBy: revision.createdBy })
	};
}

function revisionOriginRank(origin: CampaignLogDraftRevision['origin']): number {
	switch (origin) {
		case 'member_saved':
			return 2;
		case 'correction_started':
			return 1;
		case 'generated':
			return 0;
	}
}

interface RawAudioCleanupIntent {
	campaignId: string;
	sessionId: string;
	referenceId: string;
	storageKey?: string;
	requestedAt: string;
	requestedBy: string;
}

function deleteForSession<T extends { campaignId: string; sessionId: string }>(
	records: T[],
	lookup: { campaignId: string; sessionId: string }
): void {
	for (let index = records.length - 1; index >= 0; index -= 1) {
		const record = records[index];
		if (record.campaignId === lookup.campaignId && record.sessionId === lookup.sessionId) {
			records.splice(index, 1);
		}
	}
}

function defaultMaterials(latestPublishedRecord: PublishedSessionRecord): CampaignRecordMaterial[] {
	return [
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
					},
					{
						startOffsetSeconds: 4,
						endOffsetSeconds: 10,
						speakerLabel: { kind: 'placeholder', label: 'Speaker 2' },
						text: 'The table discusses the old bridge and the raven warning.'
					},
					{
						startOffsetSeconds: 10,
						endOffsetSeconds: 16,
						speakerLabel: { kind: 'placeholder', label: 'Speaker 4' },
						text: 'They mark the chapel as the next place to investigate.'
					},
					{
						startOffsetSeconds: 16,
						endOffsetSeconds: 22,
						speakerLabel: { kind: 'placeholder', label: 'Speaker 3' },
						text: 'A player asks whether the relic map should be trusted.'
					},
					{
						startOffsetSeconds: 22,
						endOffsetSeconds: 28,
						speakerLabel: { kind: 'placeholder', label: 'Speaker 2' },
						text: 'The table agrees to review the draft campaign log before publishing.'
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
				sections: defaultCampaignLogSections(),
				uncertainties: []
			}).campaignLog
		},
		{
			materialType: 'published_session_record',
			publishedRecord: latestPublishedRecord
		}
	];
}

function uniqueCampaigns(
	sessions: readonly CampaignSessionMaterials[],
	campaignTitles: Readonly<Record<string, string>> | undefined
): CampaignSummary[] {
	const campaigns = new Map<string, CampaignSummary>();
	for (const session of sessions) {
		const key = String(session.campaignId);
		if (!campaigns.has(key)) {
			campaigns.set(key, {
				campaignId: session.campaignId,
				title: campaignTitles?.[key] ?? campaignTitleFromId(key)
			});
		}
	}
	return [...campaigns.values()];
}

function campaignTitleFromId(id: string): string {
	const suffix = id.replace(/^campaign-/, '').trim();
	return suffix.length === 0 ? 'Campaign Record' : `Campaign ${suffix.toUpperCase()}`;
}

function unpublishedDraftMaterials(sessionId: string): CampaignRecordMaterial[] {
	return [
		{
			materialType: 'raw_audio',
			rawAudio: {
				referenceId: `raw-audio-${sessionId}`,
				fileName: 'session-unpublished.webm',
				contentType: 'audio/webm',
				durationSeconds: 5400,
				storageKey: `private/raw-audio/campaign-m001/${sessionId}.webm`
			}
		},
		{
			materialType: 'draft_transcript',
			transcript: {
				content: 'Unpublished deletion transcript for the table.',
				language: 'fr',
				updatedAt: '2026-06-08T18:30:00.000Z',
				sourceRawAudioReferenceId: `raw-audio-${sessionId}`,
				speakerLabelState: 'best_effort',
				segments: [
					{
						startOffsetSeconds: 0,
						endOffsetSeconds: 5,
						speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
						text: 'Unpublished deletion transcript for the table.'
					}
				]
			}
		},
		{
			materialType: 'draft_campaign_log',
			campaignLog: draftCampaignLogMaterial({
				schemaVersion: 'campaign_log.v1',
				title: 'Unpublished deletion draft',
				language: 'fr',
				updatedAt: '2026-06-08T19:00:00.000Z',
				sourceTranscriptReferenceId: `transcript-draft-${sessionId}`,
				sections: unpublishedDraftCampaignLogSections(),
				uncertainties: []
			}).campaignLog
		}
	];
}

function defaultCampaignLogSections(): DraftCampaignLogSections {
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
				name: 'Mara Venn',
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

function unpublishedDraftCampaignLogSections(): DraftCampaignLogSections {
	return {
		recap: {
			description: 'Unpublished draft recap for deletion.'
		},
		keyEvents: [
			{
				title: 'Unpublished draft clue',
				description: 'The table found a clue that has not been published.'
			}
		],
		npcsEncountered: [],
		locationsVisited: [],
		questUpdates: [],
		lootRewards: [],
		characterMoments: [],
		unresolvedQuestions: [],
		nextSessionHooks: []
	};
}
