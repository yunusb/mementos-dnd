ALTER TABLE session_processing_allowance_attempts
	ADD COLUMN provider_attempt_key text,
	ADD COLUMN provider_dispatch_started_at text;

CREATE UNIQUE INDEX session_processing_allowance_attempts_provider_key_step_uidx
	ON session_processing_allowance_attempts (provider_attempt_key, step)
	WHERE provider_attempt_key IS NOT NULL;

ALTER TABLE session_processing_allowance_attempts
	ADD CONSTRAINT session_processing_allowance_attempts_dispatch_mapping_check
	CHECK (
		(provider_attempt_key IS NULL AND provider_dispatch_started_at IS NULL)
		OR (provider_attempt_key IS NOT NULL AND provider_dispatch_started_at IS NOT NULL)
	);

ALTER TABLE session_processing_queue_jobs
	ADD COLUMN campaign_log_generated_at text;
