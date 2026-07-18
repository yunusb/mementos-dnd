CREATE TYPE session_processing_activation_state AS ENUM (
	'processing_started',
	'user_allowance_unavailable',
	'deployment_ceiling_reached',
	'deleted'
);

CREATE TABLE session_processing_activation_states (
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	person_id text NOT NULL,
	job_id text NOT NULL,
	attempt_id text NOT NULL,
	idempotency_key text NOT NULL,
	raw_audio_reference_id text NOT NULL,
	state session_processing_activation_state NOT NULL,
	remaining_audio_seconds integer NOT NULL,
	next_audio_renewal_at text,
	updated_at text NOT NULL,
	PRIMARY KEY (campaign_id, session_id),
	CONSTRAINT session_processing_activation_states_remaining_audio_check CHECK (
		remaining_audio_seconds >= 0
	)
);

CREATE UNIQUE INDEX session_processing_activation_states_idempotency_uidx
	ON session_processing_activation_states (idempotency_key);

CREATE INDEX session_processing_activation_states_by_person_idx
	ON session_processing_activation_states (person_id, state, updated_at);
