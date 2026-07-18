import type {
	AuthenticatedPerson,
	CampaignRecordActiveProcessingStep,
	CampaignMaterialReference,
	CampaignRecordMaterialAction,
	CampaignRecordMaterialType,
	CampaignRecordProcessingFailedStep,
	CampaignLogDraftRevision,
	CampaignLogDraftRevisionMetadata,
	CampaignSummary,
	CampaignVocabularyHint,
	CampaignVocabularyHintsAction,
	DraftTranscriptMaterialWrite,
	DraftCampaignLogMaterialWrite,
	DraftTranscriptSegment,
	DraftTranscriptSpeakerLabelState,
	StructuredDraftCampaignLog,
	StructuredDraftTranscript,
	RetainedRawAudioReference,
	SessionCorrectionDraft,
	SessionAudioFileCandidate,
	SessionAudioUploadRejectionReason,
	SessionAudioUploadState,
	UnpublishedSessionDeletion,
	UnpublishedSessionDeletionMaterialClass,
	UploadedSessionAudioUpload,
	CampaignSessionMaterials,
	CampaignSessionSummary,
	CorrectedPublishedSessionRecordVersion,
	PublishedSessionRecord,
	PublishedSessionRecordVersion
} from './domain/entities';
import type {
	AuthenticatedPersonId,
	CampaignId,
	CampaignLogDraftRevisionId,
	CampaignRecordVersionNumber,
	CampaignVocabularyHintId,
	CampaignSessionId,
	PublishedSessionRecordId,
	SessionAudioUploadAttemptId
} from './domain/value-objects';
import type {
	CampaignRecordAccessDeniedReason,
	SessionProcessingActivationResult
} from './results';
export type { SessionProcessingActivationResult } from './results';
import type { VocabularyContext } from '../../session-processing/core/api';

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

export interface CampaignVocabularyHintsAuthorization {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	action: CampaignVocabularyHintsAction;
}

export interface VisibleCampaignSessionsAuthorization {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessions: readonly CampaignSessionSummary[];
}

export interface VisibleCampaignsAuthorization {
	person: AuthenticatedPerson | null;
	campaigns: readonly CampaignSummary[];
}

export interface CampaignSessionsMaintainAuthorization {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	action: 'maintain';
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
	authorizeCampaignSessions?(
		query: CampaignSessionsMaintainAuthorization
	): Promise<CampaignRecordAccessDecision>;
	authorizeSessionUpload?(
		query: CampaignSessionUploadAuthorization
	): Promise<CampaignRecordAccessDecision>;
	authorizeCampaignVocabularyHints?(
		query: CampaignVocabularyHintsAuthorization
	): Promise<CampaignRecordAccessDecision>;
	filterVisibleSessions(
		query: VisibleCampaignSessionsAuthorization
	): Promise<{ visibleSessions: CampaignSessionSummary[] }>;
	filterVisibleCampaigns?(
		query: VisibleCampaignsAuthorization
	): Promise<{ visibleCampaigns: CampaignSummary[] }>;
}

export interface SessionMaterialsLookup {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface CampaignSessionsLookup {
	campaignId: CampaignId;
}

export interface CreateCampaignRequest {
	campaignId: CampaignId;
	title: string;
	createdAt: string;
}

export interface CreateCampaignSessionRequest extends CampaignSessionsLookup {
	sessionId: CampaignSessionId;
	title: string;
	createdAt: string;
}

export interface CampaignStartRepository {
	listCampaigns(): Promise<CampaignSummary[]>;
	createCampaign(request: CreateCampaignRequest): Promise<CampaignSummary>;
	createCampaignSession(
		request: CreateCampaignSessionRequest
	): Promise<CampaignSessionSummary | null>;
}

export interface CampaignRecordCreatorMembershipPort {
	grantCreatorMembership(input: {
		personId: AuthenticatedPersonId;
		campaignId: CampaignId;
	}): Promise<void>;
}

export interface SessionMaterialReader {
	getSessionMaterials(lookup: SessionMaterialsLookup): Promise<CampaignSessionMaterials | null>;
	listCampaignSessions(lookup: CampaignSessionsLookup): Promise<CampaignSessionSummary[]>;
}

export interface DraftTranscriptMaterialWriter {
	saveDraftTranscriptMaterial(write: DraftTranscriptMaterialWrite): Promise<void>;
}

export type DraftTranscriptCorrectionRecord =
	| {
			status: 'found';
			transcript: StructuredDraftTranscript;
	  }
	| {
			status: 'session_not_found';
	  }
	| {
			status: 'draft_transcript_unavailable';
	  };

export interface DraftTranscriptCorrectionRepository {
	getCurrentDraftTranscript(
		lookup: SessionMaterialsLookup
	): Promise<DraftTranscriptCorrectionRecord>;
	saveCorrectedDraftTranscriptMaterial(write: DraftTranscriptMaterialWrite): Promise<void>;
}

export type DraftTranscriptSpeakerLabelMappingRecord = DraftTranscriptCorrectionRecord;

export interface DraftTranscriptSpeakerLabelMappingRepository {
	getCurrentDraftTranscript(
		lookup: SessionMaterialsLookup
	): Promise<DraftTranscriptSpeakerLabelMappingRecord>;
	saveMappedDraftTranscriptSpeakerLabels(write: DraftTranscriptMaterialWrite): Promise<void>;
}

export interface DraftTranscriptSearchLookup extends SessionMaterialsLookup {
	term: string;
}

export interface DraftTranscriptSearchMatch extends DraftTranscriptSegment {
	segmentIndex: number;
}

export type DraftTranscriptSearchRecord =
	| {
			status: 'found';
			language?: string;
			updatedAt?: string;
			speakerLabelState?: DraftTranscriptSpeakerLabelState;
			matches: readonly DraftTranscriptSearchMatch[];
	  }
	| {
			status: 'session_not_found';
	  }
	| {
			status: 'draft_transcript_unavailable';
	  };

export interface DraftTranscriptSearchReader {
	searchDraftTranscript(lookup: DraftTranscriptSearchLookup): Promise<DraftTranscriptSearchRecord>;
}

export interface DraftCampaignLogMaterialWriter {
	saveDraftCampaignLogMaterial(write: DraftCampaignLogMaterialWrite): Promise<void>;
}

export type DraftCampaignLogRevisionReadRecord =
	| {
			status: 'found';
			revision: CampaignLogDraftRevision;
			revisionHistory: readonly CampaignLogDraftRevision[];
	  }
	| {
			status: 'session_not_found';
	  }
	| {
			status: 'draft_campaign_log_unavailable';
	  };

export interface DraftCampaignLogRevisionSave extends SessionMaterialsLookup {
	baseRevisionId: CampaignLogDraftRevisionId;
	revisionId: CampaignLogDraftRevisionId;
	campaignLog: StructuredDraftCampaignLog;
	savedBy: AuthenticatedPersonId;
	savedAt: string;
}

export type DraftCampaignLogRevisionSaveResult =
	| {
			status: 'found';
			revision: CampaignLogDraftRevision;
			revisionHistory: readonly CampaignLogDraftRevision[];
	  }
	| {
			status: 'stale_conflict';
			latestRevision: CampaignLogDraftRevisionMetadata;
	  }
	| {
			status: 'session_not_found';
	  }
	| {
			status: 'draft_campaign_log_unavailable';
	  };

export interface DraftCampaignLogRevisionRepository {
	getLatestDraftCampaignLogRevision(
		lookup: SessionMaterialsLookup
	): Promise<DraftCampaignLogRevisionReadRecord>;
	saveDraftCampaignLogRevision(
		save: DraftCampaignLogRevisionSave
	): Promise<DraftCampaignLogRevisionSaveResult>;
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

export type SessionPublicationReadinessRecord =
	| {
			status: 'found';
			latestDraftRevision: CampaignLogDraftRevisionMetadata;
			latestPublishedRecord: PublishedSessionRecord | null;
			nextVersionNumber: CampaignRecordVersionNumber;
			supportingTranscriptSnapshotReferenceId: string;
	  }
	| {
			status: 'session_not_found';
	  }
	| {
			status: 'draft_campaign_log_unavailable';
	  }
	| {
			status: 'supporting_transcript_unavailable';
	  };

export interface PublishSessionRecordRequest extends SessionMaterialsLookup {
	recordId: PublishedSessionRecordId;
	sourceDraftRevisionId: CampaignLogDraftRevisionId;
	publishedBy: AuthenticatedPersonId;
	publishedAt: string;
}

export type PublishSessionRecordResultRecord =
	| {
			status: 'published';
			record: PublishedSessionRecordVersion;
	  }
	| {
			status: 'source_draft_changed';
			latestDraftRevision: CampaignLogDraftRevisionMetadata;
	  }
	| {
			status: 'session_not_found';
	  }
	| {
			status: 'draft_campaign_log_unavailable';
	  }
	| {
			status: 'supporting_transcript_unavailable';
	  };

export interface SessionPublicationRepository {
	getSessionPublicationReadiness(
		lookup: SessionMaterialsLookup
	): Promise<SessionPublicationReadinessRecord>;
	publishSessionRecord(
		request: PublishSessionRecordRequest
	): Promise<PublishSessionRecordResultRecord>;
}

export type SessionCorrectedPublicationReadinessRecord =
	| {
			status: 'found';
			correctionDraft: SessionCorrectionDraftRecord;
			latestPublishedRecord: PublishedSessionRecordVersion;
			nextVersionNumber: CampaignRecordVersionNumber;
			supportingTranscriptSnapshotReferenceId: string;
	  }
	| {
			status: 'session_not_found';
	  }
	| {
			status: 'no_active_correction_draft';
	  }
	| {
			status: 'source_snapshot_unavailable';
	  };

export interface PublishCorrectedSessionRecordRequest extends SessionMaterialsLookup {
	recordId: PublishedSessionRecordId;
	sourceCorrectionDraftRevisionId: CampaignLogDraftRevisionId;
	sourcePublishedRecordId: PublishedSessionRecordId;
	publishedBy: AuthenticatedPersonId;
	publishedAt: string;
}

export type PublishCorrectedSessionRecordResultRecord =
	| {
			status: 'published';
			record: CorrectedPublishedSessionRecordVersion;
	  }
	| {
			status: 'source_correction_draft_changed';
			latestCorrectionDraftRevision: CampaignLogDraftRevisionMetadata;
	  }
	| {
			status: 'source_published_record_changed';
			latestPublishedRecord: PublishedSessionRecordVersion;
	  }
	| {
			status: 'session_not_found';
	  }
	| {
			status: 'no_active_correction_draft';
	  }
	| {
			status: 'source_snapshot_unavailable';
	  };

export type SessionRecordVersionHistoryRecord =
	| {
			status: 'found';
			campaignId: CampaignId;
			sessionId: CampaignSessionId;
			versions: readonly (PublishedSessionRecordVersion | CorrectedPublishedSessionRecordVersion)[];
	  }
	| {
			status: 'session_not_found';
	  };

export interface SessionCorrectedPublicationRepository {
	getSessionCorrectedPublicationReadiness(
		lookup: SessionMaterialsLookup
	): Promise<SessionCorrectedPublicationReadinessRecord>;
	publishCorrectedSessionRecord(
		request: PublishCorrectedSessionRecordRequest
	): Promise<PublishCorrectedSessionRecordResultRecord>;
	getSessionRecordVersionHistory(
		lookup: SessionMaterialsLookup
	): Promise<SessionRecordVersionHistoryRecord>;
}

export type SessionCorrectionDraftRecord = SessionCorrectionDraft & {
	status: 'started' | 'active';
};

export type SessionCorrectionDraftReadinessRecord =
	| {
			status: 'ready_to_start';
			latestPublishedRecord: PublishedSessionRecordVersion;
			supportingTranscriptSnapshotReferenceId: string;
	  }
	| {
			status: 'active';
			correctionDraft: SessionCorrectionDraftRecord;
	  }
	| {
			status: 'session_not_found';
	  }
	| {
			status: 'no_published_session_record';
	  }
	| {
			status: 'source_snapshot_unavailable';
	  };

export interface StartSessionCorrectionDraftRequest extends SessionMaterialsLookup {
	sourcePublishedRecordId: PublishedSessionRecordId;
	draftRevisionId: CampaignLogDraftRevisionId;
	startedBy: AuthenticatedPersonId;
	startedAt: string;
}

export type StartSessionCorrectionDraftResultRecord =
	| SessionCorrectionDraftRecord
	| {
			status: 'source_published_record_changed';
			latestPublishedRecord: PublishedSessionRecordVersion;
	  }
	| {
			status: 'session_not_found';
	  }
	| {
			status: 'no_published_session_record';
	  }
	| {
			status: 'source_snapshot_unavailable';
	  };

export interface SessionCorrectionDraftRepository {
	getSessionCorrectionDraftReadiness(
		lookup: SessionMaterialsLookup
	): Promise<SessionCorrectionDraftReadinessRecord>;
	startSessionCorrectionDraft(
		request: StartSessionCorrectionDraftRequest
	): Promise<StartSessionCorrectionDraftResultRecord>;
}

export type SessionUnpublishedDraftDeletionReadinessRecord =
	| {
			status: 'ready';
			campaignId: CampaignId;
			sessionId: CampaignSessionId;
			title: string;
			productAccessibleMaterials: readonly UnpublishedSessionDeletionMaterialClass[];
			activeProcessing?: SessionProcessingAbandonmentReference;
	  }
	| {
			status: 'session_not_found';
	  }
	| {
			status: 'published_record_exists';
	  }
	| {
			status: 'active_processing';
	  }
	| {
			status: 'already_deleted';
	  }
	| {
			status: 'deletion_unavailable';
	  };

export interface DeleteUnpublishedSessionDraftRequest extends SessionMaterialsLookup {
	deletedBy: AuthenticatedPersonId;
	deletedAt: string;
}

export type DeleteUnpublishedSessionDraftResultRecord =
	| {
			status: 'deleted';
			deletion: UnpublishedSessionDeletion;
			abandonedProcessing?: SessionProcessingAbandonmentReference;
	  }
	| {
			status: 'session_not_found';
	  }
	| {
			status: 'published_record_exists';
	  }
	| {
			status: 'active_processing';
	  }
	| {
			status: 'already_deleted';
	  }
	| {
			status: 'deletion_unavailable';
	  };

export interface SessionUnpublishedDraftDeletionRepository {
	getUnpublishedSessionDeletionReadiness(
		lookup: SessionMaterialsLookup
	): Promise<SessionUnpublishedDraftDeletionReadinessRecord>;
	deleteUnpublishedSessionDraft(
		request: DeleteUnpublishedSessionDraftRequest
	): Promise<DeleteUnpublishedSessionDraftResultRecord>;
}

export interface SessionProcessingAbandonmentReference {
	jobId: string;
	activeStep: CampaignRecordActiveProcessingStep;
}

export interface SessionProcessingAbandonmentRequest
	extends SessionMaterialsLookup, SessionProcessingAbandonmentReference {
	abandonedAt: string;
	abandonedBy: AuthenticatedPersonId;
}

export interface SessionProcessingAbandonmentPort {
	abandonActiveSessionProcessing(request: SessionProcessingAbandonmentRequest): Promise<void>;
}

export interface SessionProcessingStatusLookup {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export type SessionProcessingStatusCode =
	| 'transcribing'
	| 'generating_campaign_log'
	| 'ready_for_review'
	| 'failed'
	| 'abandoned';

export type SessionProcessingFailedStep = CampaignRecordProcessingFailedStep;

export interface SessionProcessingStatusSnapshot extends SessionProcessingStatusLookup {
	jobId?: string;
	status: SessionProcessingStatusCode;
	failedStep?: SessionProcessingFailedStep;
	failureClass?: string;
	updatedAt: string;
}

export interface SessionProcessingStatusReader {
	getLatestProcessingStatus(
		lookup: SessionProcessingStatusLookup
	): Promise<SessionProcessingStatusSnapshot | null>;
}

export type SessionProcessingActivationStatus =
	| 'processing_started'
	| 'user_allowance_unavailable'
	| 'deployment_ceiling_reached'
	| 'deleted';

export interface SessionProcessingActivationSnapshot extends SessionProcessingStatusLookup {
	status: SessionProcessingActivationStatus;
	remainingAudioSeconds: number;
	nextAudioRenewalAt: string | null;
	retryAvailable: boolean;
	updatedAt: string;
}

export interface SessionProcessingActivationReader {
	getRetainedAudioProcessingActivation(
		lookup: SessionProcessingStatusLookup
	): Promise<SessionProcessingActivationSnapshot | null>;
}

export type RetainedRawAudioLookup = SessionProcessingStatusLookup;

export interface RetainedRawAudioReader {
	getRetainedRawAudio(lookup: RetainedRawAudioLookup): Promise<RetainedRawAudioReference | null>;
}

export interface DraftTranscriptProcessingReference {
	transcriptReferenceId: string;
	language: string;
}

export interface DraftTranscriptProcessingReferenceReader {
	getDraftTranscriptProcessingReference(
		lookup: SessionProcessingStatusLookup
	): Promise<DraftTranscriptProcessingReference | null>;
}

export type SessionProcessingRetryRequest =
	| (SessionProcessingStatusLookup & {
			failedStep: 'transcription';
			rawAudio: RetainedRawAudioReference;
			vocabularyContext: VocabularyContext;
	  })
	| (SessionProcessingStatusLookup & {
			failedStep: 'campaign_log_generation';
			transcript: DraftTranscriptProcessingReference;
			vocabularyContext: VocabularyContext;
	  });

export type SessionProcessingRetryResult =
	| {
			ok: true;
	  }
	| {
			ok: false;
			reason: 'retry_not_allowed' | 'provider_unavailable';
			step: CampaignRecordProcessingFailedStep;
	  };

export interface SessionProcessingRetryPort {
	retryFailedProcessingStep(
		request: SessionProcessingRetryRequest
	): Promise<SessionProcessingRetryResult>;
}

export interface CampaignVocabularyHintsLookup {
	campaignId: CampaignId;
}

export interface CampaignVocabularyHintLookup extends CampaignVocabularyHintsLookup {
	hintId: CampaignVocabularyHintId;
}

export interface CampaignVocabularyHintRepository {
	listCampaignVocabularyHints(
		lookup: CampaignVocabularyHintsLookup
	): Promise<CampaignVocabularyHint[]>;
	getCampaignVocabularyHint(
		lookup: CampaignVocabularyHintLookup
	): Promise<CampaignVocabularyHint | null>;
	saveCampaignVocabularyHint(hint: CampaignVocabularyHint): Promise<void>;
	deleteCampaignVocabularyHint(lookup: CampaignVocabularyHintLookup): Promise<void>;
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

export interface SessionProcessingStartRequest {
	upload: UploadedSessionAudioUpload;
	vocabularyContext: VocabularyContext;
}

export interface SessionProcessingRetainedAudioStartRequest extends SessionMaterialsLookup {
	personId: AuthenticatedPersonId;
	rawAudio: RetainedRawAudioReference;
	vocabularyContext: VocabularyContext;
}

export interface SessionProcessingStartPort {
	startProcessing(
		request: SessionProcessingStartRequest
	): Promise<SessionProcessingActivationResult>;
	retryRetainedAudioProcessing?(
		request: SessionProcessingRetainedAudioStartRequest
	): Promise<SessionProcessingActivationResult>;
}

export interface ProcessingAvailabilityRequest {
	personId: AuthenticatedPersonId;
	estimatedAudioSeconds: number | null;
}

export type ProcessingAvailabilityInspection =
	| {
			status: 'available' | 'user_allowance_unavailable';
			remainingAudioSeconds: number;
			nextAudioRenewalAt: string | null;
	  }
	| { status: 'processing_temporarily_unavailable' };

export interface ProcessingAvailabilityPort {
	inspectProcessingAvailability(
		request: ProcessingAvailabilityRequest
	): Promise<ProcessingAvailabilityInspection>;
}

export type UploadRequestAction =
	| 'upload_initiation'
	| 'retained_audio_retry'
	| 'failed_step_retry';

export interface UploadRequestThrottleCommand {
	personId: AuthenticatedPersonId;
	action: UploadRequestAction;
	requestedAt: string;
}

export type UploadRequestThrottleDecision = { allowed: true } | { allowed: false; retryAt: string };

export interface UploadRequestThrottlePort {
	consumeRequest(command: UploadRequestThrottleCommand): Promise<UploadRequestThrottleDecision>;
}

export interface ClockPort {
	now(): string;
}

export interface CampaignRecordIdPort {
	nextCampaignId?(): CampaignId;
	nextCampaignSessionId?(): CampaignSessionId;
	nextSessionAudioUploadAttemptId(): SessionAudioUploadAttemptId;
	nextCampaignVocabularyHintId(): CampaignVocabularyHintId;
	nextCampaignLogDraftRevisionId?(): CampaignLogDraftRevisionId;
	nextPublishedSessionRecordId?(): PublishedSessionRecordId;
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
	campaignStarts?: CampaignStartRepository;
	creatorMemberships?: CampaignRecordCreatorMembershipPort;
	sessionMaterials: SessionMaterialReader;
	publishedRecords: LatestPublishedSessionRecordReader;
	processingStatuses?: SessionProcessingStatusReader;
	processingActivations?: SessionProcessingActivationReader;
	retainedRawAudio?: RetainedRawAudioReader;
	draftTranscriptProcessingReferences?: DraftTranscriptProcessingReferenceReader;
	sessionProcessingRetry?: SessionProcessingRetryPort;
	sessionProcessingAbandonment?: SessionProcessingAbandonmentPort;
	draftTranscripts?: DraftTranscriptMaterialWriter;
	draftTranscriptCorrections?: DraftTranscriptCorrectionRepository;
	draftTranscriptSpeakerLabels?: DraftTranscriptSpeakerLabelMappingRepository;
	draftTranscriptSearch?: DraftTranscriptSearchReader;
	draftCampaignLogs?: DraftCampaignLogMaterialWriter;
	draftCampaignLogRevisions?: DraftCampaignLogRevisionRepository;
	sessionPublications?: SessionPublicationRepository;
	sessionCorrectedPublications?: SessionCorrectedPublicationRepository;
	sessionCorrectionDrafts?: SessionCorrectionDraftRepository;
	sessionUnpublishedDraftDeletions?: SessionUnpublishedDraftDeletionRepository;
	vocabularyHints?: CampaignVocabularyHintRepository;
	observability?: CampaignRecordObservabilityPort;
	uploadObservability?: CampaignRecordUploadObservabilityPort;
	uploads?: SessionAudioUploadRepository;
	objectStorage?: MultipartObjectStoragePort;
	mediaValidation?: MediaValidationPort;
	acceptedUploads?: AcceptedUploadCounter;
	sessionProcessing?: SessionProcessingStartPort;
	processingAvailability?: ProcessingAvailabilityPort;
	requestThrottle?: UploadRequestThrottlePort;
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
	authorizeCampaignSessions: async () => denyAllDecision,
	authorizeSessionUpload: async () => denyAllDecision,
	authorizeCampaignVocabularyHints: async () => denyAllDecision,
	filterVisibleSessions: async () => ({ visibleSessions: [] }),
	filterVisibleCampaigns: async () => ({ visibleCampaigns: [] })
};

export const emptyCampaignStartRepository: CampaignStartRepository = {
	listCampaigns: async () => [],
	createCampaign: async (request) => ({
		campaignId: request.campaignId,
		title: request.title
	}),
	createCampaignSession: async () => null
};

export const noopCampaignRecordCreatorMembershipPort: CampaignRecordCreatorMembershipPort = {
	grantCreatorMembership: async () => {}
};

export const emptySessionMaterialReader: SessionMaterialReader = {
	getSessionMaterials: async () => null,
	listCampaignSessions: async () => []
};

export const emptyLatestPublishedSessionRecordReader: LatestPublishedSessionRecordReader = {
	getLatestPublishedSessionRecord: async () => null
};

export const emptySessionProcessingStatusReader: SessionProcessingStatusReader = {
	getLatestProcessingStatus: async () => null
};

export const emptySessionProcessingActivationReader: SessionProcessingActivationReader = {
	getRetainedAudioProcessingActivation: async () => null
};

export const emptyRetainedRawAudioReader: RetainedRawAudioReader = {
	getRetainedRawAudio: async () => null
};

export const emptyDraftTranscriptProcessingReferenceReader: DraftTranscriptProcessingReferenceReader =
	{
		getDraftTranscriptProcessingReference: async () => null
	};

export const unavailableSessionProcessingRetryPort: SessionProcessingRetryPort = {
	retryFailedProcessingStep: async (request) => ({
		ok: false,
		reason: 'retry_not_allowed',
		step: request.failedStep
	})
};

export const noopSessionProcessingAbandonmentPort: SessionProcessingAbandonmentPort = {
	abandonActiveSessionProcessing: async () => {}
};

export const noopDraftTranscriptMaterialWriter: DraftTranscriptMaterialWriter = {
	saveDraftTranscriptMaterial: async () => {}
};

export const emptyDraftTranscriptCorrectionRepository: DraftTranscriptCorrectionRepository = {
	getCurrentDraftTranscript: async () => ({ status: 'session_not_found' }),
	saveCorrectedDraftTranscriptMaterial: async () => {}
};

export const emptyDraftTranscriptSpeakerLabelMappingRepository: DraftTranscriptSpeakerLabelMappingRepository =
	{
		getCurrentDraftTranscript: async () => ({ status: 'session_not_found' }),
		saveMappedDraftTranscriptSpeakerLabels: async () => {}
	};

export const emptyDraftTranscriptSearchReader: DraftTranscriptSearchReader = {
	searchDraftTranscript: async () => ({ status: 'session_not_found' })
};

export const noopDraftCampaignLogMaterialWriter: DraftCampaignLogMaterialWriter = {
	saveDraftCampaignLogMaterial: async () => {}
};

export const emptyDraftCampaignLogRevisionRepository: DraftCampaignLogRevisionRepository = {
	getLatestDraftCampaignLogRevision: async () => ({ status: 'session_not_found' }),
	saveDraftCampaignLogRevision: async () => ({ status: 'session_not_found' })
};

export const emptySessionPublicationRepository: SessionPublicationRepository = {
	getSessionPublicationReadiness: async () => ({ status: 'session_not_found' }),
	publishSessionRecord: async () => ({ status: 'session_not_found' })
};

export const emptySessionCorrectionDraftRepository: SessionCorrectionDraftRepository = {
	getSessionCorrectionDraftReadiness: async () => ({ status: 'session_not_found' }),
	startSessionCorrectionDraft: async () => ({ status: 'session_not_found' })
};

export const emptySessionCorrectedPublicationRepository: SessionCorrectedPublicationRepository = {
	getSessionCorrectedPublicationReadiness: async () => ({ status: 'session_not_found' }),
	publishCorrectedSessionRecord: async () => ({ status: 'session_not_found' }),
	getSessionRecordVersionHistory: async () => ({ status: 'session_not_found' })
};

export const emptySessionUnpublishedDraftDeletionRepository: SessionUnpublishedDraftDeletionRepository =
	{
		getUnpublishedSessionDeletionReadiness: async () => ({ status: 'session_not_found' }),
		deleteUnpublishedSessionDraft: async () => ({ status: 'session_not_found' })
	};

export const emptyCampaignVocabularyHintRepository: CampaignVocabularyHintRepository = {
	listCampaignVocabularyHints: async () => [],
	getCampaignVocabularyHint: async () => null,
	saveCampaignVocabularyHint: async () => {},
	deleteCampaignVocabularyHint: async () => {}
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
	startProcessing: async () => ({ status: 'processing_temporarily_unavailable' }),
	retryRetainedAudioProcessing: async () => ({ status: 'processing_temporarily_unavailable' })
};

export const unavailableProcessingAvailabilityPort: ProcessingAvailabilityPort = {
	inspectProcessingAvailability: async () => ({ status: 'processing_temporarily_unavailable' })
};

export const allowAllUploadRequestThrottlePort: UploadRequestThrottlePort = {
	consumeRequest: async () => ({ allowed: true })
};

export const systemClock: ClockPort = {
	now: () => new Date().toISOString()
};

export const deterministicCampaignRecordIdPort: CampaignRecordIdPort = {
	nextCampaignId: () => 'campaign-unconfigured' as CampaignId,
	nextCampaignSessionId: () => 'session-unconfigured' as CampaignSessionId,
	nextSessionAudioUploadAttemptId: () =>
		'upload-attempt-unconfigured' as SessionAudioUploadAttemptId,
	nextCampaignVocabularyHintId: () => 'vocabulary-hint-unconfigured' as CampaignVocabularyHintId,
	nextCampaignLogDraftRevisionId: () =>
		'draft-campaign-log-revision-unconfigured' as CampaignLogDraftRevisionId,
	nextPublishedSessionRecordId: () =>
		'published-session-record-unconfigured' as PublishedSessionRecordId
};

export const denyAllCampaignRecordSpi: CampaignRecordSpi = {
	access: denyAllCampaignRecordAccessPort,
	campaignStarts: emptyCampaignStartRepository,
	creatorMemberships: noopCampaignRecordCreatorMembershipPort,
	sessionMaterials: emptySessionMaterialReader,
	publishedRecords: emptyLatestPublishedSessionRecordReader,
	processingStatuses: emptySessionProcessingStatusReader,
	processingActivations: emptySessionProcessingActivationReader,
	retainedRawAudio: emptyRetainedRawAudioReader,
	draftTranscriptProcessingReferences: emptyDraftTranscriptProcessingReferenceReader,
	sessionProcessingRetry: unavailableSessionProcessingRetryPort,
	sessionProcessingAbandonment: noopSessionProcessingAbandonmentPort,
	draftTranscripts: noopDraftTranscriptMaterialWriter,
	draftTranscriptCorrections: emptyDraftTranscriptCorrectionRepository,
	draftTranscriptSpeakerLabels: emptyDraftTranscriptSpeakerLabelMappingRepository,
	draftTranscriptSearch: emptyDraftTranscriptSearchReader,
	draftCampaignLogs: noopDraftCampaignLogMaterialWriter,
	draftCampaignLogRevisions: emptyDraftCampaignLogRevisionRepository,
	sessionPublications: emptySessionPublicationRepository,
	sessionCorrectedPublications: emptySessionCorrectedPublicationRepository,
	sessionCorrectionDrafts: emptySessionCorrectionDraftRepository,
	sessionUnpublishedDraftDeletions: emptySessionUnpublishedDraftDeletionRepository,
	vocabularyHints: emptyCampaignVocabularyHintRepository,
	observability: noopCampaignRecordObservabilityPort,
	uploadObservability: noopCampaignRecordUploadObservabilityPort,
	uploads: emptySessionAudioUploadRepository,
	objectStorage: unavailableMultipartObjectStoragePort,
	mediaValidation: unavailableMediaValidationPort,
	acceptedUploads: zeroAcceptedUploadCounter,
	sessionProcessing: noopSessionProcessingStartPort,
	processingAvailability: unavailableProcessingAvailabilityPort,
	requestThrottle: allowAllUploadRequestThrottlePort,
	clock: systemClock,
	ids: deterministicCampaignRecordIdPort
};
