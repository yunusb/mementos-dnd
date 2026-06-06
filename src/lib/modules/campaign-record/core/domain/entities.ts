import type {
	AuthenticatedPersonId,
	CampaignId,
	CampaignRecordVersionNumber,
	CampaignSessionId,
	PublishedSessionRecordId
} from './value-objects';

export const campaignMaterialTypes = [
	'raw_audio',
	'draft_transcript',
	'draft_campaign_log',
	'published_session_record'
] as const;

export type CampaignRecordMaterialType = (typeof campaignMaterialTypes)[number];

export type CampaignRecordMaterialAction = 'read';

export interface AuthenticatedPerson {
	personId: AuthenticatedPersonId;
}

export interface CampaignSessionReference {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface CampaignMaterialReference extends CampaignSessionReference {
	materialType: CampaignRecordMaterialType;
}

export interface RawAudioPrivateReference {
	referenceId: string;
	fileName?: string;
	contentType?: string;
	durationSeconds?: number;
}

export interface RawAudioMaterial {
	materialType: 'raw_audio';
	rawAudio: RawAudioPrivateReference;
}

export interface DraftTranscriptMaterial {
	materialType: 'draft_transcript';
	transcript: {
		content: string;
		language?: string;
		updatedAt?: string;
	};
}

export interface DraftCampaignLogMaterial {
	materialType: 'draft_campaign_log';
	campaignLog: {
		title?: string;
		content: string;
		updatedAt?: string;
	};
}

export interface PublishedSessionRecord {
	recordId: PublishedSessionRecordId;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	versionNumber: CampaignRecordVersionNumber;
	title: string;
	body: string;
	publishedAt: string;
}

export interface PublishedSessionRecordMaterial {
	materialType: 'published_session_record';
	publishedRecord: PublishedSessionRecord;
}

export type CampaignRecordMaterial =
	| RawAudioMaterial
	| DraftTranscriptMaterial
	| DraftCampaignLogMaterial
	| PublishedSessionRecordMaterial;

export interface CampaignSessionMaterials extends CampaignSessionReference {
	title: string;
	materials: readonly CampaignRecordMaterial[];
}

export interface CampaignSessionSummary extends CampaignSessionReference {
	title: string;
}

export function authenticatedPerson(personId: AuthenticatedPersonId): AuthenticatedPerson {
	return { personId };
}

export function campaignSession(input: {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	title: string;
}): CampaignSessionSummary {
	return {
		campaignId: input.campaignId,
		sessionId: input.sessionId,
		title: input.title
	};
}

export function campaignMaterial(input: {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	materialType: CampaignRecordMaterialType;
}): CampaignMaterialReference {
	return {
		campaignId: input.campaignId,
		sessionId: input.sessionId,
		materialType: input.materialType
	};
}

export type CampaignRecordEntity =
	| AuthenticatedPerson
	| CampaignSessionReference
	| CampaignMaterialReference
	| CampaignSessionSummary
	| CampaignSessionMaterials
	| CampaignRecordMaterial
	| PublishedSessionRecord;
