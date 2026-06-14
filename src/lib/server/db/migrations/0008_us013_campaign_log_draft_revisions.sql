CREATE TABLE campaign_record_campaign_log_draft_revisions (
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	revision_id text NOT NULL,
	origin text NOT NULL,
	created_by text,
	created_at text NOT NULL,
	title text,
	content text NOT NULL,
	schema_version text NOT NULL,
	language text NOT NULL,
	source_transcript_reference_id text,
	is_official boolean NOT NULL DEFAULT false,
	uncertainties jsonb NOT NULL DEFAULT ('[]'::jsonb),
	updated_at text,
	PRIMARY KEY (campaign_id, session_id, revision_id),
	FOREIGN KEY (campaign_id, session_id)
		REFERENCES campaign_record_sessions(campaign_id, id)
		ON DELETE CASCADE,
	CONSTRAINT campaign_record_draft_revision_id_not_blank
		CHECK (length(btrim(revision_id)) > 0),
	CONSTRAINT campaign_record_draft_revision_origin_check
		CHECK (origin IN ('generated', 'member_saved')),
	CONSTRAINT campaign_record_draft_revision_actor_check
		CHECK (
			(origin = 'generated' AND created_by IS NULL)
			OR (
				origin = 'member_saved'
				AND created_by IS NOT NULL
				AND length(btrim(created_by)) > 0
			)
		),
	CONSTRAINT campaign_record_draft_revision_title_not_blank
		CHECK (title IS NULL OR length(btrim(title)) > 0),
	CONSTRAINT campaign_record_draft_revision_content_not_blank
		CHECK (length(btrim(content)) > 0),
	CONSTRAINT campaign_record_draft_revision_schema_version_check
		CHECK (schema_version = 'campaign_log.v1'),
	CONSTRAINT campaign_record_draft_revision_language_not_blank
		CHECK (length(btrim(language)) > 0),
	CONSTRAINT campaign_record_draft_revision_source_not_blank
		CHECK (
			source_transcript_reference_id IS NULL
			OR length(btrim(source_transcript_reference_id)) > 0
		),
	CONSTRAINT campaign_record_draft_revision_not_official_check
		CHECK (is_official = false),
	CONSTRAINT campaign_record_draft_revision_uncertainties_json_check
		CHECK (jsonb_typeof(uncertainties) = 'array')
);

CREATE INDEX campaign_record_draft_revisions_by_session_created_idx
	ON campaign_record_campaign_log_draft_revisions (campaign_id, session_id, created_at);

CREATE TABLE campaign_record_campaign_log_draft_revision_sections (
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	revision_id text NOT NULL,
	section_key text NOT NULL,
	section_index integer NOT NULL,
	title text,
	description text,
	confidence text,
	source_references jsonb NOT NULL DEFAULT ('[]'::jsonb),
	PRIMARY KEY (campaign_id, session_id, revision_id, section_key),
	FOREIGN KEY (campaign_id, session_id, revision_id)
		REFERENCES campaign_record_campaign_log_draft_revisions(campaign_id, session_id, revision_id)
		ON DELETE CASCADE,
	CONSTRAINT campaign_record_draft_revision_section_key_check
		CHECK (
			section_key IN (
				'recap',
				'key_events',
				'npcs_encountered',
				'locations_visited',
				'quest_updates',
				'loot_rewards',
				'character_moments',
				'unresolved_questions',
				'next_session_hooks'
			)
		),
	CONSTRAINT campaign_record_draft_revision_section_index_check
		CHECK (section_index >= 0),
	CONSTRAINT campaign_record_draft_revision_section_title_not_blank
		CHECK (title IS NULL OR length(btrim(title)) > 0),
	CONSTRAINT campaign_record_draft_revision_recap_description_check
		CHECK (
			(section_key = 'recap' AND description IS NOT NULL AND length(btrim(description)) > 0)
			OR (section_key <> 'recap')
		),
	CONSTRAINT campaign_record_draft_revision_section_confidence_check
		CHECK (confidence IS NULL OR confidence IN ('low', 'medium', 'high')),
	CONSTRAINT campaign_record_draft_revision_section_sources_json_check
		CHECK (jsonb_typeof(source_references) = 'array')
);

CREATE UNIQUE INDEX campaign_record_draft_revision_sections_order_unique
	ON campaign_record_campaign_log_draft_revision_sections (
		campaign_id,
		session_id,
		revision_id,
		section_index
	);

CREATE INDEX campaign_record_draft_revision_sections_order_idx
	ON campaign_record_campaign_log_draft_revision_sections (
		campaign_id,
		session_id,
		revision_id,
		section_index
	);

CREATE TABLE campaign_record_campaign_log_draft_revision_section_items (
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	revision_id text NOT NULL,
	section_key text NOT NULL,
	item_index integer NOT NULL,
	title text,
	item_name text,
	description text NOT NULL,
	involved_names jsonb NOT NULL DEFAULT ('[]'::jsonb),
	confidence text,
	source_references jsonb NOT NULL DEFAULT ('[]'::jsonb),
	PRIMARY KEY (campaign_id, session_id, revision_id, section_key, item_index),
	FOREIGN KEY (campaign_id, session_id, revision_id, section_key)
		REFERENCES campaign_record_campaign_log_draft_revision_sections(
			campaign_id,
			session_id,
			revision_id,
			section_key
		)
		ON DELETE CASCADE,
	CONSTRAINT campaign_record_draft_revision_item_not_recap_check
		CHECK (section_key <> 'recap'),
	CONSTRAINT campaign_record_draft_revision_item_index_check
		CHECK (item_index >= 0),
	CONSTRAINT campaign_record_draft_revision_item_title_not_blank
		CHECK (title IS NULL OR length(btrim(title)) > 0),
	CONSTRAINT campaign_record_draft_revision_item_name_not_blank
		CHECK (item_name IS NULL OR length(btrim(item_name)) > 0),
	CONSTRAINT campaign_record_draft_revision_item_description_not_blank
		CHECK (length(btrim(description)) > 0),
	CONSTRAINT campaign_record_draft_revision_item_names_json_check
		CHECK (jsonb_typeof(involved_names) = 'array'),
	CONSTRAINT campaign_record_draft_revision_item_confidence_check
		CHECK (confidence IS NULL OR confidence IN ('low', 'medium', 'high')),
	CONSTRAINT campaign_record_draft_revision_item_sources_json_check
		CHECK (jsonb_typeof(source_references) = 'array')
);

CREATE INDEX campaign_record_draft_revision_items_order_idx
	ON campaign_record_campaign_log_draft_revision_section_items (
		campaign_id,
		session_id,
		revision_id,
		section_key,
		item_index
	);

CREATE TABLE campaign_record_campaign_log_draft_latest_revisions (
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	revision_id text NOT NULL,
	updated_at text NOT NULL,
	PRIMARY KEY (campaign_id, session_id),
	FOREIGN KEY (campaign_id, session_id, revision_id)
		REFERENCES campaign_record_campaign_log_draft_revisions(campaign_id, session_id, revision_id)
		ON DELETE CASCADE
);

CREATE INDEX campaign_record_draft_latest_revisions_by_session_idx
	ON campaign_record_campaign_log_draft_latest_revisions (campaign_id, session_id, updated_at);
