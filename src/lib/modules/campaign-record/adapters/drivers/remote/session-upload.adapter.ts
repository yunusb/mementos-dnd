import type { CampaignRecordServiceApi } from '$lib/modules/campaign-record/core/api';
import type {
	AbortSessionAudioUploadResult,
	CampaignRecordAccessDeniedResult,
	CompleteSessionAudioUploadResult,
	InitiateSessionAudioUploadResult,
	InspectSessionAudioUploadAvailabilityResult,
	ProcessingAllowanceInsufficientResult,
	ProcessingAvailabilityUnavailableResult,
	ReadSessionAudioUploadStateResult,
	SessionAudioUploadFailureResult,
	UploadRequestThrottledResult
} from '$lib/modules/campaign-record/core/results';
import type {
	RetainedRawAudioReference,
	SessionAudioFileCandidate,
	SessionAudioUploadRejectionReason,
	SessionAudioUploadState
} from '$lib/modules/campaign-record/core/domain/entities';
import { authenticatedPerson } from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignSessionId,
	sessionAudioUploadAttemptId,
	type SessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import { InvalidCampaignRecordValueError } from '$lib/modules/campaign-record/core/domain/errors';
import type { CompletedUploadPart } from '$lib/modules/campaign-record/core/spi';

export interface AuthenticatedUploadCaller {
	personId: string;
	uploadLimitExempt?: boolean;
}

export type UploadRemoteFailureCode =
	| 'ACCESS_DENIED'
	| 'INVALID_INPUT'
	| 'UNSUPPORTED_FORMAT'
	| 'FILE_TOO_LARGE'
	| 'DURATION_TOO_LONG'
	| 'INCOMPLETE_MULTIPART_UPLOAD'
	| 'UPLOAD_LIMIT_EXCEEDED'
	| 'UPLOAD_NOT_FOUND'
	| 'UPLOAD_ABORTED'
	| 'UPLOAD_NOT_PENDING'
	| 'PROCESSING_ALLOWANCE_INSUFFICIENT'
	| 'PROCESSING_AVAILABILITY_UNAVAILABLE'
	| 'REQUEST_THROTTLED';

export interface UploadRemoteAccessDenied {
	ok: false;
	code: 'ACCESS_DENIED';
	accessReason: CampaignRecordAccessDeniedResult['accessReason'];
	denialBehavior: CampaignRecordAccessDeniedResult['denialBehavior'];
}

export interface UploadRemoteFailure {
	ok: false;
	code: Exclude<
		UploadRemoteFailureCode,
		| 'ACCESS_DENIED'
		| 'PROCESSING_ALLOWANCE_INSUFFICIENT'
		| 'PROCESSING_AVAILABILITY_UNAVAILABLE'
		| 'REQUEST_THROTTLED'
	>;
}

export interface UploadRemoteAllowanceInsufficient {
	ok: false;
	code: 'PROCESSING_ALLOWANCE_INSUFFICIENT';
	remainingAudioSeconds: number;
	nextAudioRenewalAt: string | null;
}

export interface UploadRemoteAvailabilityUnavailable {
	ok: false;
	code: 'PROCESSING_AVAILABILITY_UNAVAILABLE';
}

export interface UploadRemoteRequestThrottled {
	ok: false;
	code: 'REQUEST_THROTTLED';
	retryAt: string;
}

export type UploadRemoteFailureResult =
	| UploadRemoteAccessDenied
	| UploadRemoteFailure
	| UploadRemoteAllowanceInsufficient
	| UploadRemoteAvailabilityUnavailable
	| UploadRemoteRequestThrottled;

export interface RemoteSessionAudioFile {
	fileName: string;
	contentType: string;
	sizeBytes: number;
	partCount: number;
}

export type RemoteSessionAudioUpload =
	| {
			state: 'pending_multipart_upload';
			campaignId: string;
			sessionId: string;
			uploadAttemptId: string;
			file: RemoteSessionAudioFile;
			initiatedAt: string;
	  }
	| {
			state: 'uploaded';
			campaignId: string;
			sessionId: string;
			uploadAttemptId: string;
			file: RemoteSessionAudioFile;
			rawAudio: RemoteRetainedRawAudioReference;
			uploadedAt: string;
	  }
	| {
			state: 'rejected';
			campaignId: string;
			sessionId: string;
			uploadAttemptId: string;
			file: RemoteSessionAudioFile;
			rejectionReason: SessionAudioUploadRejectionReason;
			rejectedAt: string;
	  }
	| {
			state: 'aborted';
			campaignId: string;
			sessionId: string;
			uploadAttemptId: string;
			file: RemoteSessionAudioFile;
			abortedAt: string;
	  }
	| {
			state: 'failed_validation';
			campaignId: string;
			sessionId: string;
			uploadAttemptId: string;
			file: RemoteSessionAudioFile;
			validationFailureReason: SessionAudioUploadRejectionReason;
			failedAt: string;
	  };

export interface RemoteRetainedRawAudioReference {
	referenceId: string;
	fileName: string;
	contentType: string;
	sizeBytes: number;
	durationSeconds?: number;
}

export interface RemoteMultipartUploadPartInstruction {
	partNumber: number;
	uploadToken: string;
	expiresAt: string;
}

export interface RemoteMultipartUploadInstructions {
	uploadAttemptId: string;
	parts: RemoteMultipartUploadPartInstruction[];
	expiresAt: string;
}

export interface UploadLocalSessionAudioPartRemoteResult {
	ok: true;
	part: CompletedUploadPart;
}

export type InitiateSessionAudioUploadRemoteResult =
	| {
			ok: true;
			upload: RemoteSessionAudioUpload;
			uploadInstructions: RemoteMultipartUploadInstructions;
	  }
	| UploadRemoteFailureResult;

export type SessionAudioUploadMutationRemoteResult =
	| {
			ok: true;
			upload: RemoteSessionAudioUpload;
	  }
	| UploadRemoteFailureResult;

export type ReadSessionAudioUploadStateRemoteResult =
	| {
			ok: true;
			upload: RemoteSessionAudioUpload;
	  }
	| UploadRemoteFailureResult;

export type InspectSessionAudioUploadAvailabilityRemoteResult =
	| {
			ok: true;
			availability: {
				state: 'appears_available' | 'known_insufficient' | 'indeterminate';
				estimatedAudioSeconds: number | null;
				remainingAudioSeconds: number;
				nextAudioRenewalAt: string | null;
			};
	  }
	| UploadRemoteAccessDenied
	| UploadRemoteAvailabilityUnavailable
	| { ok: false; code: 'INVALID_INPUT' };

export type LocalSessionAudioPartUploadRemoteResult =
	| UploadLocalSessionAudioPartRemoteResult
	| UploadRemoteFailureResult;

export interface CampaignRecordUploadRemoteHandlers {
	inspectSessionAudioUploadAvailability(
		input: unknown
	): Promise<InspectSessionAudioUploadAvailabilityRemoteResult>;
	initiateSessionAudioUpload(input: unknown): Promise<InitiateSessionAudioUploadRemoteResult>;
	uploadLocalSessionAudioPart(input: unknown): Promise<LocalSessionAudioPartUploadRemoteResult>;
	completeSessionAudioUpload(input: unknown): Promise<SessionAudioUploadMutationRemoteResult>;
	abortSessionAudioUpload(input: unknown): Promise<SessionAudioUploadMutationRemoteResult>;
	readSessionAudioUploadState(input: unknown): Promise<ReadSessionAudioUploadStateRemoteResult>;
}

export interface LocalSessionAudioPartUploader {
	uploadPart(input: {
		uploadAttemptId: SessionAudioUploadAttemptId;
		partNumber: number;
		uploadToken: string;
		sizeBytes: number;
		value?: Uint8Array;
	}): Promise<CompletedUploadPart>;
}

export interface CampaignRecordUploadRemoteHandlerDependencies {
	campaignRecord: CampaignRecordServiceApi;
	localPartUploader?: LocalSessionAudioPartUploader;
	getCaller(): Promise<AuthenticatedUploadCaller | null> | AuthenticatedUploadCaller | null;
}

export function createCampaignRecordUploadRemoteHandlers(
	dependencies: CampaignRecordUploadRemoteHandlerDependencies
): CampaignRecordUploadRemoteHandlers {
	return {
		inspectSessionAudioUploadAvailability: async (input) => {
			const parsed = parseAvailabilityInput(input);
			if (parsed === null) return { ok: false, code: 'INVALID_INPUT' };

			const person = callerToPerson(await dependencies.getCaller());
			const result = await tryMapInvalidInput(() =>
				dependencies.campaignRecord.inspectSessionAudioUploadAvailability({
					person,
					campaignId: campaignId(parsed.campaignId),
					sessionId: campaignSessionId(parsed.sessionId),
					estimatedAudioSeconds: parsed.estimatedAudioSeconds
				})
			);
			return result === null ? { ok: false, code: 'INVALID_INPUT' } : mapAvailabilityResult(result);
		},
		initiateSessionAudioUpload: async (input) => {
			const parsed = parseInitiateInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const actor = callerToUploadActor(await dependencies.getCaller());
			const result = await tryMapInvalidInput(() =>
				dependencies.campaignRecord.initiateSessionAudioUpload({
					actor,
					campaignId: campaignId(parsed.campaignId),
					sessionId: campaignSessionId(parsed.sessionId),
					file: parsed.file,
					estimatedAudioSeconds: parsed.estimatedAudioSeconds
				})
			);
			if (result === null) {
				return invalidInput();
			}

			return mapInitiateResult(result);
		},
		uploadLocalSessionAudioPart: async (input) => {
			const parsed = parseLocalUploadPartInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const readState = await tryMapInvalidInput(() =>
				dependencies.campaignRecord.readSessionAudioUploadState({
					person,
					campaignId: campaignId(parsed.campaignId),
					sessionId: campaignSessionId(parsed.sessionId),
					uploadAttemptId: sessionAudioUploadAttemptId(parsed.uploadAttemptId)
				})
			);
			if (readState === null) {
				return invalidInput();
			}

			if (!readState.ok) {
				return readState.reason === 'not_found'
					? { ok: false, code: 'UPLOAD_NOT_FOUND' }
					: accessDenied(readState);
			}

			if (readState.upload.state === 'aborted') {
				return { ok: false, code: 'UPLOAD_ABORTED' };
			}

			if (readState.upload.state !== 'pending_multipart_upload') {
				return { ok: false, code: 'UPLOAD_NOT_PENDING' };
			}

			try {
				const part = await dependencies.localPartUploader?.uploadPart({
					uploadAttemptId: sessionAudioUploadAttemptId(parsed.uploadAttemptId),
					partNumber: parsed.partNumber,
					uploadToken: parsed.uploadToken,
					sizeBytes: parsed.sizeBytes,
					value: parsed.value
				});

				return part === undefined
					? { ok: false, code: 'INCOMPLETE_MULTIPART_UPLOAD' }
					: { ok: true, part };
			} catch {
				return { ok: false, code: 'INCOMPLETE_MULTIPART_UPLOAD' };
			}
		},
		completeSessionAudioUpload: async (input) => {
			const parsed = parseCompleteInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const actor = callerToUploadActor(await dependencies.getCaller());
			const result = await tryMapInvalidInput(() =>
				dependencies.campaignRecord.completeSessionAudioUpload({
					actor,
					campaignId: campaignId(parsed.campaignId),
					sessionId: campaignSessionId(parsed.sessionId),
					uploadAttemptId: sessionAudioUploadAttemptId(parsed.uploadAttemptId),
					completedParts: parsed.completedParts
				})
			);
			if (result === null) {
				return invalidInput();
			}

			return mapMutationResult(result);
		},
		abortSessionAudioUpload: async (input) => {
			const parsed = parseUploadAttemptInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const actor = callerToUploadActor(await dependencies.getCaller());
			const result = await tryMapInvalidInput(() =>
				dependencies.campaignRecord.abortSessionAudioUpload({
					actor,
					campaignId: campaignId(parsed.campaignId),
					sessionId: campaignSessionId(parsed.sessionId),
					uploadAttemptId: sessionAudioUploadAttemptId(parsed.uploadAttemptId)
				})
			);
			if (result === null) {
				return invalidInput();
			}

			return mapMutationResult(result);
		},
		readSessionAudioUploadState: async (input) => {
			const parsed = parseUploadAttemptInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await tryMapInvalidInput(() =>
				dependencies.campaignRecord.readSessionAudioUploadState({
					person,
					campaignId: campaignId(parsed.campaignId),
					sessionId: campaignSessionId(parsed.sessionId),
					uploadAttemptId: sessionAudioUploadAttemptId(parsed.uploadAttemptId)
				})
			);
			if (result === null) {
				return invalidInput();
			}

			return mapReadStateResult(result);
		}
	};
}

function mapAvailabilityResult(
	result: InspectSessionAudioUploadAvailabilityResult
): InspectSessionAudioUploadAvailabilityRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			availability: { ...result.availability }
		};
	}
	if (result.reason === 'access_denied') return accessDenied(result);
	return { ok: false, code: 'PROCESSING_AVAILABILITY_UNAVAILABLE' };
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

function mapInitiateResult(
	result: InitiateSessionAudioUploadResult
): InitiateSessionAudioUploadRemoteResult {
	if (!result.ok) {
		return mapFailure(result);
	}

	return {
		ok: true,
		upload: mapUpload(result.upload),
		uploadInstructions: {
			uploadAttemptId: String(result.uploadInstructions.uploadAttemptId),
			parts: result.uploadInstructions.parts.map((part) => ({ ...part })),
			expiresAt: result.uploadInstructions.expiresAt
		}
	};
}

function mapMutationResult(
	result: CompleteSessionAudioUploadResult | AbortSessionAudioUploadResult
): SessionAudioUploadMutationRemoteResult {
	if (!result.ok) {
		return mapFailure(result);
	}

	return {
		ok: true,
		upload: mapUpload(result.upload)
	};
}

function mapReadStateResult(
	result: ReadSessionAudioUploadStateResult
): ReadSessionAudioUploadStateRemoteResult {
	if (result.ok) {
		return {
			ok: true,
			upload: mapUpload(result.upload)
		};
	}

	if (result.reason === 'not_found') {
		return { ok: false, code: 'UPLOAD_NOT_FOUND' };
	}

	return accessDenied(result);
}

function mapFailure(
	result:
		| CampaignRecordAccessDeniedResult
		| SessionAudioUploadFailureResult
		| ProcessingAllowanceInsufficientResult
		| ProcessingAvailabilityUnavailableResult
		| UploadRequestThrottledResult
): UploadRemoteFailureResult {
	if (result.reason === 'access_denied') {
		return accessDenied(result);
	}
	if (result.reason === 'processing_allowance_insufficient') {
		return {
			ok: false,
			code: 'PROCESSING_ALLOWANCE_INSUFFICIENT',
			remainingAudioSeconds: result.remainingAudioSeconds,
			nextAudioRenewalAt: result.nextAudioRenewalAt
		};
	}
	if (result.reason === 'processing_availability_unavailable') {
		return { ok: false, code: 'PROCESSING_AVAILABILITY_UNAVAILABLE' };
	}
	if (result.reason === 'request_throttled') {
		return { ok: false, code: 'REQUEST_THROTTLED', retryAt: result.retryAt };
	}

	return {
		ok: false,
		code: uploadFailureCode(result.reason)
	};
}

function uploadFailureCode(reason: SessionAudioUploadRejectionReason): UploadRemoteFailure['code'] {
	switch (reason) {
		case 'unsupported_format':
			return 'UNSUPPORTED_FORMAT';
		case 'file_too_large':
			return 'FILE_TOO_LARGE';
		case 'duration_too_long':
			return 'DURATION_TOO_LONG';
		case 'incomplete_multipart_upload':
			return 'INCOMPLETE_MULTIPART_UPLOAD';
		case 'upload_limit_exceeded':
			return 'UPLOAD_LIMIT_EXCEEDED';
		case 'upload_attempt_not_found':
			return 'UPLOAD_NOT_FOUND';
		case 'upload_aborted':
			return 'UPLOAD_ABORTED';
		case 'upload_not_pending':
			return 'UPLOAD_NOT_PENDING';
	}
}

function accessDenied(result: CampaignRecordAccessDeniedResult): UploadRemoteAccessDenied {
	return {
		ok: false,
		code: 'ACCESS_DENIED',
		accessReason: result.accessReason,
		denialBehavior: result.denialBehavior
	};
}

function mapUpload(upload: SessionAudioUploadState): RemoteSessionAudioUpload {
	const base = {
		campaignId: String(upload.campaignId),
		sessionId: String(upload.sessionId),
		uploadAttemptId: String(upload.uploadAttemptId),
		file: mapFile(upload.file)
	};

	switch (upload.state) {
		case 'pending_multipart_upload':
			return {
				...base,
				state: upload.state,
				initiatedAt: upload.initiatedAt
			};
		case 'uploaded':
			return {
				...base,
				state: upload.state,
				rawAudio: mapRawAudio(upload.rawAudio),
				uploadedAt: upload.uploadedAt
			};
		case 'rejected':
			return {
				...base,
				state: upload.state,
				rejectionReason: upload.rejectionReason,
				rejectedAt: upload.rejectedAt
			};
		case 'aborted':
			return {
				...base,
				state: upload.state,
				abortedAt: upload.abortedAt
			};
		case 'failed_validation':
			return {
				...base,
				state: upload.state,
				validationFailureReason: upload.validationFailureReason,
				failedAt: upload.failedAt
			};
	}
}

function mapFile(file: SessionAudioFileCandidate): RemoteSessionAudioFile {
	return { ...file };
}

function mapRawAudio(rawAudio: RetainedRawAudioReference): RemoteRetainedRawAudioReference {
	return {
		referenceId: rawAudio.referenceId,
		fileName: rawAudio.fileName,
		contentType: rawAudio.contentType,
		sizeBytes: rawAudio.sizeBytes,
		durationSeconds: rawAudio.durationSeconds
	};
}

function callerToUploadActor(caller: AuthenticatedUploadCaller | null) {
	return {
		person: callerToPerson(caller),
		uploadLimitExempt: caller?.uploadLimitExempt ?? false
	};
}

function callerToPerson(caller: AuthenticatedUploadCaller | null) {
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

function parseInitiateInput(input: unknown): {
	campaignId: string;
	sessionId: string;
	file: SessionAudioFileCandidate;
	estimatedAudioSeconds: number | null;
} | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const session = parseSessionInput(input);
	const file = parseFile(input.file);

	if (session === null || file === null) {
		return null;
	}

	const estimatedAudioSeconds = optionalNonNegativeSafeInteger(input.estimatedAudioSeconds);
	if (estimatedAudioSeconds === undefined) return null;

	return { ...session, file, estimatedAudioSeconds };
}

function parseAvailabilityInput(input: unknown): {
	campaignId: string;
	sessionId: string;
	estimatedAudioSeconds: number | null;
} | null {
	if (!isPlainRecord(input)) return null;
	const session = parseSessionInput(input);
	const estimatedAudioSeconds = optionalNonNegativeSafeInteger(input.estimatedAudioSeconds);
	return session === null || estimatedAudioSeconds === undefined
		? null
		: { ...session, estimatedAudioSeconds };
}

function parseCompleteInput(input: unknown): {
	campaignId: string;
	sessionId: string;
	uploadAttemptId: string;
	completedParts: CompletedUploadPart[];
} | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const attempt = parseUploadAttemptInput(input);
	const completedParts = parseCompletedParts(input.completedParts);

	if (attempt === null || completedParts === null) {
		return null;
	}

	return {
		...attempt,
		completedParts
	};
}

function parseLocalUploadPartInput(input: unknown): {
	campaignId: string;
	sessionId: string;
	uploadAttemptId: string;
	partNumber: number;
	uploadToken: string;
	sizeBytes: number;
	value?: Uint8Array;
} | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const attempt = parseUploadAttemptInput(input);
	const partNumber = positiveSafeInteger(input.partNumber);
	const uploadToken = nonEmptyString(input.uploadToken);
	const sizeBytes = nonNegativeSafeInteger(input.sizeBytes);
	const value = optionalUint8Array(input.value);

	if (
		attempt === null ||
		partNumber === null ||
		uploadToken === null ||
		sizeBytes === null ||
		value === null
	) {
		return null;
	}

	return {
		...attempt,
		partNumber,
		uploadToken,
		sizeBytes,
		...(value === undefined ? {} : { value })
	};
}

function parseUploadAttemptInput(
	input: unknown
): { campaignId: string; sessionId: string; uploadAttemptId: string } | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const session = parseSessionInput(input);
	const uploadAttemptId = nonEmptyString(input.uploadAttemptId);

	if (session === null || uploadAttemptId === null) {
		return null;
	}

	return { ...session, uploadAttemptId };
}

function parseSessionInput(input: Record<string, unknown>) {
	const campaignIdValue = nonEmptyString(input.campaignId);
	const sessionIdValue = nonEmptyString(input.sessionId);

	return campaignIdValue === null || sessionIdValue === null
		? null
		: {
				campaignId: campaignIdValue,
				sessionId: sessionIdValue
			};
}

function parseFile(input: unknown): SessionAudioFileCandidate | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const fileName = nonEmptyString(input.fileName);
	const contentType = nonEmptyString(input.contentType);
	const sizeBytes = nonNegativeSafeInteger(input.sizeBytes);
	const partCount = nonNegativeSafeInteger(input.partCount);

	if (fileName === null || contentType === null || sizeBytes === null || partCount === null) {
		return null;
	}

	return { fileName, contentType, sizeBytes, partCount };
}

function parseCompletedParts(input: unknown): CompletedUploadPart[] | null {
	if (!Array.isArray(input)) {
		return null;
	}

	const parts: CompletedUploadPart[] = [];

	for (const item of input) {
		if (!isPlainRecord(item)) {
			return null;
		}

		const partNumber = positiveSafeInteger(item.partNumber);
		const etag = nonEmptyString(item.etag);
		const sizeBytes = nonNegativeSafeInteger(item.sizeBytes);

		if (partNumber === null || etag === null || sizeBytes === null) {
			return null;
		}

		parts.push({ partNumber, etag, sizeBytes });
	}

	return parts;
}

function invalidInput(): UploadRemoteFailure {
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

function nonNegativeSafeInteger(input: unknown): number | null {
	return typeof input === 'number' && Number.isSafeInteger(input) && input >= 0 ? input : null;
}

function optionalNonNegativeSafeInteger(input: unknown): number | null | undefined {
	if (input === undefined || input === null) return null;
	return typeof input === 'number' && Number.isSafeInteger(input) && input >= 0 ? input : undefined;
}

function positiveSafeInteger(input: unknown): number | null {
	return typeof input === 'number' && Number.isSafeInteger(input) && input > 0 ? input : null;
}

function optionalUint8Array(input: unknown): Uint8Array | undefined | null {
	if (input === undefined) {
		return undefined;
	}

	return input instanceof Uint8Array ? input : null;
}
