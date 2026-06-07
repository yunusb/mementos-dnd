import type {
	AuthenticatedPerson,
	CampaignMaterialReference,
	CampaignRecordMaterialAction,
	CampaignRecordMaterialType,
	RetainedRawAudioReference,
	SessionAudioFileCandidate,
	SessionAudioUploadRejectionReason,
	SessionAudioUploadState,
	UploadedSessionAudioUpload,
	CampaignSessionMaterials,
	CampaignSessionSummary,
	PublishedSessionRecord
} from './domain/entities';
import type {
	AuthenticatedPersonId,
	CampaignId,
	CampaignSessionId,
	SessionAudioUploadAttemptId
} from './domain/value-objects';
import type { CampaignRecordAccessDeniedReason } from './results';

export interface CampaignSessionReadAuthorization {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	action: CampaignRecordMaterialAction;
}

export interface CampaignMaterialReadAuthorization {
	person: AuthenticatedPerson | null;
	material: CampaignMaterialReference;
	action: CampaignRecordMaterialAction;
}

export interface CampaignSessionUploadAuthorization {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	action: 'upload';
}

export interface VisibleCampaignSessionsAuthorization {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessions: readonly CampaignSessionSummary[];
}

export interface CampaignRecordAccessAllowedDecision {
	allowed: true;
	reason: 'campaign_member';
}

export interface CampaignRecordAccessDeniedDecision {
	allowed: false;
	reason: CampaignRecordAccessDeniedReason;
	denialBehavior: 'conceal_resource';
}

export type CampaignRecordAccessDecision =
	| CampaignRecordAccessAllowedDecision
	| CampaignRecordAccessDeniedDecision;

export interface CampaignRecordAccessPort {
	authorizeSessionRead(
		query: CampaignSessionReadAuthorization
	): Promise<CampaignRecordAccessDecision>;
	authorizeMaterialRead(
		query: CampaignMaterialReadAuthorization
	): Promise<CampaignRecordAccessDecision>;
	authorizeSessionUpload?(
		query: CampaignSessionUploadAuthorization
	): Promise<CampaignRecordAccessDecision>;
	filterVisibleSessions(
		query: VisibleCampaignSessionsAuthorization
	): Promise<{ visibleSessions: CampaignSessionSummary[] }>;
}

export interface SessionMaterialsLookup {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface CampaignSessionsLookup {
	campaignId: CampaignId;
}

export interface SessionMaterialReader {
	getSessionMaterials(lookup: SessionMaterialsLookup): Promise<CampaignSessionMaterials | null>;
	listCampaignSessions(lookup: CampaignSessionsLookup): Promise<CampaignSessionSummary[]>;
}

export interface LatestPublishedSessionRecordLookup {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface LatestPublishedSessionRecordReader {
	getLatestPublishedSessionRecord(
		lookup: LatestPublishedSessionRecordLookup
	): Promise<PublishedSessionRecord | null>;
}

export interface UploadAttemptLookup {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	uploadAttemptId: SessionAudioUploadAttemptId;
}

export interface SessionAudioUploadRepository {
	createPendingUpload(state: SessionAudioUploadState): Promise<void>;
	getUploadAttempt(lookup: UploadAttemptLookup): Promise<SessionAudioUploadState | null>;
	markUploadRejected(state: SessionAudioUploadState): Promise<void>;
	markUploadFailedValidation(state: SessionAudioUploadState): Promise<void>;
	markUploadAborted(state: SessionAudioUploadState): Promise<void>;
	markUploadAccepted(state: SessionAudioUploadState): Promise<void>;
}

export interface MultipartUploadInitiation extends UploadAttemptLookup {
	file: SessionAudioFileCandidate;
	initiatedAt: string;
}

export interface MultipartUploadPartInstruction {
	partNumber: number;
	uploadToken: string;
	expiresAt: string;
}

export interface MultipartUploadInstructions {
	uploadAttemptId: SessionAudioUploadAttemptId;
	parts: MultipartUploadPartInstruction[];
	expiresAt: string;
}

export interface CompletedUploadPart {
	partNumber: number;
	etag: string;
	sizeBytes: number;
}

export interface MultipartUploadCompletion extends UploadAttemptLookup {
	completedParts: readonly CompletedUploadPart[];
}

export type CompletedMultipartUpload =
	| {
			ok: true;
			retainedObject: Omit<RetainedRawAudioReference, 'durationSeconds'>;
	  }
	| {
			ok: false;
			reason: 'incomplete_multipart_upload';
	  };

export interface MultipartObjectStoragePort {
	initiateMultipartUpload(
		initiation: MultipartUploadInitiation
	): Promise<MultipartUploadInstructions>;
	completeMultipartUpload(completion: MultipartUploadCompletion): Promise<CompletedMultipartUpload>;
	abortMultipartUpload(lookup: UploadAttemptLookup): Promise<void>;
}

export type MediaValidationResult =
	| {
			ok: true;
			metadata: {
				contentType: string;
				sizeBytes: number;
				durationSeconds: number;
			};
	  }
	| {
			ok: false;
			reason: Extract<
				SessionAudioUploadRejectionReason,
				'unsupported_format' | 'file_too_large' | 'duration_too_long'
			>;
			durationSeconds?: number;
			sizeBytes?: number;
	  };

export interface MediaValidationPort {
	validateRetainedAudio(input: {
		retainedObject: Omit<RetainedRawAudioReference, 'durationSeconds'>;
		expectedFile: SessionAudioFileCandidate;
	}): Promise<MediaValidationResult>;
}

export interface AcceptedUploadCountLookup {
	personId: AuthenticatedPersonId;
	campaignId: CampaignId;
}

export interface AcceptedUploadCounter {
	countAcceptedUploads(lookup: AcceptedUploadCountLookup): Promise<number>;
}

export interface SessionProcessingStartPort {
	startProcessing(upload: UploadedSessionAudioUpload): Promise<void>;
}

export interface ClockPort {
	now(): string;
}

export interface CampaignRecordIdPort {
	nextSessionAudioUploadAttemptId(): SessionAudioUploadAttemptId;
}

interface CampaignRecordAccessDeniedEventBase {
	personId: AuthenticatedPerson['personId'] | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	action: CampaignRecordMaterialAction;
	accessReason: CampaignRecordAccessDeniedReason;
	denialBehavior: 'conceal_resource';
	failureClass: 'authorization_denied';
}

export type CampaignRecordAccessDeniedEvent =
	| (CampaignRecordAccessDeniedEventBase & {
			targetType: 'campaign_session';
	  })
	| (CampaignRecordAccessDeniedEventBase & {
			targetType: 'campaign_material';
			materialType: CampaignRecordMaterialType;
	  });

export interface CampaignRecordObservabilityPort {
	recordAccessDenied(event: CampaignRecordAccessDeniedEvent): Promise<void>;
}

export interface CampaignRecordUploadAccessDeniedEvent {
	personId: AuthenticatedPerson['personId'] | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	action: 'upload';
	accessReason: CampaignRecordAccessDeniedReason;
	denialBehavior: 'conceal_resource';
	failureClass: 'authorization_denied';
}

export interface CampaignRecordUploadObservabilityPort {
	recordUploadAccessDenied(event: CampaignRecordUploadAccessDeniedEvent): Promise<void>;
}

export interface CampaignRecordSpi {
	access: CampaignRecordAccessPort;
	sessionMaterials: SessionMaterialReader;
	publishedRecords: LatestPublishedSessionRecordReader;
	observability?: CampaignRecordObservabilityPort;
	uploadObservability?: CampaignRecordUploadObservabilityPort;
	uploads?: SessionAudioUploadRepository;
	objectStorage?: MultipartObjectStoragePort;
	mediaValidation?: MediaValidationPort;
	acceptedUploads?: AcceptedUploadCounter;
	sessionProcessing?: SessionProcessingStartPort;
	clock?: ClockPort;
	ids?: CampaignRecordIdPort;
}

const denyAllDecision: CampaignRecordAccessDeniedDecision = {
	allowed: false,
	reason: 'unauthenticated',
	denialBehavior: 'conceal_resource'
};

export const denyAllCampaignRecordAccessPort: CampaignRecordAccessPort = {
	authorizeSessionRead: async () => denyAllDecision,
	authorizeMaterialRead: async () => denyAllDecision,
	authorizeSessionUpload: async () => denyAllDecision,
	filterVisibleSessions: async () => ({ visibleSessions: [] })
};

export const emptySessionMaterialReader: SessionMaterialReader = {
	getSessionMaterials: async () => null,
	listCampaignSessions: async () => []
};

export const emptyLatestPublishedSessionRecordReader: LatestPublishedSessionRecordReader = {
	getLatestPublishedSessionRecord: async () => null
};

export const noopCampaignRecordObservabilityPort: CampaignRecordObservabilityPort = {
	recordAccessDenied: async () => {}
};

export const noopCampaignRecordUploadObservabilityPort: CampaignRecordUploadObservabilityPort = {
	recordUploadAccessDenied: async () => {}
};

export const emptySessionAudioUploadRepository: SessionAudioUploadRepository = {
	createPendingUpload: async () => {},
	getUploadAttempt: async () => null,
	markUploadRejected: async () => {},
	markUploadFailedValidation: async () => {},
	markUploadAborted: async () => {},
	markUploadAccepted: async () => {}
};

export const unavailableMultipartObjectStoragePort: MultipartObjectStoragePort = {
	initiateMultipartUpload: async (initiation) => ({
		uploadAttemptId: initiation.uploadAttemptId,
		parts: [],
		expiresAt: initiation.initiatedAt
	}),
	completeMultipartUpload: async () => ({ ok: false, reason: 'incomplete_multipart_upload' }),
	abortMultipartUpload: async () => {}
};

export const unavailableMediaValidationPort: MediaValidationPort = {
	validateRetainedAudio: async () => ({ ok: false, reason: 'unsupported_format' })
};

export const zeroAcceptedUploadCounter: AcceptedUploadCounter = {
	countAcceptedUploads: async () => 0
};

export const noopSessionProcessingStartPort: SessionProcessingStartPort = {
	startProcessing: async () => {}
};

export const systemClock: ClockPort = {
	now: () => new Date().toISOString()
};

export const deterministicCampaignRecordIdPort: CampaignRecordIdPort = {
	nextSessionAudioUploadAttemptId: () =>
		'upload-attempt-unconfigured' as SessionAudioUploadAttemptId
};

export const denyAllCampaignRecordSpi: CampaignRecordSpi = {
	access: denyAllCampaignRecordAccessPort,
	sessionMaterials: emptySessionMaterialReader,
	publishedRecords: emptyLatestPublishedSessionRecordReader,
	observability: noopCampaignRecordObservabilityPort,
	uploadObservability: noopCampaignRecordUploadObservabilityPort,
	uploads: emptySessionAudioUploadRepository,
	objectStorage: unavailableMultipartObjectStoragePort,
	mediaValidation: unavailableMediaValidationPort,
	acceptedUploads: zeroAcceptedUploadCounter,
	sessionProcessing: noopSessionProcessingStartPort,
	clock: systemClock,
	ids: deterministicCampaignRecordIdPort
};
