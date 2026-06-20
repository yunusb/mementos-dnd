import type {
	CompletedMultipartUpload,
	CompletedUploadPart,
	MultipartObjectStoragePort,
	MultipartUploadInitiation,
	MultipartUploadInstructions,
	MultipartUploadPartInstruction,
	UploadAttemptLookup
} from '$lib/modules/campaign-record/core/spi';
import type {
	CampaignId,
	CampaignSessionId,
	SessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import type { SessionAudioFileCandidate } from '$lib/modules/campaign-record/core/domain/entities';

import { rawAudioReferenceIdForUpload, rawAudioStorageKey } from './upload-storage-names';

type LocalMultipartUploadStatus = 'pending' | 'completed' | 'aborted' | 'abandoned';

interface LocalMultipartUploadState {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	uploadAttemptId: SessionAudioUploadAttemptId;
	file: SessionAudioFileCandidate;
	initiatedAt: string;
	expiresAt: string;
	status: LocalMultipartUploadStatus;
	storageKey: string;
	partInstructions: MultipartUploadPartInstruction[];
	uploadedParts: Map<number, CompletedUploadPart>;
}

export interface LocalMultipartPartUploadInput {
	uploadAttemptId: SessionAudioUploadAttemptId;
	partNumber: number;
	uploadToken: string;
	sizeBytes: number;
	value?: Uint8Array;
	etag?: string;
}

export interface LocalMultipartCleanupSignal {
	uploadAttemptId: SessionAudioUploadAttemptId;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	storageKey: string;
	reason: 'expired_multipart_upload';
	recordedAt: string;
}

export interface FakeLocalMultipartObjectStorageAdapterOptions {
	now?: () => string;
	uploadTtlSeconds?: number;
}

export class FakeLocalMultipartObjectStorageAdapter implements MultipartObjectStoragePort {
	readonly cleanupSignals: LocalMultipartCleanupSignal[] = [];

	private readonly uploads = new Map<string, LocalMultipartUploadState>();
	private readonly now: () => string;
	private readonly uploadTtlSeconds: number;

	constructor(options: FakeLocalMultipartObjectStorageAdapterOptions = {}) {
		this.now = options.now ?? (() => new Date().toISOString());
		this.uploadTtlSeconds = options.uploadTtlSeconds ?? 15 * 60;
	}

	async initiateMultipartUpload(
		initiation: MultipartUploadInitiation
	): Promise<MultipartUploadInstructions> {
		const expiresAt = expiresAtFrom(initiation.initiatedAt, this.uploadTtlSeconds);
		const storageKey = rawAudioStorageKey({
			campaignId: initiation.campaignId,
			sessionId: initiation.sessionId,
			uploadAttemptId: initiation.uploadAttemptId,
			fileName: initiation.file.fileName
		});
		const partInstructions = Array.from({ length: initiation.file.partCount }, (_, index) => {
			const partNumber = index + 1;
			return {
				partNumber,
				uploadToken: `local-${String(initiation.uploadAttemptId)}-part-${partNumber}-token`,
				expiresAt
			};
		});

		this.uploads.set(String(initiation.uploadAttemptId), {
			campaignId: initiation.campaignId,
			sessionId: initiation.sessionId,
			uploadAttemptId: initiation.uploadAttemptId,
			file: { ...initiation.file },
			initiatedAt: initiation.initiatedAt,
			expiresAt,
			status: 'pending',
			storageKey,
			partInstructions,
			uploadedParts: new Map()
		});

		return {
			uploadAttemptId: initiation.uploadAttemptId,
			parts: partInstructions.map((part) => ({ ...part })),
			expiresAt
		};
	}

	async uploadPart(input: LocalMultipartPartUploadInput): Promise<CompletedUploadPart> {
		const upload = this.requireUpload(input.uploadAttemptId);
		const instruction = upload.partInstructions.find(
			(part) => part.partNumber === input.partNumber
		);

		if (instruction === undefined || instruction.uploadToken !== input.uploadToken) {
			throw new Error(`Invalid local multipart upload token for part ${input.partNumber}`);
		}

		if (upload.status !== 'pending') {
			throw new Error(`Cannot upload part for ${upload.status} local multipart upload`);
		}

		const completedPart = {
			partNumber: input.partNumber,
			etag:
				input.etag ??
				`local-etag-${String(input.uploadAttemptId)}-${input.partNumber}-${input.sizeBytes}`,
			sizeBytes: input.sizeBytes
		};
		upload.uploadedParts.set(input.partNumber, completedPart);

		return { ...completedPart };
	}

	async completeMultipartUpload(
		completion: UploadAttemptLookup & {
			completedParts: readonly CompletedUploadPart[];
		}
	): Promise<CompletedMultipartUpload> {
		const upload = this.uploads.get(String(completion.uploadAttemptId));

		if (upload === undefined || upload.status !== 'pending') {
			return { ok: false, reason: 'incomplete_multipart_upload' };
		}

		if (!hasAllRequiredParts(upload, completion.completedParts)) {
			return { ok: false, reason: 'incomplete_multipart_upload' };
		}

		upload.status = 'completed';

		return {
			ok: true,
			retainedObject: {
				referenceId: rawAudioReferenceIdForUpload(upload.uploadAttemptId),
				storageKey: upload.storageKey,
				fileName: upload.file.fileName,
				contentType: upload.file.contentType,
				sizeBytes: upload.file.sizeBytes
			}
		};
	}

	async abortMultipartUpload(lookup: UploadAttemptLookup): Promise<void> {
		const upload = this.uploads.get(String(lookup.uploadAttemptId));

		if (upload !== undefined && upload.status === 'pending') {
			upload.status = 'aborted';
		}
	}

	cleanupExpiredMultipartUploads(cutoff: string = this.now()): LocalMultipartCleanupSignal[] {
		const newSignals: LocalMultipartCleanupSignal[] = [];

		for (const upload of this.uploads.values()) {
			if (upload.status !== 'pending' || Date.parse(upload.expiresAt) > Date.parse(cutoff)) {
				continue;
			}

			upload.status = 'abandoned';

			const signal = {
				uploadAttemptId: upload.uploadAttemptId,
				campaignId: upload.campaignId,
				sessionId: upload.sessionId,
				storageKey: upload.storageKey,
				reason: 'expired_multipart_upload' as const,
				recordedAt: cutoff
			};
			this.cleanupSignals.push(signal);
			newSignals.push(signal);
		}

		return newSignals;
	}

	private requireUpload(uploadAttemptId: SessionAudioUploadAttemptId): LocalMultipartUploadState {
		const upload = this.uploads.get(String(uploadAttemptId));

		if (upload === undefined) {
			throw new Error(`Unknown local multipart upload ${String(uploadAttemptId)}`);
		}

		return upload;
	}
}

function hasAllRequiredParts(
	upload: LocalMultipartUploadState,
	completedParts: readonly CompletedUploadPart[]
): boolean {
	if (completedParts.length !== upload.partInstructions.length) {
		return false;
	}

	for (const instruction of upload.partInstructions) {
		const completedPart = completedParts.find((part) => part.partNumber === instruction.partNumber);
		const uploadedPart = upload.uploadedParts.get(instruction.partNumber);

		if (
			completedPart === undefined ||
			uploadedPart === undefined ||
			completedPart.etag !== uploadedPart.etag ||
			completedPart.sizeBytes !== uploadedPart.sizeBytes
		) {
			return false;
		}
	}

	return true;
}

function expiresAtFrom(initiatedAt: string, ttlSeconds: number): string {
	return new Date(Date.parse(initiatedAt) + ttlSeconds * 1000).toISOString();
}
