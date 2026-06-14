import type { ProcessingJobStatus } from '$lib/modules/session-processing/core/domain/entities';
import type {
	ProcessingStatusLookup,
	ProcessingStatusRepository
} from '$lib/modules/session-processing/core/spi';

import { operationalStepForStatus } from './mapper';

export interface FakeProcessingStatusOperationalRecord {
	id: string;
	campaignId: string;
	sessionId: string;
	jobId: string;
	status: ProcessingJobStatus['status'];
	step: string | null;
	attemptId: string | null;
	durationMillis: number | null;
	failureClass: string | null;
	failureReason: string | null;
	abandonedStep: string | null;
	abandonedAt: string | null;
	abandonedBy: string | null;
	createdAt: string;
}

export interface FakeProcessingStatusRepositoryOptions {
	createOperationalRecordId?: () => string;
	now?: () => string;
}

export class FakeProcessingStatusRepository implements ProcessingStatusRepository {
	private readonly createOperationalRecordId: () => string;
	private readonly now: () => string;
	private readonly statuses = new Map<string, ProcessingJobStatus>();
	private readonly records: FakeProcessingStatusOperationalRecord[] = [];

	constructor(options: FakeProcessingStatusRepositoryOptions = {}) {
		this.createOperationalRecordId =
			options.createOperationalRecordId ?? (() => crypto.randomUUID());
		this.now = options.now ?? (() => new Date().toISOString());
	}

	async getLatestProcessingStatus(
		lookup: ProcessingStatusLookup
	): Promise<ProcessingJobStatus | null> {
		const [status] = [...this.statuses.values()]
			.filter(
				(candidate) =>
					candidate.campaignId === lookup.campaignId && candidate.sessionId === lookup.sessionId
			)
			.toSorted((left, right) => {
				const byUpdatedAt = right.updatedAt.localeCompare(left.updatedAt);

				if (byUpdatedAt !== 0) {
					return byUpdatedAt;
				}

				return String(right.jobId).localeCompare(String(left.jobId));
			});

		return status === undefined ? null : cloneProcessingStatus(status);
	}

	async saveProcessingStatus(status: ProcessingJobStatus): Promise<void> {
		this.statuses.set(String(status.jobId), cloneProcessingStatus(status));
		this.records.push({
			id: this.createOperationalRecordId(),
			campaignId: String(status.campaignId),
			sessionId: String(status.sessionId),
			jobId: String(status.jobId),
			status: status.status,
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
	}

	operationalRecords(): FakeProcessingStatusOperationalRecord[] {
		return this.records.map((record) => ({ ...record }));
	}
}

function cloneProcessingStatus(status: ProcessingJobStatus): ProcessingJobStatus {
	return {
		...status
	};
}
