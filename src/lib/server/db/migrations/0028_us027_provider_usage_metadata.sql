ALTER TABLE session_processing_audio_chunks
	ADD COLUMN total_tokens integer;

ALTER TABLE session_processing_audio_chunk_attempts
	ADD COLUMN total_tokens integer;

ALTER TABLE session_processing_campaign_log_generation_attempts
	ADD COLUMN cached_input_tokens integer,
	ADD COLUMN total_tokens integer;
