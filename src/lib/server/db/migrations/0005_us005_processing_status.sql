CREATE TYPE session_processing_status_code AS ENUM (
	'transcribing',
	'generating_campaign_log',
	'ready_for_review',
	'failed'
);

CREATE TYPE session_processing_step AS ENUM (
	'transcription',
	'campaign_log_generation'
);

CREATE TABLE session_processing_jobs (
	id text PRIMARY KEY,
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	status session_processing_status_code NOT NULL,
	current_step session_processing_step,
	failed_step session_processing_step,
	failure_class text,
	failure_reason text,
	created_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	updated_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT session_processing_jobs_step_consistency_check CHECK (
		(
			status = 'transcribing'
			AND current_step = 'transcription'
			AND failed_step IS NULL
			AND failure_class IS NULL
			AND failure_reason IS NULL
		) OR (
			status = 'generating_campaign_log'
			AND current_step = 'campaign_log_generation'
			AND failed_step IS NULL
			AND failure_class IS NULL
			AND failure_reason IS NULL
		) OR (
			status = 'ready_for_review'
			AND current_step IS NULL
			AND failed_step IS NULL
			AND failure_class IS NULL
			AND failure_reason IS NULL
		) OR (
			status = 'failed'
			AND current_step IS NULL
			AND failed_step IS NOT NULL
		)
	)
);

CREATE INDEX session_processing_jobs_by_campaign_session_updated_idx
	ON session_processing_jobs (campaign_id, session_id, updated_at);

CREATE INDEX session_processing_jobs_by_status_updated_idx
	ON session_processing_jobs (status, updated_at);

CREATE TABLE session_processing_operational_records (
	id text PRIMARY KEY,
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	job_id text NOT NULL,
	status session_processing_status_code NOT NULL,
	step session_processing_step,
	attempt_id text,
	duration_millis integer,
	failure_class text,
	failure_reason text,
	created_at text NOT NULL
);

CREATE INDEX session_processing_operational_by_job_idx
	ON session_processing_operational_records (job_id, created_at);

CREATE INDEX session_processing_operational_by_campaign_session_idx
	ON session_processing_operational_records (campaign_id, session_id, created_at);
