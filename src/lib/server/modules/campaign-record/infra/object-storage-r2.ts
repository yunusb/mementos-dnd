import type { SessionAudioFileCandidate } from '$lib/modules/campaign-record/core/domain/entities';
import type {
	CompletedMultipartUpload,
	CompletedUploadPart,
	MultipartObjectStoragePort,
	MultipartUploadInitiation,
	MultipartUploadInstructions,
	UploadAttemptLookup
} from '$lib/modules/campaign-record/core/spi';
import type {
	CampaignId,
	CampaignSessionId,
	SessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';

import { rawAudioReferenceIdForUpload, rawAudioStorageKey } from './upload-storage-names';

export interface R2MultipartUploadLike {
	readonly key: string;
	readonly uploadId: string;
	uploadPart(partNumber: number, value: Uint8Array): Promise<{ etag: string }>;
	complete(parts: CompletedUploadPart[]): Promise<unknown>;
	abort(): Promise<void>;
}

export interface R2BucketLike {
	createMultipartUpload(key: string): Promise<R2MultipartUploadLike>;
	resumeMultipartUpload(key: string, uploadId: string): R2MultipartUploadLike;
}

export interface R2MultipartPartToken {
	partNumber: number;
	uploadToken: string;
}

export interface R2MultipartUploadStateRecord {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	uploadAttemptId: SessionAudioUploadAttemptId;
	file: SessionAudioFileCandidate;
	storageKey: string;
	uploadId: string;
	initiatedAt: string;
	expiresAt: string;
	partTokens: R2MultipartPartToken[];
}

export interface R2MultipartUploadStateStore {
	savePendingMultipartUpload(record: R2MultipartUploadStateRecord): Promise<void> | void;
	getPendingMultipartUpload(
		lookup: UploadAttemptLookup
	): Promise<R2MultipartUploadStateRecord | null> | R2MultipartUploadStateRecord | null;
	findPendingMultipartUploadByToken(
		uploadToken: string
	): Promise<R2MultipartUploadStateRecord | null> | R2MultipartUploadStateRecord | null;
	deletePendingMultipartUpload(lookup: UploadAttemptLookup): Promise<void> | void;
}

export class InMemoryR2MultipartUploadStateStore implements R2MultipartUploadStateStore {
	private readonly byAttemptId = new Map<string, R2MultipartUploadStateRecord>();
	private readonly uploadTokenToAttemptId = new Map<string, string>();

	savePendingMultipartUpload(record: R2MultipartUploadStateRecord): void {
		this.byAttemptId.set(String(record.uploadAttemptId), record);

		for (const partToken of record.partTokens) {
			this.uploadTokenToAttemptId.set(partToken.uploadToken, String(record.uploadAttemptId));
		}
	}

	getPendingMultipartUpload(lookup: UploadAttemptLookup): R2MultipartUploadStateRecord | null {
		return this.byAttemptId.get(String(lookup.uploadAttemptId)) ?? null;
	}

	findPendingMultipartUploadByToken(uploadToken: string): R2MultipartUploadStateRecord | null {
		const uploadAttemptId = this.uploadTokenToAttemptId.get(uploadToken);

		return uploadAttemptId === undefined ? null : (this.byAttemptId.get(uploadAttemptId) ?? null);
	}

	deletePendingMultipartUpload(lookup: UploadAttemptLookup): void {
		const record = this.byAttemptId.get(String(lookup.uploadAttemptId));

		if (record !== undefined) {
			for (const partToken of record.partTokens) {
				this.uploadTokenToAttemptId.delete(partToken.uploadToken);
			}
		}

		this.byAttemptId.delete(String(lookup.uploadAttemptId));
	}
}

export interface R2PartUploadInput {
	uploadToken: string;
	value: Uint8Array;
}

export interface R2MultipartObjectStorageAdapterOptions {
	bucket: R2BucketLike;
	stateStore: R2MultipartUploadStateStore;
	uploadTtlSeconds?: number;
	createUploadToken?: (input: {
		uploadAttemptId: SessionAudioUploadAttemptId;
		partNumber: number;
	}) => string;
}

export class R2MultipartObjectStorageAdapter implements MultipartObjectStoragePort {
	private readonly bucket: R2BucketLike;
	private readonly stateStore: R2MultipartUploadStateStore;
	private readonly uploadTtlSeconds: number;
	private readonly createUploadToken: (input: {
		uploadAttemptId: SessionAudioUploadAttemptId;
		partNumber: number;
	}) => string;

	constructor(options: R2MultipartObjectStorageAdapterOptions) {
		this.bucket = options.bucket;
		this.stateStore = options.stateStore;
		this.uploadTtlSeconds = options.uploadTtlSeconds ?? 15 * 60;
		this.createUploadToken =
			options.createUploadToken ??
			(({ uploadAttemptId, partNumber }) =>
				`r2-part-${String(uploadAttemptId)}-${partNumber}-${crypto.randomUUID()}`);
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
		const multipartUpload = await this.bucket.createMultipartUpload(storageKey);
		const parts = Array.from({ length: initiation.file.partCount }, (_, index) => {
			const partNumber = index + 1;
			return {
				partNumber,
				uploadToken: this.createUploadToken({
					uploadAttemptId: initiation.uploadAttemptId,
					partNumber
				}),
				expiresAt
			};
		});

		await this.stateStore.savePendingMultipartUpload({
			campaignId: initiation.campaignId,
			sessionId: initiation.sessionId,
			uploadAttemptId: initiation.uploadAttemptId,
			file: { ...initiation.file },
			storageKey,
			uploadId: multipartUpload.uploadId,
			initiatedAt: initiation.initiatedAt,
			expiresAt,
			partTokens: parts.map(({ partNumber, uploadToken }) => ({ partNumber, uploadToken }))
		});

		return {
			uploadAttemptId: initiation.uploadAttemptId,
			parts,
			expiresAt
		};
	}

	async uploadPart(input: R2PartUploadInput): Promise<CompletedUploadPart> {
		const record = await this.stateStore.findPendingMultipartUploadByToken(input.uploadToken);

		if (record === null) {
			throw new Error('Unknown R2 multipart upload token');
		}

		const token = record.partTokens.find(
			(candidate) => candidate.uploadToken === input.uploadToken
		);

		if (token === undefined) {
			throw new Error('Unknown R2 multipart upload token');
		}

		const upload = this.bucket.resumeMultipartUpload(record.storageKey, record.uploadId);
		const uploaded = await upload.uploadPart(token.partNumber, input.value);

		return {
			partNumber: token.partNumber,
			etag: uploaded.etag,
			sizeBytes: input.value.byteLength
		};
	}

	async completeMultipartUpload(
		completion: UploadAttemptLookup & {
			completedParts: readonly CompletedUploadPart[];
		}
	): Promise<CompletedMultipartUpload> {
		const record = await this.stateStore.getPendingMultipartUpload(completion);

		if (record === null || !hasRequiredParts(record, completion.completedParts)) {
			return { ok: false, reason: 'incomplete_multipart_upload' };
		}

		const upload = this.bucket.resumeMultipartUpload(record.storageKey, record.uploadId);
		await upload.complete(completion.completedParts.map((part) => ({ ...part })));
		await this.stateStore.deletePendingMultipartUpload(completion);

		return {
			ok: true,
			retainedObject: {
				referenceId: rawAudioReferenceIdForUpload(record.uploadAttemptId),
				storageKey: record.storageKey,
				fileName: record.file.fileName,
				contentType: record.file.contentType,
				sizeBytes: record.file.sizeBytes
			}
		};
	}

	async abortMultipartUpload(lookup: UploadAttemptLookup): Promise<void> {
		const record = await this.stateStore.getPendingMultipartUpload(lookup);

		if (record === null) {
			return;
		}

		const upload = this.bucket.resumeMultipartUpload(record.storageKey, record.uploadId);
		await upload.abort();
		await this.stateStore.deletePendingMultipartUpload(lookup);
	}
}

function hasRequiredParts(
	record: R2MultipartUploadStateRecord,
	completedParts: readonly CompletedUploadPart[]
): boolean {
	if (completedParts.length !== record.partTokens.length) {
		return false;
	}

	for (const partToken of record.partTokens) {
		if (!completedParts.some((part) => part.partNumber === partToken.partNumber)) {
			return false;
		}
	}

	return true;
}

function expiresAtFrom(initiatedAt: string, ttlSeconds: number): string {
	return new Date(Date.parse(initiatedAt) + ttlSeconds * 1000).toISOString();
}
