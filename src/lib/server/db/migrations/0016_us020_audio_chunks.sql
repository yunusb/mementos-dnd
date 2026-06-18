CREATE TYPE session_processing_audio_chunk_status AS ENUM (
	'planned',
	'processing',
	'completed',
	'failed',
	'abandoned'
);

CREATE TABLE session_processing_audio_chunks (
	chunk_id text PRIMARY KEY,
	job_id text NOT NULL,
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	source_raw_audio_reference_id text NOT NULL,
	chunk_index integer NOT NULL,
	request_start_millis integer NOT NULL,
	request_end_millis integer NOT NULL,
	core_start_millis integer NOT NULL,
	core_end_millis integer NOT NULL,
	leading_overlap_millis integer NOT NULL,
	trailing_overlap_millis integer NOT NULL,
	duration_millis integer NOT NULL,
	artifact_storage_key text,
	status session_processing_audio_chunk_status NOT NULL,
	attempt_count integer NOT NULL DEFAULT 0,
	provider_correlation_id text,
	failure_class text,
	failure_reason text,
	audio_duration_millis integer,
	input_tokens integer,
	output_tokens integer,
	estimated_cost_minor_units integer,
	cost_currency text,
	created_at text NOT NULL,
	updated_at text NOT NULL,
	CONSTRAINT session_processing_audio_chunks_index_check CHECK (chunk_index >= 0),
	CONSTRAINT session_processing_audio_chunks_attempt_count_check CHECK (attempt_count >= 0),
	CONSTRAINT session_processing_audio_chunks_offsets_check CHECK (
		request_start_millis >= 0
		AND request_end_millis >= request_start_millis
		AND core_start_millis >= request_start_millis
		AND core_end_millis <= request_end_millis
		AND core_end_millis >= core_start_millis
		AND duration_millis = request_end_millis - request_start_millis
		AND leading_overlap_millis >= 0
		AND trailing_overlap_millis >= 0
	)
);

CREATE INDEX session_processing_audio_chunks_by_job_idx
	ON session_processing_audio_chunks (job_id, chunk_index);

CREATE INDEX session_processing_audio_chunks_by_campaign_session_idx
	ON session_processing_audio_chunks (campaign_id, session_id);

CREATE INDEX session_processing_audio_chunks_by_status_idx
	ON session_processing_audio_chunks (status, updated_at);

CREATE TABLE session_processing_audio_chunk_attempts (
	attempt_id text PRIMARY KEY,
	job_id text NOT NULL,
	chunk_id text NOT NULL,
	attempt_number integer NOT NULL,
	status session_processing_audio_chunk_status NOT NULL,
	provider_correlation_id text,
	failure_class text,
	failure_reason text,
	audio_duration_millis integer,
	input_tokens integer,
	output_tokens integer,
	estimated_cost_minor_units integer,
	cost_currency text,
	started_at text NOT NULL,
	finished_at text,
	created_at text NOT NULL,
	CONSTRAINT session_processing_audio_chunk_attempts_attempt_number_check CHECK (
		attempt_number >= 1
	),
	CONSTRAINT session_processing_audio_chunk_attempts_status_check CHECK (status <> 'planned')
);

CREATE INDEX session_processing_audio_chunk_attempts_by_job_idx
	ON session_processing_audio_chunk_attempts (job_id, attempt_number);

CREATE INDEX session_processing_audio_chunk_attempts_by_chunk_idx
	ON session_processing_audio_chunk_attempts (chunk_id, attempt_number);
