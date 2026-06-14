import { and, desc, eq } from 'drizzle-orm';

import type { ProcessingJobStatus } from '$lib/modules/session-processing/core/domain/entities';
import type {
	ProcessingStatusLookup,
	ProcessingStatusRepository
} from '$lib/modules/session-processing/core/spi';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import {
	operationalStepForStatus,
	processingJobStatusRecordToDomain,
	processingJobStatusToRecord
} from './mapper';
import { sessionProcessingJobs, sessionProcessingOperationalRecords } from './schema';

export interface DrizzleProcessingStatusRepositoryOptions {
	createOperationalRecordId?: () => string;
	now?: () => string;
}

export class DrizzleProcessingStatusRepository implements ProcessingStatusRepository {
	private readonly createOperationalRecordId: () => string;
	private readonly now: () => string;

	constructor(
		private readonly db: Us001DrizzleDatabase,
		options: DrizzleProcessingStatusRepositoryOptions = {}
	) {
		this.createOperationalRecordId =
			options.createOperationalRecordId ?? (() => crypto.randomUUID());
		this.now = options.now ?? (() => new Date().toISOString());
	}

	async getLatestProcessingStatus(
		lookup: ProcessingStatusLookup
	): Promise<ProcessingJobStatus | null> {
		const [record] = await this.db
			.select()
			.from(sessionProcessingJobs)
			.where(
				and(
					eq(sessionProcessingJobs.campaignId, lookup.campaignId),
					eq(sessionProcessingJobs.sessionId, lookup.sessionId)
				)
			)
			.orderBy(desc(sessionProcessingJobs.updatedAt), desc(sessionProcessingJobs.id))
			.limit(1);

		return record === undefined ? null : processingJobStatusRecordToDomain(record);
	}

	async saveProcessingStatus(status: ProcessingJobStatus): Promise<void> {
		const record = processingJobStatusToRecord(status);

		await this.db.transaction(async (tx) => {
			await tx
				.insert(sessionProcessingJobs)
				.values(record)
				.onConflictDoUpdate({
					target: sessionProcessingJobs.id,
					set: {
						status: record.status,
						currentStep: record.currentStep,
						failedStep: record.failedStep,
						failureClass: record.failureClass,
						failureReason: record.failureReason,
						abandonedStep: record.abandonedStep,
						abandonedAt: record.abandonedAt,
						abandonedBy: record.abandonedBy,
						updatedAt: record.updatedAt
					}
				});

			await tx.insert(sessionProcessingOperationalRecords).values({
				id: this.createOperationalRecordId(),
				campaignId: status.campaignId,
				sessionId: status.sessionId,
				jobId: status.jobId,
				status: record.status,
				step: operationalStepForStatus(status),
				attemptId: null,
				durationMillis: null,
				failureClass: status.status === 'failed' ? (status.failureClass ?? null) : null,
				failureReason: status.status === 'failed' ? (status.failureReason ?? null) : null,
				abandonedStep: status.status === 'abandoned' ? (status.abandonedStep ?? null) : null,
				abandonedAt: status.status === 'abandoned' ? (status.abandonedAt ?? null) : null,
				abandonedBy: status.status === 'abandoned' ? (status.abandonedBy ?? null) : null,
				createdAt: this.now()
			});
		});
	}
}
