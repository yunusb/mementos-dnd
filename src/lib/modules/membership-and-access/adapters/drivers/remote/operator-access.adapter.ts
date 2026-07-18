import type { MembershipAndAccessServiceApi } from '$lib/modules/membership-and-access/core/api';
import { authenticatedPerson } from '$lib/modules/membership-and-access/core/domain/entities';
import { authenticatedPersonId } from '$lib/modules/membership-and-access/core/domain/value-objects';

export interface OperatorAccessReferenceRedactor {
	redactPerson(personId: string): string;
}

export interface OperatorAccessRemoteCaller {
	personId: string;
}

export type OperatorAccessRemoteResult =
	| {
			ok: true;
			currentActorReference: string;
			grants: Array<{
				personReference: string;
				status: 'active' | 'revoked';
				grantedByReference: string;
				grantedAt: string;
				revokedByReference?: string;
				revokedAt?: string;
				revision: number;
			}>;
			audit: Array<{
				event: string;
				personReference: string;
				actorReference: string;
				occurredAt: string;
				revision: number;
			}>;
	  }
	| {
			ok: true;
			outcome: 'granted' | 'revoked' | 'already_granted' | 'already_revoked';
	  }
	| {
			ok: false;
			reason:
				| 'operator_authority_required'
				| 'invalid_input'
				| 'target_unavailable'
				| 'operational_dependency_unavailable';
			denialBehavior?: 'conceal_operational_facts';
	  };

export function createOperatorAccessRemoteHandlers(dependencies: {
	getMembershipAndAccess(): MembershipAndAccessServiceApi;
	redactor: OperatorAccessReferenceRedactor;
	getCaller(): Promise<OperatorAccessRemoteCaller | null> | OperatorAccessRemoteCaller | null;
}) {
	return {
		inspectOperatorAccess: async (): Promise<OperatorAccessRemoteResult> => {
			try {
				const caller = await dependencies.getCaller();
				const result = await dependencies.getMembershipAndAccess().inspectOperatorAccessLedger({
					person: callerToPerson(caller)
				});
				if (!result.ok) return mapFailure(result);
				if (caller === null) return mapFailure({ reason: 'operator_authority_required' });
				return {
					ok: true,
					currentActorReference: dependencies.redactor.redactPerson(caller.personId),
					grants: result.grants.map((grant) => ({
						personReference: dependencies.redactor.redactPerson(String(grant.personId)),
						status: grant.status,
						grantedByReference: dependencies.redactor.redactPerson(String(grant.grantedBy)),
						grantedAt: grant.grantedAt,
						...(grant.revokedBy === null
							? {}
							: {
									revokedByReference: dependencies.redactor.redactPerson(String(grant.revokedBy)),
									revokedAt: grant.revokedAt
								}),
						revision: grant.revision
					})),
					audit: result.auditFacts.map((fact) => ({
						event: fact.eventType,
						personReference: dependencies.redactor.redactPerson(String(fact.personId)),
						actorReference: dependencies.redactor.redactPerson(String(fact.actorPersonId)),
						occurredAt: fact.occurredAt,
						revision: fact.revision
					}))
				};
			} catch {
				return unavailable();
			}
		},
		changeOperatorAccess: async (input: unknown): Promise<OperatorAccessRemoteResult> => {
			if (!isRecord(input)) return invalidInput();
			const personReference = stringValue(input.personReference);
			const action = input.action;
			if (personReference === null || (action !== 'grant' && action !== 'revoke')) {
				return invalidInput();
			}
			try {
				const service = dependencies.getMembershipAndAccess();
				const actor = callerToPerson(await dependencies.getCaller());
				const ledger = await service.inspectOperatorAccessLedger({ person: actor });
				if (!ledger.ok) return mapFailure(ledger);
				const target = ledger.grants.find(
					(grant) => dependencies.redactor.redactPerson(String(grant.personId)) === personReference
				);
				if (target === undefined) return { ok: false, reason: 'target_unavailable' };
				const result = await (action === 'grant'
					? service.grantOperatorAuthority({ actor, personId: target.personId })
					: service.revokeOperatorAuthority({ actor, personId: target.personId }));
				if (!result.ok) return mapFailure(result);
				return { ok: true, outcome: result.outcome };
			} catch {
				return unavailable();
			}
		}
	};
}

function callerToPerson(caller: OperatorAccessRemoteCaller | null) {
	return caller === null ? null : authenticatedPerson(authenticatedPersonId(caller.personId));
}

function mapFailure(result: { reason: string; denialBehavior?: 'conceal_operational_facts' }) {
	if (result.reason === 'operator_authority_required') {
		return {
			ok: false as const,
			reason: 'operator_authority_required' as const,
			denialBehavior: 'conceal_operational_facts' as const
		};
	}
	return unavailable();
}

function invalidInput() {
	return { ok: false as const, reason: 'invalid_input' as const };
}

function unavailable() {
	return { ok: false as const, reason: 'operational_dependency_unavailable' as const };
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown): string | null {
	return typeof value === 'string' && value.trim().length > 0 ? value : null;
}
