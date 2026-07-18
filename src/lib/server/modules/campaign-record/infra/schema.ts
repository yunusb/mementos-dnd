import {
	check,
	boolean,
	foreignKey,
	index,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	primaryKey,
	text,
	uniqueIndex
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

import type {
	DraftCampaignLogSourceReference,
	DraftCampaignLogUncertainty
} from '$lib/modules/campaign-record/core/domain/entities';

export const campaignRecordMaterialType = pgEnum('campaign_record_material_type', [
	'raw_audio',
	'draft_transcript',
	'draft_campaign_log',
	'published_session_record'
]);

export const campaignRecordAccessDenialTargetType = pgEnum(
	'campaign_record_access_denial_target_type',
	['campaign_session', 'campaign_material']
);

export const campaignRecordUploadAttemptState = pgEnum('campaign_record_upload_attempt_state', [
	'pending_multipart_upload',
	'uploaded',
	'rejected',
	'aborted',
	'failed_validation'
]);

export const campaignRecordUploadOperationalEventType = pgEnum(
	'campaign_record_upload_operational_event_type',
	[
		'upload_attempt_created',
		'upload_validation_failed',
		'upload_accepted',
		'upload_aborted',
		'upload_guardrail_denied'
	]
);

export const campaignRecordCampaigns = pgTable('campaign_record_campaigns', {
	id: text('id').primaryKey(),
	title: text('title').notNull(),
	createdAt: text('created_at')
		.notNull()
		.default(sql`CURRENT_TIMESTAMP`)
});

export const campaignRecordSessions = pgTable(
	'campaign_record_sessions',
	{
		campaignId: text('campaign_id')
			.notNull()
			.references(() => campaignRecordCampaigns.id, { onDelete: 'cascade' }),
		id: text('id').notNull(),
		title: text('title').notNull(),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		primaryKey({ columns: [table.campaignId, table.id] }),
		index('campaign_record_sessions_by_campaign_idx').on(table.campaignId)
	]
);

export const campaignRecordUploadRequestThrottleWindows = pgTable(
	'campaign_record_upload_request_throttle_windows',
	{
		personId: text('person_id').notNull(),
		action: text('action')
			.$type<'upload_initiation' | 'retained_audio_retry' | 'failed_step_retry'>()
			.notNull(),
		windowStartedAt: text('window_started_at').notNull(),
		requestCount: integer('request_count').notNull().default(0),
		updatedAt: text('updated_at').notNull()
	},
	(table) => [
		primaryKey({ columns: [table.personId, table.action] }),
		check(
			'campaign_record_upload_request_throttle_action_check',
			sql`${table.action} IN ('upload_initiation', 'retained_audio_retry', 'failed_step_retry')`
		),
		check('campaign_record_upload_request_throttle_count_check', sql`${table.requestCount} >= 0`),
		check(
			'campaign_record_upload_request_throttle_person_not_blank',
			sql`length(btrim(${table.personId})) > 0`
		)
	]
);

export const campaignRecordSessionMaterials = pgTable(
	'campaign_record_session_materials',
	{
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		materialType: campaignRecordMaterialType('material_type').notNull(),
		rawAudioReferenceId: text('raw_audio_reference_id'),
		rawAudioFileName: text('raw_audio_file_name'),
		rawAudioContentType: text('raw_audio_content_type'),
		rawAudioDurationSeconds: integer('raw_audio_duration_seconds'),
		transcriptContent: text('transcript_content'),
		transcriptLanguage: text('transcript_language'),
		transcriptUpdatedAt: text('transcript_updated_at'),
		campaignLogTitle: text('campaign_log_title'),
		campaignLogContent: text('campaign_log_content'),
		campaignLogUpdatedAt: text('campaign_log_updated_at'),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		primaryKey({ columns: [table.campaignId, table.sessionId, table.materialType] }),
		foreignKey({
			columns: [table.campaignId, table.sessionId],
			foreignColumns: [campaignRecordSessions.campaignId, campaignRecordSessions.id]
		}).onDelete('cascade')
	]
);

export const campaignRecordDraftTranscripts = pgTable(
	'campaign_record_draft_transcripts',
	{
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		content: text('content').notNull(),
		language: text('language'),
		sourceRawAudioReferenceId: text('source_raw_audio_reference_id'),
		speakerLabelState: text('speaker_label_state').notNull(),
		updatedAt: text('updated_at'),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		primaryKey({ columns: [table.campaignId, table.sessionId] }),
		foreignKey({
			columns: [table.campaignId, table.sessionId],
			foreignColumns: [campaignRecordSessions.campaignId, campaignRecordSessions.id]
		}).onDelete('cascade'),
		check(
			'campaign_record_draft_transcript_content_not_blank',
			sql`length(btrim(${table.content})) > 0`
		),
		check(
			'campaign_record_draft_transcript_speaker_label_state_check',
			sql`${table.speakerLabelState} IN ('best_effort', 'unavailable')`
		)
	]
);

export const campaignRecordDraftTranscriptSegments = pgTable(
	'campaign_record_draft_transcript_segments',
	{
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		segmentIndex: integer('segment_index').notNull(),
		text: text('segment_text').notNull(),
		startOffsetMilliseconds: integer('start_offset_milliseconds'),
		endOffsetMilliseconds: integer('end_offset_milliseconds'),
		speakerLabelKind: text('speaker_label_kind'),
		speakerLabel: text('speaker_label'),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		primaryKey({ columns: [table.campaignId, table.sessionId, table.segmentIndex] }),
		foreignKey({
			columns: [table.campaignId, table.sessionId],
			foreignColumns: [
				campaignRecordDraftTranscripts.campaignId,
				campaignRecordDraftTranscripts.sessionId
			]
		}).onDelete('cascade'),
		index('campaign_record_draft_transcript_segments_order_idx').on(
			table.campaignId,
			table.sessionId,
			table.segmentIndex
		),
		check('campaign_record_draft_transcript_segment_index_check', sql`${table.segmentIndex} >= 0`),
		check(
			'campaign_record_draft_transcript_segment_text_not_blank',
			sql`length(btrim(${table.text})) > 0`
		),
		check(
			'campaign_record_draft_transcript_segment_offsets_check',
			sql`(
				(${table.startOffsetMilliseconds} IS NULL OR ${table.startOffsetMilliseconds} >= 0)
				AND (${table.endOffsetMilliseconds} IS NULL OR ${table.endOffsetMilliseconds} >= 0)
				AND (
					${table.startOffsetMilliseconds} IS NULL
					OR ${table.endOffsetMilliseconds} IS NULL
					OR ${table.endOffsetMilliseconds} >= ${table.startOffsetMilliseconds}
				)
			)`
		),
		check(
			'campaign_record_draft_transcript_segment_speaker_label_check',
			sql`(
				(${table.speakerLabelKind} IS NULL AND ${table.speakerLabel} IS NULL)
				OR (
					${table.speakerLabelKind} IN ('named', 'placeholder')
					AND ${table.speakerLabel} IS NOT NULL
					AND length(btrim(${table.speakerLabel})) > 0
				)
			)`
		)
	]
);

export const campaignRecordDraftCampaignLogs = pgTable(
	'campaign_record_draft_campaign_logs',
	{
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		title: text('title'),
		content: text('content').notNull(),
		schemaVersion: text('schema_version').notNull(),
		language: text('language').notNull(),
		sourceTranscriptReferenceId: text('source_transcript_reference_id'),
		isOfficial: boolean('is_official').notNull().default(false),
		uncertainties: jsonb('uncertainties')
			.$type<readonly DraftCampaignLogUncertainty[]>()
			.notNull()
			.default(sql`'[]'::jsonb`),
		updatedAt: text('updated_at'),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		primaryKey({ columns: [table.campaignId, table.sessionId] }),
		foreignKey({
			columns: [table.campaignId, table.sessionId],
			foreignColumns: [campaignRecordSessions.campaignId, campaignRecordSessions.id]
		}).onDelete('cascade'),
		check(
			'campaign_record_draft_campaign_log_title_not_blank',
			sql`${table.title} IS NULL OR length(btrim(${table.title})) > 0`
		),
		check(
			'campaign_record_draft_campaign_log_content_not_blank',
			sql`length(btrim(${table.content})) > 0`
		),
		check(
			'campaign_record_draft_campaign_log_schema_version_check',
			sql`${table.schemaVersion} = 'campaign_log.v1'`
		),
		check(
			'campaign_record_draft_campaign_log_language_not_blank',
			sql`length(btrim(${table.language})) > 0`
		),
		check(
			'campaign_record_draft_campaign_log_source_transcript_not_blank',
			sql`${table.sourceTranscriptReferenceId} IS NULL OR length(btrim(${table.sourceTranscriptReferenceId})) > 0`
		),
		check(
			'campaign_record_draft_campaign_log_not_official_check',
			sql`${table.isOfficial} = false`
		),
		check(
			'campaign_record_draft_campaign_log_uncertainties_json_check',
			sql`jsonb_typeof(${table.uncertainties}) = 'array'`
		)
	]
);

export const campaignRecordDraftCampaignLogSections = pgTable(
	'campaign_record_draft_campaign_log_sections',
	{
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		sectionKey: text('section_key').notNull(),
		sectionIndex: integer('section_index').notNull(),
		title: text('title'),
		description: text('description'),
		confidence: text('confidence'),
		sourceReferences: jsonb('source_references')
			.$type<readonly DraftCampaignLogSourceReference[]>()
			.notNull()
			.default(sql`'[]'::jsonb`),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		primaryKey({ columns: [table.campaignId, table.sessionId, table.sectionKey] }),
		foreignKey({
			columns: [table.campaignId, table.sessionId],
			foreignColumns: [
				campaignRecordDraftCampaignLogs.campaignId,
				campaignRecordDraftCampaignLogs.sessionId
			]
		}).onDelete('cascade'),
		uniqueIndex('campaign_record_draft_campaign_log_sections_order_unique').on(
			table.campaignId,
			table.sessionId,
			table.sectionIndex
		),
		index('campaign_record_draft_campaign_log_sections_order_idx').on(
			table.campaignId,
			table.sessionId,
			table.sectionIndex
		),
		check(
			'campaign_record_draft_campaign_log_section_key_check',
			sql`${table.sectionKey} IN (
				'recap',
				'key_events',
				'npcs_encountered',
				'locations_visited',
				'quest_updates',
				'loot_rewards',
				'character_moments',
				'unresolved_questions',
				'next_session_hooks'
			)`
		),
		check(
			'campaign_record_draft_campaign_log_section_index_check',
			sql`${table.sectionIndex} >= 0`
		),
		check(
			'campaign_record_draft_campaign_log_section_title_not_blank',
			sql`${table.title} IS NULL OR length(btrim(${table.title})) > 0`
		),
		check(
			'campaign_record_draft_campaign_log_section_recap_description_check',
			sql`(
				${table.sectionKey} = 'recap'
				AND ${table.description} IS NOT NULL
				AND length(btrim(${table.description})) > 0
			) OR (${table.sectionKey} <> 'recap')`
		),
		check(
			'campaign_record_draft_campaign_log_section_confidence_check',
			sql`${table.confidence} IS NULL OR ${table.confidence} IN ('low', 'medium', 'high')`
		),
		check(
			'campaign_record_draft_campaign_log_section_source_references_json_check',
			sql`jsonb_typeof(${table.sourceReferences}) = 'array'`
		)
	]
);

export const campaignRecordDraftCampaignLogSectionItems = pgTable(
	'campaign_record_draft_campaign_log_section_items',
	{
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		sectionKey: text('section_key').notNull(),
		itemIndex: integer('item_index').notNull(),
		title: text('title'),
		name: text('item_name'),
		description: text('description').notNull(),
		involvedNames: jsonb('involved_names')
			.$type<readonly string[]>()
			.notNull()
			.default(sql`'[]'::jsonb`),
		confidence: text('confidence'),
		sourceReferences: jsonb('source_references')
			.$type<readonly DraftCampaignLogSourceReference[]>()
			.notNull()
			.default(sql`'[]'::jsonb`),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		primaryKey({ columns: [table.campaignId, table.sessionId, table.sectionKey, table.itemIndex] }),
		foreignKey({
			columns: [table.campaignId, table.sessionId, table.sectionKey],
			foreignColumns: [
				campaignRecordDraftCampaignLogSections.campaignId,
				campaignRecordDraftCampaignLogSections.sessionId,
				campaignRecordDraftCampaignLogSections.sectionKey
			]
		}).onDelete('cascade'),
		index('campaign_record_draft_campaign_log_section_items_order_idx').on(
			table.campaignId,
			table.sessionId,
			table.sectionKey,
			table.itemIndex
		),
		check(
			'campaign_record_draft_campaign_log_item_not_recap_check',
			sql`${table.sectionKey} <> 'recap'`
		),
		check('campaign_record_draft_campaign_log_item_index_check', sql`${table.itemIndex} >= 0`),
		check(
			'campaign_record_draft_campaign_log_item_title_not_blank',
			sql`${table.title} IS NULL OR length(btrim(${table.title})) > 0`
		),
		check(
			'campaign_record_draft_campaign_log_item_name_not_blank',
			sql`${table.name} IS NULL OR length(btrim(${table.name})) > 0`
		),
		check(
			'campaign_record_draft_campaign_log_item_description_not_blank',
			sql`length(btrim(${table.description})) > 0`
		),
		check(
			'campaign_record_draft_campaign_log_item_involved_names_json_check',
			sql`jsonb_typeof(${table.involvedNames}) = 'array'`
		),
		check(
			'campaign_record_draft_campaign_log_item_confidence_check',
			sql`${table.confidence} IS NULL OR ${table.confidence} IN ('low', 'medium', 'high')`
		),
		check(
			'campaign_record_draft_campaign_log_item_source_references_json_check',
			sql`jsonb_typeof(${table.sourceReferences}) = 'array'`
		)
	]
);

export const campaignRecordCampaignLogDraftRevisions = pgTable(
	'campaign_record_campaign_log_draft_revisions',
	{
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		revisionId: text('revision_id').notNull(),
		origin: text('origin').notNull(),
		createdBy: text('created_by'),
		createdAt: text('created_at').notNull(),
		title: text('title'),
		content: text('content').notNull(),
		schemaVersion: text('schema_version').notNull(),
		language: text('language').notNull(),
		sourceTranscriptReferenceId: text('source_transcript_reference_id'),
		isOfficial: boolean('is_official').notNull().default(false),
		uncertainties: jsonb('uncertainties')
			.$type<readonly DraftCampaignLogUncertainty[]>()
			.notNull()
			.default(sql`'[]'::jsonb`),
		updatedAt: text('updated_at')
	},
	(table) => [
		primaryKey({ columns: [table.campaignId, table.sessionId, table.revisionId] }),
		foreignKey({
			columns: [table.campaignId, table.sessionId],
			foreignColumns: [campaignRecordSessions.campaignId, campaignRecordSessions.id]
		}).onDelete('cascade'),
		index('campaign_record_draft_revisions_by_session_created_idx').on(
			table.campaignId,
			table.sessionId,
			table.createdAt
		),
		check(
			'campaign_record_draft_revision_id_not_blank',
			sql`length(btrim(${table.revisionId})) > 0`
		),
		check(
			'campaign_record_draft_revision_origin_check',
			sql`${table.origin} IN ('generated', 'member_saved', 'correction_started')`
		),
		check(
			'campaign_record_draft_revision_actor_check',
			sql`(
				${table.origin} = 'generated' AND ${table.createdBy} IS NULL
			) OR (
				${table.origin} IN ('member_saved', 'correction_started')
				AND ${table.createdBy} IS NOT NULL
				AND length(btrim(${table.createdBy})) > 0
			)`
		),
		check(
			'campaign_record_draft_revision_title_not_blank',
			sql`${table.title} IS NULL OR length(btrim(${table.title})) > 0`
		),
		check(
			'campaign_record_draft_revision_content_not_blank',
			sql`length(btrim(${table.content})) > 0`
		),
		check(
			'campaign_record_draft_revision_schema_version_check',
			sql`${table.schemaVersion} = 'campaign_log.v1'`
		),
		check(
			'campaign_record_draft_revision_language_not_blank',
			sql`length(btrim(${table.language})) > 0`
		),
		check(
			'campaign_record_draft_revision_source_not_blank',
			sql`${table.sourceTranscriptReferenceId} IS NULL OR length(btrim(${table.sourceTranscriptReferenceId})) > 0`
		),
		check('campaign_record_draft_revision_not_official_check', sql`${table.isOfficial} = false`),
		check(
			'campaign_record_draft_revision_uncertainties_json_check',
			sql`jsonb_typeof(${table.uncertainties}) = 'array'`
		)
	]
);

export const campaignRecordCampaignLogDraftRevisionSections = pgTable(
	'campaign_record_campaign_log_draft_revision_sections',
	{
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		revisionId: text('revision_id').notNull(),
		sectionKey: text('section_key').notNull(),
		sectionIndex: integer('section_index').notNull(),
		title: text('title'),
		description: text('description'),
		confidence: text('confidence'),
		sourceReferences: jsonb('source_references')
			.$type<readonly DraftCampaignLogSourceReference[]>()
			.notNull()
			.default(sql`'[]'::jsonb`)
	},
	(table) => [
		primaryKey({
			columns: [table.campaignId, table.sessionId, table.revisionId, table.sectionKey]
		}),
		foreignKey({
			columns: [table.campaignId, table.sessionId, table.revisionId],
			foreignColumns: [
				campaignRecordCampaignLogDraftRevisions.campaignId,
				campaignRecordCampaignLogDraftRevisions.sessionId,
				campaignRecordCampaignLogDraftRevisions.revisionId
			]
		}).onDelete('cascade'),
		uniqueIndex('campaign_record_draft_revision_sections_order_unique').on(
			table.campaignId,
			table.sessionId,
			table.revisionId,
			table.sectionIndex
		),
		index('campaign_record_draft_revision_sections_order_idx').on(
			table.campaignId,
			table.sessionId,
			table.revisionId,
			table.sectionIndex
		),
		check(
			'campaign_record_draft_revision_section_key_check',
			sql`${table.sectionKey} IN (
				'recap',
				'key_events',
				'npcs_encountered',
				'locations_visited',
				'quest_updates',
				'loot_rewards',
				'character_moments',
				'unresolved_questions',
				'next_session_hooks'
			)`
		),
		check('campaign_record_draft_revision_section_index_check', sql`${table.sectionIndex} >= 0`),
		check(
			'campaign_record_draft_revision_section_title_not_blank',
			sql`${table.title} IS NULL OR length(btrim(${table.title})) > 0`
		),
		check(
			'campaign_record_draft_revision_recap_description_check',
			sql`(
				${table.sectionKey} = 'recap'
				AND ${table.description} IS NOT NULL
				AND length(btrim(${table.description})) > 0
			) OR (${table.sectionKey} <> 'recap')`
		),
		check(
			'campaign_record_draft_revision_section_confidence_check',
			sql`${table.confidence} IS NULL OR ${table.confidence} IN ('low', 'medium', 'high')`
		),
		check(
			'campaign_record_draft_revision_section_sources_json_check',
			sql`jsonb_typeof(${table.sourceReferences}) = 'array'`
		)
	]
);

export const campaignRecordCampaignLogDraftRevisionSectionItems = pgTable(
	'campaign_record_campaign_log_draft_revision_section_items',
	{
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		revisionId: text('revision_id').notNull(),
		sectionKey: text('section_key').notNull(),
		itemIndex: integer('item_index').notNull(),
		title: text('title'),
		name: text('item_name'),
		description: text('description').notNull(),
		involvedNames: jsonb('involved_names')
			.$type<readonly string[]>()
			.notNull()
			.default(sql`'[]'::jsonb`),
		confidence: text('confidence'),
		sourceReferences: jsonb('source_references')
			.$type<readonly DraftCampaignLogSourceReference[]>()
			.notNull()
			.default(sql`'[]'::jsonb`)
	},
	(table) => [
		primaryKey({
			columns: [
				table.campaignId,
				table.sessionId,
				table.revisionId,
				table.sectionKey,
				table.itemIndex
			]
		}),
		foreignKey({
			columns: [table.campaignId, table.sessionId, table.revisionId, table.sectionKey],
			foreignColumns: [
				campaignRecordCampaignLogDraftRevisionSections.campaignId,
				campaignRecordCampaignLogDraftRevisionSections.sessionId,
				campaignRecordCampaignLogDraftRevisionSections.revisionId,
				campaignRecordCampaignLogDraftRevisionSections.sectionKey
			]
		}).onDelete('cascade'),
		index('campaign_record_draft_revision_items_order_idx').on(
			table.campaignId,
			table.sessionId,
			table.revisionId,
			table.sectionKey,
			table.itemIndex
		),
		check(
			'campaign_record_draft_revision_item_not_recap_check',
			sql`${table.sectionKey} <> 'recap'`
		),
		check('campaign_record_draft_revision_item_index_check', sql`${table.itemIndex} >= 0`),
		check(
			'campaign_record_draft_revision_item_title_not_blank',
			sql`${table.title} IS NULL OR length(btrim(${table.title})) > 0`
		),
		check(
			'campaign_record_draft_revision_item_name_not_blank',
			sql`${table.name} IS NULL OR length(btrim(${table.name})) > 0`
		),
		check(
			'campaign_record_draft_revision_item_description_not_blank',
			sql`length(btrim(${table.description})) > 0`
		),
		check(
			'campaign_record_draft_revision_item_names_json_check',
			sql`jsonb_typeof(${table.involvedNames}) = 'array'`
		),
		check(
			'campaign_record_draft_revision_item_confidence_check',
			sql`${table.confidence} IS NULL OR ${table.confidence} IN ('low', 'medium', 'high')`
		),
		check(
			'campaign_record_draft_revision_item_sources_json_check',
			sql`jsonb_typeof(${table.sourceReferences}) = 'array'`
		)
	]
);

export const campaignRecordCampaignLogDraftLatestRevisions = pgTable(
	'campaign_record_campaign_log_draft_latest_revisions',
	{
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		revisionId: text('revision_id').notNull(),
		updatedAt: text('updated_at').notNull()
	},
	(table) => [
		primaryKey({ columns: [table.campaignId, table.sessionId] }),
		foreignKey({
			columns: [table.campaignId, table.sessionId, table.revisionId],
			foreignColumns: [
				campaignRecordCampaignLogDraftRevisions.campaignId,
				campaignRecordCampaignLogDraftRevisions.sessionId,
				campaignRecordCampaignLogDraftRevisions.revisionId
			]
		}).onDelete('cascade'),
		index('campaign_record_draft_latest_revisions_by_session_idx').on(
			table.campaignId,
			table.sessionId,
			table.updatedAt
		)
	]
);

export const campaignRecordPublishedSessionRecords = pgTable(
	'campaign_record_published_session_records',
	{
		id: text('id').primaryKey(),
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		versionNumber: integer('version_number').notNull(),
		title: text('title').notNull(),
		body: text('body').notNull(),
		publishedBy: text('published_by'),
		sourceDraftRevisionId: text('source_draft_revision_id'),
		supportingTranscriptSnapshotReferenceId: text('supporting_transcript_snapshot_reference_id'),
		correctionSourceDraftRevisionId: text('correction_source_draft_revision_id'),
		correctionSourcePublishedRecordId: text('correction_source_published_record_id'),
		schemaVersion: text('schema_version'),
		language: text('language'),
		sourceTranscriptReferenceId: text('source_transcript_reference_id'),
		isOfficial: boolean('is_official').notNull().default(true),
		uncertainties: jsonb('uncertainties')
			.$type<readonly DraftCampaignLogUncertainty[]>()
			.notNull()
			.default(sql`'[]'::jsonb`),
		publishedAt: text('published_at').notNull(),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		check('campaign_record_published_session_version_positive', sql`${table.versionNumber} > 0`),
		check(
			'campaign_record_published_session_published_by_not_blank',
			sql`${table.publishedBy} IS NULL OR length(btrim(${table.publishedBy})) > 0`
		),
		check(
			'campaign_record_published_session_source_revision_not_blank',
			sql`${table.sourceDraftRevisionId} IS NULL OR length(btrim(${table.sourceDraftRevisionId})) > 0`
		),
		check(
			'campaign_record_published_session_transcript_snapshot_not_blank',
			sql`${table.supportingTranscriptSnapshotReferenceId} IS NULL OR length(btrim(${table.supportingTranscriptSnapshotReferenceId})) > 0`
		),
		check(
			'campaign_record_corrected_source_pair_check',
			sql`(
				(
					${table.correctionSourceDraftRevisionId} IS NULL
					AND ${table.correctionSourcePublishedRecordId} IS NULL
				)
				OR (
					${table.correctionSourceDraftRevisionId} IS NOT NULL
					AND length(btrim(${table.correctionSourceDraftRevisionId})) > 0
					AND ${table.correctionSourcePublishedRecordId} IS NOT NULL
					AND length(btrim(${table.correctionSourcePublishedRecordId})) > 0
				)
			)`
		),
		check(
			'campaign_record_published_session_schema_version_check',
			sql`${table.schemaVersion} IS NULL OR ${table.schemaVersion} = 'campaign_log.v1'`
		),
		check(
			'campaign_record_published_session_language_not_blank',
			sql`${table.language} IS NULL OR length(btrim(${table.language})) > 0`
		),
		check(
			'campaign_record_published_session_source_not_blank',
			sql`${table.sourceTranscriptReferenceId} IS NULL OR length(btrim(${table.sourceTranscriptReferenceId})) > 0`
		),
		check('campaign_record_published_session_is_official_check', sql`${table.isOfficial} = true`),
		check(
			'campaign_record_published_session_uncertainties_json_check',
			sql`jsonb_typeof(${table.uncertainties}) = 'array'`
		),
		uniqueIndex('campaign_record_published_session_version_unique').on(
			table.campaignId,
			table.sessionId,
			table.versionNumber
		),
		index('campaign_record_published_by_session_version_idx').on(
			table.campaignId,
			table.sessionId,
			table.versionNumber
		),
		index('campaign_record_corrected_publications_by_source_idx').on(
			table.correctionSourcePublishedRecordId,
			table.correctionSourceDraftRevisionId
		),
		foreignKey({
			columns: [table.campaignId, table.sessionId],
			foreignColumns: [campaignRecordSessions.campaignId, campaignRecordSessions.id]
		}).onDelete('cascade'),
		foreignKey({
			columns: [table.correctionSourcePublishedRecordId],
			foreignColumns: [table.id]
		}).onDelete('restrict')
	]
);

export const campaignRecordPublishedSessionRecordSections = pgTable(
	'campaign_record_published_session_record_sections',
	{
		recordId: text('record_id').notNull(),
		sectionKey: text('section_key').notNull(),
		sectionIndex: integer('section_index').notNull(),
		title: text('title'),
		description: text('description'),
		confidence: text('confidence'),
		sourceReferences: jsonb('source_references')
			.$type<readonly DraftCampaignLogSourceReference[]>()
			.notNull()
			.default(sql`'[]'::jsonb`)
	},
	(table) => [
		primaryKey({ columns: [table.recordId, table.sectionKey] }),
		foreignKey({
			columns: [table.recordId],
			foreignColumns: [campaignRecordPublishedSessionRecords.id]
		}).onDelete('cascade'),
		uniqueIndex('campaign_record_published_session_sections_order_unique').on(
			table.recordId,
			table.sectionIndex
		),
		index('campaign_record_published_session_sections_order_idx').on(
			table.recordId,
			table.sectionIndex
		),
		check(
			'campaign_record_published_session_section_key_check',
			sql`${table.sectionKey} IN (
				'recap',
				'key_events',
				'npcs_encountered',
				'locations_visited',
				'quest_updates',
				'loot_rewards',
				'character_moments',
				'unresolved_questions',
				'next_session_hooks'
			)`
		),
		check('campaign_record_published_session_section_index_check', sql`${table.sectionIndex} >= 0`),
		check(
			'campaign_record_published_session_section_title_not_blank',
			sql`${table.title} IS NULL OR length(btrim(${table.title})) > 0`
		),
		check(
			'campaign_record_published_session_recap_description_check',
			sql`(
				${table.sectionKey} = 'recap'
				AND ${table.description} IS NOT NULL
				AND length(btrim(${table.description})) > 0
			) OR (${table.sectionKey} <> 'recap')`
		),
		check(
			'campaign_record_published_session_section_confidence_check',
			sql`${table.confidence} IS NULL OR ${table.confidence} IN ('low', 'medium', 'high')`
		),
		check(
			'campaign_record_published_session_section_sources_json_check',
			sql`jsonb_typeof(${table.sourceReferences}) = 'array'`
		)
	]
);

export const campaignRecordPublishedSessionRecordSectionItems = pgTable(
	'campaign_record_published_session_record_section_items',
	{
		recordId: text('record_id').notNull(),
		sectionKey: text('section_key').notNull(),
		itemIndex: integer('item_index').notNull(),
		title: text('title'),
		name: text('item_name'),
		description: text('description').notNull(),
		involvedNames: jsonb('involved_names')
			.$type<readonly string[]>()
			.notNull()
			.default(sql`'[]'::jsonb`),
		confidence: text('confidence'),
		sourceReferences: jsonb('source_references')
			.$type<readonly DraftCampaignLogSourceReference[]>()
			.notNull()
			.default(sql`'[]'::jsonb`)
	},
	(table) => [
		primaryKey({ columns: [table.recordId, table.sectionKey, table.itemIndex] }),
		foreignKey({
			columns: [table.recordId, table.sectionKey],
			foreignColumns: [
				campaignRecordPublishedSessionRecordSections.recordId,
				campaignRecordPublishedSessionRecordSections.sectionKey
			]
		}).onDelete('cascade'),
		index('campaign_record_published_session_items_order_idx').on(
			table.recordId,
			table.sectionKey,
			table.itemIndex
		),
		check(
			'campaign_record_published_session_item_not_recap_check',
			sql`${table.sectionKey} <> 'recap'`
		),
		check('campaign_record_published_session_item_index_check', sql`${table.itemIndex} >= 0`),
		check(
			'campaign_record_published_session_item_title_not_blank',
			sql`${table.title} IS NULL OR length(btrim(${table.title})) > 0`
		),
		check(
			'campaign_record_published_session_item_name_not_blank',
			sql`${table.name} IS NULL OR length(btrim(${table.name})) > 0`
		),
		check(
			'campaign_record_published_session_item_description_not_blank',
			sql`length(btrim(${table.description})) > 0`
		),
		check(
			'campaign_record_published_session_item_names_json_check',
			sql`jsonb_typeof(${table.involvedNames}) = 'array'`
		),
		check(
			'campaign_record_published_session_item_confidence_check',
			sql`${table.confidence} IS NULL OR ${table.confidence} IN ('low', 'medium', 'high')`
		),
		check(
			'campaign_record_published_session_item_sources_json_check',
			sql`jsonb_typeof(${table.sourceReferences}) = 'array'`
		)
	]
);

export const campaignRecordSessionCorrectionDrafts = pgTable(
	'campaign_record_session_correction_drafts',
	{
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		sourcePublishedRecordId: text('source_published_record_id').notNull(),
		sourceVersionNumber: integer('source_version_number').notNull(),
		sourcePublishedAt: text('source_published_at').notNull(),
		sourcePublishedBy: text('source_published_by').notNull(),
		supportingTranscriptSnapshotReferenceId: text(
			'supporting_transcript_snapshot_reference_id'
		).notNull(),
		activeRevisionId: text('active_revision_id').notNull(),
		startedBy: text('started_by').notNull(),
		startedAt: text('started_at').notNull(),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		primaryKey({ columns: [table.campaignId, table.sessionId] }),
		foreignKey({
			columns: [table.campaignId, table.sessionId],
			foreignColumns: [campaignRecordSessions.campaignId, campaignRecordSessions.id]
		}).onDelete('cascade'),
		foreignKey({
			columns: [table.sourcePublishedRecordId],
			foreignColumns: [campaignRecordPublishedSessionRecords.id]
		}).onDelete('restrict'),
		foreignKey({
			columns: [table.campaignId, table.sessionId, table.activeRevisionId],
			foreignColumns: [
				campaignRecordCampaignLogDraftRevisions.campaignId,
				campaignRecordCampaignLogDraftRevisions.sessionId,
				campaignRecordCampaignLogDraftRevisions.revisionId
			]
		}).onDelete('restrict'),
		index('campaign_record_correction_drafts_by_source_idx').on(
			table.sourcePublishedRecordId,
			table.sourceVersionNumber
		),
		index('campaign_record_correction_drafts_by_started_at_idx').on(
			table.campaignId,
			table.sessionId,
			table.startedAt
		),
		check(
			'campaign_record_correction_source_record_not_blank',
			sql`length(btrim(${table.sourcePublishedRecordId})) > 0`
		),
		check(
			'campaign_record_correction_source_version_positive',
			sql`${table.sourceVersionNumber} > 0`
		),
		check(
			'campaign_record_correction_source_published_by_not_blank',
			sql`length(btrim(${table.sourcePublishedBy})) > 0`
		),
		check(
			'campaign_record_correction_transcript_snapshot_not_blank',
			sql`length(btrim(${table.supportingTranscriptSnapshotReferenceId})) > 0`
		),
		check(
			'campaign_record_correction_active_revision_not_blank',
			sql`length(btrim(${table.activeRevisionId})) > 0`
		),
		check(
			'campaign_record_correction_started_by_not_blank',
			sql`length(btrim(${table.startedBy})) > 0`
		)
	]
);

export const campaignRecordAccessDenialEvents = pgTable(
	'campaign_record_access_denial_events',
	{
		id: text('id').primaryKey(),
		personId: text('person_id'),
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		targetType: campaignRecordAccessDenialTargetType('target_type').notNull(),
		materialType: campaignRecordMaterialType('material_type'),
		action: text('action').notNull(),
		accessReason: text('access_reason').notNull(),
		denialBehavior: text('denial_behavior').notNull(),
		failureClass: text('failure_class').notNull(),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		check(
			'campaign_record_access_denial_material_target_check',
			sql`(
				${table.targetType} = 'campaign_material' AND ${table.materialType} IS NOT NULL
			) OR (
				${table.targetType} = 'campaign_session' AND ${table.materialType} IS NULL
			)`
		),
		index('campaign_record_access_denials_by_campaign_session_idx').on(
			table.campaignId,
			table.sessionId,
			table.createdAt
		),
		index('campaign_record_access_denials_by_person_idx').on(table.personId, table.createdAt)
	]
);

export const campaignRecordUploadAttempts = pgTable(
	'campaign_record_upload_attempts',
	{
		id: text('id').primaryKey(),
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		state: campaignRecordUploadAttemptState('state').notNull(),
		fileName: text('file_name').notNull(),
		contentType: text('content_type').notNull(),
		sizeBytes: integer('size_bytes').notNull(),
		partCount: integer('part_count').notNull(),
		initiatedBy: text('initiated_by'),
		initiatedAt: text('initiated_at'),
		uploadedBy: text('uploaded_by'),
		uploadedAt: text('uploaded_at'),
		abortedBy: text('aborted_by'),
		abortedAt: text('aborted_at'),
		rejectionReason: text('rejection_reason'),
		rejectedAt: text('rejected_at'),
		validationFailureReason: text('validation_failure_reason'),
		failedAt: text('failed_at'),
		rawAudioReferenceId: text('raw_audio_reference_id'),
		rawAudioStorageKey: text('raw_audio_storage_key'),
		rawAudioFileName: text('raw_audio_file_name'),
		rawAudioContentType: text('raw_audio_content_type'),
		rawAudioSizeBytes: integer('raw_audio_size_bytes'),
		rawAudioDurationSeconds: integer('raw_audio_duration_seconds'),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`),
		updatedAt: text('updated_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		index('campaign_record_upload_attempts_by_session_idx').on(
			table.campaignId,
			table.sessionId,
			table.createdAt
		),
		index('campaign_record_upload_attempts_by_state_idx').on(table.state, table.createdAt)
	]
);

export const campaignRecordRetainedRawAudioReferences = pgTable(
	'campaign_record_retained_raw_audio_references',
	{
		referenceId: text('reference_id').primaryKey(),
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		uploadAttemptId: text('upload_attempt_id').notNull(),
		storageKey: text('storage_key').notNull(),
		fileName: text('file_name').notNull(),
		contentType: text('content_type').notNull(),
		sizeBytes: integer('size_bytes').notNull(),
		durationSeconds: integer('duration_seconds'),
		retainedAt: text('retained_at').notNull(),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		uniqueIndex('campaign_record_retained_raw_audio_upload_unique').on(table.uploadAttemptId),
		index('campaign_record_retained_raw_audio_by_session_idx').on(table.campaignId, table.sessionId)
	]
);

export const campaignRecordAcceptedUploadHistory = pgTable(
	'campaign_record_accepted_upload_history',
	{
		uploadAttemptId: text('upload_attempt_id').primaryKey(),
		personId: text('person_id').notNull(),
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		rawAudioReferenceId: text('raw_audio_reference_id').notNull(),
		acceptedAt: text('accepted_at').notNull(),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		index('campaign_record_accepted_upload_history_by_person_campaign_idx').on(
			table.personId,
			table.campaignId,
			table.acceptedAt
		)
	]
);

export const campaignRecordMultipartCleanupRecords = pgTable(
	'campaign_record_multipart_cleanup_records',
	{
		uploadAttemptId: text('upload_attempt_id').primaryKey(),
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		source: text('source').$type<'terminal' | 'expired'>().notNull(),
		reason: text('reason')
			.$type<
				| 'terminal_rejected'
				| 'terminal_aborted'
				| 'terminal_failed_validation'
				| 'expired_multipart_upload'
			>()
			.notNull(),
		uploadState: campaignRecordUploadAttemptState('upload_state'),
		outcome: text('outcome').$type<'removed' | 'already_absent'>().notNull(),
		cleanedAt: text('cleaned_at').notNull(),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		index('campaign_record_multipart_cleanup_by_campaign_session_idx').on(
			table.campaignId,
			table.sessionId,
			table.cleanedAt
		),
		check(
			'campaign_record_multipart_cleanup_source_check',
			sql`${table.source} IN ('terminal', 'expired')`
		),
		check(
			'campaign_record_multipart_cleanup_reason_check',
			sql`${table.reason} IN (
				'terminal_rejected',
				'terminal_aborted',
				'terminal_failed_validation',
				'expired_multipart_upload'
			)`
		),
		check(
			'campaign_record_multipart_cleanup_source_reason_check',
			sql`(
				${table.source} = 'terminal'
				AND ${table.reason} IN (
					'terminal_rejected',
					'terminal_aborted',
					'terminal_failed_validation'
				)
				AND ${table.uploadState} IN ('rejected', 'aborted', 'failed_validation')
			) OR (
				${table.source} = 'expired'
				AND ${table.reason} = 'expired_multipart_upload'
				AND ${table.uploadState} IS NULL
			)`
		),
		check(
			'campaign_record_multipart_cleanup_outcome_check',
			sql`${table.outcome} IN ('removed', 'already_absent')`
		)
	]
);

export const campaignRecordMultipartCleanupControl = pgTable(
	'campaign_record_multipart_cleanup_control',
	{
		controlId: text('control_id').primaryKey(),
		storageScanCursor: text('storage_scan_cursor'),
		updatedAt: text('updated_at').notNull()
	},
	(table) => [
		check(
			'campaign_record_multipart_cleanup_control_singleton_check',
			sql`${table.controlId} = 'global'`
		)
	]
);

export const campaignRecordUnpublishedSessionDeletions = pgTable(
	'campaign_record_unpublished_session_deletions',
	{
		campaignId: text('campaign_id')
			.notNull()
			.references(() => campaignRecordCampaigns.id, { onDelete: 'cascade' }),
		sessionId: text('session_id').notNull(),
		deletedBy: text('deleted_by').notNull(),
		deletedAt: text('deleted_at').notNull(),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		primaryKey({ columns: [table.campaignId, table.sessionId] }),
		check(
			'campaign_record_unpublished_deletion_session_not_blank',
			sql`length(btrim(${table.sessionId})) > 0`
		),
		check(
			'campaign_record_unpublished_deletion_deleted_by_not_blank',
			sql`length(btrim(${table.deletedBy})) > 0`
		),
		check(
			'campaign_record_unpublished_deletion_deleted_at_not_blank',
			sql`length(btrim(${table.deletedAt})) > 0`
		),
		index('campaign_record_unpublished_deletions_by_campaign_deleted_idx').on(
			table.campaignId,
			table.deletedAt
		)
	]
);

export const campaignRecordRawAudioCleanupIntents = pgTable(
	'campaign_record_raw_audio_cleanup_intents',
	{
		referenceId: text('reference_id').primaryKey(),
		campaignId: text('campaign_id')
			.notNull()
			.references(() => campaignRecordCampaigns.id, { onDelete: 'cascade' }),
		sessionId: text('session_id').notNull(),
		storageKey: text('storage_key').notNull(),
		requestedBy: text('requested_by').notNull(),
		requestedAt: text('requested_at').notNull(),
		reason: text('reason').notNull().default('unpublished_session_deleted'),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		check(
			'campaign_record_raw_audio_cleanup_reference_not_blank',
			sql`length(btrim(${table.referenceId})) > 0`
		),
		check(
			'campaign_record_raw_audio_cleanup_session_not_blank',
			sql`length(btrim(${table.sessionId})) > 0`
		),
		check(
			'campaign_record_raw_audio_cleanup_storage_key_not_blank',
			sql`length(btrim(${table.storageKey})) > 0`
		),
		check(
			'campaign_record_raw_audio_cleanup_requested_by_not_blank',
			sql`length(btrim(${table.requestedBy})) > 0`
		),
		check(
			'campaign_record_raw_audio_cleanup_requested_at_not_blank',
			sql`length(btrim(${table.requestedAt})) > 0`
		),
		check(
			'campaign_record_raw_audio_cleanup_reason_check',
			sql`${table.reason} = 'unpublished_session_deleted'`
		),
		index('campaign_record_raw_audio_cleanup_by_session_idx').on(
			table.campaignId,
			table.sessionId,
			table.requestedAt
		)
	]
);

export const campaignRecordUploadOperationalRecords = pgTable(
	'campaign_record_upload_operational_records',
	{
		id: text('id').primaryKey(),
		eventType: campaignRecordUploadOperationalEventType('event_type').notNull(),
		personId: text('person_id'),
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		uploadAttemptId: text('upload_attempt_id').notNull(),
		uploadState: campaignRecordUploadAttemptState('upload_state').notNull(),
		fileName: text('file_name'),
		contentType: text('content_type'),
		sizeBytes: integer('size_bytes'),
		durationSeconds: integer('duration_seconds'),
		failureClass: text('failure_class'),
		failureReason: text('failure_reason'),
		createdAt: text('created_at').notNull()
	},
	(table) => [
		index('campaign_record_upload_operational_by_attempt_idx').on(table.uploadAttemptId),
		index('campaign_record_upload_operational_by_campaign_session_idx').on(
			table.campaignId,
			table.sessionId,
			table.createdAt
		)
	]
);

export const campaignRecordVocabularyHints = pgTable(
	'campaign_record_vocabulary_hints',
	{
		campaignId: text('campaign_id')
			.notNull()
			.references(() => campaignRecordCampaigns.id, { onDelete: 'cascade' }),
		id: text('id').notNull(),
		text: text('hint_text').notNull(),
		createdBy: text('created_by').notNull(),
		createdAt: text('created_at').notNull(),
		updatedBy: text('updated_by').notNull(),
		updatedAt: text('updated_at').notNull()
	},
	(table) => [
		primaryKey({ columns: [table.campaignId, table.id] }),
		check('campaign_record_vocabulary_hint_text_not_blank', sql`length(btrim(${table.text})) > 0`),
		index('campaign_record_vocabulary_hints_by_campaign_created_idx').on(
			table.campaignId,
			table.createdAt,
			table.id
		)
	]
);

export type CampaignRecordSessionRecord = typeof campaignRecordSessions.$inferSelect;
export type CampaignRecordSessionMaterialRecord =
	typeof campaignRecordSessionMaterials.$inferSelect;
export type CampaignRecordDraftTranscriptRecord =
	typeof campaignRecordDraftTranscripts.$inferSelect;
export type CampaignRecordDraftTranscriptSegmentRecord =
	typeof campaignRecordDraftTranscriptSegments.$inferSelect;
export type CampaignRecordDraftCampaignLogRecord =
	typeof campaignRecordDraftCampaignLogs.$inferSelect;
export type CampaignRecordDraftCampaignLogSectionRecord =
	typeof campaignRecordDraftCampaignLogSections.$inferSelect;
export type CampaignRecordDraftCampaignLogSectionItemRecord =
	typeof campaignRecordDraftCampaignLogSectionItems.$inferSelect;
export type CampaignRecordCampaignLogDraftRevisionRecord =
	typeof campaignRecordCampaignLogDraftRevisions.$inferSelect;
export type CampaignRecordCampaignLogDraftRevisionSectionRecord =
	typeof campaignRecordCampaignLogDraftRevisionSections.$inferSelect;
export type CampaignRecordCampaignLogDraftRevisionSectionItemRecord =
	typeof campaignRecordCampaignLogDraftRevisionSectionItems.$inferSelect;
export type CampaignRecordCampaignLogDraftLatestRevisionRecord =
	typeof campaignRecordCampaignLogDraftLatestRevisions.$inferSelect;
export type CampaignRecordPublishedSessionRecord =
	typeof campaignRecordPublishedSessionRecords.$inferSelect;
export type CampaignRecordPublishedSessionRecordSectionRecord =
	typeof campaignRecordPublishedSessionRecordSections.$inferSelect;
export type CampaignRecordPublishedSessionRecordSectionItemRecord =
	typeof campaignRecordPublishedSessionRecordSectionItems.$inferSelect;
export type CampaignRecordSessionCorrectionDraftRecord =
	typeof campaignRecordSessionCorrectionDrafts.$inferSelect;
export type CampaignRecordAccessDenialEventRecord =
	typeof campaignRecordAccessDenialEvents.$inferSelect;
export type CampaignRecordUploadAttemptRecord = typeof campaignRecordUploadAttempts.$inferSelect;
export type CampaignRecordUploadOperationalRecord =
	typeof campaignRecordUploadOperationalRecords.$inferSelect;
export type CampaignRecordUnpublishedSessionDeletionRecord =
	typeof campaignRecordUnpublishedSessionDeletions.$inferSelect;
export type CampaignRecordRawAudioCleanupIntentRecord =
	typeof campaignRecordRawAudioCleanupIntents.$inferSelect;
export type CampaignRecordVocabularyHintRecord = typeof campaignRecordVocabularyHints.$inferSelect;
export type CampaignRecordVocabularyHintInsert = typeof campaignRecordVocabularyHints.$inferInsert;
