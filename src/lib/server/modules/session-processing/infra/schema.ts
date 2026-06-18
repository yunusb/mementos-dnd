import { check, index, integer, pgEnum, pgTable, text } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const sessionProcessingStatusCode = pgEnum('session_processing_status_code', [
	'transcribing',
	'generating_campaign_log',
	'ready_for_review',
	'failed',
	'abandoned'
]);

export const sessionProcessingStep = pgEnum('session_processing_step', [
	'transcription',
	'campaign_log_generation'
]);

export const sessionProcessingQueueState = pgEnum('session_processing_queue_state', [
	'queued',
	'leased',
	'completed',
	'failed',
	'abandoned'
]);

export const sessionProcessingQueueAttemptOutcome = pgEnum(
	'session_processing_queue_attempt_outcome',
	['claimed', 'lease_expired', 'completed', 'retry_scheduled', 'failed', 'abandoned']
);

export const sessionProcessingAudioChunkStatus = pgEnum('session_processing_audio_chunk_status', [
	'planned',
	'processing',
	'completed',
	'failed',
	'abandoned'
]);

export const sessionProcessingCampaignLogGenerationAttemptStatus = pgEnum(
	'session_processing_campaign_log_generation_attempt_status',
	['completed', 'failed']
);

export const sessionProcessingJobs = pgTable(
	'session_processing_jobs',
	{
		id: text('id').primaryKey(),
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		status: sessionProcessingStatusCode('status').notNull(),
		currentStep: sessionProcessingStep('current_step'),
		failedStep: sessionProcessingStep('failed_step'),
		failureClass: text('failure_class'),
		failureReason: text('failure_reason'),
		abandonedStep: sessionProcessingStep('abandoned_step'),
		abandonedAt: text('abandoned_at'),
		abandonedBy: text('abandoned_by'),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`),
		updatedAt: text('updated_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		check(
			'session_processing_jobs_step_consistency_check',
			sql`(
				${table.status} = 'transcribing'
				AND ${table.currentStep} = 'transcription'
				AND ${table.failedStep} IS NULL
				AND ${table.failureClass} IS NULL
				AND ${table.failureReason} IS NULL
				AND ${table.abandonedStep} IS NULL
				AND ${table.abandonedAt} IS NULL
				AND ${table.abandonedBy} IS NULL
			) OR (
				${table.status} = 'generating_campaign_log'
				AND ${table.currentStep} = 'campaign_log_generation'
				AND ${table.failedStep} IS NULL
				AND ${table.failureClass} IS NULL
				AND ${table.failureReason} IS NULL
				AND ${table.abandonedStep} IS NULL
				AND ${table.abandonedAt} IS NULL
				AND ${table.abandonedBy} IS NULL
			) OR (
				${table.status} = 'ready_for_review'
				AND ${table.currentStep} IS NULL
				AND ${table.failedStep} IS NULL
				AND ${table.failureClass} IS NULL
				AND ${table.failureReason} IS NULL
				AND ${table.abandonedStep} IS NULL
				AND ${table.abandonedAt} IS NULL
				AND ${table.abandonedBy} IS NULL
			) OR (
				${table.status} = 'failed'
				AND ${table.currentStep} IS NULL
				AND ${table.failedStep} IS NOT NULL
				AND ${table.abandonedStep} IS NULL
				AND ${table.abandonedAt} IS NULL
				AND ${table.abandonedBy} IS NULL
			) OR (
				${table.status} = 'abandoned'
				AND ${table.currentStep} IS NULL
				AND ${table.failedStep} IS NULL
				AND ${table.failureClass} IS NULL
				AND ${table.failureReason} IS NULL
				AND ${table.abandonedStep} IS NOT NULL
				AND ${table.abandonedAt} IS NOT NULL
				AND ${table.abandonedBy} IS NOT NULL
			)`
		),
		index('session_processing_jobs_by_campaign_session_updated_idx').on(
			table.campaignId,
			table.sessionId,
			table.updatedAt
		),
		index('session_processing_jobs_by_status_updated_idx').on(table.status, table.updatedAt)
	]
);

export const sessionProcessingOperationalRecords = pgTable(
	'session_processing_operational_records',
	{
		id: text('id').primaryKey(),
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		jobId: text('job_id').notNull(),
		status: sessionProcessingStatusCode('status').notNull(),
		step: sessionProcessingStep('step'),
		attemptId: text('attempt_id'),
		durationMillis: integer('duration_millis'),
		failureClass: text('failure_class'),
		failureReason: text('failure_reason'),
		abandonedStep: sessionProcessingStep('abandoned_step'),
		abandonedAt: text('abandoned_at'),
		abandonedBy: text('abandoned_by'),
		createdAt: text('created_at').notNull()
	},
	(table) => [
		index('session_processing_operational_by_job_idx').on(table.jobId, table.createdAt),
		index('session_processing_operational_by_campaign_session_idx').on(
			table.campaignId,
			table.sessionId,
			table.createdAt
		)
	]
);

export const sessionProcessingQueueJobs = pgTable(
	'session_processing_queue_jobs',
	{
		jobId: text('job_id').primaryKey(),
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		state: sessionProcessingQueueState('state').notNull(),
		rawAudioJson: text('raw_audio_json').notNull(),
		vocabularyContextJson: text('vocabulary_context_json').notNull(),
		transcriptJson: text('transcript_json'),
		attemptCount: integer('attempt_count').notNull().default(0),
		maxAttempts: integer('max_attempts').notNull(),
		availableAt: text('available_at').notNull(),
		leaseOwner: text('lease_owner'),
		leaseExpiresAt: text('lease_expires_at'),
		lastFailureClass: text('last_failure_class'),
		lastFailureReason: text('last_failure_reason'),
		createdAt: text('created_at').notNull(),
		updatedAt: text('updated_at').notNull(),
		completedAt: text('completed_at')
	},
	(table) => [
		check('session_processing_queue_jobs_attempt_count_check', sql`${table.attemptCount} >= 0`),
		check('session_processing_queue_jobs_max_attempts_check', sql`${table.maxAttempts} >= 1`),
		index('session_processing_queue_jobs_claim_idx').on(
			table.state,
			table.availableAt,
			table.leaseExpiresAt,
			table.createdAt
		),
		index('session_processing_queue_jobs_by_campaign_session_idx').on(
			table.campaignId,
			table.sessionId
		)
	]
);

export const sessionProcessingQueueAttempts = pgTable(
	'session_processing_queue_attempts',
	{
		attemptId: text('attempt_id').primaryKey(),
		jobId: text('job_id').notNull(),
		attemptNumber: integer('attempt_number').notNull(),
		workerId: text('worker_id').notNull(),
		claimedAt: text('claimed_at').notNull(),
		leaseExpiresAt: text('lease_expires_at').notNull(),
		finishedAt: text('finished_at'),
		outcome: sessionProcessingQueueAttemptOutcome('outcome').notNull(),
		failureClass: text('failure_class'),
		failureReason: text('failure_reason'),
		createdAt: text('created_at').notNull()
	},
	(table) => [
		check(
			'session_processing_queue_attempts_attempt_number_check',
			sql`${table.attemptNumber} >= 1`
		),
		index('session_processing_queue_attempts_by_job_idx').on(table.jobId, table.attemptNumber)
	]
);

export const sessionProcessingAudioChunks = pgTable(
	'session_processing_audio_chunks',
	{
		chunkId: text('chunk_id').primaryKey(),
		jobId: text('job_id').notNull(),
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		sourceRawAudioReferenceId: text('source_raw_audio_reference_id').notNull(),
		chunkIndex: integer('chunk_index').notNull(),
		requestStartMillis: integer('request_start_millis').notNull(),
		requestEndMillis: integer('request_end_millis').notNull(),
		coreStartMillis: integer('core_start_millis').notNull(),
		coreEndMillis: integer('core_end_millis').notNull(),
		leadingOverlapMillis: integer('leading_overlap_millis').notNull(),
		trailingOverlapMillis: integer('trailing_overlap_millis').notNull(),
		durationMillis: integer('duration_millis').notNull(),
		artifactStorageKey: text('artifact_storage_key'),
		status: sessionProcessingAudioChunkStatus('status').notNull(),
		attemptCount: integer('attempt_count').notNull().default(0),
		providerName: text('provider_name'),
		providerModel: text('provider_model'),
		providerCorrelationId: text('provider_correlation_id'),
		failureClass: text('failure_class'),
		failureReason: text('failure_reason'),
		audioDurationMillis: integer('audio_duration_millis'),
		inputTokens: integer('input_tokens'),
		outputTokens: integer('output_tokens'),
		estimatedCostMinorUnits: integer('estimated_cost_minor_units'),
		costCurrency: text('cost_currency'),
		createdAt: text('created_at').notNull(),
		updatedAt: text('updated_at').notNull()
	},
	(table) => [
		check('session_processing_audio_chunks_index_check', sql`${table.chunkIndex} >= 0`),
		check('session_processing_audio_chunks_attempt_count_check', sql`${table.attemptCount} >= 0`),
		check(
			'session_processing_audio_chunks_offsets_check',
			sql`${table.requestStartMillis} >= 0
				AND ${table.requestEndMillis} >= ${table.requestStartMillis}
				AND ${table.coreStartMillis} >= ${table.requestStartMillis}
				AND ${table.coreEndMillis} <= ${table.requestEndMillis}
				AND ${table.coreEndMillis} >= ${table.coreStartMillis}
				AND ${table.durationMillis} = ${table.requestEndMillis} - ${table.requestStartMillis}
				AND ${table.leadingOverlapMillis} >= 0
				AND ${table.trailingOverlapMillis} >= 0`
		),
		index('session_processing_audio_chunks_by_job_idx').on(table.jobId, table.chunkIndex),
		index('session_processing_audio_chunks_by_campaign_session_idx').on(
			table.campaignId,
			table.sessionId
		),
		index('session_processing_audio_chunks_by_status_idx').on(table.status, table.updatedAt)
	]
);

export const sessionProcessingAudioChunkAttempts = pgTable(
	'session_processing_audio_chunk_attempts',
	{
		attemptId: text('attempt_id').primaryKey(),
		jobId: text('job_id').notNull(),
		chunkId: text('chunk_id').notNull(),
		attemptNumber: integer('attempt_number').notNull(),
		status: sessionProcessingAudioChunkStatus('status').notNull(),
		providerName: text('provider_name'),
		providerModel: text('provider_model'),
		providerCorrelationId: text('provider_correlation_id'),
		failureClass: text('failure_class'),
		failureReason: text('failure_reason'),
		audioDurationMillis: integer('audio_duration_millis'),
		inputTokens: integer('input_tokens'),
		outputTokens: integer('output_tokens'),
		estimatedCostMinorUnits: integer('estimated_cost_minor_units'),
		costCurrency: text('cost_currency'),
		startedAt: text('started_at').notNull(),
		finishedAt: text('finished_at'),
		createdAt: text('created_at').notNull()
	},
	(table) => [
		check(
			'session_processing_audio_chunk_attempts_attempt_number_check',
			sql`${table.attemptNumber} >= 1`
		),
		check(
			'session_processing_audio_chunk_attempts_status_check',
			sql`${table.status} <> 'planned'`
		),
		index('session_processing_audio_chunk_attempts_by_job_idx').on(
			table.jobId,
			table.attemptNumber
		),
		index('session_processing_audio_chunk_attempts_by_chunk_idx').on(
			table.chunkId,
			table.attemptNumber
		)
	]
);

export const sessionProcessingCampaignLogGenerationAttempts = pgTable(
	'session_processing_campaign_log_generation_attempts',
	{
		attemptId: text('attempt_id').primaryKey(),
		jobId: text('job_id').notNull(),
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		attemptNumber: integer('attempt_number').notNull(),
		status: sessionProcessingCampaignLogGenerationAttemptStatus('status').notNull(),
		providerName: text('provider_name'),
		providerModel: text('provider_model'),
		providerCorrelationId: text('provider_correlation_id'),
		failureClass: text('failure_class'),
		failureReason: text('failure_reason'),
		inputTokens: integer('input_tokens'),
		outputTokens: integer('output_tokens'),
		estimatedCostMinorUnits: integer('estimated_cost_minor_units'),
		costCurrency: text('cost_currency'),
		startedAt: text('started_at').notNull(),
		finishedAt: text('finished_at'),
		createdAt: text('created_at').notNull()
	},
	(table) => [
		check(
			'session_processing_campaign_log_generation_attempts_attempt_number_check',
			sql`${table.attemptNumber} >= 1`
		),
		index('session_processing_campaign_log_generation_attempts_by_job_idx').on(
			table.jobId,
			table.attemptNumber
		),
		index('session_processing_campaign_log_generation_attempts_by_campaign_session_idx').on(
			table.campaignId,
			table.sessionId,
			table.createdAt
		)
	]
);

export type SessionProcessingJobRecord = typeof sessionProcessingJobs.$inferSelect;
export type SessionProcessingJobInsert = typeof sessionProcessingJobs.$inferInsert;
export type SessionProcessingOperationalRecord =
	typeof sessionProcessingOperationalRecords.$inferSelect;
export type SessionProcessingOperationalRecordInsert =
	typeof sessionProcessingOperationalRecords.$inferInsert;
export type SessionProcessingQueueJobRecord = typeof sessionProcessingQueueJobs.$inferSelect;
export type SessionProcessingQueueJobInsert = typeof sessionProcessingQueueJobs.$inferInsert;
export type SessionProcessingQueueAttemptRecord =
	typeof sessionProcessingQueueAttempts.$inferSelect;
export type SessionProcessingQueueAttemptInsert =
	typeof sessionProcessingQueueAttempts.$inferInsert;
export type SessionProcessingAudioChunkRecord = typeof sessionProcessingAudioChunks.$inferSelect;
export type SessionProcessingAudioChunkInsert = typeof sessionProcessingAudioChunks.$inferInsert;
export type SessionProcessingAudioChunkAttemptRecord =
	typeof sessionProcessingAudioChunkAttempts.$inferSelect;
export type SessionProcessingAudioChunkAttemptInsert =
	typeof sessionProcessingAudioChunkAttempts.$inferInsert;
export type SessionProcessingCampaignLogGenerationAttemptRecord =
	typeof sessionProcessingCampaignLogGenerationAttempts.$inferSelect;
export type SessionProcessingCampaignLogGenerationAttemptInsert =
	typeof sessionProcessingCampaignLogGenerationAttempts.$inferInsert;
