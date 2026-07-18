import type {
	CampaignRecordVersionNumber,
	CampaignLogDraftRevisionId,
	CampaignId,
	CampaignVocabularyHintId,
	CampaignSessionId,
	PublishedSessionRecordId
} from './domain/value-objects';
import type { AuthenticatedPersonId } from './domain/value-objects';
import type {
	CampaignRecordActiveProcessingStep,
	CampaignLogDraftRevisionOrigin,
	DraftCampaignLogSections,
	DraftCampaignLogUncertainty,
	StructuredDraftCampaignLog,
	DraftTranscriptSegment,
	DraftTranscriptSpeakerLabelState,
	RawAudioPrivateReference,
	UnpublishedSessionDeletionMaterialClass
} from './domain/entities';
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
		sourceRawAudioReferenceId?: string;
		speakerLabelState?: DraftTranscriptSpeakerLabelState;
		segments?: readonly DraftTranscriptSegment[];
	};
}

export interface DraftTranscriptSearchMatchView extends DraftTranscriptSegment {
	segmentIndex: number;
}

export interface DraftTranscriptSearchView {
	term: string;
	matchCount: number;
	language?: string;
	updatedAt?: string;
	speakerLabelState?: DraftTranscriptSpeakerLabelState;
	matches: readonly DraftTranscriptSearchMatchView[];
}

export interface DraftCampaignLogMaterialView {
	materialType: 'draft_campaign_log';
	campaignLog: {
		title?: string;
		content: string;
		updatedAt?: string;
		schemaVersion?: 'campaign_log.v1';
		language?: string;
		sourceTranscriptReferenceId?: string;
		isOfficial?: false;
		sections?: DraftCampaignLogSections;
		uncertainties?: readonly DraftCampaignLogUncertainty[];
	};
}

export interface CampaignLogDraftRevisionMetadataView {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	revisionId: CampaignLogDraftRevisionId;
	origin: CampaignLogDraftRevisionOrigin;
	createdAt: string;
	createdBy?: AuthenticatedPersonId;
}

export interface CampaignLogDraftRevisionView extends CampaignLogDraftRevisionMetadataView {
	campaignLog: StructuredDraftCampaignLog;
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

export interface SessionPublicationReadinessView {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	latestDraftRevision: CampaignLogDraftRevisionMetadataView;
	latestOfficialRecord: OfficialPublishedSessionRecordSummaryView | null;
	nextVersionNumber: CampaignRecordVersionNumber;
	supportingTranscriptSnapshotReferenceId: string;
}

export interface PublishedSessionRecordVersionView extends OfficialPublishedSessionRecordSummaryView {
	body: string;
	publishedBy: AuthenticatedPersonId;
	sourceDraftRevisionId: CampaignLogDraftRevisionId;
	supportingTranscriptSnapshotReferenceId: string;
}

export interface PublishedSessionRecordCorrectionSourceView {
	correctionDraftRevisionId: CampaignLogDraftRevisionId;
	sourceOfficialRecord: OfficialPublishedSessionRecordSummaryView;
}

export interface CorrectedPublishedSessionRecordVersionView extends PublishedSessionRecordVersionView {
	correctionSource: PublishedSessionRecordCorrectionSourceView;
}

export interface SessionCorrectionDraftView {
	status: 'started' | 'active';
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	sourceOfficialRecord: PublishedSessionRecordVersionView;
	supportingTranscriptSnapshotReferenceId: string;
	draftRevision: CampaignLogDraftRevisionView;
}

export interface SessionCorrectionDraftReadinessView {
	status: 'ready_to_start' | 'active';
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	latestOfficialRecord: PublishedSessionRecordVersionView;
	supportingTranscriptSnapshotReferenceId: string;
	correctionDraft?: SessionCorrectionDraftView;
}

export interface SessionCorrectedPublicationReadinessView {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	correctionDraft: SessionCorrectionDraftView;
	latestOfficialRecord: PublishedSessionRecordVersionView;
	nextVersionNumber: CampaignRecordVersionNumber;
	supportingTranscriptSnapshotReferenceId: string;
}

export type SessionRecordVersionHistoryEntryView =
	| (PublishedSessionRecordVersionView & { current: boolean })
	| (CorrectedPublishedSessionRecordVersionView & { current: boolean });

export interface SessionRecordVersionHistoryView {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	versions: readonly SessionRecordVersionHistoryEntryView[];
}

export interface SessionUnpublishedDraftDeletionReadinessView {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	title: string;
	productAccessibleMaterials: readonly UnpublishedSessionDeletionMaterialClass[];
	activeProcessing?: {
		activeStep: CampaignRecordActiveProcessingStep;
	};
}

export interface UnpublishedSessionDeletionView {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	deletedAt: string;
	deletedBy: AuthenticatedPersonId;
	abandonedProcessing?: {
		activeStep: CampaignRecordActiveProcessingStep;
	};
}

export type CampaignSessionMaterialView =
	| RawAudioMaterialView
	| DraftTranscriptMaterialView
	| DraftCampaignLogMaterialView
	| PublishedSessionRecordMaterialView;

export type CampaignSessionProcessingStatusCode =
	| 'transcribing'
	| 'generating_campaign_log'
	| 'ready_for_review'
	| 'failed'
	| 'abandoned';

export type CampaignSessionProcessingFailedStep = 'transcription' | 'campaign_log_generation';

export interface CampaignSessionProcessingStatusView {
	status: CampaignSessionProcessingStatusCode;
	label: string;
	failedStep?: CampaignSessionProcessingFailedStep;
	failedStepLabel?: string;
	attention?: 'reconciliation';
	updatedAt: string;
}

export interface CampaignSessionProcessingActivationView {
	status:
		| 'processing_started'
		| 'user_allowance_unavailable'
		| 'deployment_ceiling_reached'
		| 'deleted';
	remainingAudioSeconds: number;
	nextAudioRenewalAt: string | null;
	retryAvailable: boolean;
	updatedAt: string;
}

export interface CampaignSessionView {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	title: string;
	materials: CampaignSessionMaterialView[];
	processingStatus: CampaignSessionProcessingStatusView | null;
	processingActivation: CampaignSessionProcessingActivationView | null;
}

export interface VisibleCampaignView {
	campaignId: CampaignId;
	title: string;
}

export interface VisibleCampaignSessionView {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	title: string;
	latestPublishedRecord: OfficialPublishedSessionRecordSummaryView | null;
	processingStatus: CampaignSessionProcessingStatusView | null;
	processingActivation: CampaignSessionProcessingActivationView | null;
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
	| CampaignSessionProcessingStatusView
	| VisibleCampaignView
	| VisibleCampaignSessionView
	| DraftTranscriptSearchView
	| CampaignLogDraftRevisionView
	| CampaignLogDraftRevisionMetadataView
	| SessionPublicationReadinessView
	| PublishedSessionRecordVersionView
	| CorrectedPublishedSessionRecordVersionView
	| SessionCorrectionDraftView
	| SessionCorrectionDraftReadinessView
	| SessionCorrectedPublicationReadinessView
	| SessionRecordVersionHistoryView
	| SessionUnpublishedDraftDeletionReadinessView
	| UnpublishedSessionDeletionView
	| CampaignVocabularyHintView
	| OfficialPublishedSessionRecordSummaryView
	| MultipartUploadInstructionsView;
