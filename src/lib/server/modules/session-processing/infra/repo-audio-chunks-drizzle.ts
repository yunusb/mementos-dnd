import { and, asc, eq, lte } from 'drizzle-orm';

import type {
	AudioChunkPlanChunk,
	AudioChunkUsage
} from '$lib/modules/session-processing/core/chunking';
import {
	campaignId,
	campaignSessionId,
	processingJobId,
	type ProcessingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import type {
	AudioChunkRepository,
	AudioChunkPersistenceStatus,
	PersistedAudioChunk,
	PersistedAudioChunkAttempt,
	RecordAudioChunkAttemptRequest,
	SaveAudioChunkPlanRequest
} from '$lib/modules/session-processing/core/spi';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import {
	sessionProcessingAudioChunkAttempts,
	sessionProcessingAudioChunks,
	type SessionProcessingAudioChunkAttemptRecord,
	type SessionProcessingAudioChunkRecord
} from './schema';

export class DrizzleAudioChunkRepository implements AudioChunkRepository {
	constructor(private readonly db: Us001DrizzleDatabase) {}

	async saveAudioChunkPlan(input: SaveAudioChunkPlanRequest): Promise<void> {
		await this.db.transaction(async (tx) => {
			for (const chunk of input.plan.chunks) {
				const artifactStorageKey = input.artifactStorageKeys?.[chunk.chunkId] ?? null;
				await tx
					.insert(sessionProcessingAudioChunks)
					.values({
						...chunkToInsert(chunk, input.createdAt),
						artifactStorageKey
					})
					.onConflictDoUpdate({
						target: sessionProcessingAudioChunks.chunkId,
						set: {
							requestStartMillis: secondsToMillis(chunk.requestStartSeconds),
							requestEndMillis: secondsToMillis(chunk.requestEndSeconds),
							coreStartMillis: secondsToMillis(chunk.coreStartSeconds),
							coreEndMillis: secondsToMillis(chunk.coreEndSeconds),
							leadingOverlapMillis: secondsToMillis(chunk.leadingOverlapSeconds),
							trailingOverlapMillis: secondsToMillis(chunk.trailingOverlapSeconds),
							durationMillis: secondsToMillis(chunk.durationSeconds),
							artifactStorageKey,
							updatedAt: input.createdAt
						}
					});
			}
		});
	}

	async recordAudioChunkAttempt(input: RecordAudioChunkAttemptRequest): Promise<void> {
		const usageColumns = usageToColumns(input.usage);
		await this.db.transaction(async (tx) => {
			await tx
				.insert(sessionProcessingAudioChunkAttempts)
				.values({
					attemptId: input.attemptId,
					jobId: String(input.jobId),
					chunkId: input.chunkId,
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
					target: sessionProcessingAudioChunkAttempts.attemptId,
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

			await tx
				.update(sessionProcessingAudioChunks)
				.set({
					status: input.status,
					attemptCount: input.attemptNumber,
					providerName: input.providerName ?? null,
					providerModel: input.providerModel ?? null,
					providerCorrelationId: input.providerCorrelationId ?? null,
					failureClass: input.status === 'failed' ? (input.failureClass ?? null) : null,
					failureReason: input.status === 'failed' ? (input.failureReason ?? null) : null,
					...usageColumns,
					updatedAt: input.finishedAt ?? input.startedAt
				})
				.where(
					and(
						eq(sessionProcessingAudioChunks.chunkId, input.chunkId),
						eq(sessionProcessingAudioChunks.jobId, String(input.jobId)),
						lte(sessionProcessingAudioChunks.attemptCount, input.attemptNumber)
					)
				);
		});
	}

	async listAudioChunks(jobId: ProcessingJobId): Promise<readonly PersistedAudioChunk[]> {
		const records = await this.db
			.select()
			.from(sessionProcessingAudioChunks)
			.where(eq(sessionProcessingAudioChunks.jobId, String(jobId)))
			.orderBy(asc(sessionProcessingAudioChunks.chunkIndex));

		return records.map(chunkRecordToDomain);
	}

	async listAudioChunkAttempts(
		jobId: ProcessingJobId
	): Promise<readonly PersistedAudioChunkAttempt[]> {
		const records = await this.db
			.select()
			.from(sessionProcessingAudioChunkAttempts)
			.where(eq(sessionProcessingAudioChunkAttempts.jobId, String(jobId)))
			.orderBy(
				asc(sessionProcessingAudioChunkAttempts.chunkId),
				asc(sessionProcessingAudioChunkAttempts.attemptNumber)
			);

		return records.map(attemptRecordToDomain);
	}
}

function chunkToInsert(chunk: AudioChunkPlanChunk, createdAt: string) {
	return {
		chunkId: chunk.chunkId,
		jobId: String(chunk.jobId),
		campaignId: String(chunk.campaignId),
		sessionId: String(chunk.sessionId),
		sourceRawAudioReferenceId: chunk.sourceRawAudioReferenceId,
		chunkIndex: chunk.chunkIndex,
		requestStartMillis: secondsToMillis(chunk.requestStartSeconds),
		requestEndMillis: secondsToMillis(chunk.requestEndSeconds),
		coreStartMillis: secondsToMillis(chunk.coreStartSeconds),
		coreEndMillis: secondsToMillis(chunk.coreEndSeconds),
		leadingOverlapMillis: secondsToMillis(chunk.leadingOverlapSeconds),
		trailingOverlapMillis: secondsToMillis(chunk.trailingOverlapSeconds),
		durationMillis: secondsToMillis(chunk.durationSeconds),
		status: 'planned' as AudioChunkPersistenceStatus,
		attemptCount: 0,
		providerName: null,
		providerModel: null,
		providerCorrelationId: null,
		failureClass: null,
		failureReason: null,
		audioDurationMillis: null,
		inputTokens: null,
		outputTokens: null,
		estimatedCostMinorUnits: null,
		costCurrency: null,
		createdAt,
		updatedAt: createdAt
	};
}

function chunkRecordToDomain(record: SessionProcessingAudioChunkRecord): PersistedAudioChunk {
	return {
		jobId: processingJobId(record.jobId),
		campaignId: campaignId(record.campaignId),
		sessionId: campaignSessionId(record.sessionId),
		sourceRawAudioReferenceId: record.sourceRawAudioReferenceId,
		chunkId: record.chunkId,
		chunkIndex: record.chunkIndex,
		requestStartSeconds: millisToSeconds(record.requestStartMillis),
		requestEndSeconds: millisToSeconds(record.requestEndMillis),
		coreStartSeconds: millisToSeconds(record.coreStartMillis),
		coreEndSeconds: millisToSeconds(record.coreEndMillis),
		leadingOverlapSeconds: millisToSeconds(record.leadingOverlapMillis),
		trailingOverlapSeconds: millisToSeconds(record.trailingOverlapMillis),
		durationSeconds: millisToSeconds(record.durationMillis),
		status: record.status,
		attemptCount: record.attemptCount,
		...(record.artifactStorageKey === null
			? {}
			: { artifactStorageKey: record.artifactStorageKey }),
		...(record.providerName === null ? {} : { providerName: record.providerName }),
		...(record.providerModel === null ? {} : { providerModel: record.providerModel }),
		...(record.providerCorrelationId === null
			? {}
			: { providerCorrelationId: record.providerCorrelationId }),
		...(record.failureClass === null ? {} : { failureClass: record.failureClass }),
		...(record.failureReason === null ? {} : { failureReason: record.failureReason }),
		...usageRecordFields(record),
		createdAt: record.createdAt,
		updatedAt: record.updatedAt
	};
}

function attemptRecordToDomain(
	record: SessionProcessingAudioChunkAttemptRecord
): PersistedAudioChunkAttempt {
	return {
		attemptId: record.attemptId,
		jobId: processingJobId(record.jobId),
		chunkId: record.chunkId,
		attemptNumber: record.attemptNumber,
		status: record.status as Exclude<AudioChunkPersistenceStatus, 'planned'>,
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

function usageToColumns(usage: AudioChunkUsage | undefined) {
	return {
		audioDurationMillis:
			usage?.audioDurationSeconds === undefined
				? null
				: secondsToMillis(usage.audioDurationSeconds),
		inputTokens: usage?.inputTokens ?? null,
		outputTokens: usage?.outputTokens ?? null,
		totalTokens: usage?.totalTokens ?? null,
		estimatedCostMinorUnits: usage?.estimatedCostMinorUnits ?? null,
		costCurrency: usage?.currency ?? null
	};
}

function usageRecordFields(record: {
	audioDurationMillis: number | null;
	inputTokens: number | null;
	outputTokens: number | null;
	totalTokens: number | null;
	estimatedCostMinorUnits: number | null;
	costCurrency: string | null;
}): { usage?: AudioChunkUsage } {
	if (
		record.audioDurationMillis === null &&
		record.inputTokens === null &&
		record.outputTokens === null &&
		record.totalTokens === null &&
		record.estimatedCostMinorUnits === null &&
		record.costCurrency === null
	) {
		return {};
	}

	return {
		usage: {
			...(record.audioDurationMillis === null
				? {}
				: { audioDurationSeconds: millisToSeconds(record.audioDurationMillis) }),
			...(record.inputTokens === null ? {} : { inputTokens: record.inputTokens }),
			...(record.outputTokens === null ? {} : { outputTokens: record.outputTokens }),
			...(record.totalTokens === null ? {} : { totalTokens: record.totalTokens }),
			...(record.estimatedCostMinorUnits === null
				? {}
				: { estimatedCostMinorUnits: record.estimatedCostMinorUnits }),
			...(record.costCurrency === null ? {} : { currency: record.costCurrency })
		}
	};
}

function secondsToMillis(value: number): number {
	return Math.round(value * 1000);
}

function millisToSeconds(value: number): number {
	return value / 1000;
}
