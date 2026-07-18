CREATE TYPE membership_operator_grant_status AS ENUM ('active', 'revoked');
CREATE TYPE membership_operator_authority_event AS ENUM (
	'operator_authority_bootstrapped',
	'operator_authority_recovered',
	'operator_authority_granted',
	'operator_authority_revoked'
);

CREATE TABLE membership_operator_administration_scope (
	scope_id text PRIMARY KEY,
	updated_at text NOT NULL,
	CONSTRAINT membership_operator_administration_scope_global_check CHECK (scope_id = 'global')
);

INSERT INTO membership_operator_administration_scope (scope_id, updated_at)
VALUES ('global', CURRENT_TIMESTAMP);

CREATE TABLE membership_operator_grants (
	person_id text PRIMARY KEY REFERENCES "user" (id) ON DELETE RESTRICT,
	status membership_operator_grant_status NOT NULL,
	granted_by text NOT NULL REFERENCES "user" (id) ON DELETE RESTRICT,
	granted_at text NOT NULL,
	revoked_by text REFERENCES "user" (id) ON DELETE RESTRICT,
	revoked_at text,
	revision integer NOT NULL,
	CONSTRAINT membership_operator_grants_revision_check CHECK (revision > 0),
	CONSTRAINT membership_operator_grants_revocation_check CHECK (
		(status = 'active' AND revoked_by IS NULL AND revoked_at IS NULL)
		OR (status = 'revoked' AND revoked_by IS NOT NULL AND revoked_at IS NOT NULL)
	)
);

CREATE INDEX membership_operator_grants_status_idx
	ON membership_operator_grants (status);

CREATE TABLE membership_operator_authority_audit (
	person_id text NOT NULL REFERENCES membership_operator_grants (person_id) ON DELETE RESTRICT,
	revision integer NOT NULL,
	event_type membership_operator_authority_event NOT NULL,
	actor_person_id text NOT NULL REFERENCES "user" (id) ON DELETE RESTRICT,
	occurred_at text NOT NULL,
	PRIMARY KEY (person_id, revision),
	CONSTRAINT membership_operator_authority_audit_revision_check CHECK (revision > 0)
);

CREATE INDEX membership_operator_authority_audit_occurred_at_idx
	ON membership_operator_authority_audit (occurred_at);
