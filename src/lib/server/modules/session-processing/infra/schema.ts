import {
	check,
	index,
	integer,
	pgEnum,
	pgTable,
	primaryKey,
	text,
	uniqueIndex
} from 'drizzle-orm/pg-core';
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

export const sessionProcessingAllowanceReservationStatus = pgEnum(
	'session_processing_allowance_reservation_status',
	['active', 'outcome_unknown', 'reconciled', 'released']
);

export const sessionProcessingAllowanceUsageOutcome = pgEnum(
	'session_processing_allowance_usage_outcome',
	['succeeded', 'failed']
);

export const sessionProcessingActivationState = pgEnum('session_processing_activation_state', [
	'processing_started',
	'user_allowance_unavailable',
	'deployment_ceiling_reached',
	'deleted'
]);

export const sessionProcessingOneAttemptOverrideStatus = pgEnum(
	'session_processing_one_attempt_override_status',
	['authorized', 'consumed']
);

export const sessionProcessingSafetyAuditEvent = pgEnum('session_processing_safety_audit_event', [
	'one_attempt_override_authorized',
	'one_attempt_override_consumed',
	'one_attempt_override_ceiling_denied',
	'deployment_ceiling_changed'
]);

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
		completedAt: text('completed_at'),
		campaignLogGeneratedAt: text('campaign_log_generated_at')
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
		totalTokens: integer('total_tokens'),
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
		totalTokens: integer('total_tokens'),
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
		cachedInputTokens: integer('cached_input_tokens'),
		outputTokens: integer('output_tokens'),
		totalTokens: integer('total_tokens'),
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

export const sessionProcessingAllowancePolicies = pgTable(
	'session_processing_allowance_policies',
	{
		currency: text('currency').primaryKey(),
		rollingWindowSeconds: integer('rolling_window_seconds').notNull(),
		userAudioLimitSeconds: integer('user_audio_limit_seconds').notNull(),
		deploymentCostLimitMinorUnits: integer('deployment_cost_limit_minor_units').notNull(),
		revision: integer('revision').notNull().default(1),
		updatedAt: text('updated_at').notNull()
	},
	(table) => [
		check(
			'session_processing_allowance_policies_currency_check',
			sql`${table.currency} = upper(${table.currency}) AND length(${table.currency}) = 3`
		),
		check(
			'session_processing_allowance_policies_rolling_window_check',
			sql`${table.rollingWindowSeconds} > 0`
		),
		check(
			'session_processing_allowance_policies_audio_limit_check',
			sql`${table.userAudioLimitSeconds} >= 0`
		),
		check(
			'session_processing_allowance_policies_cost_limit_check',
			sql`${table.deploymentCostLimitMinorUnits} >= 0`
		),
		check('session_processing_allowance_policies_revision_check', sql`${table.revision} > 0`)
	]
);

export const sessionProcessingAllowanceDeploymentScopes = pgTable(
	'session_processing_allowance_deployment_scopes',
	{
		currency: text('currency').primaryKey(),
		createdAt: text('created_at').notNull()
	},
	(table) => [
		check(
			'session_processing_allowance_deployment_scopes_currency_check',
			sql`${table.currency} = upper(${table.currency}) AND length(${table.currency}) = 3`
		)
	]
);

export const sessionProcessingAllowanceUserScopes = pgTable(
	'session_processing_allowance_user_scopes',
	{
		personId: text('person_id').notNull(),
		currency: text('currency').notNull(),
		createdAt: text('created_at').notNull()
	},
	(table) => [
		primaryKey({ columns: [table.personId, table.currency] }),
		check(
			'session_processing_allowance_user_scopes_currency_check',
			sql`${table.currency} = upper(${table.currency}) AND length(${table.currency}) = 3`
		)
	]
);

export const sessionProcessingAllowanceReservations = pgTable(
	'session_processing_allowance_reservations',
	{
		id: text('id').primaryKey(),
		idempotencyKey: text('idempotency_key').notNull(),
		personId: text('person_id').notNull(),
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		jobId: text('job_id').notNull(),
		attemptId: text('attempt_id').notNull(),
		step: sessionProcessingStep('step').notNull(),
		requestedAudioSeconds: integer('requested_audio_seconds').notNull(),
		requestedCostMinorUnits: integer('requested_cost_minor_units').notNull(),
		currency: text('currency').notNull(),
		status: sessionProcessingAllowanceReservationStatus('status').notNull(),
		overrideActorId: text('override_actor_id'),
		overrideReason: text('override_reason'),
		releaseReason: text('release_reason'),
		releasedAt: text('released_at'),
		unknownMarkedAt: text('unknown_marked_at'),
		createdAt: text('created_at').notNull(),
		updatedAt: text('updated_at').notNull()
	},
	(table) => [
		uniqueIndex('session_processing_allowance_reservations_idempotency_uidx').on(
			table.idempotencyKey
		),
		uniqueIndex('session_processing_allowance_reservations_attempt_uidx').on(table.attemptId),
		index('session_processing_allowance_reservations_user_state_idx').on(
			table.personId,
			table.currency,
			table.status
		),
		index('session_processing_allowance_reservations_deployment_state_idx').on(
			table.currency,
			table.status
		),
		check(
			'session_processing_allowance_reservations_audio_check',
			sql`${table.requestedAudioSeconds} >= 0`
		),
		check(
			'session_processing_allowance_reservations_cost_check',
			sql`${table.requestedCostMinorUnits} >= 0`
		),
		check(
			'session_processing_allowance_reservations_currency_check',
			sql`${table.currency} = upper(${table.currency}) AND length(${table.currency}) = 3`
		),
		check(
			'session_processing_allowance_reservations_override_check',
			sql`(${table.overrideActorId} IS NULL AND ${table.overrideReason} IS NULL)
				OR (${table.overrideActorId} IS NOT NULL AND length(trim(${table.overrideReason})) > 0)`
		),
		check(
			'session_processing_allowance_reservations_release_check',
			sql`(${table.status} = 'released' AND ${table.releaseReason} IS NOT NULL AND ${table.releasedAt} IS NOT NULL)
				OR (${table.status} <> 'released' AND ${table.releaseReason} IS NULL AND ${table.releasedAt} IS NULL)`
		),
		check(
			'session_processing_allowance_reservations_unknown_check',
			sql`(${table.status} = 'outcome_unknown' AND ${table.unknownMarkedAt} IS NOT NULL)
				OR (${table.status} <> 'outcome_unknown')`
		)
	]
);

export const sessionProcessingAllowanceAttempts = pgTable(
	'session_processing_allowance_attempts',
	{
		attemptId: text('attempt_id').primaryKey(),
		reservationId: text('reservation_id')
			.notNull()
			.references(() => sessionProcessingAllowanceReservations.id),
		personId: text('person_id').notNull(),
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		jobId: text('job_id').notNull(),
		step: sessionProcessingStep('step').notNull(),
		state: sessionProcessingAllowanceReservationStatus('state').notNull(),
		providerAttemptKey: text('provider_attempt_key'),
		providerDispatchStartedAt: text('provider_dispatch_started_at'),
		createdAt: text('created_at').notNull(),
		updatedAt: text('updated_at').notNull()
	},
	(table) => [
		uniqueIndex('session_processing_allowance_attempts_reservation_uidx').on(table.reservationId),
		uniqueIndex('session_processing_allowance_attempts_provider_key_step_uidx')
			.on(table.providerAttemptKey, table.step)
			.where(sql`${table.providerAttemptKey} IS NOT NULL`),
		index('session_processing_allowance_attempts_job_idx').on(table.jobId, table.attemptId),
		check(
			'session_processing_allowance_attempts_dispatch_mapping_check',
			sql`(${table.providerAttemptKey} IS NULL AND ${table.providerDispatchStartedAt} IS NULL)
				OR (${table.providerAttemptKey} IS NOT NULL AND ${table.providerDispatchStartedAt} IS NOT NULL)`
		)
	]
);

export const sessionProcessingAllowanceUsage = pgTable(
	'session_processing_allowance_usage',
	{
		usageId: text('usage_id').primaryKey(),
		reservationId: text('reservation_id')
			.notNull()
			.references(() => sessionProcessingAllowanceReservations.id),
		idempotencyKey: text('idempotency_key').notNull(),
		personId: text('person_id').notNull(),
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		jobId: text('job_id').notNull(),
		attemptId: text('attempt_id').notNull(),
		step: sessionProcessingStep('step').notNull(),
		outcome: sessionProcessingAllowanceUsageOutcome('outcome').notNull(),
		processedAudioSeconds: integer('processed_audio_seconds').notNull(),
		costMinorUnits: integer('cost_minor_units').notNull(),
		currency: text('currency').notNull(),
		occurredAt: text('occurred_at').notNull(),
		createdAt: text('created_at').notNull()
	},
	(table) => [
		uniqueIndex('session_processing_allowance_usage_reservation_uidx').on(table.reservationId),
		uniqueIndex('session_processing_allowance_usage_idempotency_uidx').on(table.idempotencyKey),
		uniqueIndex('session_processing_allowance_usage_attempt_uidx').on(table.attemptId),
		index('session_processing_allowance_usage_user_window_idx').on(
			table.personId,
			table.currency,
			table.occurredAt
		),
		index('session_processing_allowance_usage_deployment_idx').on(table.currency, table.occurredAt),
		check(
			'session_processing_allowance_usage_audio_check',
			sql`${table.processedAudioSeconds} >= 0`
		),
		check('session_processing_allowance_usage_cost_check', sql`${table.costMinorUnits} >= 0`),
		check(
			'session_processing_allowance_usage_currency_check',
			sql`${table.currency} = upper(${table.currency}) AND length(${table.currency}) = 3`
		)
	]
);

export const sessionProcessingActivationStates = pgTable(
	'session_processing_activation_states',
	{
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		personId: text('person_id').notNull(),
		jobId: text('job_id').notNull(),
		attemptId: text('attempt_id').notNull(),
		idempotencyKey: text('idempotency_key').notNull(),
		rawAudioReferenceId: text('raw_audio_reference_id').notNull(),
		state: sessionProcessingActivationState('state').notNull(),
		remainingAudioSeconds: integer('remaining_audio_seconds').notNull(),
		nextAudioRenewalAt: text('next_audio_renewal_at'),
		requestedAudioSeconds: integer('requested_audio_seconds'),
		requestedCostMinorUnits: integer('requested_cost_minor_units'),
		currency: text('currency'),
		updatedAt: text('updated_at').notNull()
	},
	(table) => [
		primaryKey({ columns: [table.campaignId, table.sessionId] }),
		uniqueIndex('session_processing_activation_states_idempotency_uidx').on(table.idempotencyKey),
		index('session_processing_activation_states_by_person_idx').on(
			table.personId,
			table.state,
			table.updatedAt
		),
		check(
			'session_processing_activation_states_remaining_audio_check',
			sql`${table.remainingAudioSeconds} >= 0`
		),
		check(
			'session_processing_activation_states_request_consistency_check',
			sql`(${table.requestedAudioSeconds} IS NULL AND ${table.requestedCostMinorUnits} IS NULL AND ${table.currency} IS NULL)
				OR (${table.requestedAudioSeconds} IS NOT NULL AND ${table.requestedAudioSeconds} >= 0
					AND ${table.requestedCostMinorUnits} IS NOT NULL AND ${table.requestedCostMinorUnits} >= 0
					AND ${table.currency} = upper(${table.currency}) AND length(${table.currency}) = 3)`
		)
	]
);

export const sessionProcessingOneAttemptOverrides = pgTable(
	'session_processing_one_attempt_overrides',
	{
		idempotencyKey: text('idempotency_key')
			.primaryKey()
			.references(() => sessionProcessingActivationStates.idempotencyKey),
		personId: text('person_id').notNull(),
		attemptId: text('attempt_id').notNull(),
		actorPersonId: text('actor_person_id').notNull(),
		expectedActorGrantRevision: integer('expected_actor_grant_revision').notNull(),
		reason: text('reason').notNull(),
		currency: text('currency').notNull(),
		status: sessionProcessingOneAttemptOverrideStatus('status').notNull(),
		authorizedAt: text('authorized_at').notNull(),
		consumedAt: text('consumed_at')
	},
	(table) => [
		uniqueIndex('session_processing_one_attempt_overrides_attempt_uidx').on(table.attemptId),
		index('session_processing_one_attempt_overrides_status_idx').on(
			table.status,
			table.authorizedAt
		),
		check(
			'session_processing_one_attempt_overrides_actor_revision_check',
			sql`${table.expectedActorGrantRevision} > 0`
		),
		check(
			'session_processing_one_attempt_overrides_consumed_check',
			sql`(${table.status} = 'authorized' AND ${table.consumedAt} IS NULL)
				OR (${table.status} = 'consumed' AND ${table.consumedAt} IS NOT NULL)`
		)
	]
);

export const sessionProcessingSafetyAudit = pgTable(
	'session_processing_safety_audit',
	{
		auditId: text('audit_id').primaryKey(),
		event: sessionProcessingSafetyAuditEvent('event').notNull(),
		actorPersonId: text('actor_person_id').notNull(),
		targetPersonId: text('target_person_id'),
		targetAttemptId: text('target_attempt_id'),
		reason: text('reason').notNull(),
		currency: text('currency').notNull(),
		previousCostLimitMinorUnits: integer('previous_cost_limit_minor_units'),
		nextCostLimitMinorUnits: integer('next_cost_limit_minor_units'),
		occurredAt: text('occurred_at').notNull()
	},
	(table) => [index('session_processing_safety_audit_occurred_at_idx').on(table.occurredAt)]
);

export const sessionProcessingReliableUsageBackfillControl = pgTable(
	'session_processing_reliable_usage_backfill_control',
	{
		controlId: text('control_id').primaryKey(),
		updatedAt: text('updated_at').notNull()
	},
	(table) => [
		check(
			'session_processing_reliable_usage_backfill_control_singleton_check',
			sql`${table.controlId} = 'global'`
		)
	]
);

export const sessionProcessingReliableUsageBackfillSources = pgTable(
	'session_processing_reliable_usage_backfill_sources',
	{
		sourceAttemptKey: text('source_attempt_key').notNull(),
		step: sessionProcessingStep('step').notNull(),
		classification: text('classification').notNull(),
		ambiguityReason: text('ambiguity_reason'),
		usageId: text('usage_id'),
		providerRecordCount: integer('provider_record_count').notNull(),
		processedAt: text('processed_at').notNull()
	},
	(table) => [
		primaryKey({ columns: [table.sourceAttemptKey, table.step] }),
		index('session_processing_reliable_usage_backfill_sources_ambiguity_idx').on(
			table.classification,
			table.ambiguityReason
		),
		check(
			'session_processing_reliable_usage_backfill_sources_classification_check',
			sql`${table.classification} IN ('backfilled', 'already_accounted', 'ambiguous')`
		),
		check(
			'session_processing_reliable_usage_backfill_sources_reason_check',
			sql`(${table.classification} = 'ambiguous' AND ${table.ambiguityReason} IS NOT NULL)
				OR (${table.classification} <> 'ambiguous' AND ${table.ambiguityReason} IS NULL)`
		),
		check(
			'session_processing_reliable_usage_backfill_sources_usage_check',
			sql`(${table.classification} = 'backfilled' AND ${table.usageId} IS NOT NULL)
				OR ${table.classification} <> 'backfilled'`
		),
		check(
			'session_processing_reliable_usage_backfill_sources_record_count_check',
			sql`${table.providerRecordCount} >= 0`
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
export type SessionProcessingAllowancePolicyRecord =
	typeof sessionProcessingAllowancePolicies.$inferSelect;
export type SessionProcessingAllowancePolicyInsert =
	typeof sessionProcessingAllowancePolicies.$inferInsert;
export type SessionProcessingAllowanceReservationRecord =
	typeof sessionProcessingAllowanceReservations.$inferSelect;
export type SessionProcessingAllowanceReservationInsert =
	typeof sessionProcessingAllowanceReservations.$inferInsert;
export type SessionProcessingAllowanceAttemptRecord =
	typeof sessionProcessingAllowanceAttempts.$inferSelect;
export type SessionProcessingAllowanceAttemptInsert =
	typeof sessionProcessingAllowanceAttempts.$inferInsert;
export type SessionProcessingAllowanceUsageRecord =
	typeof sessionProcessingAllowanceUsage.$inferSelect;
export type SessionProcessingAllowanceUsageInsert =
	typeof sessionProcessingAllowanceUsage.$inferInsert;
export type SessionProcessingActivationStateRecord =
	typeof sessionProcessingActivationStates.$inferSelect;
export type SessionProcessingActivationStateInsert =
	typeof sessionProcessingActivationStates.$inferInsert;
export type SessionProcessingOneAttemptOverrideRecord =
	typeof sessionProcessingOneAttemptOverrides.$inferSelect;
export type SessionProcessingSafetyAuditRecord = typeof sessionProcessingSafetyAudit.$inferSelect;
export type SessionProcessingReliableUsageBackfillSourceRecord =
	typeof sessionProcessingReliableUsageBackfillSources.$inferSelect;
