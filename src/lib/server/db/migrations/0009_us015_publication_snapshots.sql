ALTER TABLE campaign_record_published_session_records
	ADD COLUMN published_by text,
	ADD COLUMN source_draft_revision_id text,
	ADD COLUMN supporting_transcript_snapshot_reference_id text,
	ADD COLUMN schema_version text,
	ADD COLUMN language text,
	ADD COLUMN source_transcript_reference_id text,
	ADD COLUMN is_official boolean NOT NULL DEFAULT true,
	ADD COLUMN uncertainties jsonb NOT NULL DEFAULT ('[]'::jsonb);

ALTER TABLE campaign_record_published_session_records
	ADD CONSTRAINT campaign_record_published_session_published_by_not_blank
		CHECK (published_by IS NULL OR length(btrim(published_by)) > 0),
	ADD CONSTRAINT campaign_record_published_session_source_revision_not_blank
		CHECK (source_draft_revision_id IS NULL OR length(btrim(source_draft_revision_id)) > 0),
	ADD CONSTRAINT campaign_record_published_session_transcript_snapshot_not_blank
		CHECK (
			supporting_transcript_snapshot_reference_id IS NULL
			OR length(btrim(supporting_transcript_snapshot_reference_id)) > 0
		),
	ADD CONSTRAINT campaign_record_published_session_schema_version_check
		CHECK (schema_version IS NULL OR schema_version = 'campaign_log.v1'),
	ADD CONSTRAINT campaign_record_published_session_language_not_blank
		CHECK (language IS NULL OR length(btrim(language)) > 0),
	ADD CONSTRAINT campaign_record_published_session_source_not_blank
		CHECK (
			source_transcript_reference_id IS NULL
			OR length(btrim(source_transcript_reference_id)) > 0
		),
	ADD CONSTRAINT campaign_record_published_session_is_official_check
		CHECK (is_official = true),
	ADD CONSTRAINT campaign_record_published_session_uncertainties_json_check
		CHECK (jsonb_typeof(uncertainties) = 'array');

CREATE TABLE campaign_record_published_session_record_sections (
	record_id text NOT NULL,
	section_key text NOT NULL,
	section_index integer NOT NULL,
	title text,
	description text,
	confidence text,
	source_references jsonb NOT NULL DEFAULT ('[]'::jsonb),
	PRIMARY KEY (record_id, section_key),
	FOREIGN KEY (record_id)
		REFERENCES campaign_record_published_session_records(id)
		ON DELETE CASCADE,
	CONSTRAINT campaign_record_published_session_section_key_check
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
	CONSTRAINT campaign_record_published_session_section_index_check
		CHECK (section_index >= 0),
	CONSTRAINT campaign_record_published_session_section_title_not_blank
		CHECK (title IS NULL OR length(btrim(title)) > 0),
	CONSTRAINT campaign_record_published_session_recap_description_check
		CHECK (
			(section_key = 'recap' AND description IS NOT NULL AND length(btrim(description)) > 0)
			OR (section_key <> 'recap')
		),
	CONSTRAINT campaign_record_published_session_section_confidence_check
		CHECK (confidence IS NULL OR confidence IN ('low', 'medium', 'high')),
	CONSTRAINT campaign_record_published_session_section_sources_json_check
		CHECK (jsonb_typeof(source_references) = 'array')
);

CREATE UNIQUE INDEX campaign_record_published_session_sections_order_unique
	ON campaign_record_published_session_record_sections (record_id, section_index);

CREATE INDEX campaign_record_published_session_sections_order_idx
	ON campaign_record_published_session_record_sections (record_id, section_index);

CREATE TABLE campaign_record_published_session_record_section_items (
	record_id text NOT NULL,
	section_key text NOT NULL,
	item_index integer NOT NULL,
	title text,
	item_name text,
	description text NOT NULL,
	involved_names jsonb NOT NULL DEFAULT ('[]'::jsonb),
	confidence text,
	source_references jsonb NOT NULL DEFAULT ('[]'::jsonb),
	PRIMARY KEY (record_id, section_key, item_index),
	FOREIGN KEY (record_id, section_key)
		REFERENCES campaign_record_published_session_record_sections(record_id, section_key)
		ON DELETE CASCADE,
	CONSTRAINT campaign_record_published_session_item_not_recap_check
		CHECK (section_key <> 'recap'),
	CONSTRAINT campaign_record_published_session_item_index_check
		CHECK (item_index >= 0),
	CONSTRAINT campaign_record_published_session_item_title_not_blank
		CHECK (title IS NULL OR length(btrim(title)) > 0),
	CONSTRAINT campaign_record_published_session_item_name_not_blank
		CHECK (item_name IS NULL OR length(btrim(item_name)) > 0),
	CONSTRAINT campaign_record_published_session_item_description_not_blank
		CHECK (length(btrim(description)) > 0),
	CONSTRAINT campaign_record_published_session_item_names_json_check
		CHECK (jsonb_typeof(involved_names) = 'array'),
	CONSTRAINT campaign_record_published_session_item_confidence_check
		CHECK (confidence IS NULL OR confidence IN ('low', 'medium', 'high')),
	CONSTRAINT campaign_record_published_session_item_sources_json_check
		CHECK (jsonb_typeof(source_references) = 'array')
);

CREATE INDEX campaign_record_published_session_items_order_idx
	ON campaign_record_published_session_record_section_items (record_id, section_key, item_index);
