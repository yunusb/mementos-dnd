import type {
	CampaignRecordMaterial,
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
				transcript: {
					content: requireRecordField(input.record.transcriptContent, 'transcriptContent'),
					language: input.record.transcriptLanguage ?? undefined,
					updatedAt: input.record.transcriptUpdatedAt ?? undefined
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

function requireRecordField(value: string | null, fieldName: string): string {
	if (value === null || value.length === 0) {
		throw new Error(`Missing Campaign Record persistence field: ${fieldName}`);
	}

	return value;
}
