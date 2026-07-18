import { describe, expect, it, vi } from 'vitest';

import {
	createMultipartCleanupService,
	type MultipartArtifactCleanupPort,
	type MultipartCleanupRepository
} from './multipart-cleanup';
import { campaignId, campaignSessionId, sessionAudioUploadAttemptId } from './domain/value-objects';

describe('terminal multipart cleanup', () => {
	it('removes terminal attempts before expiry and records content-free outcomes', async () => {
		const repository = cleanupRepository({
			terminal: [terminalCandidate('rejected', 'rejected-attempt')]
		});
		const storage = cleanupStorage();
		const service = createMultipartCleanupService({ repository, storage });

		await expect(
			service.run({
				mode: 'execute',
				cutoff: '2026-07-18T20:00:00.000Z',
				maxArtifacts: 10
			})
		).resolves.toStrictEqual({
			mode: 'execute',
			scannedArtifacts: 1,
			eligibleArtifacts: 1,
			wouldRemoveArtifacts: 0,
			removedArtifacts: 1,
			alreadyAbsentArtifacts: 0,
			failedArtifacts: 0,
			hasMore: false
		});
		expect(storage.cleanupMultipartArtifacts).toHaveBeenCalledWith(
			expect.objectContaining({ uploadAttemptId: 'rejected-attempt' })
		);
		expect(repository.recordCompletedCleanup).toHaveBeenCalledWith({
			campaignId: 'campaign-m002',
			sessionId: 'session-m002',
			uploadAttemptId: 'rejected-attempt',
			source: 'terminal',
			reason: 'terminal_rejected',
			uploadState: 'rejected',
			outcome: 'removed',
			cleanedAt: '2026-07-18T20:00:00.000Z'
		});
	});

	it('removes an expired storage orphan without requiring an upload row', async () => {
		const repository = cleanupRepository();
		const storage = cleanupStorage({ expired: [expiredCandidate('expired-orphan')] });
		const service = createMultipartCleanupService({ repository, storage });

		await expect(
			service.run({
				mode: 'execute',
				cutoff: '2026-07-18T20:00:00.000Z',
				maxArtifacts: 2
			})
		).resolves.toMatchObject({
			scannedArtifacts: 1,
			eligibleArtifacts: 1,
			removedArtifacts: 1,
			hasMore: false
		});
		expect(repository.recordCompletedCleanup).toHaveBeenCalledWith(
			expect.objectContaining({
				uploadAttemptId: 'expired-orphan',
				source: 'expired',
				reason: 'expired_multipart_upload',
				uploadState: null
			})
		);
		expect(repository.saveStorageScanCursor).toHaveBeenCalledWith({
			cursor: null,
			updatedAt: '2026-07-18T20:00:00.000Z'
		});
	});

	it('keeps dry-run side-effect free while reporting the bounded work', async () => {
		const repository = cleanupRepository({
			terminal: [terminalCandidate('aborted', 'aborted-attempt')]
		});
		const storage = cleanupStorage({ expired: [expiredCandidate('expired-attempt')] });
		const service = createMultipartCleanupService({ repository, storage });

		await expect(
			service.run({
				mode: 'dry_run',
				cutoff: '2026-07-18T20:00:00.000Z',
				maxArtifacts: 2
			})
		).resolves.toMatchObject({
			mode: 'dry_run',
			eligibleArtifacts: 2,
			wouldRemoveArtifacts: 2,
			removedArtifacts: 0,
			alreadyAbsentArtifacts: 0,
			failedArtifacts: 0
		});
		expect(storage.cleanupMultipartArtifacts).not.toHaveBeenCalled();
		expect(repository.recordCompletedCleanup).not.toHaveBeenCalled();
		expect(repository.saveStorageScanCursor).not.toHaveBeenCalled();
	});

	it('bounds cleanup and leaves later work visible', async () => {
		const repository = cleanupRepository({
			terminal: [
				terminalCandidate('failed_validation', 'first-attempt'),
				terminalCandidate('aborted', 'second-attempt')
			],
			terminalHasMore: true
		});
		const storage = cleanupStorage({ expired: [expiredCandidate('expired-attempt')] });
		const service = createMultipartCleanupService({ repository, storage });

		await expect(
			service.run({
				mode: 'execute',
				cutoff: '2026-07-18T20:00:00.000Z',
				maxArtifacts: 1
			})
		).resolves.toMatchObject({
			scannedArtifacts: 1,
			eligibleArtifacts: 1,
			removedArtifacts: 1,
			hasMore: true
		});
		expect(storage.scanExpiredMultipartArtifacts).not.toHaveBeenCalled();
		expect(storage.cleanupMultipartArtifacts).toHaveBeenCalledTimes(1);
	});

	it('does not source-mark failed deletion so a later run can retry it', async () => {
		const repository = cleanupRepository({
			terminal: [terminalCandidate('rejected', 'retry-attempt')]
		});
		const storage = cleanupStorage();
		storage.cleanupMultipartArtifacts.mockRejectedValueOnce(new Error('storage unavailable'));
		const service = createMultipartCleanupService({ repository, storage });

		await expect(
			service.run({
				mode: 'execute',
				cutoff: '2026-07-18T20:00:00.000Z',
				maxArtifacts: 1
			})
		).resolves.toMatchObject({
			removedArtifacts: 0,
			failedArtifacts: 1,
			hasMore: true
		});
		expect(repository.recordCompletedCleanup).not.toHaveBeenCalled();
	});

	it.each([
		{ cutoff: 'not-a-date', maxArtifacts: 1 },
		{ cutoff: '2026-07-18T20:00:00.000Z', maxArtifacts: 0 },
		{ cutoff: '2026-07-18T20:00:00.000Z', maxArtifacts: 1_001 }
	])('rejects unsafe command bounds %#', async (command) => {
		const service = createMultipartCleanupService({
			repository: cleanupRepository(),
			storage: cleanupStorage()
		});

		await expect(service.run({ mode: 'execute', ...command })).rejects.toThrow();
	});
});

function terminalCandidate(
	state: 'rejected' | 'aborted' | 'failed_validation',
	uploadAttemptId: string
) {
	return {
		campaignId: campaignId('campaign-m002'),
		sessionId: campaignSessionId('session-m002'),
		uploadAttemptId: sessionAudioUploadAttemptId(uploadAttemptId),
		uploadState: state
	};
}

function expiredCandidate(uploadAttemptId: string) {
	return {
		campaignId: campaignId('campaign-m002'),
		sessionId: campaignSessionId('session-m002'),
		uploadAttemptId: sessionAudioUploadAttemptId(uploadAttemptId)
	};
}

function cleanupRepository(
	overrides: {
		terminal?: ReturnType<typeof terminalCandidate>[];
		terminalHasMore?: boolean;
	} = {}
) {
	return {
		listTerminalMultipartArtifacts: vi.fn(async () => ({
			artifacts: overrides.terminal ?? [],
			hasMore: overrides.terminalHasMore ?? false
		})),
		loadStorageScanCursor: vi.fn(async () => null),
		saveStorageScanCursor: vi.fn(async () => {}),
		recordCompletedCleanup: vi.fn(async () => 'recorded' as const)
	} satisfies MultipartCleanupRepository;
}

function cleanupStorage(overrides: { expired?: ReturnType<typeof expiredCandidate>[] } = {}) {
	return {
		scanExpiredMultipartArtifacts: vi.fn(async () => ({
			artifacts: overrides.expired ?? [],
			scannedEntries: (overrides.expired ?? []).length,
			nextCursor: null,
			hasMore: false
		})),
		cleanupMultipartArtifacts: vi.fn(async () => ({ outcome: 'removed' as const }))
	} satisfies MultipartArtifactCleanupPort;
}
