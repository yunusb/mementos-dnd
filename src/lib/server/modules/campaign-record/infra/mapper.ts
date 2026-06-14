import type {
	CampaignRecordMaterial,
	DraftCampaignLogConfidence,
	DraftCampaignLogRecap,
	DraftCampaignLogSectionItem,
	DraftCampaignLogSections,
	DraftCampaignLogSourceReference,
	DraftCampaignLogUncertainty,
	DraftTranscriptSegment,
	DraftTranscriptSpeakerLabelState,
	CampaignVocabularyHint,
	CampaignSessionMaterials,
	CampaignSessionSummary,
	PublishedSessionRecord,
	StructuredDraftCampaignLog
} from '$lib/modules/campaign-record/core/domain/entities';
import { campaignSession } from '$lib/modules/campaign-record/core/domain/entities';
import {
	campaignId,
	campaignRecordVersionNumber,
	campaignVocabularyHintId,
	campaignSessionId,
	authenticatedPersonId,
	publishedSessionRecordId
} from '$lib/modules/campaign-record/core/domain/value-objects';

import type {
	CampaignRecordPublishedSessionRecord,
	CampaignRecordDraftCampaignLogRecord,
	CampaignRecordDraftCampaignLogSectionItemRecord,
	CampaignRecordDraftCampaignLogSectionRecord,
	CampaignRecordDraftTranscriptRecord,
	CampaignRecordDraftTranscriptSegmentRecord,
	CampaignRecordVocabularyHintInsert,
	CampaignRecordVocabularyHintRecord,
	CampaignRecordSessionMaterialRecord,
	CampaignRecordSessionRecord
} from './schema';

const materialOrder: Record<CampaignRecordMaterial['materialType'], number> = {
	raw_audio: 0,
	draft_transcript: 1,
	draft_campaign_log: 2,
	published_session_record: 3
};

type CampaignLogSectionKey =
	| 'recap'
	| 'key_events'
	| 'npcs_encountered'
	| 'locations_visited'
	| 'quest_updates'
	| 'loot_rewards'
	| 'character_moments'
	| 'unresolved_questions'
	| 'next_session_hooks';
type CampaignLogItemSectionKey = Exclude<CampaignLogSectionKey, 'recap'>;
type CampaignLogRecordLike = Pick<
	CampaignRecordDraftCampaignLogRecord,
	| 'title'
	| 'content'
	| 'updatedAt'
	| 'schemaVersion'
	| 'language'
	| 'sourceTranscriptReferenceId'
	| 'isOfficial'
	| 'uncertainties'
>;
type CampaignLogSectionRecordLike = Pick<
	CampaignRecordDraftCampaignLogSectionRecord,
	'sectionKey' | 'title' | 'description' | 'confidence' | 'sourceReferences'
>;
type CampaignLogSectionItemRecordLike = Pick<
	CampaignRecordDraftCampaignLogSectionItemRecord,
	| 'sectionKey'
	| 'itemIndex'
	| 'title'
	| 'name'
	| 'description'
	| 'involvedNames'
	| 'confidence'
	| 'sourceReferences'
>;

export function sessionRecordToSummary(
	record: CampaignRecordSessionRecord
): CampaignSessionSummary {
	return campaignSession({
		campaignId: campaignId(record.campaignId),
		sessionId: campaignSessionId(record.id),
		title: record.title
	});
}

export function sessionRecordToMaterials(input: {
	session: CampaignRecordSessionRecord;
	materials: readonly CampaignRecordSessionMaterialRecord[];
	draftTranscript: CampaignRecordDraftTranscriptRecord | null;
	draftTranscriptSegments: readonly CampaignRecordDraftTranscriptSegmentRecord[];
	draftCampaignLog: CampaignRecordDraftCampaignLogRecord | null;
	draftCampaignLogSections: readonly CampaignRecordDraftCampaignLogSectionRecord[];
	draftCampaignLogSectionItems: readonly CampaignRecordDraftCampaignLogSectionItemRecord[];
	latestPublishedRecord: PublishedSessionRecord | null;
}): CampaignSessionMaterials {
	return {
		campaignId: campaignId(input.session.campaignId),
		sessionId: campaignSessionId(input.session.id),
		title: input.session.title,
		materials: input.materials
			.toSorted(
				(left, right) => materialOrder[left.materialType] - materialOrder[right.materialType]
			)
			.map((material) =>
				materialRecordToDomain({
					record: material,
					draftTranscript: input.draftTranscript,
					draftTranscriptSegments: input.draftTranscriptSegments,
					draftCampaignLog: input.draftCampaignLog,
					draftCampaignLogSections: input.draftCampaignLogSections,
					draftCampaignLogSectionItems: input.draftCampaignLogSectionItems,
					latestPublishedRecord: input.latestPublishedRecord
				})
			)
			.filter((material): material is CampaignRecordMaterial => material !== null)
	};
}

export function publishedRecordToDomain(
	record: CampaignRecordPublishedSessionRecord
): PublishedSessionRecord {
	return {
		recordId: publishedSessionRecordId(record.id),
		campaignId: campaignId(record.campaignId),
		sessionId: campaignSessionId(record.sessionId),
		versionNumber: campaignRecordVersionNumber(record.versionNumber),
		title: record.title,
		body: record.body,
		publishedAt: record.publishedAt
	};
}

export function draftCampaignLogRecordToDomain(input: {
	record: CampaignLogRecordLike;
	sections: readonly CampaignLogSectionRecordLike[];
	items: readonly CampaignLogSectionItemRecordLike[];
}): StructuredDraftCampaignLog {
	return {
		title: input.record.title ?? undefined,
		content: input.record.content,
		updatedAt: input.record.updatedAt ?? undefined,
		schemaVersion: campaignLogSchemaVersion(input.record.schemaVersion),
		language: input.record.language,
		sourceTranscriptReferenceId: input.record.sourceTranscriptReferenceId ?? undefined,
		isOfficial: draftCampaignLogOfficialState(input.record.isOfficial),
		sections: campaignLogSectionsFromRecords({
			sections: input.sections,
			items: input.items
		}),
		uncertainties: campaignLogUncertainties(input.record.uncertainties)
	};
}

export function vocabularyHintRecordToDomain(
	record: CampaignRecordVocabularyHintRecord
): CampaignVocabularyHint {
	return {
		hintId: campaignVocabularyHintId(record.id),
		campaignId: campaignId(record.campaignId),
		text: record.text,
		createdBy: authenticatedPersonId(record.createdBy),
		createdAt: record.createdAt,
		updatedBy: authenticatedPersonId(record.updatedBy),
		updatedAt: record.updatedAt
	};
}

export function vocabularyHintToRecord(
	hint: CampaignVocabularyHint
): CampaignRecordVocabularyHintInsert {
	return {
		id: hint.hintId,
		campaignId: hint.campaignId,
		text: hint.text,
		createdBy: hint.createdBy,
		createdAt: hint.createdAt,
		updatedBy: hint.updatedBy,
		updatedAt: hint.updatedAt
	};
}

function materialRecordToDomain(input: {
	record: CampaignRecordSessionMaterialRecord;
	draftTranscript: CampaignRecordDraftTranscriptRecord | null;
	draftTranscriptSegments: readonly CampaignRecordDraftTranscriptSegmentRecord[];
	draftCampaignLog: CampaignRecordDraftCampaignLogRecord | null;
	draftCampaignLogSections: readonly CampaignRecordDraftCampaignLogSectionRecord[];
	draftCampaignLogSectionItems: readonly CampaignRecordDraftCampaignLogSectionItemRecord[];
	latestPublishedRecord: PublishedSessionRecord | null;
}): CampaignRecordMaterial | null {
	switch (input.record.materialType) {
		case 'raw_audio':
			return {
				materialType: 'raw_audio',
				rawAudio: {
					referenceId: requireRecordField(input.record.rawAudioReferenceId, 'rawAudioReferenceId'),
					fileName: input.record.rawAudioFileName ?? undefined,
					contentType: input.record.rawAudioContentType ?? undefined,
					durationSeconds: input.record.rawAudioDurationSeconds ?? undefined
				}
			};
		case 'draft_transcript':
			return {
				materialType: 'draft_transcript',
				transcript:
					input.draftTranscript === null
						? {
								content: requireRecordField(input.record.transcriptContent, 'transcriptContent'),
								language: input.record.transcriptLanguage ?? undefined,
								updatedAt: input.record.transcriptUpdatedAt ?? undefined
							}
						: {
								content: input.draftTranscript.content,
								language:
									input.draftTranscript.language ?? input.record.transcriptLanguage ?? undefined,
								updatedAt:
									input.draftTranscript.updatedAt ?? input.record.transcriptUpdatedAt ?? undefined,
								sourceRawAudioReferenceId:
									input.draftTranscript.sourceRawAudioReferenceId ?? undefined,
								speakerLabelState: transcriptSpeakerLabelState(
									input.draftTranscript.speakerLabelState
								),
								segments: input.draftTranscriptSegments.map(transcriptSegmentRecordToDomain)
							}
			};
		case 'draft_campaign_log':
			return {
				materialType: 'draft_campaign_log',
				campaignLog:
					input.draftCampaignLog === null
						? {
								title: input.record.campaignLogTitle ?? undefined,
								content: requireRecordField(input.record.campaignLogContent, 'campaignLogContent'),
								updatedAt: input.record.campaignLogUpdatedAt ?? undefined
							}
						: draftCampaignLogRecordToDomain({
								record: input.draftCampaignLog,
								sections: input.draftCampaignLogSections,
								items: input.draftCampaignLogSectionItems
							})
			};
		case 'published_session_record':
			return input.latestPublishedRecord === null
				? null
				: {
						materialType: 'published_session_record',
						publishedRecord: input.latestPublishedRecord
					};
	}
}

function campaignLogSectionsFromRecords(input: {
	sections: readonly CampaignLogSectionRecordLike[];
	items: readonly CampaignLogSectionItemRecordLike[];
}): DraftCampaignLogSections {
	const recapRecord = campaignLogSectionRecord(input.sections, 'recap');

	return {
		recap: campaignLogRecapRecordToDomain(recapRecord),
		keyEvents: campaignLogItemsForSection(input.items, 'key_events'),
		npcsEncountered: campaignLogItemsForSection(input.items, 'npcs_encountered'),
		locationsVisited: campaignLogItemsForSection(input.items, 'locations_visited'),
		questUpdates: campaignLogItemsForSection(input.items, 'quest_updates'),
		lootRewards: campaignLogItemsForSection(input.items, 'loot_rewards'),
		characterMoments: campaignLogItemsForSection(input.items, 'character_moments'),
		unresolvedQuestions: campaignLogItemsForSection(input.items, 'unresolved_questions'),
		nextSessionHooks: campaignLogItemsForSection(input.items, 'next_session_hooks')
	};
}

function campaignLogSectionRecord(
	records: readonly CampaignLogSectionRecordLike[],
	sectionKey: CampaignLogSectionKey
): CampaignLogSectionRecordLike {
	const record = records.find((candidate) => candidate.sectionKey === sectionKey);

	if (record === undefined) {
		throw new Error(`Missing Campaign Record draft campaign-log section: ${sectionKey}`);
	}

	return record;
}

function campaignLogRecapRecordToDomain(
	record: CampaignLogSectionRecordLike
): DraftCampaignLogRecap {
	return {
		...(record.title === null ? {} : { title: record.title }),
		description: requireRecordField(record.description, 'draftCampaignLog.sections.recap'),
		...(record.confidence === null ? {} : { confidence: campaignLogConfidence(record.confidence) }),
		...(record.sourceReferences.length === 0
			? {}
			: { sourceReferences: campaignLogSourceReferences(record.sourceReferences) })
	};
}

function campaignLogItemsForSection(
	records: readonly CampaignLogSectionItemRecordLike[],
	sectionKey: CampaignLogItemSectionKey
): readonly DraftCampaignLogSectionItem[] {
	return records
		.filter((record) => record.sectionKey === sectionKey)
		.toSorted((left, right) => left.itemIndex - right.itemIndex)
		.map(campaignLogItemRecordToDomain);
}

function campaignLogItemRecordToDomain(
	record: CampaignLogSectionItemRecordLike
): DraftCampaignLogSectionItem {
	return {
		...(record.title === null ? {} : { title: record.title }),
		...(record.name === null ? {} : { name: record.name }),
		description: record.description,
		...(record.involvedNames.length === 0 ? {} : { involvedNames: [...record.involvedNames] }),
		...(record.confidence === null ? {} : { confidence: campaignLogConfidence(record.confidence) }),
		...(record.sourceReferences.length === 0
			? {}
			: { sourceReferences: campaignLogSourceReferences(record.sourceReferences) })
	};
}

function campaignLogUncertainties(
	uncertainties: readonly DraftCampaignLogUncertainty[]
): readonly DraftCampaignLogUncertainty[] {
	return uncertainties.map((uncertainty) => ({
		description: uncertainty.description,
		...(uncertainty.confidence === undefined ? {} : { confidence: uncertainty.confidence }),
		...(uncertainty.sourceReferences === undefined || uncertainty.sourceReferences.length === 0
			? {}
			: { sourceReferences: campaignLogSourceReferences(uncertainty.sourceReferences) })
	}));
}

function campaignLogSourceReferences(
	sourceReferences: readonly DraftCampaignLogSourceReference[]
): readonly DraftCampaignLogSourceReference[] {
	return sourceReferences.map((reference) => ({
		...(reference.transcriptSegmentId === undefined
			? {}
			: { transcriptSegmentId: reference.transcriptSegmentId }),
		...(reference.startOffsetSeconds === undefined
			? {}
			: { startOffsetSeconds: reference.startOffsetSeconds }),
		...(reference.endOffsetSeconds === undefined
			? {}
			: { endOffsetSeconds: reference.endOffsetSeconds })
	}));
}

function campaignLogSchemaVersion(value: string): 'campaign_log.v1' {
	if (value === 'campaign_log.v1') {
		return value;
	}

	throw new Error(`Invalid Campaign Record draft campaign-log schema version: ${value}`);
}

function draftCampaignLogOfficialState(value: boolean): false {
	if (value === false) {
		return false;
	}

	throw new Error('Invalid Campaign Record draft campaign-log official state');
}

function campaignLogConfidence(value: string): DraftCampaignLogConfidence {
	if (value === 'low' || value === 'medium' || value === 'high') {
		return value;
	}

	throw new Error(`Invalid Campaign Record draft campaign-log confidence: ${value}`);
}

function transcriptSegmentRecordToDomain(
	record: CampaignRecordDraftTranscriptSegmentRecord
): DraftTranscriptSegment {
	return {
		text: record.text,
		startOffsetSeconds: millisecondsToSeconds(record.startOffsetMilliseconds),
		endOffsetSeconds: millisecondsToSeconds(record.endOffsetMilliseconds),
		speakerLabel:
			record.speakerLabelKind === null || record.speakerLabel === null
				? undefined
				: {
						kind: transcriptSpeakerLabelKind(record.speakerLabelKind),
						label: record.speakerLabel
					}
	};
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

function millisecondsToSeconds(value: number | null): number | undefined {
	return value === null ? undefined : value / 1000;
}

function requireRecordField(value: string | null, fieldName: string): string {
	if (value === null || value.length === 0) {
		throw new Error(`Missing Campaign Record persistence field: ${fieldName}`);
	}

	return value;
}
