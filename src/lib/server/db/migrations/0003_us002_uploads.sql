CREATE TYPE campaign_record_upload_attempt_state AS ENUM (
	'pending_multipart_upload',
	'uploaded',
	'rejected',
	'aborted',
	'failed_validation'
);

CREATE TYPE campaign_record_upload_operational_event_type AS ENUM (
	'upload_attempt_created',
	'upload_validation_failed',
	'upload_accepted',
	'upload_aborted',
	'upload_guardrail_denied'
);

CREATE TABLE campaign_record_upload_attempts (
	id text PRIMARY KEY,
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	state campaign_record_upload_attempt_state NOT NULL,
	file_name text NOT NULL,
	content_type text NOT NULL,
	size_bytes integer NOT NULL,
	part_count integer NOT NULL,
	initiated_by text,
	initiated_at text,
	uploaded_by text,
	uploaded_at text,
	aborted_by text,
	aborted_at text,
	rejection_reason text,
	rejected_at text,
	validation_failure_reason text,
	failed_at text,
	raw_audio_reference_id text,
	raw_audio_storage_key text,
	raw_audio_file_name text,
	raw_audio_content_type text,
	raw_audio_size_bytes integer,
	raw_audio_duration_seconds integer,
	created_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	updated_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

CREATE INDEX campaign_record_upload_attempts_by_session_idx
	ON campaign_record_upload_attempts (campaign_id, session_id, created_at);

CREATE INDEX campaign_record_upload_attempts_by_state_idx
	ON campaign_record_upload_attempts (state, created_at);

CREATE TABLE campaign_record_retained_raw_audio_references (
	reference_id text PRIMARY KEY,
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	upload_attempt_id text NOT NULL,
	storage_key text NOT NULL,
	file_name text NOT NULL,
	content_type text NOT NULL,
	size_bytes integer NOT NULL,
	duration_seconds integer,
	retained_at text NOT NULL,
	created_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

CREATE UNIQUE INDEX campaign_record_retained_raw_audio_upload_unique
	ON campaign_record_retained_raw_audio_references (upload_attempt_id);

CREATE INDEX campaign_record_retained_raw_audio_by_session_idx
	ON campaign_record_retained_raw_audio_references (campaign_id, session_id);

CREATE TABLE campaign_record_accepted_uploads (
	upload_attempt_id text PRIMARY KEY,
	person_id text NOT NULL,
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	raw_audio_reference_id text NOT NULL,
	accepted_at text NOT NULL,
	created_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

CREATE INDEX campaign_record_accepted_uploads_by_person_campaign_idx
	ON campaign_record_accepted_uploads (person_id, campaign_id, accepted_at);

CREATE TABLE campaign_record_upload_operational_records (
	id text PRIMARY KEY,
	event_type campaign_record_upload_operational_event_type NOT NULL,
	person_id text,
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	upload_attempt_id text NOT NULL,
	upload_state campaign_record_upload_attempt_state NOT NULL,
	file_name text,
	content_type text,
	size_bytes integer,
	duration_seconds integer,
	failure_class text,
	failure_reason text,
	created_at text NOT NULL
);

CREATE INDEX campaign_record_upload_operational_by_attempt_idx
	ON campaign_record_upload_operational_records (upload_attempt_id);

CREATE INDEX campaign_record_upload_operational_by_campaign_session_idx
	ON campaign_record_upload_operational_records (campaign_id, session_id, created_at);
