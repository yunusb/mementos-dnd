import type { CampaignRecordApplicationApi } from './api';
import type {
	AuthenticatedPerson,
	CampaignLogDraftRevision,
	CampaignLogDraftRevisionMetadata,
	CampaignRecordMaterial,
	CampaignRecordProcessingFailedStep,
	CampaignSessionMaterials,
	CampaignRecordUploadActor,
	CampaignVocabularyHint,
	CorrectedPublishedSessionRecordVersion,
	DraftTranscript,
	DraftTranscriptSpeakerLabel,
	DraftTranscriptSegment,
	PendingMultipartSessionAudioUpload,
	PublishedSessionRecord,
	PublishedSessionRecordVersion,
	RawAudioPrivateReference,
	RetainedRawAudioReference,
	SessionAudioFileCandidate,
	SessionAudioUploadRejectionReason,
	SessionAudioUploadState,
	StructuredDraftCampaignLog,
	StructuredDraftTranscript,
	UnpublishedSessionDeletion,
	UploadedSessionAudioUpload
} from './domain/entities';
import { campaignMaterial, draftCampaignLogMaterial } from './domain/entities';
import { InvalidCampaignRecordValueError } from './domain/errors';
import type {
	AbortSessionAudioUploadCommand,
	AddCampaignVocabularyHintCommand,
	CompleteSessionAudioUploadCommand,
	CorrectDraftTranscriptTextCommand,
	CreateCampaignCommand,
	CreateCampaignSessionCommand,
	DeleteUnpublishedSessionDraftCommand,
	EditCampaignVocabularyHintCommand,
	InitiateSessionAudioUploadCommand,
	MapDraftTranscriptSpeakerLabelsCommand,
	PublishCorrectedSessionRecordCommand,
	PublishSessionRecordCommand,
	RemoveCampaignVocabularyHintCommand,
	RetryRetainedAudioProcessingCommand,
	RetryFailedProcessingStepCommand,
	SaveCampaignLogDraftRevisionCommand,
	StartSessionCorrectionDraftCommand,
	StoreDraftCampaignLogCommand,
	StoreDraftTranscriptCommand
} from './commands';
import type {
	ListCampaignVocabularyHintsQuery,
	ListVisibleCampaignsQuery,
	ListVisibleCampaignSessionsQuery,
	InspectSessionAudioUploadAvailabilityQuery,
	OpenCampaignSessionQuery,
	ReadLatestCampaignLogDraftRevisionQuery,
	ReadLatestPublishedSessionRecordQuery,
	ReadSessionCorrectedPublicationReadinessQuery,
	ReadSessionCorrectionDraftReadinessQuery,
	ReadSessionRecordVersionHistoryQuery,
	ReadUnpublishedSessionDeletionReadinessQuery,
	ReadSessionPublicationReadinessQuery,
	ReadSessionAudioUploadStateQuery,
	SearchDraftTranscriptQuery
} from './queries';
import type {
	AbortSessionAudioUploadResult,
	AddCampaignVocabularyHintResult,
	CampaignRecordAccessDeniedResult,
	CompleteSessionAudioUploadResult,
	CorrectDraftTranscriptTextResult,
	CreateCampaignResult,
	CreateCampaignSessionResult,
	DeleteUnpublishedSessionDraftResult,
	EditCampaignVocabularyHintResult,
	InitiateSessionAudioUploadResult,
	InspectSessionAudioUploadAvailabilityResult,
	ListCampaignVocabularyHintsResult,
	ListVisibleCampaignsResult,
	ListVisibleCampaignSessionsResult,
	MapDraftTranscriptSpeakerLabelsResult,
	OpenCampaignSessionResult,
	PublishCorrectedSessionRecordResult,
	PublishSessionRecordResult,
	RemoveCampaignVocabularyHintResult,
	ReadSessionCorrectionDraftReadinessResult,
	ReadLatestCampaignLogDraftRevisionResult,
	ReadLatestPublishedSessionRecordResult,
	ReadSessionCorrectedPublicationReadinessResult,
	ReadSessionRecordVersionHistoryResult,
	ReadSessionPublicationReadinessResult,
	ReadUnpublishedSessionDeletionReadinessResult,
	ReadSessionAudioUploadStateResult,
	RetryFailedProcessingStepResult,
	RetryRetainedAudioProcessingResult,
	RetryFailedProcessingStepNotRetryableReason,
	SaveCampaignLogDraftRevisionResult,
	SearchDraftTranscriptResult,
	StartSessionCorrectionDraftResult,
	SessionAudioUploadFailureResult,
	SessionProcessingActivationResult,
	StoreDraftCampaignLogResult,
	StoreDraftTranscriptResult,
	SupportingTranscriptUnavailableResult
} from './results';
import type {
	CampaignRecordAccessDeniedDecision,
	CampaignRecordAccessDecision,
	CampaignRecordSpi,
	CampaignStartRepository,
	ClockPort,
	CampaignVocabularyHintRepository,
	DraftCampaignLogRevisionReadRecord,
	DraftCampaignLogRevisionRepository,
	DraftCampaignLogRevisionSaveResult,
	DraftTranscriptCorrectionRepository,
	DraftTranscriptSpeakerLabelMappingRepository,
	DraftTranscriptSearchRecord,
	DraftTranscriptProcessingReferenceReader,
	MultipartObjectStoragePort,
	RetainedRawAudioReader,
	SessionAudioUploadRepository,
	SessionPublicationReadinessRecord,
	SessionPublicationRepository,
	PublishSessionRecordResultRecord,
	PublishCorrectedSessionRecordResultRecord,
	SessionCorrectedPublicationReadinessRecord,
	SessionCorrectedPublicationRepository,
	SessionCorrectionDraftReadinessRecord,
	SessionCorrectionDraftRepository,
	SessionRecordVersionHistoryRecord,
	SessionUnpublishedDraftDeletionReadinessRecord,
	SessionUnpublishedDraftDeletionRepository,
	StartSessionCorrectionDraftResultRecord,
	DeleteUnpublishedSessionDraftResultRecord,
	SessionProcessingAbandonmentPort,
	SessionProcessingRetryPort,
	SessionProcessingStatusLookup,
	SessionProcessingStatusSnapshot
} from './spi';
import {
	allowAllUploadRequestThrottlePort,
	denyAllCampaignRecordSpi,
	deterministicCampaignRecordIdPort,
	emptyCampaignStartRepository,
	emptyCampaignVocabularyHintRepository,
	emptyDraftCampaignLogRevisionRepository,
	emptyDraftTranscriptCorrectionRepository,
	emptyDraftTranscriptSpeakerLabelMappingRepository,
	emptyDraftTranscriptSearchReader,
	emptyDraftTranscriptProcessingReferenceReader,
	emptyRetainedRawAudioReader,
	emptySessionAudioUploadRepository,
	emptySessionPublicationRepository,
	emptySessionCorrectedPublicationRepository,
	emptySessionCorrectionDraftRepository,
	emptySessionUnpublishedDraftDeletionRepository,
	emptySessionProcessingActivationReader,
	emptySessionProcessingStatusReader,
	noopDraftTranscriptMaterialWriter,
	noopDraftCampaignLogMaterialWriter,
	noopCampaignRecordObservabilityPort,
	noopCampaignRecordCreatorMembershipPort,
	noopCampaignRecordUploadObservabilityPort,
	noopSessionProcessingAbandonmentPort,
	noopSessionProcessingStartPort,
	systemClock,
	unavailableSessionProcessingRetryPort,
	unavailableMediaValidationPort,
	unavailableProcessingAvailabilityPort,
	unavailableMultipartObjectStoragePort,
	zeroAcceptedUploadCounter
} from './spi';
import type {
	CampaignLogDraftRevisionMetadataView,
	CampaignLogDraftRevisionView,
	CampaignVocabularyHintView,
	VisibleCampaignView,
	CampaignSessionProcessingStatusView,
	CampaignSessionMaterialView,
	CorrectedPublishedSessionRecordVersionView,
	DraftTranscriptSearchView,
	DraftTranscriptMaterialView,
	OfficialPublishedSessionRecordSummaryView,
	PublishedSessionRecordVersionView,
	SessionCorrectedPublicationReadinessView,
	SessionCorrectionDraftReadinessView,
	SessionCorrectionDraftView,
	SessionRecordVersionHistoryView,
	SessionUnpublishedDraftDeletionReadinessView,
	SessionPublicationReadinessView,
	UnpublishedSessionDeletionView
} from './views';

const maxAudioFileSizeBytes = 1_073_741_824;
const maxAudioDurationSeconds = 21_600;
const maxAcceptedUploadsPerUserPerCampaign = 3;
const defaultProcessingPrimaryLanguage = 'fr';

export function createCampaignRecordServiceApi(
	spi: CampaignRecordSpi = denyAllCampaignRecordSpi
): CampaignRecordApplicationApi {
	return {
		createCampaign: async (command) => createCampaign(spi, command),
		createCampaignSession: async (command) => createCampaignSession(spi, command),
		listVisibleCampaigns: async (query) => listVisibleCampaigns(spi, query),
		openCampaignSession: async (query) => openCampaignSession(spi, query),
		listVisibleCampaignSessions: async (query) => listVisibleCampaignSessions(spi, query),
		readLatestPublishedSessionRecord: async (query) => readLatestPublishedSessionRecord(spi, query),
		readSessionPublicationReadiness: async (query) => readSessionPublicationReadiness(spi, query),
		publishSessionRecord: async (command) => publishSessionRecord(spi, command),
		readSessionCorrectedPublicationReadiness: async (query) =>
			readSessionCorrectedPublicationReadiness(spi, query),
		publishCorrectedSessionRecord: async (command) => publishCorrectedSessionRecord(spi, command),
		readSessionRecordVersionHistory: async (query) => readSessionRecordVersionHistory(spi, query),
		readSessionCorrectionDraftReadiness: async (query) =>
			readSessionCorrectionDraftReadiness(spi, query),
		startSessionCorrectionDraft: async (command) => startSessionCorrectionDraft(spi, command),
		readUnpublishedSessionDeletionReadiness: async (query) =>
			readUnpublishedSessionDeletionReadiness(spi, query),
		deleteUnpublishedSessionDraft: async (command) => deleteUnpublishedSessionDraft(spi, command),
		initiateSessionAudioUpload: async (command) => initiateSessionAudioUpload(spi, command),
		inspectSessionAudioUploadAvailability: async (query) =>
			inspectSessionAudioUploadAvailability(spi, query),
		completeSessionAudioUpload: async (command) => completeSessionAudioUpload(spi, command),
		abortSessionAudioUpload: async (command) => abortSessionAudioUpload(spi, command),
		readSessionAudioUploadState: async (query) => readSessionAudioUploadState(spi, query),
		searchDraftTranscript: async (query) => searchDraftTranscript(spi, query),
		readLatestCampaignLogDraftRevision: async (query) =>
			readLatestCampaignLogDraftRevision(spi, query),
		saveCampaignLogDraftRevision: async (command) => saveCampaignLogDraftRevision(spi, command),
		listCampaignVocabularyHints: async (query) => listCampaignVocabularyHints(spi, query),
		addCampaignVocabularyHint: async (command) => addCampaignVocabularyHint(spi, command),
		editCampaignVocabularyHint: async (command) => editCampaignVocabularyHint(spi, command),
		removeCampaignVocabularyHint: async (command) => removeCampaignVocabularyHint(spi, command),
		retryFailedProcessingStep: async (command) => retryFailedProcessingStep(spi, command),
		retryRetainedAudioProcessing: async (command) => retryRetainedAudioProcessing(spi, command),
		storeDraftTranscript: async (command) => storeDraftTranscript(spi, command),
		correctDraftTranscriptText: async (command) => correctDraftTranscriptText(spi, command),
		mapDraftTranscriptSpeakerLabels: async (command) =>
			mapDraftTranscriptSpeakerLabels(spi, command),
		storeDraftCampaignLog: async (command) => storeDraftCampaignLog(spi, command)
	};
}

async function retryRetainedAudioProcessing(
	spi: CampaignRecordSpi,
	command: RetryRetainedAudioProcessingCommand
): Promise<RetryRetainedAudioProcessingResult> {
	const sessionDecision = await spi.access.authorizeSessionRead({
		person: command.person,
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		action: 'read'
	});

	if (!sessionDecision.allowed) {
		await recordSessionAccessDenied(spi, command, sessionDecision);
		return accessDeniedResult(sessionDecision);
	}

	const personId = authenticatedPersonIdOrDenied(command.person);
	if (personId === null) {
		return accessDeniedResult({
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	}

	const throttle = await consumeUploadRequest(spi, personId, 'retained_audio_retry');
	if (!throttle.allowed) {
		return { ok: false, reason: 'request_throttled', retryAt: throttle.retryAt };
	}

	const session = await spi.sessionMaterials.getSessionMaterials({
		campaignId: command.campaignId,
		sessionId: command.sessionId
	});
	if (session === null) {
		return notFoundResult();
	}

	const rawAudio = await retainedRawAudioReader(spi).getRetainedRawAudio({
		campaignId: command.campaignId,
		sessionId: command.sessionId
	});
	if (rawAudio === null) {
		return { ok: false, reason: 'missing_retained_raw_audio' };
	}

	const processing = await recoverableProcessingActivation(async () =>
		spi.sessionProcessing?.retryRetainedAudioProcessing?.({
			personId,
			campaignId: command.campaignId,
			sessionId: command.sessionId,
			rawAudio,
			vocabularyContext: await processingVocabularyContext(spi, command.campaignId)
		})
	);

	return { ok: true, processing };
}

async function createCampaign(
	spi: CampaignRecordSpi,
	command: CreateCampaignCommand
): Promise<CreateCampaignResult> {
	const title = normalizeStartFlowTitle(command.title);
	if (title === null) {
		return {
			ok: false,
			reason: 'invalid_campaign_title'
		};
	}

	const actorPersonId = authenticatedPersonIdOrDenied(command.person);
	if (actorPersonId === null) {
		return accessDeniedResult({
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	}

	const campaign = await campaignStartRepository(spi).createCampaign({
		campaignId: (spi.ids?.nextCampaignId ?? deterministicCampaignRecordIdPort.nextCampaignId!)(),
		title,
		createdAt: (spi.clock ?? systemClock).now()
	});

	await (spi.creatorMemberships ?? noopCampaignRecordCreatorMembershipPort).grantCreatorMembership({
		personId: actorPersonId,
		campaignId: campaign.campaignId
	});

	return {
		ok: true,
		campaign: toVisibleCampaignView(campaign)
	};
}

async function createCampaignSession(
	spi: CampaignRecordSpi,
	command: CreateCampaignSessionCommand
): Promise<CreateCampaignSessionResult> {
	const title = normalizeStartFlowTitle(command.title);
	if (title === null) {
		return {
			ok: false,
			reason: 'invalid_campaign_session_title'
		};
	}

	const decision = await authorizeCampaignSessions(spi, {
		person: command.person,
		campaignId: command.campaignId,
		action: 'maintain'
	});

	if (!decision.allowed) {
		return accessDeniedResult(decision);
	}

	const session = await campaignStartRepository(spi).createCampaignSession({
		campaignId: command.campaignId,
		sessionId: (
			spi.ids?.nextCampaignSessionId ?? deterministicCampaignRecordIdPort.nextCampaignSessionId!
		)(),
		title,
		createdAt: (spi.clock ?? systemClock).now()
	});

	if (session === null) {
		return notFoundResult();
	}

	return {
		ok: true,
		session: {
			campaignId: session.campaignId,
			sessionId: session.sessionId,
			title: session.title
		}
	};
}

async function listVisibleCampaigns(
	spi: CampaignRecordSpi,
	query: ListVisibleCampaignsQuery
): Promise<ListVisibleCampaignsResult> {
	const campaigns = await campaignStartRepository(spi).listCampaigns();
	const visible = await (spi.access.filterVisibleCampaigns?.({
		person: query.person,
		campaigns
	}) ?? Promise.resolve({ visibleCampaigns: [] }));

	return {
		campaigns: visible.visibleCampaigns.map(toVisibleCampaignView)
	};
}

async function storeDraftTranscript(
	spi: CampaignRecordSpi,
	command: StoreDraftTranscriptCommand
): Promise<StoreDraftTranscriptResult> {
	await (spi.draftTranscripts ?? noopDraftTranscriptMaterialWriter).saveDraftTranscriptMaterial({
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		transcript: command.transcript
	});

	return { ok: true };
}

async function correctDraftTranscriptText(
	spi: CampaignRecordSpi,
	command: CorrectDraftTranscriptTextCommand
): Promise<CorrectDraftTranscriptTextResult> {
	const correctedTexts = normalizeCorrectedTranscriptSegmentTexts(command.correctedSegments);
	if (correctedTexts === null) {
		return invalidTranscriptCorrectionResult();
	}

	const decision = await spi.access.authorizeMaterialRead({
		person: command.person,
		material: campaignMaterial({
			campaignId: command.campaignId,
			sessionId: command.sessionId,
			materialType: 'draft_transcript'
		}),
		action: 'read'
	});

	if (!decision.allowed) {
		await recordMaterialAccessDenied(spi, command, 'draft_transcript', decision);
		return accessDeniedResult(decision);
	}

	const corrections = draftTranscriptCorrectionRepository(spi);
	const record = await corrections.getCurrentDraftTranscript({
		campaignId: command.campaignId,
		sessionId: command.sessionId
	});

	if (record.status === 'session_not_found') {
		return notFoundResult();
	}

	if (record.status === 'draft_transcript_unavailable') {
		return draftTranscriptCorrectionUnavailableResult();
	}

	if (record.transcript.segments.length !== correctedTexts.length) {
		return invalidTranscriptCorrectionResult();
	}

	const transcript = correctedDraftTranscript(
		record.transcript,
		correctedTexts,
		(spi.clock ?? systemClock).now()
	);

	await corrections.saveCorrectedDraftTranscriptMaterial({
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		transcript
	});

	return {
		ok: true,
		transcript
	};
}

async function mapDraftTranscriptSpeakerLabels(
	spi: CampaignRecordSpi,
	command: MapDraftTranscriptSpeakerLabelsCommand
): Promise<MapDraftTranscriptSpeakerLabelsResult> {
	const mappings = normalizeDraftTranscriptSpeakerLabelMappings(command.mappings);
	if (mappings === null) {
		return invalidSpeakerLabelMappingResult();
	}

	const decision = await spi.access.authorizeMaterialRead({
		person: command.person,
		material: campaignMaterial({
			campaignId: command.campaignId,
			sessionId: command.sessionId,
			materialType: 'draft_transcript'
		}),
		action: 'read'
	});

	if (!decision.allowed) {
		await recordMaterialAccessDenied(spi, command, 'draft_transcript', decision);
		return accessDeniedResult(decision);
	}

	const speakerLabels = draftTranscriptSpeakerLabelMappingRepository(spi);
	const record = await speakerLabels.getCurrentDraftTranscript({
		campaignId: command.campaignId,
		sessionId: command.sessionId
	});

	if (record.status === 'session_not_found') {
		return notFoundResult();
	}

	if (record.status === 'draft_transcript_unavailable') {
		return draftTranscriptSpeakerLabelMappingUnavailableResult();
	}

	if (!hasMappableSpeakerLabels(record.transcript)) {
		return draftTranscriptSpeakerLabelMappingUnavailableResult();
	}

	if (!speakerLabelMappingsMatchTranscript(record.transcript, mappings)) {
		return invalidSpeakerLabelMappingResult();
	}

	const transcript = mappedDraftTranscriptSpeakerLabels(
		record.transcript,
		mappings,
		(spi.clock ?? systemClock).now()
	);

	await speakerLabels.saveMappedDraftTranscriptSpeakerLabels({
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		transcript
	});

	return {
		ok: true,
		transcript
	};
}

async function storeDraftCampaignLog(
	spi: CampaignRecordSpi,
	command: StoreDraftCampaignLogCommand
): Promise<StoreDraftCampaignLogResult> {
	await (spi.draftCampaignLogs ?? noopDraftCampaignLogMaterialWriter).saveDraftCampaignLogMaterial({
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		campaignLog: command.campaignLog
	});

	return { ok: true };
}

async function readLatestCampaignLogDraftRevision(
	spi: CampaignRecordSpi,
	query: ReadLatestCampaignLogDraftRevisionQuery
): Promise<ReadLatestCampaignLogDraftRevisionResult> {
	const decision = await spi.access.authorizeMaterialRead({
		person: query.person,
		material: campaignMaterial({
			campaignId: query.campaignId,
			sessionId: query.sessionId,
			materialType: 'draft_campaign_log'
		}),
		action: 'read'
	});

	if (!decision.allowed) {
		await recordMaterialAccessDenied(spi, query, 'draft_campaign_log', decision);
		return accessDeniedResult(decision);
	}

	return draftCampaignLogRevisionReadResult(
		await draftCampaignLogRevisionRepository(spi).getLatestDraftCampaignLogRevision({
			campaignId: query.campaignId,
			sessionId: query.sessionId
		})
	);
}

async function saveCampaignLogDraftRevision(
	spi: CampaignRecordSpi,
	command: SaveCampaignLogDraftRevisionCommand
): Promise<SaveCampaignLogDraftRevisionResult> {
	const campaignLog = normalizeCampaignLogDraftRevisionInput(command.campaignLog);
	if (campaignLog === null || !isNonEmptyString(command.baseRevisionId)) {
		return invalidCampaignLogDraftRevisionResult();
	}

	const decision = await spi.access.authorizeMaterialRead({
		person: command.person,
		material: campaignMaterial({
			campaignId: command.campaignId,
			sessionId: command.sessionId,
			materialType: 'draft_campaign_log'
		}),
		action: 'read'
	});

	if (!decision.allowed) {
		await recordMaterialAccessDenied(spi, command, 'draft_campaign_log', decision);
		return accessDeniedResult(decision);
	}

	const actorPersonId = authenticatedPersonIdOrDenied(command.person);
	if (actorPersonId === null) {
		return accessDeniedResult({
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	}

	return draftCampaignLogRevisionSaveResult(
		await draftCampaignLogRevisionRepository(spi).saveDraftCampaignLogRevision({
			campaignId: command.campaignId,
			sessionId: command.sessionId,
			baseRevisionId: command.baseRevisionId,
			revisionId: (
				spi.ids?.nextCampaignLogDraftRevisionId ??
				deterministicCampaignRecordIdPort.nextCampaignLogDraftRevisionId!
			)(),
			campaignLog,
			savedBy: actorPersonId,
			savedAt: (spi.clock ?? systemClock).now()
		})
	);
}

async function readSessionPublicationReadiness(
	spi: CampaignRecordSpi,
	query: ReadSessionPublicationReadinessQuery
): Promise<ReadSessionPublicationReadinessResult> {
	const decision = await spi.access.authorizeMaterialRead({
		person: query.person,
		material: campaignMaterial({
			campaignId: query.campaignId,
			sessionId: query.sessionId,
			materialType: 'draft_campaign_log'
		}),
		action: 'read'
	});

	if (!decision.allowed) {
		await recordMaterialAccessDenied(spi, query, 'draft_campaign_log', decision);
		return accessDeniedResult(decision);
	}

	return sessionPublicationReadinessResult(
		await sessionPublicationRepository(spi).getSessionPublicationReadiness({
			campaignId: query.campaignId,
			sessionId: query.sessionId
		})
	);
}

async function publishSessionRecord(
	spi: CampaignRecordSpi,
	command: PublishSessionRecordCommand
): Promise<PublishSessionRecordResult> {
	if (!isNonEmptyString(command.sourceDraftRevisionId)) {
		return invalidPublicationSourceResult();
	}

	const decision = await spi.access.authorizeMaterialRead({
		person: command.person,
		material: campaignMaterial({
			campaignId: command.campaignId,
			sessionId: command.sessionId,
			materialType: 'draft_campaign_log'
		}),
		action: 'read'
	});

	if (!decision.allowed) {
		await recordMaterialAccessDenied(spi, command, 'draft_campaign_log', decision);
		return accessDeniedResult(decision);
	}

	const actorPersonId = authenticatedPersonIdOrDenied(command.person);
	if (actorPersonId === null) {
		return accessDeniedResult({
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	}

	return publishSessionRecordResult(
		await sessionPublicationRepository(spi).publishSessionRecord({
			campaignId: command.campaignId,
			sessionId: command.sessionId,
			recordId: (
				spi.ids?.nextPublishedSessionRecordId ??
				deterministicCampaignRecordIdPort.nextPublishedSessionRecordId!
			)(),
			sourceDraftRevisionId: command.sourceDraftRevisionId,
			publishedBy: actorPersonId,
			publishedAt: (spi.clock ?? systemClock).now()
		})
	);
}

async function readSessionCorrectedPublicationReadiness(
	spi: CampaignRecordSpi,
	query: ReadSessionCorrectedPublicationReadinessQuery
): Promise<ReadSessionCorrectedPublicationReadinessResult> {
	const decision = await spi.access.authorizeMaterialRead({
		person: query.person,
		material: campaignMaterial({
			campaignId: query.campaignId,
			sessionId: query.sessionId,
			materialType: 'published_session_record'
		}),
		action: 'read'
	});

	if (!decision.allowed) {
		await recordMaterialAccessDenied(spi, query, 'published_session_record', decision);
		return accessDeniedResult(decision);
	}

	return sessionCorrectedPublicationReadinessResult(
		await sessionCorrectedPublicationRepository(spi).getSessionCorrectedPublicationReadiness({
			campaignId: query.campaignId,
			sessionId: query.sessionId
		})
	);
}

async function publishCorrectedSessionRecord(
	spi: CampaignRecordSpi,
	command: PublishCorrectedSessionRecordCommand
): Promise<PublishCorrectedSessionRecordResult> {
	if (
		!isNonEmptyString(command.sourceCorrectionDraftRevisionId) ||
		!isNonEmptyString(command.sourcePublishedRecordId)
	) {
		return invalidCorrectedPublicationSourceResult();
	}

	const decision = await spi.access.authorizeMaterialRead({
		person: command.person,
		material: campaignMaterial({
			campaignId: command.campaignId,
			sessionId: command.sessionId,
			materialType: 'published_session_record'
		}),
		action: 'read'
	});

	if (!decision.allowed) {
		await recordMaterialAccessDenied(spi, command, 'published_session_record', decision);
		return accessDeniedResult(decision);
	}

	const actorPersonId = authenticatedPersonIdOrDenied(command.person);
	if (actorPersonId === null) {
		return accessDeniedResult({
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	}

	return publishCorrectedSessionRecordResult(
		await sessionCorrectedPublicationRepository(spi).publishCorrectedSessionRecord({
			campaignId: command.campaignId,
			sessionId: command.sessionId,
			recordId: (
				spi.ids?.nextPublishedSessionRecordId ??
				deterministicCampaignRecordIdPort.nextPublishedSessionRecordId!
			)(),
			sourceCorrectionDraftRevisionId: command.sourceCorrectionDraftRevisionId,
			sourcePublishedRecordId: command.sourcePublishedRecordId,
			publishedBy: actorPersonId,
			publishedAt: (spi.clock ?? systemClock).now()
		})
	);
}

async function readSessionRecordVersionHistory(
	spi: CampaignRecordSpi,
	query: ReadSessionRecordVersionHistoryQuery
): Promise<ReadSessionRecordVersionHistoryResult> {
	const decision = await spi.access.authorizeMaterialRead({
		person: query.person,
		material: campaignMaterial({
			campaignId: query.campaignId,
			sessionId: query.sessionId,
			materialType: 'published_session_record'
		}),
		action: 'read'
	});

	if (!decision.allowed) {
		await recordMaterialAccessDenied(spi, query, 'published_session_record', decision);
		return accessDeniedResult(decision);
	}

	return sessionRecordVersionHistoryResult(
		await sessionCorrectedPublicationRepository(spi).getSessionRecordVersionHistory({
			campaignId: query.campaignId,
			sessionId: query.sessionId
		})
	);
}

async function readSessionCorrectionDraftReadiness(
	spi: CampaignRecordSpi,
	query: ReadSessionCorrectionDraftReadinessQuery
): Promise<ReadSessionCorrectionDraftReadinessResult> {
	const decision = await spi.access.authorizeMaterialRead({
		person: query.person,
		material: campaignMaterial({
			campaignId: query.campaignId,
			sessionId: query.sessionId,
			materialType: 'published_session_record'
		}),
		action: 'read'
	});

	if (!decision.allowed) {
		await recordMaterialAccessDenied(spi, query, 'published_session_record', decision);
		return accessDeniedResult(decision);
	}

	return sessionCorrectionDraftReadinessResult(
		await sessionCorrectionDraftRepository(spi).getSessionCorrectionDraftReadiness({
			campaignId: query.campaignId,
			sessionId: query.sessionId
		})
	);
}

async function startSessionCorrectionDraft(
	spi: CampaignRecordSpi,
	command: StartSessionCorrectionDraftCommand
): Promise<StartSessionCorrectionDraftResult> {
	if (!isNonEmptyString(command.sourcePublishedRecordId)) {
		return invalidCorrectionSourceResult();
	}

	const decision = await spi.access.authorizeMaterialRead({
		person: command.person,
		material: campaignMaterial({
			campaignId: command.campaignId,
			sessionId: command.sessionId,
			materialType: 'published_session_record'
		}),
		action: 'read'
	});

	if (!decision.allowed) {
		await recordMaterialAccessDenied(spi, command, 'published_session_record', decision);
		return accessDeniedResult(decision);
	}

	const actorPersonId = authenticatedPersonIdOrDenied(command.person);
	if (actorPersonId === null) {
		return accessDeniedResult({
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	}

	return startSessionCorrectionDraftResult(
		await sessionCorrectionDraftRepository(spi).startSessionCorrectionDraft({
			campaignId: command.campaignId,
			sessionId: command.sessionId,
			sourcePublishedRecordId: command.sourcePublishedRecordId,
			draftRevisionId: (
				spi.ids?.nextCampaignLogDraftRevisionId ??
				deterministicCampaignRecordIdPort.nextCampaignLogDraftRevisionId!
			)(),
			startedBy: actorPersonId,
			startedAt: (spi.clock ?? systemClock).now()
		})
	);
}

async function readUnpublishedSessionDeletionReadiness(
	spi: CampaignRecordSpi,
	query: ReadUnpublishedSessionDeletionReadinessQuery
): Promise<ReadUnpublishedSessionDeletionReadinessResult> {
	const sessionDecision = await spi.access.authorizeSessionRead({
		person: query.person,
		campaignId: query.campaignId,
		sessionId: query.sessionId,
		action: 'read'
	});

	if (!sessionDecision.allowed) {
		await recordSessionAccessDenied(spi, query, sessionDecision);
		return accessDeniedResult(sessionDecision);
	}

	return sessionUnpublishedDraftDeletionReadinessResult(
		await sessionUnpublishedDraftDeletionRepository(spi).getUnpublishedSessionDeletionReadiness({
			campaignId: query.campaignId,
			sessionId: query.sessionId
		})
	);
}

async function deleteUnpublishedSessionDraft(
	spi: CampaignRecordSpi,
	command: DeleteUnpublishedSessionDraftCommand
): Promise<DeleteUnpublishedSessionDraftResult> {
	if (!isNonEmptyString(command.campaignId) || !isNonEmptyString(command.sessionId)) {
		return invalidUnpublishedSessionDeletionResult();
	}

	const sessionDecision = await spi.access.authorizeSessionRead({
		person: command.person,
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		action: 'read'
	});

	if (!sessionDecision.allowed) {
		await recordSessionAccessDenied(spi, command, sessionDecision);
		return accessDeniedResult(sessionDecision);
	}

	const actorPersonId = authenticatedPersonIdOrDenied(command.person);
	if (actorPersonId === null) {
		return accessDeniedResult({
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	}

	const deletedAt = (spi.clock ?? systemClock).now();
	const deletionResult = await sessionUnpublishedDraftDeletionRepository(
		spi
	).deleteUnpublishedSessionDraft({
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		deletedBy: actorPersonId,
		deletedAt
	});

	if (deletionResult.status === 'deleted' && deletionResult.abandonedProcessing !== undefined) {
		await sessionProcessingAbandonment(spi).abandonActiveSessionProcessing({
			campaignId: command.campaignId,
			sessionId: command.sessionId,
			jobId: deletionResult.abandonedProcessing.jobId,
			activeStep: deletionResult.abandonedProcessing.activeStep,
			abandonedAt: deletedAt,
			abandonedBy: actorPersonId
		});
	} else if (deletionResult.status === 'already_deleted') {
		const status = await (
			spi.processingStatuses ?? emptySessionProcessingStatusReader
		).getLatestProcessingStatus({
			campaignId: command.campaignId,
			sessionId: command.sessionId
		});
		if (
			status?.jobId !== undefined &&
			(status.status === 'transcribing' || status.status === 'generating_campaign_log')
		) {
			await sessionProcessingAbandonment(spi).abandonActiveSessionProcessing({
				campaignId: command.campaignId,
				sessionId: command.sessionId,
				jobId: status.jobId,
				activeStep: status.status === 'transcribing' ? 'transcription' : 'campaign_log_generation',
				abandonedAt: deletedAt,
				abandonedBy: actorPersonId
			});
		}
	}

	return deleteUnpublishedSessionDraftResult(deletionResult);
}

async function retryFailedProcessingStep(
	spi: CampaignRecordSpi,
	command: RetryFailedProcessingStepCommand
): Promise<RetryFailedProcessingStepResult> {
	if (!isCampaignRecordProcessingFailedStep(command.failedStep)) {
		return invalidRetryFailedProcessingStepResult();
	}

	const sessionDecision = await spi.access.authorizeSessionRead({
		person: command.person,
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		action: 'read'
	});

	if (!sessionDecision.allowed) {
		await recordSessionAccessDenied(spi, command, sessionDecision);
		return accessDeniedResult(sessionDecision);
	}

	const personId = authenticatedPersonIdOrDenied(command.person);
	if (personId === null) {
		return accessDeniedResult({
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	}
	const throttle = await consumeUploadRequest(spi, personId, 'failed_step_retry');
	if (!throttle.allowed) {
		return { ok: false, reason: 'request_throttled', retryAt: throttle.retryAt };
	}

	const sessionMaterials = await spi.sessionMaterials.getSessionMaterials({
		campaignId: command.campaignId,
		sessionId: command.sessionId
	});

	if (sessionMaterials === null) {
		return notFoundResult();
	}

	const status = await (
		spi.processingStatuses ?? emptySessionProcessingStatusReader
	).getLatestProcessingStatus({
		campaignId: command.campaignId,
		sessionId: command.sessionId
	});

	if (status?.status !== 'failed') {
		return notRetryableResult('processing_status_not_failed');
	}

	if (status.failedStep !== command.failedStep) {
		return notRetryableResult('failed_step_mismatch');
	}

	if (command.failedStep === 'transcription') {
		return retryFailedTranscription(spi, command, sessionMaterials);
	}

	return retryFailedCampaignLogGeneration(spi, command, sessionMaterials);
}

async function retryFailedTranscription(
	spi: CampaignRecordSpi,
	command: RetryFailedProcessingStepCommand & { failedStep: 'transcription' },
	sessionMaterials: CampaignSessionMaterials
): Promise<RetryFailedProcessingStepResult> {
	const rawAudioMaterial = sessionMaterials.materials.find(
		(material) => material.materialType === 'raw_audio'
	);

	const rawAudio =
		(await retainedRawAudioReader(spi).getRetainedRawAudio({
			campaignId: command.campaignId,
			sessionId: command.sessionId
		})) ??
		(rawAudioMaterial === undefined
			? null
			: materialRawAudioForProcessing(rawAudioMaterial.rawAudio));

	if (rawAudio === null) {
		return notRetryableResult('missing_retained_raw_audio');
	}

	const result = await sessionProcessingRetry(spi).retryFailedProcessingStep({
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		failedStep: 'transcription',
		rawAudio,
		vocabularyContext: await processingVocabularyContext(spi, command.campaignId)
	});

	return result.ok
		? retryAcceptedResult(command.failedStep)
		: notRetryableResult('session_processing_rejected');
}

async function retryFailedCampaignLogGeneration(
	spi: CampaignRecordSpi,
	command: RetryFailedProcessingStepCommand & { failedStep: 'campaign_log_generation' },
	sessionMaterials: CampaignSessionMaterials
): Promise<RetryFailedProcessingStepResult> {
	const transcriptMaterial = sessionMaterials.materials.find(
		(material) => material.materialType === 'draft_transcript'
	);

	if (transcriptMaterial === undefined) {
		return notRetryableResult('missing_draft_transcript');
	}

	const transcript = await draftTranscriptProcessingReferenceReader(
		spi
	).getDraftTranscriptProcessingReference({
		campaignId: command.campaignId,
		sessionId: command.sessionId
	});

	if (transcript === null) {
		return notRetryableResult('missing_draft_transcript');
	}

	const result = await sessionProcessingRetry(spi).retryFailedProcessingStep({
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		failedStep: 'campaign_log_generation',
		transcript,
		vocabularyContext: await processingVocabularyContext(spi, command.campaignId)
	});

	return result.ok
		? retryAcceptedResult(command.failedStep)
		: notRetryableResult('session_processing_rejected');
}

async function openCampaignSession(
	spi: CampaignRecordSpi,
	query: OpenCampaignSessionQuery
): Promise<OpenCampaignSessionResult> {
	const sessionDecision = await spi.access.authorizeSessionRead({
		person: query.person,
		campaignId: query.campaignId,
		sessionId: query.sessionId,
		action: 'read'
	});

	if (!sessionDecision.allowed) {
		await recordSessionAccessDenied(spi, query, sessionDecision);
		return accessDeniedResult(sessionDecision);
	}

	const sessionMaterials = await spi.sessionMaterials.getSessionMaterials({
		campaignId: query.campaignId,
		sessionId: query.sessionId
	});

	if (sessionMaterials === null) {
		return {
			ok: false,
			reason: 'not_found'
		};
	}

	const materialViews: CampaignSessionMaterialView[] = [];

	for (const material of sessionMaterials.materials) {
		const materialDecision = await spi.access.authorizeMaterialRead({
			person: query.person,
			material: campaignMaterial({
				campaignId: sessionMaterials.campaignId,
				sessionId: sessionMaterials.sessionId,
				materialType: material.materialType
			}),
			action: 'read'
		});

		if (!materialDecision.allowed) {
			await recordMaterialAccessDenied(spi, query, material.materialType, materialDecision);
			return accessDeniedResult(materialDecision);
		}

		materialViews.push(toMaterialView(material));
	}
	const processingContext = await readProcessingContext(spi, {
		campaignId: sessionMaterials.campaignId,
		sessionId: sessionMaterials.sessionId
	});

	return {
		ok: true,
		session: {
			campaignId: sessionMaterials.campaignId,
			sessionId: sessionMaterials.sessionId,
			title: sessionMaterials.title,
			materials: materialViews,
			...processingContext
		}
	};
}

async function listVisibleCampaignSessions(
	spi: CampaignRecordSpi,
	query: ListVisibleCampaignSessionsQuery
): Promise<ListVisibleCampaignSessionsResult> {
	const sessions = await spi.sessionMaterials.listCampaignSessions({
		campaignId: query.campaignId
	});
	const visible = await spi.access.filterVisibleSessions({
		person: query.person,
		campaignId: query.campaignId,
		sessions
	});

	return {
		sessions: await Promise.all(
			visible.visibleSessions.map(async (session) => {
				const lookup = { campaignId: session.campaignId, sessionId: session.sessionId };
				const [latestPublishedRecord, processingContext] = await Promise.all([
					spi.publishedRecords.getLatestPublishedSessionRecord(lookup),
					readProcessingContext(spi, lookup)
				]);

				return {
					campaignId: session.campaignId,
					sessionId: session.sessionId,
					title: session.title,
					latestPublishedRecord: toOfficialPublishedRecordSummary(latestPublishedRecord),
					...processingContext
				};
			})
		)
	};
}

async function readLatestPublishedSessionRecord(
	spi: CampaignRecordSpi,
	query: ReadLatestPublishedSessionRecordQuery
): Promise<ReadLatestPublishedSessionRecordResult> {
	const decision = await spi.access.authorizeMaterialRead({
		person: query.person,
		material: campaignMaterial({
			campaignId: query.campaignId,
			sessionId: query.sessionId,
			materialType: 'published_session_record'
		}),
		action: 'read'
	});

	if (!decision.allowed) {
		await recordMaterialAccessDenied(spi, query, 'published_session_record', decision);
		return accessDeniedResult(decision);
	}

	const record = await spi.publishedRecords.getLatestPublishedSessionRecord({
		campaignId: query.campaignId,
		sessionId: query.sessionId
	});

	return {
		ok: true,
		record: toOfficialPublishedRecordSummary(record)
	};
}

async function initiateSessionAudioUpload(
	spi: CampaignRecordSpi,
	command: InitiateSessionAudioUploadCommand
): Promise<InitiateSessionAudioUploadResult> {
	const decision = await authorizeSessionUpload(
		spi,
		command.actor,
		command.campaignId,
		command.sessionId
	);

	if (!decision.allowed) {
		await recordUploadAccessDenied(spi, command, decision);
		return accessDeniedResult(decision);
	}

	const actorPersonId = command.actor.person?.personId;
	if (actorPersonId === undefined) {
		return accessDeniedResult({
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	}

	const invalidReason = validateAudioFileCandidate(command.file);
	if (invalidReason !== null) {
		return uploadFailure(invalidReason);
	}

	const estimatedAudioSeconds = normalizeEstimatedAudioSeconds(command.estimatedAudioSeconds);
	const throttle = await consumeUploadRequest(spi, actorPersonId, 'upload_initiation');
	if (!throttle.allowed) {
		return { ok: false, reason: 'request_throttled', retryAt: throttle.retryAt };
	}

	if (spi.processingAvailability !== undefined) {
		const availability = await safelyInspectProcessingAvailability(spi, {
			personId: actorPersonId,
			estimatedAudioSeconds
		});
		if (availability.status === 'processing_temporarily_unavailable') {
			return { ok: false, reason: 'processing_availability_unavailable' };
		}
		if (estimatedAudioSeconds !== null && availability.status === 'user_allowance_unavailable') {
			return {
				ok: false,
				reason: 'processing_allowance_insufficient',
				remainingAudioSeconds: availability.remainingAudioSeconds,
				nextAudioRenewalAt: availability.nextAudioRenewalAt
			};
		}
	}

	const clock = spi.clock ?? systemClock;
	const uploadAttemptId = (
		spi.ids ?? deterministicCampaignRecordIdPort
	).nextSessionAudioUploadAttemptId();
	const initiatedAt = clock.now();
	const upload: PendingMultipartSessionAudioUpload = {
		state: 'pending_multipart_upload',
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		uploadAttemptId,
		file: { ...command.file },
		initiatedBy: actorPersonId,
		initiatedAt
	};

	await uploadRepository(spi).createPendingUpload(upload);
	const uploadInstructions = await objectStorage(spi).initiateMultipartUpload({
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		uploadAttemptId,
		file: { ...command.file },
		initiatedAt
	});

	return {
		ok: true,
		upload,
		uploadInstructions: {
			uploadAttemptId: uploadInstructions.uploadAttemptId,
			parts: uploadInstructions.parts.map((part) => ({ ...part })),
			expiresAt: uploadInstructions.expiresAt
		}
	};
}

async function inspectSessionAudioUploadAvailability(
	spi: CampaignRecordSpi,
	query: InspectSessionAudioUploadAvailabilityQuery
): Promise<InspectSessionAudioUploadAvailabilityResult> {
	const decision = await spi.access.authorizeSessionUpload?.({
		person: query.person,
		campaignId: query.campaignId,
		sessionId: query.sessionId,
		action: 'upload'
	});
	if (decision === undefined || !decision.allowed) {
		const deniedDecision = decision ?? {
			allowed: false as const,
			reason: 'unauthenticated' as const,
			denialBehavior: 'conceal_resource' as const
		};
		await recordUploadAccessDenied(
			spi,
			{
				actor: { person: query.person, uploadLimitExempt: false },
				campaignId: query.campaignId,
				sessionId: query.sessionId
			},
			deniedDecision
		);
		return accessDeniedResult(deniedDecision);
	}

	const personId = authenticatedPersonIdOrDenied(query.person);
	if (personId === null) {
		return accessDeniedResult({
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	}
	const estimatedAudioSeconds = normalizeEstimatedAudioSeconds(query.estimatedAudioSeconds);
	const availability = await safelyInspectProcessingAvailability(spi, {
		personId,
		estimatedAudioSeconds
	});
	if (availability.status === 'processing_temporarily_unavailable') {
		return { ok: false, reason: 'processing_availability_unavailable' };
	}

	return {
		ok: true,
		availability: {
			state:
				estimatedAudioSeconds === null
					? 'indeterminate'
					: availability.status === 'user_allowance_unavailable'
						? 'known_insufficient'
						: 'appears_available',
			estimatedAudioSeconds,
			remainingAudioSeconds: availability.remainingAudioSeconds,
			nextAudioRenewalAt: availability.nextAudioRenewalAt
		}
	};
}

function normalizeEstimatedAudioSeconds(value: number | null | undefined): number | null {
	if (value === null || value === undefined) return null;
	if (!Number.isSafeInteger(value) || value < 0) {
		throw new InvalidCampaignRecordValueError('estimatedAudioSeconds');
	}
	return value;
}

async function safelyInspectProcessingAvailability(
	spi: CampaignRecordSpi,
	request: Parameters<
		NonNullable<CampaignRecordSpi['processingAvailability']>['inspectProcessingAvailability']
	>[0]
) {
	try {
		return await (
			spi.processingAvailability ?? unavailableProcessingAvailabilityPort
		).inspectProcessingAvailability(request);
	} catch {
		return { status: 'processing_temporarily_unavailable' as const };
	}
}

async function consumeUploadRequest(
	spi: CampaignRecordSpi,
	personId: Parameters<
		NonNullable<CampaignRecordSpi['requestThrottle']>['consumeRequest']
	>[0]['personId'],
	action: Parameters<
		NonNullable<CampaignRecordSpi['requestThrottle']>['consumeRequest']
	>[0]['action']
) {
	return (spi.requestThrottle ?? allowAllUploadRequestThrottlePort).consumeRequest({
		personId,
		action,
		requestedAt: (spi.clock ?? systemClock).now()
	});
}

async function completeSessionAudioUpload(
	spi: CampaignRecordSpi,
	command: CompleteSessionAudioUploadCommand
): Promise<CompleteSessionAudioUploadResult> {
	const decision = await authorizeSessionUpload(
		spi,
		command.actor,
		command.campaignId,
		command.sessionId
	);

	if (!decision.allowed) {
		await recordUploadAccessDenied(spi, command, decision);
		return accessDeniedResult(decision);
	}

	const existing = await getUploadAttempt(spi, command);
	if (existing === null) {
		return uploadFailure('upload_attempt_not_found');
	}

	if (existing.state === 'aborted') {
		return uploadFailure('upload_aborted');
	}

	if (existing.state !== 'pending_multipart_upload') {
		return uploadFailure('upload_not_pending');
	}

	const guardrailFailure = await checkAcceptedUploadGuardrail(
		spi,
		command.actor,
		command.campaignId
	);
	if (guardrailFailure !== null) {
		const rejected = rejectUpload(existing, guardrailFailure, spi.clock ?? systemClock);
		await uploadRepository(spi).markUploadRejected(rejected);
		return uploadFailure(guardrailFailure);
	}

	const completed = await objectStorage(spi).completeMultipartUpload({
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		uploadAttemptId: command.uploadAttemptId,
		completedParts: command.completedParts
	});

	if (!completed.ok) {
		return uploadFailure(completed.reason);
	}

	const validation = await (
		spi.mediaValidation ?? unavailableMediaValidationPort
	).validateRetainedAudio({
		retainedObject: completed.retainedObject,
		expectedFile: existing.file
	});

	if (!validation.ok) {
		const failed = failUploadValidation(existing, validation.reason, spi.clock ?? systemClock);
		await uploadRepository(spi).markUploadFailedValidation(failed);
		return uploadFailure(validation.reason);
	}

	if (validation.metadata.durationSeconds > maxAudioDurationSeconds) {
		const failed = failUploadValidation(existing, 'duration_too_long', spi.clock ?? systemClock);
		await uploadRepository(spi).markUploadFailedValidation(failed);
		return uploadFailure('duration_too_long');
	}

	if (validation.metadata.sizeBytes > maxAudioFileSizeBytes) {
		const failed = failUploadValidation(existing, 'file_too_large', spi.clock ?? systemClock);
		await uploadRepository(spi).markUploadFailedValidation(failed);
		return uploadFailure('file_too_large');
	}

	const actorPersonId = command.actor.person?.personId;
	if (actorPersonId === undefined) {
		return accessDeniedResult({
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	}

	const rawAudio: RetainedRawAudioReference = {
		...completed.retainedObject,
		contentType: validation.metadata.contentType,
		sizeBytes: validation.metadata.sizeBytes,
		durationSeconds: validation.metadata.durationSeconds
	};
	const upload: UploadedSessionAudioUpload = {
		state: 'uploaded',
		campaignId: existing.campaignId,
		sessionId: existing.sessionId,
		uploadAttemptId: existing.uploadAttemptId,
		file: existing.file,
		rawAudio,
		uploadedBy: actorPersonId,
		uploadedAt: (spi.clock ?? systemClock).now()
	};

	await uploadRepository(spi).markUploadAccepted(upload);
	const processing = await recoverableProcessingActivation(async () =>
		(spi.sessionProcessing ?? noopSessionProcessingStartPort).startProcessing({
			upload,
			vocabularyContext: await processingVocabularyContext(spi, upload.campaignId)
		})
	);

	return {
		ok: true,
		upload,
		processing
	};
}

async function recoverableProcessingActivation(
	operation: () => Promise<SessionProcessingActivationResult | undefined>
): Promise<SessionProcessingActivationResult> {
	try {
		return (await operation()) ?? { status: 'processing_temporarily_unavailable' };
	} catch {
		// Accepted private audio is already durable in Campaign Record. A cross-context outage must
		// remain recoverable through retained-audio retry instead of requiring another transfer.
		return { status: 'processing_temporarily_unavailable' };
	}
}

async function abortSessionAudioUpload(
	spi: CampaignRecordSpi,
	command: AbortSessionAudioUploadCommand
): Promise<AbortSessionAudioUploadResult> {
	const decision = await authorizeSessionUpload(
		spi,
		command.actor,
		command.campaignId,
		command.sessionId
	);

	if (!decision.allowed) {
		await recordUploadAccessDenied(spi, command, decision);
		return accessDeniedResult(decision);
	}

	const existing = await getUploadAttempt(spi, command);
	if (existing === null) {
		return uploadFailure('upload_attempt_not_found');
	}

	if (existing.state === 'aborted') {
		return {
			ok: true,
			upload: existing
		};
	}

	if (existing.state !== 'pending_multipart_upload') {
		return uploadFailure('upload_not_pending');
	}

	const actorPersonId = command.actor.person?.personId;
	if (actorPersonId === undefined) {
		return accessDeniedResult({
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	}

	await objectStorage(spi).abortMultipartUpload({
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		uploadAttemptId: command.uploadAttemptId
	});

	const aborted: SessionAudioUploadState = {
		state: 'aborted',
		campaignId: existing.campaignId,
		sessionId: existing.sessionId,
		uploadAttemptId: existing.uploadAttemptId,
		file: existing.file,
		abortedBy: actorPersonId,
		abortedAt: (spi.clock ?? systemClock).now()
	};

	await uploadRepository(spi).markUploadAborted(aborted);

	return {
		ok: true,
		upload: aborted
	};
}

async function readSessionAudioUploadState(
	spi: CampaignRecordSpi,
	query: ReadSessionAudioUploadStateQuery
): Promise<ReadSessionAudioUploadStateResult> {
	const sessionDecision = await spi.access.authorizeSessionRead({
		person: query.person,
		campaignId: query.campaignId,
		sessionId: query.sessionId,
		action: 'read'
	});

	if (!sessionDecision.allowed) {
		return accessDeniedResult(sessionDecision);
	}

	const upload = await uploadRepository(spi).getUploadAttempt(query);
	if (upload === null) {
		return {
			ok: false,
			reason: 'not_found'
		};
	}

	return {
		ok: true,
		upload
	};
}

async function searchDraftTranscript(
	spi: CampaignRecordSpi,
	query: SearchDraftTranscriptQuery
): Promise<SearchDraftTranscriptResult> {
	const term = normalizeTranscriptSearchTerm(query.term);
	if (term === null) {
		return invalidSearchTermResult();
	}

	const decision = await spi.access.authorizeMaterialRead({
		person: query.person,
		material: campaignMaterial({
			campaignId: query.campaignId,
			sessionId: query.sessionId,
			materialType: 'draft_transcript'
		}),
		action: 'read'
	});

	if (!decision.allowed) {
		await recordMaterialAccessDenied(spi, query, 'draft_transcript', decision);
		return accessDeniedResult(decision);
	}

	const record = await (
		spi.draftTranscriptSearch ?? emptyDraftTranscriptSearchReader
	).searchDraftTranscript({
		campaignId: query.campaignId,
		sessionId: query.sessionId,
		term
	});

	if (record.status === 'session_not_found') {
		return notFoundResult();
	}

	if (record.status === 'draft_transcript_unavailable') {
		return draftTranscriptUnavailableResult();
	}

	return {
		ok: true,
		search: toDraftTranscriptSearchView(term, record)
	};
}

async function listCampaignVocabularyHints(
	spi: CampaignRecordSpi,
	query: ListCampaignVocabularyHintsQuery
): Promise<ListCampaignVocabularyHintsResult> {
	const decision = await authorizeCampaignVocabularyHints(spi, {
		person: query.person,
		campaignId: query.campaignId,
		action: 'read'
	});

	if (!decision.allowed) {
		return accessDeniedResult(decision);
	}

	const hints = await vocabularyHintRepository(spi).listCampaignVocabularyHints({
		campaignId: query.campaignId
	});

	return {
		ok: true,
		hints: hints.map(toVocabularyHintView)
	};
}

async function addCampaignVocabularyHint(
	spi: CampaignRecordSpi,
	command: AddCampaignVocabularyHintCommand
): Promise<AddCampaignVocabularyHintResult> {
	const decision = await authorizeCampaignVocabularyHints(spi, {
		person: command.person,
		campaignId: command.campaignId,
		action: 'maintain'
	});

	if (!decision.allowed) {
		return accessDeniedResult(decision);
	}

	const actorPersonId = authenticatedPersonIdOrDenied(command.person);
	if (actorPersonId === null) {
		return accessDeniedResult({
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	}

	const text = normalizeVocabularyHintText(command.text);
	if (text === null) {
		return invalidVocabularyHintTextResult();
	}

	const now = (spi.clock ?? systemClock).now();
	const hint: CampaignVocabularyHint = {
		hintId: (spi.ids ?? deterministicCampaignRecordIdPort).nextCampaignVocabularyHintId(),
		campaignId: command.campaignId,
		text,
		createdBy: actorPersonId,
		createdAt: now,
		updatedBy: actorPersonId,
		updatedAt: now
	};

	await vocabularyHintRepository(spi).saveCampaignVocabularyHint(hint);

	return {
		ok: true,
		hint: toVocabularyHintView(hint)
	};
}

async function editCampaignVocabularyHint(
	spi: CampaignRecordSpi,
	command: EditCampaignVocabularyHintCommand
): Promise<EditCampaignVocabularyHintResult> {
	const decision = await authorizeCampaignVocabularyHints(spi, {
		person: command.person,
		campaignId: command.campaignId,
		action: 'maintain'
	});

	if (!decision.allowed) {
		return accessDeniedResult(decision);
	}

	const actorPersonId = authenticatedPersonIdOrDenied(command.person);
	if (actorPersonId === null) {
		return accessDeniedResult({
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	}

	const text = normalizeVocabularyHintText(command.text);
	if (text === null) {
		return invalidVocabularyHintTextResult();
	}

	const existing = await vocabularyHintRepository(spi).getCampaignVocabularyHint({
		campaignId: command.campaignId,
		hintId: command.hintId
	});

	if (existing === null) {
		return notFoundResult();
	}

	const updated: CampaignVocabularyHint = {
		...existing,
		text,
		updatedBy: actorPersonId,
		updatedAt: (spi.clock ?? systemClock).now()
	};

	await vocabularyHintRepository(spi).saveCampaignVocabularyHint(updated);

	return {
		ok: true,
		hint: toVocabularyHintView(updated)
	};
}

async function removeCampaignVocabularyHint(
	spi: CampaignRecordSpi,
	command: RemoveCampaignVocabularyHintCommand
): Promise<RemoveCampaignVocabularyHintResult> {
	const decision = await authorizeCampaignVocabularyHints(spi, {
		person: command.person,
		campaignId: command.campaignId,
		action: 'maintain'
	});

	if (!decision.allowed) {
		return accessDeniedResult(decision);
	}

	const existing = await vocabularyHintRepository(spi).getCampaignVocabularyHint({
		campaignId: command.campaignId,
		hintId: command.hintId
	});

	if (existing === null) {
		return notFoundResult();
	}

	await vocabularyHintRepository(spi).deleteCampaignVocabularyHint({
		campaignId: command.campaignId,
		hintId: command.hintId
	});

	return {
		ok: true,
		hintId: command.hintId
	};
}

async function recordSessionAccessDenied(
	spi: CampaignRecordSpi,
	query:
		| OpenCampaignSessionQuery
		| RetryFailedProcessingStepCommand
		| ReadUnpublishedSessionDeletionReadinessQuery
		| DeleteUnpublishedSessionDraftCommand,
	decision: CampaignRecordAccessDeniedDecision
): Promise<void> {
	await (spi.observability ?? noopCampaignRecordObservabilityPort).recordAccessDenied({
		personId: query.person?.personId ?? null,
		campaignId: query.campaignId,
		sessionId: query.sessionId,
		targetType: 'campaign_session',
		action: 'read',
		accessReason: decision.reason,
		denialBehavior: decision.denialBehavior,
		failureClass: 'authorization_denied'
	});
}

async function recordMaterialAccessDenied(
	spi: CampaignRecordSpi,
	query:
		| OpenCampaignSessionQuery
		| ReadLatestPublishedSessionRecordQuery
		| SearchDraftTranscriptQuery
		| ReadLatestCampaignLogDraftRevisionQuery
		| ReadSessionPublicationReadinessQuery
		| ReadSessionCorrectedPublicationReadinessQuery
		| ReadSessionRecordVersionHistoryQuery
		| SaveCampaignLogDraftRevisionCommand
		| PublishSessionRecordCommand
		| PublishCorrectedSessionRecordCommand
		| CorrectDraftTranscriptTextCommand
		| MapDraftTranscriptSpeakerLabelsCommand,
	materialType: CampaignRecordMaterial['materialType'],
	decision: CampaignRecordAccessDeniedDecision
): Promise<void> {
	await (spi.observability ?? noopCampaignRecordObservabilityPort).recordAccessDenied({
		personId: query.person?.personId ?? null,
		campaignId: query.campaignId,
		sessionId: query.sessionId,
		targetType: 'campaign_material',
		materialType,
		action: 'read',
		accessReason: decision.reason,
		denialBehavior: decision.denialBehavior,
		failureClass: 'authorization_denied'
	});
}

async function recordUploadAccessDenied(
	spi: CampaignRecordSpi,
	command: Pick<InitiateSessionAudioUploadCommand, 'actor' | 'campaignId' | 'sessionId'>,
	decision: CampaignRecordAccessDeniedDecision
): Promise<void> {
	await (
		spi.uploadObservability ?? noopCampaignRecordUploadObservabilityPort
	).recordUploadAccessDenied({
		personId: command.actor.person?.personId ?? null,
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		action: 'upload',
		accessReason: decision.reason,
		denialBehavior: decision.denialBehavior,
		failureClass: 'authorization_denied'
	});
}

function accessDeniedResult(
	decision: CampaignRecordAccessDeniedDecision
): CampaignRecordAccessDeniedResult {
	return {
		ok: false,
		reason: 'access_denied',
		accessReason: decision.reason,
		denialBehavior: decision.denialBehavior
	};
}

function uploadFailure(reason: SessionAudioUploadRejectionReason): SessionAudioUploadFailureResult {
	return {
		ok: false,
		reason
	};
}

function invalidVocabularyHintTextResult() {
	return {
		ok: false,
		reason: 'invalid_hint_text'
	} as const;
}

function notFoundResult() {
	return {
		ok: false,
		reason: 'not_found'
	} as const;
}

function invalidSearchTermResult(): SearchDraftTranscriptResult {
	return {
		ok: false,
		reason: 'invalid_search_term'
	};
}

function invalidTranscriptCorrectionResult(): CorrectDraftTranscriptTextResult {
	return {
		ok: false,
		reason: 'invalid_transcript_correction'
	};
}

function invalidSpeakerLabelMappingResult(): MapDraftTranscriptSpeakerLabelsResult {
	return {
		ok: false,
		reason: 'invalid_speaker_label_mapping'
	};
}

function invalidCampaignLogDraftRevisionResult(): SaveCampaignLogDraftRevisionResult {
	return {
		ok: false,
		reason: 'invalid_campaign_log_draft_revision'
	};
}

function draftTranscriptUnavailableResult(): SearchDraftTranscriptResult {
	return {
		ok: false,
		reason: 'draft_transcript_unavailable'
	};
}

function draftTranscriptCorrectionUnavailableResult(): CorrectDraftTranscriptTextResult {
	return {
		ok: false,
		reason: 'draft_transcript_unavailable'
	};
}

function draftTranscriptSpeakerLabelMappingUnavailableResult(): MapDraftTranscriptSpeakerLabelsResult {
	return {
		ok: false,
		reason: 'draft_transcript_unavailable'
	};
}

function draftCampaignLogUnavailableResult(): ReadLatestCampaignLogDraftRevisionResult {
	return {
		ok: false,
		reason: 'draft_campaign_log_unavailable'
	};
}

function draftCampaignLogRevisionReadResult(
	record: DraftCampaignLogRevisionReadRecord
): ReadLatestCampaignLogDraftRevisionResult {
	if (record.status === 'session_not_found') {
		return notFoundResult();
	}

	if (record.status === 'draft_campaign_log_unavailable') {
		return draftCampaignLogUnavailableResult();
	}

	return {
		ok: true,
		draftRevision: toCampaignLogDraftRevisionView(record.revision),
		revisionHistory: record.revisionHistory.map(toCampaignLogDraftRevisionMetadataView)
	};
}

function draftCampaignLogRevisionSaveResult(
	result: DraftCampaignLogRevisionSaveResult
): SaveCampaignLogDraftRevisionResult {
	if (result.status === 'session_not_found') {
		return notFoundResult();
	}

	if (result.status === 'draft_campaign_log_unavailable') {
		return {
			ok: false,
			reason: 'draft_campaign_log_unavailable'
		};
	}

	if (result.status === 'stale_conflict') {
		return {
			ok: false,
			reason: 'stale_draft_revision',
			latestRevision: toCampaignLogDraftRevisionMetadataView(result.latestRevision)
		};
	}

	return {
		ok: true,
		draftRevision: toCampaignLogDraftRevisionView(result.revision),
		revisionHistory: result.revisionHistory.map(toCampaignLogDraftRevisionMetadataView)
	};
}

function sessionPublicationReadinessResult(
	record: SessionPublicationReadinessRecord
): ReadSessionPublicationReadinessResult {
	if (record.status === 'session_not_found') {
		return notFoundResult();
	}

	if (record.status === 'draft_campaign_log_unavailable') {
		return {
			ok: false,
			reason: 'draft_campaign_log_unavailable'
		};
	}

	if (record.status === 'supporting_transcript_unavailable') {
		return supportingTranscriptUnavailableResult();
	}

	return {
		ok: true,
		readiness: toSessionPublicationReadinessView(record)
	};
}

function publishSessionRecordResult(
	result: PublishSessionRecordResultRecord
): PublishSessionRecordResult {
	if (result.status === 'session_not_found') {
		return notFoundResult();
	}

	if (result.status === 'draft_campaign_log_unavailable') {
		return {
			ok: false,
			reason: 'draft_campaign_log_unavailable'
		};
	}

	if (result.status === 'supporting_transcript_unavailable') {
		return supportingTranscriptUnavailableResult();
	}

	if (result.status === 'source_draft_changed') {
		return {
			ok: false,
			reason: 'source_draft_changed',
			latestDraftRevision: toCampaignLogDraftRevisionMetadataView(result.latestDraftRevision)
		};
	}

	return {
		ok: true,
		record: toPublishedSessionRecordVersionView(result.record)
	};
}

function sessionCorrectedPublicationReadinessResult(
	record: SessionCorrectedPublicationReadinessRecord
): ReadSessionCorrectedPublicationReadinessResult {
	if (record.status === 'session_not_found') {
		return notFoundResult();
	}

	if (record.status === 'no_active_correction_draft') {
		return noActiveCorrectionDraftResult();
	}

	if (record.status === 'source_snapshot_unavailable') {
		return sourceSnapshotUnavailableResult();
	}

	return {
		ok: true,
		readiness: toSessionCorrectedPublicationReadinessView(record)
	};
}

function publishCorrectedSessionRecordResult(
	result: PublishCorrectedSessionRecordResultRecord
): PublishCorrectedSessionRecordResult {
	if (result.status === 'session_not_found') {
		return notFoundResult();
	}

	if (result.status === 'no_active_correction_draft') {
		return noActiveCorrectionDraftResult();
	}

	if (result.status === 'source_snapshot_unavailable') {
		return sourceSnapshotUnavailableResult();
	}

	if (result.status === 'source_correction_draft_changed') {
		return {
			ok: false,
			reason: 'source_correction_draft_changed',
			latestCorrectionDraftRevision: toCampaignLogDraftRevisionMetadataView(
				result.latestCorrectionDraftRevision
			)
		};
	}

	if (result.status === 'source_published_record_changed') {
		return {
			ok: false,
			reason: 'source_published_record_changed',
			latestOfficialRecord: toRequiredOfficialPublishedRecordSummary(result.latestPublishedRecord)
		};
	}

	return {
		ok: true,
		record: toCorrectedPublishedSessionRecordVersionView(result.record)
	};
}

function sessionRecordVersionHistoryResult(
	record: SessionRecordVersionHistoryRecord
): ReadSessionRecordVersionHistoryResult {
	if (record.status === 'session_not_found') {
		return notFoundResult();
	}

	return {
		ok: true,
		history: toSessionRecordVersionHistoryView(record)
	};
}

function sessionCorrectionDraftReadinessResult(
	record: SessionCorrectionDraftReadinessRecord
): ReadSessionCorrectionDraftReadinessResult {
	if (record.status === 'session_not_found') {
		return notFoundResult();
	}

	if (record.status === 'no_published_session_record') {
		return noPublishedSessionRecordResult();
	}

	if (record.status === 'source_snapshot_unavailable') {
		return sourceSnapshotUnavailableResult();
	}

	return {
		ok: true,
		readiness: toSessionCorrectionDraftReadinessView(record)
	};
}

function startSessionCorrectionDraftResult(
	result: StartSessionCorrectionDraftResultRecord
): StartSessionCorrectionDraftResult {
	if (result.status === 'session_not_found') {
		return notFoundResult();
	}

	if (result.status === 'no_published_session_record') {
		return noPublishedSessionRecordResult();
	}

	if (result.status === 'source_snapshot_unavailable') {
		return sourceSnapshotUnavailableResult();
	}

	if (result.status === 'source_published_record_changed') {
		return {
			ok: false,
			reason: 'source_published_record_changed',
			latestOfficialRecord: toRequiredOfficialPublishedRecordSummary(result.latestPublishedRecord)
		};
	}

	return {
		ok: true,
		status: result.status,
		correctionDraft: toSessionCorrectionDraftView(result)
	};
}

function sessionUnpublishedDraftDeletionReadinessResult(
	record: SessionUnpublishedDraftDeletionReadinessRecord
): ReadUnpublishedSessionDeletionReadinessResult {
	if (record.status === 'session_not_found') {
		return notFoundResult();
	}

	if (record.status !== 'ready') {
		return unpublishedSessionDeletionStatusResult(record.status);
	}

	return {
		ok: true,
		readiness: toSessionUnpublishedDraftDeletionReadinessView(record)
	};
}

function deleteUnpublishedSessionDraftResult(
	result: DeleteUnpublishedSessionDraftResultRecord
): DeleteUnpublishedSessionDraftResult {
	if (result.status === 'session_not_found') {
		return notFoundResult();
	}

	if (result.status !== 'deleted') {
		return unpublishedSessionDeletionStatusResult(result.status);
	}

	return {
		ok: true,
		deletion: toUnpublishedSessionDeletionView(result.deletion, result.abandonedProcessing)
	};
}

function unpublishedSessionDeletionStatusResult(
	status: Exclude<
		SessionUnpublishedDraftDeletionReadinessRecord['status'],
		'ready' | 'session_not_found'
	>
) {
	switch (status) {
		case 'published_record_exists':
			return {
				ok: false,
				reason: 'published_record_deletion_deferred'
			} as const;
		case 'active_processing':
			return {
				ok: false,
				reason: 'active_processing_deletion_unavailable'
			} as const;
		case 'already_deleted':
			return {
				ok: false,
				reason: 'session_already_deleted'
			} as const;
		case 'deletion_unavailable':
			return {
				ok: false,
				reason: 'unpublished_session_deletion_unavailable'
			} as const;
	}
}

function invalidPublicationSourceResult(): PublishSessionRecordResult {
	return {
		ok: false,
		reason: 'invalid_publication_source'
	};
}

function invalidCorrectionSourceResult(): StartSessionCorrectionDraftResult {
	return {
		ok: false,
		reason: 'invalid_correction_source'
	};
}

function invalidCorrectedPublicationSourceResult(): PublishCorrectedSessionRecordResult {
	return {
		ok: false,
		reason: 'invalid_corrected_publication_source'
	};
}

function invalidUnpublishedSessionDeletionResult(): DeleteUnpublishedSessionDraftResult {
	return {
		ok: false,
		reason: 'invalid_unpublished_session_deletion'
	};
}

function noPublishedSessionRecordResult() {
	return {
		ok: false as const,
		reason: 'no_published_session_record' as const
	};
}

function noActiveCorrectionDraftResult() {
	return {
		ok: false as const,
		reason: 'no_active_correction_draft' as const
	};
}

function sourceSnapshotUnavailableResult() {
	return {
		ok: false as const,
		reason: 'source_snapshot_unavailable' as const
	};
}

function supportingTranscriptUnavailableResult(): SupportingTranscriptUnavailableResult {
	return {
		ok: false,
		reason: 'supporting_transcript_unavailable'
	};
}

function retryAcceptedResult(
	retriedStep: CampaignRecordProcessingFailedStep
): RetryFailedProcessingStepResult {
	return {
		ok: true,
		retriedStep
	};
}

function notRetryableResult(
	notRetryableReason: RetryFailedProcessingStepNotRetryableReason
): RetryFailedProcessingStepResult {
	return {
		ok: false,
		reason: 'not_retryable',
		notRetryableReason
	};
}

function invalidRetryFailedProcessingStepResult(): RetryFailedProcessingStepResult {
	return {
		ok: false,
		reason: 'invalid_input'
	};
}

function isCampaignRecordProcessingFailedStep(
	failedStep: unknown
): failedStep is CampaignRecordProcessingFailedStep {
	return failedStep === 'transcription' || failedStep === 'campaign_log_generation';
}

function normalizeTranscriptSearchTerm(term: string): string | null {
	const normalized = term.trim();
	return normalized.length === 0 ? null : normalized;
}

function normalizeCampaignLogDraftRevisionInput(
	campaignLog: StructuredDraftCampaignLog
): StructuredDraftCampaignLog | null {
	if (campaignLog === undefined || campaignLog === null) {
		return null;
	}

	try {
		return draftCampaignLogMaterial({
			title: campaignLog.title,
			schemaVersion: campaignLog.schemaVersion,
			language: campaignLog.language,
			updatedAt: campaignLog.updatedAt,
			sourceTranscriptReferenceId: campaignLog.sourceTranscriptReferenceId,
			sections: campaignLog.sections,
			uncertainties: campaignLog.uncertainties
		}).campaignLog;
	} catch {
		return null;
	}
}

function isNonEmptyString(value: unknown): value is string {
	return typeof value === 'string' && value.trim().length > 0;
}

function normalizeStartFlowTitle(value: string): string | null {
	const normalized = value.trim();
	return normalized.length === 0 ? null : normalized;
}

function normalizeCorrectedTranscriptSegmentTexts(
	segments: CorrectDraftTranscriptTextCommand['correctedSegments']
): string[] | null {
	if (!Array.isArray(segments) || segments.length === 0) {
		return null;
	}

	const correctedTexts: string[] = [];
	for (const segment of segments) {
		if (segment === undefined || segment === null || typeof segment.text !== 'string') {
			return null;
		}

		const text = segment.text.trim();
		if (text.length === 0) {
			return null;
		}

		correctedTexts.push(text);
	}

	return correctedTexts;
}

interface NormalizedDraftTranscriptSpeakerLabelMapping {
	currentLabel: DraftTranscriptSpeakerLabel;
	mappedLabel: string;
}

function normalizeDraftTranscriptSpeakerLabelMappings(
	mappings: MapDraftTranscriptSpeakerLabelsCommand['mappings']
): NormalizedDraftTranscriptSpeakerLabelMapping[] | null {
	if (!Array.isArray(mappings) || mappings.length === 0) {
		return null;
	}

	const normalized: NormalizedDraftTranscriptSpeakerLabelMapping[] = [];
	const currentLabels = new Set<string>();
	for (const mapping of mappings) {
		if (mapping === undefined || mapping === null) {
			return null;
		}

		const currentLabel = normalizeDraftTranscriptSpeakerLabel(mapping.currentLabel);
		if (currentLabel === null || typeof mapping.mappedLabel !== 'string') {
			return null;
		}

		const mappedLabel = mapping.mappedLabel.trim();
		if (mappedLabel.length === 0) {
			return null;
		}

		const currentLabelKey = speakerLabelKey(currentLabel);
		if (currentLabels.has(currentLabelKey)) {
			return null;
		}

		currentLabels.add(currentLabelKey);
		normalized.push({
			currentLabel,
			mappedLabel
		});
	}

	return normalized;
}

function normalizeDraftTranscriptSpeakerLabel(
	label: DraftTranscriptSpeakerLabel
): DraftTranscriptSpeakerLabel | null {
	if (label === undefined || label === null) {
		return null;
	}

	if (label.kind !== 'named' && label.kind !== 'placeholder') {
		return null;
	}

	if (typeof label.label !== 'string') {
		return null;
	}

	const normalizedLabel = label.label.trim();
	if (normalizedLabel.length === 0) {
		return null;
	}

	return {
		kind: label.kind,
		label: normalizedLabel
	};
}

function hasMappableSpeakerLabels(transcript: StructuredDraftTranscript): boolean {
	return (
		transcript.speakerLabelState === 'best_effort' &&
		transcript.segments.some((segment) => segment.speakerLabel !== undefined)
	);
}

function speakerLabelMappingsMatchTranscript(
	transcript: StructuredDraftTranscript,
	mappings: readonly NormalizedDraftTranscriptSpeakerLabelMapping[]
): boolean {
	const currentLabels = new Set(
		transcript.segments
			.map((segment) => segment.speakerLabel)
			.filter((label): label is DraftTranscriptSpeakerLabel => label !== undefined)
			.map((label) => speakerLabelKey(label))
	);

	return mappings.every((mapping) => currentLabels.has(speakerLabelKey(mapping.currentLabel)));
}

function correctedDraftTranscript(
	current: StructuredDraftTranscript,
	correctedTexts: readonly string[],
	updatedAt: string
): StructuredDraftTranscript {
	const segments: DraftTranscriptSegment[] = current.segments.map((segment, index) => ({
		...segment,
		text: correctedTexts[index] ?? segment.text
	}));

	return {
		...current,
		content: segments.map((segment) => segment.text).join('\n'),
		updatedAt,
		segments
	};
}

function mappedDraftTranscriptSpeakerLabels(
	current: StructuredDraftTranscript,
	mappings: readonly NormalizedDraftTranscriptSpeakerLabelMapping[],
	updatedAt: string
): StructuredDraftTranscript {
	const segments: DraftTranscriptSegment[] = current.segments.map((segment) => {
		const currentLabel = segment.speakerLabel;
		if (currentLabel === undefined) {
			return { ...segment };
		}

		const mapping = mappings.find((candidate) =>
			speakerLabelsEqual(candidate.currentLabel, currentLabel)
		);

		if (mapping === undefined) {
			return { ...segment };
		}

		return {
			...segment,
			speakerLabel: {
				kind: mapping.mappedLabel === currentLabel.label ? currentLabel.kind : 'named',
				label: mapping.mappedLabel
			}
		};
	});

	return {
		...current,
		updatedAt,
		segments
	};
}

function speakerLabelsEqual(
	left: DraftTranscriptSpeakerLabel,
	right: DraftTranscriptSpeakerLabel
): boolean {
	return left.kind === right.kind && left.label === right.label;
}

function speakerLabelKey(label: DraftTranscriptSpeakerLabel): string {
	return JSON.stringify([label.kind, label.label]);
}

function toDraftTranscriptSearchView(
	term: string,
	record: Extract<DraftTranscriptSearchRecord, { status: 'found' }>
): DraftTranscriptSearchView {
	const view: DraftTranscriptSearchView = {
		term,
		matchCount: record.matches.length,
		matches: record.matches.map((match) => ({ ...match }))
	};

	if (record.language !== undefined) {
		view.language = record.language;
	}

	if (record.updatedAt !== undefined) {
		view.updatedAt = record.updatedAt;
	}

	if (record.speakerLabelState !== undefined) {
		view.speakerLabelState = record.speakerLabelState;
	}

	return view;
}

async function authorizeSessionUpload(
	spi: CampaignRecordSpi,
	actor: CampaignRecordUploadActor,
	campaignId: InitiateSessionAudioUploadCommand['campaignId'],
	sessionId: InitiateSessionAudioUploadCommand['sessionId']
): Promise<CampaignRecordAccessDecision> {
	return (
		(await spi.access.authorizeSessionUpload?.({
			person: actor.person,
			campaignId,
			sessionId,
			action: 'upload'
		})) ?? {
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		}
	);
}

async function authorizeCampaignVocabularyHints(
	spi: CampaignRecordSpi,
	query: Parameters<NonNullable<CampaignRecordSpi['access']['authorizeCampaignVocabularyHints']>>[0]
): Promise<CampaignRecordAccessDecision> {
	return (
		(await spi.access.authorizeCampaignVocabularyHints?.(query)) ?? {
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		}
	);
}

async function authorizeCampaignSessions(
	spi: CampaignRecordSpi,
	query: Parameters<NonNullable<CampaignRecordSpi['access']['authorizeCampaignSessions']>>[0]
): Promise<CampaignRecordAccessDecision> {
	return (
		(await spi.access.authorizeCampaignSessions?.(query)) ?? {
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		}
	);
}

function campaignStartRepository(spi: CampaignRecordSpi): CampaignStartRepository {
	return spi.campaignStarts ?? emptyCampaignStartRepository;
}

function uploadRepository(spi: CampaignRecordSpi): SessionAudioUploadRepository {
	return spi.uploads ?? emptySessionAudioUploadRepository;
}

function vocabularyHintRepository(spi: CampaignRecordSpi): CampaignVocabularyHintRepository {
	return spi.vocabularyHints ?? emptyCampaignVocabularyHintRepository;
}

function retainedRawAudioReader(spi: CampaignRecordSpi): RetainedRawAudioReader {
	return spi.retainedRawAudio ?? emptyRetainedRawAudioReader;
}

function draftTranscriptProcessingReferenceReader(
	spi: CampaignRecordSpi
): DraftTranscriptProcessingReferenceReader {
	return spi.draftTranscriptProcessingReferences ?? emptyDraftTranscriptProcessingReferenceReader;
}

function draftTranscriptCorrectionRepository(
	spi: CampaignRecordSpi
): DraftTranscriptCorrectionRepository {
	return spi.draftTranscriptCorrections ?? emptyDraftTranscriptCorrectionRepository;
}

function draftTranscriptSpeakerLabelMappingRepository(
	spi: CampaignRecordSpi
): DraftTranscriptSpeakerLabelMappingRepository {
	return spi.draftTranscriptSpeakerLabels ?? emptyDraftTranscriptSpeakerLabelMappingRepository;
}

function draftCampaignLogRevisionRepository(
	spi: CampaignRecordSpi
): DraftCampaignLogRevisionRepository {
	return spi.draftCampaignLogRevisions ?? emptyDraftCampaignLogRevisionRepository;
}

function sessionPublicationRepository(spi: CampaignRecordSpi): SessionPublicationRepository {
	return spi.sessionPublications ?? emptySessionPublicationRepository;
}

function sessionCorrectedPublicationRepository(
	spi: CampaignRecordSpi
): SessionCorrectedPublicationRepository {
	return spi.sessionCorrectedPublications ?? emptySessionCorrectedPublicationRepository;
}

function sessionCorrectionDraftRepository(
	spi: CampaignRecordSpi
): SessionCorrectionDraftRepository {
	return spi.sessionCorrectionDrafts ?? emptySessionCorrectionDraftRepository;
}

function sessionUnpublishedDraftDeletionRepository(
	spi: CampaignRecordSpi
): SessionUnpublishedDraftDeletionRepository {
	return spi.sessionUnpublishedDraftDeletions ?? emptySessionUnpublishedDraftDeletionRepository;
}

function sessionProcessingRetry(spi: CampaignRecordSpi): SessionProcessingRetryPort {
	return spi.sessionProcessingRetry ?? unavailableSessionProcessingRetryPort;
}

function sessionProcessingAbandonment(spi: CampaignRecordSpi): SessionProcessingAbandonmentPort {
	return spi.sessionProcessingAbandonment ?? noopSessionProcessingAbandonmentPort;
}

async function readProcessingStatusView(
	spi: CampaignRecordSpi,
	lookup: SessionProcessingStatusLookup
): Promise<CampaignSessionProcessingStatusView | null> {
	const status = await (
		spi.processingStatuses ?? emptySessionProcessingStatusReader
	).getLatestProcessingStatus(lookup);

	return status === null ? null : toProcessingStatusView(status);
}

async function readProcessingContext(
	spi: CampaignRecordSpi,
	lookup: SessionProcessingStatusLookup
) {
	const [processingStatus, processingActivation] = await Promise.all([
		readProcessingStatusView(spi, lookup),
		(spi.processingActivations ?? emptySessionProcessingActivationReader)
			.getRetainedAudioProcessingActivation(lookup)
			.then((activation) =>
				activation === null
					? null
					: {
							status: activation.status,
							remainingAudioSeconds: activation.remainingAudioSeconds,
							nextAudioRenewalAt: activation.nextAudioRenewalAt,
							retryAvailable: activation.retryAvailable,
							updatedAt: activation.updatedAt
						}
			)
	]);
	return { processingStatus, processingActivation };
}

async function processingVocabularyContext(
	spi: CampaignRecordSpi,
	campaignId: CampaignVocabularyHint['campaignId']
) {
	const hints = await vocabularyHintRepository(spi).listCampaignVocabularyHints({
		campaignId
	});

	return {
		primaryLanguage: defaultProcessingPrimaryLanguage,
		preferredVocabulary: hints.map((hint) => ({ text: hint.text }))
	};
}

function objectStorage(spi: CampaignRecordSpi): MultipartObjectStoragePort {
	return spi.objectStorage ?? unavailableMultipartObjectStoragePort;
}

function materialRawAudioForProcessing(
	rawAudio: RawAudioPrivateReference
): RetainedRawAudioReference | null {
	if (
		rawAudio.storageKey === undefined ||
		rawAudio.fileName === undefined ||
		rawAudio.contentType === undefined ||
		rawAudio.sizeBytes === undefined
	) {
		return null;
	}

	return {
		referenceId: rawAudio.referenceId,
		storageKey: rawAudio.storageKey,
		fileName: rawAudio.fileName,
		contentType: rawAudio.contentType,
		sizeBytes: rawAudio.sizeBytes,
		durationSeconds: rawAudio.durationSeconds
	};
}

async function getUploadAttempt(
	spi: CampaignRecordSpi,
	lookup: {
		campaignId: InitiateSessionAudioUploadCommand['campaignId'];
		sessionId: InitiateSessionAudioUploadCommand['sessionId'];
		uploadAttemptId: CompleteSessionAudioUploadCommand['uploadAttemptId'];
	}
): Promise<SessionAudioUploadState | null> {
	const upload = await uploadRepository(spi).getUploadAttempt(lookup);

	if (
		upload === null ||
		upload.campaignId !== lookup.campaignId ||
		upload.sessionId !== lookup.sessionId ||
		upload.uploadAttemptId !== lookup.uploadAttemptId
	) {
		return null;
	}

	return upload;
}

function validateAudioFileCandidate(
	file: SessionAudioFileCandidate
): SessionAudioUploadRejectionReason | null {
	if (file.sizeBytes > maxAudioFileSizeBytes) {
		return 'file_too_large';
	}

	if (file.partCount < 1) {
		return 'incomplete_multipart_upload';
	}

	if (!isAcceptedAudioFormat(file)) {
		return 'unsupported_format';
	}

	return null;
}

function isAcceptedAudioFormat(file: SessionAudioFileCandidate): boolean {
	const fileName = file.fileName.toLowerCase();
	const contentType = file.contentType.toLowerCase();

	if (fileName.endsWith('.mp3')) {
		return contentType === 'audio/mpeg' || contentType === 'audio/mp3';
	}

	if (fileName.endsWith('.m4a') || fileName.endsWith('.mp4')) {
		return contentType === 'audio/mp4' || contentType === 'audio/x-m4a';
	}

	if (fileName.endsWith('.webm')) {
		return contentType === 'audio/webm';
	}

	if (fileName.endsWith('.ogg') || fileName.endsWith('.opus')) {
		return contentType === 'audio/ogg' || contentType === 'audio/opus';
	}

	return false;
}

async function checkAcceptedUploadGuardrail(
	spi: CampaignRecordSpi,
	actor: CampaignRecordUploadActor,
	campaignId: InitiateSessionAudioUploadCommand['campaignId']
): Promise<'upload_limit_exceeded' | null> {
	if (actor.uploadLimitExempt) {
		return null;
	}

	if (actor.person === null) {
		return null;
	}

	const acceptedCount = await (
		spi.acceptedUploads ?? zeroAcceptedUploadCounter
	).countAcceptedUploads({
		personId: actor.person.personId,
		campaignId
	});

	return acceptedCount >= maxAcceptedUploadsPerUserPerCampaign ? 'upload_limit_exceeded' : null;
}

function rejectUpload(
	upload: PendingMultipartSessionAudioUpload,
	rejectionReason: SessionAudioUploadRejectionReason,
	clock: ClockPort
): SessionAudioUploadState {
	return {
		state: 'rejected',
		campaignId: upload.campaignId,
		sessionId: upload.sessionId,
		uploadAttemptId: upload.uploadAttemptId,
		file: upload.file,
		rejectionReason,
		rejectedAt: clock.now()
	};
}

function failUploadValidation(
	upload: PendingMultipartSessionAudioUpload,
	validationFailureReason: SessionAudioUploadRejectionReason,
	clock: ClockPort
): SessionAudioUploadState {
	return {
		state: 'failed_validation',
		campaignId: upload.campaignId,
		sessionId: upload.sessionId,
		uploadAttemptId: upload.uploadAttemptId,
		file: upload.file,
		validationFailureReason,
		failedAt: clock.now()
	};
}

function toMaterialView(material: CampaignRecordMaterial): CampaignSessionMaterialView {
	switch (material.materialType) {
		case 'raw_audio':
			return {
				materialType: 'raw_audio',
				rawAudio: { ...material.rawAudio }
			};
		case 'draft_transcript':
			return {
				materialType: 'draft_transcript',
				transcript: toDraftTranscriptView(material.transcript)
			};
		case 'draft_campaign_log':
			return {
				materialType: 'draft_campaign_log',
				campaignLog: { ...material.campaignLog }
			};
		case 'published_session_record':
			return {
				materialType: 'published_session_record',
				publishedRecord: {
					...toRequiredOfficialPublishedRecordSummary(material.publishedRecord),
					body: material.publishedRecord.body
				}
			};
	}
}

function toCampaignLogDraftRevisionView(
	revision: CampaignLogDraftRevision
): CampaignLogDraftRevisionView {
	return {
		...toCampaignLogDraftRevisionMetadataView(revision),
		campaignLog: { ...revision.campaignLog }
	};
}

function toCampaignLogDraftRevisionMetadataView(
	revision: CampaignLogDraftRevisionMetadata
): CampaignLogDraftRevisionMetadataView {
	return {
		campaignId: revision.campaignId,
		sessionId: revision.sessionId,
		revisionId: revision.revisionId,
		origin: revision.origin,
		createdAt: revision.createdAt,
		...(revision.createdBy === undefined ? {} : { createdBy: revision.createdBy })
	};
}

function toDraftTranscriptView(
	transcript: DraftTranscript
): DraftTranscriptMaterialView['transcript'] {
	const view: DraftTranscriptMaterialView['transcript'] = {
		content: transcript.content
	};

	if (transcript.language !== undefined) {
		view.language = transcript.language;
	}
	if (transcript.updatedAt !== undefined) {
		view.updatedAt = transcript.updatedAt;
	}
	if (transcript.sourceRawAudioReferenceId !== undefined) {
		view.sourceRawAudioReferenceId = transcript.sourceRawAudioReferenceId;
	}
	if (transcript.speakerLabelState !== undefined) {
		view.speakerLabelState = transcript.speakerLabelState;
	}
	if (transcript.segments !== undefined) {
		view.segments = transcript.segments.map((segment) => ({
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

	return view;
}

function toProcessingStatusView(
	status: SessionProcessingStatusSnapshot
): CampaignSessionProcessingStatusView {
	const base = {
		status: status.status,
		label: processingStatusLabel(status.status),
		...(status.failureClass === 'provider_outcome_unknown' ||
		status.failureClass === 'processing_accounting_conflict'
			? { attention: 'reconciliation' as const }
			: {}),
		updatedAt: status.updatedAt
	};

	if (status.status !== 'failed' || status.failedStep === undefined) {
		return base;
	}

	return {
		...base,
		failedStep: status.failedStep,
		failedStepLabel: processingFailedStepLabel(status.failedStep)
	};
}

function processingStatusLabel(status: SessionProcessingStatusSnapshot['status']): string {
	switch (status) {
		case 'transcribing':
			return 'Transcribing';
		case 'generating_campaign_log':
			return 'Generating Campaign Log';
		case 'ready_for_review':
			return 'Ready for Review';
		case 'failed':
			return 'Failed';
		case 'abandoned':
			return 'Deleted';
	}
}

function processingFailedStepLabel(
	failedStep: NonNullable<SessionProcessingStatusSnapshot['failedStep']>
): string {
	switch (failedStep) {
		case 'transcription':
			return 'Transcription';
		case 'campaign_log_generation':
			return 'Campaign Log Generation';
	}
}

function toOfficialPublishedRecordSummary(
	record: PublishedSessionRecord | null
): OfficialPublishedSessionRecordSummaryView | null {
	if (record === null) {
		return null;
	}

	return {
		...toRequiredOfficialPublishedRecordSummary(record)
	};
}

function toRequiredOfficialPublishedRecordSummary(
	record: PublishedSessionRecord
): OfficialPublishedSessionRecordSummaryView {
	return {
		recordId: record.recordId,
		campaignId: record.campaignId,
		sessionId: record.sessionId,
		versionNumber: record.versionNumber,
		title: record.title,
		publishedAt: record.publishedAt,
		isOfficial: true
	};
}

function toVisibleCampaignView(campaign: {
	campaignId: VisibleCampaignView['campaignId'];
	title: string;
}): VisibleCampaignView {
	return {
		campaignId: campaign.campaignId,
		title: campaign.title
	};
}

function toSessionPublicationReadinessView(
	record: SessionPublicationReadinessRecord & { status: 'found' }
): SessionPublicationReadinessView {
	return {
		campaignId: record.latestDraftRevision.campaignId,
		sessionId: record.latestDraftRevision.sessionId,
		latestDraftRevision: toCampaignLogDraftRevisionMetadataView(record.latestDraftRevision),
		latestOfficialRecord: toOfficialPublishedRecordSummary(record.latestPublishedRecord),
		nextVersionNumber: record.nextVersionNumber,
		supportingTranscriptSnapshotReferenceId: record.supportingTranscriptSnapshotReferenceId
	};
}

function toPublishedSessionRecordVersionView(
	record: PublishedSessionRecordVersion
): PublishedSessionRecordVersionView {
	return {
		...toRequiredOfficialPublishedRecordSummary(record),
		body: record.body,
		publishedBy: record.publishedBy,
		sourceDraftRevisionId: record.sourceDraftRevisionId,
		supportingTranscriptSnapshotReferenceId: record.supportingTranscriptSnapshotReferenceId
	};
}

function toCorrectedPublishedSessionRecordVersionView(
	record: CorrectedPublishedSessionRecordVersion
): CorrectedPublishedSessionRecordVersionView {
	return {
		...toPublishedSessionRecordVersionView(record),
		correctionSource: {
			correctionDraftRevisionId: record.correctionSource.correctionDraftRevisionId,
			sourceOfficialRecord: toRequiredOfficialPublishedRecordSummary(
				record.correctionSource.sourcePublishedRecord
			)
		}
	};
}

function toSessionCorrectedPublicationReadinessView(
	record: SessionCorrectedPublicationReadinessRecord & { status: 'found' }
): SessionCorrectedPublicationReadinessView {
	return {
		campaignId: record.correctionDraft.campaignId,
		sessionId: record.correctionDraft.sessionId,
		correctionDraft: toSessionCorrectionDraftView(record.correctionDraft),
		latestOfficialRecord: toPublishedSessionRecordVersionView(record.latestPublishedRecord),
		nextVersionNumber: record.nextVersionNumber,
		supportingTranscriptSnapshotReferenceId: record.supportingTranscriptSnapshotReferenceId
	};
}

function toSessionRecordVersionHistoryView(
	record: SessionRecordVersionHistoryRecord & { status: 'found' }
): SessionRecordVersionHistoryView {
	const latestVersionNumber = record.versions.reduce(
		(latest, version) => Math.max(latest, Number(version.versionNumber)),
		0
	);
	return {
		campaignId: record.campaignId,
		sessionId: record.sessionId,
		versions: record.versions.map((version) => ({
			...(isCorrectedPublishedSessionRecordVersion(version)
				? toCorrectedPublishedSessionRecordVersionView(version)
				: toPublishedSessionRecordVersionView(version)),
			current: Number(version.versionNumber) === latestVersionNumber
		}))
	};
}

function isCorrectedPublishedSessionRecordVersion(
	record: PublishedSessionRecordVersion | CorrectedPublishedSessionRecordVersion
): record is CorrectedPublishedSessionRecordVersion {
	return 'correctionSource' in record;
}

function toSessionCorrectionDraftReadinessView(
	record: Extract<SessionCorrectionDraftReadinessRecord, { status: 'ready_to_start' | 'active' }>
): SessionCorrectionDraftReadinessView {
	if (record.status === 'active') {
		const correctionDraft = toSessionCorrectionDraftView(record.correctionDraft);

		return {
			status: 'active',
			campaignId: correctionDraft.campaignId,
			sessionId: correctionDraft.sessionId,
			latestOfficialRecord: correctionDraft.sourceOfficialRecord,
			supportingTranscriptSnapshotReferenceId:
				correctionDraft.supportingTranscriptSnapshotReferenceId,
			correctionDraft
		};
	}

	return {
		status: 'ready_to_start',
		campaignId: record.latestPublishedRecord.campaignId,
		sessionId: record.latestPublishedRecord.sessionId,
		latestOfficialRecord: toPublishedSessionRecordVersionView(record.latestPublishedRecord),
		supportingTranscriptSnapshotReferenceId: record.supportingTranscriptSnapshotReferenceId
	};
}

function toSessionCorrectionDraftView(
	record: StartSessionCorrectionDraftResultRecord & { status: 'started' | 'active' }
): SessionCorrectionDraftView {
	return {
		status: record.status,
		campaignId: record.campaignId,
		sessionId: record.sessionId,
		sourceOfficialRecord: toPublishedSessionRecordVersionView(record.sourcePublishedRecord),
		supportingTranscriptSnapshotReferenceId: record.supportingTranscriptSnapshotReferenceId,
		draftRevision: toCampaignLogDraftRevisionView(record.draftRevision)
	};
}

function toSessionUnpublishedDraftDeletionReadinessView(
	record: Extract<SessionUnpublishedDraftDeletionReadinessRecord, { status: 'ready' }>
): SessionUnpublishedDraftDeletionReadinessView {
	return {
		campaignId: record.campaignId,
		sessionId: record.sessionId,
		title: record.title,
		productAccessibleMaterials: [...record.productAccessibleMaterials],
		...(record.activeProcessing === undefined
			? {}
			: { activeProcessing: { activeStep: record.activeProcessing.activeStep } })
	};
}

function toUnpublishedSessionDeletionView(
	deletion: UnpublishedSessionDeletion,
	abandonedProcessing?: Extract<
		DeleteUnpublishedSessionDraftResultRecord,
		{ status: 'deleted' }
	>['abandonedProcessing']
): UnpublishedSessionDeletionView {
	return {
		campaignId: deletion.campaignId,
		sessionId: deletion.sessionId,
		deletedAt: deletion.deletedAt,
		deletedBy: deletion.deletedBy,
		...(abandonedProcessing === undefined
			? deletion.abandonedProcessing === undefined
				? {}
				: { abandonedProcessing: { activeStep: deletion.abandonedProcessing.activeStep } }
			: { abandonedProcessing: { activeStep: abandonedProcessing.activeStep } })
	};
}

function toVocabularyHintView(hint: CampaignVocabularyHint): CampaignVocabularyHintView {
	return { ...hint };
}

function normalizeVocabularyHintText(text: string): string | null {
	const normalized = text.trim();
	return normalized.length > 0 ? normalized : null;
}

function authenticatedPersonIdOrDenied(person: AuthenticatedPerson | null) {
	return person?.personId ?? null;
}
