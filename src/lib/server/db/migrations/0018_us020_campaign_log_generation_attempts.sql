CREATE TYPE session_processing_campaign_log_generation_attempt_status AS ENUM (
	'completed',
	'failed'
);

CREATE TABLE session_processing_campaign_log_generation_attempts (
	attempt_id text PRIMARY KEY,
	job_id text NOT NULL,
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	attempt_number integer NOT NULL,
	status session_processing_campaign_log_generation_attempt_status NOT NULL,
	provider_name text,
	provider_model text,
	provider_correlation_id text,
	failure_class text,
	failure_reason text,
	input_tokens integer,
	output_tokens integer,
	estimated_cost_minor_units integer,
	cost_currency text,
	started_at text NOT NULL,
	finished_at text,
	created_at text NOT NULL,
	CONSTRAINT session_processing_campaign_log_generation_attempts_attempt_number_check CHECK (
		attempt_number >= 1
	)
);

CREATE INDEX session_processing_campaign_log_generation_attempts_by_job_idx
	ON session_processing_campaign_log_generation_attempts (job_id, attempt_number);

CREATE INDEX session_processing_campaign_log_generation_attempts_by_campaign_session_idx
	ON session_processing_campaign_log_generation_attempts (campaign_id, session_id, created_at);
