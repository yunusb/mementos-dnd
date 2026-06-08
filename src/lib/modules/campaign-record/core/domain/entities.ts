import type {
	AuthenticatedPersonId,
	CampaignId,
	CampaignRecordVersionNumber,
	CampaignSessionId,
	CampaignVocabularyHintId,
	SessionAudioUploadAttemptId,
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

export type CampaignVocabularyHintsAction = 'read' | 'maintain';

export interface AuthenticatedPerson {
	personId: AuthenticatedPersonId;
}

export interface CampaignRecordUploadActor {
	person: AuthenticatedPerson | null;
	uploadLimitExempt: boolean;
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
	sizeBytes?: number;
	storageKey?: string;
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

export interface CampaignVocabularyHint {
	hintId: CampaignVocabularyHintId;
	campaignId: CampaignId;
	text: string;
	createdBy: AuthenticatedPersonId;
	createdAt: string;
	updatedBy: AuthenticatedPersonId;
	updatedAt: string;
}

export interface SessionAudioFileCandidate {
	fileName: string;
	contentType: string;
	sizeBytes: number;
	partCount: number;
}

export interface RetainedRawAudioReference extends RawAudioPrivateReference {
	referenceId: string;
	storageKey: string;
	fileName: string;
	contentType: string;
	sizeBytes: number;
	durationSeconds?: number;
}

export type SessionAudioUploadRejectionReason =
	| 'unsupported_format'
	| 'file_too_large'
	| 'duration_too_long'
	| 'incomplete_multipart_upload'
	| 'upload_limit_exceeded'
	| 'upload_attempt_not_found'
	| 'upload_aborted'
	| 'upload_not_pending';

export interface SessionAudioUploadStateBase extends CampaignSessionReference {
	uploadAttemptId: SessionAudioUploadAttemptId;
}

export interface PendingMultipartSessionAudioUpload extends SessionAudioUploadStateBase {
	state: 'pending_multipart_upload';
	file: SessionAudioFileCandidate;
	initiatedBy: AuthenticatedPersonId;
	initiatedAt: string;
}

export interface UploadedSessionAudioUpload extends SessionAudioUploadStateBase {
	state: 'uploaded';
	file: SessionAudioFileCandidate;
	rawAudio: RetainedRawAudioReference;
	uploadedBy: AuthenticatedPersonId;
	uploadedAt: string;
}

export interface RejectedSessionAudioUpload extends SessionAudioUploadStateBase {
	state: 'rejected';
	file: SessionAudioFileCandidate;
	rejectionReason: SessionAudioUploadRejectionReason;
	rejectedAt: string;
}

export interface AbortedSessionAudioUpload extends SessionAudioUploadStateBase {
	state: 'aborted';
	file: SessionAudioFileCandidate;
	abortedBy: AuthenticatedPersonId;
	abortedAt: string;
}

export interface FailedValidationSessionAudioUpload extends SessionAudioUploadStateBase {
	state: 'failed_validation';
	file: SessionAudioFileCandidate;
	validationFailureReason: SessionAudioUploadRejectionReason;
	failedAt: string;
}

export type SessionAudioUploadState =
	| PendingMultipartSessionAudioUpload
	| UploadedSessionAudioUpload
	| RejectedSessionAudioUpload
	| AbortedSessionAudioUpload
	| FailedValidationSessionAudioUpload;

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
	| CampaignRecordUploadActor
	| CampaignSessionSummary
	| CampaignVocabularyHint
	| CampaignSessionMaterials
	| CampaignRecordMaterial
	| PublishedSessionRecord
	| SessionAudioUploadState;
