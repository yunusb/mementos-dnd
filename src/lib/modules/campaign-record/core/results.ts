import type {
	CampaignRecordProcessingFailedStep,
	SessionAudioUploadRejectionReason,
	SessionAudioUploadState
} from './domain/entities';

export type SessionProcessingActivationResult =
	| { status: 'processing_started'; idempotentReplay: boolean }
	| {
			status: 'user_allowance_unavailable';
			remainingAudioSeconds: number;
			nextAudioRenewalAt: string | null;
	  }
	| { status: 'deployment_ceiling_reached' }
	| { status: 'processing_temporarily_unavailable' };
import type { CampaignVocabularyHintId } from './domain/value-objects';
import type {
	CampaignVocabularyHintView,
	CampaignSessionView,
	CampaignLogDraftRevisionMetadataView,
	CampaignLogDraftRevisionView,
	DraftTranscriptSearchView,
	DraftTranscriptMaterialView,
	MultipartUploadInstructionsView,
	OfficialPublishedSessionRecordSummaryView,
	CorrectedPublishedSessionRecordVersionView,
	PublishedSessionRecordVersionView,
	SessionCorrectedPublicationReadinessView,
	SessionCorrectionDraftReadinessView,
	SessionCorrectionDraftView,
	SessionRecordVersionHistoryView,
	SessionUnpublishedDraftDeletionReadinessView,
	SessionPublicationReadinessView,
	UnpublishedSessionDeletionView,
	VisibleCampaignView,
	VisibleCampaignSessionView
} from './views';

export type CampaignRecordAccessDeniedReason = 'unauthenticated' | 'not_campaign_member';

export interface CampaignRecordAccessDeniedResult {
	ok: false;
	reason: 'access_denied';
	accessReason: CampaignRecordAccessDeniedReason;
	denialBehavior: 'conceal_resource';
}

export interface CampaignRecordNotFoundResult {
	ok: false;
	reason: 'not_found';
}

export interface OpenCampaignSessionSuccessResult {
	ok: true;
	session: CampaignSessionView;
}

export type OpenCampaignSessionResult =
	| OpenCampaignSessionSuccessResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface CreateCampaignSuccessResult {
	ok: true;
	campaign: VisibleCampaignView;
}

export interface CreateCampaignSessionSuccessResult {
	ok: true;
	session: Pick<CampaignSessionView, 'campaignId' | 'sessionId' | 'title'>;
}

export interface InvalidCampaignTitleResult {
	ok: false;
	reason: 'invalid_campaign_title';
}

export interface InvalidCampaignSessionTitleResult {
	ok: false;
	reason: 'invalid_campaign_session_title';
}

export type CreateCampaignResult =
	| CreateCampaignSuccessResult
	| InvalidCampaignTitleResult
	| CampaignRecordAccessDeniedResult;

export type CreateCampaignSessionResult =
	| CreateCampaignSessionSuccessResult
	| InvalidCampaignSessionTitleResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface ListVisibleCampaignsResult {
	campaigns: VisibleCampaignView[];
}

export interface ListVisibleCampaignSessionsResult {
	sessions: VisibleCampaignSessionView[];
}

export interface ReadLatestPublishedSessionRecordSuccessResult {
	ok: true;
	record: OfficialPublishedSessionRecordSummaryView | null;
}

export type ReadLatestPublishedSessionRecordResult =
	| ReadLatestPublishedSessionRecordSuccessResult
	| CampaignRecordAccessDeniedResult;

export interface SessionAudioUploadFailureResult {
	ok: false;
	reason: SessionAudioUploadRejectionReason;
}

export interface InitiateSessionAudioUploadSuccessResult {
	ok: true;
	upload: SessionAudioUploadState;
	uploadInstructions: MultipartUploadInstructionsView;
}

export type InitiateSessionAudioUploadResult =
	| InitiateSessionAudioUploadSuccessResult
	| ProcessingAllowanceInsufficientResult
	| ProcessingAvailabilityUnavailableResult
	| UploadRequestThrottledResult
	| SessionAudioUploadFailureResult
	| CampaignRecordAccessDeniedResult;

export interface SessionAudioUploadAvailabilityView {
	state: 'appears_available' | 'known_insufficient' | 'indeterminate';
	estimatedAudioSeconds: number | null;
	remainingAudioSeconds: number;
	nextAudioRenewalAt: string | null;
}

export interface InspectSessionAudioUploadAvailabilitySuccessResult {
	ok: true;
	availability: SessionAudioUploadAvailabilityView;
}

export interface ProcessingAllowanceInsufficientResult {
	ok: false;
	reason: 'processing_allowance_insufficient';
	remainingAudioSeconds: number;
	nextAudioRenewalAt: string | null;
}

export interface ProcessingAvailabilityUnavailableResult {
	ok: false;
	reason: 'processing_availability_unavailable';
}

export interface UploadRequestThrottledResult {
	ok: false;
	reason: 'request_throttled';
	retryAt: string;
}

export type InspectSessionAudioUploadAvailabilityResult =
	| InspectSessionAudioUploadAvailabilitySuccessResult
	| ProcessingAvailabilityUnavailableResult
	| CampaignRecordAccessDeniedResult;

export interface CompleteSessionAudioUploadSuccessResult {
	ok: true;
	upload: SessionAudioUploadState;
	processing: SessionProcessingActivationResult;
}

export type CompleteSessionAudioUploadResult =
	| CompleteSessionAudioUploadSuccessResult
	| SessionAudioUploadFailureResult
	| CampaignRecordAccessDeniedResult;

export interface AbortSessionAudioUploadSuccessResult {
	ok: true;
	upload: SessionAudioUploadState;
}

export type AbortSessionAudioUploadResult =
	| AbortSessionAudioUploadSuccessResult
	| SessionAudioUploadFailureResult
	| CampaignRecordAccessDeniedResult;

export interface ReadSessionAudioUploadStateSuccessResult {
	ok: true;
	upload: SessionAudioUploadState;
}

export type ReadSessionAudioUploadStateResult =
	| ReadSessionAudioUploadStateSuccessResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface RetryRetainedAudioProcessingSuccessResult {
	ok: true;
	processing: SessionProcessingActivationResult;
}

export interface RetryRetainedAudioProcessingUnavailableResult {
	ok: false;
	reason: 'missing_retained_raw_audio';
}

export type RetryRetainedAudioProcessingResult =
	| RetryRetainedAudioProcessingSuccessResult
	| RetryRetainedAudioProcessingUnavailableResult
	| UploadRequestThrottledResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface SearchDraftTranscriptSuccessResult {
	ok: true;
	search: DraftTranscriptSearchView;
}

export interface SearchDraftTranscriptInvalidInputResult {
	ok: false;
	reason: 'invalid_search_term';
}

export interface SearchDraftTranscriptUnavailableResult {
	ok: false;
	reason: 'draft_transcript_unavailable';
}

export type SearchDraftTranscriptResult =
	| SearchDraftTranscriptSuccessResult
	| SearchDraftTranscriptInvalidInputResult
	| SearchDraftTranscriptUnavailableResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface ReadLatestCampaignLogDraftRevisionSuccessResult {
	ok: true;
	draftRevision: CampaignLogDraftRevisionView;
	revisionHistory: CampaignLogDraftRevisionMetadataView[];
}

export interface DraftCampaignLogUnavailableResult {
	ok: false;
	reason: 'draft_campaign_log_unavailable';
}

export type ReadLatestCampaignLogDraftRevisionResult =
	| ReadLatestCampaignLogDraftRevisionSuccessResult
	| DraftCampaignLogUnavailableResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface ListCampaignVocabularyHintsSuccessResult {
	ok: true;
	hints: CampaignVocabularyHintView[];
}

export type ListCampaignVocabularyHintsResult =
	| ListCampaignVocabularyHintsSuccessResult
	| CampaignRecordAccessDeniedResult;

export interface CampaignVocabularyHintMutationSuccessResult {
	ok: true;
	hint: CampaignVocabularyHintView;
}

export interface RemoveCampaignVocabularyHintSuccessResult {
	ok: true;
	hintId: CampaignVocabularyHintId;
}

export interface InvalidCampaignVocabularyHintTextResult {
	ok: false;
	reason: 'invalid_hint_text';
}

export type AddCampaignVocabularyHintResult =
	| CampaignVocabularyHintMutationSuccessResult
	| InvalidCampaignVocabularyHintTextResult
	| CampaignRecordAccessDeniedResult;

export type EditCampaignVocabularyHintResult =
	| CampaignVocabularyHintMutationSuccessResult
	| InvalidCampaignVocabularyHintTextResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export type RemoveCampaignVocabularyHintResult =
	| RemoveCampaignVocabularyHintSuccessResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface RetryFailedProcessingStepSuccessResult {
	ok: true;
	retriedStep: CampaignRecordProcessingFailedStep;
}

export type RetryFailedProcessingStepNotRetryableReason =
	| 'processing_status_not_failed'
	| 'failed_step_mismatch'
	| 'missing_retained_raw_audio'
	| 'missing_draft_transcript'
	| 'session_processing_rejected';

export interface RetryFailedProcessingStepNotRetryableResult {
	ok: false;
	reason: 'not_retryable';
	notRetryableReason: RetryFailedProcessingStepNotRetryableReason;
}

export interface RetryFailedProcessingStepInvalidInputResult {
	ok: false;
	reason: 'invalid_input';
}

export type RetryFailedProcessingStepResult =
	| RetryFailedProcessingStepSuccessResult
	| RetryFailedProcessingStepNotRetryableResult
	| RetryFailedProcessingStepInvalidInputResult
	| UploadRequestThrottledResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface StoreDraftTranscriptSuccessResult {
	ok: true;
}

export type StoreDraftTranscriptResult = StoreDraftTranscriptSuccessResult;

export interface CorrectDraftTranscriptTextSuccessResult {
	ok: true;
	transcript: DraftTranscriptMaterialView['transcript'];
}

export interface CorrectDraftTranscriptTextInvalidInputResult {
	ok: false;
	reason: 'invalid_transcript_correction';
}

export interface CorrectDraftTranscriptTextUnavailableResult {
	ok: false;
	reason: 'draft_transcript_unavailable';
}

export type CorrectDraftTranscriptTextResult =
	| CorrectDraftTranscriptTextSuccessResult
	| CorrectDraftTranscriptTextInvalidInputResult
	| CorrectDraftTranscriptTextUnavailableResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface MapDraftTranscriptSpeakerLabelsSuccessResult {
	ok: true;
	transcript: DraftTranscriptMaterialView['transcript'];
}

export interface MapDraftTranscriptSpeakerLabelsInvalidInputResult {
	ok: false;
	reason: 'invalid_speaker_label_mapping';
}

export interface MapDraftTranscriptSpeakerLabelsUnavailableResult {
	ok: false;
	reason: 'draft_transcript_unavailable';
}

export type MapDraftTranscriptSpeakerLabelsResult =
	| MapDraftTranscriptSpeakerLabelsSuccessResult
	| MapDraftTranscriptSpeakerLabelsInvalidInputResult
	| MapDraftTranscriptSpeakerLabelsUnavailableResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface StoreDraftCampaignLogSuccessResult {
	ok: true;
}

export type StoreDraftCampaignLogResult = StoreDraftCampaignLogSuccessResult;

export interface SaveCampaignLogDraftRevisionSuccessResult {
	ok: true;
	draftRevision: CampaignLogDraftRevisionView;
	revisionHistory: CampaignLogDraftRevisionMetadataView[];
}

export interface SaveCampaignLogDraftRevisionInvalidInputResult {
	ok: false;
	reason: 'invalid_campaign_log_draft_revision';
}

export interface SaveCampaignLogDraftRevisionStaleResult {
	ok: false;
	reason: 'stale_draft_revision';
	latestRevision: CampaignLogDraftRevisionMetadataView;
}

export type SaveCampaignLogDraftRevisionResult =
	| SaveCampaignLogDraftRevisionSuccessResult
	| SaveCampaignLogDraftRevisionInvalidInputResult
	| SaveCampaignLogDraftRevisionStaleResult
	| DraftCampaignLogUnavailableResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface ReadSessionPublicationReadinessSuccessResult {
	ok: true;
	readiness: SessionPublicationReadinessView;
}

export interface SupportingTranscriptUnavailableResult {
	ok: false;
	reason: 'supporting_transcript_unavailable';
}

export type ReadSessionPublicationReadinessResult =
	| ReadSessionPublicationReadinessSuccessResult
	| DraftCampaignLogUnavailableResult
	| SupportingTranscriptUnavailableResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface PublishSessionRecordSuccessResult {
	ok: true;
	record: PublishedSessionRecordVersionView;
}

export interface PublishSessionRecordInvalidInputResult {
	ok: false;
	reason: 'invalid_publication_source';
}

export interface PublishSessionRecordSourceChangedResult {
	ok: false;
	reason: 'source_draft_changed';
	latestDraftRevision: CampaignLogDraftRevisionMetadataView;
}

export type PublishSessionRecordResult =
	| PublishSessionRecordSuccessResult
	| PublishSessionRecordInvalidInputResult
	| PublishSessionRecordSourceChangedResult
	| DraftCampaignLogUnavailableResult
	| SupportingTranscriptUnavailableResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface ReadSessionCorrectedPublicationReadinessSuccessResult {
	ok: true;
	readiness: SessionCorrectedPublicationReadinessView;
}

export interface NoActiveCorrectionDraftResult {
	ok: false;
	reason: 'no_active_correction_draft';
}

export type ReadSessionCorrectedPublicationReadinessResult =
	| ReadSessionCorrectedPublicationReadinessSuccessResult
	| NoActiveCorrectionDraftResult
	| SourceSnapshotUnavailableResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface PublishCorrectedSessionRecordSuccessResult {
	ok: true;
	record: CorrectedPublishedSessionRecordVersionView;
}

export interface PublishCorrectedSessionRecordInvalidInputResult {
	ok: false;
	reason: 'invalid_corrected_publication_source';
}

export interface PublishCorrectedSessionRecordCorrectionDraftChangedResult {
	ok: false;
	reason: 'source_correction_draft_changed';
	latestCorrectionDraftRevision: CampaignLogDraftRevisionMetadataView;
}

export interface PublishCorrectedSessionRecordSourcePublishedChangedResult {
	ok: false;
	reason: 'source_published_record_changed';
	latestOfficialRecord: OfficialPublishedSessionRecordSummaryView;
}

export type PublishCorrectedSessionRecordResult =
	| PublishCorrectedSessionRecordSuccessResult
	| PublishCorrectedSessionRecordInvalidInputResult
	| PublishCorrectedSessionRecordCorrectionDraftChangedResult
	| PublishCorrectedSessionRecordSourcePublishedChangedResult
	| NoActiveCorrectionDraftResult
	| SourceSnapshotUnavailableResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface ReadSessionRecordVersionHistorySuccessResult {
	ok: true;
	history: SessionRecordVersionHistoryView;
}

export type ReadSessionRecordVersionHistoryResult =
	| ReadSessionRecordVersionHistorySuccessResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface ReadSessionCorrectionDraftReadinessSuccessResult {
	ok: true;
	readiness: SessionCorrectionDraftReadinessView;
}

export interface NoPublishedSessionRecordResult {
	ok: false;
	reason: 'no_published_session_record';
}

export interface SourceSnapshotUnavailableResult {
	ok: false;
	reason: 'source_snapshot_unavailable';
}

export type ReadSessionCorrectionDraftReadinessResult =
	| ReadSessionCorrectionDraftReadinessSuccessResult
	| NoPublishedSessionRecordResult
	| SourceSnapshotUnavailableResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface StartSessionCorrectionDraftSuccessResult {
	ok: true;
	status: 'started' | 'active';
	correctionDraft: SessionCorrectionDraftView;
}

export interface StartSessionCorrectionDraftInvalidInputResult {
	ok: false;
	reason: 'invalid_correction_source';
}

export interface StartSessionCorrectionDraftSourceChangedResult {
	ok: false;
	reason: 'source_published_record_changed';
	latestOfficialRecord: OfficialPublishedSessionRecordSummaryView;
}

export type StartSessionCorrectionDraftResult =
	| StartSessionCorrectionDraftSuccessResult
	| StartSessionCorrectionDraftInvalidInputResult
	| StartSessionCorrectionDraftSourceChangedResult
	| NoPublishedSessionRecordResult
	| SourceSnapshotUnavailableResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export interface ReadUnpublishedSessionDeletionReadinessSuccessResult {
	ok: true;
	readiness: SessionUnpublishedDraftDeletionReadinessView;
}

export interface DeleteUnpublishedSessionDraftSuccessResult {
	ok: true;
	deletion: UnpublishedSessionDeletionView;
}

export interface DeleteUnpublishedSessionDraftInvalidInputResult {
	ok: false;
	reason: 'invalid_unpublished_session_deletion';
}

export interface PublishedRecordDeletionDeferredResult {
	ok: false;
	reason: 'published_record_deletion_deferred';
}

export interface ActiveProcessingDeletionUnavailableResult {
	ok: false;
	reason: 'active_processing_deletion_unavailable';
}

export interface SessionAlreadyDeletedResult {
	ok: false;
	reason: 'session_already_deleted';
}

export interface UnpublishedSessionDeletionUnavailableResult {
	ok: false;
	reason: 'unpublished_session_deletion_unavailable';
}

export type ReadUnpublishedSessionDeletionReadinessResult =
	| ReadUnpublishedSessionDeletionReadinessSuccessResult
	| PublishedRecordDeletionDeferredResult
	| ActiveProcessingDeletionUnavailableResult
	| SessionAlreadyDeletedResult
	| UnpublishedSessionDeletionUnavailableResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export type DeleteUnpublishedSessionDraftResult =
	| DeleteUnpublishedSessionDraftSuccessResult
	| DeleteUnpublishedSessionDraftInvalidInputResult
	| PublishedRecordDeletionDeferredResult
	| ActiveProcessingDeletionUnavailableResult
	| SessionAlreadyDeletedResult
	| UnpublishedSessionDeletionUnavailableResult
	| CampaignRecordAccessDeniedResult
	| CampaignRecordNotFoundResult;

export type CampaignRecordResult =
	| OpenCampaignSessionResult
	| ListVisibleCampaignSessionsResult
	| ReadLatestPublishedSessionRecordResult
	| InitiateSessionAudioUploadResult
	| CompleteSessionAudioUploadResult
	| AbortSessionAudioUploadResult
	| ReadSessionAudioUploadStateResult
	| InspectSessionAudioUploadAvailabilityResult
	| SearchDraftTranscriptResult
	| ListCampaignVocabularyHintsResult
	| AddCampaignVocabularyHintResult
	| EditCampaignVocabularyHintResult
	| RemoveCampaignVocabularyHintResult
	| RetryFailedProcessingStepResult
	| StoreDraftTranscriptResult
	| CorrectDraftTranscriptTextResult
	| MapDraftTranscriptSpeakerLabelsResult
	| StoreDraftCampaignLogResult
	| ReadLatestCampaignLogDraftRevisionResult
	| SaveCampaignLogDraftRevisionResult
	| ReadSessionPublicationReadinessResult
	| PublishSessionRecordResult
	| ReadSessionCorrectedPublicationReadinessResult
	| PublishCorrectedSessionRecordResult
	| ReadSessionRecordVersionHistoryResult
	| ReadSessionCorrectionDraftReadinessResult
	| StartSessionCorrectionDraftResult
	| ReadUnpublishedSessionDeletionReadinessResult
	| DeleteUnpublishedSessionDraftResult;
