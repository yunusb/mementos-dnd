CREATE TYPE session_processing_one_attempt_override_status AS ENUM ('authorized', 'consumed');
CREATE TYPE session_processing_safety_audit_event AS ENUM (
	'one_attempt_override_authorized',
	'one_attempt_override_consumed',
	'one_attempt_override_ceiling_denied',
	'deployment_ceiling_changed'
);

ALTER TABLE session_processing_allowance_policies
	ADD COLUMN revision integer NOT NULL DEFAULT 1,
	ADD CONSTRAINT session_processing_allowance_policies_revision_check CHECK (revision > 0);

ALTER TABLE session_processing_activation_states
	ADD COLUMN requested_audio_seconds integer,
	ADD COLUMN requested_cost_minor_units integer,
	ADD COLUMN currency text,
	ADD CONSTRAINT session_processing_activation_states_requested_audio_check
		CHECK (requested_audio_seconds IS NULL OR requested_audio_seconds >= 0),
	ADD CONSTRAINT session_processing_activation_states_requested_cost_check
		CHECK (requested_cost_minor_units IS NULL OR requested_cost_minor_units >= 0),
	ADD CONSTRAINT session_processing_activation_states_currency_check
		CHECK (currency IS NULL OR (currency = upper(currency) AND length(currency) = 3)),
	ADD CONSTRAINT session_processing_activation_states_request_consistency_check
		CHECK (
			(requested_audio_seconds IS NULL AND requested_cost_minor_units IS NULL AND currency IS NULL)
			OR (requested_audio_seconds IS NOT NULL AND requested_cost_minor_units IS NOT NULL AND currency IS NOT NULL)
		);

CREATE TABLE session_processing_one_attempt_overrides (
	idempotency_key text PRIMARY KEY REFERENCES session_processing_activation_states (idempotency_key) ON DELETE RESTRICT,
	person_id text NOT NULL REFERENCES "user" (id) ON DELETE RESTRICT,
	attempt_id text NOT NULL,
	actor_person_id text NOT NULL REFERENCES "user" (id) ON DELETE RESTRICT,
	expected_actor_grant_revision integer NOT NULL,
	reason text NOT NULL,
	currency text NOT NULL,
	status session_processing_one_attempt_override_status NOT NULL,
	authorized_at text NOT NULL,
	consumed_at text,
	CONSTRAINT session_processing_one_attempt_overrides_actor_revision_check
		CHECK (expected_actor_grant_revision > 0),
	CONSTRAINT session_processing_one_attempt_overrides_reason_check CHECK (length(trim(reason)) > 0),
	CONSTRAINT session_processing_one_attempt_overrides_currency_check
		CHECK (currency = upper(currency) AND length(currency) = 3),
	CONSTRAINT session_processing_one_attempt_overrides_consumed_check CHECK (
		(status = 'authorized' AND consumed_at IS NULL)
		OR (status = 'consumed' AND consumed_at IS NOT NULL)
	)
);

CREATE UNIQUE INDEX session_processing_one_attempt_overrides_attempt_uidx
	ON session_processing_one_attempt_overrides (attempt_id);
CREATE INDEX session_processing_one_attempt_overrides_status_idx
	ON session_processing_one_attempt_overrides (status, authorized_at);

CREATE TABLE session_processing_safety_audit (
	audit_id text PRIMARY KEY,
	event session_processing_safety_audit_event NOT NULL,
	actor_person_id text NOT NULL REFERENCES "user" (id) ON DELETE RESTRICT,
	target_person_id text REFERENCES "user" (id) ON DELETE RESTRICT,
	target_attempt_id text,
	reason text NOT NULL,
	currency text NOT NULL,
	previous_cost_limit_minor_units integer,
	next_cost_limit_minor_units integer,
	occurred_at text NOT NULL,
	CONSTRAINT session_processing_safety_audit_reason_check CHECK (length(trim(reason)) > 0),
	CONSTRAINT session_processing_safety_audit_currency_check
		CHECK (currency = upper(currency) AND length(currency) = 3),
	CONSTRAINT session_processing_safety_audit_previous_cost_check
		CHECK (previous_cost_limit_minor_units IS NULL OR previous_cost_limit_minor_units >= 0),
	CONSTRAINT session_processing_safety_audit_next_cost_check
		CHECK (next_cost_limit_minor_units IS NULL OR next_cost_limit_minor_units >= 0)
);

CREATE INDEX session_processing_safety_audit_occurred_at_idx
	ON session_processing_safety_audit (occurred_at DESC);
