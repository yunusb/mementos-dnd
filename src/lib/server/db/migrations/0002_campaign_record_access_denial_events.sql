CREATE TYPE campaign_record_access_denial_target_type AS ENUM (
	'campaign_session',
	'campaign_material'
);

CREATE TABLE campaign_record_access_denial_events (
	id text PRIMARY KEY,
	person_id text,
	campaign_id text NOT NULL,
	session_id text NOT NULL,
	target_type campaign_record_access_denial_target_type NOT NULL,
	material_type campaign_record_material_type,
	action text NOT NULL,
	access_reason text NOT NULL,
	denial_behavior text NOT NULL,
	failure_class text NOT NULL,
	created_at text NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT campaign_record_access_denial_material_target_check CHECK (
		(target_type = 'campaign_material' AND material_type IS NOT NULL)
		OR (target_type = 'campaign_session' AND material_type IS NULL)
	)
);

CREATE INDEX campaign_record_access_denials_by_campaign_session_idx
	ON campaign_record_access_denial_events (campaign_id, session_id, created_at);

CREATE INDEX campaign_record_access_denials_by_person_idx
	ON campaign_record_access_denial_events (person_id, created_at);
