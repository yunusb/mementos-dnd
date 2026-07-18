import { asc, eq } from 'drizzle-orm';

import {
	campaignId,
	campaignSessionId,
	processingAttemptId,
	processingJobId,
	type ProcessingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import type {
	CampaignLogGenerationAttemptRepository,
	CampaignLogGenerationUsage,
	PersistedCampaignLogGenerationAttempt,
	RecordCampaignLogGenerationAttemptRequest
} from '$lib/modules/session-processing/core/spi';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import {
	sessionProcessingCampaignLogGenerationAttempts,
	type SessionProcessingCampaignLogGenerationAttemptRecord
} from './schema';

export class DrizzleCampaignLogGenerationAttemptRepository implements CampaignLogGenerationAttemptRepository {
	constructor(private readonly db: Us001DrizzleDatabase) {}

	async recordCampaignLogGenerationAttempt(
		input: RecordCampaignLogGenerationAttemptRequest
	): Promise<void> {
		const usageColumns = usageToColumns(input.usage);
		await this.db
			.insert(sessionProcessingCampaignLogGenerationAttempts)
			.values({
				attemptId: String(input.attemptId),
				jobId: String(input.jobId),
				campaignId: String(input.campaignId),
				sessionId: String(input.sessionId),
				attemptNumber: input.attemptNumber,
				status: input.status,
				providerName: input.providerName ?? null,
				providerModel: input.providerModel ?? null,
				providerCorrelationId: input.providerCorrelationId ?? null,
				failureClass: input.failureClass ?? null,
				failureReason: input.failureReason ?? null,
				...usageColumns,
				startedAt: input.startedAt,
				finishedAt: input.finishedAt ?? null,
				createdAt: input.startedAt
			})
			.onConflictDoUpdate({
				target: sessionProcessingCampaignLogGenerationAttempts.attemptId,
				set: {
					status: input.status,
					providerName: input.providerName ?? null,
					providerModel: input.providerModel ?? null,
					providerCorrelationId: input.providerCorrelationId ?? null,
					failureClass: input.failureClass ?? null,
					failureReason: input.failureReason ?? null,
					...usageColumns,
					finishedAt: input.finishedAt ?? null
				}
			});
	}

	async listCampaignLogGenerationAttempts(
		jobId: ProcessingJobId
	): Promise<readonly PersistedCampaignLogGenerationAttempt[]> {
		const records = await this.db
			.select()
			.from(sessionProcessingCampaignLogGenerationAttempts)
			.where(eq(sessionProcessingCampaignLogGenerationAttempts.jobId, String(jobId)))
			.orderBy(asc(sessionProcessingCampaignLogGenerationAttempts.attemptNumber));

		return records.map(recordToDomain);
	}
}

function recordToDomain(
	record: SessionProcessingCampaignLogGenerationAttemptRecord
): PersistedCampaignLogGenerationAttempt {
	return {
		jobId: processingJobId(record.jobId),
		campaignId: campaignId(record.campaignId),
		sessionId: campaignSessionId(record.sessionId),
		attemptId: processingAttemptId(record.attemptId),
		attemptNumber: record.attemptNumber,
		status: record.status,
		...(record.providerName === null ? {} : { providerName: record.providerName }),
		...(record.providerModel === null ? {} : { providerModel: record.providerModel }),
		...(record.providerCorrelationId === null
			? {}
			: { providerCorrelationId: record.providerCorrelationId }),
		...(record.failureClass === null ? {} : { failureClass: record.failureClass }),
		...(record.failureReason === null ? {} : { failureReason: record.failureReason }),
		...usageRecordFields(record),
		startedAt: record.startedAt,
		...(record.finishedAt === null ? {} : { finishedAt: record.finishedAt })
	};
}

function usageToColumns(usage: CampaignLogGenerationUsage | undefined) {
	return {
		inputTokens: usage?.inputTokens ?? null,
		cachedInputTokens: usage?.cachedInputTokens ?? null,
		outputTokens: usage?.outputTokens ?? null,
		totalTokens: usage?.totalTokens ?? null,
		estimatedCostMinorUnits: usage?.estimatedCostMinorUnits ?? null,
		costCurrency: usage?.currency ?? null
	};
}

function usageRecordFields(record: {
	inputTokens: number | null;
	cachedInputTokens: number | null;
	outputTokens: number | null;
	totalTokens: number | null;
	estimatedCostMinorUnits: number | null;
	costCurrency: string | null;
}): { usage?: CampaignLogGenerationUsage } {
	if (
		record.inputTokens === null &&
		record.cachedInputTokens === null &&
		record.outputTokens === null &&
		record.totalTokens === null &&
		record.estimatedCostMinorUnits === null &&
		record.costCurrency === null
	) {
		return {};
	}

	return {
		usage: {
			...(record.inputTokens === null ? {} : { inputTokens: record.inputTokens }),
			...(record.cachedInputTokens === null ? {} : { cachedInputTokens: record.cachedInputTokens }),
			...(record.outputTokens === null ? {} : { outputTokens: record.outputTokens }),
			...(record.totalTokens === null ? {} : { totalTokens: record.totalTokens }),
			...(record.estimatedCostMinorUnits === null
				? {}
				: { estimatedCostMinorUnits: record.estimatedCostMinorUnits }),
			...(record.costCurrency === null ? {} : { currency: record.costCurrency })
		}
	};
}
