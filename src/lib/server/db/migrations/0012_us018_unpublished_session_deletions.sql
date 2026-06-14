CREATE TABLE campaign_record_unpublished_session_deletions (
	campaign_id text NOT NULL REFERENCES campaign_record_campaigns(id) ON DELETE CASCADE,
	session_id text NOT NULL,
	deleted_by text NOT NULL,
	deleted_at text NOT NULL,
	created_at text NOT NULL DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY (campaign_id, session_id),
	CONSTRAINT campaign_record_unpublished_deletion_session_not_blank
		CHECK (length(btrim(session_id)) > 0),
	CONSTRAINT campaign_record_unpublished_deletion_deleted_by_not_blank
		CHECK (length(btrim(deleted_by)) > 0),
	CONSTRAINT campaign_record_unpublished_deletion_deleted_at_not_blank
		CHECK (length(btrim(deleted_at)) > 0)
);

CREATE INDEX campaign_record_unpublished_deletions_by_campaign_deleted_idx
	ON campaign_record_unpublished_session_deletions (campaign_id, deleted_at);

CREATE TABLE campaign_record_raw_audio_cleanup_intents (
	reference_id text PRIMARY KEY,
	campaign_id text NOT NULL REFERENCES campaign_record_campaigns(id) ON DELETE CASCADE,
	session_id text NOT NULL,
	storage_key text NOT NULL,
	requested_by text NOT NULL,
	requested_at text NOT NULL,
	reason text NOT NULL DEFAULT 'unpublished_session_deleted',
	created_at text NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT campaign_record_raw_audio_cleanup_reference_not_blank
		CHECK (length(btrim(reference_id)) > 0),
	CONSTRAINT campaign_record_raw_audio_cleanup_session_not_blank
		CHECK (length(btrim(session_id)) > 0),
	CONSTRAINT campaign_record_raw_audio_cleanup_storage_key_not_blank
		CHECK (length(btrim(storage_key)) > 0),
	CONSTRAINT campaign_record_raw_audio_cleanup_requested_by_not_blank
		CHECK (length(btrim(requested_by)) > 0),
	CONSTRAINT campaign_record_raw_audio_cleanup_requested_at_not_blank
		CHECK (length(btrim(requested_at)) > 0),
	CONSTRAINT campaign_record_raw_audio_cleanup_reason_check
		CHECK (reason = 'unpublished_session_deleted')
);

CREATE INDEX campaign_record_raw_audio_cleanup_by_session_idx
	ON campaign_record_raw_audio_cleanup_intents (campaign_id, session_id, requested_at);
