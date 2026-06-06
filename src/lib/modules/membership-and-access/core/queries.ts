import type {
	AuthenticatedPerson,
	CampaignMaterialAction,
	CampaignMaterialReference,
	CampaignSessionReference
} from './domain/entities';
import type { CampaignId } from './domain/value-objects';

export interface AuthorizeCampaignMaterialAccessQuery {
	person: AuthenticatedPerson | null;
	material: CampaignMaterialReference;
	action: CampaignMaterialAction;
}

export interface FilterVisibleCampaignSessionsQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessions: readonly CampaignSessionReference[];
}

export type MembershipAndAccessQuery =
	| AuthorizeCampaignMaterialAccessQuery
	| FilterVisibleCampaignSessionsQuery;
