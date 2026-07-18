import { and, eq, inArray, isNull } from 'drizzle-orm';

import type {
	MultipartCleanupRepository,
	TerminalMultipartArtifact
} from '$lib/modules/campaign-record/core/multipart-cleanup';
import {
	campaignId,
	campaignSessionId,
	sessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import {
	campaignRecordMultipartCleanupControl,
	campaignRecordMultipartCleanupRecords,
	campaignRecordUploadAttempts
} from './schema';

const terminalStates = ['rejected', 'aborted', 'failed_validation'] as const;

export class DrizzleMultipartCleanupRepository implements MultipartCleanupRepository {
	constructor(private readonly db: Us001DrizzleDatabase) {}

	async listTerminalMultipartArtifacts(input: { maxArtifacts: number }): Promise<{
		artifacts: readonly TerminalMultipartArtifact[];
		hasMore: boolean;
	}> {
		const rows = await this.db
			.select({
				campaignId: campaignRecordUploadAttempts.campaignId,
				sessionId: campaignRecordUploadAttempts.sessionId,
				uploadAttemptId: campaignRecordUploadAttempts.id,
				uploadState: campaignRecordUploadAttempts.state
			})
			.from(campaignRecordUploadAttempts)
			.leftJoin(
				campaignRecordMultipartCleanupRecords,
				eq(campaignRecordMultipartCleanupRecords.uploadAttemptId, campaignRecordUploadAttempts.id)
			)
			.where(
				and(
					inArray(campaignRecordUploadAttempts.state, terminalStates),
					isNull(campaignRecordMultipartCleanupRecords.uploadAttemptId)
				)
			)
			.orderBy(campaignRecordUploadAttempts.createdAt, campaignRecordUploadAttempts.id)
			.limit(input.maxArtifacts + 1);
		const artifacts = rows.slice(0, input.maxArtifacts).map((row) => ({
			campaignId: campaignId(row.campaignId),
			sessionId: campaignSessionId(row.sessionId),
			uploadAttemptId: sessionAudioUploadAttemptId(row.uploadAttemptId),
			uploadState: terminalState(row.uploadState)
		}));
		return { artifacts, hasMore: rows.length > artifacts.length };
	}

	async loadStorageScanCursor(): Promise<string | null> {
		const [control] = await this.db
			.select({ cursor: campaignRecordMultipartCleanupControl.storageScanCursor })
			.from(campaignRecordMultipartCleanupControl)
			.where(eq(campaignRecordMultipartCleanupControl.controlId, 'global'))
			.limit(1);
		return control?.cursor ?? null;
	}

	async saveStorageScanCursor(input: { cursor: string | null; updatedAt: string }): Promise<void> {
		await this.db
			.update(campaignRecordMultipartCleanupControl)
			.set({ storageScanCursor: input.cursor, updatedAt: input.updatedAt })
			.where(eq(campaignRecordMultipartCleanupControl.controlId, 'global'));
	}

	async recordCompletedCleanup(
		input: Parameters<MultipartCleanupRepository['recordCompletedCleanup']>[0]
	): Promise<'recorded' | 'already_recorded'> {
		const [inserted] = await this.db
			.insert(campaignRecordMultipartCleanupRecords)
			.values(input)
			.onConflictDoNothing()
			.returning({ uploadAttemptId: campaignRecordMultipartCleanupRecords.uploadAttemptId });
		return inserted === undefined ? 'already_recorded' : 'recorded';
	}
}

function terminalState(value: string): TerminalMultipartArtifact['uploadState'] {
	if (value === 'rejected' || value === 'aborted' || value === 'failed_validation') {
		return value;
	}
	throw new Error('Terminal multipart cleanup query returned a non-terminal upload state.');
}
