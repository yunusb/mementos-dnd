CREATE TABLE campaign_record_vocabulary_hints (
	campaign_id text NOT NULL REFERENCES campaign_record_campaigns(id) ON DELETE CASCADE,
	id text NOT NULL,
	hint_text text NOT NULL,
	created_by text NOT NULL,
	created_at text NOT NULL,
	updated_by text NOT NULL,
	updated_at text NOT NULL,
	PRIMARY KEY (campaign_id, id),
	CONSTRAINT campaign_record_vocabulary_hint_text_not_blank CHECK (length(btrim(hint_text)) > 0)
);

CREATE INDEX campaign_record_vocabulary_hints_by_campaign_created_idx
	ON campaign_record_vocabulary_hints (campaign_id, created_at, id);
