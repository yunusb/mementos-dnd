import { and, asc, desc, eq, sql } from 'drizzle-orm';

import type {
	CampaignSessionsLookup,
	DraftCampaignLogMaterialWriter,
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
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import {
	publishedRecordToDomain,
	sessionRecordToMaterials,
	sessionRecordToSummary
} from './mapper';
import {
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
		DraftCampaignLogMaterialWriter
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

		return sessionRecordToMaterials({
			session,
			materials,
			draftTranscript,
			draftTranscriptSegments,
			draftCampaignLog,
			draftCampaignLogSections,
			draftCampaignLogSectionItems,
			latestPublishedRecord
		});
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
