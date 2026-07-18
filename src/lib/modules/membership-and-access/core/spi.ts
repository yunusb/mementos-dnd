import type { CampaignMembership, OperatorGrant } from './domain/entities';
import type { OperatorAuthorityAuditFact } from './domain/events';
import type { AuthenticatedPersonId, CampaignId } from './domain/value-objects';

export interface CampaignMembershipLookup {
	personId: AuthenticatedPersonId;
	campaignId: CampaignId;
}

export interface CampaignMembershipReader {
	findCampaignMembership(query: CampaignMembershipLookup): Promise<CampaignMembership | null>;
}

export interface CampaignMembershipWriter {
	saveCampaignMembership(membership: CampaignMembership): Promise<void>;
}

export interface OperatorGrantLookup {
	personId: AuthenticatedPersonId;
}

export interface OperatorGrantReader {
	findOperatorGrant(query: OperatorGrantLookup): Promise<OperatorGrant | null>;
}

export interface OperatorGrantChange {
	authority: {
		actorPersonId: AuthenticatedPersonId;
		expectedGrantRevision: number;
	};
	expectedRevision: number | null;
	grant: OperatorGrant;
	auditFact: OperatorAuthorityAuditFact;
}

export type OperatorGrantChangeSaveResult =
	| { saved: true }
	| { saved: false; reason: 'actor_authority_changed' }
	| { saved: false; reason: 'operator_subject_not_found' }
	| { saved: false; reason: 'grant_conflict'; current: OperatorGrant | null };

export interface OperatorGrantWriter {
	saveOperatorGrantChange(change: OperatorGrantChange): Promise<OperatorGrantChangeSaveResult>;
}

export interface OperatorGrantLedgerSnapshot {
	grants: readonly OperatorGrant[];
	auditFacts: readonly OperatorAuthorityAuditFact[];
}

export interface OperatorGrantLedgerReader {
	readOperatorGrantLedger(): Promise<OperatorGrantLedgerSnapshot>;
}

export interface ClockPort {
	now(): string;
}

export interface MembershipAndAccessSpi {
	campaignMemberships: CampaignMembershipReader;
	campaignMembershipWrites?: CampaignMembershipWriter;
	operatorGrants?: OperatorGrantReader;
	operatorGrantChanges?: OperatorGrantWriter;
	operatorGrantLedger?: OperatorGrantLedgerReader;
	clock?: ClockPort;
}

export const denyAllCampaignMembershipReader: CampaignMembershipReader = {
	findCampaignMembership: async () => null
};

export const denyAllOperatorGrantReader: OperatorGrantReader = {
	findOperatorGrant: async () => null
};

export const denyAllMembershipAndAccessSpi: MembershipAndAccessSpi = {
	campaignMemberships: denyAllCampaignMembershipReader
};
