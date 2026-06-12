import type { ProcessingStep } from './domain/entities';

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

export type SessionProcessingResult = SessionProcessingStepResult;
