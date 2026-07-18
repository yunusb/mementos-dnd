import type {
	AuthenticatedPerson,
	CampaignReference,
	CampaignMaterialAction,
	CampaignMaterialReference,
	CampaignScopedMaterialAction,
	CampaignScopedMaterialReference,
	CampaignSessionReference,
	OperatorAction
} from './domain/entities';
import type { CampaignId } from './domain/value-objects';

export interface AuthorizeCampaignMaterialAccessQuery {
	person: AuthenticatedPerson | null;
	material: CampaignMaterialReference;
	action: CampaignMaterialAction;
}

export interface AuthorizeCampaignScopedMaterialAccessQuery {
	person: AuthenticatedPerson | null;
	material: CampaignScopedMaterialReference;
	action: CampaignScopedMaterialAction;
}

export interface FilterVisibleCampaignSessionsQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessions: readonly CampaignSessionReference[];
}

export interface FilterVisibleCampaignsQuery {
	person: AuthenticatedPerson | null;
	campaigns: readonly CampaignReference[];
}

export interface ResolveOperatorAuthorityQuery {
	person: AuthenticatedPerson | null;
	action: OperatorAction;
}

export interface InspectOperatorAccessLedgerQuery {
	person: AuthenticatedPerson | null;
}

export type MembershipAndAccessQuery =
	| AuthorizeCampaignMaterialAccessQuery
	| AuthorizeCampaignScopedMaterialAccessQuery
	| FilterVisibleCampaignSessionsQuery
	| FilterVisibleCampaignsQuery
	| ResolveOperatorAuthorityQuery
	| InspectOperatorAccessLedgerQuery;
