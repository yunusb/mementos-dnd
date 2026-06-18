CREATE TABLE "user" (
	id text PRIMARY KEY,
	name text NOT NULL,
	email text NOT NULL,
	email_verified boolean NOT NULL DEFAULT false,
	image text,
	created_at timestamp NOT NULL,
	updated_at timestamp NOT NULL
);

CREATE UNIQUE INDEX better_auth_user_email_unique
	ON "user" (email);

CREATE TABLE "session" (
	id text PRIMARY KEY,
	expires_at timestamp NOT NULL,
	token text NOT NULL,
	created_at timestamp NOT NULL,
	updated_at timestamp NOT NULL,
	ip_address text,
	user_agent text,
	user_id text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX better_auth_session_token_unique
	ON "session" (token);

CREATE INDEX better_auth_session_user_id_idx
	ON "session" (user_id);

CREATE TABLE account (
	id text PRIMARY KEY,
	account_id text NOT NULL,
	provider_id text NOT NULL,
	user_id text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
	access_token text,
	refresh_token text,
	id_token text,
	access_token_expires_at timestamp,
	refresh_token_expires_at timestamp,
	scope text,
	password text,
	created_at timestamp NOT NULL,
	updated_at timestamp NOT NULL
);

CREATE INDEX better_auth_account_user_id_idx
	ON account (user_id);

CREATE UNIQUE INDEX better_auth_account_provider_account_unique
	ON account (provider_id, account_id);

CREATE TABLE verification (
	id text PRIMARY KEY,
	identifier text NOT NULL,
	value text NOT NULL,
	expires_at timestamp NOT NULL,
	created_at timestamp,
	updated_at timestamp
);

CREATE INDEX better_auth_verification_identifier_idx
	ON verification (identifier);
