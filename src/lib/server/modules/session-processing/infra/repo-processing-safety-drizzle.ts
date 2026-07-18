import { and, desc, eq, inArray, sql } from 'drizzle-orm';

import {
	allowancePersonId,
	currencyCode,
	moneyMinorUnits,
	processedAudioSeconds
} from '$lib/modules/session-processing/core/allowance';
import type {
	AuthorizeOneAttemptOverridePersistenceCommand,
	AuthorizeOneAttemptOverridePersistenceResult,
	ChangeDeploymentCeilingPersistenceCommand,
	ChangeDeploymentCeilingPersistenceResult,
	ProcessingSafetyAuditEntry,
	ProcessingSafetyEntry,
	ProcessingSafetySnapshot
} from '$lib/modules/session-processing/core/processing-safety';
import type { ProcessingSafetyRepositoryPort } from '$lib/modules/session-processing/core/processing-safety.spi';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import type { ProcessingSafetyAuthorityRevisionVerifier } from './processing-safety-authority-port';
import {
	sessionProcessingActivationStates,
	sessionProcessingAllowanceDeploymentScopes,
	sessionProcessingAllowancePolicies,
	sessionProcessingAllowanceReservations,
	sessionProcessingAllowanceUsage,
	sessionProcessingOneAttemptOverrides,
	sessionProcessingSafetyAudit
} from './schema';

const committedReservationStates = ['active', 'outcome_unknown'] as const;

const denyMutations: ProcessingSafetyAuthorityRevisionVerifier = {
	isCurrentProcessingSafetyAuthority: async () => false
};

export class DrizzleProcessingSafetyRepository implements ProcessingSafetyRepositoryPort {
	constructor(
		private readonly db: Us001DrizzleDatabase,
		private readonly authority: ProcessingSafetyAuthorityRevisionVerifier = denyMutations
	) {}

	async inspectProcessingSafety(currencyValue: string): Promise<ProcessingSafetySnapshot> {
		const currency = currencyCode(currencyValue);
		const [policy] = await this.db
			.select()
			.from(sessionProcessingAllowancePolicies)
			.where(eq(sessionProcessingAllowancePolicies.currency, currency))
			.limit(1);
		if (policy === undefined) throw new Error('Processing allowance policy is unavailable.');

		const usage = await this.db
			.select()
			.from(sessionProcessingAllowanceUsage)
			.where(eq(sessionProcessingAllowanceUsage.currency, currency));
		const reservations = await this.db
			.select()
			.from(sessionProcessingAllowanceReservations)
			.where(eq(sessionProcessingAllowanceReservations.currency, currency));
		const activations = await this.db
			.select({
				activation: sessionProcessingActivationStates,
				override: sessionProcessingOneAttemptOverrides
			})
			.from(sessionProcessingActivationStates)
			.leftJoin(
				sessionProcessingOneAttemptOverrides,
				eq(
					sessionProcessingOneAttemptOverrides.idempotencyKey,
					sessionProcessingActivationStates.idempotencyKey
				)
			)
			.where(
				and(
					eq(sessionProcessingActivationStates.currency, currency),
					inArray(sessionProcessingActivationStates.state, [
						'user_allowance_unavailable',
						'deployment_ceiling_reached'
					])
				)
			);
		const audits = await this.db
			.select()
			.from(sessionProcessingSafetyAudit)
			.where(eq(sessionProcessingSafetyAudit.currency, currency))
			.orderBy(desc(sessionProcessingSafetyAudit.occurredAt));

		return {
			policy: {
				currency,
				rollingWindowSeconds: policy.rollingWindowSeconds,
				userAudioLimitSeconds: processedAudioSeconds(policy.userAudioLimitSeconds),
				deploymentCostLimitMinorUnits: moneyMinorUnits(policy.deploymentCostLimitMinorUnits),
				revision: policy.revision,
				updatedAt: policy.updatedAt
			},
			deploymentCostMinorUnits: moneyMinorUnits(
				usage.reduce((total, entry) => total + entry.costMinorUnits, 0)
			),
			activeDeploymentReservedCostMinorUnits: moneyMinorUnits(
				reservations
					.filter((entry) => committedReservationStates.includes(entry.status as never))
					.reduce((total, entry) => total + entry.requestedCostMinorUnits, 0)
			),
			entries: [...usage.map(mapUsageEntry), ...reservations.map(mapReservationEntry)],
			pendingOverrides: activations.flatMap(({ activation, override }) =>
				activation.requestedAudioSeconds === null ||
				activation.requestedCostMinorUnits === null ||
				activation.currency === null
					? []
					: [
							{
								personId: allowancePersonId(activation.personId),
								jobId: activation.jobId,
								attemptId: activation.attemptId,
								idempotencyKey: activation.idempotencyKey,
								audioSeconds: processedAudioSeconds(activation.requestedAudioSeconds),
								costMinorUnits: moneyMinorUnits(activation.requestedCostMinorUnits),
								currency: currencyCode(activation.currency),
								state: activation.state as
									| 'user_allowance_unavailable'
									| 'deployment_ceiling_reached',
								updatedAt: activation.updatedAt,
								overrideStatus: override?.status ?? ('none' as const)
							}
						]
			),
			audit: audits.map(mapAuditEntry)
		};
	}

	async authorizeOneAttemptOverride(
		command: AuthorizeOneAttemptOverridePersistenceCommand
	): Promise<AuthorizeOneAttemptOverridePersistenceResult> {
		if (!(await this.isCurrentAuthority(command, 'override_user_allowance'))) {
			return { status: 'actor_authority_changed' };
		}
		return this.db.transaction(async (transaction) => {
			const database = transaction as unknown as Us001DrizzleDatabase;
			await lockDeploymentScope(database, command.currency);
			await lockPolicy(database, command.currency);
			const [policy] = await database
				.select()
				.from(sessionProcessingAllowancePolicies)
				.where(eq(sessionProcessingAllowancePolicies.currency, command.currency))
				.limit(1);
			if (policy === undefined) return { status: 'target_unavailable' } as const;

			await database.execute(sql`
				SELECT idempotency_key
				FROM ${sessionProcessingActivationStates}
				WHERE ${sessionProcessingActivationStates.idempotencyKey} = ${command.idempotencyKey}
				FOR UPDATE
			`);
			const [activation] = await database
				.select()
				.from(sessionProcessingActivationStates)
				.where(eq(sessionProcessingActivationStates.idempotencyKey, command.idempotencyKey))
				.limit(1);
			if (
				activation === undefined ||
				activation.personId !== command.personId ||
				activation.attemptId !== command.attemptId ||
				activation.state !== 'user_allowance_unavailable' ||
				activation.currency !== command.currency ||
				activation.requestedCostMinorUnits === null
			) {
				return { status: 'target_unavailable' } as const;
			}
			const [existing] = await database
				.select()
				.from(sessionProcessingOneAttemptOverrides)
				.where(eq(sessionProcessingOneAttemptOverrides.idempotencyKey, command.idempotencyKey))
				.limit(1);
			if (existing !== undefined) {
				return {
					status: existing.status === 'authorized' ? 'already_authorized' : 'target_unavailable'
				} as const;
			}

			const committedCost = await loadCommittedDeploymentCost(database, command.currency);
			if (
				committedCost + activation.requestedCostMinorUnits >
				policy.deploymentCostLimitMinorUnits
			) {
				await database
					.insert(sessionProcessingSafetyAudit)
					.values({
						auditId: `override-denied:${command.idempotencyKey}:${policy.revision}`,
						event: 'one_attempt_override_ceiling_denied',
						actorPersonId: command.actorPersonId,
						targetPersonId: command.personId,
						targetAttemptId: String(command.attemptId),
						reason: command.reason,
						currency: command.currency,
						previousCostLimitMinorUnits: policy.deploymentCostLimitMinorUnits,
						nextCostLimitMinorUnits: null,
						occurredAt: command.authorizedAt
					})
					.onConflictDoNothing();
				return { status: 'deployment_ceiling_reached' } as const;
			}

			await database.insert(sessionProcessingOneAttemptOverrides).values({
				idempotencyKey: command.idempotencyKey,
				personId: command.personId,
				attemptId: String(command.attemptId),
				actorPersonId: command.actorPersonId,
				expectedActorGrantRevision: command.expectedActorGrantRevision,
				reason: command.reason,
				currency: command.currency,
				status: 'authorized',
				authorizedAt: command.authorizedAt,
				consumedAt: null
			});
			await database.insert(sessionProcessingSafetyAudit).values({
				auditId: `override:${command.idempotencyKey}`,
				event: 'one_attempt_override_authorized',
				actorPersonId: command.actorPersonId,
				targetPersonId: command.personId,
				targetAttemptId: String(command.attemptId),
				reason: command.reason,
				currency: command.currency,
				previousCostLimitMinorUnits: policy.deploymentCostLimitMinorUnits,
				nextCostLimitMinorUnits: null,
				occurredAt: command.authorizedAt
			});
			return { status: 'authorized' } as const;
		});
	}

	async changeDeploymentCeiling(
		command: ChangeDeploymentCeilingPersistenceCommand
	): Promise<ChangeDeploymentCeilingPersistenceResult> {
		if (!(await this.isCurrentAuthority(command, 'change_deployment_ceiling'))) {
			return { status: 'actor_authority_changed' };
		}
		return this.db.transaction(async (transaction) => {
			const database = transaction as unknown as Us001DrizzleDatabase;
			await lockDeploymentScope(database, command.currency);
			await lockPolicy(database, command.currency);
			const [policy] = await database
				.select()
				.from(sessionProcessingAllowancePolicies)
				.where(eq(sessionProcessingAllowancePolicies.currency, command.currency))
				.limit(1);
			if (policy === undefined) return { status: 'policy_conflict', revision: 0 } as const;
			if (policy.revision !== command.expectedRevision) {
				return { status: 'policy_conflict', revision: policy.revision } as const;
			}
			if (policy.deploymentCostLimitMinorUnits === command.deploymentCostLimitMinorUnits) {
				return { status: 'unchanged', revision: policy.revision } as const;
			}
			const revision = policy.revision + 1;
			await database
				.update(sessionProcessingAllowancePolicies)
				.set({
					deploymentCostLimitMinorUnits: command.deploymentCostLimitMinorUnits,
					revision,
					updatedAt: command.changedAt
				})
				.where(eq(sessionProcessingAllowancePolicies.currency, command.currency));
			await database.insert(sessionProcessingSafetyAudit).values({
				auditId: `ceiling:${command.currency}:${revision}`,
				event: 'deployment_ceiling_changed',
				actorPersonId: command.actorPersonId,
				targetPersonId: null,
				targetAttemptId: null,
				reason: command.reason,
				currency: command.currency,
				previousCostLimitMinorUnits: policy.deploymentCostLimitMinorUnits,
				nextCostLimitMinorUnits: command.deploymentCostLimitMinorUnits,
				occurredAt: command.changedAt
			});
			return { status: 'changed', revision } as const;
		});
	}

	private isCurrentAuthority(
		command: {
			actorPersonId: string;
			expectedActorGrantRevision: number;
		},
		action: 'override_user_allowance' | 'change_deployment_ceiling'
	): Promise<boolean> {
		return this.authority.isCurrentProcessingSafetyAuthority({
			actorPersonId: command.actorPersonId,
			expectedGrantRevision: command.expectedActorGrantRevision,
			action
		});
	}
}

async function lockDeploymentScope(
	database: Us001DrizzleDatabase,
	currency: string
): Promise<void> {
	await database
		.insert(sessionProcessingAllowanceDeploymentScopes)
		.values({ currency, createdAt: sql`CURRENT_TIMESTAMP` })
		.onConflictDoNothing();
	await database.execute(sql`
		SELECT currency FROM ${sessionProcessingAllowanceDeploymentScopes}
		WHERE ${sessionProcessingAllowanceDeploymentScopes.currency} = ${currency}
		FOR UPDATE
	`);
}

async function lockPolicy(database: Us001DrizzleDatabase, currency: string): Promise<void> {
	await database.execute(sql`
		SELECT currency FROM ${sessionProcessingAllowancePolicies}
		WHERE ${sessionProcessingAllowancePolicies.currency} = ${currency}
		FOR UPDATE
	`);
}

async function loadCommittedDeploymentCost(
	database: Us001DrizzleDatabase,
	currency: string
): Promise<number> {
	const usage = await database
		.select({ cost: sessionProcessingAllowanceUsage.costMinorUnits })
		.from(sessionProcessingAllowanceUsage)
		.where(eq(sessionProcessingAllowanceUsage.currency, currency));
	const reservations = await database
		.select({ cost: sessionProcessingAllowanceReservations.requestedCostMinorUnits })
		.from(sessionProcessingAllowanceReservations)
		.where(
			and(
				eq(sessionProcessingAllowanceReservations.currency, currency),
				inArray(sessionProcessingAllowanceReservations.status, committedReservationStates)
			)
		);
	return (
		usage.reduce((sum, entry) => sum + entry.cost, 0) +
		reservations.reduce((sum, entry) => sum + entry.cost, 0)
	);
}

function mapUsageEntry(
	record: typeof sessionProcessingAllowanceUsage.$inferSelect
): ProcessingSafetyEntry {
	return {
		kind: 'usage',
		personId: allowancePersonId(record.personId),
		jobId: record.jobId,
		attemptId: record.attemptId,
		state: record.outcome,
		audioSeconds: processedAudioSeconds(record.processedAudioSeconds),
		costMinorUnits: moneyMinorUnits(record.costMinorUnits),
		currency: currencyCode(record.currency),
		occurredAt: record.occurredAt
	};
}

function mapReservationEntry(
	record: typeof sessionProcessingAllowanceReservations.$inferSelect
): ProcessingSafetyEntry {
	return {
		kind: 'reservation',
		personId: allowancePersonId(record.personId),
		jobId: record.jobId,
		attemptId: record.attemptId,
		state: record.status,
		step: record.step,
		audioSeconds: processedAudioSeconds(record.requestedAudioSeconds),
		costMinorUnits: moneyMinorUnits(record.requestedCostMinorUnits),
		currency: currencyCode(record.currency),
		occurredAt: record.createdAt
	};
}

function mapAuditEntry(
	record: typeof sessionProcessingSafetyAudit.$inferSelect
): ProcessingSafetyAuditEntry {
	return {
		event: record.event,
		actorPersonId: allowancePersonId(record.actorPersonId),
		...(record.targetPersonId === null
			? {}
			: { targetPersonId: allowancePersonId(record.targetPersonId) }),
		...(record.targetAttemptId === null ? {} : { targetAttemptId: record.targetAttemptId }),
		reason: record.reason,
		occurredAt: record.occurredAt,
		...(record.previousCostLimitMinorUnits === null
			? {}
			: { previousCostLimitMinorUnits: moneyMinorUnits(record.previousCostLimitMinorUnits) }),
		...(record.nextCostLimitMinorUnits === null
			? {}
			: { nextCostLimitMinorUnits: moneyMinorUnits(record.nextCostLimitMinorUnits) })
	};
}
