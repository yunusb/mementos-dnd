import { asc, desc, eq, inArray, sql } from 'drizzle-orm';

import {
	activeOperatorGrant,
	regrantOperatorAuthority,
	revokedOperatorGrant,
	type OperatorGrant
} from '$lib/modules/membership-and-access/core/domain/entities';
import type { OperatorAuthorityAuditFact } from '$lib/modules/membership-and-access/core/domain/events';
import { authenticatedPersonId } from '$lib/modules/membership-and-access/core/domain/value-objects';
import type {
	OperatorGrantChange,
	OperatorGrantChangeSaveResult,
	OperatorGrantLookup,
	OperatorGrantLedgerReader,
	OperatorGrantLedgerSnapshot,
	OperatorGrantReader,
	OperatorGrantWriter
} from '$lib/modules/membership-and-access/core/spi';
import { betterAuthUser } from '$lib/server/auth/better-auth-schema';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import {
	membershipOperatorAdministrationScope,
	membershipOperatorAuthorityAudit,
	membershipOperatorGrants,
	type MembershipOperatorGrantRecord
} from './schema';

export type OperatorGrantBootstrapMode = 'bootstrap' | 'recover';

export interface BootstrapOperatorAuthorityInput {
	actorPersonId: ReturnType<typeof authenticatedPersonId>;
	personId: ReturnType<typeof authenticatedPersonId>;
	occurredAt: string;
	mode: OperatorGrantBootstrapMode;
}

export type BootstrapOperatorAuthorityResult =
	| {
			ok: true;
			outcome: 'bootstrapped' | 'recovered';
			grant: OperatorGrant;
			auditFact: OperatorAuthorityAuditFact;
	  }
	| {
			ok: false;
			reason:
				| 'operator_grants_already_initialized'
				| 'operator_grants_not_initialized'
				| 'active_operator_exists'
				| 'operator_subject_not_found'
				| 'administrative_actor_not_found';
	  };

export class DrizzleOperatorGrantRepository
	implements OperatorGrantReader, OperatorGrantWriter, OperatorGrantLedgerReader
{
	constructor(private readonly db: Us001DrizzleDatabase) {}

	async findOperatorGrant(query: OperatorGrantLookup): Promise<OperatorGrant | null> {
		return findGrant(this.db, query.personId);
	}

	async readOperatorGrantLedger(): Promise<OperatorGrantLedgerSnapshot> {
		const grants = await this.db
			.select()
			.from(membershipOperatorGrants)
			.orderBy(asc(membershipOperatorGrants.personId));
		const auditFacts = await this.db
			.select()
			.from(membershipOperatorAuthorityAudit)
			.orderBy(desc(membershipOperatorAuthorityAudit.occurredAt));
		return {
			grants: grants.map(operatorGrantRecordToDomain),
			auditFacts: auditFacts.map((fact) => ({
				eventType: fact.eventType,
				personId: authenticatedPersonId(fact.personId),
				actorPersonId: authenticatedPersonId(fact.actorPersonId),
				occurredAt: fact.occurredAt,
				revision: fact.revision
			}))
		};
	}

	async saveOperatorGrantChange(
		change: OperatorGrantChange
	): Promise<OperatorGrantChangeSaveResult> {
		return this.db.transaction(async (transaction) => {
			const database = transaction as unknown as Us001DrizzleDatabase;
			const lockedUsers = await lockAuthenticatedSubjects(database, [
				change.authority.actorPersonId,
				change.grant.personId
			]);
			if (!lockedUsers.has(change.grant.personId)) {
				return { saved: false, reason: 'operator_subject_not_found' } as const;
			}
			if (!lockedUsers.has(change.authority.actorPersonId)) {
				return { saved: false, reason: 'actor_authority_changed' } as const;
			}

			const actorGrant = await findGrant(database, change.authority.actorPersonId, true);
			if (
				actorGrant?.status !== 'active' ||
				actorGrant.revision !== change.authority.expectedGrantRevision
			) {
				return { saved: false, reason: 'actor_authority_changed' } as const;
			}

			const current = await findGrant(database, change.grant.personId, true);
			if ((current?.revision ?? null) !== change.expectedRevision) {
				return { saved: false, reason: 'grant_conflict', current } as const;
			}

			await persistGrantAndAudit(database, change.grant, change.auditFact);
			return { saved: true } as const;
		});
	}

	async bootstrapOperatorAuthority(
		input: BootstrapOperatorAuthorityInput
	): Promise<BootstrapOperatorAuthorityResult> {
		return this.db.transaction(async (transaction) => {
			const database = transaction as unknown as Us001DrizzleDatabase;
			await database.execute(sql`
				SELECT scope_id
				FROM ${membershipOperatorAdministrationScope}
				WHERE ${membershipOperatorAdministrationScope.scopeId} = 'global'
				FOR UPDATE
			`);
			const lockedUsers = await lockAuthenticatedSubjects(database, [
				input.actorPersonId,
				input.personId
			]);
			if (!lockedUsers.has(input.actorPersonId)) {
				return { ok: false, reason: 'administrative_actor_not_found' } as const;
			}
			if (!lockedUsers.has(input.personId)) {
				return { ok: false, reason: 'operator_subject_not_found' } as const;
			}

			const grants = await database
				.select()
				.from(membershipOperatorGrants)
				.orderBy(asc(membershipOperatorGrants.personId));
			if (input.mode === 'bootstrap' && grants.length > 0) {
				return { ok: false, reason: 'operator_grants_already_initialized' } as const;
			}
			if (input.mode === 'recover' && grants.length === 0) {
				return { ok: false, reason: 'operator_grants_not_initialized' } as const;
			}
			if (input.mode === 'recover' && grants.some((grant) => grant.status === 'active')) {
				return { ok: false, reason: 'active_operator_exists' } as const;
			}

			const currentRecord = grants.find((grant) => grant.personId === input.personId);
			const current =
				currentRecord === undefined ? null : operatorGrantRecordToDomain(currentRecord);
			const grant =
				current?.status === 'revoked'
					? regrantOperatorAuthority({
							grant: current,
							grantedBy: input.actorPersonId,
							grantedAt: input.occurredAt
						})
					: activeOperatorGrant({
							personId: input.personId,
							grantedBy: input.actorPersonId,
							grantedAt: input.occurredAt,
							revision: 1
						});
			const auditFact: OperatorAuthorityAuditFact = {
				eventType:
					input.mode === 'bootstrap'
						? 'operator_authority_bootstrapped'
						: 'operator_authority_recovered',
				personId: input.personId,
				actorPersonId: input.actorPersonId,
				occurredAt: input.occurredAt,
				revision: grant.revision
			};

			await persistGrantAndAudit(database, grant, auditFact);
			await database
				.update(membershipOperatorAdministrationScope)
				.set({ updatedAt: input.occurredAt })
				.where(eq(membershipOperatorAdministrationScope.scopeId, 'global'));

			return {
				ok: true,
				outcome: input.mode === 'bootstrap' ? 'bootstrapped' : 'recovered',
				grant,
				auditFact
			} as const;
		});
	}
}

async function lockAuthenticatedSubjects(
	database: Us001DrizzleDatabase,
	personIds: readonly string[]
): Promise<Set<string>> {
	const uniquePersonIds = [...new Set(personIds)].toSorted();
	const records = await database
		.select({ personId: betterAuthUser.id })
		.from(betterAuthUser)
		.where(inArray(betterAuthUser.id, uniquePersonIds))
		.orderBy(asc(betterAuthUser.id))
		.for('update');
	return new Set(records.map((record) => record.personId));
}

async function findGrant(
	database: Us001DrizzleDatabase,
	personId: string,
	lock = false
): Promise<OperatorGrant | null> {
	const query = database
		.select()
		.from(membershipOperatorGrants)
		.where(eq(membershipOperatorGrants.personId, personId))
		.limit(1);
	const [record] = lock ? await query.for('update') : await query;
	return record === undefined ? null : operatorGrantRecordToDomain(record);
}

async function persistGrantAndAudit(
	database: Us001DrizzleDatabase,
	grant: OperatorGrant,
	auditFact: OperatorAuthorityAuditFact
): Promise<void> {
	await database
		.insert(membershipOperatorGrants)
		.values({
			personId: grant.personId,
			status: grant.status,
			grantedBy: grant.grantedBy,
			grantedAt: grant.grantedAt,
			revokedBy: grant.revokedBy,
			revokedAt: grant.revokedAt,
			revision: grant.revision
		})
		.onConflictDoUpdate({
			target: membershipOperatorGrants.personId,
			set: {
				status: grant.status,
				grantedBy: grant.grantedBy,
				grantedAt: grant.grantedAt,
				revokedBy: grant.revokedBy,
				revokedAt: grant.revokedAt,
				revision: grant.revision
			}
		});
	await database.insert(membershipOperatorAuthorityAudit).values({
		personId: auditFact.personId,
		revision: auditFact.revision,
		eventType: auditFact.eventType,
		actorPersonId: auditFact.actorPersonId,
		occurredAt: auditFact.occurredAt
	});
}

function operatorGrantRecordToDomain(record: MembershipOperatorGrantRecord): OperatorGrant {
	const base = {
		personId: authenticatedPersonId(record.personId),
		grantedBy: authenticatedPersonId(record.grantedBy),
		grantedAt: record.grantedAt,
		revision: record.revision
	};
	return record.status === 'active'
		? activeOperatorGrant(base)
		: revokedOperatorGrant({
				...base,
				revokedBy: authenticatedPersonId(requiredRecordValue(record.revokedBy, 'revokedBy')),
				revokedAt: requiredRecordValue(record.revokedAt, 'revokedAt')
			});
}

function requiredRecordValue(value: string | null, fieldName: string): string {
	if (value === null) throw new Error(`Persisted Operator Grant is missing ${fieldName}.`);
	return value;
}
