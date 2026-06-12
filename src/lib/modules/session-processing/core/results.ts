import type { ProcessingJobStatus, ProcessingStep } from './domain/entities';

export interface SessionProcessingStepSuccessResult {
	ok: true;
}

export interface SessionProcessingProviderUnavailableResult {
	ok: false;
	reason: 'provider_unavailable';
	step: ProcessingStep;
}

export type SessionProcessingStepResult =
	| SessionProcessingStepSuccessResult
	| SessionProcessingProviderUnavailableResult;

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
	| InspectProcessingStatusResult;
