import type { AuthenticatedPersonId } from './value-objects';

export type OperatorAuthorityAuditEventType =
	| 'operator_authority_bootstrapped'
	| 'operator_authority_recovered'
	| 'operator_authority_granted'
	| 'operator_authority_revoked';

export interface OperatorAuthorityAuditFact {
	eventType: OperatorAuthorityAuditEventType;
	personId: AuthenticatedPersonId;
	actorPersonId: AuthenticatedPersonId;
	occurredAt: string;
	revision: number;
}

export type MembershipAndAccessDomainEvent = OperatorAuthorityAuditFact;
