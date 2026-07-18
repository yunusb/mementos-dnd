import { and, eq, inArray, sql } from 'drizzle-orm';

import {
	type AbandonRetainedAudioProcessingCommand,
	type AbandonRetainedAudioProcessingResult,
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
	type ProcessingActivationRecord,
	type InspectRetainedAudioProcessingActivationQuery,
	type ProcessingAllowanceReservation,
	type ProcessingAllowanceScope,
	type ProcessingUsageEntry,
	type RetainedAudioProcessingWork
} from '$lib/modules/session-processing/core/allowance';
import type {
	ProcessingAllowanceLedgerPort,
	ProcessingActivationReaderPort,
	ProcessingAllowancePolicyRepositoryPort,
	RetainedAudioProcessingLifecyclePort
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
	sessionProcessingActivationStates,
	sessionProcessingOneAttemptOverrides,
	sessionProcessingSafetyAudit,
	sessionProcessingJobs,
	sessionProcessingQueueJobs,
	type SessionProcessingAllowanceReservationRecord,
	type SessionProcessingAllowanceUsageRecord
} from './schema';

const committedReservationStates = ['active', 'outcome_unknown'] as const;

export class DrizzleProcessingAllowanceRepository
	implements
		ProcessingAllowanceLedgerPort,
		ProcessingActivationReaderPort,
		ProcessingAllowancePolicyRepositoryPort,
		RetainedAudioProcessingLifecyclePort
{
	constructor(private readonly db: Us001DrizzleDatabase) {}

	async getRetainedAudioProcessingActivation(
		query: InspectRetainedAudioProcessingActivationQuery
	): Promise<ProcessingActivationRecord | null> {
		const [record] = await this.db
			.select()
			.from(sessionProcessingActivationStates)
			.where(
				and(
					eq(sessionProcessingActivationStates.campaignId, String(query.campaignId)),
					eq(sessionProcessingActivationStates.sessionId, String(query.sessionId))
				)
			)
			.limit(1);
		if (record === undefined) {
			return null;
		}

		return {
			personId: allowancePersonId(record.personId),
			campaignId: campaignId(record.campaignId),
			sessionId: campaignSessionId(record.sessionId),
			jobId: processingJobId(record.jobId),
			attemptId: processingAttemptId(record.attemptId),
			idempotencyKey: allowanceIdempotencyKey(record.idempotencyKey),
			rawAudioReferenceId: record.rawAudioReferenceId,
			state: record.state,
			remainingAudioSeconds: processedAudioSeconds(record.remainingAudioSeconds),
			nextAudioRenewalAt: record.nextAudioRenewalAt,
			requestedAudioSeconds: processedAudioSeconds(record.requestedAudioSeconds ?? 0),
			requestedCostMinorUnits: moneyMinorUnits(record.requestedCostMinorUnits ?? 0),
			currency: currencyCode(record.currency ?? 'EUR'),
			updatedAt: record.updatedAt
		};
	}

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
			.onConflictDoNothing();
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

	async abandonRetainedAudioProcessing(
		command: AbandonRetainedAudioProcessingCommand
	): Promise<Exclude<AbandonRetainedAudioProcessingResult, { status: 'lifecycle_unavailable' }>> {
		return this.db.transaction(async (transaction) => {
			const database = transaction as unknown as Us001DrizzleDatabase;
			await database.execute(sql`
				SELECT campaign_id
				FROM ${sessionProcessingActivationStates}
				WHERE ${sessionProcessingActivationStates.campaignId} = ${command.campaignId}
					AND ${sessionProcessingActivationStates.sessionId} = ${command.sessionId}
				FOR UPDATE
			`);
			const [activation] = await database
				.select()
				.from(sessionProcessingActivationStates)
				.where(
					and(
						eq(sessionProcessingActivationStates.campaignId, command.campaignId),
						eq(sessionProcessingActivationStates.sessionId, command.sessionId)
					)
				)
				.limit(1);
			if (activation === undefined || activation.jobId !== command.jobId) {
				return { status: 'activation_not_found' } as const;
			}

			await database.execute(sql`
				SELECT job_id
				FROM ${sessionProcessingQueueJobs}
				WHERE ${sessionProcessingQueueJobs.jobId} = ${command.jobId}
				FOR UPDATE
			`);
			const [queueJob] = await database
				.select({ state: sessionProcessingQueueJobs.state })
				.from(sessionProcessingQueueJobs)
				.where(eq(sessionProcessingQueueJobs.jobId, command.jobId))
				.limit(1);

			if (queueJob !== undefined && queueJob.state !== 'queued' && queueJob.state !== 'abandoned') {
				await markActivationAndStatusDeleted(database, command);
				return { status: 'provider_dispatch_started' } as const;
			}

			const [reservation] = await database
				.select()
				.from(sessionProcessingAllowanceReservations)
				.where(eq(sessionProcessingAllowanceReservations.idempotencyKey, activation.idempotencyKey))
				.limit(1);
			if (reservation?.status === 'outcome_unknown' || reservation?.status === 'reconciled') {
				await markActivationAndStatusDeleted(database, command);
				return { status: 'provider_dispatch_started' } as const;
			}

			if (queueJob?.state === 'queued') {
				await database
					.update(sessionProcessingQueueJobs)
					.set({
						state: 'abandoned',
						leaseOwner: null,
						leaseExpiresAt: null,
						updatedAt: command.abandonedAt
					})
					.where(
						and(
							eq(sessionProcessingQueueJobs.jobId, command.jobId),
							eq(sessionProcessingQueueJobs.state, 'queued')
						)
					);
			}

			let reservationReleased = false;
			if (reservation?.status === 'active') {
				await database
					.update(sessionProcessingAllowanceReservations)
					.set({
						status: 'released',
						releaseReason: 'abandoned_before_provider_dispatch',
						releasedAt: command.abandonedAt,
						updatedAt: command.abandonedAt
					})
					.where(
						and(
							eq(sessionProcessingAllowanceReservations.id, reservation.id),
							eq(sessionProcessingAllowanceReservations.status, 'active')
						)
					);
				await database
					.update(sessionProcessingAllowanceAttempts)
					.set({ state: 'released', updatedAt: command.abandonedAt })
					.where(eq(sessionProcessingAllowanceAttempts.reservationId, reservation.id));
				reservationReleased = true;
			}

			await markActivationAndStatusDeleted(database, command);
			if (reservationReleased || reservation?.status === 'released') {
				return {
					status: 'released',
					idempotentReplay: !reservationReleased
				} as const;
			}
			return {
				status: 'nothing_to_release',
				idempotentReplay: activation.state === 'deleted'
			} as const;
		});
	}
}

async function markActivationAndStatusDeleted(
	database: Us001DrizzleDatabase,
	command: AbandonRetainedAudioProcessingCommand
): Promise<void> {
	await database
		.update(sessionProcessingActivationStates)
		.set({ state: 'deleted', nextAudioRenewalAt: null, updatedAt: command.abandonedAt })
		.where(
			and(
				eq(sessionProcessingActivationStates.campaignId, command.campaignId),
				eq(sessionProcessingActivationStates.sessionId, command.sessionId),
				eq(sessionProcessingActivationStates.jobId, command.jobId)
			)
		);
	await database
		.update(sessionProcessingJobs)
		.set({
			status: 'abandoned',
			currentStep: null,
			failedStep: null,
			failureClass: null,
			failureReason: null,
			abandonedStep: 'transcription',
			abandonedAt: command.abandonedAt,
			abandonedBy: command.abandonedBy,
			updatedAt: command.abandonedAt
		})
		.where(
			and(
				eq(sessionProcessingJobs.id, command.jobId),
				eq(sessionProcessingJobs.campaignId, command.campaignId),
				eq(sessionProcessingJobs.sessionId, command.sessionId)
			)
		);
}

async function loadSnapshot(
	database: Us001DrizzleDatabase,
	scope: ProcessingAllowanceScope
): Promise<ProcessingAllowanceLedgerSnapshot> {
	// A transaction owns one checked-out pg client; execute its reads sequentially.
	const [policyRecord] = await database
		.select()
		.from(sessionProcessingAllowancePolicies)
		.where(eq(sessionProcessingAllowancePolicies.currency, scope.currency))
		.limit(1);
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
	let authorizedOverride: ProcessingAllowanceLedgerSnapshot['authorizedOverride'];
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
		const overrideRecords = await database
			.select()
			.from(sessionProcessingOneAttemptOverrides)
			.where(
				and(
					eq(sessionProcessingOneAttemptOverrides.idempotencyKey, scope.idempotencyKey),
					eq(sessionProcessingOneAttemptOverrides.status, 'authorized')
				)
			)
			.limit(1);
		if (overrideRecords[0] !== undefined) {
			authorizedOverride = {
				operatorActorId: allowancePersonId(overrideRecords[0].actorPersonId),
				reason: overrideRecords[0].reason
			};
		}
	}

	return {
		...(policyRecord === undefined
			? {}
			: {
					policy: processingAllowancePolicy({
						rollingWindowSeconds: policyRecord.rollingWindowSeconds,
						userAudioLimitSeconds: processedAudioSeconds(policyRecord.userAudioLimitSeconds),
						deploymentCostLimitMinorUnits: moneyMinorUnits(
							policyRecord.deploymentCostLimitMinorUnits
						),
						currency: policyRecord.currency
					})
				}),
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
		existingUsage,
		...(authorizedOverride === undefined ? {} : { authorizedOverride })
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
			if (mutation.durableWork !== undefined) {
				await persistDurableRetainedAudioWork(database, mutation.reservation, mutation.durableWork);
			}
			if (mutation.activation !== undefined) {
				await persistActivation(database, mutation.activation);
			}
			if (mutation.consumeAuthorizedOverride !== undefined) {
				const [consumed] = await database
					.update(sessionProcessingOneAttemptOverrides)
					.set({ status: 'consumed', consumedAt: mutation.consumeAuthorizedOverride.consumedAt })
					.where(
						and(
							eq(
								sessionProcessingOneAttemptOverrides.idempotencyKey,
								mutation.consumeAuthorizedOverride.idempotencyKey
							),
							eq(sessionProcessingOneAttemptOverrides.status, 'authorized')
						)
					)
					.returning();
				if (consumed === undefined) {
					throw new Error('Authorized one-attempt override was not available for consumption.');
				}
				await database.insert(sessionProcessingSafetyAudit).values({
					auditId: `consume:${consumed.idempotencyKey}`,
					event: 'one_attempt_override_consumed',
					actorPersonId: consumed.actorPersonId,
					targetPersonId: consumed.personId,
					targetAttemptId: consumed.attemptId,
					reason: consumed.reason,
					currency: consumed.currency,
					previousCostLimitMinorUnits: null,
					nextCostLimitMinorUnits: null,
					occurredAt: mutation.consumeAuthorizedOverride.consumedAt
				});
			}
			return;
		case 'save_activation_outcome':
			await persistActivation(database, mutation.activation);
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

async function persistDurableRetainedAudioWork(
	database: Us001DrizzleDatabase,
	reservation: ProcessingAllowanceReservation,
	work: RetainedAudioProcessingWork
): Promise<void> {
	if (work.kind !== 'retained_audio_transcription') {
		return;
	}
	await database.insert(sessionProcessingJobs).values({
		id: reservation.jobId,
		campaignId: reservation.campaignId,
		sessionId: reservation.sessionId,
		status: 'transcribing',
		currentStep: 'transcription',
		failedStep: null,
		failureClass: null,
		failureReason: null,
		abandonedStep: null,
		abandonedAt: null,
		abandonedBy: null,
		createdAt: work.queuedAt,
		updatedAt: work.queuedAt
	});
	await database.insert(sessionProcessingQueueJobs).values({
		jobId: reservation.jobId,
		campaignId: reservation.campaignId,
		sessionId: reservation.sessionId,
		state: 'queued',
		rawAudioJson: JSON.stringify(work.rawAudio),
		vocabularyContextJson: JSON.stringify(work.vocabularyContext),
		transcriptJson: null,
		attemptCount: 0,
		maxAttempts: work.maxAttempts,
		availableAt: work.queuedAt,
		leaseOwner: null,
		leaseExpiresAt: null,
		lastFailureClass: null,
		lastFailureReason: null,
		createdAt: work.queuedAt,
		updatedAt: work.queuedAt,
		completedAt: null
	});
}

async function persistActivation(
	database: Us001DrizzleDatabase,
	activation: ProcessingActivationRecord
): Promise<void> {
	await database
		.insert(sessionProcessingActivationStates)
		.values({
			campaignId: activation.campaignId,
			sessionId: activation.sessionId,
			personId: activation.personId,
			jobId: activation.jobId,
			attemptId: activation.attemptId,
			idempotencyKey: activation.idempotencyKey,
			rawAudioReferenceId: activation.rawAudioReferenceId,
			state: activation.state,
			remainingAudioSeconds: activation.remainingAudioSeconds,
			nextAudioRenewalAt: activation.nextAudioRenewalAt,
			requestedAudioSeconds: activation.requestedAudioSeconds,
			requestedCostMinorUnits: activation.requestedCostMinorUnits,
			currency: activation.currency,
			updatedAt: activation.updatedAt
		})
		.onConflictDoUpdate({
			target: [
				sessionProcessingActivationStates.campaignId,
				sessionProcessingActivationStates.sessionId
			],
			set: {
				personId: activation.personId,
				jobId: activation.jobId,
				attemptId: activation.attemptId,
				idempotencyKey: activation.idempotencyKey,
				rawAudioReferenceId: activation.rawAudioReferenceId,
				state: activation.state,
				remainingAudioSeconds: activation.remainingAudioSeconds,
				nextAudioRenewalAt: activation.nextAudioRenewalAt,
				requestedAudioSeconds: activation.requestedAudioSeconds,
				requestedCostMinorUnits: activation.requestedCostMinorUnits,
				currency: activation.currency,
				updatedAt: activation.updatedAt
			}
		});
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
