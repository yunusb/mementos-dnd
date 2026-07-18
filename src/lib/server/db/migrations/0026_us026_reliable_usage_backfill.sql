-- Preserve accepted-upload facts without allowing a rolled-back binary to
-- resurrect the removed lifetime-upload eligibility rule.
ALTER TABLE campaign_record_accepted_uploads
	RENAME TO campaign_record_accepted_upload_history;

ALTER INDEX campaign_record_accepted_uploads_by_person_campaign_idx
	RENAME TO campaign_record_accepted_upload_history_by_person_campaign_idx;

CREATE TABLE campaign_record_accepted_uploads (
	upload_attempt_id text PRIMARY KEY,
	person_id text NOT NULL,
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	raw_audio_reference_id text NOT NULL,
	accepted_at text NOT NULL,
	created_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

CREATE INDEX campaign_record_accepted_uploads_by_person_campaign_idx
	ON campaign_record_accepted_uploads (person_id, campaign_id, accepted_at);

CREATE FUNCTION campaign_record_forward_legacy_accepted_upload()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
	INSERT INTO campaign_record_accepted_upload_history (
		upload_attempt_id,
		person_id,
		campaign_id,
		session_id,
		raw_audio_reference_id,
		accepted_at,
		created_at
	) VALUES (
		NEW.upload_attempt_id,
		NEW.person_id,
		NEW.campaign_id,
		NEW.session_id,
		NEW.raw_audio_reference_id,
		NEW.accepted_at,
		NEW.created_at
	)
	ON CONFLICT (upload_attempt_id) DO NOTHING;

	-- Suppress the legacy row so a pre-US-026 count always observes zero.
	RETURN NULL;
END;
$$;

CREATE TRIGGER campaign_record_forward_legacy_accepted_upload_trigger
	BEFORE INSERT ON campaign_record_accepted_uploads
	FOR EACH ROW
	EXECUTE FUNCTION campaign_record_forward_legacy_accepted_upload();

CREATE TABLE session_processing_reliable_usage_backfill_control (
	control_id text PRIMARY KEY,
	updated_at text NOT NULL,
	CONSTRAINT session_processing_reliable_usage_backfill_control_singleton_check
		CHECK (control_id = 'global')
);

INSERT INTO session_processing_reliable_usage_backfill_control (control_id, updated_at)
VALUES ('global', CURRENT_TIMESTAMP);

CREATE TABLE session_processing_reliable_usage_backfill_sources (
	source_attempt_key text NOT NULL,
	step session_processing_step NOT NULL,
	classification text NOT NULL,
	ambiguity_reason text,
	usage_id text,
	provider_record_count integer NOT NULL,
	processed_at text NOT NULL,
	PRIMARY KEY (source_attempt_key, step),
	CONSTRAINT session_processing_reliable_usage_backfill_sources_classification_check
		CHECK (classification IN ('backfilled', 'already_accounted', 'ambiguous')),
	CONSTRAINT session_processing_reliable_usage_backfill_sources_reason_check CHECK (
		(classification = 'ambiguous' AND ambiguity_reason IS NOT NULL)
		OR (classification <> 'ambiguous' AND ambiguity_reason IS NULL)
	),
	CONSTRAINT session_processing_reliable_usage_backfill_sources_usage_check CHECK (
		(classification = 'backfilled' AND usage_id IS NOT NULL)
		OR classification <> 'backfilled'
	),
	CONSTRAINT session_processing_reliable_usage_backfill_sources_record_count_check
		CHECK (provider_record_count >= 0)
);

CREATE INDEX session_processing_reliable_usage_backfill_sources_ambiguity_idx
	ON session_processing_reliable_usage_backfill_sources (classification, ambiguity_reason);
