import type {
	CampaignId,
	CampaignSessionId,
	SessionAudioUploadAttemptId
} from './domain/value-objects';

export type TerminalMultipartUploadState = 'rejected' | 'aborted' | 'failed_validation';
export type MultipartCleanupSource = 'terminal' | 'expired';
export type MultipartCleanupReason =
	| 'terminal_rejected'
	| 'terminal_aborted'
	| 'terminal_failed_validation'
	| 'expired_multipart_upload';
export type MultipartCleanupOutcome = 'removed' | 'already_absent';

export interface MultipartArtifactReference {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	uploadAttemptId: SessionAudioUploadAttemptId;
}

export interface TerminalMultipartArtifact extends MultipartArtifactReference {
	uploadState: TerminalMultipartUploadState;
}

export interface MultipartCleanupRepository {
	listTerminalMultipartArtifacts(input: { maxArtifacts: number }): Promise<{
		artifacts: readonly TerminalMultipartArtifact[];
		hasMore: boolean;
	}>;
	loadStorageScanCursor(): Promise<string | null>;
	saveStorageScanCursor(input: { cursor: string | null; updatedAt: string }): Promise<void>;
	recordCompletedCleanup(input: {
		campaignId: string;
		sessionId: string;
		uploadAttemptId: string;
		source: MultipartCleanupSource;
		reason: MultipartCleanupReason;
		uploadState: TerminalMultipartUploadState | null;
		outcome: MultipartCleanupOutcome;
		cleanedAt: string;
	}): Promise<'recorded' | 'already_recorded'>;
}

export interface MultipartArtifactCleanupPort {
	scanExpiredMultipartArtifacts(input: {
		cutoff: string;
		maxEntries: number;
		afterCursor: string | null;
	}): Promise<{
		artifacts: readonly MultipartArtifactReference[];
		scannedEntries: number;
		nextCursor: string | null;
		hasMore: boolean;
	}>;
	cleanupMultipartArtifacts(
		artifact: MultipartArtifactReference
	): Promise<{ outcome: MultipartCleanupOutcome }>;
}

export interface MultipartCleanupRunResult {
	mode: 'dry_run' | 'execute';
	scannedArtifacts: number;
	eligibleArtifacts: number;
	wouldRemoveArtifacts: number;
	removedArtifacts: number;
	alreadyAbsentArtifacts: number;
	failedArtifacts: number;
	hasMore: boolean;
}

interface CleanupTarget {
	artifact: MultipartArtifactReference;
	source: MultipartCleanupSource;
	reason: MultipartCleanupReason;
	uploadState: TerminalMultipartUploadState | null;
}

export function createMultipartCleanupService(input: {
	repository: MultipartCleanupRepository;
	storage: MultipartArtifactCleanupPort;
}) {
	return {
		run: async (command: {
			mode: 'dry_run' | 'execute';
			cutoff: string;
			maxArtifacts: number;
		}): Promise<MultipartCleanupRunResult> => {
			validateCommand(command);
			const terminalResult = await input.repository.listTerminalMultipartArtifacts({
				maxArtifacts: command.maxArtifacts
			});
			const terminalArtifacts = terminalResult.artifacts.slice(0, command.maxArtifacts);
			const targets: CleanupTarget[] = terminalArtifacts.map((artifact) => ({
				artifact,
				source: 'terminal',
				reason: terminalReason(artifact.uploadState),
				uploadState: artifact.uploadState
			}));
			const seen = new Set(targets.map((target) => artifactKey(target.artifact)));
			const remainingCapacity = command.maxArtifacts - targets.length;
			let scannedStorageEntries = 0;
			let storageHasMore = remainingCapacity === 0;
			let nextStorageCursor: string | null | undefined;

			if (remainingCapacity > 0) {
				const cursor = await input.repository.loadStorageScanCursor();
				const storageResult = await input.storage.scanExpiredMultipartArtifacts({
					cutoff: command.cutoff,
					maxEntries: remainingCapacity,
					afterCursor: cursor
				});
				scannedStorageEntries = storageResult.scannedEntries;
				storageHasMore = storageResult.hasMore;
				nextStorageCursor = storageResult.nextCursor;
				for (const artifact of storageResult.artifacts) {
					if (targets.length >= command.maxArtifacts || seen.has(artifactKey(artifact))) {
						continue;
					}
					seen.add(artifactKey(artifact));
					targets.push({
						artifact,
						source: 'expired',
						reason: 'expired_multipart_upload',
						uploadState: null
					});
				}
			}

			const base = {
				mode: command.mode,
				scannedArtifacts: terminalArtifacts.length + scannedStorageEntries,
				eligibleArtifacts: targets.length,
				wouldRemoveArtifacts: command.mode === 'dry_run' ? targets.length : 0
			};
			const knownMore =
				terminalResult.hasMore ||
				terminalResult.artifacts.length > terminalArtifacts.length ||
				storageHasMore;

			if (command.mode === 'dry_run') {
				return {
					...base,
					removedArtifacts: 0,
					alreadyAbsentArtifacts: 0,
					failedArtifacts: 0,
					hasMore: knownMore
				};
			}

			let removedArtifacts = 0;
			let alreadyAbsentArtifacts = 0;
			let failedArtifacts = 0;
			for (const target of targets) {
				try {
					const cleanup = await input.storage.cleanupMultipartArtifacts(target.artifact);
					await input.repository.recordCompletedCleanup({
						campaignId: target.artifact.campaignId,
						sessionId: target.artifact.sessionId,
						uploadAttemptId: target.artifact.uploadAttemptId,
						source: target.source,
						reason: target.reason,
						uploadState: target.uploadState,
						outcome: cleanup.outcome,
						cleanedAt: command.cutoff
					});
					if (cleanup.outcome === 'removed') {
						removedArtifacts += 1;
					} else {
						alreadyAbsentArtifacts += 1;
					}
				} catch {
					failedArtifacts += 1;
				}
			}

			if (nextStorageCursor !== undefined) {
				await input.repository.saveStorageScanCursor({
					cursor: nextStorageCursor,
					updatedAt: command.cutoff
				});
			}

			return {
				...base,
				removedArtifacts,
				alreadyAbsentArtifacts,
				failedArtifacts,
				hasMore: knownMore || failedArtifacts > 0
			};
		}
	};
}

function validateCommand(command: { cutoff: string; maxArtifacts: number }): void {
	if (!Number.isFinite(Date.parse(command.cutoff))) {
		throw new Error('Multipart cleanup cutoff must be a valid instant.');
	}
	if (
		!Number.isSafeInteger(command.maxArtifacts) ||
		command.maxArtifacts < 1 ||
		command.maxArtifacts > 1_000
	) {
		throw new Error('Multipart cleanup maxArtifacts must be an integer from 1 to 1000.');
	}
}

function terminalReason(state: TerminalMultipartUploadState): MultipartCleanupReason {
	switch (state) {
		case 'rejected':
			return 'terminal_rejected';
		case 'aborted':
			return 'terminal_aborted';
		case 'failed_validation':
			return 'terminal_failed_validation';
	}
}

function artifactKey(artifact: MultipartArtifactReference): string {
	return `${artifact.campaignId}\u0000${artifact.sessionId}\u0000${artifact.uploadAttemptId}`;
}
