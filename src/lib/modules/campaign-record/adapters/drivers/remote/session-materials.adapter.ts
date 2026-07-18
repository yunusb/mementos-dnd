import type { CampaignRecordServiceApi } from '$lib/modules/campaign-record/core/api';
import type {
	CampaignRecordAccessDeniedResult,
	CorrectDraftTranscriptTextResult,
	CreateCampaignResult,
	CreateCampaignSessionResult,
	DeleteUnpublishedSessionDraftResult,
	MapDraftTranscriptSpeakerLabelsResult,
	OpenCampaignSessionResult,
	PublishCorrectedSessionRecordResult,
	PublishSessionRecordResult,
	ReadLatestCampaignLogDraftRevisionResult,
	ReadSessionCorrectedPublicationReadinessResult,
	ReadSessionCorrectionDraftReadinessResult,
	ReadSessionRecordVersionHistoryResult,
	ReadSessionPublicationReadinessResult,
	ReadUnpublishedSessionDeletionReadinessResult,
	SaveCampaignLogDraftRevisionResult,
	SearchDraftTranscriptResult,
	StartSessionCorrectionDraftResult
} from '$lib/modules/campaign-record/core/results';
import type {
	DraftCampaignLogRecap,
	DraftCampaignLogSectionItem,
	DraftCampaignLogSections,
	DraftCampaignLogSourceReference,
	DraftCampaignLogUncertainty,
	CampaignRecordActiveProcessingStep,
	StructuredDraftCampaignLog,
	UnpublishedSessionDeletionMaterialClass
} from '$lib/modules/campaign-record/core/domain/entities';
import type {
	CampaignLogDraftRevisionMetadataView,
	CampaignLogDraftRevisionView,
	CampaignSessionMaterialView,
	CampaignSessionProcessingActivationView,
	CampaignSessionProcessingStatusView,
	CampaignSessionView,
	CorrectedPublishedSessionRecordVersionView,
	DraftTranscriptMaterialView,
	DraftTranscriptSearchMatchView,
	DraftTranscriptSearchView,
	OfficialPublishedSessionRecordSummaryView,
	PublishedSessionRecordVersionView,
	SessionCorrectedPublicationReadinessView,
	SessionCorrectionDraftReadinessView,
	SessionCorrectionDraftView,
	SessionRecordVersionHistoryEntryView,
	SessionRecordVersionHistoryView,
	SessionPublicationReadinessView,
	SessionUnpublishedDraftDeletionReadinessView,
	UnpublishedSessionDeletionView,
	VisibleCampaignView,
	VisibleCampaignSessionView
} from '$lib/modules/campaign-record/core/views';
import { InvalidCampaignRecordValueError } from '$lib/modules/campaign-record/core/domain/errors';
import { authenticatedPerson } from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignLogDraftRevisionId,
	campaignSessionId,
	publishedSessionRecordId
} from '$lib/modules/campaign-record/core/domain/value-objects';

export interface AuthenticatedCaller {
	personId: string;
}

export type CampaignRecordRemoteErrorCode =
	| 'ACCESS_DENIED'
	| 'INVALID_INPUT'
	| 'SESSION_NOT_FOUND'
	| 'DRAFT_TRANSCRIPT_UNAVAILABLE'
	| 'DRAFT_CAMPAIGN_LOG_UNAVAILABLE'
	| 'SUPPORTING_TRANSCRIPT_UNAVAILABLE'
	| 'NO_PUBLISHED_SESSION_RECORD'
	| 'SOURCE_SNAPSHOT_UNAVAILABLE'
	| 'STALE_DRAFT_REVISION'
	| 'SOURCE_DRAFT_CHANGED'
	| 'SOURCE_CORRECTION_DRAFT_CHANGED'
	| 'NO_ACTIVE_CORRECTION_DRAFT'
	| 'SOURCE_PUBLISHED_RECORD_CHANGED'
	| 'PUBLISHED_RECORD_DELETION_DEFERRED'
	| 'ACTIVE_PROCESSING_DELETION_UNAVAILABLE'
	| 'SESSION_ALREADY_DELETED'
	| 'UNPUBLISHED_SESSION_DELETION_UNAVAILABLE';

export interface CampaignRecordRemoteAccessDenied {
	ok: false;
	code: 'ACCESS_DENIED';
	accessReason: CampaignRecordAccessDeniedResult['accessReason'];
	denialBehavior: CampaignRecordAccessDeniedResult['denialBehavior'];
}

export interface CampaignRecordRemoteInvalidInput {
	ok: false;
	code: 'INVALID_INPUT';
}

export interface CampaignRecordRemoteSessionNotFound {
	ok: false;
	code: 'SESSION_NOT_FOUND';
}

export interface CampaignRecordRemoteDraftTranscriptUnavailable {
	ok: false;
	code: 'DRAFT_TRANSCRIPT_UNAVAILABLE';
}

export interface CampaignRecordRemoteDraftCampaignLogUnavailable {
	ok: false;
	code: 'DRAFT_CAMPAIGN_LOG_UNAVAILABLE';
}

export interface CampaignRecordRemoteSupportingTranscriptUnavailable {
	ok: false;
	code: 'SUPPORTING_TRANSCRIPT_UNAVAILABLE';
}

export interface CampaignRecordRemoteNoPublishedSessionRecord {
	ok: false;
	code: 'NO_PUBLISHED_SESSION_RECORD';
}

export interface CampaignRecordRemoteSourceSnapshotUnavailable {
	ok: false;
	code: 'SOURCE_SNAPSHOT_UNAVAILABLE';
}

export interface CampaignRecordRemoteStaleDraftRevision {
	ok: false;
	code: 'STALE_DRAFT_REVISION';
	latestRevision: RemoteCampaignLogDraftRevisionMetadata;
}

export interface CampaignRecordRemoteSourceDraftChanged {
	ok: false;
	code: 'SOURCE_DRAFT_CHANGED';
	latestDraftRevision: RemoteCampaignLogDraftRevisionMetadata;
}

export interface CampaignRecordRemoteSourceCorrectionDraftChanged {
	ok: false;
	code: 'SOURCE_CORRECTION_DRAFT_CHANGED';
	latestCorrectionDraftRevision: RemoteCampaignLogDraftRevisionMetadata;
}

export interface CampaignRecordRemoteNoActiveCorrectionDraft {
	ok: false;
	code: 'NO_ACTIVE_CORRECTION_DRAFT';
}

export interface CampaignRecordRemoteSourcePublishedRecordChanged {
	ok: false;
	code: 'SOURCE_PUBLISHED_RECORD_CHANGED';
	latestOfficialRecord: RemoteOfficialPublishedSessionRecordSummary;
}

export interface CampaignRecordRemotePublishedRecordDeletionDeferred {
	ok: false;
	code: 'PUBLISHED_RECORD_DELETION_DEFERRED';
}

export interface CampaignRecordRemoteActiveProcessingDeletionUnavailable {
	ok: false;
	code: 'ACTIVE_PROCESSING_DELETION_UNAVAILABLE';
}

export interface CampaignRecordRemoteSessionAlreadyDeleted {
	ok: false;
	code: 'SESSION_ALREADY_DELETED';
}

export interface CampaignRecordRemoteUnpublishedSessionDeletionUnavailable {
	ok: false;
	code: 'UNPUBLISHED_SESSION_DELETION_UNAVAILABLE';
}

export type CampaignRecordRemoteFailure =
	| CampaignRecordRemoteAccessDenied
	| CampaignRecordRemoteInvalidInput
	| CampaignRecordRemoteSessionNotFound
	| CampaignRecordRemoteDraftTranscriptUnavailable;

export type CampaignRecordRemoteCampaignLogFailure =
	| CampaignRecordRemoteAccessDenied
	| CampaignRecordRemoteInvalidInput
	| CampaignRecordRemoteSessionNotFound
	| CampaignRecordRemoteDraftCampaignLogUnavailable;

export interface RemoteOfficialPublishedSessionRecordSummary {
	recordId: string;
	campaignId: string;
	sessionId: string;
	versionNumber: number;
	title: string;
	publishedAt: string;
	isOfficial: true;
}

export interface RemotePublishedSessionRecordVersion extends RemoteOfficialPublishedSessionRecordSummary {
	body: string;
	publishedBy: string;
	sourceDraftRevisionId: string;
	supportingTranscriptSnapshotReferenceId: string;
}

export interface RemotePublishedSessionRecordCorrectionSource {
	correctionDraftRevisionId: string;
	sourceOfficialRecord: RemoteOfficialPublishedSessionRecordSummary;
}

export interface RemoteCorrectedPublishedSessionRecordVersion extends RemotePublishedSessionRecordVersion {
	correctionSource: RemotePublishedSessionRecordCorrectionSource;
}

export interface RemoteSessionPublicationReadiness {
	campaignId: string;
	sessionId: string;
	latestDraftRevision: RemoteCampaignLogDraftRevisionMetadata;
	latestOfficialRecord: RemoteOfficialPublishedSessionRecordSummary | null;
	nextVersionNumber: number;
	supportingTranscriptSnapshotReferenceId: string;
}

export interface RemoteSessionCorrectionDraft {
	status: 'started' | 'active';
	campaignId: string;
	sessionId: string;
	sourceOfficialRecord: RemotePublishedSessionRecordVersion;
	supportingTranscriptSnapshotReferenceId: string;
	draftRevision: RemoteCampaignLogDraftRevision;
}

export interface RemoteSessionCorrectionDraftReadiness {
	status: 'ready_to_start' | 'active';
	campaignId: string;
	sessionId: string;
	latestOfficialRecord: RemotePublishedSessionRecordVersion;
	supportingTranscriptSnapshotReferenceId: string;
	correctionDraft?: RemoteSessionCorrectionDraft;
}

export interface RemoteSessionCorrectedPublicationReadiness {
	campaignId: string;
	sessionId: string;
	correctionDraft: RemoteSessionCorrectionDraft;
	latestOfficialRecord: RemotePublishedSessionRecordVersion;
	nextVersionNumber: number;
	supportingTranscriptSnapshotReferenceId: string;
}

export interface RemoteUnpublishedSessionDeletionReadiness {
	campaignId: string;
	sessionId: string;
	title: string;
	productAccessibleMaterials: readonly UnpublishedSessionDeletionMaterialClass[];
	activeProcessing?: RemoteActiveProcessingDeletionReference;
}

export interface RemoteUnpublishedSessionDeletion {
	campaignId: string;
	sessionId: string;
	deletedAt: string;
	deletedBy: string;
	abandonedProcessing?: RemoteActiveProcessingDeletionReference;
}

export interface RemoteActiveProcessingDeletionReference {
	activeStep: CampaignRecordActiveProcessingStep;
}

export type RemoteSessionRecordVersionHistoryEntry =
	| (RemotePublishedSessionRecordVersion & { current: boolean })
	| (RemoteCorrectedPublishedSessionRecordVersion & { current: boolean });

export interface RemoteSessionRecordVersionHistory {
	campaignId: string;
	sessionId: string;
	versions: RemoteSessionRecordVersionHistoryEntry[];
}

export interface RemoteDraftTranscriptSegment {
	text: string;
	startOffsetSeconds?: number;
	endOffsetSeconds?: number;
	speakerLabel?: {
		kind: 'named' | 'placeholder';
		label: string;
	};
}

export interface RemoteDraftTranscript {
	content: string;
	language?: string;
	updatedAt?: string;
	sourceRawAudioReferenceId?: string;
	speakerLabelState?: 'best_effort' | 'unavailable';
	segments?: readonly RemoteDraftTranscriptSegment[];
}

export interface RemoteDraftTranscriptSearchMatch extends RemoteDraftTranscriptSegment {
	segmentIndex: number;
}

export interface RemoteDraftTranscriptSearch {
	term: string;
	matchCount: number;
	language?: string;
	updatedAt?: string;
	speakerLabelState?: 'best_effort' | 'unavailable';
	matches: readonly RemoteDraftTranscriptSearchMatch[];
}

export interface RemoteDraftTranscriptSpeakerLabelMapping {
	currentLabel: {
		kind: 'named' | 'placeholder';
		label: string;
	};
	mappedLabel: string;
}

export interface RemoteDraftCampaignLogSourceReference {
	transcriptSegmentId?: string;
	startOffsetSeconds?: number;
	endOffsetSeconds?: number;
}

export interface RemoteDraftCampaignLogRecap {
	title?: string;
	description: string;
	confidence?: 'low' | 'medium' | 'high';
	sourceReferences?: readonly RemoteDraftCampaignLogSourceReference[];
}

export interface RemoteDraftCampaignLogSectionItem {
	title?: string;
	name?: string;
	description: string;
	involvedNames?: readonly string[];
	confidence?: 'low' | 'medium' | 'high';
	sourceReferences?: readonly RemoteDraftCampaignLogSourceReference[];
}

export interface RemoteDraftCampaignLogUncertainty {
	description: string;
	confidence?: 'low' | 'medium' | 'high';
	sourceReferences?: readonly RemoteDraftCampaignLogSourceReference[];
}

export interface RemoteDraftCampaignLogSections {
	recap: RemoteDraftCampaignLogRecap;
	keyEvents: readonly RemoteDraftCampaignLogSectionItem[];
	npcsEncountered: readonly RemoteDraftCampaignLogSectionItem[];
	locationsVisited: readonly RemoteDraftCampaignLogSectionItem[];
	questUpdates: readonly RemoteDraftCampaignLogSectionItem[];
	lootRewards: readonly RemoteDraftCampaignLogSectionItem[];
	characterMoments: readonly RemoteDraftCampaignLogSectionItem[];
	unresolvedQuestions: readonly RemoteDraftCampaignLogSectionItem[];
	nextSessionHooks: readonly RemoteDraftCampaignLogSectionItem[];
}

export interface RemoteDraftCampaignLog {
	title?: string;
	content: string;
	updatedAt?: string;
	schemaVersion?: 'campaign_log.v1';
	language?: string;
	sourceTranscriptReferenceId?: string;
	isOfficial?: false;
	sections?: RemoteDraftCampaignLogSections;
	uncertainties?: readonly RemoteDraftCampaignLogUncertainty[];
}

export interface RemoteCampaignLogDraftRevisionMetadata {
	campaignId: string;
	sessionId: string;
	revisionId: string;
	origin: 'generated' | 'member_saved' | 'correction_started';
	createdAt: string;
	createdBy?: string;
}

export interface RemoteCampaignLogDraftRevision extends RemoteCampaignLogDraftRevisionMetadata {
	campaignLog: RemoteDraftCampaignLog;
}

export type RemoteCampaignSessionMaterial =
	| {
			materialType: 'raw_audio';
			rawAudio: {
				referenceId: string;
				fileName?: string;
				contentType?: string;
				durationSeconds?: number;
			};
	  }
	| {
			materialType: 'draft_transcript';
			transcript: RemoteDraftTranscript;
	  }
	| {
			materialType: 'draft_campaign_log';
			campaignLog: RemoteDraftCampaignLog;
	  }
	| {
			materialType: 'published_session_record';
			publishedRecord: RemoteOfficialPublishedSessionRecordSummary & {
				body: string;
			};
	  };

export interface RemoteCampaignSessionView {
	campaignId: string;
	sessionId: string;
	title: string;
	materials: RemoteCampaignSessionMaterial[];
	processingStatus: RemoteCampaignSessionProcessingStatus | null;
	processingActivation: RemoteCampaignSessionProcessingActivation | null;
}

export interface RemoteVisibleCampaignView {
	campaignId: string;
	title: string;
}

export interface RemoteCreatedCampaignSessionView {
	campaignId: string;
	sessionId: string;
	title: string;
}

export interface RemoteVisibleCampaignSessionView {
	campaignId: string;
	sessionId: string;
	title: string;
	latestPublishedRecord: RemoteOfficialPublishedSessionRecordSummary | null;
	processingStatus: RemoteCampaignSessionProcessingStatus | null;
	processingActivation: RemoteCampaignSessionProcessingActivation | null;
}

export interface RemoteCampaignSessionProcessingActivation {
	status: CampaignSessionProcessingActivationView['status'];
	remainingAudioSeconds: number;
	nextAudioRenewalAt: string | null;
	retryAvailable: boolean;
	updatedAt: string;
}

export interface RemoteCampaignSessionProcessingStatus {
	status: CampaignSessionProcessingStatusView['status'];
	label: string;
	failedStep?: CampaignSessionProcessingStatusView['failedStep'];
	failedStepLabel?: string;
	attention?: CampaignSessionProcessingStatusView['attention'];
	updatedAt: string;
}

export type OpenCampaignSessionRemoteResult =
	| {
			ok: true;
			session: RemoteCampaignSessionView;
	  }
	| CampaignRecordRemoteFailure;

export type CreateCampaignRemoteResult =
	| {
			ok: true;
			campaign: RemoteVisibleCampaignView;
	  }
	| CampaignRecordRemoteAccessDenied
	| CampaignRecordRemoteInvalidInput;

export type CreateCampaignSessionRemoteResult =
	| {
			ok: true;
			session: RemoteCreatedCampaignSessionView;
	  }
	| CampaignRecordRemoteAccessDenied
	| CampaignRecordRemoteInvalidInput
	| CampaignRecordRemoteSessionNotFound;

export type ListVisibleCampaignsRemoteResult = {
	ok: true;
	campaigns: RemoteVisibleCampaignView[];
};

export type ListVisibleCampaignSessionsRemoteResult =
	| {
			ok: true;
			sessions: RemoteVisibleCampaignSessionView[];
	  }
	| CampaignRecordRemoteInvalidInput;

export type ReadLatestPublishedSessionRecordRemoteResult =
	| {
			ok: true;
			record: RemoteOfficialPublishedSessionRecordSummary | null;
	  }
	| CampaignRecordRemoteAccessDenied
	| CampaignRecordRemoteInvalidInput;

export type SearchDraftTranscriptRemoteResult =
	| {
			ok: true;
			search: RemoteDraftTranscriptSearch;
	  }
	| CampaignRecordRemoteFailure;

export type ReadLatestCampaignLogDraftRevisionRemoteResult =
	| {
			ok: true;
			draftRevision: RemoteCampaignLogDraftRevision;
			revisionHistory: RemoteCampaignLogDraftRevisionMetadata[];
	  }
	| CampaignRecordRemoteCampaignLogFailure;

export type ReadSessionPublicationReadinessRemoteResult =
	| {
			ok: true;
			readiness: RemoteSessionPublicationReadiness;
	  }
	| CampaignRecordRemoteCampaignLogFailure
	| CampaignRecordRemoteSupportingTranscriptUnavailable;

export type ReadSessionCorrectionDraftReadinessRemoteResult =
	| {
			ok: true;
			readiness: RemoteSessionCorrectionDraftReadiness;
	  }
	| CampaignRecordRemoteAccessDenied
	| CampaignRecordRemoteInvalidInput
	| CampaignRecordRemoteSessionNotFound
	| CampaignRecordRemoteNoPublishedSessionRecord
	| CampaignRecordRemoteSourceSnapshotUnavailable;

export type ReadSessionCorrectedPublicationReadinessRemoteResult =
	| {
			ok: true;
			readiness: RemoteSessionCorrectedPublicationReadiness;
	  }
	| CampaignRecordRemoteAccessDenied
	| CampaignRecordRemoteInvalidInput
	| CampaignRecordRemoteSessionNotFound
	| CampaignRecordRemoteNoActiveCorrectionDraft
	| CampaignRecordRemoteSourceSnapshotUnavailable;

export type PublishCorrectedSessionRecordRemoteResult =
	| {
			ok: true;
			record: RemoteCorrectedPublishedSessionRecordVersion;
	  }
	| CampaignRecordRemoteAccessDenied
	| CampaignRecordRemoteInvalidInput
	| CampaignRecordRemoteSessionNotFound
	| CampaignRecordRemoteNoActiveCorrectionDraft
	| CampaignRecordRemoteSourceSnapshotUnavailable
	| CampaignRecordRemoteSourceCorrectionDraftChanged
	| CampaignRecordRemoteSourcePublishedRecordChanged;

export type ReadSessionRecordVersionHistoryRemoteResult =
	| {
			ok: true;
			history: RemoteSessionRecordVersionHistory;
	  }
	| CampaignRecordRemoteAccessDenied
	| CampaignRecordRemoteInvalidInput
	| CampaignRecordRemoteSessionNotFound;

export type ReadUnpublishedSessionDeletionReadinessRemoteResult =
	| {
			ok: true;
			readiness: RemoteUnpublishedSessionDeletionReadiness;
	  }
	| CampaignRecordRemoteAccessDenied
	| CampaignRecordRemoteInvalidInput
	| CampaignRecordRemoteSessionNotFound
	| CampaignRecordRemotePublishedRecordDeletionDeferred
	| CampaignRecordRemoteActiveProcessingDeletionUnavailable
	| CampaignRecordRemoteSessionAlreadyDeleted
	| CampaignRecordRemoteUnpublishedSessionDeletionUnavailable;

export type DeleteUnpublishedSessionDraftRemoteResult =
	| {
			ok: true;
			deletion: RemoteUnpublishedSessionDeletion;
	  }
	| CampaignRecordRemoteAccessDenied
	| CampaignRecordRemoteInvalidInput
	| CampaignRecordRemoteSessionNotFound
	| CampaignRecordRemotePublishedRecordDeletionDeferred
	| CampaignRecordRemoteActiveProcessingDeletionUnavailable
	| CampaignRecordRemoteSessionAlreadyDeleted
	| CampaignRecordRemoteUnpublishedSessionDeletionUnavailable;

export type SaveCampaignLogDraftRevisionRemoteResult =
	| {
			ok: true;
			draftRevision: RemoteCampaignLogDraftRevision;
			revisionHistory: RemoteCampaignLogDraftRevisionMetadata[];
	  }
	| CampaignRecordRemoteCampaignLogFailure
	| CampaignRecordRemoteStaleDraftRevision;

export type PublishSessionRecordRemoteResult =
	| {
			ok: true;
			record: RemotePublishedSessionRecordVersion;
	  }
	| CampaignRecordRemoteCampaignLogFailure
	| CampaignRecordRemoteSupportingTranscriptUnavailable
	| CampaignRecordRemoteSourceDraftChanged;

export type StartSessionCorrectionDraftRemoteResult =
	| {
			ok: true;
			status: 'started' | 'active';
			correctionDraft: RemoteSessionCorrectionDraft;
	  }
	| CampaignRecordRemoteAccessDenied
	| CampaignRecordRemoteInvalidInput
	| CampaignRecordRemoteSessionNotFound
	| CampaignRecordRemoteNoPublishedSessionRecord
	| CampaignRecordRemoteSourceSnapshotUnavailable
	| CampaignRecordRemoteSourcePublishedRecordChanged;

export type CorrectDraftTranscriptTextRemoteResult =
	| {
			ok: true;
			transcript: RemoteDraftTranscript;
	  }
	| CampaignRecordRemoteFailure;

export type MapDraftTranscriptSpeakerLabelsRemoteResult =
	| {
			ok: true;
			transcript: RemoteDraftTranscript;
	  }
	| CampaignRecordRemoteFailure;

export interface CampaignRecordRemoteHandlers {
	createCampaign(input: unknown): Promise<CreateCampaignRemoteResult>;
	createCampaignSession(input: unknown): Promise<CreateCampaignSessionRemoteResult>;
	listVisibleCampaigns(input: unknown): Promise<ListVisibleCampaignsRemoteResult>;
	openCampaignSession(input: unknown): Promise<OpenCampaignSessionRemoteResult>;
	listVisibleCampaignSessions(input: unknown): Promise<ListVisibleCampaignSessionsRemoteResult>;
	readLatestPublishedSessionRecord(
		input: unknown
	): Promise<ReadLatestPublishedSessionRecordRemoteResult>;
	searchDraftTranscript(input: unknown): Promise<SearchDraftTranscriptRemoteResult>;
	readLatestCampaignLogDraftRevision(
		input: unknown
	): Promise<ReadLatestCampaignLogDraftRevisionRemoteResult>;
	readSessionPublicationReadiness(
		input: unknown
	): Promise<ReadSessionPublicationReadinessRemoteResult>;
	readSessionCorrectionDraftReadiness(
		input: unknown
	): Promise<ReadSessionCorrectionDraftReadinessRemoteResult>;
	readSessionCorrectedPublicationReadiness(
		input: unknown
	): Promise<ReadSessionCorrectedPublicationReadinessRemoteResult>;
	saveCampaignLogDraftRevision(input: unknown): Promise<SaveCampaignLogDraftRevisionRemoteResult>;
	publishSessionRecord(input: unknown): Promise<PublishSessionRecordRemoteResult>;
	publishCorrectedSessionRecord(input: unknown): Promise<PublishCorrectedSessionRecordRemoteResult>;
	readSessionRecordVersionHistory(
		input: unknown
	): Promise<ReadSessionRecordVersionHistoryRemoteResult>;
	readUnpublishedSessionDeletionReadiness(
		input: unknown
	): Promise<ReadUnpublishedSessionDeletionReadinessRemoteResult>;
	deleteUnpublishedSessionDraft(input: unknown): Promise<DeleteUnpublishedSessionDraftRemoteResult>;
	startSessionCorrectionDraft(input: unknown): Promise<StartSessionCorrectionDraftRemoteResult>;
	correctDraftTranscriptText(input: unknown): Promise<CorrectDraftTranscriptTextRemoteResult>;
	mapDraftTranscriptSpeakerLabels(
		input: unknown
	): Promise<MapDraftTranscriptSpeakerLabelsRemoteResult>;
}

export interface CampaignRecordRemoteHandlerDependencies {
	campaignRecord: CampaignRecordServiceApi;
	getCaller(): Promise<AuthenticatedCaller | null> | AuthenticatedCaller | null;
}

export function createCampaignRecordRemoteHandlers(
	dependencies: CampaignRecordRemoteHandlerDependencies
): CampaignRecordRemoteHandlers {
	return {
		createCampaign: async (input) => {
			const parsed = parseTitleInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.createCampaign({
				person,
				title: parsed.title
			});

			return mapCreateCampaignResult(result);
		},
		createCampaignSession: async (input) => {
			const parsed = parseCampaignSessionStartInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.createCampaignSession({
				person,
				campaignId: campaignId(parsed.campaignId),
				title: parsed.title
			});

			return mapCreateCampaignSessionResult(result);
		},
		listVisibleCampaigns: async () => {
			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.listVisibleCampaigns({ person });

			return {
				ok: true,
				campaigns: result.campaigns.map(mapVisibleCampaign)
			};
		},
		openCampaignSession: async (input) => {
			const parsed = parseSessionInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.openCampaignSession({
				person,
				campaignId: campaignId(parsed.campaignId),
				sessionId: campaignSessionId(parsed.sessionId)
			});

			return mapOpenCampaignSessionResult(result);
		},
		listVisibleCampaignSessions: async (input) => {
			const parsed = parseCampaignInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.listVisibleCampaignSessions({
				person,
				campaignId: campaignId(parsed.campaignId)
			});

			return {
				ok: true,
				sessions: result.sessions.map(mapVisibleSession)
			};
		},
		readLatestPublishedSessionRecord: async (input) => {
			const parsed = parseSessionInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.readLatestPublishedSessionRecord({
				person,
				campaignId: campaignId(parsed.campaignId),
				sessionId: campaignSessionId(parsed.sessionId)
			});

			if (!result.ok) {
				return accessDenied(result);
			}

			return {
				ok: true,
				record: result.record === null ? null : mapOfficialPublishedRecord(result.record)
			};
		},
		searchDraftTranscript: async (input) => {
			const parsed = parseTranscriptSearchInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.searchDraftTranscript({
				person,
				campaignId: campaignId(parsed.campaignId),
				sessionId: campaignSessionId(parsed.sessionId),
				term: parsed.term
			});

			return mapSearchDraftTranscriptResult(result);
		},
		readLatestCampaignLogDraftRevision: async (input) => {
			const parsed = parseSessionInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.readLatestCampaignLogDraftRevision({
				person,
				campaignId: campaignId(parsed.campaignId),
				sessionId: campaignSessionId(parsed.sessionId)
			});

			return mapReadLatestCampaignLogDraftRevisionResult(result);
		},
		readSessionPublicationReadiness: async (input) => {
			const parsed = parseSessionInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.readSessionPublicationReadiness({
				person,
				campaignId: campaignId(parsed.campaignId),
				sessionId: campaignSessionId(parsed.sessionId)
			});

			return mapReadSessionPublicationReadinessResult(result);
		},
		readSessionCorrectionDraftReadiness: async (input) => {
			const parsed = parseSessionInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.readSessionCorrectionDraftReadiness({
				person,
				campaignId: campaignId(parsed.campaignId),
				sessionId: campaignSessionId(parsed.sessionId)
			});

			return mapReadSessionCorrectionDraftReadinessResult(result);
		},
		readSessionCorrectedPublicationReadiness: async (input) => {
			const parsed = parseSessionInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.readSessionCorrectedPublicationReadiness({
				person,
				campaignId: campaignId(parsed.campaignId),
				sessionId: campaignSessionId(parsed.sessionId)
			});

			return mapReadSessionCorrectedPublicationReadinessResult(result);
		},
		saveCampaignLogDraftRevision: async (input) => {
			const parsed = parseCampaignLogDraftRevisionSaveInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.saveCampaignLogDraftRevision({
				person,
				campaignId: campaignId(parsed.campaignId),
				sessionId: campaignSessionId(parsed.sessionId),
				baseRevisionId: campaignLogDraftRevisionId(parsed.baseRevisionId),
				campaignLog: parsed.campaignLog
			});

			return mapSaveCampaignLogDraftRevisionResult(result);
		},
		publishSessionRecord: async (input) => {
			const parsed = parsePublishSessionRecordInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.publishSessionRecord({
				person,
				campaignId: campaignId(parsed.campaignId),
				sessionId: campaignSessionId(parsed.sessionId),
				sourceDraftRevisionId: campaignLogDraftRevisionId(parsed.sourceDraftRevisionId)
			});

			return mapPublishSessionRecordResult(result);
		},
		publishCorrectedSessionRecord: async (input) => {
			const parsed = parsePublishCorrectedSessionRecordInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.publishCorrectedSessionRecord({
				person,
				campaignId: campaignId(parsed.campaignId),
				sessionId: campaignSessionId(parsed.sessionId),
				sourceCorrectionDraftRevisionId: campaignLogDraftRevisionId(
					parsed.sourceCorrectionDraftRevisionId
				),
				sourcePublishedRecordId: publishedSessionRecordId(parsed.sourcePublishedRecordId)
			});

			return mapPublishCorrectedSessionRecordResult(result);
		},
		readSessionRecordVersionHistory: async (input) => {
			const parsed = parseSessionInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.readSessionRecordVersionHistory({
				person,
				campaignId: campaignId(parsed.campaignId),
				sessionId: campaignSessionId(parsed.sessionId)
			});

			return mapReadSessionRecordVersionHistoryResult(result);
		},
		readUnpublishedSessionDeletionReadiness: async (input) => {
			const parsed = parseSessionInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.readUnpublishedSessionDeletionReadiness({
				person,
				campaignId: campaignId(parsed.campaignId),
				sessionId: campaignSessionId(parsed.sessionId)
			});

			return mapReadUnpublishedSessionDeletionReadinessResult(result);
		},
		deleteUnpublishedSessionDraft: async (input) => {
			const parsed = parseSessionInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.deleteUnpublishedSessionDraft({
				person,
				campaignId: campaignId(parsed.campaignId),
				sessionId: campaignSessionId(parsed.sessionId)
			});

			return mapDeleteUnpublishedSessionDraftResult(result);
		},
		startSessionCorrectionDraft: async (input) => {
			const parsed = parseStartSessionCorrectionDraftInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.startSessionCorrectionDraft({
				person,
				campaignId: campaignId(parsed.campaignId),
				sessionId: campaignSessionId(parsed.sessionId),
				sourcePublishedRecordId: publishedSessionRecordId(parsed.sourcePublishedRecordId)
			});

			return mapStartSessionCorrectionDraftResult(result);
		},
		correctDraftTranscriptText: async (input) => {
			const parsed = parseTranscriptCorrectionInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.correctDraftTranscriptText({
				person,
				campaignId: campaignId(parsed.campaignId),
				sessionId: campaignSessionId(parsed.sessionId),
				correctedSegments: parsed.correctedSegments
			});

			return mapCorrectDraftTranscriptTextResult(result);
		},
		mapDraftTranscriptSpeakerLabels: async (input) => {
			const parsed = parseSpeakerLabelMappingInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await dependencies.campaignRecord.mapDraftTranscriptSpeakerLabels({
				person,
				campaignId: campaignId(parsed.campaignId),
				sessionId: campaignSessionId(parsed.sessionId),
				mappings: parsed.mappings
			});

			return mapDraftTranscriptSpeakerLabelsResult(result);
		}
	};
}

function parsePublishSessionRecordInput(input: unknown): {
	campaignId: string;
	sessionId: string;
	sourceDraftRevisionId: string;
} | null {
	const session = parseSessionInput(input);
	if (session === null || !isPlainRecord(input)) {
		return null;
	}

	const sourceDraftRevisionId = nonEmptyString(input.sourceDraftRevisionId);
	return sourceDraftRevisionId === null ? null : { ...session, sourceDraftRevisionId };
}

function parsePublishCorrectedSessionRecordInput(input: unknown): {
	campaignId: string;
	sessionId: string;
	sourceCorrectionDraftRevisionId: string;
	sourcePublishedRecordId: string;
} | null {
	const session = parseSessionInput(input);
	if (session === null || !isPlainRecord(input)) {
		return null;
	}

	const sourceCorrectionDraftRevisionId = nonEmptyString(input.sourceCorrectionDraftRevisionId);
	const sourcePublishedRecordId = nonEmptyString(input.sourcePublishedRecordId);
	return sourceCorrectionDraftRevisionId === null || sourcePublishedRecordId === null
		? null
		: { ...session, sourceCorrectionDraftRevisionId, sourcePublishedRecordId };
}

function parseStartSessionCorrectionDraftInput(input: unknown): {
	campaignId: string;
	sessionId: string;
	sourcePublishedRecordId: string;
} | null {
	const session = parseSessionInput(input);
	if (session === null || !isPlainRecord(input)) {
		return null;
	}

	const sourcePublishedRecordId = nonEmptyString(input.sourcePublishedRecordId);
	return sourcePublishedRecordId === null ? null : { ...session, sourcePublishedRecordId };
}

function parseTitleInput(input: unknown): { title: string } | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const title = nonEmptyString(input.title);
	return title === null ? null : { title };
}

function parseCampaignSessionStartInput(input: unknown): {
	campaignId: string;
	title: string;
} | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const campaignIdValue = nonEmptyString(input.campaignId);
	const title = nonEmptyString(input.title);

	return campaignIdValue === null || title === null
		? null
		: {
				campaignId: campaignIdValue,
				title
			};
}

function parseCampaignInput(input: unknown): { campaignId: string } | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const campaignIdValue = nonEmptyString(input.campaignId);
	return campaignIdValue === null ? null : { campaignId: campaignIdValue };
}

function parseSessionInput(input: unknown): { campaignId: string; sessionId: string } | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const campaignIdValue = nonEmptyString(input.campaignId);
	const sessionIdValue = nonEmptyString(input.sessionId);

	return campaignIdValue === null || sessionIdValue === null
		? null
		: {
				campaignId: campaignIdValue,
				sessionId: sessionIdValue
			};
}

function parseTranscriptSearchInput(
	input: unknown
): { campaignId: string; sessionId: string; term: string } | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const campaignIdValue = nonEmptyString(input.campaignId);
	const sessionIdValue = nonEmptyString(input.sessionId);
	const termValue = nonEmptyString(input.term);

	return campaignIdValue === null || sessionIdValue === null || termValue === null
		? null
		: {
				campaignId: campaignIdValue,
				sessionId: sessionIdValue,
				term: termValue
			};
}

function parseCampaignLogDraftRevisionSaveInput(input: unknown): {
	campaignId: string;
	sessionId: string;
	baseRevisionId: string;
	campaignLog: StructuredDraftCampaignLog;
} | null {
	const session = parseSessionInput(input);
	if (session === null || !isPlainRecord(input)) {
		return null;
	}

	const baseRevisionId = nonEmptyString(input.baseRevisionId);
	const campaignLog = parseStructuredDraftCampaignLog(input.campaignLog);

	return baseRevisionId === null || campaignLog === null
		? null
		: {
				...session,
				baseRevisionId,
				campaignLog
			};
}

function parseStructuredDraftCampaignLog(input: unknown): StructuredDraftCampaignLog | null {
	if (!isPlainRecord(input) || input.schemaVersion !== 'campaign_log.v1') {
		return null;
	}

	const language = nonEmptyString(input.language);
	const title = optionalNonEmptyString(input.title);
	const updatedAt = optionalNonEmptyString(input.updatedAt);
	const sourceTranscriptReferenceId = optionalNonEmptyString(input.sourceTranscriptReferenceId);
	const sections = parseDraftCampaignLogSections(input.sections);
	const uncertainties = parseDraftCampaignLogUncertainties(input.uncertainties);

	if (
		language === null ||
		title === null ||
		updatedAt === null ||
		sourceTranscriptReferenceId === null ||
		sections === null ||
		uncertainties === null ||
		(input.isOfficial !== undefined && input.isOfficial !== false)
	) {
		return null;
	}

	return {
		...(title === undefined ? {} : { title }),
		content: sections.recap.description,
		...(updatedAt === undefined ? {} : { updatedAt }),
		schemaVersion: 'campaign_log.v1',
		language,
		...(sourceTranscriptReferenceId === undefined ? {} : { sourceTranscriptReferenceId }),
		isOfficial: false,
		sections,
		uncertainties
	};
}

function parseDraftCampaignLogSections(input: unknown): DraftCampaignLogSections | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const recap = parseDraftCampaignLogRecap(input.recap);
	const keyEvents = parseDraftCampaignLogSectionItems(input.keyEvents);
	const npcsEncountered = parseDraftCampaignLogSectionItems(input.npcsEncountered);
	const locationsVisited = parseDraftCampaignLogSectionItems(input.locationsVisited);
	const questUpdates = parseDraftCampaignLogSectionItems(input.questUpdates);
	const lootRewards = parseDraftCampaignLogSectionItems(input.lootRewards);
	const characterMoments = parseDraftCampaignLogSectionItems(input.characterMoments);
	const unresolvedQuestions = parseDraftCampaignLogSectionItems(input.unresolvedQuestions);
	const nextSessionHooks = parseDraftCampaignLogSectionItems(input.nextSessionHooks);

	if (
		recap === null ||
		keyEvents === null ||
		npcsEncountered === null ||
		locationsVisited === null ||
		questUpdates === null ||
		lootRewards === null ||
		characterMoments === null ||
		unresolvedQuestions === null ||
		nextSessionHooks === null
	) {
		return null;
	}

	return {
		recap,
		keyEvents,
		npcsEncountered,
		locationsVisited,
		questUpdates,
		lootRewards,
		characterMoments,
		unresolvedQuestions,
		nextSessionHooks
	};
}

function parseDraftCampaignLogRecap(input: unknown): DraftCampaignLogRecap | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const title = optionalNonEmptyString(input.title);
	const description = nonEmptyString(input.description);
	const confidence = optionalConfidence(input.confidence);
	const sourceReferences = parseOptionalDraftCampaignLogSourceReferences(input.sourceReferences);

	if (title === null || description === null || confidence === null || sourceReferences === null) {
		return null;
	}

	return {
		...(title === undefined ? {} : { title }),
		description,
		...(confidence === undefined ? {} : { confidence }),
		...(sourceReferences === undefined ? {} : { sourceReferences })
	};
}

function parseDraftCampaignLogSectionItems(
	input: unknown
): readonly DraftCampaignLogSectionItem[] | null {
	if (!Array.isArray(input)) {
		return null;
	}

	const items: DraftCampaignLogSectionItem[] = [];
	for (const item of input) {
		const parsed = parseDraftCampaignLogSectionItem(item);
		if (parsed === null) {
			return null;
		}
		items.push(parsed);
	}

	return items;
}

function parseDraftCampaignLogSectionItem(input: unknown): DraftCampaignLogSectionItem | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const title = optionalNonEmptyString(input.title);
	const name = optionalNonEmptyString(input.name);
	const description = nonEmptyString(input.description);
	const involvedNames = parseOptionalStringArray(input.involvedNames);
	const confidence = optionalConfidence(input.confidence);
	const sourceReferences = parseOptionalDraftCampaignLogSourceReferences(input.sourceReferences);

	if (
		title === null ||
		name === null ||
		description === null ||
		involvedNames === null ||
		confidence === null ||
		sourceReferences === null
	) {
		return null;
	}

	return {
		...(title === undefined ? {} : { title }),
		...(name === undefined ? {} : { name }),
		description,
		...(involvedNames === undefined ? {} : { involvedNames }),
		...(confidence === undefined ? {} : { confidence }),
		...(sourceReferences === undefined ? {} : { sourceReferences })
	};
}

function parseDraftCampaignLogUncertainties(
	input: unknown
): readonly DraftCampaignLogUncertainty[] | null {
	if (!Array.isArray(input)) {
		return null;
	}

	const uncertainties: DraftCampaignLogUncertainty[] = [];
	for (const uncertainty of input) {
		if (!isPlainRecord(uncertainty)) {
			return null;
		}

		const description = nonEmptyString(uncertainty.description);
		const confidence = optionalConfidence(uncertainty.confidence);
		const sourceReferences = parseOptionalDraftCampaignLogSourceReferences(
			uncertainty.sourceReferences
		);

		if (description === null || confidence === null || sourceReferences === null) {
			return null;
		}

		uncertainties.push({
			description,
			...(confidence === undefined ? {} : { confidence }),
			...(sourceReferences === undefined ? {} : { sourceReferences })
		});
	}

	return uncertainties;
}

function parseOptionalDraftCampaignLogSourceReferences(
	input: unknown
): readonly DraftCampaignLogSourceReference[] | undefined | null {
	if (input === undefined) {
		return undefined;
	}

	if (!Array.isArray(input)) {
		return null;
	}

	const references: DraftCampaignLogSourceReference[] = [];
	for (const reference of input) {
		const parsed = parseDraftCampaignLogSourceReference(reference);
		if (parsed === null) {
			return null;
		}
		references.push(parsed);
	}

	return references;
}

function parseDraftCampaignLogSourceReference(
	input: unknown
): DraftCampaignLogSourceReference | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const transcriptSegmentId = optionalNonEmptyString(input.transcriptSegmentId);
	if (transcriptSegmentId === null) {
		return null;
	}

	if (
		(input.startOffsetSeconds !== undefined && typeof input.startOffsetSeconds !== 'number') ||
		(input.endOffsetSeconds !== undefined && typeof input.endOffsetSeconds !== 'number')
	) {
		return null;
	}

	return {
		...(transcriptSegmentId === undefined ? {} : { transcriptSegmentId }),
		...(input.startOffsetSeconds === undefined
			? {}
			: { startOffsetSeconds: input.startOffsetSeconds }),
		...(input.endOffsetSeconds === undefined ? {} : { endOffsetSeconds: input.endOffsetSeconds })
	};
}

function parseTranscriptCorrectionInput(input: unknown): {
	campaignId: string;
	sessionId: string;
	correctedSegments: { text: string }[];
} | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const campaignIdValue = nonEmptyString(input.campaignId);
	const sessionIdValue = nonEmptyString(input.sessionId);
	const correctedSegmentsValue = input.correctedSegments;

	if (
		campaignIdValue === null ||
		sessionIdValue === null ||
		!Array.isArray(correctedSegmentsValue) ||
		correctedSegmentsValue.length === 0
	) {
		return null;
	}

	const correctedSegments: { text: string }[] = [];
	for (const segment of correctedSegmentsValue) {
		if (!isPlainRecord(segment)) {
			return null;
		}

		const text = nonEmptyString(segment.text);
		if (text === null) {
			return null;
		}

		correctedSegments.push({ text });
	}

	return {
		campaignId: campaignIdValue,
		sessionId: sessionIdValue,
		correctedSegments
	};
}

function parseSpeakerLabelMappingInput(input: unknown): {
	campaignId: string;
	sessionId: string;
	mappings: RemoteDraftTranscriptSpeakerLabelMapping[];
} | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const campaignIdValue = nonEmptyString(input.campaignId);
	const sessionIdValue = nonEmptyString(input.sessionId);
	const mappingsValue = input.mappings;

	if (
		campaignIdValue === null ||
		sessionIdValue === null ||
		!Array.isArray(mappingsValue) ||
		mappingsValue.length === 0
	) {
		return null;
	}

	const mappings: RemoteDraftTranscriptSpeakerLabelMapping[] = [];
	for (const mapping of mappingsValue) {
		if (!isPlainRecord(mapping)) {
			return null;
		}

		const currentLabel = parseSpeakerLabelInput(mapping.currentLabel);
		const mappedLabel = nonEmptyString(mapping.mappedLabel);
		if (currentLabel === null || mappedLabel === null) {
			return null;
		}

		mappings.push({
			currentLabel,
			mappedLabel
		});
	}

	return {
		campaignId: campaignIdValue,
		sessionId: sessionIdValue,
		mappings
	};
}

function parseSpeakerLabelInput(
	input: unknown
): RemoteDraftTranscriptSpeakerLabelMapping['currentLabel'] | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const label = nonEmptyString(input.label);
	if ((input.kind !== 'named' && input.kind !== 'placeholder') || label === null) {
		return null;
	}

	return {
		kind: input.kind,
		label
	};
}

function callerToPerson(caller: AuthenticatedCaller | null) {
	if (caller === null) {
		return null;
	}

	try {
		return authenticatedPerson(authenticatedPersonId(caller.personId));
	} catch (error) {
		if (error instanceof InvalidCampaignRecordValueError) {
			return null;
		}

		throw error;
	}
}

function mapCreateCampaignResult(result: CreateCampaignResult): CreateCampaignRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			campaign: mapVisibleCampaign(result.campaign)
		};
	}

	if (result.reason === 'invalid_campaign_title') {
		return invalidInput();
	}

	return accessDenied(result);
}

function mapCreateCampaignSessionResult(
	result: CreateCampaignSessionResult
): CreateCampaignSessionRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			session: {
				campaignId: String(result.session.campaignId),
				sessionId: String(result.session.sessionId),
				title: result.session.title
			}
		};
	}

	switch (result.reason) {
		case 'invalid_campaign_session_title':
			return invalidInput();
		case 'not_found':
			return {
				ok: false,
				code: 'SESSION_NOT_FOUND'
			};
		case 'access_denied':
			return accessDenied(result);
	}
}

function mapOpenCampaignSessionResult(
	result: OpenCampaignSessionResult
): OpenCampaignSessionRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			session: mapSession(result.session)
		};
	}

	if (result.reason === 'not_found') {
		return {
			ok: false,
			code: 'SESSION_NOT_FOUND'
		};
	}

	return accessDenied(result);
}

function mapSearchDraftTranscriptResult(
	result: SearchDraftTranscriptResult
): SearchDraftTranscriptRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			search: mapDraftTranscriptSearch(result.search)
		};
	}

	switch (result.reason) {
		case 'access_denied':
			return accessDenied(result);
		case 'not_found':
			return {
				ok: false,
				code: 'SESSION_NOT_FOUND'
			};
		case 'invalid_search_term':
			return invalidInput();
		case 'draft_transcript_unavailable':
			return {
				ok: false,
				code: 'DRAFT_TRANSCRIPT_UNAVAILABLE'
			};
	}
}

function mapReadLatestCampaignLogDraftRevisionResult(
	result: ReadLatestCampaignLogDraftRevisionResult
): ReadLatestCampaignLogDraftRevisionRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			draftRevision: mapCampaignLogDraftRevision(result.draftRevision),
			revisionHistory: result.revisionHistory.map(mapCampaignLogDraftRevisionMetadata)
		};
	}

	switch (result.reason) {
		case 'access_denied':
			return accessDenied(result);
		case 'not_found':
			return {
				ok: false,
				code: 'SESSION_NOT_FOUND'
			};
		case 'draft_campaign_log_unavailable':
			return {
				ok: false,
				code: 'DRAFT_CAMPAIGN_LOG_UNAVAILABLE'
			};
	}
}

function mapReadSessionPublicationReadinessResult(
	result: ReadSessionPublicationReadinessResult
): ReadSessionPublicationReadinessRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			readiness: mapSessionPublicationReadiness(result.readiness)
		};
	}

	switch (result.reason) {
		case 'access_denied':
			return accessDenied(result);
		case 'not_found':
			return {
				ok: false,
				code: 'SESSION_NOT_FOUND'
			};
		case 'draft_campaign_log_unavailable':
			return {
				ok: false,
				code: 'DRAFT_CAMPAIGN_LOG_UNAVAILABLE'
			};
		case 'supporting_transcript_unavailable':
			return {
				ok: false,
				code: 'SUPPORTING_TRANSCRIPT_UNAVAILABLE'
			};
	}
}

function mapReadSessionCorrectionDraftReadinessResult(
	result: ReadSessionCorrectionDraftReadinessResult
): ReadSessionCorrectionDraftReadinessRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			readiness: mapSessionCorrectionDraftReadiness(result.readiness)
		};
	}

	switch (result.reason) {
		case 'access_denied':
			return accessDenied(result);
		case 'not_found':
			return {
				ok: false,
				code: 'SESSION_NOT_FOUND'
			};
		case 'no_published_session_record':
			return {
				ok: false,
				code: 'NO_PUBLISHED_SESSION_RECORD'
			};
		case 'source_snapshot_unavailable':
			return {
				ok: false,
				code: 'SOURCE_SNAPSHOT_UNAVAILABLE'
			};
	}
}

function mapReadSessionCorrectedPublicationReadinessResult(
	result: ReadSessionCorrectedPublicationReadinessResult
): ReadSessionCorrectedPublicationReadinessRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			readiness: mapSessionCorrectedPublicationReadiness(result.readiness)
		};
	}

	switch (result.reason) {
		case 'access_denied':
			return accessDenied(result);
		case 'not_found':
			return {
				ok: false,
				code: 'SESSION_NOT_FOUND'
			};
		case 'no_active_correction_draft':
			return {
				ok: false,
				code: 'NO_ACTIVE_CORRECTION_DRAFT'
			};
		case 'source_snapshot_unavailable':
			return {
				ok: false,
				code: 'SOURCE_SNAPSHOT_UNAVAILABLE'
			};
	}
}

function mapSaveCampaignLogDraftRevisionResult(
	result: SaveCampaignLogDraftRevisionResult
): SaveCampaignLogDraftRevisionRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			draftRevision: mapCampaignLogDraftRevision(result.draftRevision),
			revisionHistory: result.revisionHistory.map(mapCampaignLogDraftRevisionMetadata)
		};
	}

	switch (result.reason) {
		case 'access_denied':
			return accessDenied(result);
		case 'not_found':
			return {
				ok: false,
				code: 'SESSION_NOT_FOUND'
			};
		case 'invalid_campaign_log_draft_revision':
			return invalidInput();
		case 'draft_campaign_log_unavailable':
			return {
				ok: false,
				code: 'DRAFT_CAMPAIGN_LOG_UNAVAILABLE'
			};
		case 'stale_draft_revision':
			return {
				ok: false,
				code: 'STALE_DRAFT_REVISION',
				latestRevision: mapCampaignLogDraftRevisionMetadata(result.latestRevision)
			};
	}
}

function mapPublishSessionRecordResult(
	result: PublishSessionRecordResult
): PublishSessionRecordRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			record: mapPublishedSessionRecordVersion(result.record)
		};
	}

	switch (result.reason) {
		case 'access_denied':
			return accessDenied(result);
		case 'not_found':
			return {
				ok: false,
				code: 'SESSION_NOT_FOUND'
			};
		case 'invalid_publication_source':
			return invalidInput();
		case 'draft_campaign_log_unavailable':
			return {
				ok: false,
				code: 'DRAFT_CAMPAIGN_LOG_UNAVAILABLE'
			};
		case 'supporting_transcript_unavailable':
			return {
				ok: false,
				code: 'SUPPORTING_TRANSCRIPT_UNAVAILABLE'
			};
		case 'source_draft_changed':
			return {
				ok: false,
				code: 'SOURCE_DRAFT_CHANGED',
				latestDraftRevision: mapCampaignLogDraftRevisionMetadata(result.latestDraftRevision)
			};
	}
}

function mapPublishCorrectedSessionRecordResult(
	result: PublishCorrectedSessionRecordResult
): PublishCorrectedSessionRecordRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			record: mapCorrectedPublishedSessionRecordVersion(result.record)
		};
	}

	switch (result.reason) {
		case 'access_denied':
			return accessDenied(result);
		case 'not_found':
			return {
				ok: false,
				code: 'SESSION_NOT_FOUND'
			};
		case 'invalid_corrected_publication_source':
			return invalidInput();
		case 'no_active_correction_draft':
			return {
				ok: false,
				code: 'NO_ACTIVE_CORRECTION_DRAFT'
			};
		case 'source_snapshot_unavailable':
			return {
				ok: false,
				code: 'SOURCE_SNAPSHOT_UNAVAILABLE'
			};
		case 'source_correction_draft_changed':
			return {
				ok: false,
				code: 'SOURCE_CORRECTION_DRAFT_CHANGED',
				latestCorrectionDraftRevision: mapCampaignLogDraftRevisionMetadata(
					result.latestCorrectionDraftRevision
				)
			};
		case 'source_published_record_changed':
			return {
				ok: false,
				code: 'SOURCE_PUBLISHED_RECORD_CHANGED',
				latestOfficialRecord: mapOfficialPublishedRecord(result.latestOfficialRecord)
			};
	}
}

function mapReadSessionRecordVersionHistoryResult(
	result: ReadSessionRecordVersionHistoryResult
): ReadSessionRecordVersionHistoryRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			history: mapSessionRecordVersionHistory(result.history)
		};
	}

	switch (result.reason) {
		case 'access_denied':
			return accessDenied(result);
		case 'not_found':
			return {
				ok: false,
				code: 'SESSION_NOT_FOUND'
			};
	}
}

function mapReadUnpublishedSessionDeletionReadinessResult(
	result: ReadUnpublishedSessionDeletionReadinessResult
): ReadUnpublishedSessionDeletionReadinessRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			readiness: mapUnpublishedSessionDeletionReadiness(result.readiness)
		};
	}

	return mapUnpublishedSessionDeletionFailure(result);
}

function mapDeleteUnpublishedSessionDraftResult(
	result: DeleteUnpublishedSessionDraftResult
): DeleteUnpublishedSessionDraftRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			deletion: mapUnpublishedSessionDeletion(result.deletion)
		};
	}

	if (result.reason === 'invalid_unpublished_session_deletion') {
		return invalidInput();
	}

	return mapUnpublishedSessionDeletionFailure(result);
}

function mapUnpublishedSessionDeletionFailure(
	result: Exclude<
		ReadUnpublishedSessionDeletionReadinessResult | DeleteUnpublishedSessionDraftResult,
		{ ok: true } | { reason: 'invalid_unpublished_session_deletion' }
	>
):
	| CampaignRecordRemoteAccessDenied
	| CampaignRecordRemoteSessionNotFound
	| CampaignRecordRemotePublishedRecordDeletionDeferred
	| CampaignRecordRemoteActiveProcessingDeletionUnavailable
	| CampaignRecordRemoteSessionAlreadyDeleted
	| CampaignRecordRemoteUnpublishedSessionDeletionUnavailable {
	switch (result.reason) {
		case 'access_denied':
			return accessDenied(result);
		case 'not_found':
			return {
				ok: false,
				code: 'SESSION_NOT_FOUND'
			};
		case 'published_record_deletion_deferred':
			return {
				ok: false,
				code: 'PUBLISHED_RECORD_DELETION_DEFERRED'
			};
		case 'active_processing_deletion_unavailable':
			return {
				ok: false,
				code: 'ACTIVE_PROCESSING_DELETION_UNAVAILABLE'
			};
		case 'session_already_deleted':
			return {
				ok: false,
				code: 'SESSION_ALREADY_DELETED'
			};
		case 'unpublished_session_deletion_unavailable':
			return {
				ok: false,
				code: 'UNPUBLISHED_SESSION_DELETION_UNAVAILABLE'
			};
	}
}

function mapStartSessionCorrectionDraftResult(
	result: StartSessionCorrectionDraftResult
): StartSessionCorrectionDraftRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			status: result.status,
			correctionDraft: mapSessionCorrectionDraft(result.correctionDraft)
		};
	}

	switch (result.reason) {
		case 'access_denied':
			return accessDenied(result);
		case 'not_found':
			return {
				ok: false,
				code: 'SESSION_NOT_FOUND'
			};
		case 'invalid_correction_source':
			return invalidInput();
		case 'no_published_session_record':
			return {
				ok: false,
				code: 'NO_PUBLISHED_SESSION_RECORD'
			};
		case 'source_snapshot_unavailable':
			return {
				ok: false,
				code: 'SOURCE_SNAPSHOT_UNAVAILABLE'
			};
		case 'source_published_record_changed':
			return {
				ok: false,
				code: 'SOURCE_PUBLISHED_RECORD_CHANGED',
				latestOfficialRecord: mapOfficialPublishedRecord(result.latestOfficialRecord)
			};
	}
}

function mapCorrectDraftTranscriptTextResult(
	result: CorrectDraftTranscriptTextResult
): CorrectDraftTranscriptTextRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			transcript: mapDraftTranscript(result.transcript)
		};
	}

	switch (result.reason) {
		case 'access_denied':
			return accessDenied(result);
		case 'not_found':
			return {
				ok: false,
				code: 'SESSION_NOT_FOUND'
			};
		case 'invalid_transcript_correction':
			return invalidInput();
		case 'draft_transcript_unavailable':
			return {
				ok: false,
				code: 'DRAFT_TRANSCRIPT_UNAVAILABLE'
			};
	}
}

function mapDraftTranscriptSpeakerLabelsResult(
	result: MapDraftTranscriptSpeakerLabelsResult
): MapDraftTranscriptSpeakerLabelsRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			transcript: mapDraftTranscript(result.transcript)
		};
	}

	switch (result.reason) {
		case 'access_denied':
			return accessDenied(result);
		case 'not_found':
			return {
				ok: false,
				code: 'SESSION_NOT_FOUND'
			};
		case 'invalid_speaker_label_mapping':
			return invalidInput();
		case 'draft_transcript_unavailable':
			return {
				ok: false,
				code: 'DRAFT_TRANSCRIPT_UNAVAILABLE'
			};
	}
}

function mapSessionPublicationReadiness(
	readiness: SessionPublicationReadinessView
): RemoteSessionPublicationReadiness {
	return {
		campaignId: String(readiness.campaignId),
		sessionId: String(readiness.sessionId),
		latestDraftRevision: mapCampaignLogDraftRevisionMetadata(readiness.latestDraftRevision),
		latestOfficialRecord:
			readiness.latestOfficialRecord === null
				? null
				: mapOfficialPublishedRecord(readiness.latestOfficialRecord),
		nextVersionNumber: Number(readiness.nextVersionNumber),
		supportingTranscriptSnapshotReferenceId: readiness.supportingTranscriptSnapshotReferenceId
	};
}

function mapSessionCorrectionDraftReadiness(
	readiness: SessionCorrectionDraftReadinessView
): RemoteSessionCorrectionDraftReadiness {
	return {
		status: readiness.status,
		campaignId: String(readiness.campaignId),
		sessionId: String(readiness.sessionId),
		latestOfficialRecord: mapPublishedSessionRecordVersion(readiness.latestOfficialRecord),
		supportingTranscriptSnapshotReferenceId: readiness.supportingTranscriptSnapshotReferenceId,
		...(readiness.correctionDraft === undefined
			? {}
			: { correctionDraft: mapSessionCorrectionDraft(readiness.correctionDraft) })
	};
}

function mapSessionCorrectedPublicationReadiness(
	readiness: SessionCorrectedPublicationReadinessView
): RemoteSessionCorrectedPublicationReadiness {
	return {
		campaignId: String(readiness.campaignId),
		sessionId: String(readiness.sessionId),
		correctionDraft: mapSessionCorrectionDraft(readiness.correctionDraft),
		latestOfficialRecord: mapPublishedSessionRecordVersion(readiness.latestOfficialRecord),
		nextVersionNumber: Number(readiness.nextVersionNumber),
		supportingTranscriptSnapshotReferenceId: readiness.supportingTranscriptSnapshotReferenceId
	};
}

function mapUnpublishedSessionDeletionReadiness(
	readiness: SessionUnpublishedDraftDeletionReadinessView
): RemoteUnpublishedSessionDeletionReadiness {
	return {
		campaignId: String(readiness.campaignId),
		sessionId: String(readiness.sessionId),
		title: readiness.title,
		productAccessibleMaterials: [...readiness.productAccessibleMaterials],
		...(readiness.activeProcessing === undefined
			? {}
			: { activeProcessing: { activeStep: readiness.activeProcessing.activeStep } })
	};
}

function mapUnpublishedSessionDeletion(
	deletion: UnpublishedSessionDeletionView
): RemoteUnpublishedSessionDeletion {
	return {
		campaignId: String(deletion.campaignId),
		sessionId: String(deletion.sessionId),
		deletedAt: deletion.deletedAt,
		deletedBy: String(deletion.deletedBy),
		...(deletion.abandonedProcessing === undefined
			? {}
			: { abandonedProcessing: { activeStep: deletion.abandonedProcessing.activeStep } })
	};
}

function mapSessionCorrectionDraft(
	correctionDraft: SessionCorrectionDraftView
): RemoteSessionCorrectionDraft {
	return {
		status: correctionDraft.status,
		campaignId: String(correctionDraft.campaignId),
		sessionId: String(correctionDraft.sessionId),
		sourceOfficialRecord: mapPublishedSessionRecordVersion(correctionDraft.sourceOfficialRecord),
		supportingTranscriptSnapshotReferenceId:
			correctionDraft.supportingTranscriptSnapshotReferenceId,
		draftRevision: mapCampaignLogDraftRevision(correctionDraft.draftRevision)
	};
}

function mapSessionRecordVersionHistory(
	history: SessionRecordVersionHistoryView
): RemoteSessionRecordVersionHistory {
	return {
		campaignId: String(history.campaignId),
		sessionId: String(history.sessionId),
		versions: history.versions.map(mapSessionRecordVersionHistoryEntry)
	};
}

function mapSessionRecordVersionHistoryEntry(
	version: SessionRecordVersionHistoryEntryView
): RemoteSessionRecordVersionHistoryEntry {
	const mapped = isCorrectedPublishedSessionRecordVersion(version)
		? mapCorrectedPublishedSessionRecordVersion(version)
		: mapPublishedSessionRecordVersion(version);

	return {
		...mapped,
		current: version.current
	};
}

function isCorrectedPublishedSessionRecordVersion(
	record: PublishedSessionRecordVersionView | CorrectedPublishedSessionRecordVersionView
): record is CorrectedPublishedSessionRecordVersionView {
	return 'correctionSource' in record;
}

function mapSession(session: CampaignSessionView): RemoteCampaignSessionView {
	return {
		campaignId: String(session.campaignId),
		sessionId: String(session.sessionId),
		title: session.title,
		materials: session.materials.map(mapMaterial),
		processingStatus:
			session.processingStatus === null ? null : mapProcessingStatus(session.processingStatus),
		processingActivation: mapProcessingActivation(session.processingActivation)
	};
}

function mapVisibleCampaign(campaign: VisibleCampaignView): RemoteVisibleCampaignView {
	return {
		campaignId: String(campaign.campaignId),
		title: campaign.title
	};
}

function mapVisibleSession(session: VisibleCampaignSessionView): RemoteVisibleCampaignSessionView {
	return {
		campaignId: String(session.campaignId),
		sessionId: String(session.sessionId),
		title: session.title,
		latestPublishedRecord:
			session.latestPublishedRecord === null
				? null
				: mapOfficialPublishedRecord(session.latestPublishedRecord),
		processingStatus:
			session.processingStatus === null ? null : mapProcessingStatus(session.processingStatus),
		processingActivation: mapProcessingActivation(session.processingActivation)
	};
}

function mapProcessingActivation(
	activation: CampaignSessionProcessingActivationView | null
): RemoteCampaignSessionProcessingActivation | null {
	return activation === null ? null : { ...activation };
}

function mapProcessingStatus(
	status: CampaignSessionProcessingStatusView
): RemoteCampaignSessionProcessingStatus {
	return {
		status: status.status,
		label: status.label,
		failedStep: status.failedStep,
		failedStepLabel: status.failedStepLabel,
		attention: status.attention,
		updatedAt: status.updatedAt
	};
}

function mapMaterial(material: CampaignSessionMaterialView): RemoteCampaignSessionMaterial {
	switch (material.materialType) {
		case 'raw_audio':
			return {
				materialType: 'raw_audio',
				rawAudio: { ...material.rawAudio }
			};
		case 'draft_transcript':
			return {
				materialType: 'draft_transcript',
				transcript: mapDraftTranscript(material.transcript)
			};
		case 'draft_campaign_log':
			return {
				materialType: 'draft_campaign_log',
				campaignLog: mapDraftCampaignLog(material.campaignLog)
			};
		case 'published_session_record':
			return {
				materialType: 'published_session_record',
				publishedRecord: {
					...mapOfficialPublishedRecord(material.publishedRecord),
					body: material.publishedRecord.body
				}
			};
	}
}

function mapCampaignLogDraftRevision(
	revision: CampaignLogDraftRevisionView
): RemoteCampaignLogDraftRevision {
	return {
		...mapCampaignLogDraftRevisionMetadata(revision),
		campaignLog: mapDraftCampaignLog(revision.campaignLog)
	};
}

function mapCampaignLogDraftRevisionMetadata(
	revision: CampaignLogDraftRevisionMetadataView
): RemoteCampaignLogDraftRevisionMetadata {
	return {
		campaignId: String(revision.campaignId),
		sessionId: String(revision.sessionId),
		revisionId: String(revision.revisionId),
		origin: revision.origin,
		createdAt: revision.createdAt,
		createdBy: revision.createdBy === undefined ? undefined : String(revision.createdBy)
	};
}

function mapDraftCampaignLog(
	campaignLog: Extract<
		CampaignSessionMaterialView,
		{ materialType: 'draft_campaign_log' }
	>['campaignLog']
): RemoteDraftCampaignLog {
	const remote: RemoteDraftCampaignLog = {
		content: campaignLog.content
	};

	if (campaignLog.title !== undefined) {
		remote.title = campaignLog.title;
	}
	if (campaignLog.updatedAt !== undefined) {
		remote.updatedAt = campaignLog.updatedAt;
	}
	if (campaignLog.schemaVersion !== undefined) {
		remote.schemaVersion = campaignLog.schemaVersion;
	}
	if (campaignLog.language !== undefined) {
		remote.language = campaignLog.language;
	}
	if (campaignLog.sourceTranscriptReferenceId !== undefined) {
		remote.sourceTranscriptReferenceId = campaignLog.sourceTranscriptReferenceId;
	}
	if (campaignLog.isOfficial !== undefined) {
		remote.isOfficial = campaignLog.isOfficial;
	}
	if (campaignLog.sections !== undefined) {
		remote.sections = mapDraftCampaignLogSections(campaignLog.sections);
	}
	if (campaignLog.uncertainties !== undefined) {
		remote.uncertainties = campaignLog.uncertainties.map(mapDraftCampaignLogUncertainty);
	}

	return remote;
}

function mapDraftCampaignLogSections(
	sections: DraftCampaignLogSections
): RemoteDraftCampaignLogSections {
	return {
		recap: mapDraftCampaignLogRecap(sections.recap),
		keyEvents: sections.keyEvents.map(mapDraftCampaignLogSectionItem),
		npcsEncountered: sections.npcsEncountered.map(mapDraftCampaignLogSectionItem),
		locationsVisited: sections.locationsVisited.map(mapDraftCampaignLogSectionItem),
		questUpdates: sections.questUpdates.map(mapDraftCampaignLogSectionItem),
		lootRewards: sections.lootRewards.map(mapDraftCampaignLogSectionItem),
		characterMoments: sections.characterMoments.map(mapDraftCampaignLogSectionItem),
		unresolvedQuestions: sections.unresolvedQuestions.map(mapDraftCampaignLogSectionItem),
		nextSessionHooks: sections.nextSessionHooks.map(mapDraftCampaignLogSectionItem)
	};
}

function mapDraftCampaignLogRecap(recap: DraftCampaignLogRecap): RemoteDraftCampaignLogRecap {
	const remote: RemoteDraftCampaignLogRecap = {
		description: recap.description
	};

	if (recap.title !== undefined) {
		remote.title = recap.title;
	}
	if (recap.confidence !== undefined) {
		remote.confidence = recap.confidence;
	}
	if (recap.sourceReferences !== undefined) {
		remote.sourceReferences = recap.sourceReferences.map(mapDraftCampaignLogSourceReference);
	}

	return remote;
}

function mapDraftCampaignLogSectionItem(
	item: DraftCampaignLogSectionItem
): RemoteDraftCampaignLogSectionItem {
	const remote: RemoteDraftCampaignLogSectionItem = {
		description: item.description
	};

	if (item.title !== undefined) {
		remote.title = item.title;
	}
	if (item.name !== undefined) {
		remote.name = item.name;
	}
	if (item.involvedNames !== undefined) {
		remote.involvedNames = [...item.involvedNames];
	}
	if (item.confidence !== undefined) {
		remote.confidence = item.confidence;
	}
	if (item.sourceReferences !== undefined) {
		remote.sourceReferences = item.sourceReferences.map(mapDraftCampaignLogSourceReference);
	}

	return remote;
}

function mapDraftCampaignLogUncertainty(
	uncertainty: DraftCampaignLogUncertainty
): RemoteDraftCampaignLogUncertainty {
	const remote: RemoteDraftCampaignLogUncertainty = {
		description: uncertainty.description
	};

	if (uncertainty.confidence !== undefined) {
		remote.confidence = uncertainty.confidence;
	}
	if (uncertainty.sourceReferences !== undefined) {
		remote.sourceReferences = uncertainty.sourceReferences.map(mapDraftCampaignLogSourceReference);
	}

	return remote;
}

function mapDraftCampaignLogSourceReference(
	sourceReference: DraftCampaignLogSourceReference
): RemoteDraftCampaignLogSourceReference {
	const remote: RemoteDraftCampaignLogSourceReference = {};

	if (sourceReference.transcriptSegmentId !== undefined) {
		remote.transcriptSegmentId = sourceReference.transcriptSegmentId;
	}
	if (sourceReference.startOffsetSeconds !== undefined) {
		remote.startOffsetSeconds = sourceReference.startOffsetSeconds;
	}
	if (sourceReference.endOffsetSeconds !== undefined) {
		remote.endOffsetSeconds = sourceReference.endOffsetSeconds;
	}

	return remote;
}

function mapDraftTranscript(
	transcript: DraftTranscriptMaterialView['transcript']
): RemoteDraftTranscript {
	const remote: RemoteDraftTranscript = {
		content: transcript.content
	};

	if (transcript.language !== undefined) {
		remote.language = transcript.language;
	}
	if (transcript.updatedAt !== undefined) {
		remote.updatedAt = transcript.updatedAt;
	}
	if (transcript.sourceRawAudioReferenceId !== undefined) {
		remote.sourceRawAudioReferenceId = transcript.sourceRawAudioReferenceId;
	}
	if (transcript.speakerLabelState !== undefined) {
		remote.speakerLabelState = transcript.speakerLabelState;
	}
	if (transcript.segments !== undefined) {
		remote.segments = transcript.segments.map((segment) => ({
			text: segment.text,
			startOffsetSeconds: segment.startOffsetSeconds,
			endOffsetSeconds: segment.endOffsetSeconds,
			speakerLabel:
				segment.speakerLabel === undefined
					? undefined
					: {
							kind: segment.speakerLabel.kind,
							label: segment.speakerLabel.label
						}
		}));
	}

	return remote;
}

function mapDraftTranscriptSearch(search: DraftTranscriptSearchView): RemoteDraftTranscriptSearch {
	const remote: RemoteDraftTranscriptSearch = {
		term: search.term,
		matchCount: search.matchCount,
		matches: search.matches.map(mapDraftTranscriptSearchMatch)
	};

	if (search.language !== undefined) {
		remote.language = search.language;
	}
	if (search.updatedAt !== undefined) {
		remote.updatedAt = search.updatedAt;
	}
	if (search.speakerLabelState !== undefined) {
		remote.speakerLabelState = search.speakerLabelState;
	}

	return remote;
}

function mapDraftTranscriptSearchMatch(
	match: DraftTranscriptSearchMatchView
): RemoteDraftTranscriptSearchMatch {
	const remote: RemoteDraftTranscriptSearchMatch = {
		segmentIndex: match.segmentIndex,
		text: match.text
	};

	if (match.startOffsetSeconds !== undefined) {
		remote.startOffsetSeconds = match.startOffsetSeconds;
	}
	if (match.endOffsetSeconds !== undefined) {
		remote.endOffsetSeconds = match.endOffsetSeconds;
	}
	if (match.speakerLabel !== undefined) {
		remote.speakerLabel = {
			kind: match.speakerLabel.kind,
			label: match.speakerLabel.label
		};
	}

	return remote;
}

function mapOfficialPublishedRecord(
	record: OfficialPublishedSessionRecordSummaryView
): RemoteOfficialPublishedSessionRecordSummary {
	return {
		recordId: String(record.recordId),
		campaignId: String(record.campaignId),
		sessionId: String(record.sessionId),
		versionNumber: Number(record.versionNumber),
		title: record.title,
		publishedAt: record.publishedAt,
		isOfficial: true
	};
}

function mapPublishedSessionRecordVersion(
	record: PublishedSessionRecordVersionView
): RemotePublishedSessionRecordVersion {
	return {
		...mapOfficialPublishedRecord(record),
		body: record.body,
		publishedBy: String(record.publishedBy),
		sourceDraftRevisionId: String(record.sourceDraftRevisionId),
		supportingTranscriptSnapshotReferenceId: record.supportingTranscriptSnapshotReferenceId
	};
}

function mapCorrectedPublishedSessionRecordVersion(
	record: CorrectedPublishedSessionRecordVersionView
): RemoteCorrectedPublishedSessionRecordVersion {
	return {
		...mapPublishedSessionRecordVersion(record),
		correctionSource: {
			correctionDraftRevisionId: String(record.correctionSource.correctionDraftRevisionId),
			sourceOfficialRecord: mapOfficialPublishedRecord(record.correctionSource.sourceOfficialRecord)
		}
	};
}

function accessDenied(result: CampaignRecordAccessDeniedResult): CampaignRecordRemoteAccessDenied {
	return {
		ok: false,
		code: 'ACCESS_DENIED',
		accessReason: result.accessReason,
		denialBehavior: result.denialBehavior
	};
}

function invalidInput(): CampaignRecordRemoteInvalidInput {
	return {
		ok: false,
		code: 'INVALID_INPUT'
	};
}

function isPlainRecord(input: unknown): input is Record<string, unknown> {
	return input !== null && typeof input === 'object' && !Array.isArray(input);
}

function nonEmptyString(input: unknown): string | null {
	if (typeof input !== 'string') {
		return null;
	}

	const normalized = input.trim();
	return normalized.length === 0 ? null : normalized;
}

function optionalNonEmptyString(input: unknown): string | undefined | null {
	if (input === undefined) {
		return undefined;
	}

	return nonEmptyString(input);
}

function optionalConfidence(input: unknown): 'low' | 'medium' | 'high' | undefined | null {
	if (input === undefined) {
		return undefined;
	}

	return input === 'low' || input === 'medium' || input === 'high' ? input : null;
}

function parseOptionalStringArray(input: unknown): readonly string[] | undefined | null {
	if (input === undefined) {
		return undefined;
	}

	if (!Array.isArray(input)) {
		return null;
	}

	const values: string[] = [];
	for (const item of input) {
		const value = nonEmptyString(item);
		if (value === null) {
			return null;
		}
		values.push(value);
	}

	return values;
}
