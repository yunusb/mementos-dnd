import type {
	ListVisibleCampaignSessionsQuery,
	OpenCampaignSessionQuery,
	ReadLatestPublishedSessionRecordQuery
} from './queries';
import type {
	ListVisibleCampaignSessionsResult,
	OpenCampaignSessionResult,
	ReadLatestPublishedSessionRecordResult
} from './results';

export const campaignRecordContextName = 'campaign-record' as const;

export interface CampaignRecordServiceApi {
	openCampaignSession(query: OpenCampaignSessionQuery): Promise<OpenCampaignSessionResult>;
	listVisibleCampaignSessions(
		query: ListVisibleCampaignSessionsQuery
	): Promise<ListVisibleCampaignSessionsResult>;
	readLatestPublishedSessionRecord(
		query: ReadLatestPublishedSessionRecordQuery
	): Promise<ReadLatestPublishedSessionRecordResult>;
}

export type {
	AuthenticatedPerson,
	CampaignMaterialReference,
	CampaignRecordMaterial,
	CampaignRecordMaterialAction,
	CampaignRecordMaterialType,
	CampaignSessionMaterials,
	CampaignSessionReference,
	CampaignSessionSummary,
	PublishedSessionRecord
} from './domain/entities';
export { campaignMaterialTypes } from './domain/entities';
export type {
	AuthenticatedPersonId,
	CampaignId,
	CampaignRecordVersionNumber,
	CampaignSessionId,
	PublishedSessionRecordId
} from './domain/value-objects';
