import type { ClockPort } from './spi';
import {
	type AbandonRetainedAudioProcessingCommand,
	type AbandonRetainedAudioProcessingResult,
	currencyCode,
	inspectAllowance,
	instant,
	moneyMinorUnits,
	processedAudioSeconds,
	reservationMatchesCommand,
	usageMatchesCommand,
	type InspectProcessingAllowanceQuery,
	type ActivateRetainedAudioProcessingCommand,
	type ActivateRetainedAudioProcessingResult,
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
	type ReserveProcessingAllowanceResult,
	type RetainedAudioProcessingWork,
	type ProcessingActivationRecord,
	type InspectRetainedAudioProcessingActivationQuery,
	type RetainedAudioProcessingActivationView
} from './allowance';
import type {
	ProcessingActivationReaderPort,
	ProcessingAllowanceLedgerPort,
	RetainedAudioProcessingLifecyclePort
} from './allowance.spi';
import { InvalidSessionProcessingValueError } from './errors';

export interface ProcessingAllowanceServiceApi {
	abandonRetainedAudioProcessing(
		command: AbandonRetainedAudioProcessingCommand
	): Promise<AbandonRetainedAudioProcessingResult>;
	activateRetainedAudioProcessing(
		command: ActivateRetainedAudioProcessingCommand
	): Promise<ActivateRetainedAudioProcessingResult>;
	inspectRetainedAudioProcessingActivation(
		query: InspectRetainedAudioProcessingActivationQuery
	): Promise<RetainedAudioProcessingActivationView | null>;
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
	activationReader?: ProcessingActivationReaderPort;
	retainedAudioLifecycle?: RetainedAudioProcessingLifecyclePort;
	clock: ClockPort;
	policy: ProcessingAllowancePolicy;
}

export function createProcessingAllowanceServiceApi(
	dependencies: ProcessingAllowanceServiceDependencies
): ProcessingAllowanceServiceApi {
	return {
		abandonRetainedAudioProcessing: async (command) => abandon(dependencies, command),
		activateRetainedAudioProcessing: async (command) => activate(dependencies, command),
		inspectRetainedAudioProcessingActivation: async (query) =>
			inspectActivation(dependencies, query),
		inspectProcessingAllowance: async (query) => inspect(dependencies, query),
		reserveProcessingAllowance: async (command) => reserve(dependencies, command),
		reconcileProcessingAllowance: async (command) => reconcile(dependencies, command),
		releaseProcessingAllowance: async (command) => release(dependencies, command),
		markProcessingAllowanceOutcomeUnknown: async (command) => markUnknown(dependencies, command)
	};
}

async function inspectActivation(
	dependencies: ProcessingAllowanceServiceDependencies,
	query: InspectRetainedAudioProcessingActivationQuery
): Promise<RetainedAudioProcessingActivationView | null> {
	const activation =
		await dependencies.activationReader?.getRetainedAudioProcessingActivation(query);
	if (activation === undefined || activation === null) {
		return null;
	}

	return {
		status: activation.state,
		remainingAudioSeconds: Number(activation.remainingAudioSeconds),
		nextAudioRenewalAt: activation.nextAudioRenewalAt,
		retryAvailable:
			activation.state === 'user_allowance_unavailable' &&
			activation.nextAudioRenewalAt !== null &&
			activation.nextAudioRenewalAt <= dependencies.clock.now(),
		updatedAt: activation.updatedAt
	};
}

async function abandon(
	dependencies: ProcessingAllowanceServiceDependencies,
	command: AbandonRetainedAudioProcessingCommand
): Promise<AbandonRetainedAudioProcessingResult> {
	const normalizedCommand = {
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		jobId: command.jobId,
		abandonedAt: instant('abandonedAt', command.abandonedAt),
		abandonedBy: command.abandonedBy.trim()
	};
	if (normalizedCommand.abandonedBy.length === 0) {
		throw new InvalidSessionProcessingValueError('abandonedBy');
	}
	if (dependencies.retainedAudioLifecycle === undefined) {
		return { status: 'lifecycle_unavailable' };
	}
	return dependencies.retainedAudioLifecycle.abandonRetainedAudioProcessing(normalizedCommand);
}

interface ReserveActivationContext {
	durableWork: RetainedAudioProcessingWork;
	activationRecord(input: {
		state: ProcessingActivationRecord['state'];
		remainingAudioSeconds: ReturnType<typeof processedAudioSeconds>;
		nextAudioRenewalAt: string | null;
		updatedAt: string;
	}): ProcessingActivationRecord;
}

async function activate(
	dependencies: ProcessingAllowanceServiceDependencies,
	command: ActivateRetainedAudioProcessingCommand
): Promise<ActivateRetainedAudioProcessingResult> {
	if (command.rawAudio.durationSeconds === undefined) {
		throw new InvalidSessionProcessingValueError('rawAudio.durationSeconds');
	}
	const requestedAudioDurationSeconds = command.rawAudio.durationSeconds;
	if (!Number.isSafeInteger(command.maxAttempts) || command.maxAttempts <= 0) {
		throw new InvalidSessionProcessingValueError('maxAttempts');
	}
	const queuedAt = instant('queuedAt', command.queuedAt);
	const rawAudioReferenceId = command.rawAudio.referenceId.trim();
	if (rawAudioReferenceId.length === 0) {
		throw new InvalidSessionProcessingValueError('rawAudio.referenceId');
	}
	const activationContext: ReserveActivationContext = {
		durableWork: {
			kind: 'retained_audio_transcription',
			rawAudio: structuredClone(command.rawAudio),
			vocabularyContext: structuredClone(command.vocabularyContext),
			queuedAt,
			maxAttempts: command.maxAttempts
		},
		activationRecord: (input) => ({
			personId: command.personId,
			campaignId: command.campaignId,
			sessionId: command.sessionId,
			jobId: command.jobId,
			attemptId: command.attemptId,
			idempotencyKey: command.idempotencyKey,
			rawAudioReferenceId,
			requestedAudioSeconds: processedAudioSeconds(requestedAudioDurationSeconds),
			requestedCostMinorUnits: moneyMinorUnits(command.requestedCostMinorUnits),
			currency: currencyCode(command.currency),
			...input
		})
	};
	const result = await reserve(
		dependencies,
		{
			personId: command.personId,
			campaignId: command.campaignId,
			sessionId: command.sessionId,
			jobId: command.jobId,
			attemptId: command.attemptId,
			step: 'transcription',
			reservationId: command.reservationId,
			idempotencyKey: command.idempotencyKey,
			requestedAudioSeconds: processedAudioSeconds(command.rawAudio.durationSeconds),
			requestedCostMinorUnits: moneyMinorUnits(command.requestedCostMinorUnits),
			currency: currencyCode(command.currency),
			override: command.override
		},
		activationContext
	);

	if (result.status === 'reserved') {
		return {
			status: 'processing_started',
			jobId: command.jobId,
			idempotentReplay: result.idempotentReplay
		};
	}
	if (result.status === 'user_allowance_unavailable') {
		return {
			status: result.status,
			remainingAudioSeconds: result.remainingAudioSeconds,
			nextAudioRenewalAt: result.nextAudioRenewalAt
		};
	}
	if (result.status === 'deployment_ceiling_reached') {
		return { status: result.status };
	}
	return { status: 'activation_conflict' };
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
		policy: snapshot.policy ?? dependencies.policy,
		snapshot,
		query: normalizedQuery,
		now: dependencies.clock.now()
	});
}

async function reserve(
	dependencies: ProcessingAllowanceServiceDependencies,
	command: ReserveProcessingAllowanceCommand,
	activationContext?: ReserveActivationContext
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
			const currentPolicy = snapshot.policy ?? dependencies.policy;
			const effectiveCommand =
				normalizedCommand.override !== undefined
					? normalizedCommand
					: {
							...normalizedCommand,
							...(snapshot.existingReservation?.override === undefined &&
							snapshot.authorizedOverride === undefined
								? {}
								: {
										override: snapshot.existingReservation?.override ?? snapshot.authorizedOverride
									})
						};
			if (snapshot.existingUsage !== null) {
				return { kind: 'none', result: { status: 'attempt_already_closed' } };
			}

			if (snapshot.existingReservation !== null) {
				if (!reservationMatchesCommand(snapshot.existingReservation, effectiveCommand)) {
					return { kind: 'none', result: { status: 'idempotency_conflict' } };
				}
				if (snapshot.existingReservation.status !== 'active') {
					return { kind: 'none', result: { status: 'attempt_already_closed' } };
				}

				const availability = inspectAllowance({
					policy: currentPolicy,
					snapshot,
					query: {
						personId: normalizedCommand.personId,
						requestedAudioSeconds: processedAudioSeconds(0),
						requestedCostMinorUnits: moneyMinorUnits(0),
						currency: normalizedCommand.currency,
						override: effectiveCommand.override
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
				policy: currentPolicy,
				snapshot,
				query: effectiveCommand,
				now
			});
			if (availability.status !== 'available') {
				if (activationContext === undefined) {
					return { kind: 'none', result: availability };
				}
				return {
					kind: 'save_activation_outcome',
					activation: activationContext.activationRecord({
						state: availability.status,
						remainingAudioSeconds: availability.remainingAudioSeconds,
						nextAudioRenewalAt: availability.nextAudioRenewalAt,
						updatedAt: now
					}),
					result: availability
				};
			}

			const reservation = {
				...effectiveCommand,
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
			return {
				kind: 'save_reservation',
				reservation,
				...(normalizedCommand.override === undefined && snapshot.authorizedOverride !== undefined
					? {
							consumeAuthorizedOverride: {
								idempotencyKey: normalizedCommand.idempotencyKey,
								consumedAt: now
							}
						}
					: {}),
				...(activationContext === undefined
					? {}
					: {
							durableWork: activationContext.durableWork,
							activation: activationContext.activationRecord({
								state: 'processing_started',
								remainingAudioSeconds: availability.remainingAudioSeconds,
								nextAudioRenewalAt: availability.nextAudioRenewalAt,
								updatedAt: now
							})
						}),
				result
			};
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
