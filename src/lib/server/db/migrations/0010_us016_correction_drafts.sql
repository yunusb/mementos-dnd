ALTER TABLE campaign_record_campaign_log_draft_revisions
	DROP CONSTRAINT campaign_record_draft_revision_origin_check,
	DROP CONSTRAINT campaign_record_draft_revision_actor_check;

ALTER TABLE campaign_record_campaign_log_draft_revisions
	ADD CONSTRAINT campaign_record_draft_revision_origin_check
		CHECK (origin IN ('generated', 'member_saved', 'correction_started')),
	ADD CONSTRAINT campaign_record_draft_revision_actor_check
		CHECK (
			(origin = 'generated' AND created_by IS NULL)
			OR (
				origin IN ('member_saved', 'correction_started')
				AND created_by IS NOT NULL
				AND length(btrim(created_by)) > 0
			)
		);

CREATE TABLE campaign_record_session_correction_drafts (
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	source_published_record_id text NOT NULL,
	source_version_number integer NOT NULL,
	source_published_at text NOT NULL,
	source_published_by text NOT NULL,
	supporting_transcript_snapshot_reference_id text NOT NULL,
	active_revision_id text NOT NULL,
	started_by text NOT NULL,
	started_at text NOT NULL,
	created_at text NOT NULL DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY (campaign_id, session_id),
	FOREIGN KEY (campaign_id, session_id)
		REFERENCES campaign_record_sessions(campaign_id, id)
		ON DELETE CASCADE,
	FOREIGN KEY (source_published_record_id)
		REFERENCES campaign_record_published_session_records(id)
		ON DELETE RESTRICT,
	FOREIGN KEY (campaign_id, session_id, active_revision_id)
		REFERENCES campaign_record_campaign_log_draft_revisions(
			campaign_id,
			session_id,
			revision_id
		)
		ON DELETE RESTRICT,
	CONSTRAINT campaign_record_correction_source_record_not_blank
		CHECK (length(btrim(source_published_record_id)) > 0),
	CONSTRAINT campaign_record_correction_source_version_positive
		CHECK (source_version_number > 0),
	CONSTRAINT campaign_record_correction_source_published_by_not_blank
		CHECK (length(btrim(source_published_by)) > 0),
	CONSTRAINT campaign_record_correction_transcript_snapshot_not_blank
		CHECK (length(btrim(supporting_transcript_snapshot_reference_id)) > 0),
	CONSTRAINT campaign_record_correction_active_revision_not_blank
		CHECK (length(btrim(active_revision_id)) > 0),
	CONSTRAINT campaign_record_correction_started_by_not_blank
		CHECK (length(btrim(started_by)) > 0)
);

CREATE INDEX campaign_record_correction_drafts_by_source_idx
	ON campaign_record_session_correction_drafts (
		source_published_record_id,
		source_version_number
	);

CREATE INDEX campaign_record_correction_drafts_by_started_at_idx
	ON campaign_record_session_correction_drafts (campaign_id, session_id, started_at);
