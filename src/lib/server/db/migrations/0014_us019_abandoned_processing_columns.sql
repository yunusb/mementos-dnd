ALTER TABLE session_processing_jobs
	ADD COLUMN abandoned_step session_processing_step,
	ADD COLUMN abandoned_at text,
	ADD COLUMN abandoned_by text;

ALTER TABLE session_processing_operational_records
	ADD COLUMN abandoned_step session_processing_step,
	ADD COLUMN abandoned_at text,
	ADD COLUMN abandoned_by text;

ALTER TABLE session_processing_jobs
	DROP CONSTRAINT IF EXISTS session_processing_jobs_step_consistency_check;

ALTER TABLE session_processing_jobs
	ADD CONSTRAINT session_processing_jobs_step_consistency_check
	CHECK (
		(
			status = 'transcribing'
			AND current_step = 'transcription'
			AND failed_step IS NULL
			AND failure_class IS NULL
			AND failure_reason IS NULL
			AND abandoned_step IS NULL
			AND abandoned_at IS NULL
			AND abandoned_by IS NULL
		) OR (
			status = 'generating_campaign_log'
			AND current_step = 'campaign_log_generation'
			AND failed_step IS NULL
			AND failure_class IS NULL
			AND failure_reason IS NULL
			AND abandoned_step IS NULL
			AND abandoned_at IS NULL
			AND abandoned_by IS NULL
		) OR (
			status = 'ready_for_review'
			AND current_step IS NULL
			AND failed_step IS NULL
			AND failure_class IS NULL
			AND failure_reason IS NULL
			AND abandoned_step IS NULL
			AND abandoned_at IS NULL
			AND abandoned_by IS NULL
		) OR (
			status = 'failed'
			AND current_step IS NULL
			AND failed_step IS NOT NULL
			AND abandoned_step IS NULL
			AND abandoned_at IS NULL
			AND abandoned_by IS NULL
		) OR (
			status = 'abandoned'
			AND current_step IS NULL
			AND failed_step IS NULL
			AND failure_class IS NULL
			AND failure_reason IS NULL
			AND abandoned_step IS NOT NULL
			AND abandoned_at IS NOT NULL
			AND abandoned_by IS NOT NULL
		)
	);
