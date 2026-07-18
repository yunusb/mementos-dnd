import type {
	AuthenticatedPersonId,
	CampaignId,
	CampaignRecordVersionNumber,
	CampaignLogDraftRevisionId,
	CampaignSessionId,
	CampaignVocabularyHintId,
	SessionAudioUploadAttemptId,
	PublishedSessionRecordId
} from './value-objects';
import { InvalidCampaignRecordValueError } from './errors';

export const campaignMaterialTypes = [
	'raw_audio',
	'draft_transcript',
	'draft_campaign_log',
	'published_session_record'
] as const;

export type CampaignRecordMaterialType = (typeof campaignMaterialTypes)[number];

export type CampaignRecordMaterialAction = 'read';

export type CampaignVocabularyHintsAction = 'read' | 'maintain';

export type CampaignRecordProcessingFailedStep = 'transcription' | 'campaign_log_generation';

export type CampaignRecordActiveProcessingStep = 'transcription' | 'campaign_log_generation';

export interface AuthenticatedPerson {
	personId: AuthenticatedPersonId;
}

export interface CampaignRecordUploadActor {
	person: AuthenticatedPerson | null;
}

export interface CampaignSummary {
	campaignId: CampaignId;
	title: string;
}

export interface CampaignSessionReference {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export type UnpublishedSessionDeletionMaterialClass =
	| 'raw_audio'
	| 'draft_transcript'
	| 'draft_campaign_log'
	| 'draft_revision';

export interface UnpublishedSessionDeletion extends CampaignSessionReference {
	deletedAt: string;
	deletedBy: AuthenticatedPersonId;
	abandonedProcessing?: {
		activeStep: CampaignRecordActiveProcessingStep;
	};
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

export type DraftTranscriptSpeakerLabelState = 'best_effort' | 'unavailable';

export interface DraftTranscriptSpeakerLabel {
	kind: 'named' | 'placeholder';
	label: string;
}

export interface DraftTranscriptSegment {
	text: string;
	startOffsetSeconds?: number;
	endOffsetSeconds?: number;
	speakerLabel?: DraftTranscriptSpeakerLabel;
}

export interface DraftTranscript {
	content: string;
	language?: string;
	updatedAt?: string;
	sourceRawAudioReferenceId?: string;
	speakerLabelState?: DraftTranscriptSpeakerLabelState;
	segments?: readonly DraftTranscriptSegment[];
}

export interface StructuredDraftTranscript extends DraftTranscript {
	speakerLabelState: DraftTranscriptSpeakerLabelState;
	segments: readonly DraftTranscriptSegment[];
}

export interface DraftTranscriptMaterial {
	materialType: 'draft_transcript';
	transcript: DraftTranscript;
}

export interface StructuredDraftTranscriptMaterial {
	materialType: 'draft_transcript';
	transcript: StructuredDraftTranscript;
}

export interface DraftTranscriptMaterialWrite extends CampaignSessionReference {
	transcript: StructuredDraftTranscript;
}

export interface DraftCampaignLogMaterial {
	materialType: 'draft_campaign_log';
	campaignLog: DraftCampaignLog;
}

export type DraftCampaignLogSchemaVersion = 'campaign_log.v1';
export type DraftCampaignLogConfidence = 'low' | 'medium' | 'high';

export interface DraftCampaignLogSourceReference {
	transcriptSegmentId?: string;
	startOffsetSeconds?: number;
	endOffsetSeconds?: number;
}

export interface DraftCampaignLogRecap {
	title?: string;
	description: string;
	confidence?: DraftCampaignLogConfidence;
	sourceReferences?: readonly DraftCampaignLogSourceReference[];
}

export interface DraftCampaignLogSectionItem {
	title?: string;
	name?: string;
	description: string;
	involvedNames?: readonly string[];
	confidence?: DraftCampaignLogConfidence;
	sourceReferences?: readonly DraftCampaignLogSourceReference[];
}

export interface DraftCampaignLogUncertainty {
	description: string;
	confidence?: DraftCampaignLogConfidence;
	sourceReferences?: readonly DraftCampaignLogSourceReference[];
}

export interface DraftCampaignLogSections {
	recap: DraftCampaignLogRecap;
	keyEvents: readonly DraftCampaignLogSectionItem[];
	npcsEncountered: readonly DraftCampaignLogSectionItem[];
	locationsVisited: readonly DraftCampaignLogSectionItem[];
	questUpdates: readonly DraftCampaignLogSectionItem[];
	lootRewards: readonly DraftCampaignLogSectionItem[];
	characterMoments: readonly DraftCampaignLogSectionItem[];
	unresolvedQuestions: readonly DraftCampaignLogSectionItem[];
	nextSessionHooks: readonly DraftCampaignLogSectionItem[];
}

export interface DraftCampaignLog {
	title?: string;
	content: string;
	updatedAt?: string;
	schemaVersion?: DraftCampaignLogSchemaVersion;
	language?: string;
	sourceTranscriptReferenceId?: string;
	isOfficial?: false;
	sections?: DraftCampaignLogSections;
	uncertainties?: readonly DraftCampaignLogUncertainty[];
}

export interface StructuredDraftCampaignLog extends DraftCampaignLog {
	schemaVersion: DraftCampaignLogSchemaVersion;
	language: string;
	isOfficial: false;
	sections: DraftCampaignLogSections;
	uncertainties: readonly DraftCampaignLogUncertainty[];
}

export interface StructuredDraftCampaignLogMaterial {
	materialType: 'draft_campaign_log';
	campaignLog: StructuredDraftCampaignLog;
}

export interface DraftCampaignLogMaterialWrite extends CampaignSessionReference {
	campaignLog: StructuredDraftCampaignLog;
}

export type CampaignLogDraftRevisionOrigin = 'generated' | 'member_saved' | 'correction_started';

export interface CampaignLogDraftRevisionMetadata extends CampaignSessionReference {
	revisionId: CampaignLogDraftRevisionId;
	origin: CampaignLogDraftRevisionOrigin;
	createdAt: string;
	createdBy?: AuthenticatedPersonId;
}

export interface CampaignLogDraftRevision extends CampaignLogDraftRevisionMetadata {
	campaignLog: StructuredDraftCampaignLog;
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

export interface PublishedSessionRecordVersion extends PublishedSessionRecord {
	publishedBy: AuthenticatedPersonId;
	sourceDraftRevisionId: CampaignLogDraftRevisionId;
	supportingTranscriptSnapshotReferenceId: string;
}

export interface PublishedSessionRecordCorrectionSource {
	correctionDraftRevisionId: CampaignLogDraftRevisionId;
	sourcePublishedRecord: PublishedSessionRecordVersion;
}

export interface CorrectedPublishedSessionRecordVersion extends PublishedSessionRecordVersion {
	correctionSource: PublishedSessionRecordCorrectionSource;
}

export interface SessionCorrectionDraft extends CampaignSessionReference {
	sourcePublishedRecord: PublishedSessionRecordVersion;
	supportingTranscriptSnapshotReferenceId: string;
	draftRevision: CampaignLogDraftRevision;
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
	| 'upload_attempt_not_found'
	| 'upload_aborted'
	| 'upload_not_pending';

/** Kept only so pre-US-026 rejected upload records remain readable. */
export type StoredSessionAudioUploadRejectionReason =
	| SessionAudioUploadRejectionReason
	| 'upload_limit_exceeded';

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
	rejectionReason: StoredSessionAudioUploadRejectionReason;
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

export function campaignSummary(input: { campaignId: CampaignId; title: string }): CampaignSummary {
	return {
		campaignId: input.campaignId,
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
	| CampaignSummary
	| CampaignSessionSummary
	| CampaignVocabularyHint
	| CampaignSessionMaterials
	| CampaignRecordMaterial
	| DraftTranscript
	| StructuredDraftTranscript
	| DraftTranscriptSegment
	| DraftTranscriptMaterialWrite
	| DraftCampaignLog
	| StructuredDraftCampaignLog
	| DraftCampaignLogSectionItem
	| DraftCampaignLogMaterialWrite
	| CampaignLogDraftRevisionMetadata
	| CampaignLogDraftRevision
	| PublishedSessionRecord
	| PublishedSessionRecordVersion
	| CorrectedPublishedSessionRecordVersion
	| UnpublishedSessionDeletion
	| SessionAudioUploadState;

export function draftTranscriptMaterial(input: {
	segments: readonly DraftTranscriptSegment[];
	language?: string;
	updatedAt?: string;
	sourceRawAudioReferenceId?: string;
}): StructuredDraftTranscriptMaterial {
	const segments = normalizeTranscriptSegments(input.segments);

	return {
		materialType: 'draft_transcript',
		transcript: {
			content: segments.map((segment) => segment.text).join('\n'),
			language:
				input.language === undefined ? undefined : nonEmptyString('language', input.language),
			updatedAt:
				input.updatedAt === undefined ? undefined : nonEmptyString('updatedAt', input.updatedAt),
			sourceRawAudioReferenceId:
				input.sourceRawAudioReferenceId === undefined
					? undefined
					: nonEmptyString('sourceRawAudioReferenceId', input.sourceRawAudioReferenceId),
			speakerLabelState: speakerLabelState(segments),
			segments
		}
	};
}

export function draftCampaignLogMaterial(input: {
	schemaVersion: DraftCampaignLogSchemaVersion;
	language: string;
	sections: DraftCampaignLogSections;
	uncertainties: readonly DraftCampaignLogUncertainty[];
	title?: string;
	updatedAt?: string;
	sourceTranscriptReferenceId?: string;
}): StructuredDraftCampaignLogMaterial {
	if (input.schemaVersion !== 'campaign_log.v1') {
		throw new InvalidCampaignRecordValueError('schemaVersion');
	}

	const sections = normalizeCampaignLogSections(input.sections);
	const uncertainties = normalizeCampaignLogUncertainties(input.uncertainties);

	return {
		materialType: 'draft_campaign_log',
		campaignLog: {
			...(input.title === undefined ? {} : { title: nonEmptyString('title', input.title) }),
			content: campaignLogContent(sections),
			updatedAt:
				input.updatedAt === undefined ? undefined : nonEmptyString('updatedAt', input.updatedAt),
			schemaVersion: input.schemaVersion,
			language: nonEmptyString('language', input.language),
			sourceTranscriptReferenceId:
				input.sourceTranscriptReferenceId === undefined
					? undefined
					: nonEmptyString('sourceTranscriptReferenceId', input.sourceTranscriptReferenceId),
			isOfficial: false,
			sections,
			uncertainties
		}
	};
}

function normalizeCampaignLogSections(
	sections: DraftCampaignLogSections
): DraftCampaignLogSections {
	if (sections === undefined || sections === null) {
		throw new InvalidCampaignRecordValueError('sections');
	}

	return {
		recap: normalizeCampaignLogRecap(sections.recap),
		keyEvents: normalizeCampaignLogItems('keyEvents', sections.keyEvents),
		npcsEncountered: normalizeCampaignLogItems('npcsEncountered', sections.npcsEncountered),
		locationsVisited: normalizeCampaignLogItems('locationsVisited', sections.locationsVisited),
		questUpdates: normalizeCampaignLogItems('questUpdates', sections.questUpdates),
		lootRewards: normalizeCampaignLogItems('lootRewards', sections.lootRewards),
		characterMoments: normalizeCampaignLogItems('characterMoments', sections.characterMoments),
		unresolvedQuestions: normalizeCampaignLogItems(
			'unresolvedQuestions',
			sections.unresolvedQuestions
		),
		nextSessionHooks: normalizeCampaignLogItems('nextSessionHooks', sections.nextSessionHooks)
	};
}

function normalizeCampaignLogRecap(recap: DraftCampaignLogRecap): DraftCampaignLogRecap {
	if (recap === undefined || recap === null) {
		throw new InvalidCampaignRecordValueError('sections.recap');
	}

	return {
		...(recap.title === undefined
			? {}
			: { title: nonEmptyString('sections.recap.title', recap.title) }),
		description: nonEmptyString('sections.recap.description', recap.description),
		...(recap.confidence === undefined
			? {}
			: { confidence: normalizeConfidence('sections.recap.confidence', recap.confidence) }),
		...(recap.sourceReferences === undefined
			? {}
			: {
					sourceReferences: normalizeSourceReferences(
						'sections.recap.sourceReferences',
						recap.sourceReferences
					)
				})
	};
}

function normalizeCampaignLogItems(
	fieldName: string,
	items: readonly DraftCampaignLogSectionItem[]
): readonly DraftCampaignLogSectionItem[] {
	if (!Array.isArray(items)) {
		throw new InvalidCampaignRecordValueError(`sections.${fieldName}`);
	}

	return items.map((item, index) =>
		normalizeCampaignLogItem(`sections.${fieldName}.${index}`, item)
	);
}

function normalizeCampaignLogItem(
	fieldName: string,
	item: DraftCampaignLogSectionItem
): DraftCampaignLogSectionItem {
	if (item === undefined || item === null) {
		throw new InvalidCampaignRecordValueError(fieldName);
	}

	return {
		...(item.title === undefined
			? {}
			: { title: nonEmptyString(`${fieldName}.title`, item.title) }),
		...(item.name === undefined ? {} : { name: nonEmptyString(`${fieldName}.name`, item.name) }),
		description: nonEmptyString(`${fieldName}.description`, item.description),
		...(item.involvedNames === undefined
			? {}
			: {
					involvedNames: item.involvedNames.map((name) =>
						nonEmptyString(`${fieldName}.involvedNames`, name)
					)
				}),
		...(item.confidence === undefined
			? {}
			: { confidence: normalizeConfidence(`${fieldName}.confidence`, item.confidence) }),
		...(item.sourceReferences === undefined
			? {}
			: {
					sourceReferences: normalizeSourceReferences(
						`${fieldName}.sourceReferences`,
						item.sourceReferences
					)
				})
	};
}

function normalizeCampaignLogUncertainties(
	uncertainties: readonly DraftCampaignLogUncertainty[]
): readonly DraftCampaignLogUncertainty[] {
	if (!Array.isArray(uncertainties)) {
		throw new InvalidCampaignRecordValueError('uncertainties');
	}

	return uncertainties.map((uncertainty, index) => {
		if (uncertainty === undefined || uncertainty === null) {
			throw new InvalidCampaignRecordValueError(`uncertainties.${index}`);
		}

		return {
			description: nonEmptyString(`uncertainties.${index}.description`, uncertainty.description),
			...(uncertainty.confidence === undefined
				? {}
				: {
						confidence: normalizeConfidence(
							`uncertainties.${index}.confidence`,
							uncertainty.confidence
						)
					}),
			...(uncertainty.sourceReferences === undefined
				? {}
				: {
						sourceReferences: normalizeSourceReferences(
							`uncertainties.${index}.sourceReferences`,
							uncertainty.sourceReferences
						)
					})
		};
	});
}

function normalizeSourceReferences(
	fieldName: string,
	sourceReferences: readonly DraftCampaignLogSourceReference[]
): readonly DraftCampaignLogSourceReference[] {
	if (!Array.isArray(sourceReferences)) {
		throw new InvalidCampaignRecordValueError(fieldName);
	}

	return sourceReferences.map((reference, index) => {
		if (reference === undefined || reference === null) {
			throw new InvalidCampaignRecordValueError(`${fieldName}.${index}`);
		}

		const normalized: DraftCampaignLogSourceReference = {};

		if (reference.transcriptSegmentId !== undefined) {
			normalized.transcriptSegmentId = nonEmptyString(
				`${fieldName}.${index}.transcriptSegmentId`,
				reference.transcriptSegmentId
			);
		}

		if (reference.startOffsetSeconds !== undefined) {
			normalized.startOffsetSeconds = nonNegativeNumber(
				`${fieldName}.${index}.startOffsetSeconds`,
				reference.startOffsetSeconds
			);
		}

		if (reference.endOffsetSeconds !== undefined) {
			normalized.endOffsetSeconds = nonNegativeNumber(
				`${fieldName}.${index}.endOffsetSeconds`,
				reference.endOffsetSeconds
			);
		}

		if (
			normalized.startOffsetSeconds !== undefined &&
			normalized.endOffsetSeconds !== undefined &&
			normalized.endOffsetSeconds < normalized.startOffsetSeconds
		) {
			throw new InvalidCampaignRecordValueError(`${fieldName}.${index}.endOffsetSeconds`);
		}

		if (Object.keys(normalized).length === 0) {
			throw new InvalidCampaignRecordValueError(`${fieldName}.${index}`);
		}

		return normalized;
	});
}

function normalizeConfidence(
	fieldName: string,
	confidence: DraftCampaignLogConfidence
): DraftCampaignLogConfidence {
	if (confidence !== 'low' && confidence !== 'medium' && confidence !== 'high') {
		throw new InvalidCampaignRecordValueError(fieldName);
	}

	return confidence;
}

function campaignLogContent(sections: DraftCampaignLogSections): string {
	return [
		`Recap\n${sections.recap.description}`,
		sectionContent('Key events', sections.keyEvents),
		sectionContent('NPCs encountered', sections.npcsEncountered),
		sectionContent('Locations visited', sections.locationsVisited),
		sectionContent('Quest updates', sections.questUpdates),
		sectionContent('Loot / rewards', sections.lootRewards),
		sectionContent('Character moments', sections.characterMoments),
		sectionContent('Unresolved questions', sections.unresolvedQuestions),
		sectionContent('Next-session hooks', sections.nextSessionHooks)
	].join('\n\n');
}

function sectionContent(label: string, items: readonly DraftCampaignLogSectionItem[]): string {
	if (items.length === 0) {
		return `${label}\nNo entries detected in this draft.`;
	}

	return `${label}\n${items
		.map((item) => {
			const title = item.title ?? item.name;
			return title === undefined ? item.description : `${title}: ${item.description}`;
		})
		.join('\n')}`;
}

function normalizeTranscriptSegments(
	segments: readonly DraftTranscriptSegment[]
): readonly DraftTranscriptSegment[] {
	if (segments.length === 0) {
		throw new InvalidCampaignRecordValueError('segments');
	}

	return segments.map((segment) => {
		const normalized: DraftTranscriptSegment = {
			text: nonEmptyString('segment.text', segment.text)
		};

		if (segment.startOffsetSeconds !== undefined) {
			normalized.startOffsetSeconds = nonNegativeNumber(
				'segment.startOffsetSeconds',
				segment.startOffsetSeconds
			);
		}

		if (segment.endOffsetSeconds !== undefined) {
			normalized.endOffsetSeconds = nonNegativeNumber(
				'segment.endOffsetSeconds',
				segment.endOffsetSeconds
			);
		}

		if (
			normalized.startOffsetSeconds !== undefined &&
			normalized.endOffsetSeconds !== undefined &&
			normalized.endOffsetSeconds < normalized.startOffsetSeconds
		) {
			throw new InvalidCampaignRecordValueError('segment.endOffsetSeconds');
		}

		if (segment.speakerLabel !== undefined) {
			normalized.speakerLabel = {
				kind: segment.speakerLabel.kind,
				label: nonEmptyString('segment.speakerLabel.label', segment.speakerLabel.label)
			};
		}

		return normalized;
	});
}

function speakerLabelState(
	segments: readonly DraftTranscriptSegment[]
): DraftTranscriptSpeakerLabelState {
	return segments.some((segment) => segment.speakerLabel !== undefined)
		? 'best_effort'
		: 'unavailable';
}

function nonEmptyString(fieldName: string, value: string): string {
	const normalized = value.trim();

	if (normalized.length === 0) {
		throw new InvalidCampaignRecordValueError(fieldName);
	}

	return normalized;
}

function nonNegativeNumber(fieldName: string, value: number): number {
	if (!Number.isFinite(value) || value < 0) {
		throw new InvalidCampaignRecordValueError(fieldName);
	}

	return value;
}
