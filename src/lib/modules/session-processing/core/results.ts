import type {
	DraftCampaignLogOutcome,
	DraftTranscriptOutcome,
	ProcessingJobStatus,
	ProcessingStep
} from './domain/entities';
import type {
	MarkProcessingAllowanceOutcomeUnknownResult,
	ProcessingAllowanceAvailability,
	ReconcileProcessingAllowanceResult,
	ReleaseProcessingAllowanceResult,
	ReserveProcessingAllowanceResult
} from './allowance';

export type {
	MarkProcessingAllowanceOutcomeUnknownResult,
	ProcessingAllowanceAvailability,
	ReconcileProcessingAllowanceResult,
	ReleaseProcessingAllowanceResult,
	ReserveProcessingAllowanceResult
} from './allowance';

export interface SessionProcessingStepSuccessResult {
	ok: true;
}

export interface SessionProcessingTranscriptionSuccessResult {
	ok: true;
	transcript: DraftTranscriptOutcome;
}

export interface SessionProcessingCampaignLogSuccessResult {
	ok: true;
	campaignLog: DraftCampaignLogOutcome;
}

export interface SessionProcessingProviderUnavailableResult {
	ok: false;
	reason: 'provider_unavailable';
	step: ProcessingStep;
}

export interface SessionProcessingRetryNotAllowedResult {
	ok: false;
	reason: 'retry_not_allowed';
	step: ProcessingStep;
}

export type SessionProcessingStepResult =
	| SessionProcessingStepSuccessResult
	| SessionProcessingTranscriptionSuccessResult
	| SessionProcessingCampaignLogSuccessResult
	| SessionProcessingProviderUnavailableResult
	| SessionProcessingRetryNotAllowedResult;

export interface ProcessingStatusChangeSuccessResult {
	ok: true;
	status: ProcessingJobStatus;
}

export interface InspectProcessingStatusSuccessResult {
	ok: true;
	status: ProcessingJobStatus | null;
}

export type ProcessingStatusChangeResult = ProcessingStatusChangeSuccessResult;

export type InspectProcessingStatusResult = InspectProcessingStatusSuccessResult;

export type SessionProcessingResult =
	| SessionProcessingStepResult
	| ProcessingStatusChangeResult
	| InspectProcessingStatusResult
	| ProcessingAllowanceAvailability
	| ReserveProcessingAllowanceResult
	| ReconcileProcessingAllowanceResult
	| ReleaseProcessingAllowanceResult
	| MarkProcessingAllowanceOutcomeUnknownResult;
