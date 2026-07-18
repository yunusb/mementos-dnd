import { describe, expect, it } from 'vitest';

import {
	allowanceIdempotencyKey,
	allowancePersonId,
	moneyMinorUnits,
	processedAudioSeconds,
	processingAllowanceIdempotencyKey,
	processingAllowancePolicy,
	processingAllowanceReservationId,
	processingUsageId,
	type ProcessingAllowanceLedgerMutation,
	type ProcessingAllowanceLedgerSnapshot,
	type ProcessingAllowanceReservation,
	type ProcessingAllowanceScope,
	type ProcessingUsageEntry,
	type ReserveProcessingAllowanceCommand
} from './allowance';
import { createProcessingAllowanceServiceApi } from './allowance.service';
import type { ProcessingAllowanceLedgerPort } from './allowance.spi';
import {
	campaignId,
	campaignSessionId,
	processingAttemptId,
	processingJobId
} from './domain/value-objects';
import { InvalidSessionProcessingValueError } from './errors';

const now = '2026-07-18T12:00:00.000Z';
const rollingWindowSeconds = 30 * 24 * 60 * 60;

describe('Session Processing rolling allowance values', () => {
	it.each([
		() => processedAudioSeconds(-1),
		() => processedAudioSeconds(0.5),
		() => processedAudioSeconds(Number.POSITIVE_INFINITY),
		() => moneyMinorUnits(-1),
		() => moneyMinorUnits(1.25)
	])('rejects non-integer or negative authoritative units', (createInvalidValue) => {
		expect(createInvalidValue).toThrow(InvalidSessionProcessingValueError);
	});

	it('keeps exact operational limits outside the domain defaults', () => {
		const policy = processingAllowancePolicy({
			rollingWindowSeconds,
			userAudioLimitSeconds: processedAudioSeconds(3_600),
			deploymentCostLimitMinorUnits: moneyMinorUnits(10_000),
			currency: 'EUR'
		});

		expect(policy).toStrictEqual({
			rollingWindowSeconds,
			userAudioLimitSeconds: 3_600,
			deploymentCostLimitMinorUnits: 10_000,
			currency: 'EUR'
		});
	});

	it('derives attempt idempotency from job, step, and attempt identity', () => {
		expect(
			processingAllowanceIdempotencyKey({
				jobId: processingJobId('processing-job-001'),
				step: 'transcription',
				attemptId: processingAttemptId('attempt-001')
			})
		).toBe('processing-job-001:transcription:attempt-001');
	});
});

describe('Session Processing rolling allowance policy', () => {
	it('excludes usage at the exact rolling boundary and reports the next included expiry', async () => {
		const ledger = new FakeProcessingAllowanceLedger();
		ledger.seedUsage(
			usageEntry({
				usageId: processingUsageId('usage-boundary'),
				processedAudioSeconds: processedAudioSeconds(2_000),
				occurredAt: '2026-06-18T12:00:00.000Z'
			})
		);
		ledger.seedUsage(
			usageEntry({
				usageId: processingUsageId('usage-inside-window'),
				campaignId: campaignId('campaign-other'),
				processedAudioSeconds: processedAudioSeconds(3_000),
				occurredAt: '2026-06-18T12:00:00.001Z'
			})
		);
		const service = allowanceService(ledger);

		const result = await service.inspectProcessingAllowance({
			personId: allowancePersonId('person-member'),
			requestedAudioSeconds: processedAudioSeconds(700),
			requestedCostMinorUnits: moneyMinorUnits(100),
			currency: 'EUR'
		});

		expect(result).toStrictEqual({
			status: 'user_allowance_unavailable',
			rollingWindowStartsAt: '2026-06-18T12:00:00.000Z',
			remainingAudioSeconds: 600,
			remainingDeploymentCostMinorUnits: 10_000,
			nextAudioRenewalAt: '2026-07-18T12:00:00.001Z',
			overrideApplied: false
		});
	});

	it('counts active and unknown reservations but ignores released reservations', async () => {
		const ledger = new FakeProcessingAllowanceLedger();
		ledger.seedReservation(reservation({ requestedAudioSeconds: processedAudioSeconds(1_500) }));
		ledger.seedReservation(
			reservation({
				reservationId: processingAllowanceReservationId('reservation-unknown'),
				idempotencyKey: allowanceIdempotencyKey('job:transcription:unknown'),
				attemptId: processingAttemptId('attempt-unknown'),
				requestedAudioSeconds: processedAudioSeconds(1_500),
				status: 'outcome_unknown'
			})
		);
		ledger.seedReservation(
			reservation({
				reservationId: processingAllowanceReservationId('reservation-released'),
				idempotencyKey: allowanceIdempotencyKey('job:transcription:released'),
				attemptId: processingAttemptId('attempt-released'),
				requestedAudioSeconds: processedAudioSeconds(2_000),
				status: 'released'
			})
		);
		const service = allowanceService(ledger);

		const result = await service.inspectProcessingAllowance({
			personId: allowancePersonId('person-member'),
			requestedAudioSeconds: processedAudioSeconds(700),
			requestedCostMinorUnits: moneyMinorUnits(0),
			currency: 'EUR'
		});

		expect(result).toMatchObject({
			status: 'user_allowance_unavailable',
			remainingAudioSeconds: 600,
			nextAudioRenewalAt: null
		});
	});

	it('applies one-attempt override only to user audio and never to the deployment ceiling', async () => {
		const ledger = new FakeProcessingAllowanceLedger();
		ledger.seedUsage(
			usageEntry({
				usageId: processingUsageId('usage-prior'),
				idempotencyKey: allowanceIdempotencyKey('job:transcription:prior'),
				attemptId: processingAttemptId('attempt-prior'),
				processedAudioSeconds: processedAudioSeconds(3_500),
				costMinorUnits: moneyMinorUnits(0),
				occurredAt: '2026-07-17T12:00:00.000Z'
			})
		);
		ledger.seedUsage(
			usageEntry({
				usageId: processingUsageId('usage-other-person'),
				personId: allowancePersonId('person-other'),
				idempotencyKey: allowanceIdempotencyKey('job:campaign-log:other-person'),
				attemptId: processingAttemptId('attempt-other-person'),
				step: 'campaign_log_generation',
				processedAudioSeconds: processedAudioSeconds(0),
				costMinorUnits: moneyMinorUnits(9_800),
				occurredAt: '2026-07-17T13:00:00.000Z'
			})
		);
		const service = allowanceService(ledger);

		const overridden = await service.reserveProcessingAllowance(
			reserveCommand({
				requestedAudioSeconds: processedAudioSeconds(1_000),
				requestedCostMinorUnits: moneyMinorUnits(100),
				override: {
					operatorActorId: allowancePersonId('person-operator'),
					reason: 'Approved one-attempt recovery.'
				}
			})
		);
		const ceilingBlocked = await service.reserveProcessingAllowance(
			reserveCommand({
				reservationId: processingAllowanceReservationId('reservation-002'),
				idempotencyKey: allowanceIdempotencyKey('job:transcription:attempt-002'),
				attemptId: processingAttemptId('attempt-002'),
				requestedAudioSeconds: processedAudioSeconds(1_000),
				requestedCostMinorUnits: moneyMinorUnits(101),
				override: {
					operatorActorId: allowancePersonId('person-operator'),
					reason: 'The ceiling still wins.'
				}
			})
		);

		expect(overridden).toMatchObject({
			status: 'reserved',
			idempotentReplay: false,
			availability: { overrideApplied: true, remainingAudioSeconds: 0 }
		});
		expect(ceilingBlocked).toMatchObject({
			status: 'deployment_ceiling_reached',
			overrideApplied: true,
			remainingDeploymentCostMinorUnits: 100
		});
	});

	it('atomically allows at most one concurrent reservation when only one fits', async () => {
		const ledger = new FakeProcessingAllowanceLedger();
		const service = allowanceService(ledger);
		const first = reserveCommand({ requestedAudioSeconds: processedAudioSeconds(2_400) });
		const second = reserveCommand({
			reservationId: processingAllowanceReservationId('reservation-002'),
			idempotencyKey: allowanceIdempotencyKey('job:transcription:attempt-002'),
			attemptId: processingAttemptId('attempt-002'),
			requestedAudioSeconds: processedAudioSeconds(2_400)
		});

		const results = await Promise.all([
			service.reserveProcessingAllowance(first),
			service.reserveProcessingAllowance(second)
		]);

		expect(results.map((result) => result.status).toSorted()).toStrictEqual([
			'reserved',
			'user_allowance_unavailable'
		]);
		expect(ledger.activeReservations()).toHaveLength(1);
	});

	it('replays an identical reservation and rejects a changed command with the same key', async () => {
		const ledger = new FakeProcessingAllowanceLedger();
		const service = allowanceService(ledger);
		const command = reserveCommand();

		const first = await service.reserveProcessingAllowance(command);
		const replay = await service.reserveProcessingAllowance(command);
		const conflict = await service.reserveProcessingAllowance({
			...command,
			requestedAudioSeconds: processedAudioSeconds(1_201)
		});

		expect(first).toMatchObject({ status: 'reserved', idempotentReplay: false });
		expect(replay).toMatchObject({ status: 'reserved', idempotentReplay: true });
		expect(conflict).toStrictEqual({ status: 'idempotency_conflict' });
		expect(ledger.activeReservations()).toHaveLength(1);
	});
});

describe('Session Processing allowance reconciliation', () => {
	it('counts failed audio-bearing attempts and paid retries exactly once each', async () => {
		const ledger = new FakeProcessingAllowanceLedger();
		const service = allowanceService(ledger);
		const first = reserveCommand();
		const retry = reserveCommand({
			reservationId: processingAllowanceReservationId('reservation-retry'),
			idempotencyKey: allowanceIdempotencyKey('job:transcription:retry-002'),
			attemptId: processingAttemptId('attempt-retry-002')
		});

		await service.reserveProcessingAllowance(first);
		const firstReconciliation = await service.reconcileProcessingAllowance({
			personId: first.personId,
			idempotencyKey: first.idempotencyKey,
			outcome: 'failed',
			usageId: processingUsageId('usage-failed'),
			processedAudioSeconds: processedAudioSeconds(900),
			costMinorUnits: moneyMinorUnits(250),
			currency: 'EUR',
			occurredAt: now
		});
		const replay = await service.reconcileProcessingAllowance({
			personId: first.personId,
			idempotencyKey: first.idempotencyKey,
			outcome: 'failed',
			usageId: processingUsageId('usage-failed'),
			processedAudioSeconds: processedAudioSeconds(900),
			costMinorUnits: moneyMinorUnits(250),
			currency: 'EUR',
			occurredAt: now
		});
		await service.reserveProcessingAllowance(retry);
		await service.reconcileProcessingAllowance({
			personId: retry.personId,
			idempotencyKey: retry.idempotencyKey,
			outcome: 'succeeded',
			usageId: processingUsageId('usage-retry'),
			processedAudioSeconds: processedAudioSeconds(1_000),
			costMinorUnits: moneyMinorUnits(300),
			currency: 'EUR',
			occurredAt: now
		});

		expect(firstReconciliation).toMatchObject({
			status: 'reconciled',
			idempotentReplay: false,
			usage: { outcome: 'failed', processedAudioSeconds: 900 }
		});
		expect(replay).toMatchObject({ status: 'reconciled', idempotentReplay: true });
		expect(ledger.usageEntries()).toHaveLength(2);
		expect(
			ledger.usageEntries().reduce((total, usage) => total + usage.processedAudioSeconds, 0)
		).toBe(1_900);
	});

	it('records non-audio cost against deployment money without consuming user audio', async () => {
		const ledger = new FakeProcessingAllowanceLedger();
		const service = allowanceService(ledger);
		const command = reserveCommand({
			step: 'campaign_log_generation',
			requestedAudioSeconds: processedAudioSeconds(0),
			requestedCostMinorUnits: moneyMinorUnits(400)
		});
		await service.reserveProcessingAllowance(command);

		await service.reconcileProcessingAllowance({
			personId: command.personId,
			idempotencyKey: command.idempotencyKey,
			outcome: 'failed',
			usageId: processingUsageId('usage-campaign-log'),
			processedAudioSeconds: processedAudioSeconds(0),
			costMinorUnits: moneyMinorUnits(350),
			currency: 'EUR',
			occurredAt: now
		});
		const view = await service.inspectProcessingAllowance({
			personId: command.personId,
			requestedAudioSeconds: processedAudioSeconds(3_600),
			requestedCostMinorUnits: moneyMinorUnits(9_651),
			currency: 'EUR'
		});

		expect(view).toMatchObject({
			status: 'deployment_ceiling_reached',
			remainingAudioSeconds: 3_600,
			remainingDeploymentCostMinorUnits: 9_650
		});
	});

	it('rejects audio units on a non-audio campaign-log reservation', async () => {
		const ledger = new FakeProcessingAllowanceLedger();
		const service = allowanceService(ledger);

		await expect(
			service.reserveProcessingAllowance(
				reserveCommand({
					step: 'campaign_log_generation',
					requestedAudioSeconds: processedAudioSeconds(1)
				})
			)
		).rejects.toThrow(InvalidSessionProcessingValueError);
		expect(ledger.activeReservations()).toHaveLength(0);
	});

	it('releases known non-execution idempotently before dispatch', async () => {
		const ledger = new FakeProcessingAllowanceLedger();
		const service = allowanceService(ledger);
		const command = reserveCommand();
		await service.reserveProcessingAllowance(command);

		const released = await service.releaseProcessingAllowance({
			personId: command.personId,
			idempotencyKey: command.idempotencyKey,
			reason: 'abandoned_before_provider_dispatch',
			releasedAt: now
		});
		const replay = await service.releaseProcessingAllowance({
			personId: command.personId,
			idempotencyKey: command.idempotencyKey,
			reason: 'abandoned_before_provider_dispatch',
			releasedAt: now
		});

		expect(released).toStrictEqual({ status: 'released', idempotentReplay: false });
		expect(replay).toStrictEqual({ status: 'released', idempotentReplay: true });
		expect(ledger.activeReservations()).toHaveLength(0);
	});

	it('holds an unknown provider outcome and refuses silent release until reconciliation', async () => {
		const ledger = new FakeProcessingAllowanceLedger();
		const service = allowanceService(ledger);
		const command = reserveCommand();
		await service.reserveProcessingAllowance(command);

		const unknown = await service.markProcessingAllowanceOutcomeUnknown({
			personId: command.personId,
			idempotencyKey: command.idempotencyKey,
			markedAt: now
		});
		const release = await service.releaseProcessingAllowance({
			personId: command.personId,
			idempotencyKey: command.idempotencyKey,
			reason: 'known_provider_non_execution',
			releasedAt: now
		});
		const reconciled = await service.reconcileProcessingAllowance({
			personId: command.personId,
			idempotencyKey: command.idempotencyKey,
			outcome: 'failed',
			usageId: processingUsageId('usage-after-unknown'),
			processedAudioSeconds: processedAudioSeconds(800),
			costMinorUnits: moneyMinorUnits(200),
			currency: 'EUR',
			occurredAt: now
		});

		expect(unknown).toStrictEqual({ status: 'outcome_unknown', idempotentReplay: false });
		expect(release).toStrictEqual({ status: 'outcome_unknown_must_reconcile' });
		expect(reconciled).toMatchObject({ status: 'reconciled', idempotentReplay: false });
		expect(ledger.activeReservations()).toHaveLength(0);
	});

	it('rejects an unknown-outcome transition from a mismatched person scope', async () => {
		const ledger = new FakeProcessingAllowanceLedger();
		const service = allowanceService(ledger);
		const command = reserveCommand();
		await service.reserveProcessingAllowance(command);

		const result = await service.markProcessingAllowanceOutcomeUnknown({
			personId: allowancePersonId('person-other'),
			idempotencyKey: command.idempotencyKey,
			markedAt: now
		});

		expect(result).toStrictEqual({ status: 'idempotency_conflict' });
		expect(ledger.activeReservations()).toMatchObject([{ status: 'active' }]);
	});

	it('returns an aggregate redacted view without campaign, session, provider, or content fields', async () => {
		const ledger = new FakeProcessingAllowanceLedger();
		const service = allowanceService(ledger);
		const view = await service.inspectProcessingAllowance({
			personId: allowancePersonId('person-member'),
			requestedAudioSeconds: processedAudioSeconds(60),
			requestedCostMinorUnits: moneyMinorUnits(10),
			currency: 'EUR'
		});
		const serialized = JSON.stringify(view);

		expect(serialized).not.toContain('campaign-');
		expect(serialized).not.toContain('session-');
		expect(serialized).not.toContain('provider');
		expect(serialized).not.toContain('transcript');
		expect(serialized).not.toContain('rawAudio');
	});
});

function allowanceService(ledger: ProcessingAllowanceLedgerPort) {
	return createProcessingAllowanceServiceApi({
		ledger,
		clock: { now: () => now },
		policy: processingAllowancePolicy({
			rollingWindowSeconds,
			userAudioLimitSeconds: processedAudioSeconds(3_600),
			deploymentCostLimitMinorUnits: moneyMinorUnits(10_000),
			currency: 'EUR'
		})
	});
}

function reserveCommand(
	overrides: Partial<ReserveProcessingAllowanceCommand> = {}
): ReserveProcessingAllowanceCommand {
	return {
		personId: allowancePersonId('person-member'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		jobId: processingJobId('processing-job-001'),
		attemptId: processingAttemptId('attempt-001'),
		step: 'transcription',
		reservationId: processingAllowanceReservationId('reservation-001'),
		idempotencyKey: allowanceIdempotencyKey('job:transcription:attempt-001'),
		requestedAudioSeconds: processedAudioSeconds(1_200),
		requestedCostMinorUnits: moneyMinorUnits(300),
		currency: 'EUR',
		...overrides
	};
}

function reservation(
	overrides: Partial<ProcessingAllowanceReservation> = {}
): ProcessingAllowanceReservation {
	const command = reserveCommand();
	return {
		...command,
		status: 'active',
		createdAt: now,
		updatedAt: now,
		...overrides
	};
}

function usageEntry(overrides: Partial<ProcessingUsageEntry> = {}): ProcessingUsageEntry {
	const command = reserveCommand();
	return {
		usageId: processingUsageId('usage-001'),
		personId: command.personId,
		campaignId: command.campaignId,
		sessionId: command.sessionId,
		jobId: command.jobId,
		attemptId: command.attemptId,
		step: command.step,
		idempotencyKey: command.idempotencyKey,
		outcome: 'succeeded',
		processedAudioSeconds: processedAudioSeconds(0),
		costMinorUnits: moneyMinorUnits(0),
		currency: 'EUR',
		occurredAt: now,
		...overrides
	};
}

class FakeProcessingAllowanceLedger implements ProcessingAllowanceLedgerPort {
	private readonly reservations = new Map<string, ProcessingAllowanceReservation>();
	private readonly usages = new Map<string, ProcessingUsageEntry>();
	private transactionTail: Promise<void> = Promise.resolve();

	seedReservation(value: ProcessingAllowanceReservation): void {
		this.reservations.set(String(value.idempotencyKey), structuredClone(value));
	}

	seedUsage(value: ProcessingUsageEntry): void {
		this.usages.set(String(value.idempotencyKey), structuredClone(value));
	}

	activeReservations(): readonly ProcessingAllowanceReservation[] {
		return [...this.reservations.values()].filter(
			(candidate) => candidate.status === 'active' || candidate.status === 'outcome_unknown'
		);
	}

	usageEntries(): readonly ProcessingUsageEntry[] {
		return [...this.usages.values()];
	}

	async inspectProcessingAllowance(scope: ProcessingAllowanceScope) {
		return this.snapshot(scope);
	}

	async transactProcessingAllowance(
		scope: ProcessingAllowanceScope,
		decide: (snapshot: ProcessingAllowanceLedgerSnapshot) => ProcessingAllowanceLedgerMutation
	) {
		return this.serialized(async () => {
			const mutation = decide(this.snapshot(scope));
			this.apply(mutation);
			return mutation.result;
		});
	}

	private snapshot(scope: ProcessingAllowanceScope): ProcessingAllowanceLedgerSnapshot {
		const reservations = [...this.reservations.values()];
		const usages = [...this.usages.values()];
		return {
			userAudioUsage: usages
				.filter(
					(entry) =>
						entry.personId === scope.personId &&
						entry.currency === scope.currency &&
						entry.processedAudioSeconds > 0
				)
				.map((entry) => ({
					processedAudioSeconds: entry.processedAudioSeconds,
					occurredAt: entry.occurredAt
				})),
			activeUserReservedAudioSeconds: processedAudioSeconds(
				reservations
					.filter(
						(entry) =>
							entry.personId === scope.personId &&
							entry.currency === scope.currency &&
							(entry.status === 'active' || entry.status === 'outcome_unknown')
					)
					.reduce((total, entry) => total + entry.requestedAudioSeconds, 0)
			),
			deploymentCostMinorUnits: moneyMinorUnits(
				usages
					.filter((entry) => entry.currency === scope.currency)
					.reduce((total, entry) => total + entry.costMinorUnits, 0)
			),
			activeDeploymentReservedCostMinorUnits: moneyMinorUnits(
				reservations
					.filter(
						(entry) =>
							entry.currency === scope.currency &&
							(entry.status === 'active' || entry.status === 'outcome_unknown')
					)
					.reduce((total, entry) => total + entry.requestedCostMinorUnits, 0)
			),
			existingReservation:
				scope.idempotencyKey === undefined
					? null
					: (structuredClone(this.reservations.get(String(scope.idempotencyKey))) ?? null),
			existingUsage:
				scope.idempotencyKey === undefined
					? null
					: (structuredClone(this.usages.get(String(scope.idempotencyKey))) ?? null)
		};
	}

	private apply(mutation: ProcessingAllowanceLedgerMutation): void {
		switch (mutation.kind) {
			case 'none':
				return;
			case 'save_activation_outcome':
				return;
			case 'save_reservation':
			case 'save_reservation_transition':
				this.reservations.set(
					String(mutation.reservation.idempotencyKey),
					structuredClone(mutation.reservation)
				);
				return;
			case 'save_reconciliation':
				this.reservations.set(
					String(mutation.reservation.idempotencyKey),
					structuredClone(mutation.reservation)
				);
				this.usages.set(String(mutation.usage.idempotencyKey), structuredClone(mutation.usage));
		}
	}

	private async serialized<T>(operation: () => Promise<T> | T): Promise<T> {
		let release: () => void = () => undefined;
		const previous = this.transactionTail;
		this.transactionTail = new Promise<void>((resolve) => {
			release = resolve;
		});
		await previous;
		try {
			return await operation();
		} finally {
			release();
		}
	}
}
