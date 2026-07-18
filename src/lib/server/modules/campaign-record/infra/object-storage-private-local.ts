import { createHash, randomUUID } from 'node:crypto';
import { mkdir, open, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { SessionAudioFileCandidate } from '$lib/modules/campaign-record/core/domain/entities';
import type { MultipartArtifactCleanupPort } from '$lib/modules/campaign-record/core/multipart-cleanup';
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

import { rawAudioReferenceIdForUpload, rawAudioStorageKey } from './upload-storage-names';

type PrivateLocalMultipartUploadStatus = 'pending' | 'completed';

interface PrivateLocalMultipartPartRecord extends CompletedUploadPart {
	hasBytes: boolean;
}

interface PrivateLocalMultipartUploadStateRecord {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	uploadAttemptId: SessionAudioUploadAttemptId;
	file: SessionAudioFileCandidate;
	initiatedAt: string;
	expiresAt: string;
	status: PrivateLocalMultipartUploadStatus;
	storageKey: string;
	partInstructions: MultipartUploadPartInstruction[];
	uploadedParts: PrivateLocalMultipartPartRecord[];
}

export interface PrivateLocalMultipartPartUploadInput {
	uploadAttemptId: SessionAudioUploadAttemptId;
	partNumber: number;
	uploadToken: string;
	sizeBytes: number;
	value?: Uint8Array;
	etag?: string;
}

export interface PrivateLocalMultipartObjectStorageAdapterOptions {
	rootDirectory: string;
	now?: () => string;
	uploadTtlSeconds?: number;
	createUploadToken?: (input: {
		uploadAttemptId: SessionAudioUploadAttemptId;
		partNumber: number;
	}) => string;
}

export class PrivateLocalMultipartObjectStorageAdapter
	implements MultipartObjectStoragePort, MultipartArtifactCleanupPort
{
	private readonly rootDirectory: string;
	private readonly uploadTtlSeconds: number;
	private readonly createUploadToken: (input: {
		uploadAttemptId: SessionAudioUploadAttemptId;
		partNumber: number;
	}) => string;

	constructor(options: PrivateLocalMultipartObjectStorageAdapterOptions) {
		if (options.rootDirectory.trim() === '') {
			throw new Error('Private local storage root directory is required.');
		}

		this.rootDirectory = path.resolve(options.rootDirectory);
		this.uploadTtlSeconds = options.uploadTtlSeconds ?? 15 * 60;
		this.createUploadToken =
			options.createUploadToken ??
			(({ uploadAttemptId, partNumber }) =>
				`private-local-${String(uploadAttemptId)}-${partNumber}-${randomUUID()}`);
	}

	async initiateMultipartUpload(
		initiation: MultipartUploadInitiation
	): Promise<MultipartUploadInstructions> {
		const uploadDirectory = this.uploadDirectory(initiation.uploadAttemptId);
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
				uploadToken: this.createUploadToken({
					uploadAttemptId: initiation.uploadAttemptId,
					partNumber
				}),
				expiresAt
			};
		});

		await rm(uploadDirectory, { recursive: true, force: true });
		await mkdir(this.partsDirectory(initiation.uploadAttemptId), { recursive: true });
		await this.writeState({
			campaignId: initiation.campaignId,
			sessionId: initiation.sessionId,
			uploadAttemptId: initiation.uploadAttemptId,
			file: { ...initiation.file },
			initiatedAt: initiation.initiatedAt,
			expiresAt,
			status: 'pending',
			storageKey,
			partInstructions,
			uploadedParts: []
		});

		return {
			uploadAttemptId: initiation.uploadAttemptId,
			parts: partInstructions.map((part) => ({ ...part })),
			expiresAt
		};
	}

	async uploadPart(input: PrivateLocalMultipartPartUploadInput): Promise<CompletedUploadPart> {
		const state = await this.readPendingState(input.uploadAttemptId);
		const instruction = state.partInstructions.find((part) => part.partNumber === input.partNumber);

		if (instruction === undefined || instruction.uploadToken !== input.uploadToken) {
			throw new Error(`Invalid private local multipart upload token for part ${input.partNumber}`);
		}
		if (!Number.isSafeInteger(input.sizeBytes) || input.sizeBytes < 0) {
			throw new Error('Private local multipart part size must be a non-negative safe integer.');
		}
		if (input.value !== undefined && input.value.byteLength !== input.sizeBytes) {
			throw new Error('Private local multipart part byte length does not match sizeBytes.');
		}

		const partPath = this.partPath(input.uploadAttemptId, input.partNumber);
		if (input.value === undefined) {
			const file = await open(partPath, 'w');
			try {
				await file.truncate(input.sizeBytes);
			} finally {
				await file.close();
			}
		} else {
			await writeFile(partPath, input.value);
		}

		const completedPart = {
			partNumber: input.partNumber,
			etag: input.etag ?? etagForPart(input),
			sizeBytes: input.sizeBytes,
			hasBytes: input.value !== undefined
		};
		state.uploadedParts = [
			...state.uploadedParts.filter((part) => part.partNumber !== input.partNumber),
			completedPart
		].sort((left, right) => left.partNumber - right.partNumber);
		await this.writeState(state);

		return {
			partNumber: completedPart.partNumber,
			etag: completedPart.etag,
			sizeBytes: completedPart.sizeBytes
		};
	}

	async completeMultipartUpload(
		completion: UploadAttemptLookup & {
			completedParts: readonly CompletedUploadPart[];
		}
	): Promise<CompletedMultipartUpload> {
		const state = await this.readState(completion.uploadAttemptId);
		if (state === null || state.status !== 'pending' || !hasAllRequiredParts(state, completion)) {
			return { ok: false, reason: 'incomplete_multipart_upload' };
		}

		const retainedPath = this.privatePathForStorageKey(state.storageKey);
		await mkdir(path.dirname(retainedPath), { recursive: true });
		await writeRetainedObject({
			retainedPath,
			parts: state.uploadedParts,
			partPath: (partNumber) => this.partPath(state.uploadAttemptId, partNumber)
		});

		const retainedStat = await stat(retainedPath);
		if (retainedStat.size !== state.file.sizeBytes) {
			await rm(retainedPath, { force: true });
			return { ok: false, reason: 'incomplete_multipart_upload' };
		}

		state.status = 'completed';
		await this.writeState(state);
		await rm(this.uploadDirectory(state.uploadAttemptId), { recursive: true, force: true });

		return {
			ok: true,
			retainedObject: {
				referenceId: rawAudioReferenceIdForUpload(state.uploadAttemptId),
				storageKey: state.storageKey,
				fileName: state.file.fileName,
				contentType: state.file.contentType,
				sizeBytes: state.file.sizeBytes
			}
		};
	}

	async abortMultipartUpload(lookup: UploadAttemptLookup): Promise<void> {
		await rm(this.uploadDirectory(lookup.uploadAttemptId), { recursive: true, force: true });
	}

	async scanExpiredMultipartArtifacts(
		input: Parameters<MultipartArtifactCleanupPort['scanExpiredMultipartArtifacts']>[0]
	): ReturnType<MultipartArtifactCleanupPort['scanExpiredMultipartArtifacts']> {
		validateCleanupScan(input);
		const entries = (
			await readdir(this.pendingDirectory(), { withFileTypes: true }).catch(() => [])
		)
			.filter((entry) => entry.isDirectory())
			.sort((left, right) => left.name.localeCompare(right.name));
		const remaining =
			input.afterCursor === null
				? entries
				: entries.filter((entry) => entry.name.localeCompare(input.afterCursor as string) > 0);
		const scanned = remaining.slice(0, input.maxEntries);
		const artifacts = [];
		for (const entry of scanned) {
			const state = await this.readStateFile(
				path.join(this.pendingDirectory(), entry.name, 'state.json')
			);
			if (
				state !== null &&
				state.status === 'pending' &&
				Date.parse(state.expiresAt) <= Date.parse(input.cutoff)
			) {
				artifacts.push({
					campaignId: state.campaignId,
					sessionId: state.sessionId,
					uploadAttemptId: state.uploadAttemptId
				});
			}
		}
		const hasMore = remaining.length > scanned.length;
		return {
			artifacts,
			scannedEntries: scanned.length,
			nextCursor: hasMore ? (scanned.at(-1)?.name ?? input.afterCursor) : null,
			hasMore
		};
	}

	async cleanupMultipartArtifacts(
		artifact: Parameters<MultipartArtifactCleanupPort['cleanupMultipartArtifacts']>[0]
	): ReturnType<MultipartArtifactCleanupPort['cleanupMultipartArtifacts']> {
		const uploadDirectory = this.uploadDirectory(artifact.uploadAttemptId);
		const exists = await stat(uploadDirectory)
			.then(() => true)
			.catch((error: unknown) => {
				if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return false;
				throw error;
			});
		if (!exists) return { outcome: 'already_absent' };
		await rm(uploadDirectory, { recursive: true, force: true });
		return { outcome: 'removed' };
	}

	private async readPendingState(
		uploadAttemptId: SessionAudioUploadAttemptId
	): Promise<PrivateLocalMultipartUploadStateRecord> {
		const state = await this.readState(uploadAttemptId);
		if (state === null || state.status !== 'pending') {
			throw new Error(`Unknown private local multipart upload ${String(uploadAttemptId)}`);
		}
		return state;
	}

	private async readState(
		uploadAttemptId: SessionAudioUploadAttemptId
	): Promise<PrivateLocalMultipartUploadStateRecord | null> {
		return this.readStateFile(this.statePath(uploadAttemptId));
	}

	private async readStateFile(
		statePath: string
	): Promise<PrivateLocalMultipartUploadStateRecord | null> {
		try {
			return JSON.parse(
				await readFile(statePath, 'utf8')
			) as PrivateLocalMultipartUploadStateRecord;
		} catch (error) {
			if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
				return null;
			}
			throw error;
		}
	}

	private async writeState(state: PrivateLocalMultipartUploadStateRecord): Promise<void> {
		await mkdir(this.uploadDirectory(state.uploadAttemptId), { recursive: true });
		await writeFile(this.statePath(state.uploadAttemptId), JSON.stringify(state, null, 2), 'utf8');
	}

	private pendingDirectory(): string {
		return path.join(this.rootDirectory, '.multipart');
	}

	private uploadDirectory(uploadAttemptId: SessionAudioUploadAttemptId): string {
		return path.join(this.pendingDirectory(), safeDirectorySegment(String(uploadAttemptId)));
	}

	private partsDirectory(uploadAttemptId: SessionAudioUploadAttemptId): string {
		return path.join(this.uploadDirectory(uploadAttemptId), 'parts');
	}

	private partPath(uploadAttemptId: SessionAudioUploadAttemptId, partNumber: number): string {
		return path.join(this.partsDirectory(uploadAttemptId), `${partNumber}.part`);
	}

	private statePath(uploadAttemptId: SessionAudioUploadAttemptId): string {
		return path.join(this.uploadDirectory(uploadAttemptId), 'state.json');
	}

	private privatePathForStorageKey(storageKey: string): string {
		const resolved = path.resolve(this.rootDirectory, storageKey);
		if (
			resolved !== this.rootDirectory &&
			!resolved.startsWith(`${this.rootDirectory}${path.sep}`)
		) {
			throw new Error('Private local storage key resolved outside the storage root.');
		}
		return resolved;
	}
}

function validateCleanupScan(input: {
	cutoff: string;
	maxEntries: number;
	afterCursor: string | null;
}): void {
	if (!Number.isFinite(Date.parse(input.cutoff))) {
		throw new Error('Private multipart cleanup cutoff must be a valid instant.');
	}
	if (!Number.isSafeInteger(input.maxEntries) || input.maxEntries < 1 || input.maxEntries > 1_000) {
		throw new Error('Private multipart cleanup maxEntries must be an integer from 1 to 1000.');
	}
}

async function writeRetainedObject(input: {
	retainedPath: string;
	parts: readonly PrivateLocalMultipartPartRecord[];
	partPath(partNumber: number): string;
}): Promise<void> {
	const retained = await open(input.retainedPath, 'w');
	let offset = 0;
	try {
		for (const part of input.parts.toSorted((left, right) => left.partNumber - right.partNumber)) {
			if (part.hasBytes) {
				const bytes = await readFile(input.partPath(part.partNumber));
				await retained.write(bytes, 0, bytes.byteLength, offset);
			}
			offset += part.sizeBytes;
			await retained.truncate(offset);
		}
	} finally {
		await retained.close();
	}
}

function hasAllRequiredParts(
	state: PrivateLocalMultipartUploadStateRecord,
	completion: { completedParts: readonly CompletedUploadPart[] }
): boolean {
	if (
		completion.completedParts.length !== state.partInstructions.length ||
		state.uploadedParts.length !== state.partInstructions.length
	) {
		return false;
	}

	const uploadedSize = state.uploadedParts.reduce((sum, part) => sum + part.sizeBytes, 0);
	if (uploadedSize !== state.file.sizeBytes) {
		return false;
	}

	for (const instruction of state.partInstructions) {
		const completedPart = completion.completedParts.find(
			(part) => part.partNumber === instruction.partNumber
		);
		const uploadedPart = state.uploadedParts.find(
			(part) => part.partNumber === instruction.partNumber
		);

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

function etagForPart(input: PrivateLocalMultipartPartUploadInput): string {
	if (input.value === undefined) {
		return `private-local-etag-${String(input.uploadAttemptId)}-${input.partNumber}-${input.sizeBytes}`;
	}

	return `sha256-${createHash('sha256').update(input.value).digest('hex')}`;
}

function expiresAtFrom(initiatedAt: string, ttlSeconds: number): string {
	return new Date(Date.parse(initiatedAt) + ttlSeconds * 1000).toISOString();
}

function safeDirectorySegment(value: string): string {
	return value.replace(/[^A-Za-z0-9._-]/g, '-');
}
