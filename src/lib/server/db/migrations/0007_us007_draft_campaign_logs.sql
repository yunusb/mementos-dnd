CREATE TABLE campaign_record_draft_campaign_logs (
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	title text,
	content text NOT NULL,
	schema_version text NOT NULL,
	language text NOT NULL,
	source_transcript_reference_id text,
	is_official boolean NOT NULL DEFAULT false,
	uncertainties jsonb NOT NULL DEFAULT ('[]'::jsonb),
	updated_at text,
	created_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	PRIMARY KEY (campaign_id, session_id),
	FOREIGN KEY (campaign_id, session_id)
		REFERENCES campaign_record_sessions(campaign_id, id)
		ON DELETE CASCADE,
	CONSTRAINT campaign_record_draft_campaign_log_title_not_blank
		CHECK (title IS NULL OR length(btrim(title)) > 0),
	CONSTRAINT campaign_record_draft_campaign_log_content_not_blank
		CHECK (length(btrim(content)) > 0),
	CONSTRAINT campaign_record_draft_campaign_log_schema_version_check
		CHECK (schema_version = 'campaign_log.v1'),
	CONSTRAINT campaign_record_draft_campaign_log_language_not_blank
		CHECK (length(btrim(language)) > 0),
	CONSTRAINT campaign_record_draft_campaign_log_source_transcript_not_blank
		CHECK (
			source_transcript_reference_id IS NULL
			OR length(btrim(source_transcript_reference_id)) > 0
		),
	CONSTRAINT campaign_record_draft_campaign_log_not_official_check
		CHECK (is_official = false),
	CONSTRAINT campaign_record_draft_campaign_log_uncertainties_json_check
		CHECK (jsonb_typeof(uncertainties) = 'array')
);

CREATE TABLE campaign_record_draft_campaign_log_sections (
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	section_key text NOT NULL,
	section_index integer NOT NULL,
	title text,
	description text,
	confidence text,
	source_references jsonb NOT NULL DEFAULT ('[]'::jsonb),
	created_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	PRIMARY KEY (campaign_id, session_id, section_key),
	FOREIGN KEY (campaign_id, session_id)
		REFERENCES campaign_record_draft_campaign_logs(campaign_id, session_id)
		ON DELETE CASCADE,
	CONSTRAINT campaign_record_draft_campaign_log_section_key_check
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
	CONSTRAINT campaign_record_draft_campaign_log_section_index_check
		CHECK (section_index >= 0),
	CONSTRAINT campaign_record_draft_campaign_log_section_title_not_blank
		CHECK (title IS NULL OR length(btrim(title)) > 0),
	CONSTRAINT campaign_record_draft_campaign_log_section_recap_description_check
		CHECK (
			(section_key = 'recap' AND description IS NOT NULL AND length(btrim(description)) > 0)
			OR (section_key <> 'recap')
		),
	CONSTRAINT campaign_record_draft_campaign_log_section_confidence_check
		CHECK (confidence IS NULL OR confidence IN ('low', 'medium', 'high')),
	CONSTRAINT campaign_record_draft_campaign_log_section_source_references_json_check
		CHECK (jsonb_typeof(source_references) = 'array')
);

CREATE UNIQUE INDEX campaign_record_draft_campaign_log_sections_order_unique
	ON campaign_record_draft_campaign_log_sections (campaign_id, session_id, section_index);

CREATE TABLE campaign_record_draft_campaign_log_section_items (
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	section_key text NOT NULL,
	item_index integer NOT NULL,
	title text,
	item_name text,
	description text NOT NULL,
	involved_names jsonb NOT NULL DEFAULT ('[]'::jsonb),
	confidence text,
	source_references jsonb NOT NULL DEFAULT ('[]'::jsonb),
	created_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	PRIMARY KEY (campaign_id, session_id, section_key, item_index),
	FOREIGN KEY (campaign_id, session_id, section_key)
		REFERENCES campaign_record_draft_campaign_log_sections(campaign_id, session_id, section_key)
		ON DELETE CASCADE,
	CONSTRAINT campaign_record_draft_campaign_log_item_not_recap_check
		CHECK (section_key <> 'recap'),
	CONSTRAINT campaign_record_draft_campaign_log_item_index_check
		CHECK (item_index >= 0),
	CONSTRAINT campaign_record_draft_campaign_log_item_title_not_blank
		CHECK (title IS NULL OR length(btrim(title)) > 0),
	CONSTRAINT campaign_record_draft_campaign_log_item_name_not_blank
		CHECK (item_name IS NULL OR length(btrim(item_name)) > 0),
	CONSTRAINT campaign_record_draft_campaign_log_item_description_not_blank
		CHECK (length(btrim(description)) > 0),
	CONSTRAINT campaign_record_draft_campaign_log_item_involved_names_json_check
		CHECK (jsonb_typeof(involved_names) = 'array'),
	CONSTRAINT campaign_record_draft_campaign_log_item_confidence_check
		CHECK (confidence IS NULL OR confidence IN ('low', 'medium', 'high')),
	CONSTRAINT campaign_record_draft_campaign_log_item_source_references_json_check
		CHECK (jsonb_typeof(source_references) = 'array')
);

CREATE INDEX campaign_record_draft_campaign_log_sections_order_idx
	ON campaign_record_draft_campaign_log_sections (campaign_id, session_id, section_index);

CREATE INDEX campaign_record_draft_campaign_log_section_items_order_idx
	ON campaign_record_draft_campaign_log_section_items (
		campaign_id,
		session_id,
		section_key,
		item_index
	);
