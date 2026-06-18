ALTER TABLE session_processing_audio_chunks
	ADD COLUMN provider_name text,
	ADD COLUMN provider_model text;

ALTER TABLE session_processing_audio_chunk_attempts
	ADD COLUMN provider_name text,
	ADD COLUMN provider_model text;
