ALTER TABLE campaign_record_published_session_records
	ADD COLUMN correction_source_draft_revision_id text,
	ADD COLUMN correction_source_published_record_id text;

ALTER TABLE campaign_record_published_session_records
	ADD CONSTRAINT campaign_record_corrected_source_pair_check
		CHECK (
			(
				correction_source_draft_revision_id IS NULL
				AND correction_source_published_record_id IS NULL
			)
			OR (
				correction_source_draft_revision_id IS NOT NULL
				AND length(btrim(correction_source_draft_revision_id)) > 0
				AND correction_source_published_record_id IS NOT NULL
				AND length(btrim(correction_source_published_record_id)) > 0
			)
		),
	ADD CONSTRAINT campaign_record_corrected_source_record_fk
		FOREIGN KEY (correction_source_published_record_id)
		REFERENCES campaign_record_published_session_records(id)
		ON DELETE RESTRICT;

CREATE INDEX campaign_record_corrected_publications_by_source_idx
	ON campaign_record_published_session_records (
		correction_source_published_record_id,
		correction_source_draft_revision_id
	);
