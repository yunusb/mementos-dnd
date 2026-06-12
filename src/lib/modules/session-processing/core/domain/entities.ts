import type {
	CampaignId,
	CampaignSessionId,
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
	| 'failed';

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
	| TranscriptSpeakerLabel;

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
