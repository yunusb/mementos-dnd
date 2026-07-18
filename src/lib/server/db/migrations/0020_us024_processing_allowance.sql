CREATE TYPE session_processing_allowance_reservation_status AS ENUM (
	'active',
	'outcome_unknown',
	'reconciled',
	'released'
);

CREATE TYPE session_processing_allowance_usage_outcome AS ENUM (
	'succeeded',
	'failed'
);

CREATE TABLE session_processing_allowance_policies (
	currency text PRIMARY KEY,
	rolling_window_seconds integer NOT NULL,
	user_audio_limit_seconds integer NOT NULL,
	deployment_cost_limit_minor_units integer NOT NULL,
	updated_at text NOT NULL,
	CONSTRAINT session_processing_allowance_policies_currency_check CHECK (
		currency = upper(currency) AND length(currency) = 3
	),
	CONSTRAINT session_processing_allowance_policies_rolling_window_check CHECK (
		rolling_window_seconds > 0
	),
	CONSTRAINT session_processing_allowance_policies_audio_limit_check CHECK (
		user_audio_limit_seconds >= 0
	),
	CONSTRAINT session_processing_allowance_policies_cost_limit_check CHECK (
		deployment_cost_limit_minor_units >= 0
	)
);

CREATE TABLE session_processing_allowance_deployment_scopes (
	currency text PRIMARY KEY,
	created_at text NOT NULL,
	CONSTRAINT session_processing_allowance_deployment_scopes_currency_check CHECK (
		currency = upper(currency) AND length(currency) = 3
	)
);

CREATE TABLE session_processing_allowance_user_scopes (
	person_id text NOT NULL,
	currency text NOT NULL,
	created_at text NOT NULL,
	PRIMARY KEY (person_id, currency),
	CONSTRAINT session_processing_allowance_user_scopes_currency_check CHECK (
		currency = upper(currency) AND length(currency) = 3
	)
);

CREATE TABLE session_processing_allowance_reservations (
	id text PRIMARY KEY,
	idempotency_key text NOT NULL,
	person_id text NOT NULL,
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	job_id text NOT NULL,
	attempt_id text NOT NULL,
	step session_processing_step NOT NULL,
	requested_audio_seconds integer NOT NULL,
	requested_cost_minor_units integer NOT NULL,
	currency text NOT NULL,
	status session_processing_allowance_reservation_status NOT NULL,
	override_actor_id text,
	override_reason text,
	release_reason text,
	released_at text,
	unknown_marked_at text,
	created_at text NOT NULL,
	updated_at text NOT NULL,
	CONSTRAINT session_processing_allowance_reservations_audio_check CHECK (
		requested_audio_seconds >= 0
	),
	CONSTRAINT session_processing_allowance_reservations_cost_check CHECK (
		requested_cost_minor_units >= 0
	),
	CONSTRAINT session_processing_allowance_reservations_currency_check CHECK (
		currency = upper(currency) AND length(currency) = 3
	),
	CONSTRAINT session_processing_allowance_reservations_override_check CHECK (
		(override_actor_id IS NULL AND override_reason IS NULL)
		OR (override_actor_id IS NOT NULL AND length(trim(override_reason)) > 0)
	),
	CONSTRAINT session_processing_allowance_reservations_release_check CHECK (
		(status = 'released' AND release_reason IS NOT NULL AND released_at IS NOT NULL)
		OR (status <> 'released' AND release_reason IS NULL AND released_at IS NULL)
	),
	CONSTRAINT session_processing_allowance_reservations_unknown_check CHECK (
		(status = 'outcome_unknown' AND unknown_marked_at IS NOT NULL)
		OR status <> 'outcome_unknown'
	)
);

CREATE UNIQUE INDEX session_processing_allowance_reservations_idempotency_uidx
	ON session_processing_allowance_reservations (idempotency_key);

CREATE UNIQUE INDEX session_processing_allowance_reservations_attempt_uidx
	ON session_processing_allowance_reservations (attempt_id);

CREATE INDEX session_processing_allowance_reservations_user_state_idx
	ON session_processing_allowance_reservations (person_id, currency, status);

CREATE INDEX session_processing_allowance_reservations_deployment_state_idx
	ON session_processing_allowance_reservations (currency, status);

CREATE TABLE session_processing_allowance_attempts (
	attempt_id text PRIMARY KEY,
	reservation_id text NOT NULL REFERENCES session_processing_allowance_reservations (id),
	person_id text NOT NULL,
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	job_id text NOT NULL,
	step session_processing_step NOT NULL,
	state session_processing_allowance_reservation_status NOT NULL,
	created_at text NOT NULL,
	updated_at text NOT NULL
);

CREATE UNIQUE INDEX session_processing_allowance_attempts_reservation_uidx
	ON session_processing_allowance_attempts (reservation_id);

CREATE INDEX session_processing_allowance_attempts_job_idx
	ON session_processing_allowance_attempts (job_id, attempt_id);

CREATE TABLE session_processing_allowance_usage (
	usage_id text PRIMARY KEY,
	reservation_id text NOT NULL REFERENCES session_processing_allowance_reservations (id),
	idempotency_key text NOT NULL,
	person_id text NOT NULL,
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	job_id text NOT NULL,
	attempt_id text NOT NULL,
	step session_processing_step NOT NULL,
	outcome session_processing_allowance_usage_outcome NOT NULL,
	processed_audio_seconds integer NOT NULL,
	cost_minor_units integer NOT NULL,
	currency text NOT NULL,
	occurred_at text NOT NULL,
	created_at text NOT NULL,
	CONSTRAINT session_processing_allowance_usage_audio_check CHECK (
		processed_audio_seconds >= 0
	),
	CONSTRAINT session_processing_allowance_usage_cost_check CHECK (
		cost_minor_units >= 0
	),
	CONSTRAINT session_processing_allowance_usage_currency_check CHECK (
		currency = upper(currency) AND length(currency) = 3
	)
);

CREATE UNIQUE INDEX session_processing_allowance_usage_reservation_uidx
	ON session_processing_allowance_usage (reservation_id);

CREATE UNIQUE INDEX session_processing_allowance_usage_idempotency_uidx
	ON session_processing_allowance_usage (idempotency_key);

CREATE UNIQUE INDEX session_processing_allowance_usage_attempt_uidx
	ON session_processing_allowance_usage (attempt_id);

CREATE INDEX session_processing_allowance_usage_user_window_idx
	ON session_processing_allowance_usage (person_id, currency, occurred_at);

CREATE INDEX session_processing_allowance_usage_deployment_idx
	ON session_processing_allowance_usage (currency, occurred_at);
