import type {
	CampaignId,
	CampaignSessionId,
	CampaignLogDraftReferenceId,
	ProcessingAttemptId,
	ProcessingJobId,
	TranscriptDraftReferenceId
} from './value-objects';
import { InvalidSessionProcessingValueError } from '../errors';

export type ProcessingStep = 'transcription' | 'campaign_log_generation';
export type ProcessingStatusCode =
	| 'transcribing'
	| 'generating_campaign_log'
	| 'ready_for_review'
	| 'failed'
	| 'abandoned';

export interface ProcessingJobReference {
	jobId: ProcessingJobId;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface ProcessingAttemptReference extends ProcessingJobReference {
	attemptId: ProcessingAttemptId;
}

export interface ProcessingJobStatus extends ProcessingJobReference {
	status: ProcessingStatusCode;
	updatedAt: string;
	failedStep?: ProcessingStep;
	failureClass?: string;
	failureReason?: string;
	abandonedStep?: ProcessingStep;
	abandonedAt?: string;
	abandonedBy?: string;
}

export interface PreferredVocabularyTerm {
	text: string;
}

export interface VocabularyContext {
	primaryLanguage: string;
	preferredVocabulary: readonly PreferredVocabularyTerm[];
}

export interface ProcessingRawAudioReference {
	referenceId: string;
	storageKey: string;
	fileName: string;
	contentType: string;
	sizeBytes: number;
	durationSeconds?: number;
}

export interface TranscriptProcessingReference {
	transcriptReferenceId: TranscriptDraftReferenceId;
	language: string;
}

export type TranscriptSpeakerLabelState = 'best_effort' | 'unavailable';

export interface TranscriptSpeakerLabel {
	kind: 'named' | 'placeholder';
	label: string;
}

export interface DraftTranscriptSegment {
	text: string;
	startOffsetSeconds?: number;
	endOffsetSeconds?: number;
	speakerLabel?: TranscriptSpeakerLabel;
}

export interface DraftTranscriptOutcome extends ProcessingAttemptReference {
	transcriptReferenceId: TranscriptDraftReferenceId;
	sourceRawAudioReferenceId: string;
	language: string;
	producedAt: string;
	speakerLabelState: TranscriptSpeakerLabelState;
	segments: readonly DraftTranscriptSegment[];
}

export interface DraftTranscriptOutcomeInput extends ProcessingAttemptReference {
	transcriptReferenceId: TranscriptDraftReferenceId;
	sourceRawAudioReferenceId: string;
	language: string;
	producedAt: string;
	segments: readonly DraftTranscriptSegment[];
}

export type CampaignLogSchemaVersion = 'campaign_log.v1';
export type CampaignLogConfidence = 'low' | 'medium' | 'high';

export interface DraftCampaignLogSourceReference {
	transcriptSegmentId?: string;
	startOffsetSeconds?: number;
	endOffsetSeconds?: number;
}

export interface DraftCampaignLogRecap {
	title?: string;
	description: string;
	confidence?: CampaignLogConfidence;
	sourceReferences?: readonly DraftCampaignLogSourceReference[];
}

export interface DraftCampaignLogSectionItem {
	title?: string;
	name?: string;
	description: string;
	involvedNames?: readonly string[];
	confidence?: CampaignLogConfidence;
	sourceReferences?: readonly DraftCampaignLogSourceReference[];
}

export interface DraftCampaignLogUncertainty {
	description: string;
	confidence?: CampaignLogConfidence;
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

export interface DraftCampaignLogOutcome extends ProcessingAttemptReference {
	campaignLogReferenceId: CampaignLogDraftReferenceId;
	sourceTranscriptReferenceId: TranscriptDraftReferenceId;
	schemaVersion: CampaignLogSchemaVersion;
	language: string;
	producedAt: string;
	sections: DraftCampaignLogSections;
	uncertainties: readonly DraftCampaignLogUncertainty[];
}

export interface DraftCampaignLogOutcomeInput extends ProcessingAttemptReference {
	campaignLogReferenceId: CampaignLogDraftReferenceId;
	sourceTranscriptReferenceId: TranscriptDraftReferenceId;
	schemaVersion: CampaignLogSchemaVersion;
	language: string;
	producedAt: string;
	sections: DraftCampaignLogSections;
	uncertainties: readonly DraftCampaignLogUncertainty[];
}

export type SessionProcessingEntity =
	| ProcessingJobReference
	| ProcessingAttemptReference
	| ProcessingJobStatus
	| PreferredVocabularyTerm
	| VocabularyContext
	| ProcessingRawAudioReference
	| TranscriptProcessingReference
	| DraftTranscriptOutcome
	| DraftTranscriptSegment
	| TranscriptSpeakerLabel
	| DraftCampaignLogOutcome
	| DraftCampaignLogSectionItem
	| DraftCampaignLogUncertainty;

export function draftTranscriptOutcome(input: DraftTranscriptOutcomeInput): DraftTranscriptOutcome {
	return {
		jobId: input.jobId,
		attemptId: input.attemptId,
		campaignId: input.campaignId,
		sessionId: input.sessionId,
		transcriptReferenceId: input.transcriptReferenceId,
		sourceRawAudioReferenceId: nonEmptyString(
			'sourceRawAudioReferenceId',
			input.sourceRawAudioReferenceId
		),
		language: nonEmptyString('language', input.language),
		producedAt: nonEmptyString('producedAt', input.producedAt),
		speakerLabelState: speakerLabelState(input.segments),
		segments: normalizeTranscriptSegments(input.segments)
	};
}

export function draftCampaignLogOutcome(
	input: DraftCampaignLogOutcomeInput
): DraftCampaignLogOutcome {
	if (input.schemaVersion !== 'campaign_log.v1') {
		throw new InvalidSessionProcessingValueError('schemaVersion');
	}

	return {
		jobId: input.jobId,
		attemptId: input.attemptId,
		campaignId: input.campaignId,
		sessionId: input.sessionId,
		campaignLogReferenceId: input.campaignLogReferenceId,
		sourceTranscriptReferenceId: input.sourceTranscriptReferenceId,
		schemaVersion: input.schemaVersion,
		language: nonEmptyString('language', input.language),
		producedAt: nonEmptyString('producedAt', input.producedAt),
		sections: normalizeCampaignLogSections(input.sections),
		uncertainties: normalizeCampaignLogUncertainties(input.uncertainties)
	};
}

function normalizeCampaignLogSections(
	sections: DraftCampaignLogSections
): DraftCampaignLogSections {
	if (sections === undefined || sections === null) {
		throw new InvalidSessionProcessingValueError('sections');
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
		throw new InvalidSessionProcessingValueError('sections.recap');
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
		throw new InvalidSessionProcessingValueError(`sections.${fieldName}`);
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
		throw new InvalidSessionProcessingValueError(fieldName);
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
		throw new InvalidSessionProcessingValueError('uncertainties');
	}

	return uncertainties.map((uncertainty, index) => {
		if (uncertainty === undefined || uncertainty === null) {
			throw new InvalidSessionProcessingValueError(`uncertainties.${index}`);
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
		throw new InvalidSessionProcessingValueError(fieldName);
	}

	return sourceReferences.map((reference, index) => {
		if (reference === undefined || reference === null) {
			throw new InvalidSessionProcessingValueError(`${fieldName}.${index}`);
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
			throw new InvalidSessionProcessingValueError(`${fieldName}.${index}.endOffsetSeconds`);
		}

		if (Object.keys(normalized).length === 0) {
			throw new InvalidSessionProcessingValueError(`${fieldName}.${index}`);
		}

		return normalized;
	});
}

function normalizeConfidence(
	fieldName: string,
	confidence: CampaignLogConfidence
): CampaignLogConfidence {
	if (confidence !== 'low' && confidence !== 'medium' && confidence !== 'high') {
		throw new InvalidSessionProcessingValueError(fieldName);
	}

	return confidence;
}

function normalizeTranscriptSegments(
	segments: readonly DraftTranscriptSegment[]
): readonly DraftTranscriptSegment[] {
	if (segments.length === 0) {
		throw new InvalidSessionProcessingValueError('segments');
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
			throw new InvalidSessionProcessingValueError('segment.endOffsetSeconds');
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
): TranscriptSpeakerLabelState {
	return segments.some((segment) => segment.speakerLabel !== undefined)
		? 'best_effort'
		: 'unavailable';
}

function nonEmptyString(fieldName: string, value: string): string {
	const normalized = value.trim();

	if (normalized.length === 0) {
		throw new InvalidSessionProcessingValueError(fieldName);
	}

	return normalized;
}

function nonNegativeNumber(fieldName: string, value: number): number {
	if (!Number.isFinite(value) || value < 0) {
		throw new InvalidSessionProcessingValueError(fieldName);
	}

	return value;
}
