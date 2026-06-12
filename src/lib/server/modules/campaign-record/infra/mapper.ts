import type {
	CampaignRecordMaterial,
	DraftTranscriptSegment,
	DraftTranscriptSpeakerLabelState,
	CampaignVocabularyHint,
	CampaignSessionMaterials,
	CampaignSessionSummary,
	PublishedSessionRecord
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
				campaignLog: {
					title: input.record.campaignLogTitle ?? undefined,
					content: requireRecordField(input.record.campaignLogContent, 'campaignLogContent'),
					updatedAt: input.record.campaignLogUpdatedAt ?? undefined
				}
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
