CREATE TYPE session_processing_queue_state AS ENUM (
	'queued',
	'leased',
	'completed',
	'failed',
	'abandoned'
);

CREATE TYPE session_processing_queue_attempt_outcome AS ENUM (
	'claimed',
	'lease_expired',
	'completed',
	'retry_scheduled',
	'failed',
	'abandoned'
);

CREATE TABLE session_processing_queue_jobs (
	job_id text PRIMARY KEY,
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	state session_processing_queue_state NOT NULL,
	raw_audio_json text NOT NULL,
	vocabulary_context_json text NOT NULL,
	transcript_json text,
	attempt_count integer NOT NULL DEFAULT 0,
	max_attempts integer NOT NULL,
	available_at text NOT NULL,
	lease_owner text,
	lease_expires_at text,
	last_failure_class text,
	last_failure_reason text,
	created_at text NOT NULL,
	updated_at text NOT NULL,
	completed_at text,
	CONSTRAINT session_processing_queue_jobs_attempt_count_check CHECK (attempt_count >= 0),
	CONSTRAINT session_processing_queue_jobs_max_attempts_check CHECK (max_attempts >= 1)
);

CREATE INDEX session_processing_queue_jobs_claim_idx
	ON session_processing_queue_jobs (state, available_at, lease_expires_at, created_at);

CREATE INDEX session_processing_queue_jobs_by_campaign_session_idx
	ON session_processing_queue_jobs (campaign_id, session_id);

CREATE TABLE session_processing_queue_attempts (
	attempt_id text PRIMARY KEY,
	job_id text NOT NULL,
	attempt_number integer NOT NULL,
	worker_id text NOT NULL,
	claimed_at text NOT NULL,
	lease_expires_at text NOT NULL,
	finished_at text,
	outcome session_processing_queue_attempt_outcome NOT NULL,
	failure_class text,
	failure_reason text,
	created_at text NOT NULL,
	CONSTRAINT session_processing_queue_attempts_attempt_number_check CHECK (attempt_number >= 1)
);

CREATE INDEX session_processing_queue_attempts_by_job_idx
	ON session_processing_queue_attempts (job_id, attempt_number);
