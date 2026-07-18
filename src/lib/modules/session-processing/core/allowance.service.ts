import type { ClockPort } from './spi';
import {
	currencyCode,
	inspectAllowance,
	instant,
	moneyMinorUnits,
	processedAudioSeconds,
	reservationMatchesCommand,
	usageMatchesCommand,
	type InspectProcessingAllowanceQuery,
	type MarkProcessingAllowanceOutcomeUnknownCommand,
	type MarkProcessingAllowanceOutcomeUnknownResult,
	type ProcessingAllowanceAvailability,
	type ProcessingAllowancePolicy,
	type ProcessingAllowanceReservedResult,
	type ReconcileProcessingAllowanceCommand,
	type ReconcileProcessingAllowanceResult,
	type ReleaseProcessingAllowanceCommand,
	type ReleaseProcessingAllowanceResult,
	type ReserveProcessingAllowanceCommand,
	type ReserveProcessingAllowanceResult
} from './allowance';
import type { ProcessingAllowanceLedgerPort } from './allowance.spi';
import { InvalidSessionProcessingValueError } from './errors';

export interface ProcessingAllowanceServiceApi {
	inspectProcessingAllowance(
		query: InspectProcessingAllowanceQuery
	): Promise<ProcessingAllowanceAvailability>;
	reserveProcessingAllowance(
		command: ReserveProcessingAllowanceCommand
	): Promise<ReserveProcessingAllowanceResult>;
	reconcileProcessingAllowance(
		command: ReconcileProcessingAllowanceCommand
	): Promise<ReconcileProcessingAllowanceResult>;
	releaseProcessingAllowance(
		command: ReleaseProcessingAllowanceCommand
	): Promise<ReleaseProcessingAllowanceResult>;
	markProcessingAllowanceOutcomeUnknown(
		command: MarkProcessingAllowanceOutcomeUnknownCommand
	): Promise<MarkProcessingAllowanceOutcomeUnknownResult>;
}

export interface ProcessingAllowanceServiceDependencies {
	ledger: ProcessingAllowanceLedgerPort;
	clock: ClockPort;
	policy: ProcessingAllowancePolicy;
}

export function createProcessingAllowanceServiceApi(
	dependencies: ProcessingAllowanceServiceDependencies
): ProcessingAllowanceServiceApi {
	return {
		inspectProcessingAllowance: async (query) => inspect(dependencies, query),
		reserveProcessingAllowance: async (command) => reserve(dependencies, command),
		reconcileProcessingAllowance: async (command) => reconcile(dependencies, command),
		releaseProcessingAllowance: async (command) => release(dependencies, command),
		markProcessingAllowanceOutcomeUnknown: async (command) => markUnknown(dependencies, command)
	};
}

async function inspect(
	dependencies: ProcessingAllowanceServiceDependencies,
	query: InspectProcessingAllowanceQuery
): Promise<ProcessingAllowanceAvailability> {
	const normalizedQuery = normalizeInspectQuery(query);
	const snapshot = await dependencies.ledger.inspectProcessingAllowance({
		personId: normalizedQuery.personId,
		currency: normalizedQuery.currency
	});

	return inspectAllowance({
		policy: dependencies.policy,
		snapshot,
		query: normalizedQuery,
		now: dependencies.clock.now()
	});
}

async function reserve(
	dependencies: ProcessingAllowanceServiceDependencies,
	command: ReserveProcessingAllowanceCommand
): Promise<ReserveProcessingAllowanceResult> {
	const normalizedCommand = normalizeReserveCommand(command, dependencies.policy);
	const now = instant('now', dependencies.clock.now());
	const result = await dependencies.ledger.transactProcessingAllowance(
		{
			personId: normalizedCommand.personId,
			currency: normalizedCommand.currency,
			idempotencyKey: normalizedCommand.idempotencyKey
		},
		(snapshot) => {
			if (snapshot.existingUsage !== null) {
				return { kind: 'none', result: { status: 'attempt_already_closed' } };
			}

			if (snapshot.existingReservation !== null) {
				if (!reservationMatchesCommand(snapshot.existingReservation, normalizedCommand)) {
					return { kind: 'none', result: { status: 'idempotency_conflict' } };
				}
				if (snapshot.existingReservation.status !== 'active') {
					return { kind: 'none', result: { status: 'attempt_already_closed' } };
				}

				const availability = inspectAllowance({
					policy: dependencies.policy,
					snapshot,
					query: {
						personId: normalizedCommand.personId,
						requestedAudioSeconds: processedAudioSeconds(0),
						requestedCostMinorUnits: moneyMinorUnits(0),
						currency: normalizedCommand.currency,
						override: normalizedCommand.override
					},
					now
				});
				const result: ProcessingAllowanceReservedResult = {
					status: 'reserved',
					reservation: snapshot.existingReservation,
					availability,
					idempotentReplay: true
				};
				return { kind: 'none', result };
			}

			const availability = inspectAllowance({
				policy: dependencies.policy,
				snapshot,
				query: normalizedCommand,
				now
			});
			if (availability.status !== 'available') {
				return { kind: 'none', result: availability };
			}

			const reservation = {
				...normalizedCommand,
				status: 'active' as const,
				createdAt: now,
				updatedAt: now
			};
			const result: ProcessingAllowanceReservedResult = {
				status: 'reserved',
				reservation,
				availability,
				idempotentReplay: false
			};
			return { kind: 'save_reservation', reservation, result };
		}
	);

	return result as ReserveProcessingAllowanceResult;
}

async function reconcile(
	dependencies: ProcessingAllowanceServiceDependencies,
	command: ReconcileProcessingAllowanceCommand
): Promise<ReconcileProcessingAllowanceResult> {
	const normalizedCommand = normalizeReconcileCommand(command, dependencies.policy);
	const result = await dependencies.ledger.transactProcessingAllowance(
		{
			personId: normalizedCommand.personId,
			currency: normalizedCommand.currency,
			idempotencyKey: normalizedCommand.idempotencyKey
		},
		(snapshot) => {
			if (snapshot.existingUsage !== null) {
				return {
					kind: 'none',
					result: usageMatchesCommand(snapshot.existingUsage, normalizedCommand)
						? {
								status: 'reconciled',
								usage: snapshot.existingUsage,
								idempotentReplay: true
							}
						: { status: 'idempotency_conflict' }
				};
			}

			const reservation = snapshot.existingReservation;
			if (reservation === null) {
				return { kind: 'none', result: { status: 'reservation_not_found' } };
			}
			if (reservation.personId !== normalizedCommand.personId) {
				return { kind: 'none', result: { status: 'idempotency_conflict' } };
			}
			if (reservation.status === 'released') {
				return { kind: 'none', result: { status: 'reservation_already_released' } };
			}
			if (reservation.status === 'reconciled') {
				return { kind: 'none', result: { status: 'idempotency_conflict' } };
			}
			if (reservation.step !== 'transcription' && normalizedCommand.processedAudioSeconds > 0) {
				throw new InvalidSessionProcessingValueError('processedAudioSeconds');
			}

			const usage = {
				usageId: normalizedCommand.usageId,
				personId: reservation.personId,
				campaignId: reservation.campaignId,
				sessionId: reservation.sessionId,
				jobId: reservation.jobId,
				attemptId: reservation.attemptId,
				step: reservation.step,
				idempotencyKey: reservation.idempotencyKey,
				outcome: normalizedCommand.outcome,
				processedAudioSeconds: normalizedCommand.processedAudioSeconds,
				costMinorUnits: normalizedCommand.costMinorUnits,
				currency: normalizedCommand.currency,
				occurredAt: normalizedCommand.occurredAt
			};
			const reconciledReservation = {
				...reservation,
				status: 'reconciled' as const,
				updatedAt: normalizedCommand.occurredAt
			};
			const reconciliationResult: ReconcileProcessingAllowanceResult = {
				status: 'reconciled',
				usage,
				idempotentReplay: false
			};
			return {
				kind: 'save_reconciliation',
				reservation: reconciledReservation,
				usage,
				result: reconciliationResult
			};
		}
	);

	return result as ReconcileProcessingAllowanceResult;
}

async function release(
	dependencies: ProcessingAllowanceServiceDependencies,
	command: ReleaseProcessingAllowanceCommand
): Promise<ReleaseProcessingAllowanceResult> {
	const releasedAt = instant('releasedAt', command.releasedAt);
	const result = await dependencies.ledger.transactProcessingAllowance(
		{
			personId: command.personId,
			currency: dependencies.policy.currency,
			idempotencyKey: command.idempotencyKey
		},
		(snapshot) => {
			const reservation = snapshot.existingReservation;
			if (reservation === null) {
				return { kind: 'none', result: { status: 'reservation_not_found' } };
			}
			if (reservation.personId !== command.personId) {
				return { kind: 'none', result: { status: 'idempotency_conflict' } };
			}
			if (snapshot.existingUsage !== null || reservation.status === 'reconciled') {
				return { kind: 'none', result: { status: 'reservation_already_reconciled' } };
			}
			if (reservation.status === 'outcome_unknown') {
				return { kind: 'none', result: { status: 'outcome_unknown_must_reconcile' } };
			}
			if (reservation.status === 'released') {
				return {
					kind: 'none',
					result:
						reservation.releaseReason === command.reason && reservation.releasedAt === releasedAt
							? { status: 'released', idempotentReplay: true }
							: { status: 'idempotency_conflict' }
				};
			}

			const releasedReservation = {
				...reservation,
				status: 'released' as const,
				releaseReason: command.reason,
				releasedAt,
				updatedAt: releasedAt
			};
			const releaseResult: ReleaseProcessingAllowanceResult = {
				status: 'released',
				idempotentReplay: false
			};
			return {
				kind: 'save_reservation_transition',
				reservation: releasedReservation,
				result: releaseResult
			};
		}
	);

	return result as ReleaseProcessingAllowanceResult;
}

async function markUnknown(
	dependencies: ProcessingAllowanceServiceDependencies,
	command: MarkProcessingAllowanceOutcomeUnknownCommand
): Promise<MarkProcessingAllowanceOutcomeUnknownResult> {
	const markedAt = instant('markedAt', command.markedAt);
	const result = await dependencies.ledger.transactProcessingAllowance(
		{
			personId: command.personId,
			currency: dependencies.policy.currency,
			idempotencyKey: command.idempotencyKey
		},
		(snapshot) => {
			const reservation = snapshot.existingReservation;
			if (reservation === null) {
				return { kind: 'none', result: { status: 'reservation_not_found' } };
			}
			if (reservation.personId !== command.personId) {
				return { kind: 'none', result: { status: 'idempotency_conflict' } };
			}
			if (reservation.status === 'outcome_unknown') {
				return {
					kind: 'none',
					result: { status: 'outcome_unknown', idempotentReplay: true }
				};
			}
			if (reservation.status !== 'active') {
				return { kind: 'none', result: { status: 'reservation_already_closed' } };
			}

			const unknownReservation = {
				...reservation,
				status: 'outcome_unknown' as const,
				unknownMarkedAt: markedAt,
				updatedAt: markedAt
			};
			const unknownResult: MarkProcessingAllowanceOutcomeUnknownResult = {
				status: 'outcome_unknown',
				idempotentReplay: false
			};
			return {
				kind: 'save_reservation_transition',
				reservation: unknownReservation,
				result: unknownResult
			};
		}
	);

	return result as MarkProcessingAllowanceOutcomeUnknownResult;
}

function normalizeInspectQuery(
	query: InspectProcessingAllowanceQuery
): InspectProcessingAllowanceQuery {
	return {
		...query,
		requestedAudioSeconds: processedAudioSeconds(query.requestedAudioSeconds),
		requestedCostMinorUnits: moneyMinorUnits(query.requestedCostMinorUnits),
		currency: currencyCode(query.currency)
	};
}

function normalizeReserveCommand(
	command: ReserveProcessingAllowanceCommand,
	policy: ProcessingAllowancePolicy
): ReserveProcessingAllowanceCommand {
	const currency = currencyCode(command.currency);
	if (currency !== policy.currency) {
		throw new InvalidSessionProcessingValueError('currency');
	}
	if (command.override !== undefined && command.override.reason.trim().length === 0) {
		throw new InvalidSessionProcessingValueError('override.reason');
	}
	if (command.step !== 'transcription' && command.requestedAudioSeconds > 0) {
		throw new InvalidSessionProcessingValueError('requestedAudioSeconds');
	}

	return {
		...command,
		requestedAudioSeconds: processedAudioSeconds(command.requestedAudioSeconds),
		requestedCostMinorUnits: moneyMinorUnits(command.requestedCostMinorUnits),
		currency,
		...(command.override === undefined
			? {}
			: { override: { ...command.override, reason: command.override.reason.trim() } })
	};
}

function normalizeReconcileCommand(
	command: ReconcileProcessingAllowanceCommand,
	policy: ProcessingAllowancePolicy
): ReconcileProcessingAllowanceCommand {
	const currency = currencyCode(command.currency);
	if (currency !== policy.currency) {
		throw new InvalidSessionProcessingValueError('currency');
	}

	return {
		...command,
		processedAudioSeconds: processedAudioSeconds(command.processedAudioSeconds),
		costMinorUnits: moneyMinorUnits(command.costMinorUnits),
		currency,
		occurredAt: instant('occurredAt', command.occurredAt)
	};
}
