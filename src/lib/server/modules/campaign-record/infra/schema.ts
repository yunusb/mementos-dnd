import {
	check,
	foreignKey,
	index,
	integer,
	pgEnum,
	pgTable,
	primaryKey,
	text,
	uniqueIndex
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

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

export const campaignRecordPublishedSessionRecords = pgTable(
	'campaign_record_published_session_records',
	{
		id: text('id').primaryKey(),
		campaignId: text('campaign_id').notNull(),
		sessionId: text('session_id').notNull(),
		versionNumber: integer('version_number').notNull(),
		title: text('title').notNull(),
		body: text('body').notNull(),
		publishedAt: text('published_at').notNull(),
		createdAt: text('created_at')
			.notNull()
			.default(sql`CURRENT_TIMESTAMP`)
	},
	(table) => [
		check('campaign_record_published_session_version_positive', sql`${table.versionNumber} > 0`),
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
		foreignKey({
			columns: [table.campaignId, table.sessionId],
			foreignColumns: [campaignRecordSessions.campaignId, campaignRecordSessions.id]
		}).onDelete('cascade')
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

export type CampaignRecordSessionRecord = typeof campaignRecordSessions.$inferSelect;
export type CampaignRecordSessionMaterialRecord =
	typeof campaignRecordSessionMaterials.$inferSelect;
export type CampaignRecordPublishedSessionRecord =
	typeof campaignRecordPublishedSessionRecords.$inferSelect;
export type CampaignRecordAccessDenialEventRecord =
	typeof campaignRecordAccessDenialEvents.$inferSelect;
