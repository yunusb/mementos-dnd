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
	if (status.status === 'abandoned') {
		throw new Error('Abandoned processing status persistence is implemented in US019-T002');
	}

	return {
		id: status.jobId,
		campaignId: status.campaignId,
		sessionId: status.sessionId,
		status: status.status,
		currentStep: currentStepForStatus(status),
		failedStep: status.status === 'failed' ? requireFailedStep(status) : null,
		failureClass: status.status === 'failed' ? (status.failureClass ?? null) : null,
		failureReason: status.status === 'failed' ? (status.failureReason ?? null) : null,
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
			return null;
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
