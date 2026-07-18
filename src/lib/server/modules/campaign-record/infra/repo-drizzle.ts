import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';

import type {
	CampaignSessionsLookup,
	DeleteUnpublishedSessionDraftRequest,
	DeleteUnpublishedSessionDraftResultRecord,
	DraftCampaignLogMaterialWriter,
	DraftCampaignLogRevisionReadRecord,
	DraftCampaignLogRevisionRepository,
	DraftCampaignLogRevisionSave,
	DraftCampaignLogRevisionSaveResult,
	DraftTranscriptCorrectionRecord,
	DraftTranscriptCorrectionRepository,
	DraftTranscriptMaterialWriter,
	DraftTranscriptSpeakerLabelMappingRepository,
	DraftTranscriptSearchLookup,
	DraftTranscriptSearchMatch,
	DraftTranscriptSearchReader,
	DraftTranscriptSearchRecord,
	CampaignStartRepository,
	CreateCampaignRequest,
	CreateCampaignSessionRequest,
	LatestPublishedSessionRecordLookup,
	LatestPublishedSessionRecordReader,
	PublishCorrectedSessionRecordRequest,
	PublishCorrectedSessionRecordResultRecord,
	PublishSessionRecordRequest,
	PublishSessionRecordResultRecord,
	SessionCorrectedPublicationReadinessRecord,
	SessionCorrectedPublicationRepository,
	SessionCorrectionDraftReadinessRecord,
	SessionCorrectionDraftRecord,
	SessionCorrectionDraftRepository,
	SessionMaterialReader,
	SessionMaterialsLookup,
	SessionPublicationReadinessRecord,
	SessionPublicationRepository,
	SessionProcessingAbandonmentReference,
	SessionProcessingStatusReader,
	SessionRecordVersionHistoryRecord,
	SessionUnpublishedDraftDeletionReadinessRecord,
	SessionUnpublishedDraftDeletionRepository,
	StartSessionCorrectionDraftRequest,
	StartSessionCorrectionDraftResultRecord
} from '$lib/modules/campaign-record/core/spi';
import type {
	CampaignLogDraftRevision,
	CampaignLogDraftRevisionMetadata,
	CampaignSummary,
	CampaignSessionMaterials,
	CampaignSessionSummary,
	DraftCampaignLogMaterialWrite,
	DraftCampaignLogSectionItem,
	DraftCampaignLogSections,
	DraftTranscriptSegment,
	DraftTranscriptSpeakerLabelState,
	DraftTranscriptMaterialWrite,
	CorrectedPublishedSessionRecordVersion,
	PublishedSessionRecord,
	PublishedSessionRecordVersion,
	StructuredDraftCampaignLog,
	StructuredDraftTranscript,
	UnpublishedSessionDeletionMaterialClass
} from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignLogDraftRevisionId,
	campaignRecordVersionNumber,
	campaignSessionId,
	publishedSessionRecordId,
	type CampaignLogDraftRevisionId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import {
	draftCampaignLogRecordToDomain,
	publishedRecordToDomain,
	sessionRecordToMaterials,
	sessionRecordToSummary
} from './mapper';
import {
	campaignRecordCampaignLogDraftLatestRevisions,
	campaignRecordCampaignLogDraftRevisionSectionItems,
	campaignRecordCampaignLogDraftRevisionSections,
	campaignRecordCampaignLogDraftRevisions,
	campaignRecordRawAudioCleanupIntents,
	campaignRecordCampaigns,
	campaignRecordPublishedSessionRecords,
	campaignRecordPublishedSessionRecordSectionItems,
	campaignRecordPublishedSessionRecordSections,
	campaignRecordSessionCorrectionDrafts,
	campaignRecordDraftCampaignLogSectionItems,
	campaignRecordDraftCampaignLogSections,
	campaignRecordDraftCampaignLogs,
	campaignRecordDraftTranscriptSegments,
	campaignRecordDraftTranscripts,
	campaignRecordRetainedRawAudioReferences,
	campaignRecordSessionMaterials,
	campaignRecordUnpublishedSessionDeletions,
	campaignRecordSessions
} from './schema';
import type {
	CampaignRecordCampaignLogDraftRevisionRecord,
	CampaignRecordCampaignLogDraftRevisionSectionItemRecord,
	CampaignRecordCampaignLogDraftRevisionSectionRecord,
	CampaignRecordPublishedSessionRecord,
	CampaignRecordSessionCorrectionDraftRecord,
	CampaignRecordDraftTranscriptRecord,
	CampaignRecordDraftTranscriptSegmentRecord
} from './schema';

const campaignLogSectionOrder = [
	{ sectionId: 'recap', property: 'recap' },
	{ sectionId: 'key_events', property: 'keyEvents' },
	{ sectionId: 'npcs_encountered', property: 'npcsEncountered' },
	{ sectionId: 'locations_visited', property: 'locationsVisited' },
	{ sectionId: 'quest_updates', property: 'questUpdates' },
	{ sectionId: 'loot_rewards', property: 'lootRewards' },
	{ sectionId: 'character_moments', property: 'characterMoments' },
	{ sectionId: 'unresolved_questions', property: 'unresolvedQuestions' },
	{ sectionId: 'next_session_hooks', property: 'nextSessionHooks' }
] as const;

type CampaignLogSectionDefinition = (typeof campaignLogSectionOrder)[number];
type CampaignLogItemSectionDefinition = Exclude<
	CampaignLogSectionDefinition,
	{ sectionId: 'recap' }
>;

export class DrizzleCampaignSessionMaterialRepository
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
	constructor(
		private readonly db: Us001DrizzleDatabase,
		private readonly options: { processingStatuses?: SessionProcessingStatusReader } = {}
	) {}

	async listCampaigns(): Promise<CampaignSummary[]> {
		const records = await this.db
			.select()
			.from(campaignRecordCampaigns)
			.orderBy(asc(campaignRecordCampaigns.title), asc(campaignRecordCampaigns.id));

		return records.map((record) => ({
			campaignId: campaignId(record.id),
			title: record.title
		}));
	}

	async createCampaign(request: CreateCampaignRequest): Promise<CampaignSummary> {
		await this.db.insert(campaignRecordCampaigns).values({
			id: request.campaignId,
			title: request.title,
			createdAt: request.createdAt
		});

		return {
			campaignId: request.campaignId,
			title: request.title
		};
	}

	async createCampaignSession(
		request: CreateCampaignSessionRequest
	): Promise<CampaignSessionSummary | null> {
		const [campaign] = await this.db
			.select({ id: campaignRecordCampaigns.id })
			.from(campaignRecordCampaigns)
			.where(eq(campaignRecordCampaigns.id, request.campaignId))
			.limit(1);

		if (campaign === undefined) {
			return null;
		}

		await this.db.insert(campaignRecordSessions).values({
			campaignId: request.campaignId,
			id: request.sessionId,
			title: request.title,
			createdAt: request.createdAt
		});

		return {
			campaignId: request.campaignId,
			sessionId: request.sessionId,
			title: request.title
		};
	}

	async getSessionMaterials(
		lookup: SessionMaterialsLookup
	): Promise<CampaignSessionMaterials | null> {
		if (await this.isDeleted(lookup)) {
			return null;
		}

		const [session] = await this.db
			.select()
			.from(campaignRecordSessions)
			.where(
				and(
					eq(campaignRecordSessions.campaignId, lookup.campaignId),
					eq(campaignRecordSessions.id, lookup.sessionId)
				)
			)
			.limit(1);

		if (session === undefined) {
			return null;
		}

		const materials = await this.db
			.select()
			.from(campaignRecordSessionMaterials)
			.where(
				and(
					eq(campaignRecordSessionMaterials.campaignId, lookup.campaignId),
					eq(campaignRecordSessionMaterials.sessionId, lookup.sessionId)
				)
			);
		const latestPublishedRecord = await this.getLatestPublishedSessionRecord(lookup);
		const draftTranscript = await this.getDraftTranscript(lookup);
		const draftTranscriptSegments =
			draftTranscript === null ? [] : await this.listDraftTranscriptSegments(lookup);
		const draftCampaignLog = await this.getDraftCampaignLog(lookup);
		const draftCampaignLogSections =
			draftCampaignLog === null ? [] : await this.listDraftCampaignLogSections(lookup);
		const draftCampaignLogSectionItems =
			draftCampaignLog === null ? [] : await this.listDraftCampaignLogSectionItems(lookup);

		const sessionMaterials = sessionRecordToMaterials({
			session,
			materials,
			draftTranscript,
			draftTranscriptSegments,
			draftCampaignLog,
			draftCampaignLogSections,
			draftCampaignLogSectionItems,
			latestPublishedRecord
		});
		const latestDraftRevision =
			await this.getLatestDraftCampaignLogDraftRevisionForMaterials(lookup);

		if (latestDraftRevision === null) {
			return sessionMaterials;
		}

		return {
			...sessionMaterials,
			materials: sessionMaterials.materials.map((material) =>
				material.materialType === 'draft_campaign_log'
					? {
							materialType: 'draft_campaign_log',
							campaignLog: latestDraftRevision.campaignLog
						}
					: material
			)
		};
	}

	async listCampaignSessions(lookup: CampaignSessionsLookup): Promise<CampaignSessionSummary[]> {
		const records = await this.db
			.select()
			.from(campaignRecordSessions)
			.where(eq(campaignRecordSessions.campaignId, lookup.campaignId));
		const deleted = new Set(
			(
				await this.db
					.select({ sessionId: campaignRecordUnpublishedSessionDeletions.sessionId })
					.from(campaignRecordUnpublishedSessionDeletions)
					.where(eq(campaignRecordUnpublishedSessionDeletions.campaignId, lookup.campaignId))
			).map((record) => record.sessionId)
		);

		return records.filter((record) => !deleted.has(record.id)).map(sessionRecordToSummary);
	}

	async getLatestPublishedSessionRecord(
		lookup: LatestPublishedSessionRecordLookup
	): Promise<PublishedSessionRecord | null> {
		const [record] = await this.db
			.select()
			.from(campaignRecordPublishedSessionRecords)
			.where(
				and(
					eq(campaignRecordPublishedSessionRecords.campaignId, lookup.campaignId),
					eq(campaignRecordPublishedSessionRecords.sessionId, lookup.sessionId)
				)
			)
			.orderBy(desc(campaignRecordPublishedSessionRecords.versionNumber))
			.limit(1);

		return record === undefined ? null : publishedRecordToDomain(record);
	}

	async getUnpublishedSessionDeletionReadiness(
		lookup: SessionMaterialsLookup
	): Promise<SessionUnpublishedDraftDeletionReadinessRecord> {
		if (await this.isDeleted(lookup)) {
			return { status: 'already_deleted' };
		}

		const [session] = await this.db
			.select()
			.from(campaignRecordSessions)
			.where(
				and(
					eq(campaignRecordSessions.campaignId, lookup.campaignId),
					eq(campaignRecordSessions.id, lookup.sessionId)
				)
			)
			.limit(1);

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
			productAccessibleMaterials: await this.deletionMaterialClasses(lookup),
			...(activeProcessing === null ? {} : { activeProcessing })
		};
	}

	async deleteUnpublishedSessionDraft(
		request: DeleteUnpublishedSessionDraftRequest
	): Promise<DeleteUnpublishedSessionDraftResultRecord> {
		if (await this.isDeleted(request)) {
			return { status: 'already_deleted' };
		}
		// Resolve the cross-context Session Processing view before opening the Campaign Record
		// transaction. Holding a Campaign Record connection while another context reads processing
		// state can deadlock single-connection local runtimes and creates an unnecessary lock chain.
		const activeProcessing = await this.activeProcessingReference(request);
		if (activeProcessing === 'active_without_job_reference') {
			return { status: 'active_processing' };
		}

		return this.db.transaction(async (tx) => {
			const [deleted] = await tx
				.select({ sessionId: campaignRecordUnpublishedSessionDeletions.sessionId })
				.from(campaignRecordUnpublishedSessionDeletions)
				.where(
					and(
						eq(campaignRecordUnpublishedSessionDeletions.campaignId, request.campaignId),
						eq(campaignRecordUnpublishedSessionDeletions.sessionId, request.sessionId)
					)
				)
				.limit(1);
			if (deleted !== undefined) {
				return { status: 'already_deleted' };
			}

			const [session] = await tx
				.select({ id: campaignRecordSessions.id })
				.from(campaignRecordSessions)
				.where(
					and(
						eq(campaignRecordSessions.campaignId, request.campaignId),
						eq(campaignRecordSessions.id, request.sessionId)
					)
				)
				.limit(1);
			if (session === undefined) {
				return { status: 'session_not_found' };
			}

			const [published] = await tx
				.select({ id: campaignRecordPublishedSessionRecords.id })
				.from(campaignRecordPublishedSessionRecords)
				.where(
					and(
						eq(campaignRecordPublishedSessionRecords.campaignId, request.campaignId),
						eq(campaignRecordPublishedSessionRecords.sessionId, request.sessionId)
					)
				)
				.limit(1);
			if (published !== undefined) {
				return { status: 'published_record_exists' };
			}

			const rawAudioReferences = await tx
				.select()
				.from(campaignRecordRetainedRawAudioReferences)
				.where(
					and(
						eq(campaignRecordRetainedRawAudioReferences.campaignId, request.campaignId),
						eq(campaignRecordRetainedRawAudioReferences.sessionId, request.sessionId)
					)
				);
			if (rawAudioReferences.length > 0) {
				await tx
					.insert(campaignRecordRawAudioCleanupIntents)
					.values(
						rawAudioReferences.map((reference) => ({
							referenceId: reference.referenceId,
							campaignId: reference.campaignId,
							sessionId: reference.sessionId,
							storageKey: reference.storageKey,
							requestedBy: request.deletedBy,
							requestedAt: request.deletedAt,
							reason: 'unpublished_session_deleted'
						}))
					)
					.onConflictDoNothing();
			}

			await tx
				.delete(campaignRecordCampaignLogDraftLatestRevisions)
				.where(sessionPredicate(campaignRecordCampaignLogDraftLatestRevisions, request));
			await tx
				.delete(campaignRecordCampaignLogDraftRevisionSectionItems)
				.where(sessionPredicate(campaignRecordCampaignLogDraftRevisionSectionItems, request));
			await tx
				.delete(campaignRecordCampaignLogDraftRevisionSections)
				.where(sessionPredicate(campaignRecordCampaignLogDraftRevisionSections, request));
			await tx
				.delete(campaignRecordCampaignLogDraftRevisions)
				.where(sessionPredicate(campaignRecordCampaignLogDraftRevisions, request));
			await tx
				.delete(campaignRecordDraftCampaignLogSectionItems)
				.where(sessionPredicate(campaignRecordDraftCampaignLogSectionItems, request));
			await tx
				.delete(campaignRecordDraftCampaignLogSections)
				.where(sessionPredicate(campaignRecordDraftCampaignLogSections, request));
			await tx
				.delete(campaignRecordDraftCampaignLogs)
				.where(sessionPredicate(campaignRecordDraftCampaignLogs, request));
			await tx
				.delete(campaignRecordDraftTranscriptSegments)
				.where(sessionPredicate(campaignRecordDraftTranscriptSegments, request));
			await tx
				.delete(campaignRecordDraftTranscripts)
				.where(sessionPredicate(campaignRecordDraftTranscripts, request));
			await tx
				.delete(campaignRecordSessionMaterials)
				.where(
					and(
						sessionPredicate(campaignRecordSessionMaterials, request),
						inArray(campaignRecordSessionMaterials.materialType, [
							'raw_audio',
							'draft_transcript',
							'draft_campaign_log'
						])
					)
				);
			await tx
				.delete(campaignRecordRetainedRawAudioReferences)
				.where(sessionPredicate(campaignRecordRetainedRawAudioReferences, request));
			await tx.insert(campaignRecordUnpublishedSessionDeletions).values({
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
		});
	}

	async getSessionPublicationReadiness(
		lookup: SessionMaterialsLookup
	): Promise<SessionPublicationReadinessRecord> {
		if (!(await this.sessionExists(lookup))) {
			return { status: 'session_not_found' };
		}

		const latestDraftRevision = await latestCampaignLogDraftRevisionForPublication(this.db, lookup);
		if (latestDraftRevision === null) {
			return { status: 'draft_campaign_log_unavailable' };
		}

		const supportingTranscriptSnapshotReferenceId =
			await supportingTranscriptSnapshotReferenceIdFromDatabase(this.db, lookup);
		if (supportingTranscriptSnapshotReferenceId === null) {
			return { status: 'supporting_transcript_unavailable' };
		}

		const latestPublishedRecord = await this.getLatestPublishedSessionRecord(lookup);

		return {
			status: 'found',
			latestDraftRevision: draftCampaignLogRevisionMetadata(latestDraftRevision),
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
		return this.db.transaction(async (tx) => {
			const db = tx as unknown as Us001DrizzleDatabase;
			const [session] = await tx
				.select({ id: campaignRecordSessions.id })
				.from(campaignRecordSessions)
				.where(
					and(
						eq(campaignRecordSessions.campaignId, request.campaignId),
						eq(campaignRecordSessions.id, request.sessionId)
					)
				)
				.limit(1);

			if (session === undefined) {
				return { status: 'session_not_found' as const };
			}

			const latestDraftRevision = await latestCampaignLogDraftRevisionForPublication(db, request);
			if (latestDraftRevision === null) {
				return { status: 'draft_campaign_log_unavailable' as const };
			}

			if (latestDraftRevision.revisionId !== request.sourceDraftRevisionId) {
				return {
					status: 'source_draft_changed' as const,
					latestDraftRevision: draftCampaignLogRevisionMetadata(latestDraftRevision)
				};
			}

			const supportingTranscriptSnapshotReferenceId =
				await supportingTranscriptSnapshotReferenceIdFromDatabase(db, request);
			if (supportingTranscriptSnapshotReferenceId === null) {
				return { status: 'supporting_transcript_unavailable' as const };
			}

			const latestPublishedRecord = await latestPublishedSessionRecordFromDatabase(db, request);
			const record = publishedSessionRecordVersionFromDraft({
				request,
				versionNumber:
					latestPublishedRecord === null ? 1 : Number(latestPublishedRecord.versionNumber) + 1,
				latestDraftRevision,
				supportingTranscriptSnapshotReferenceId
			});

			await tx.insert(campaignRecordPublishedSessionRecords).values({
				id: record.recordId,
				campaignId: record.campaignId,
				sessionId: record.sessionId,
				versionNumber: record.versionNumber,
				title: record.title,
				body: record.body,
				publishedBy: record.publishedBy,
				sourceDraftRevisionId: record.sourceDraftRevisionId,
				supportingTranscriptSnapshotReferenceId: record.supportingTranscriptSnapshotReferenceId,
				schemaVersion: latestDraftRevision.campaignLog.schemaVersion,
				language: latestDraftRevision.campaignLog.language,
				sourceTranscriptReferenceId:
					latestDraftRevision.campaignLog.sourceTranscriptReferenceId ?? null,
				isOfficial: true,
				uncertainties: latestDraftRevision.campaignLog.uncertainties,
				publishedAt: record.publishedAt
			});
			await tx
				.insert(campaignRecordPublishedSessionRecordSections)
				.values(publishedCampaignLogSectionRows(record.recordId, latestDraftRevision.campaignLog));
			const itemRows = publishedCampaignLogSectionItemRows(
				record.recordId,
				latestDraftRevision.campaignLog
			);
			if (itemRows.length > 0) {
				await tx.insert(campaignRecordPublishedSessionRecordSectionItems).values(itemRows);
			}
			await tx
				.insert(campaignRecordSessionMaterials)
				.values({
					campaignId: request.campaignId,
					sessionId: request.sessionId,
					materialType: 'published_session_record'
				})
				.onConflictDoNothing();

			return {
				status: 'published' as const,
				record
			};
		});
	}

	async getSessionCorrectionDraftReadiness(
		lookup: SessionMaterialsLookup
	): Promise<SessionCorrectionDraftReadinessRecord> {
		if (!(await this.sessionExists(lookup))) {
			return { status: 'session_not_found' };
		}

		const activeCorrectionDraft = await correctionDraftFromDatabase({
			db: this.db,
			lookup,
			status: 'active'
		});
		if (activeCorrectionDraft.status === 'found') {
			return {
				status: 'active',
				correctionDraft: activeCorrectionDraft.correctionDraft
			};
		}
		if (activeCorrectionDraft.status === 'source_snapshot_unavailable') {
			return { status: 'source_snapshot_unavailable' };
		}

		const latestPublishedRecord = await latestPublishedSnapshotForCorrection(this.db, lookup);
		if (latestPublishedRecord.status === 'not_found') {
			return { status: 'no_published_session_record' };
		}
		if (latestPublishedRecord.status === 'source_snapshot_unavailable') {
			return { status: 'source_snapshot_unavailable' };
		}

		return {
			status: 'ready_to_start',
			latestPublishedRecord: latestPublishedRecord.record,
			supportingTranscriptSnapshotReferenceId:
				latestPublishedRecord.record.supportingTranscriptSnapshotReferenceId
		};
	}

	async startSessionCorrectionDraft(
		request: StartSessionCorrectionDraftRequest
	): Promise<StartSessionCorrectionDraftResultRecord> {
		return this.db.transaction(async (tx) => {
			const db = tx as unknown as Us001DrizzleDatabase;
			const [session] = await tx
				.select({ id: campaignRecordSessions.id })
				.from(campaignRecordSessions)
				.where(
					and(
						eq(campaignRecordSessions.campaignId, request.campaignId),
						eq(campaignRecordSessions.id, request.sessionId)
					)
				)
				.limit(1);

			if (session === undefined) {
				return { status: 'session_not_found' as const };
			}

			const activeCorrectionDraft = await correctionDraftFromDatabase({
				db,
				lookup: request,
				status: 'active'
			});
			if (activeCorrectionDraft.status === 'found') {
				return activeCorrectionDraft.correctionDraft;
			}
			if (activeCorrectionDraft.status === 'source_snapshot_unavailable') {
				return { status: 'source_snapshot_unavailable' as const };
			}

			const latestPublishedRecord = await latestPublishedSnapshotForCorrection(db, request);
			if (latestPublishedRecord.status === 'not_found') {
				return { status: 'no_published_session_record' as const };
			}
			if (latestPublishedRecord.status === 'source_snapshot_unavailable') {
				return { status: 'source_snapshot_unavailable' as const };
			}

			if (latestPublishedRecord.record.recordId !== request.sourcePublishedRecordId) {
				return {
					status: 'source_published_record_changed' as const,
					latestPublishedRecord: latestPublishedRecord.record
				};
			}

			const draftRevision: CampaignLogDraftRevision = {
				campaignId: request.campaignId,
				sessionId: request.sessionId,
				revisionId: request.draftRevisionId,
				origin: 'correction_started',
				createdBy: request.startedBy,
				createdAt: request.startedAt,
				campaignLog: {
					...latestPublishedRecord.campaignLog,
					updatedAt: request.startedAt
				}
			};

			await tx
				.insert(campaignRecordCampaignLogDraftRevisions)
				.values(campaignLogRevisionRecordValues(draftRevision));
			await tx
				.insert(campaignRecordCampaignLogDraftRevisionSections)
				.values(campaignLogRevisionSectionRows(draftRevision));
			const revisionItemRows = campaignLogRevisionSectionItemRows(draftRevision);
			if (revisionItemRows.length > 0) {
				await tx
					.insert(campaignRecordCampaignLogDraftRevisionSectionItems)
					.values(revisionItemRows);
			}

			await replaceCurrentDraftCampaignLog(db, {
				campaignId: request.campaignId,
				sessionId: request.sessionId,
				campaignLog: draftRevision.campaignLog
			});

			await tx
				.insert(campaignRecordCampaignLogDraftLatestRevisions)
				.values({
					campaignId: request.campaignId,
					sessionId: request.sessionId,
					revisionId: request.draftRevisionId,
					updatedAt: request.startedAt
				})
				.onConflictDoUpdate({
					target: [
						campaignRecordCampaignLogDraftLatestRevisions.campaignId,
						campaignRecordCampaignLogDraftLatestRevisions.sessionId
					],
					set: {
						revisionId: request.draftRevisionId,
						updatedAt: request.startedAt
					}
				});

			await tx.insert(campaignRecordSessionCorrectionDrafts).values({
				campaignId: request.campaignId,
				sessionId: request.sessionId,
				sourcePublishedRecordId: latestPublishedRecord.record.recordId,
				sourceVersionNumber: Number(latestPublishedRecord.record.versionNumber),
				sourcePublishedAt: latestPublishedRecord.record.publishedAt,
				sourcePublishedBy: latestPublishedRecord.record.publishedBy,
				supportingTranscriptSnapshotReferenceId:
					latestPublishedRecord.record.supportingTranscriptSnapshotReferenceId,
				activeRevisionId: request.draftRevisionId,
				startedBy: request.startedBy,
				startedAt: request.startedAt
			});

			return {
				status: 'started' as const,
				campaignId: request.campaignId,
				sessionId: request.sessionId,
				sourcePublishedRecord: latestPublishedRecord.record,
				supportingTranscriptSnapshotReferenceId:
					latestPublishedRecord.record.supportingTranscriptSnapshotReferenceId,
				draftRevision
			};
		});
	}

	async getSessionCorrectedPublicationReadiness(
		lookup: SessionMaterialsLookup
	): Promise<SessionCorrectedPublicationReadinessRecord> {
		if (!(await this.sessionExists(lookup))) {
			return { status: 'session_not_found' };
		}

		const activeCorrectionDraft = await correctionDraftFromDatabase({
			db: this.db,
			lookup,
			status: 'active'
		});
		if (activeCorrectionDraft.status === 'not_found') {
			return { status: 'no_active_correction_draft' };
		}
		if (activeCorrectionDraft.status === 'source_snapshot_unavailable') {
			return { status: 'source_snapshot_unavailable' };
		}

		const latestCorrectionDraftRevision = await latestCampaignLogDraftRevisionForPublication(
			this.db,
			lookup
		);
		const latestPublishedRecord = await latestPublishedSnapshotForCorrection(this.db, lookup);
		if (latestCorrectionDraftRevision === null || latestPublishedRecord.status !== 'found') {
			return { status: 'source_snapshot_unavailable' };
		}

		return {
			status: 'found',
			correctionDraft: {
				...activeCorrectionDraft.correctionDraft,
				draftRevision: latestCorrectionDraftRevision
			},
			latestPublishedRecord: latestPublishedRecord.record,
			nextVersionNumber: campaignRecordVersionNumber(
				Number(latestPublishedRecord.record.versionNumber) + 1
			),
			supportingTranscriptSnapshotReferenceId:
				activeCorrectionDraft.correctionDraft.supportingTranscriptSnapshotReferenceId
		};
	}

	async publishCorrectedSessionRecord(
		request: PublishCorrectedSessionRecordRequest
	): Promise<PublishCorrectedSessionRecordResultRecord> {
		return this.db.transaction(async (tx) => {
			const db = tx as unknown as Us001DrizzleDatabase;
			const [session] = await tx
				.select({ id: campaignRecordSessions.id })
				.from(campaignRecordSessions)
				.where(
					and(
						eq(campaignRecordSessions.campaignId, request.campaignId),
						eq(campaignRecordSessions.id, request.sessionId)
					)
				)
				.limit(1);

			if (session === undefined) {
				return { status: 'session_not_found' as const };
			}

			const activeCorrectionDraft = await correctionDraftFromDatabase({
				db,
				lookup: request,
				status: 'active'
			});
			if (activeCorrectionDraft.status === 'not_found') {
				return { status: 'no_active_correction_draft' as const };
			}
			if (activeCorrectionDraft.status === 'source_snapshot_unavailable') {
				return { status: 'source_snapshot_unavailable' as const };
			}

			const latestCorrectionDraftRevision = await latestCampaignLogDraftRevisionForPublication(
				db,
				request
			);
			if (latestCorrectionDraftRevision === null) {
				return { status: 'source_snapshot_unavailable' as const };
			}
			if (latestCorrectionDraftRevision.revisionId !== request.sourceCorrectionDraftRevisionId) {
				return {
					status: 'source_correction_draft_changed' as const,
					latestCorrectionDraftRevision: draftCampaignLogRevisionMetadata(
						latestCorrectionDraftRevision
					)
				};
			}

			const latestPublishedRecord = await latestPublishedSnapshotForCorrection(db, request);
			if (latestPublishedRecord.status !== 'found') {
				return { status: 'source_snapshot_unavailable' as const };
			}
			if (latestPublishedRecord.record.recordId !== request.sourcePublishedRecordId) {
				return {
					status: 'source_published_record_changed' as const,
					latestPublishedRecord: latestPublishedRecord.record
				};
			}

			const record = correctedPublishedSessionRecordVersionFromDraft({
				request,
				versionNumber: Number(latestPublishedRecord.record.versionNumber) + 1,
				latestDraftRevision: latestCorrectionDraftRevision,
				supportingTranscriptSnapshotReferenceId:
					activeCorrectionDraft.correctionDraft.supportingTranscriptSnapshotReferenceId,
				sourcePublishedRecord: activeCorrectionDraft.correctionDraft.sourcePublishedRecord
			});

			await tx.insert(campaignRecordPublishedSessionRecords).values({
				id: record.recordId,
				campaignId: record.campaignId,
				sessionId: record.sessionId,
				versionNumber: record.versionNumber,
				title: record.title,
				body: record.body,
				publishedBy: record.publishedBy,
				sourceDraftRevisionId: record.sourceDraftRevisionId,
				supportingTranscriptSnapshotReferenceId: record.supportingTranscriptSnapshotReferenceId,
				correctionSourceDraftRevisionId: record.correctionSource.correctionDraftRevisionId,
				correctionSourcePublishedRecordId: record.correctionSource.sourcePublishedRecord.recordId,
				schemaVersion: latestCorrectionDraftRevision.campaignLog.schemaVersion,
				language: latestCorrectionDraftRevision.campaignLog.language,
				sourceTranscriptReferenceId:
					latestCorrectionDraftRevision.campaignLog.sourceTranscriptReferenceId ?? null,
				isOfficial: true,
				uncertainties: latestCorrectionDraftRevision.campaignLog.uncertainties,
				publishedAt: record.publishedAt
			});
			await tx
				.insert(campaignRecordPublishedSessionRecordSections)
				.values(
					publishedCampaignLogSectionRows(
						record.recordId,
						latestCorrectionDraftRevision.campaignLog
					)
				);
			const itemRows = publishedCampaignLogSectionItemRows(
				record.recordId,
				latestCorrectionDraftRevision.campaignLog
			);
			if (itemRows.length > 0) {
				await tx.insert(campaignRecordPublishedSessionRecordSectionItems).values(itemRows);
			}
			await tx
				.insert(campaignRecordSessionMaterials)
				.values({
					campaignId: request.campaignId,
					sessionId: request.sessionId,
					materialType: 'published_session_record'
				})
				.onConflictDoNothing();
			await tx
				.delete(campaignRecordSessionCorrectionDrafts)
				.where(
					and(
						eq(campaignRecordSessionCorrectionDrafts.campaignId, request.campaignId),
						eq(campaignRecordSessionCorrectionDrafts.sessionId, request.sessionId)
					)
				);

			return {
				status: 'published' as const,
				record
			};
		});
	}

	async getSessionRecordVersionHistory(
		lookup: SessionMaterialsLookup
	): Promise<SessionRecordVersionHistoryRecord> {
		if (!(await this.sessionExists(lookup))) {
			return { status: 'session_not_found' };
		}

		const records = await this.db
			.select()
			.from(campaignRecordPublishedSessionRecords)
			.where(
				and(
					eq(campaignRecordPublishedSessionRecords.campaignId, lookup.campaignId),
					eq(campaignRecordPublishedSessionRecords.sessionId, lookup.sessionId)
				)
			)
			.orderBy(desc(campaignRecordPublishedSessionRecords.versionNumber));
		const versions = (
			await Promise.all(
				records.map((record) => publishedVersionFromRecordWithCorrectionSource(this.db, record))
			)
		).filter(
			(record): record is PublishedSessionRecordVersion | CorrectedPublishedSessionRecordVersion =>
				record !== null
		);

		return {
			status: 'found',
			campaignId: lookup.campaignId,
			sessionId: lookup.sessionId,
			versions
		};
	}

	async saveDraftTranscriptMaterial(write: DraftTranscriptMaterialWrite): Promise<void> {
		if (await this.isDeleted(write)) {
			return;
		}

		await this.db.transaction(async (tx) => {
			await tx
				.insert(campaignRecordSessionMaterials)
				.values({
					campaignId: write.campaignId,
					sessionId: write.sessionId,
					materialType: 'draft_transcript',
					transcriptContent: write.transcript.content,
					transcriptLanguage: write.transcript.language ?? null,
					transcriptUpdatedAt: write.transcript.updatedAt ?? null
				})
				.onConflictDoUpdate({
					target: [
						campaignRecordSessionMaterials.campaignId,
						campaignRecordSessionMaterials.sessionId,
						campaignRecordSessionMaterials.materialType
					],
					set: {
						transcriptContent: write.transcript.content,
						transcriptLanguage: write.transcript.language ?? null,
						transcriptUpdatedAt: write.transcript.updatedAt ?? null
					}
				});

			await tx
				.insert(campaignRecordDraftTranscripts)
				.values({
					campaignId: write.campaignId,
					sessionId: write.sessionId,
					content: write.transcript.content,
					language: write.transcript.language ?? null,
					sourceRawAudioReferenceId: write.transcript.sourceRawAudioReferenceId ?? null,
					speakerLabelState: write.transcript.speakerLabelState,
					updatedAt: write.transcript.updatedAt ?? null
				})
				.onConflictDoUpdate({
					target: [
						campaignRecordDraftTranscripts.campaignId,
						campaignRecordDraftTranscripts.sessionId
					],
					set: {
						content: write.transcript.content,
						language: write.transcript.language ?? null,
						sourceRawAudioReferenceId: write.transcript.sourceRawAudioReferenceId ?? null,
						speakerLabelState: write.transcript.speakerLabelState,
						updatedAt: write.transcript.updatedAt ?? null
					}
				});

			await tx
				.delete(campaignRecordDraftTranscriptSegments)
				.where(
					and(
						eq(campaignRecordDraftTranscriptSegments.campaignId, write.campaignId),
						eq(campaignRecordDraftTranscriptSegments.sessionId, write.sessionId)
					)
				);

			await tx.insert(campaignRecordDraftTranscriptSegments).values(
				write.transcript.segments.map((segment, index) => ({
					campaignId: write.campaignId,
					sessionId: write.sessionId,
					segmentIndex: index,
					text: segment.text,
					startOffsetMilliseconds: secondsToMilliseconds(segment.startOffsetSeconds),
					endOffsetMilliseconds: secondsToMilliseconds(segment.endOffsetSeconds),
					speakerLabelKind: segment.speakerLabel?.kind ?? null,
					speakerLabel: segment.speakerLabel?.label ?? null
				}))
			);
		});
	}

	async getCurrentDraftTranscript(
		lookup: SessionMaterialsLookup
	): Promise<DraftTranscriptCorrectionRecord> {
		if (!(await this.sessionExists(lookup))) {
			return { status: 'session_not_found' };
		}

		const draftTranscript = await this.getDraftTranscript(lookup);

		if (draftTranscript === null) {
			return { status: 'draft_transcript_unavailable' };
		}

		const segments = await this.listDraftTranscriptSegments(lookup);
		if (segments.length === 0) {
			return { status: 'draft_transcript_unavailable' };
		}

		return {
			status: 'found',
			transcript: draftTranscriptRecordToStructuredTranscript(draftTranscript, segments)
		};
	}

	async saveCorrectedDraftTranscriptMaterial(write: DraftTranscriptMaterialWrite): Promise<void> {
		await this.saveDraftTranscriptMaterial(write);
	}

	async saveMappedDraftTranscriptSpeakerLabels(write: DraftTranscriptMaterialWrite): Promise<void> {
		await this.saveDraftTranscriptMaterial(write);
	}

	async searchDraftTranscript(
		lookup: DraftTranscriptSearchLookup
	): Promise<DraftTranscriptSearchRecord> {
		if (!(await this.sessionExists(lookup))) {
			return { status: 'session_not_found' };
		}

		const draftTranscript = await this.getDraftTranscript(lookup);

		if (draftTranscript === null) {
			return { status: 'draft_transcript_unavailable' };
		}

		const [segment] = await this.db
			.select({ segmentIndex: campaignRecordDraftTranscriptSegments.segmentIndex })
			.from(campaignRecordDraftTranscriptSegments)
			.where(
				and(
					eq(campaignRecordDraftTranscriptSegments.campaignId, lookup.campaignId),
					eq(campaignRecordDraftTranscriptSegments.sessionId, lookup.sessionId)
				)
			)
			.limit(1);

		if (segment === undefined) {
			return { status: 'draft_transcript_unavailable' };
		}

		const matches = await this.db
			.select()
			.from(campaignRecordDraftTranscriptSegments)
			.where(
				and(
					eq(campaignRecordDraftTranscriptSegments.campaignId, lookup.campaignId),
					eq(campaignRecordDraftTranscriptSegments.sessionId, lookup.sessionId),
					sql`lower(${campaignRecordDraftTranscriptSegments.text}) like ${`%${escapeLikePattern(
						lookup.term.toLowerCase()
					)}%`} escape '\'`
				)
			)
			.orderBy(asc(campaignRecordDraftTranscriptSegments.segmentIndex));

		return {
			status: 'found',
			language: draftTranscript.language ?? undefined,
			updatedAt: draftTranscript.updatedAt ?? undefined,
			speakerLabelState: transcriptSpeakerLabelState(draftTranscript.speakerLabelState),
			matches: matches.map(transcriptSearchSegmentRecordToDomain)
		};
	}

	async saveDraftCampaignLogMaterial(write: DraftCampaignLogMaterialWrite): Promise<void> {
		if (await this.isDeleted(write)) {
			return;
		}

		await this.db.transaction(async (tx) => {
			await tx
				.insert(campaignRecordSessionMaterials)
				.values({
					campaignId: write.campaignId,
					sessionId: write.sessionId,
					materialType: 'draft_campaign_log',
					campaignLogTitle: write.campaignLog.title ?? null,
					campaignLogContent: write.campaignLog.content,
					campaignLogUpdatedAt: write.campaignLog.updatedAt ?? null
				})
				.onConflictDoUpdate({
					target: [
						campaignRecordSessionMaterials.campaignId,
						campaignRecordSessionMaterials.sessionId,
						campaignRecordSessionMaterials.materialType
					],
					set: {
						campaignLogTitle: write.campaignLog.title ?? null,
						campaignLogContent: write.campaignLog.content,
						campaignLogUpdatedAt: write.campaignLog.updatedAt ?? null
					}
				});

			await tx
				.insert(campaignRecordDraftCampaignLogs)
				.values({
					campaignId: write.campaignId,
					sessionId: write.sessionId,
					title: write.campaignLog.title ?? null,
					content: write.campaignLog.content,
					schemaVersion: write.campaignLog.schemaVersion,
					language: write.campaignLog.language,
					sourceTranscriptReferenceId: write.campaignLog.sourceTranscriptReferenceId ?? null,
					isOfficial: write.campaignLog.isOfficial,
					uncertainties: write.campaignLog.uncertainties,
					updatedAt: write.campaignLog.updatedAt ?? null
				})
				.onConflictDoUpdate({
					target: [
						campaignRecordDraftCampaignLogs.campaignId,
						campaignRecordDraftCampaignLogs.sessionId
					],
					set: {
						title: write.campaignLog.title ?? null,
						content: write.campaignLog.content,
						schemaVersion: write.campaignLog.schemaVersion,
						language: write.campaignLog.language,
						sourceTranscriptReferenceId: write.campaignLog.sourceTranscriptReferenceId ?? null,
						isOfficial: write.campaignLog.isOfficial,
						uncertainties: write.campaignLog.uncertainties,
						updatedAt: write.campaignLog.updatedAt ?? null
					}
				});

			await tx
				.delete(campaignRecordDraftCampaignLogSectionItems)
				.where(
					and(
						eq(campaignRecordDraftCampaignLogSectionItems.campaignId, write.campaignId),
						eq(campaignRecordDraftCampaignLogSectionItems.sessionId, write.sessionId)
					)
				);
			await tx
				.delete(campaignRecordDraftCampaignLogSections)
				.where(
					and(
						eq(campaignRecordDraftCampaignLogSections.campaignId, write.campaignId),
						eq(campaignRecordDraftCampaignLogSections.sessionId, write.sessionId)
					)
				);

			await tx.insert(campaignRecordDraftCampaignLogSections).values(campaignLogSectionRows(write));

			const itemRows = campaignLogSectionItemRows(write);
			if (itemRows.length > 0) {
				await tx.insert(campaignRecordDraftCampaignLogSectionItems).values(itemRows);
			}
		});
	}

	async getLatestDraftCampaignLogRevision(
		lookup: SessionMaterialsLookup
	): Promise<DraftCampaignLogRevisionReadRecord> {
		if (!(await this.sessionExists(lookup))) {
			return { status: 'session_not_found' };
		}

		const [latestPointer] = await this.db
			.select()
			.from(campaignRecordCampaignLogDraftLatestRevisions)
			.where(
				and(
					eq(campaignRecordCampaignLogDraftLatestRevisions.campaignId, lookup.campaignId),
					eq(campaignRecordCampaignLogDraftLatestRevisions.sessionId, lookup.sessionId)
				)
			)
			.limit(1);

		if (latestPointer !== undefined) {
			const revision = await this.getPersistedDraftCampaignLogRevision({
				...lookup,
				revisionId: campaignLogDraftRevisionId(latestPointer.revisionId)
			});

			if (revision === null) {
				return { status: 'draft_campaign_log_unavailable' };
			}

			return {
				status: 'found',
				revision,
				revisionHistory: await this.listDraftCampaignLogRevisionHistory(lookup)
			};
		}

		const initialRevision = await this.getInitialGeneratedDraftCampaignLogRevision(lookup);
		if (initialRevision === null) {
			return { status: 'draft_campaign_log_unavailable' };
		}

		return {
			status: 'found',
			revision: initialRevision,
			revisionHistory: [initialRevision]
		};
	}

	async saveDraftCampaignLogRevision(
		save: DraftCampaignLogRevisionSave
	): Promise<DraftCampaignLogRevisionSaveResult> {
		const transactionResult = await this.db.transaction(async (tx) => {
			const [session] = await tx
				.select({ id: campaignRecordSessions.id })
				.from(campaignRecordSessions)
				.where(
					and(
						eq(campaignRecordSessions.campaignId, save.campaignId),
						eq(campaignRecordSessions.id, save.sessionId)
					)
				)
				.limit(1);

			if (session === undefined) {
				return { status: 'session_not_found' as const };
			}

			const [currentDraft] = await tx
				.select()
				.from(campaignRecordDraftCampaignLogs)
				.where(
					and(
						eq(campaignRecordDraftCampaignLogs.campaignId, save.campaignId),
						eq(campaignRecordDraftCampaignLogs.sessionId, save.sessionId)
					)
				)
				.limit(1);

			if (currentDraft === undefined) {
				return { status: 'draft_campaign_log_unavailable' as const };
			}

			const currentDraftSections = await tx
				.select()
				.from(campaignRecordDraftCampaignLogSections)
				.where(
					and(
						eq(campaignRecordDraftCampaignLogSections.campaignId, save.campaignId),
						eq(campaignRecordDraftCampaignLogSections.sessionId, save.sessionId)
					)
				)
				.orderBy(asc(campaignRecordDraftCampaignLogSections.sectionIndex));
			const currentDraftSectionItems = await tx
				.select()
				.from(campaignRecordDraftCampaignLogSectionItems)
				.where(
					and(
						eq(campaignRecordDraftCampaignLogSectionItems.campaignId, save.campaignId),
						eq(campaignRecordDraftCampaignLogSectionItems.sessionId, save.sessionId)
					)
				)
				.orderBy(
					asc(campaignRecordDraftCampaignLogSectionItems.sectionKey),
					asc(campaignRecordDraftCampaignLogSectionItems.itemIndex)
				);

			const [latestPointer] = await tx
				.select()
				.from(campaignRecordCampaignLogDraftLatestRevisions)
				.where(
					and(
						eq(campaignRecordCampaignLogDraftLatestRevisions.campaignId, save.campaignId),
						eq(campaignRecordCampaignLogDraftLatestRevisions.sessionId, save.sessionId)
					)
				)
				.limit(1);

			const currentInitialRevision = currentDraftCampaignLogToInitialRevision({
				lookup: save,
				record: currentDraft,
				sections: currentDraftSections,
				items: currentDraftSectionItems
			});
			const latestRevision =
				latestPointer === undefined
					? draftCampaignLogRevisionMetadata(currentInitialRevision)
					: draftCampaignLogRevisionRecordToMetadata(
							await tx
								.select()
								.from(campaignRecordCampaignLogDraftRevisions)
								.where(
									and(
										eq(campaignRecordCampaignLogDraftRevisions.campaignId, save.campaignId),
										eq(campaignRecordCampaignLogDraftRevisions.sessionId, save.sessionId),
										eq(campaignRecordCampaignLogDraftRevisions.revisionId, latestPointer.revisionId)
									)
								)
								.limit(1)
								.then(([record]) => record ?? null)
						);

			if (latestRevision === null) {
				return { status: 'draft_campaign_log_unavailable' as const };
			}

			if (latestRevision.revisionId !== save.baseRevisionId) {
				return {
					status: 'stale_conflict' as const,
					latestRevision: draftCampaignLogRevisionMetadata(latestRevision)
				};
			}

			if (latestPointer === undefined) {
				const [existingInitialRevision] = await tx
					.select({ revisionId: campaignRecordCampaignLogDraftRevisions.revisionId })
					.from(campaignRecordCampaignLogDraftRevisions)
					.where(
						and(
							eq(
								campaignRecordCampaignLogDraftRevisions.campaignId,
								currentInitialRevision.campaignId
							),
							eq(
								campaignRecordCampaignLogDraftRevisions.sessionId,
								currentInitialRevision.sessionId
							),
							eq(
								campaignRecordCampaignLogDraftRevisions.revisionId,
								currentInitialRevision.revisionId
							)
						)
					)
					.limit(1);

				if (existingInitialRevision === undefined) {
					await tx
						.insert(campaignRecordCampaignLogDraftRevisions)
						.values(campaignLogRevisionRecordValues(currentInitialRevision));
					await tx
						.insert(campaignRecordCampaignLogDraftRevisionSections)
						.values(campaignLogRevisionSectionRows(currentInitialRevision));
					const initialRevisionItemRows =
						campaignLogRevisionSectionItemRows(currentInitialRevision);
					if (initialRevisionItemRows.length > 0) {
						await tx
							.insert(campaignRecordCampaignLogDraftRevisionSectionItems)
							.values(initialRevisionItemRows);
					}
				}
			}

			await tx
				.insert(campaignRecordCampaignLogDraftRevisions)
				.values(campaignLogRevisionRecordValues(savedDraftCampaignLogRevision(save)));
			await tx
				.insert(campaignRecordCampaignLogDraftRevisionSections)
				.values(campaignLogRevisionSectionRows(save));
			const revisionItemRows = campaignLogRevisionSectionItemRows(save);
			if (revisionItemRows.length > 0) {
				await tx
					.insert(campaignRecordCampaignLogDraftRevisionSectionItems)
					.values(revisionItemRows);
			}

			await tx
				.insert(campaignRecordSessionMaterials)
				.values({
					campaignId: save.campaignId,
					sessionId: save.sessionId,
					materialType: 'draft_campaign_log',
					campaignLogTitle: save.campaignLog.title ?? null,
					campaignLogContent: save.campaignLog.content,
					campaignLogUpdatedAt: save.campaignLog.updatedAt ?? null
				})
				.onConflictDoUpdate({
					target: [
						campaignRecordSessionMaterials.campaignId,
						campaignRecordSessionMaterials.sessionId,
						campaignRecordSessionMaterials.materialType
					],
					set: {
						campaignLogTitle: save.campaignLog.title ?? null,
						campaignLogContent: save.campaignLog.content,
						campaignLogUpdatedAt: save.campaignLog.updatedAt ?? null
					}
				});

			await tx
				.insert(campaignRecordDraftCampaignLogs)
				.values({
					campaignId: save.campaignId,
					sessionId: save.sessionId,
					title: save.campaignLog.title ?? null,
					content: save.campaignLog.content,
					schemaVersion: save.campaignLog.schemaVersion,
					language: save.campaignLog.language,
					sourceTranscriptReferenceId: save.campaignLog.sourceTranscriptReferenceId ?? null,
					isOfficial: save.campaignLog.isOfficial,
					uncertainties: save.campaignLog.uncertainties,
					updatedAt: save.campaignLog.updatedAt ?? null
				})
				.onConflictDoUpdate({
					target: [
						campaignRecordDraftCampaignLogs.campaignId,
						campaignRecordDraftCampaignLogs.sessionId
					],
					set: {
						title: save.campaignLog.title ?? null,
						content: save.campaignLog.content,
						schemaVersion: save.campaignLog.schemaVersion,
						language: save.campaignLog.language,
						sourceTranscriptReferenceId: save.campaignLog.sourceTranscriptReferenceId ?? null,
						isOfficial: save.campaignLog.isOfficial,
						uncertainties: save.campaignLog.uncertainties,
						updatedAt: save.campaignLog.updatedAt ?? null
					}
				});

			await tx
				.delete(campaignRecordDraftCampaignLogSectionItems)
				.where(
					and(
						eq(campaignRecordDraftCampaignLogSectionItems.campaignId, save.campaignId),
						eq(campaignRecordDraftCampaignLogSectionItems.sessionId, save.sessionId)
					)
				);
			await tx
				.delete(campaignRecordDraftCampaignLogSections)
				.where(
					and(
						eq(campaignRecordDraftCampaignLogSections.campaignId, save.campaignId),
						eq(campaignRecordDraftCampaignLogSections.sessionId, save.sessionId)
					)
				);
			await tx
				.insert(campaignRecordDraftCampaignLogSections)
				.values(campaignLogSectionRows({ ...save, campaignLog: save.campaignLog }));
			const currentItemRows = campaignLogSectionItemRows({
				...save,
				campaignLog: save.campaignLog
			});
			if (currentItemRows.length > 0) {
				await tx.insert(campaignRecordDraftCampaignLogSectionItems).values(currentItemRows);
			}

			await tx
				.insert(campaignRecordCampaignLogDraftLatestRevisions)
				.values({
					campaignId: save.campaignId,
					sessionId: save.sessionId,
					revisionId: save.revisionId,
					updatedAt: save.savedAt
				})
				.onConflictDoUpdate({
					target: [
						campaignRecordCampaignLogDraftLatestRevisions.campaignId,
						campaignRecordCampaignLogDraftLatestRevisions.sessionId
					],
					set: {
						revisionId: save.revisionId,
						updatedAt: save.savedAt
					}
				});

			await tx
				.update(campaignRecordSessionCorrectionDrafts)
				.set({ activeRevisionId: save.revisionId })
				.where(
					and(
						eq(campaignRecordSessionCorrectionDrafts.campaignId, save.campaignId),
						eq(campaignRecordSessionCorrectionDrafts.sessionId, save.sessionId)
					)
				);

			return { status: 'saved' as const };
		});

		if (transactionResult.status !== 'saved') {
			return transactionResult;
		}

		const readRecord = await this.getLatestDraftCampaignLogRevision(save);
		if (readRecord.status !== 'found') {
			return readRecord;
		}

		return {
			status: 'found',
			revision: readRecord.revision,
			revisionHistory: readRecord.revisionHistory
		};
	}

	private async getDraftTranscript(lookup: SessionMaterialsLookup) {
		const [record] = await this.db
			.select()
			.from(campaignRecordDraftTranscripts)
			.where(
				and(
					eq(campaignRecordDraftTranscripts.campaignId, lookup.campaignId),
					eq(campaignRecordDraftTranscripts.sessionId, lookup.sessionId)
				)
			)
			.limit(1);

		return record ?? null;
	}

	private async listDraftTranscriptSegments(lookup: SessionMaterialsLookup) {
		return this.db
			.select()
			.from(campaignRecordDraftTranscriptSegments)
			.where(
				and(
					eq(campaignRecordDraftTranscriptSegments.campaignId, lookup.campaignId),
					eq(campaignRecordDraftTranscriptSegments.sessionId, lookup.sessionId)
				)
			)
			.orderBy(asc(campaignRecordDraftTranscriptSegments.segmentIndex));
	}

	private async getDraftCampaignLog(lookup: SessionMaterialsLookup) {
		const [record] = await this.db
			.select()
			.from(campaignRecordDraftCampaignLogs)
			.where(
				and(
					eq(campaignRecordDraftCampaignLogs.campaignId, lookup.campaignId),
					eq(campaignRecordDraftCampaignLogs.sessionId, lookup.sessionId)
				)
			)
			.limit(1);

		return record ?? null;
	}

	private async sessionExists(lookup: SessionMaterialsLookup): Promise<boolean> {
		if (await this.isDeleted(lookup)) {
			return false;
		}

		const [session] = await this.db
			.select({ id: campaignRecordSessions.id })
			.from(campaignRecordSessions)
			.where(
				and(
					eq(campaignRecordSessions.campaignId, lookup.campaignId),
					eq(campaignRecordSessions.id, lookup.sessionId)
				)
			)
			.limit(1);

		return session !== undefined;
	}

	private async isDeleted(lookup: SessionMaterialsLookup): Promise<boolean> {
		const [deletion] = await this.db
			.select({ sessionId: campaignRecordUnpublishedSessionDeletions.sessionId })
			.from(campaignRecordUnpublishedSessionDeletions)
			.where(
				and(
					eq(campaignRecordUnpublishedSessionDeletions.campaignId, lookup.campaignId),
					eq(campaignRecordUnpublishedSessionDeletions.sessionId, lookup.sessionId)
				)
			)
			.limit(1);

		return deletion !== undefined;
	}

	private async hasPublishedRecord(lookup: SessionMaterialsLookup): Promise<boolean> {
		const [record] = await this.db
			.select({ id: campaignRecordPublishedSessionRecords.id })
			.from(campaignRecordPublishedSessionRecords)
			.where(
				and(
					eq(campaignRecordPublishedSessionRecords.campaignId, lookup.campaignId),
					eq(campaignRecordPublishedSessionRecords.sessionId, lookup.sessionId)
				)
			)
			.limit(1);

		return record !== undefined;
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

	private async deletionMaterialClasses(
		lookup: SessionMaterialsLookup
	): Promise<readonly UnpublishedSessionDeletionMaterialClass[]> {
		const records = await this.db
			.select({ materialType: campaignRecordSessionMaterials.materialType })
			.from(campaignRecordSessionMaterials)
			.where(
				and(
					eq(campaignRecordSessionMaterials.campaignId, lookup.campaignId),
					eq(campaignRecordSessionMaterials.sessionId, lookup.sessionId)
				)
			);
		const materialTypes = new Set(records.map((record) => record.materialType));
		const [draftRevision] = await this.db
			.select({ revisionId: campaignRecordCampaignLogDraftRevisions.revisionId })
			.from(campaignRecordCampaignLogDraftRevisions)
			.where(
				and(
					eq(campaignRecordCampaignLogDraftRevisions.campaignId, lookup.campaignId),
					eq(campaignRecordCampaignLogDraftRevisions.sessionId, lookup.sessionId)
				)
			)
			.limit(1);

		const materialClasses: UnpublishedSessionDeletionMaterialClass[] = [];
		if (materialTypes.has('raw_audio')) {
			materialClasses.push('raw_audio');
		}
		if (materialTypes.has('draft_transcript')) {
			materialClasses.push('draft_transcript');
		}
		if (materialTypes.has('draft_campaign_log')) {
			materialClasses.push('draft_campaign_log');
		}
		if (draftRevision !== undefined) {
			materialClasses.push('draft_revision');
		}

		return materialClasses;
	}

	private async getInitialGeneratedDraftCampaignLogRevision(
		lookup: SessionMaterialsLookup
	): Promise<CampaignLogDraftRevision | null> {
		const draftCampaignLog = await this.getDraftCampaignLog(lookup);

		if (draftCampaignLog === null) {
			return null;
		}

		return currentDraftCampaignLogToInitialRevision({
			lookup,
			record: draftCampaignLog,
			sections: await this.listDraftCampaignLogSections(lookup),
			items: await this.listDraftCampaignLogSectionItems(lookup)
		});
	}

	private async getLatestDraftCampaignLogDraftRevisionForMaterials(
		lookup: SessionMaterialsLookup
	): Promise<CampaignLogDraftRevision | null> {
		const [latestPointer] = await this.db
			.select({ revisionId: campaignRecordCampaignLogDraftLatestRevisions.revisionId })
			.from(campaignRecordCampaignLogDraftLatestRevisions)
			.where(
				and(
					eq(campaignRecordCampaignLogDraftLatestRevisions.campaignId, lookup.campaignId),
					eq(campaignRecordCampaignLogDraftLatestRevisions.sessionId, lookup.sessionId)
				)
			)
			.limit(1);

		return latestPointer === undefined
			? null
			: this.getPersistedDraftCampaignLogRevision({
					...lookup,
					revisionId: campaignLogDraftRevisionId(latestPointer.revisionId)
				});
	}

	private async getPersistedDraftCampaignLogRevision(
		lookup: SessionMaterialsLookup & { revisionId: CampaignLogDraftRevisionId }
	): Promise<CampaignLogDraftRevision | null> {
		return persistedDraftCampaignLogRevisionFromDatabase({ db: this.db, lookup });
	}

	private async listDraftCampaignLogRevisionHistory(
		lookup: SessionMaterialsLookup
	): Promise<CampaignLogDraftRevision[]> {
		const records = await this.db
			.select()
			.from(campaignRecordCampaignLogDraftRevisions)
			.where(
				and(
					eq(campaignRecordCampaignLogDraftRevisions.campaignId, lookup.campaignId),
					eq(campaignRecordCampaignLogDraftRevisions.sessionId, lookup.sessionId)
				)
			)
			.orderBy(
				desc(campaignRecordCampaignLogDraftRevisions.createdAt),
				desc(campaignRecordCampaignLogDraftRevisions.revisionId)
			);

		const revisions = (
			await Promise.all(
				records.map((record) =>
					this.getPersistedDraftCampaignLogRevision({
						...lookup,
						revisionId: campaignLogDraftRevisionId(record.revisionId)
					})
				)
			)
		).filter((revision): revision is CampaignLogDraftRevision => revision !== null);

		if (revisions.some((revision) => revision.revisionId === initialRevisionId(lookup))) {
			return revisions;
		}

		const initialRevision = await this.getInitialGeneratedDraftCampaignLogRevision(lookup);
		return initialRevision === null ? revisions : [...revisions, initialRevision];
	}

	private async listDraftCampaignLogSections(lookup: SessionMaterialsLookup) {
		return this.db
			.select()
			.from(campaignRecordDraftCampaignLogSections)
			.where(
				and(
					eq(campaignRecordDraftCampaignLogSections.campaignId, lookup.campaignId),
					eq(campaignRecordDraftCampaignLogSections.sessionId, lookup.sessionId)
				)
			)
			.orderBy(asc(campaignRecordDraftCampaignLogSections.sectionIndex));
	}

	private async listDraftCampaignLogSectionItems(lookup: SessionMaterialsLookup) {
		return this.db
			.select()
			.from(campaignRecordDraftCampaignLogSectionItems)
			.where(
				and(
					eq(campaignRecordDraftCampaignLogSectionItems.campaignId, lookup.campaignId),
					eq(campaignRecordDraftCampaignLogSectionItems.sessionId, lookup.sessionId)
				)
			)
			.orderBy(
				asc(campaignRecordDraftCampaignLogSectionItems.sectionKey),
				asc(campaignRecordDraftCampaignLogSectionItems.itemIndex)
			);
	}
}

function sessionPredicate(
	table: {
		campaignId: AnyPgColumn;
		sessionId: AnyPgColumn;
	},
	lookup: SessionMaterialsLookup
) {
	return and(eq(table.campaignId, lookup.campaignId), eq(table.sessionId, lookup.sessionId));
}

function secondsToMilliseconds(value: number | undefined): number | null {
	return value === undefined ? null : Math.round(value * 1000);
}

function millisecondsToSeconds(value: number | null): number | undefined {
	return value === null ? undefined : value / 1000;
}

function draftTranscriptRecordToStructuredTranscript(
	record: CampaignRecordDraftTranscriptRecord,
	segments: readonly CampaignRecordDraftTranscriptSegmentRecord[]
): StructuredDraftTranscript {
	return {
		content: record.content,
		language: record.language ?? undefined,
		updatedAt: record.updatedAt ?? undefined,
		sourceRawAudioReferenceId: record.sourceRawAudioReferenceId ?? undefined,
		speakerLabelState: transcriptSpeakerLabelState(record.speakerLabelState),
		segments: segments.map(draftTranscriptSegmentRecordToDomain)
	};
}

function draftTranscriptSegmentRecordToDomain(
	record: CampaignRecordDraftTranscriptSegmentRecord
): DraftTranscriptSegment {
	const segment: DraftTranscriptSegment = {
		text: record.text
	};

	const startOffsetSeconds = millisecondsToSeconds(record.startOffsetMilliseconds);
	if (startOffsetSeconds !== undefined) {
		segment.startOffsetSeconds = startOffsetSeconds;
	}

	const endOffsetSeconds = millisecondsToSeconds(record.endOffsetMilliseconds);
	if (endOffsetSeconds !== undefined) {
		segment.endOffsetSeconds = endOffsetSeconds;
	}

	if (record.speakerLabelKind !== null && record.speakerLabel !== null) {
		segment.speakerLabel = {
			kind: transcriptSpeakerLabelKind(record.speakerLabelKind),
			label: record.speakerLabel
		};
	}

	return segment;
}

function transcriptSearchSegmentRecordToDomain(
	record: CampaignRecordDraftTranscriptSegmentRecord
): DraftTranscriptSearchMatch {
	const match: DraftTranscriptSearchMatch = {
		segmentIndex: record.segmentIndex,
		text: record.text
	};

	const startOffsetSeconds = millisecondsToSeconds(record.startOffsetMilliseconds);
	if (startOffsetSeconds !== undefined) {
		match.startOffsetSeconds = startOffsetSeconds;
	}

	const endOffsetSeconds = millisecondsToSeconds(record.endOffsetMilliseconds);
	if (endOffsetSeconds !== undefined) {
		match.endOffsetSeconds = endOffsetSeconds;
	}

	if (record.speakerLabelKind !== null && record.speakerLabel !== null) {
		match.speakerLabel = {
			kind: transcriptSpeakerLabelKind(record.speakerLabelKind),
			label: record.speakerLabel
		};
	}

	return match;
}

function transcriptSpeakerLabelState(value: string): DraftTranscriptSpeakerLabelState {
	if (value === 'best_effort' || value === 'unavailable') {
		return value;
	}

	throw new Error(`Invalid Campaign Record transcript speaker label state: ${value}`);
}

function transcriptSpeakerLabelKind(value: string): 'named' | 'placeholder' {
	if (value === 'named' || value === 'placeholder') {
		return value;
	}

	throw new Error(`Invalid Campaign Record transcript speaker label kind: ${value}`);
}

function escapeLikePattern(value: string): string {
	return value.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
}

function campaignLogSectionRows(write: DraftCampaignLogMaterialWrite) {
	return campaignLogSectionOrder.map((definition, sectionIndex) => {
		if (definition.sectionId === 'recap') {
			return {
				campaignId: write.campaignId,
				sessionId: write.sessionId,
				sectionKey: definition.sectionId,
				sectionIndex,
				title: write.campaignLog.sections.recap.title ?? null,
				description: write.campaignLog.sections.recap.description,
				confidence: write.campaignLog.sections.recap.confidence ?? null,
				sourceReferences: write.campaignLog.sections.recap.sourceReferences ?? []
			};
		}

		return {
			campaignId: write.campaignId,
			sessionId: write.sessionId,
			sectionKey: definition.sectionId,
			sectionIndex,
			title: null,
			description: null,
			confidence: null,
			sourceReferences: []
		};
	});
}

function campaignLogSectionItemRows(write: DraftCampaignLogMaterialWrite) {
	return campaignLogItemSectionDefinitions().flatMap((definition) =>
		campaignLogItems(write.campaignLog.sections, definition).map((item, itemIndex) => ({
			campaignId: write.campaignId,
			sessionId: write.sessionId,
			sectionKey: definition.sectionId,
			itemIndex,
			title: item.title ?? null,
			name: item.name ?? null,
			description: item.description,
			involvedNames: item.involvedNames ?? [],
			confidence: item.confidence ?? null,
			sourceReferences: item.sourceReferences ?? []
		}))
	);
}

function campaignLogItemSectionDefinitions(): readonly CampaignLogItemSectionDefinition[] {
	return campaignLogSectionOrder.filter(
		(definition): definition is CampaignLogItemSectionDefinition => definition.sectionId !== 'recap'
	);
}

function campaignLogItems(
	sections: DraftCampaignLogSections,
	definition: CampaignLogItemSectionDefinition
): readonly DraftCampaignLogSectionItem[] {
	return sections[definition.property];
}

function initialRevisionId(lookup: SessionMaterialsLookup): CampaignLogDraftRevisionId {
	return campaignLogDraftRevisionId(
		`draft-campaign-log-revision-generated-${lookup.campaignId}-${lookup.sessionId}`
	);
}

function currentDraftCampaignLogToInitialRevision(input: {
	lookup: SessionMaterialsLookup;
	record: Parameters<typeof draftCampaignLogRecordToDomain>[0]['record'] & { createdAt: string };
	sections: Parameters<typeof draftCampaignLogRecordToDomain>[0]['sections'];
	items: Parameters<typeof draftCampaignLogRecordToDomain>[0]['items'];
}): CampaignLogDraftRevision {
	return {
		campaignId: campaignId(input.lookup.campaignId),
		sessionId: campaignSessionId(input.lookup.sessionId),
		revisionId: initialRevisionId(input.lookup),
		origin: 'generated',
		createdAt: input.record.updatedAt ?? input.record.createdAt,
		campaignLog: draftCampaignLogRecordToDomain(input)
	};
}

async function persistedDraftCampaignLogRevisionFromDatabase(input: {
	db: Us001DrizzleDatabase;
	lookup: SessionMaterialsLookup & { revisionId: CampaignLogDraftRevisionId };
}): Promise<CampaignLogDraftRevision | null> {
	const [record] = await input.db
		.select()
		.from(campaignRecordCampaignLogDraftRevisions)
		.where(
			and(
				eq(campaignRecordCampaignLogDraftRevisions.campaignId, input.lookup.campaignId),
				eq(campaignRecordCampaignLogDraftRevisions.sessionId, input.lookup.sessionId),
				eq(campaignRecordCampaignLogDraftRevisions.revisionId, input.lookup.revisionId)
			)
		)
		.limit(1);

	if (record === undefined) {
		return null;
	}

	const sections = await input.db
		.select()
		.from(campaignRecordCampaignLogDraftRevisionSections)
		.where(
			and(
				eq(campaignRecordCampaignLogDraftRevisionSections.campaignId, input.lookup.campaignId),
				eq(campaignRecordCampaignLogDraftRevisionSections.sessionId, input.lookup.sessionId),
				eq(campaignRecordCampaignLogDraftRevisionSections.revisionId, input.lookup.revisionId)
			)
		)
		.orderBy(asc(campaignRecordCampaignLogDraftRevisionSections.sectionIndex));
	const items = await input.db
		.select()
		.from(campaignRecordCampaignLogDraftRevisionSectionItems)
		.where(
			and(
				eq(campaignRecordCampaignLogDraftRevisionSectionItems.campaignId, input.lookup.campaignId),
				eq(campaignRecordCampaignLogDraftRevisionSectionItems.sessionId, input.lookup.sessionId),
				eq(campaignRecordCampaignLogDraftRevisionSectionItems.revisionId, input.lookup.revisionId)
			)
		)
		.orderBy(
			asc(campaignRecordCampaignLogDraftRevisionSectionItems.sectionKey),
			asc(campaignRecordCampaignLogDraftRevisionSectionItems.itemIndex)
		);

	return draftCampaignLogRevisionRecordToDomain({ record, sections, items });
}

async function latestCampaignLogDraftRevisionForPublication(
	db: Us001DrizzleDatabase,
	lookup: SessionMaterialsLookup
): Promise<CampaignLogDraftRevision | null> {
	const [latestPointer] = await db
		.select({ revisionId: campaignRecordCampaignLogDraftLatestRevisions.revisionId })
		.from(campaignRecordCampaignLogDraftLatestRevisions)
		.where(
			and(
				eq(campaignRecordCampaignLogDraftLatestRevisions.campaignId, lookup.campaignId),
				eq(campaignRecordCampaignLogDraftLatestRevisions.sessionId, lookup.sessionId)
			)
		)
		.limit(1);

	if (latestPointer !== undefined) {
		return persistedDraftCampaignLogRevisionFromDatabase({
			db,
			lookup: {
				...lookup,
				revisionId: campaignLogDraftRevisionId(latestPointer.revisionId)
			}
		});
	}

	const [draftCampaignLog] = await db
		.select()
		.from(campaignRecordDraftCampaignLogs)
		.where(
			and(
				eq(campaignRecordDraftCampaignLogs.campaignId, lookup.campaignId),
				eq(campaignRecordDraftCampaignLogs.sessionId, lookup.sessionId)
			)
		)
		.limit(1);

	if (draftCampaignLog === undefined) {
		return null;
	}

	const sections = await db
		.select()
		.from(campaignRecordDraftCampaignLogSections)
		.where(
			and(
				eq(campaignRecordDraftCampaignLogSections.campaignId, lookup.campaignId),
				eq(campaignRecordDraftCampaignLogSections.sessionId, lookup.sessionId)
			)
		)
		.orderBy(asc(campaignRecordDraftCampaignLogSections.sectionIndex));
	const items = await db
		.select()
		.from(campaignRecordDraftCampaignLogSectionItems)
		.where(
			and(
				eq(campaignRecordDraftCampaignLogSectionItems.campaignId, lookup.campaignId),
				eq(campaignRecordDraftCampaignLogSectionItems.sessionId, lookup.sessionId)
			)
		)
		.orderBy(
			asc(campaignRecordDraftCampaignLogSectionItems.sectionKey),
			asc(campaignRecordDraftCampaignLogSectionItems.itemIndex)
		);

	return currentDraftCampaignLogToInitialRevision({
		lookup,
		record: draftCampaignLog,
		sections,
		items
	});
}

async function supportingTranscriptSnapshotReferenceIdFromDatabase(
	db: Us001DrizzleDatabase,
	lookup: SessionMaterialsLookup
): Promise<string | null> {
	const [draftTranscript] = await db
		.select({
			updatedAt: campaignRecordDraftTranscripts.updatedAt
		})
		.from(campaignRecordDraftTranscripts)
		.where(
			and(
				eq(campaignRecordDraftTranscripts.campaignId, lookup.campaignId),
				eq(campaignRecordDraftTranscripts.sessionId, lookup.sessionId)
			)
		)
		.limit(1);

	if (draftTranscript === undefined) {
		return null;
	}

	const [segment] = await db
		.select({ segmentIndex: campaignRecordDraftTranscriptSegments.segmentIndex })
		.from(campaignRecordDraftTranscriptSegments)
		.where(
			and(
				eq(campaignRecordDraftTranscriptSegments.campaignId, lookup.campaignId),
				eq(campaignRecordDraftTranscriptSegments.sessionId, lookup.sessionId)
			)
		)
		.limit(1);

	if (segment === undefined) {
		return null;
	}

	return `draft-transcript-snapshot-${lookup.campaignId}-${lookup.sessionId}-${
		draftTranscript.updatedAt ?? 'unversioned'
	}`;
}

async function latestPublishedSessionRecordFromDatabase(
	db: Us001DrizzleDatabase,
	lookup: LatestPublishedSessionRecordLookup
): Promise<PublishedSessionRecord | null> {
	const [record] = await db
		.select()
		.from(campaignRecordPublishedSessionRecords)
		.where(
			and(
				eq(campaignRecordPublishedSessionRecords.campaignId, lookup.campaignId),
				eq(campaignRecordPublishedSessionRecords.sessionId, lookup.sessionId)
			)
		)
		.orderBy(desc(campaignRecordPublishedSessionRecords.versionNumber))
		.limit(1);

	return record === undefined ? null : publishedRecordToDomain(record);
}

type PublishedSnapshotForCorrection =
	| {
			status: 'found';
			record: PublishedSessionRecordVersion;
			campaignLog: StructuredDraftCampaignLog;
	  }
	| {
			status: 'not_found';
	  }
	| {
			status: 'source_snapshot_unavailable';
	  };

async function latestPublishedSnapshotForCorrection(
	db: Us001DrizzleDatabase,
	lookup: LatestPublishedSessionRecordLookup
): Promise<PublishedSnapshotForCorrection> {
	const [record] = await db
		.select()
		.from(campaignRecordPublishedSessionRecords)
		.where(
			and(
				eq(campaignRecordPublishedSessionRecords.campaignId, lookup.campaignId),
				eq(campaignRecordPublishedSessionRecords.sessionId, lookup.sessionId)
			)
		)
		.orderBy(desc(campaignRecordPublishedSessionRecords.versionNumber))
		.limit(1);

	if (record === undefined) {
		return { status: 'not_found' };
	}

	const version = publishedSessionRecordVersionFromRecord(record);
	if (version === null) {
		return { status: 'source_snapshot_unavailable' };
	}

	const campaignLog = await publishedCampaignLogSnapshotFromDatabase(
		db,
		record,
		record.publishedAt
	);
	if (campaignLog === null) {
		return { status: 'source_snapshot_unavailable' };
	}

	return {
		status: 'found',
		record: version,
		campaignLog
	};
}

async function publishedSessionRecordVersionByIdFromDatabase(
	db: Us001DrizzleDatabase,
	recordId: string
): Promise<PublishedSessionRecordVersion | null> {
	const [record] = await db
		.select()
		.from(campaignRecordPublishedSessionRecords)
		.where(eq(campaignRecordPublishedSessionRecords.id, recordId))
		.limit(1);

	return record === undefined ? null : publishedSessionRecordVersionFromRecord(record);
}

function publishedSessionRecordVersionFromRecord(
	record: CampaignRecordPublishedSessionRecord
): PublishedSessionRecordVersion | null {
	if (
		record.publishedBy === null ||
		record.sourceDraftRevisionId === null ||
		record.supportingTranscriptSnapshotReferenceId === null
	) {
		return null;
	}

	return {
		recordId: publishedSessionRecordId(record.id),
		campaignId: campaignId(record.campaignId),
		sessionId: campaignSessionId(record.sessionId),
		versionNumber: campaignRecordVersionNumber(record.versionNumber),
		title: record.title,
		body: record.body,
		publishedAt: record.publishedAt,
		publishedBy: authenticatedPersonId(record.publishedBy),
		sourceDraftRevisionId: campaignLogDraftRevisionId(record.sourceDraftRevisionId),
		supportingTranscriptSnapshotReferenceId: record.supportingTranscriptSnapshotReferenceId
	};
}

async function publishedCampaignLogSnapshotFromDatabase(
	db: Us001DrizzleDatabase,
	record: CampaignRecordPublishedSessionRecord,
	updatedAt: string
): Promise<StructuredDraftCampaignLog | null> {
	if (record.schemaVersion === null || record.language === null) {
		return null;
	}

	const sections = await db
		.select()
		.from(campaignRecordPublishedSessionRecordSections)
		.where(eq(campaignRecordPublishedSessionRecordSections.recordId, record.id))
		.orderBy(asc(campaignRecordPublishedSessionRecordSections.sectionIndex));
	const items = await db
		.select()
		.from(campaignRecordPublishedSessionRecordSectionItems)
		.where(eq(campaignRecordPublishedSessionRecordSectionItems.recordId, record.id))
		.orderBy(
			asc(campaignRecordPublishedSessionRecordSectionItems.sectionKey),
			asc(campaignRecordPublishedSessionRecordSectionItems.itemIndex)
		);

	if (sections.length === 0) {
		return null;
	}

	try {
		return draftCampaignLogRecordToDomain({
			record: {
				title: record.title,
				content: record.body,
				updatedAt,
				schemaVersion: record.schemaVersion,
				language: record.language,
				sourceTranscriptReferenceId: record.sourceTranscriptReferenceId,
				isOfficial: false,
				uncertainties: record.uncertainties
			},
			sections,
			items
		});
	} catch {
		return null;
	}
}

type CorrectionDraftLookupRecord =
	| {
			status: 'found';
			correctionDraft: SessionCorrectionDraftRecord;
	  }
	| {
			status: 'not_found';
	  }
	| {
			status: 'source_snapshot_unavailable';
	  };

async function correctionDraftFromDatabase(input: {
	db: Us001DrizzleDatabase;
	lookup: SessionMaterialsLookup;
	status: 'started' | 'active';
}): Promise<CorrectionDraftLookupRecord> {
	const [record] = await input.db
		.select()
		.from(campaignRecordSessionCorrectionDrafts)
		.where(
			and(
				eq(campaignRecordSessionCorrectionDrafts.campaignId, input.lookup.campaignId),
				eq(campaignRecordSessionCorrectionDrafts.sessionId, input.lookup.sessionId)
			)
		)
		.limit(1);

	if (record === undefined) {
		return { status: 'not_found' };
	}

	const sourcePublishedRecord = await publishedSessionRecordVersionByIdFromDatabase(
		input.db,
		record.sourcePublishedRecordId
	);
	const draftRevision = await persistedDraftCampaignLogRevisionFromDatabase({
		db: input.db,
		lookup: {
			campaignId: input.lookup.campaignId,
			sessionId: input.lookup.sessionId,
			revisionId: campaignLogDraftRevisionId(record.activeRevisionId)
		}
	});

	if (sourcePublishedRecord === null || draftRevision === null) {
		return { status: 'source_snapshot_unavailable' };
	}

	return {
		status: 'found',
		correctionDraft: correctionDraftRecordFromDatabase({
			record,
			sourcePublishedRecord,
			draftRevision,
			status: input.status
		})
	};
}

function correctionDraftRecordFromDatabase(input: {
	record: CampaignRecordSessionCorrectionDraftRecord;
	sourcePublishedRecord: PublishedSessionRecordVersion;
	draftRevision: CampaignLogDraftRevision;
	status: 'started' | 'active';
}): SessionCorrectionDraftRecord {
	return {
		status: input.status,
		campaignId: campaignId(input.record.campaignId),
		sessionId: campaignSessionId(input.record.sessionId),
		sourcePublishedRecord: input.sourcePublishedRecord,
		supportingTranscriptSnapshotReferenceId: input.record.supportingTranscriptSnapshotReferenceId,
		draftRevision: input.draftRevision
	};
}

async function replaceCurrentDraftCampaignLog(
	db: Us001DrizzleDatabase,
	write: DraftCampaignLogMaterialWrite
): Promise<void> {
	await db
		.insert(campaignRecordSessionMaterials)
		.values({
			campaignId: write.campaignId,
			sessionId: write.sessionId,
			materialType: 'draft_campaign_log',
			campaignLogTitle: write.campaignLog.title ?? null,
			campaignLogContent: write.campaignLog.content,
			campaignLogUpdatedAt: write.campaignLog.updatedAt ?? null
		})
		.onConflictDoUpdate({
			target: [
				campaignRecordSessionMaterials.campaignId,
				campaignRecordSessionMaterials.sessionId,
				campaignRecordSessionMaterials.materialType
			],
			set: {
				campaignLogTitle: write.campaignLog.title ?? null,
				campaignLogContent: write.campaignLog.content,
				campaignLogUpdatedAt: write.campaignLog.updatedAt ?? null
			}
		});

	await db
		.insert(campaignRecordDraftCampaignLogs)
		.values({
			campaignId: write.campaignId,
			sessionId: write.sessionId,
			title: write.campaignLog.title ?? null,
			content: write.campaignLog.content,
			schemaVersion: write.campaignLog.schemaVersion,
			language: write.campaignLog.language,
			sourceTranscriptReferenceId: write.campaignLog.sourceTranscriptReferenceId ?? null,
			isOfficial: write.campaignLog.isOfficial,
			uncertainties: write.campaignLog.uncertainties,
			updatedAt: write.campaignLog.updatedAt ?? null
		})
		.onConflictDoUpdate({
			target: [
				campaignRecordDraftCampaignLogs.campaignId,
				campaignRecordDraftCampaignLogs.sessionId
			],
			set: {
				title: write.campaignLog.title ?? null,
				content: write.campaignLog.content,
				schemaVersion: write.campaignLog.schemaVersion,
				language: write.campaignLog.language,
				sourceTranscriptReferenceId: write.campaignLog.sourceTranscriptReferenceId ?? null,
				isOfficial: write.campaignLog.isOfficial,
				uncertainties: write.campaignLog.uncertainties,
				updatedAt: write.campaignLog.updatedAt ?? null
			}
		});

	await db
		.delete(campaignRecordDraftCampaignLogSectionItems)
		.where(
			and(
				eq(campaignRecordDraftCampaignLogSectionItems.campaignId, write.campaignId),
				eq(campaignRecordDraftCampaignLogSectionItems.sessionId, write.sessionId)
			)
		);
	await db
		.delete(campaignRecordDraftCampaignLogSections)
		.where(
			and(
				eq(campaignRecordDraftCampaignLogSections.campaignId, write.campaignId),
				eq(campaignRecordDraftCampaignLogSections.sessionId, write.sessionId)
			)
		);
	await db.insert(campaignRecordDraftCampaignLogSections).values(campaignLogSectionRows(write));
	const itemRows = campaignLogSectionItemRows(write);
	if (itemRows.length > 0) {
		await db.insert(campaignRecordDraftCampaignLogSectionItems).values(itemRows);
	}
}

function publishedSessionRecordVersionFromDraft(input: {
	request: PublishSessionRecordRequest;
	versionNumber: number;
	latestDraftRevision: CampaignLogDraftRevision;
	supportingTranscriptSnapshotReferenceId: string;
}): PublishedSessionRecordVersion {
	return {
		recordId: publishedSessionRecordId(input.request.recordId),
		campaignId: campaignId(input.request.campaignId),
		sessionId: campaignSessionId(input.request.sessionId),
		versionNumber: campaignRecordVersionNumber(input.versionNumber),
		title: input.latestDraftRevision.campaignLog.title ?? 'Official session record',
		body: input.latestDraftRevision.campaignLog.content,
		publishedAt: input.request.publishedAt,
		publishedBy: authenticatedPersonId(input.request.publishedBy),
		sourceDraftRevisionId: campaignLogDraftRevisionId(input.request.sourceDraftRevisionId),
		supportingTranscriptSnapshotReferenceId: input.supportingTranscriptSnapshotReferenceId
	};
}

function correctedPublishedSessionRecordVersionFromDraft(input: {
	request: PublishCorrectedSessionRecordRequest;
	versionNumber: number;
	latestDraftRevision: CampaignLogDraftRevision;
	supportingTranscriptSnapshotReferenceId: string;
	sourcePublishedRecord: PublishedSessionRecordVersion;
}): CorrectedPublishedSessionRecordVersion {
	return {
		recordId: publishedSessionRecordId(input.request.recordId),
		campaignId: campaignId(input.request.campaignId),
		sessionId: campaignSessionId(input.request.sessionId),
		versionNumber: campaignRecordVersionNumber(input.versionNumber),
		title: input.latestDraftRevision.campaignLog.title ?? 'Official session record',
		body: input.latestDraftRevision.campaignLog.content,
		publishedAt: input.request.publishedAt,
		publishedBy: authenticatedPersonId(input.request.publishedBy),
		sourceDraftRevisionId: campaignLogDraftRevisionId(
			input.request.sourceCorrectionDraftRevisionId
		),
		supportingTranscriptSnapshotReferenceId: input.supportingTranscriptSnapshotReferenceId,
		correctionSource: {
			correctionDraftRevisionId: campaignLogDraftRevisionId(
				input.request.sourceCorrectionDraftRevisionId
			),
			sourcePublishedRecord: input.sourcePublishedRecord
		}
	};
}

async function publishedVersionFromRecordWithCorrectionSource(
	db: Us001DrizzleDatabase,
	record: CampaignRecordPublishedSessionRecord
): Promise<PublishedSessionRecordVersion | CorrectedPublishedSessionRecordVersion | null> {
	const version = publishedSessionRecordVersionFromRecord(record);
	if (version === null) {
		return null;
	}

	if (
		record.correctionSourceDraftRevisionId === null ||
		record.correctionSourcePublishedRecordId === null
	) {
		return version;
	}

	const sourcePublishedRecord = await publishedSessionRecordVersionByIdFromDatabase(
		db,
		record.correctionSourcePublishedRecordId
	);
	if (sourcePublishedRecord === null) {
		return null;
	}

	return {
		...version,
		correctionSource: {
			correctionDraftRevisionId: campaignLogDraftRevisionId(record.correctionSourceDraftRevisionId),
			sourcePublishedRecord
		}
	};
}

function draftCampaignLogRevisionRecordToDomain(input: {
	record: CampaignRecordCampaignLogDraftRevisionRecord;
	sections: readonly CampaignRecordCampaignLogDraftRevisionSectionRecord[];
	items: readonly CampaignRecordCampaignLogDraftRevisionSectionItemRecord[];
}): CampaignLogDraftRevision {
	const metadata = draftCampaignLogRevisionRecordToMetadata(input.record);
	if (metadata === null) {
		throw new Error('Missing Campaign Record campaign-log draft revision record');
	}

	return {
		...metadata,
		campaignLog: draftCampaignLogRecordToDomain(input)
	};
}

function draftCampaignLogRevisionRecordToMetadata(
	record: CampaignRecordCampaignLogDraftRevisionRecord | null
): CampaignLogDraftRevisionMetadata | null {
	if (record === null) {
		return null;
	}

	return {
		campaignId: campaignId(record.campaignId),
		sessionId: campaignSessionId(record.sessionId),
		revisionId: campaignLogDraftRevisionId(record.revisionId),
		origin: draftCampaignLogRevisionOrigin(record.origin),
		createdAt: record.createdAt,
		...(record.createdBy === null ? {} : { createdBy: authenticatedPersonId(record.createdBy) })
	};
}

function draftCampaignLogRevisionOrigin(value: string): CampaignLogDraftRevision['origin'] {
	if (value === 'generated' || value === 'member_saved' || value === 'correction_started') {
		return value;
	}

	throw new Error(`Invalid Campaign Record campaign-log draft revision origin: ${value}`);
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

function savedDraftCampaignLogRevision(
	save: DraftCampaignLogRevisionSave
): CampaignLogDraftRevision {
	return {
		campaignId: save.campaignId,
		sessionId: save.sessionId,
		revisionId: save.revisionId,
		origin: 'member_saved',
		createdBy: save.savedBy,
		createdAt: save.savedAt,
		campaignLog: save.campaignLog
	};
}

function campaignLogRevisionRecordValues(revision: CampaignLogDraftRevision) {
	return {
		campaignId: revision.campaignId,
		sessionId: revision.sessionId,
		revisionId: revision.revisionId,
		origin: revision.origin,
		createdBy: revision.createdBy ?? null,
		createdAt: revision.createdAt,
		title: revision.campaignLog.title ?? null,
		content: revision.campaignLog.content,
		schemaVersion: revision.campaignLog.schemaVersion,
		language: revision.campaignLog.language,
		sourceTranscriptReferenceId: revision.campaignLog.sourceTranscriptReferenceId ?? null,
		isOfficial: revision.campaignLog.isOfficial,
		uncertainties: revision.campaignLog.uncertainties,
		updatedAt: revision.campaignLog.updatedAt ?? null
	};
}

function campaignLogRevisionSectionRows(
	revision: Pick<
		CampaignLogDraftRevision,
		'campaignId' | 'sessionId' | 'revisionId' | 'campaignLog'
	>
) {
	return campaignLogSectionOrder.map((definition, sectionIndex) => {
		if (definition.sectionId === 'recap') {
			return {
				campaignId: revision.campaignId,
				sessionId: revision.sessionId,
				revisionId: revision.revisionId,
				sectionKey: definition.sectionId,
				sectionIndex,
				title: revision.campaignLog.sections.recap.title ?? null,
				description: revision.campaignLog.sections.recap.description,
				confidence: revision.campaignLog.sections.recap.confidence ?? null,
				sourceReferences: revision.campaignLog.sections.recap.sourceReferences ?? []
			};
		}

		return {
			campaignId: revision.campaignId,
			sessionId: revision.sessionId,
			revisionId: revision.revisionId,
			sectionKey: definition.sectionId,
			sectionIndex,
			title: null,
			description: null,
			confidence: null,
			sourceReferences: []
		};
	});
}

function publishedCampaignLogSectionRows(
	recordId: PublishedSessionRecordVersion['recordId'],
	campaignLog: CampaignLogDraftRevision['campaignLog']
) {
	return campaignLogSectionOrder.map((definition, sectionIndex) => {
		if (definition.sectionId === 'recap') {
			return {
				recordId,
				sectionKey: definition.sectionId,
				sectionIndex,
				title: campaignLog.sections.recap.title ?? null,
				description: campaignLog.sections.recap.description,
				confidence: campaignLog.sections.recap.confidence ?? null,
				sourceReferences: campaignLog.sections.recap.sourceReferences ?? []
			};
		}

		return {
			recordId,
			sectionKey: definition.sectionId,
			sectionIndex,
			title: null,
			description: null,
			confidence: null,
			sourceReferences: []
		};
	});
}

function campaignLogRevisionSectionItemRows(
	revision: Pick<
		CampaignLogDraftRevision,
		'campaignId' | 'sessionId' | 'revisionId' | 'campaignLog'
	>
) {
	return campaignLogItemSectionDefinitions().flatMap((definition) =>
		campaignLogItems(revision.campaignLog.sections, definition).map((item, itemIndex) => ({
			campaignId: revision.campaignId,
			sessionId: revision.sessionId,
			revisionId: revision.revisionId,
			sectionKey: definition.sectionId,
			itemIndex,
			title: item.title ?? null,
			name: item.name ?? null,
			description: item.description,
			involvedNames: item.involvedNames ?? [],
			confidence: item.confidence ?? null,
			sourceReferences: item.sourceReferences ?? []
		}))
	);
}

function publishedCampaignLogSectionItemRows(
	recordId: PublishedSessionRecordVersion['recordId'],
	campaignLog: CampaignLogDraftRevision['campaignLog']
) {
	return campaignLogItemSectionDefinitions().flatMap((definition) =>
		campaignLogItems(campaignLog.sections, definition).map((item, itemIndex) => ({
			recordId,
			sectionKey: definition.sectionId,
			itemIndex,
			title: item.title ?? null,
			name: item.name ?? null,
			description: item.description,
			involvedNames: item.involvedNames ?? [],
			confidence: item.confidence ?? null,
			sourceReferences: item.sourceReferences ?? []
		}))
	);
}
