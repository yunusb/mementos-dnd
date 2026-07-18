import type {
	CampaignRecordRetainedAudioRecoveryApi,
	CampaignRecordServiceApi
} from '$lib/modules/campaign-record/core/api';
import type {
	CampaignRecordAccessDeniedResult,
	RetryRetainedAudioProcessingResult,
	SessionProcessingActivationResult,
	RetryFailedProcessingStepNotRetryableReason,
	RetryFailedProcessingStepResult
} from '$lib/modules/campaign-record/core/results';
import { InvalidCampaignRecordValueError } from '$lib/modules/campaign-record/core/domain/errors';
import { authenticatedPerson } from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignSessionId
} from '$lib/modules/campaign-record/core/domain/value-objects';

export interface AuthenticatedProcessingCaller {
	personId: string;
}

export type ProcessingRetryRemoteFailureCode =
	| 'ACCESS_DENIED'
	| 'INVALID_INPUT'
	| 'SESSION_NOT_FOUND'
	| 'NOT_RETRYABLE'
	| 'REQUEST_THROTTLED';

export interface ProcessingRetryRemoteAccessDenied {
	ok: false;
	code: 'ACCESS_DENIED';
	accessReason: CampaignRecordAccessDeniedResult['accessReason'];
	denialBehavior: CampaignRecordAccessDeniedResult['denialBehavior'];
}

export interface ProcessingRetryRemoteInvalidInput {
	ok: false;
	code: 'INVALID_INPUT';
}

export interface ProcessingRetryRemoteSessionNotFound {
	ok: false;
	code: 'SESSION_NOT_FOUND';
}

export interface ProcessingRetryRemoteNotRetryable {
	ok: false;
	code: 'NOT_RETRYABLE';
	notRetryableReason: RetryFailedProcessingStepNotRetryableReason;
}

export interface ProcessingRetryRemoteThrottled {
	ok: false;
	code: 'REQUEST_THROTTLED';
	retryAt: string;
}

export type RetryFailedProcessingStepRemoteResult =
	| {
			ok: true;
			retriedStep: 'transcription' | 'campaign_log_generation';
	  }
	| ProcessingRetryRemoteAccessDenied
	| ProcessingRetryRemoteInvalidInput
	| ProcessingRetryRemoteSessionNotFound
	| ProcessingRetryRemoteNotRetryable
	| ProcessingRetryRemoteThrottled;

export interface CampaignRecordProcessingRemoteHandlers {
	retryFailedProcessingStep(input: unknown): Promise<RetryFailedProcessingStepRemoteResult>;
}

export type RetainedAudioRecoveryRemoteResult =
	| { ok: true; processing: SessionProcessingActivationResult }
	| ProcessingRetryRemoteAccessDenied
	| ProcessingRetryRemoteInvalidInput
	| ProcessingRetryRemoteSessionNotFound
	| ProcessingRetryRemoteThrottled
	| { ok: false; code: 'RETAINED_AUDIO_MISSING' };

export interface CampaignRecordRetainedAudioRecoveryRemoteHandlers {
	retryRetainedAudioProcessing(input: unknown): Promise<RetainedAudioRecoveryRemoteResult>;
}

export interface CampaignRecordProcessingRemoteHandlerDependencies {
	campaignRecord: CampaignRecordServiceApi;
	getCaller(): Promise<AuthenticatedProcessingCaller | null> | AuthenticatedProcessingCaller | null;
}

export function createCampaignRecordProcessingRemoteHandlers(
	dependencies: CampaignRecordProcessingRemoteHandlerDependencies
): CampaignRecordProcessingRemoteHandlers {
	return {
		retryFailedProcessingStep: async (input) => {
			const parsed = parseRetryInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await tryMapInvalidInput(() =>
				dependencies.campaignRecord.retryFailedProcessingStep({
					person,
					campaignId: campaignId(parsed.campaignId),
					sessionId: campaignSessionId(parsed.sessionId),
					failedStep: parsed.failedStep
				})
			);
			if (result === null) {
				return invalidInput();
			}

			return mapRetryFailedProcessingStepResult(result);
		}
	};
}

export function createCampaignRecordRetainedAudioRecoveryRemoteHandlers(dependencies: {
	campaignRecord: CampaignRecordRetainedAudioRecoveryApi;
	getCaller(): Promise<AuthenticatedProcessingCaller | null> | AuthenticatedProcessingCaller | null;
}): CampaignRecordRetainedAudioRecoveryRemoteHandlers {
	return {
		retryRetainedAudioProcessing: async (input) => {
			const parsed = parseSessionInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await tryMapInvalidInput(() =>
				dependencies.campaignRecord.retryRetainedAudioProcessing({
					person,
					campaignId: campaignId(parsed.campaignId),
					sessionId: campaignSessionId(parsed.sessionId)
				})
			);
			return result === null ? invalidInput() : mapRetainedAudioRecoveryResult(result);
		}
	};
}

async function tryMapInvalidInput<T>(operation: () => Promise<T>): Promise<T | null> {
	try {
		return await operation();
	} catch (error) {
		if (error instanceof InvalidCampaignRecordValueError) {
			return null;
		}

		throw error;
	}
}

function parseRetryInput(input: unknown): {
	campaignId: string;
	sessionId: string;
	failedStep: 'transcription' | 'campaign_log_generation';
} | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const campaignIdValue = nonEmptyString(input.campaignId);
	const sessionIdValue = nonEmptyString(input.sessionId);
	const failedStepValue = nonEmptyString(input.failedStep);

	if (
		campaignIdValue === null ||
		sessionIdValue === null ||
		!isProcessingFailedStep(failedStepValue)
	) {
		return null;
	}

	return {
		campaignId: campaignIdValue,
		sessionId: sessionIdValue,
		failedStep: failedStepValue
	};
}

function parseSessionInput(input: unknown): { campaignId: string; sessionId: string } | null {
	if (!isPlainRecord(input)) {
		return null;
	}
	const campaignIdValue = nonEmptyString(input.campaignId);
	const sessionIdValue = nonEmptyString(input.sessionId);
	return campaignIdValue === null || sessionIdValue === null
		? null
		: { campaignId: campaignIdValue, sessionId: sessionIdValue };
}

function callerToPerson(caller: AuthenticatedProcessingCaller | null) {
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

function mapRetryFailedProcessingStepResult(
	result: RetryFailedProcessingStepResult
): RetryFailedProcessingStepRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			retriedStep: result.retriedStep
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
		case 'not_retryable':
			return {
				ok: false,
				code: 'NOT_RETRYABLE',
				notRetryableReason: result.notRetryableReason
			};
		case 'invalid_input':
			return invalidInput();
		case 'request_throttled':
			return { ok: false, code: 'REQUEST_THROTTLED', retryAt: result.retryAt };
	}
}

function mapRetainedAudioRecoveryResult(
	result: RetryRetainedAudioProcessingResult
): RetainedAudioRecoveryRemoteResult {
	if (result.ok) {
		return { ok: true, processing: result.processing };
	}
	if (result.reason === 'access_denied') {
		return accessDenied(result);
	}
	if (result.reason === 'not_found') {
		return { ok: false, code: 'SESSION_NOT_FOUND' };
	}
	if (result.reason === 'request_throttled') {
		return { ok: false, code: 'REQUEST_THROTTLED', retryAt: result.retryAt };
	}
	return { ok: false, code: 'RETAINED_AUDIO_MISSING' };
}

function accessDenied(result: CampaignRecordAccessDeniedResult): ProcessingRetryRemoteAccessDenied {
	return {
		ok: false,
		code: 'ACCESS_DENIED',
		accessReason: result.accessReason,
		denialBehavior: result.denialBehavior
	};
}

function invalidInput(): ProcessingRetryRemoteInvalidInput {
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

function isProcessingFailedStep(
	input: string | null
): input is 'transcription' | 'campaign_log_generation' {
	return input === 'transcription' || input === 'campaign_log_generation';
}
