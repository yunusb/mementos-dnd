CREATE TABLE IF NOT EXISTS campaign_record_upload_request_throttle_windows (
	person_id text NOT NULL,
	action text NOT NULL,
	window_started_at text NOT NULL,
	request_count integer NOT NULL DEFAULT 0,
	updated_at text NOT NULL,
	PRIMARY KEY (person_id, action),
	CONSTRAINT campaign_record_upload_request_throttle_action_check CHECK (
		action IN ('upload_initiation', 'retained_audio_retry', 'failed_step_retry')
	),
	CONSTRAINT campaign_record_upload_request_throttle_count_check CHECK (request_count >= 0),
	CONSTRAINT campaign_record_upload_request_throttle_person_not_blank CHECK (
		length(btrim(person_id)) > 0
	)
);

