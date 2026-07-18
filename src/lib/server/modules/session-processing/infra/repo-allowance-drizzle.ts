import { and, eq, inArray, sql } from 'drizzle-orm';

import {
	allowanceIdempotencyKey,
	allowancePersonId,
	currencyCode,
	instant,
	moneyMinorUnits,
	processedAudioSeconds,
	processingAllowancePolicy,
	processingAllowanceReservationId,
	processingUsageId,
	type ProcessingAllowanceLedgerMutation,
	type ProcessingAllowanceLedgerSnapshot,
	type ProcessingAllowancePolicy,
	type ProcessingAllowanceReservation,
	type ProcessingAllowanceScope,
	type ProcessingUsageEntry
} from '$lib/modules/session-processing/core/allowance';
import type {
	ProcessingAllowanceLedgerPort,
	ProcessingAllowancePolicyRepositoryPort
} from '$lib/modules/session-processing/core/allowance.spi';
import {
	campaignId,
	campaignSessionId,
	processingAttemptId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import type { ProcessingAllowanceCommandResult } from '$lib/modules/session-processing/core/allowance';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import {
	sessionProcessingAllowanceAttempts,
	sessionProcessingAllowanceDeploymentScopes,
	sessionProcessingAllowancePolicies,
	sessionProcessingAllowanceReservations,
	sessionProcessingAllowanceUsage,
	sessionProcessingAllowanceUserScopes,
	type SessionProcessingAllowanceReservationRecord,
	type SessionProcessingAllowanceUsageRecord
} from './schema';

const committedReservationStates = ['active', 'outcome_unknown'] as const;

export class DrizzleProcessingAllowanceRepository
	implements ProcessingAllowanceLedgerPort, ProcessingAllowancePolicyRepositoryPort
{
	constructor(private readonly db: Us001DrizzleDatabase) {}

	async getProcessingAllowancePolicy(currency: string): Promise<ProcessingAllowancePolicy | null> {
		const normalizedCurrency = currencyCode(currency);
		const [record] = await this.db
			.select()
			.from(sessionProcessingAllowancePolicies)
			.where(eq(sessionProcessingAllowancePolicies.currency, normalizedCurrency))
			.limit(1);

		return record === undefined
			? null
			: processingAllowancePolicy({
					rollingWindowSeconds: record.rollingWindowSeconds,
					userAudioLimitSeconds: processedAudioSeconds(record.userAudioLimitSeconds),
					deploymentCostLimitMinorUnits: moneyMinorUnits(record.deploymentCostLimitMinorUnits),
					currency: record.currency
				});
	}

	async saveProcessingAllowancePolicy(
		policy: ProcessingAllowancePolicy,
		updatedAt: string
	): Promise<void> {
		const normalizedPolicy = processingAllowancePolicy(policy);
		const normalizedUpdatedAt = instant('updatedAt', updatedAt);
		await this.db
			.insert(sessionProcessingAllowancePolicies)
			.values({
				currency: normalizedPolicy.currency,
				rollingWindowSeconds: normalizedPolicy.rollingWindowSeconds,
				userAudioLimitSeconds: normalizedPolicy.userAudioLimitSeconds,
				deploymentCostLimitMinorUnits: normalizedPolicy.deploymentCostLimitMinorUnits,
				updatedAt: normalizedUpdatedAt
			})
			.onConflictDoUpdate({
				target: sessionProcessingAllowancePolicies.currency,
				set: {
					rollingWindowSeconds: normalizedPolicy.rollingWindowSeconds,
					userAudioLimitSeconds: normalizedPolicy.userAudioLimitSeconds,
					deploymentCostLimitMinorUnits: normalizedPolicy.deploymentCostLimitMinorUnits,
					updatedAt: normalizedUpdatedAt
				}
			});
	}

	inspectProcessingAllowance(
		scope: ProcessingAllowanceScope
	): Promise<ProcessingAllowanceLedgerSnapshot> {
		return loadSnapshot(this.db, normalizeScope(scope));
	}

	async transactProcessingAllowance(
		scope: ProcessingAllowanceScope,
		decide: (snapshot: ProcessingAllowanceLedgerSnapshot) => ProcessingAllowanceLedgerMutation
	): Promise<ProcessingAllowanceCommandResult> {
		const normalizedScope = normalizeScope(scope);
		return this.db.transaction(async (transaction) => {
			const database = transaction as unknown as Us001DrizzleDatabase;

			// Every transaction acquires the deployment scope before the user scope. The inserts also
			// serialize the first concurrent callers when the scope rows do not exist yet.
			await database
				.insert(sessionProcessingAllowanceDeploymentScopes)
				.values({ currency: normalizedScope.currency, createdAt: sql`CURRENT_TIMESTAMP` })
				.onConflictDoNothing();
			await database.execute(sql`
				SELECT currency
				FROM ${sessionProcessingAllowanceDeploymentScopes}
				WHERE ${sessionProcessingAllowanceDeploymentScopes.currency} = ${normalizedScope.currency}
				FOR UPDATE
			`);

			await database
				.insert(sessionProcessingAllowanceUserScopes)
				.values({
					personId: normalizedScope.personId,
					currency: normalizedScope.currency,
					createdAt: sql`CURRENT_TIMESTAMP`
				})
				.onConflictDoNothing();
			await database.execute(sql`
				SELECT person_id
				FROM ${sessionProcessingAllowanceUserScopes}
				WHERE ${sessionProcessingAllowanceUserScopes.personId} = ${normalizedScope.personId}
					AND ${sessionProcessingAllowanceUserScopes.currency} = ${normalizedScope.currency}
				FOR UPDATE
			`);

			const snapshot = await loadSnapshot(database, normalizedScope);
			const mutation = decide(snapshot);
			await applyMutation(database, mutation);
			return mutation.result;
		});
	}
}

async function loadSnapshot(
	database: Us001DrizzleDatabase,
	scope: ProcessingAllowanceScope
): Promise<ProcessingAllowanceLedgerSnapshot> {
	// A transaction owns one checked-out pg client; execute its reads sequentially.
	const userUsageRecords = await database
		.select()
		.from(sessionProcessingAllowanceUsage)
		.where(
			and(
				eq(sessionProcessingAllowanceUsage.personId, scope.personId),
				eq(sessionProcessingAllowanceUsage.currency, scope.currency)
			)
		);
	const userReservations = await database
		.select({
			requestedAudioSeconds: sessionProcessingAllowanceReservations.requestedAudioSeconds
		})
		.from(sessionProcessingAllowanceReservations)
		.where(
			and(
				eq(sessionProcessingAllowanceReservations.personId, scope.personId),
				eq(sessionProcessingAllowanceReservations.currency, scope.currency),
				inArray(sessionProcessingAllowanceReservations.status, committedReservationStates)
			)
		);
	const deploymentUsageRecords = await database
		.select({ costMinorUnits: sessionProcessingAllowanceUsage.costMinorUnits })
		.from(sessionProcessingAllowanceUsage)
		.where(eq(sessionProcessingAllowanceUsage.currency, scope.currency));
	const deploymentReservations = await database
		.select({
			requestedCostMinorUnits: sessionProcessingAllowanceReservations.requestedCostMinorUnits
		})
		.from(sessionProcessingAllowanceReservations)
		.where(
			and(
				eq(sessionProcessingAllowanceReservations.currency, scope.currency),
				inArray(sessionProcessingAllowanceReservations.status, committedReservationStates)
			)
		);

	let existingReservation: ProcessingAllowanceReservation | null = null;
	let existingUsage: ProcessingUsageEntry | null = null;
	if (scope.idempotencyKey !== undefined) {
		const reservationRecords = await database
			.select()
			.from(sessionProcessingAllowanceReservations)
			.where(eq(sessionProcessingAllowanceReservations.idempotencyKey, scope.idempotencyKey))
			.limit(1);
		const usageRecords = await database
			.select()
			.from(sessionProcessingAllowanceUsage)
			.where(eq(sessionProcessingAllowanceUsage.idempotencyKey, scope.idempotencyKey))
			.limit(1);
		existingReservation = reservationRecords[0] ? mapReservation(reservationRecords[0]) : null;
		existingUsage = usageRecords[0] ? mapUsage(usageRecords[0]) : null;
	}

	return {
		userAudioUsage: userUsageRecords.map((record) => ({
			processedAudioSeconds: processedAudioSeconds(record.processedAudioSeconds),
			occurredAt: record.occurredAt
		})),
		activeUserReservedAudioSeconds: processedAudioSeconds(
			userReservations.reduce((sum, record) => sum + record.requestedAudioSeconds, 0)
		),
		deploymentCostMinorUnits: moneyMinorUnits(
			deploymentUsageRecords.reduce((sum, record) => sum + record.costMinorUnits, 0)
		),
		activeDeploymentReservedCostMinorUnits: moneyMinorUnits(
			deploymentReservations.reduce((sum, record) => sum + record.requestedCostMinorUnits, 0)
		),
		existingReservation,
		existingUsage
	};
}

async function applyMutation(
	database: Us001DrizzleDatabase,
	mutation: ProcessingAllowanceLedgerMutation
): Promise<void> {
	switch (mutation.kind) {
		case 'none':
			return;
		case 'save_reservation':
			await database
				.insert(sessionProcessingAllowanceReservations)
				.values(reservationInsert(mutation.reservation));
			await database.insert(sessionProcessingAllowanceAttempts).values({
				attemptId: mutation.reservation.attemptId,
				reservationId: mutation.reservation.reservationId,
				personId: mutation.reservation.personId,
				campaignId: mutation.reservation.campaignId,
				sessionId: mutation.reservation.sessionId,
				jobId: mutation.reservation.jobId,
				step: mutation.reservation.step,
				state: mutation.reservation.status,
				createdAt: mutation.reservation.createdAt,
				updatedAt: mutation.reservation.updatedAt
			});
			return;
		case 'save_reservation_transition':
			await persistReservationTransition(database, mutation.reservation);
			return;
		case 'save_reconciliation':
			await persistReservationTransition(database, mutation.reservation);
			await database.insert(sessionProcessingAllowanceUsage).values({
				usageId: mutation.usage.usageId,
				reservationId: mutation.reservation.reservationId,
				idempotencyKey: mutation.usage.idempotencyKey,
				personId: mutation.usage.personId,
				campaignId: mutation.usage.campaignId,
				sessionId: mutation.usage.sessionId,
				jobId: mutation.usage.jobId,
				attemptId: mutation.usage.attemptId,
				step: mutation.usage.step,
				outcome: mutation.usage.outcome,
				processedAudioSeconds: mutation.usage.processedAudioSeconds,
				costMinorUnits: mutation.usage.costMinorUnits,
				currency: mutation.usage.currency,
				occurredAt: mutation.usage.occurredAt,
				createdAt: mutation.reservation.updatedAt
			});
	}
}

async function persistReservationTransition(
	database: Us001DrizzleDatabase,
	reservation: ProcessingAllowanceReservation
): Promise<void> {
	await database
		.update(sessionProcessingAllowanceReservations)
		.set({
			status: reservation.status,
			releaseReason: reservation.releaseReason ?? null,
			releasedAt: reservation.releasedAt ?? null,
			unknownMarkedAt: reservation.unknownMarkedAt ?? null,
			updatedAt: reservation.updatedAt
		})
		.where(eq(sessionProcessingAllowanceReservations.id, reservation.reservationId));
	await database
		.update(sessionProcessingAllowanceAttempts)
		.set({ state: reservation.status, updatedAt: reservation.updatedAt })
		.where(eq(sessionProcessingAllowanceAttempts.reservationId, reservation.reservationId));
}

function reservationInsert(reservation: ProcessingAllowanceReservation) {
	return {
		id: reservation.reservationId,
		idempotencyKey: reservation.idempotencyKey,
		personId: reservation.personId,
		campaignId: reservation.campaignId,
		sessionId: reservation.sessionId,
		jobId: reservation.jobId,
		attemptId: reservation.attemptId,
		step: reservation.step,
		requestedAudioSeconds: reservation.requestedAudioSeconds,
		requestedCostMinorUnits: reservation.requestedCostMinorUnits,
		currency: reservation.currency,
		status: reservation.status,
		overrideActorId: reservation.override?.operatorActorId ?? null,
		overrideReason: reservation.override?.reason ?? null,
		releaseReason: reservation.releaseReason ?? null,
		releasedAt: reservation.releasedAt ?? null,
		unknownMarkedAt: reservation.unknownMarkedAt ?? null,
		createdAt: reservation.createdAt,
		updatedAt: reservation.updatedAt
	};
}

function mapReservation(
	record: SessionProcessingAllowanceReservationRecord
): ProcessingAllowanceReservation {
	return {
		reservationId: processingAllowanceReservationId(record.id),
		idempotencyKey: allowanceIdempotencyKey(record.idempotencyKey),
		personId: allowancePersonId(record.personId),
		campaignId: campaignId(record.campaignId),
		sessionId: campaignSessionId(record.sessionId),
		jobId: processingJobId(record.jobId),
		attemptId: processingAttemptId(record.attemptId),
		step: record.step,
		requestedAudioSeconds: processedAudioSeconds(record.requestedAudioSeconds),
		requestedCostMinorUnits: moneyMinorUnits(record.requestedCostMinorUnits),
		currency: currencyCode(record.currency),
		status: record.status,
		...(record.overrideActorId === null || record.overrideReason === null
			? {}
			: {
					override: {
						operatorActorId: allowancePersonId(record.overrideActorId),
						reason: record.overrideReason
					}
				}),
		...(record.releaseReason === null
			? {}
			: {
					releaseReason: record.releaseReason as ProcessingAllowanceReservation['releaseReason']
				}),
		...(record.releasedAt === null ? {} : { releasedAt: record.releasedAt }),
		...(record.unknownMarkedAt === null ? {} : { unknownMarkedAt: record.unknownMarkedAt }),
		createdAt: record.createdAt,
		updatedAt: record.updatedAt
	};
}

function mapUsage(record: SessionProcessingAllowanceUsageRecord): ProcessingUsageEntry {
	return {
		usageId: processingUsageId(record.usageId),
		idempotencyKey: allowanceIdempotencyKey(record.idempotencyKey),
		personId: allowancePersonId(record.personId),
		campaignId: campaignId(record.campaignId),
		sessionId: campaignSessionId(record.sessionId),
		jobId: processingJobId(record.jobId),
		attemptId: processingAttemptId(record.attemptId),
		step: record.step,
		outcome: record.outcome,
		processedAudioSeconds: processedAudioSeconds(record.processedAudioSeconds),
		costMinorUnits: moneyMinorUnits(record.costMinorUnits),
		currency: currencyCode(record.currency),
		occurredAt: record.occurredAt
	};
}

function normalizeScope(scope: ProcessingAllowanceScope): ProcessingAllowanceScope {
	return {
		personId: allowancePersonId(scope.personId),
		currency: currencyCode(scope.currency),
		...(scope.idempotencyKey === undefined
			? {}
			: { idempotencyKey: allowanceIdempotencyKey(scope.idempotencyKey) })
	};
}
