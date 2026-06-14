import type {
	ProcessingJobStatus,
	ProcessingStatusCode,
	ProcessingStep
} from '$lib/modules/session-processing/core/domain/entities';
import {
	campaignId,
	campaignSessionId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';

import type { SessionProcessingJobInsert, SessionProcessingJobRecord } from './schema';

export function processingJobStatusRecordToDomain(
	record: SessionProcessingJobRecord
): ProcessingJobStatus {
	const base = {
		jobId: processingJobId(record.id),
		campaignId: campaignId(record.campaignId),
		sessionId: campaignSessionId(record.sessionId),
		status: record.status as ProcessingStatusCode,
		updatedAt: record.updatedAt
	};

	if (record.status === 'abandoned') {
		return {
			...base,
			abandonedStep: requireRecordField(record.id, 'abandonedStep', record.abandonedStep),
			abandonedAt: requireRecordField(record.id, 'abandonedAt', record.abandonedAt),
			abandonedBy: requireRecordField(record.id, 'abandonedBy', record.abandonedBy)
		};
	}

	if (record.status !== 'failed') {
		return base;
	}

	if (record.failedStep === null) {
		throw new Error(`Processing job ${record.id} is missing failedStep for failed status`);
	}

	return {
		...base,
		failedStep: record.failedStep,
		failureClass: record.failureClass ?? undefined,
		failureReason: record.failureReason ?? undefined
	};
}

export function processingJobStatusToRecord(
	status: ProcessingJobStatus
): SessionProcessingJobInsert {
	return {
		id: status.jobId,
		campaignId: status.campaignId,
		sessionId: status.sessionId,
		status: status.status,
		currentStep: currentStepForStatus(status),
		failedStep: status.status === 'failed' ? requireFailedStep(status) : null,
		failureClass: status.status === 'failed' ? (status.failureClass ?? null) : null,
		failureReason: status.status === 'failed' ? (status.failureReason ?? null) : null,
		abandonedStep: status.status === 'abandoned' ? requireAbandonedStep(status) : null,
		abandonedAt: status.status === 'abandoned' ? requireAbandonedAt(status) : null,
		abandonedBy: status.status === 'abandoned' ? requireAbandonedBy(status) : null,
		createdAt: status.updatedAt,
		updatedAt: status.updatedAt
	};
}

export function operationalStepForStatus(status: ProcessingJobStatus): ProcessingStep | null {
	switch (status.status) {
		case 'transcribing':
			return 'transcription';
		case 'generating_campaign_log':
		case 'ready_for_review':
			return 'campaign_log_generation';
		case 'failed':
			return requireFailedStep(status);
		case 'abandoned':
			return requireAbandonedStep(status);
	}
}

function currentStepForStatus(status: ProcessingJobStatus): ProcessingStep | null {
	switch (status.status) {
		case 'transcribing':
			return 'transcription';
		case 'generating_campaign_log':
			return 'campaign_log_generation';
		case 'ready_for_review':
		case 'failed':
		case 'abandoned':
			return null;
	}
}

function requireFailedStep(status: ProcessingJobStatus): ProcessingStep {
	if (status.failedStep === undefined) {
		throw new Error(`Processing job ${String(status.jobId)} is missing failedStep`);
	}

	return status.failedStep;
}

function requireAbandonedStep(status: ProcessingJobStatus): ProcessingStep {
	if (status.abandonedStep === undefined) {
		throw new Error(`Processing job ${String(status.jobId)} is missing abandonedStep`);
	}

	return status.abandonedStep;
}

function requireAbandonedAt(status: ProcessingJobStatus): string {
	if (status.abandonedAt === undefined) {
		throw new Error(`Processing job ${String(status.jobId)} is missing abandonedAt`);
	}

	return status.abandonedAt;
}

function requireAbandonedBy(status: ProcessingJobStatus): string {
	if (status.abandonedBy === undefined) {
		throw new Error(`Processing job ${String(status.jobId)} is missing abandonedBy`);
	}

	return status.abandonedBy;
}

function requireRecordField<T>(
	jobId: string,
	fieldName: 'abandonedStep' | 'abandonedAt' | 'abandonedBy',
	value: T | null
): T {
	if (value === null) {
		throw new Error(`Processing job ${jobId} is missing ${fieldName}`);
	}

	return value;
}
