CREATE TABLE campaign_record_draft_transcripts (
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	content text NOT NULL,
	language text,
	source_raw_audio_reference_id text,
	speaker_label_state text NOT NULL,
	updated_at text,
	created_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	PRIMARY KEY (campaign_id, session_id),
	FOREIGN KEY (campaign_id, session_id)
		REFERENCES campaign_record_sessions(campaign_id, id)
		ON DELETE CASCADE,
	CONSTRAINT campaign_record_draft_transcript_content_not_blank
		CHECK (length(btrim(content)) > 0),
	CONSTRAINT campaign_record_draft_transcript_speaker_label_state_check
		CHECK (speaker_label_state IN ('best_effort', 'unavailable'))
);

CREATE TABLE campaign_record_draft_transcript_segments (
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	segment_index integer NOT NULL,
	segment_text text NOT NULL,
	start_offset_milliseconds integer,
	end_offset_milliseconds integer,
	speaker_label_kind text,
	speaker_label text,
	created_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	PRIMARY KEY (campaign_id, session_id, segment_index),
	FOREIGN KEY (campaign_id, session_id)
		REFERENCES campaign_record_draft_transcripts(campaign_id, session_id)
		ON DELETE CASCADE,
	CONSTRAINT campaign_record_draft_transcript_segment_index_check
		CHECK (segment_index >= 0),
	CONSTRAINT campaign_record_draft_transcript_segment_text_not_blank
		CHECK (length(btrim(segment_text)) > 0),
	CONSTRAINT campaign_record_draft_transcript_segment_offsets_check
		CHECK (
			(start_offset_milliseconds IS NULL OR start_offset_milliseconds >= 0)
			AND (end_offset_milliseconds IS NULL OR end_offset_milliseconds >= 0)
			AND (
				start_offset_milliseconds IS NULL
				OR end_offset_milliseconds IS NULL
				OR end_offset_milliseconds >= start_offset_milliseconds
			)
		),
	CONSTRAINT campaign_record_draft_transcript_segment_speaker_label_check
		CHECK (
			(speaker_label_kind IS NULL AND speaker_label IS NULL)
			OR (
				speaker_label_kind IN ('named', 'placeholder')
				AND speaker_label IS NOT NULL
				AND length(btrim(speaker_label)) > 0
			)
		)
);

CREATE INDEX campaign_record_draft_transcript_segments_order_idx
	ON campaign_record_draft_transcript_segments (campaign_id, session_id, segment_index);
