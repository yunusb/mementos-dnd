CREATE TYPE membership_campaign_membership_status AS ENUM ('active');
CREATE TYPE campaign_record_material_type AS ENUM (
	'raw_audio',
	'draft_transcript',
	'draft_campaign_log',
	'published_session_record'
);

CREATE TABLE membership_campaign_memberships (
	person_id text NOT NULL,
	campaign_id text NOT NULL,
	status membership_campaign_membership_status NOT NULL DEFAULT 'active',
	created_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	PRIMARY KEY (person_id, campaign_id)
);

CREATE TABLE campaign_record_campaigns (
	id text PRIMARY KEY,
	title text NOT NULL,
	created_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

CREATE TABLE campaign_record_sessions (
	campaign_id text NOT NULL REFERENCES campaign_record_campaigns(id) ON DELETE CASCADE,
	id text NOT NULL,
	title text NOT NULL,
	created_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	PRIMARY KEY (campaign_id, id)
);

CREATE TABLE campaign_record_session_materials (
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	material_type campaign_record_material_type NOT NULL,
	raw_audio_reference_id text,
	raw_audio_file_name text,
	raw_audio_content_type text,
	raw_audio_duration_seconds integer,
	transcript_content text,
	transcript_language text,
	transcript_updated_at text,
	campaign_log_title text,
	campaign_log_content text,
	campaign_log_updated_at text,
	created_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	PRIMARY KEY (campaign_id, session_id, material_type),
	FOREIGN KEY (campaign_id, session_id)
		REFERENCES campaign_record_sessions(campaign_id, id)
		ON DELETE CASCADE
);

CREATE TABLE campaign_record_published_session_records (
	id text PRIMARY KEY,
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	version_number integer NOT NULL,
	title text NOT NULL,
	body text NOT NULL,
	published_at text NOT NULL,
	created_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT campaign_record_published_session_version_positive CHECK (version_number > 0),
	FOREIGN KEY (campaign_id, session_id)
		REFERENCES campaign_record_sessions(campaign_id, id)
		ON DELETE CASCADE
);

CREATE INDEX campaign_record_sessions_by_campaign_idx
	ON campaign_record_sessions (campaign_id);

CREATE UNIQUE INDEX campaign_record_published_session_version_unique
	ON campaign_record_published_session_records (campaign_id, session_id, version_number);

CREATE INDEX campaign_record_published_by_session_version_idx
	ON campaign_record_published_session_records (campaign_id, session_id, version_number);
