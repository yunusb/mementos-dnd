import type {
	CampaignRecordVersionNumber,
	CampaignId,
	CampaignVocabularyHintId,
	CampaignSessionId,
	PublishedSessionRecordId
} from './domain/value-objects';
import type { AuthenticatedPersonId } from './domain/value-objects';
import type { RawAudioPrivateReference } from './domain/entities';
import type { SessionAudioUploadAttemptId } from './domain/value-objects';

export interface RawAudioMaterialView {
	materialType: 'raw_audio';
	rawAudio: RawAudioPrivateReference;
}

export interface DraftTranscriptMaterialView {
	materialType: 'draft_transcript';
	transcript: {
		content: string;
		language?: string;
		updatedAt?: string;
	};
}

export interface DraftCampaignLogMaterialView {
	materialType: 'draft_campaign_log';
	campaignLog: {
		title?: string;
		content: string;
		updatedAt?: string;
	};
}

export interface OfficialPublishedSessionRecordSummaryView {
	recordId: PublishedSessionRecordId;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	versionNumber: CampaignRecordVersionNumber;
	title: string;
	publishedAt: string;
	isOfficial: true;
}

export interface PublishedSessionRecordMaterialView {
	materialType: 'published_session_record';
	publishedRecord: OfficialPublishedSessionRecordSummaryView & {
		body: string;
	};
}

export type CampaignSessionMaterialView =
	| RawAudioMaterialView
	| DraftTranscriptMaterialView
	| DraftCampaignLogMaterialView
	| PublishedSessionRecordMaterialView;

export interface CampaignSessionView {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	title: string;
	materials: CampaignSessionMaterialView[];
}

export interface VisibleCampaignSessionView {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	title: string;
	latestPublishedRecord: OfficialPublishedSessionRecordSummaryView | null;
}

export interface CampaignVocabularyHintView {
	hintId: CampaignVocabularyHintId;
	campaignId: CampaignId;
	text: string;
	createdBy: AuthenticatedPersonId;
	createdAt: string;
	updatedBy: AuthenticatedPersonId;
	updatedAt: string;
}

export interface MultipartUploadPartInstructionView {
	partNumber: number;
	uploadToken: string;
	expiresAt: string;
}

export interface MultipartUploadInstructionsView {
	uploadAttemptId: SessionAudioUploadAttemptId;
	parts: MultipartUploadPartInstructionView[];
	expiresAt: string;
}

export type CampaignRecordView =
	| CampaignSessionView
	| CampaignSessionMaterialView
	| VisibleCampaignSessionView
	| CampaignVocabularyHintView
	| OfficialPublishedSessionRecordSummaryView
	| MultipartUploadInstructionsView;
