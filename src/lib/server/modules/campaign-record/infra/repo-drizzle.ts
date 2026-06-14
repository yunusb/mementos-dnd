import { and, asc, desc, eq, sql } from 'drizzle-orm';

import type {
	CampaignSessionsLookup,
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
	LatestPublishedSessionRecordLookup,
	LatestPublishedSessionRecordReader,
	SessionMaterialReader,
	SessionMaterialsLookup
} from '$lib/modules/campaign-record/core/spi';
import type {
	CampaignLogDraftRevision,
	CampaignLogDraftRevisionMetadata,
	CampaignSessionMaterials,
	CampaignSessionSummary,
	DraftCampaignLogMaterialWrite,
	DraftCampaignLogSectionItem,
	DraftCampaignLogSections,
	DraftTranscriptSegment,
	DraftTranscriptSpeakerLabelState,
	DraftTranscriptMaterialWrite,
	PublishedSessionRecord,
	StructuredDraftTranscript
} from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignLogDraftRevisionId,
	campaignSessionId,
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
	campaignRecordPublishedSessionRecords,
	campaignRecordDraftCampaignLogSectionItems,
	campaignRecordDraftCampaignLogSections,
	campaignRecordDraftCampaignLogs,
	campaignRecordDraftTranscriptSegments,
	campaignRecordDraftTranscripts,
	campaignRecordSessionMaterials,
	campaignRecordSessions
} from './schema';
import type {
	CampaignRecordCampaignLogDraftRevisionRecord,
	CampaignRecordCampaignLogDraftRevisionSectionItemRecord,
	CampaignRecordCampaignLogDraftRevisionSectionRecord,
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
		SessionMaterialReader,
		LatestPublishedSessionRecordReader,
		DraftTranscriptMaterialWriter,
		DraftTranscriptCorrectionRepository,
		DraftTranscriptSpeakerLabelMappingRepository,
		DraftTranscriptSearchReader,
		DraftCampaignLogMaterialWriter,
		DraftCampaignLogRevisionRepository
{
	constructor(private readonly db: Us001DrizzleDatabase) {}

	async getSessionMaterials(
		lookup: SessionMaterialsLookup
	): Promise<CampaignSessionMaterials | null> {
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

		return records.map(sessionRecordToSummary);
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

	async saveDraftTranscriptMaterial(write: DraftTranscriptMaterialWrite): Promise<void> {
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

		if (session === undefined) {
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

		if (session === undefined) {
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
	if (value === 'generated' || value === 'member_saved') {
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
