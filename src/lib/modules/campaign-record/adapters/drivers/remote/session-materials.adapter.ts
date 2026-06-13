import type { CampaignRecordServiceApi } from '$lib/modules/campaign-record/core/api';
import type {
	CampaignRecordAccessDeniedResult,
	CorrectDraftTranscriptTextResult,
	MapDraftTranscriptSpeakerLabelsResult,
	OpenCampaignSessionResult,
	SearchDraftTranscriptResult
} from '$lib/modules/campaign-record/core/results';
import type {
	DraftCampaignLogRecap,
	DraftCampaignLogSectionItem,
	DraftCampaignLogSections,
	DraftCampaignLogSourceReference,
	DraftCampaignLogUncertainty
} from '$lib/modules/campaign-record/core/domain/entities';
import type {
	CampaignSessionMaterialView,
	CampaignSessionProcessingStatusView,
	CampaignSessionView,
	DraftTranscriptMaterialView,
	DraftTranscriptSearchMatchView,
	DraftTranscriptSearchView,
	OfficialPublishedSessionRecordSummaryView,
	VisibleCampaignSessionView
} from '$lib/modules/campaign-record/core/views';
import { InvalidCampaignRecordValueError } from '$lib/modules/campaign-record/core/domain/errors';
import { authenticatedPerson } from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignSessionId
} from '$lib/modules/campaign-record/core/domain/value-objects';

export interface AuthenticatedCaller {
	personId: string;
}

export type CampaignRecordRemoteErrorCode =
	| 'ACCESS_DENIED'
	| 'INVALID_INPUT'
	| 'SESSION_NOT_FOUND'
	| 'DRAFT_TRANSCRIPT_UNAVAILABLE';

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

export type CampaignRecordRemoteFailure =
	| CampaignRecordRemoteAccessDenied
	| CampaignRecordRemoteInvalidInput
	| CampaignRecordRemoteSessionNotFound
	| CampaignRecordRemoteDraftTranscriptUnavailable;

export interface RemoteOfficialPublishedSessionRecordSummary {
	recordId: string;
	campaignId: string;
	sessionId: string;
	versionNumber: number;
	title: string;
	publishedAt: string;
	isOfficial: true;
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
}

export interface RemoteVisibleCampaignSessionView {
	campaignId: string;
	sessionId: string;
	title: string;
	latestPublishedRecord: RemoteOfficialPublishedSessionRecordSummary | null;
	processingStatus: RemoteCampaignSessionProcessingStatus | null;
}

export interface RemoteCampaignSessionProcessingStatus {
	status: CampaignSessionProcessingStatusView['status'];
	label: string;
	failedStep?: CampaignSessionProcessingStatusView['failedStep'];
	failedStepLabel?: string;
	updatedAt: string;
}

export type OpenCampaignSessionRemoteResult =
	| {
			ok: true;
			session: RemoteCampaignSessionView;
	  }
	| CampaignRecordRemoteFailure;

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
	openCampaignSession(input: unknown): Promise<OpenCampaignSessionRemoteResult>;
	listVisibleCampaignSessions(input: unknown): Promise<ListVisibleCampaignSessionsRemoteResult>;
	readLatestPublishedSessionRecord(
		input: unknown
	): Promise<ReadLatestPublishedSessionRecordRemoteResult>;
	searchDraftTranscript(input: unknown): Promise<SearchDraftTranscriptRemoteResult>;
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

function mapSession(session: CampaignSessionView): RemoteCampaignSessionView {
	return {
		campaignId: String(session.campaignId),
		sessionId: String(session.sessionId),
		title: session.title,
		materials: session.materials.map(mapMaterial),
		processingStatus:
			session.processingStatus === null ? null : mapProcessingStatus(session.processingStatus)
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
			session.processingStatus === null ? null : mapProcessingStatus(session.processingStatus)
	};
}

function mapProcessingStatus(
	status: CampaignSessionProcessingStatusView
): RemoteCampaignSessionProcessingStatus {
	return {
		status: status.status,
		label: status.label,
		failedStep: status.failedStep,
		failedStepLabel: status.failedStepLabel,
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
