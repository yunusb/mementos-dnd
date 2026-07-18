CREATE TABLE campaign_record_multipart_cleanup_records (
	upload_attempt_id text PRIMARY KEY,
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	source text NOT NULL,
	reason text NOT NULL,
	upload_state campaign_record_upload_attempt_state,
	outcome text NOT NULL,
	cleaned_at text NOT NULL,
	created_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT campaign_record_multipart_cleanup_source_check
		CHECK (source IN ('terminal', 'expired')),
	CONSTRAINT campaign_record_multipart_cleanup_reason_check CHECK (
		reason IN (
			'terminal_rejected',
			'terminal_aborted',
			'terminal_failed_validation',
			'expired_multipart_upload'
		)
	),
	CONSTRAINT campaign_record_multipart_cleanup_source_reason_check CHECK (
		(
			source = 'terminal'
			AND reason IN (
				'terminal_rejected',
				'terminal_aborted',
				'terminal_failed_validation'
			)
			AND upload_state IN ('rejected', 'aborted', 'failed_validation')
		) OR (
			source = 'expired'
			AND reason = 'expired_multipart_upload'
			AND upload_state IS NULL
		)
	),
	CONSTRAINT campaign_record_multipart_cleanup_outcome_check
		CHECK (outcome IN ('removed', 'already_absent'))
);

CREATE INDEX campaign_record_multipart_cleanup_by_campaign_session_idx
	ON campaign_record_multipart_cleanup_records (campaign_id, session_id, cleaned_at);

CREATE TABLE campaign_record_multipart_cleanup_control (
	control_id text PRIMARY KEY,
	storage_scan_cursor text,
	updated_at text NOT NULL,
	CONSTRAINT campaign_record_multipart_cleanup_control_singleton_check
		CHECK (control_id = 'global')
);

INSERT INTO campaign_record_multipart_cleanup_control (
	control_id,
	storage_scan_cursor,
	updated_at
) VALUES ('global', NULL, CURRENT_TIMESTAMP);
