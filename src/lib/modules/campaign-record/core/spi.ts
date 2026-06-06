import type {
	AuthenticatedPerson,
	CampaignMaterialReference,
	CampaignRecordMaterialAction,
	CampaignSessionMaterials,
	CampaignSessionSummary,
	PublishedSessionRecord
} from './domain/entities';
import type { CampaignId, CampaignSessionId } from './domain/value-objects';
import type { CampaignRecordAccessDeniedReason } from './results';

export interface CampaignSessionReadAuthorization {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	action: CampaignRecordMaterialAction;
}

export interface CampaignMaterialReadAuthorization {
	person: AuthenticatedPerson | null;
	material: CampaignMaterialReference;
	action: CampaignRecordMaterialAction;
}

export interface VisibleCampaignSessionsAuthorization {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessions: readonly CampaignSessionSummary[];
}

export interface CampaignRecordAccessAllowedDecision {
	allowed: true;
	reason: 'campaign_member';
}

export interface CampaignRecordAccessDeniedDecision {
	allowed: false;
	reason: CampaignRecordAccessDeniedReason;
	denialBehavior: 'conceal_resource';
}

export type CampaignRecordAccessDecision =
	| CampaignRecordAccessAllowedDecision
	| CampaignRecordAccessDeniedDecision;

export interface CampaignRecordAccessPort {
	authorizeSessionRead(
		query: CampaignSessionReadAuthorization
	): Promise<CampaignRecordAccessDecision>;
	authorizeMaterialRead(
		query: CampaignMaterialReadAuthorization
	): Promise<CampaignRecordAccessDecision>;
	filterVisibleSessions(
		query: VisibleCampaignSessionsAuthorization
	): Promise<{ visibleSessions: CampaignSessionSummary[] }>;
}

export interface SessionMaterialsLookup {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface CampaignSessionsLookup {
	campaignId: CampaignId;
}

export interface SessionMaterialReader {
	getSessionMaterials(lookup: SessionMaterialsLookup): Promise<CampaignSessionMaterials | null>;
	listCampaignSessions(lookup: CampaignSessionsLookup): Promise<CampaignSessionSummary[]>;
}

export interface LatestPublishedSessionRecordLookup {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface LatestPublishedSessionRecordReader {
	getLatestPublishedSessionRecord(
		lookup: LatestPublishedSessionRecordLookup
	): Promise<PublishedSessionRecord | null>;
}

export interface CampaignRecordSpi {
	access: CampaignRecordAccessPort;
	sessionMaterials: SessionMaterialReader;
	publishedRecords: LatestPublishedSessionRecordReader;
}

const denyAllDecision: CampaignRecordAccessDeniedDecision = {
	allowed: false,
	reason: 'unauthenticated',
	denialBehavior: 'conceal_resource'
};

export const denyAllCampaignRecordAccessPort: CampaignRecordAccessPort = {
	authorizeSessionRead: async () => denyAllDecision,
	authorizeMaterialRead: async () => denyAllDecision,
	filterVisibleSessions: async () => ({ visibleSessions: [] })
};

export const emptySessionMaterialReader: SessionMaterialReader = {
	getSessionMaterials: async () => null,
	listCampaignSessions: async () => []
};

export const emptyLatestPublishedSessionRecordReader: LatestPublishedSessionRecordReader = {
	getLatestPublishedSessionRecord: async () => null
};

export const denyAllCampaignRecordSpi: CampaignRecordSpi = {
	access: denyAllCampaignRecordAccessPort,
	sessionMaterials: emptySessionMaterialReader,
	publishedRecords: emptyLatestPublishedSessionRecordReader
};
