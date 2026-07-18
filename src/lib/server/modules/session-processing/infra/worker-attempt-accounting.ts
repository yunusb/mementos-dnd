import { and, eq, inArray, isNull, or } from 'drizzle-orm';

import {
	allowancePersonId,
	moneyMinorUnits,
	processedAudioSeconds,
	processingAllowanceIdempotencyKey,
	processingAllowanceReservationId,
	processingUsageId,
	type ProcessingAllowancePolicy,
	type ProcessingAllowanceServiceApi
} from '$lib/modules/session-processing/core/api';
import {
	processingAttemptId,
	type ProcessingAttemptId,
	type ProcessingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import type { ProcessingStep } from '$lib/modules/session-processing/core/domain/entities';
import type {
	ClockPort,
	ProcessingAttemptAccountingOutcome,
	ProcessingAttemptAccountingPort,
	ProcessingAttemptAccountingPreparationResult,
	ProcessingAttemptAccountingRecoveryResult,
	ProcessingAttemptAccountingSettlementResult,
	ProcessingQueueClaim
} from '$lib/modules/session-processing/core/spi';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import {
	sessionProcessingActivationStates,
	sessionProcessingAllowanceAttempts,
	sessionProcessingAllowanceReservations,
	sessionProcessingAudioChunkAttempts,
	sessionProcessingCampaignLogGenerationAttempts
} from './schema';

export interface DrizzleWorkerProcessingAttemptAccountingOptions {
	db: Us001DrizzleDatabase;
	allowance: ProcessingAllowanceServiceApi;
	policy: ProcessingAllowancePolicy;
	clock: ClockPort;
	transcriptionReservationCostMinorUnits: number;
	campaignLogReservationCostMinorUnits: number;
}

type AllowanceAttemptRecord = typeof sessionProcessingAllowanceAttempts.$inferSelect;
type AllowanceReservationRecord = typeof sessionProcessingAllowanceReservations.$inferSelect;

interface MappedAttempt {
	attempt: AllowanceAttemptRecord;
	reservation: AllowanceReservationRecord;
}

interface ProviderUsageObservation {
	status: 'observed';
	outcome: 'succeeded' | 'failed';
	processedAudioSeconds: number;
	costMinorUnits: number;
	currency: string;
	occurredAt: string;
}

interface ProviderAttemptRecord {
	status: 'planned' | 'processing' | 'completed' | 'failed' | 'abandoned';
	providerCorrelationId: string | null;
	failureClass: string | null;
	audioDurationMillis: number | null;
	estimatedCostMinorUnits: number | null;
	costCurrency: string | null;
	startedAt: string;
	finishedAt: string | null;
}

type ProviderAttemptObservation =
	| ProviderUsageObservation
	| { status: 'known_non_execution' }
	| { status: 'outcome_unknown' };

const knownNonExecutionFailureClasses = new Set([
	'provider_unavailable',
	'audio_duration_required',
	'audio_minute_cap_exceeded',
	'spend_cap_exceeded',
	'audio_chunker_unavailable',
	'audio_chunk_workspace_unavailable',
	'summary_input_required',
	'summary_spend_cap_exceeded'
]);

export class DrizzleWorkerProcessingAttemptAccounting implements ProcessingAttemptAccountingPort {
	constructor(private readonly options: DrizzleWorkerProcessingAttemptAccountingOptions) {}

	async abandonProcessingAttempts(input: { claim: ProcessingQueueClaim }): Promise<void> {
		if ((await this.activationFor(input.claim.jobId)) === undefined) {
			return;
		}

		for (const step of ['transcription', 'campaign_log_generation'] as const) {
			for (const prior of await this.openAttempts(input.claim.jobId, step)) {
				if (prior.attempt.providerAttemptKey === null) {
					const released = await this.releaseUnmappedAttempt(prior);
					if (!released) {
						const raced = await this.attemptById(prior.attempt.attemptId);
						if (raced !== undefined && raced.attempt.providerAttemptKey !== null) {
							await this.settleMappedAttempt(raced, undefined);
						}
					}
					continue;
				}
				await this.settleMappedAttempt(prior, undefined);
			}
		}
	}

	async recoverProcessingAttempts(input: {
		claim: ProcessingQueueClaim;
		step: ProcessingStep;
	}): Promise<ProcessingAttemptAccountingRecoveryResult> {
		if ((await this.activationFor(input.claim.jobId)) === undefined) {
			return { status: 'not_applicable' };
		}

		const priorAttempts = await this.openAttempts(input.claim.jobId, input.step);
		for (const prior of priorAttempts) {
			const recovered = await this.settleMappedAttempt(prior, undefined);
			if (recovered.status === 'outcome_unknown') {
				return { status: 'outcome_unknown' };
			}
		}
		return { status: 'recovered' };
	}

	async prepareProcessingAttempt(input: {
		claim: ProcessingQueueClaim;
		step: ProcessingStep;
	}): Promise<ProcessingAttemptAccountingPreparationResult> {
		const activation = await this.activationFor(input.claim.jobId);
		if (activation === undefined) {
			return { status: 'not_applicable' };
		}

		const priorAttempts = await this.openAttempts(input.claim.jobId, input.step);
		for (const prior of priorAttempts) {
			if (prior.attempt.providerAttemptKey === null) {
				const attached = await this.attachProviderAttempt(
					prior.attempt.attemptId,
					input.step,
					String(input.claim.attemptId)
				);
				return attached ? { status: 'ready' } : { status: 'accounting_conflict' };
			}
			if (prior.attempt.providerAttemptKey === String(input.claim.attemptId)) {
				return prior.attempt.state === 'outcome_unknown'
					? { status: 'outcome_unknown' }
					: { status: 'ready' };
			}

			const recovered = await this.settleMappedAttempt(prior, undefined);
			if (recovered.status === 'outcome_unknown') {
				return { status: 'outcome_unknown' };
			}
		}

		const attemptId = processingAttemptId(
			`${String(input.claim.attemptId)}-${input.step.replaceAll('_', '-')}`
		);
		const idempotencyKey = processingAllowanceIdempotencyKey({
			jobId: input.claim.jobId,
			step: input.step,
			attemptId
		});
		const reservation = await this.options.allowance.reserveProcessingAllowance({
			personId: allowancePersonId(activation.personId),
			campaignId: input.claim.campaignId,
			sessionId: input.claim.sessionId,
			jobId: input.claim.jobId,
			attemptId,
			step: input.step,
			reservationId: processingAllowanceReservationId(
				`processing-reservation-${String(attemptId)}`
			),
			idempotencyKey,
			requestedAudioSeconds: processedAudioSeconds(
				input.step === 'transcription' ? requiredAudioSeconds(input.claim) : 0
			),
			requestedCostMinorUnits: moneyMinorUnits(
				input.step === 'transcription'
					? this.options.transcriptionReservationCostMinorUnits
					: this.options.campaignLogReservationCostMinorUnits
			),
			currency: this.options.policy.currency
		});

		if (reservation.status === 'user_allowance_unavailable') {
			return { status: reservation.status };
		}
		if (reservation.status === 'deployment_ceiling_reached') {
			return { status: reservation.status };
		}
		if (reservation.status !== 'reserved') {
			return { status: 'accounting_conflict' };
		}

		return (await this.attachProviderAttempt(
			String(attemptId),
			input.step,
			String(input.claim.attemptId)
		))
			? { status: 'ready' }
			: { status: 'accounting_conflict' };
	}

	async settleProcessingAttempt(input: {
		claim: ProcessingQueueClaim;
		step: ProcessingStep;
		outcome: ProcessingAttemptAccountingOutcome;
		failureClass?: string;
	}): Promise<ProcessingAttemptAccountingSettlementResult> {
		const mapped = await this.mappedAttempt(input.claim, input.step);
		if (mapped === undefined) {
			return { status: 'outcome_unknown', idempotentReplay: false };
		}
		return this.settleMappedAttempt(mapped, {
			outcome: input.outcome,
			failureClass: input.failureClass
		});
	}

	private async settleMappedAttempt(
		mapped: MappedAttempt,
		explicit: { outcome: ProcessingAttemptAccountingOutcome; failureClass?: string } | undefined
	): Promise<ProcessingAttemptAccountingSettlementResult> {
		const observation = await this.observeProviderAttempt(mapped, explicit);
		const personId = allowancePersonId(mapped.reservation.personId);
		const idempotencyKey = processingAllowanceIdempotencyKey({
			jobId: mapped.reservation.jobId as ProcessingJobId,
			step: mapped.reservation.step,
			attemptId: mapped.reservation.attemptId as ProcessingAttemptId
		});

		if (observation.status === 'known_non_execution') {
			const released = await this.options.allowance.releaseProcessingAllowance({
				personId,
				idempotencyKey,
				reason: 'known_provider_non_execution',
				releasedAt: mapped.attempt.providerDispatchStartedAt ?? mapped.reservation.updatedAt
			});
			return released.status === 'released'
				? { status: 'released', idempotentReplay: released.idempotentReplay }
				: { status: 'outcome_unknown', idempotentReplay: false };
		}

		if (observation.status === 'outcome_unknown') {
			const unknown = await this.options.allowance.markProcessingAllowanceOutcomeUnknown({
				personId,
				idempotencyKey,
				markedAt: this.options.clock.now()
			});
			return unknown.status === 'outcome_unknown'
				? { status: 'outcome_unknown', idempotentReplay: unknown.idempotentReplay }
				: { status: 'outcome_unknown', idempotentReplay: false };
		}

		const reconciled = await this.options.allowance.reconcileProcessingAllowance({
			personId,
			idempotencyKey,
			usageId: processingUsageId(`processing-usage-${mapped.attempt.attemptId}`),
			outcome: observation.outcome,
			processedAudioSeconds: processedAudioSeconds(observation.processedAudioSeconds),
			costMinorUnits: moneyMinorUnits(observation.costMinorUnits),
			currency: observation.currency,
			occurredAt: observation.occurredAt
		});
		return reconciled.status === 'reconciled'
			? { status: 'reconciled', idempotentReplay: reconciled.idempotentReplay }
			: { status: 'outcome_unknown', idempotentReplay: false };
	}

	private async releaseUnmappedAttempt(mapped: MappedAttempt): Promise<boolean> {
		const releasedAt = this.options.clock.now();
		return this.options.db.transaction(async (transaction) => {
			const database = transaction as unknown as Us001DrizzleDatabase;
			const [releasedAttempt] = await database
				.update(sessionProcessingAllowanceAttempts)
				.set({ state: 'released', updatedAt: releasedAt })
				.where(
					and(
						eq(sessionProcessingAllowanceAttempts.attemptId, mapped.attempt.attemptId),
						eq(sessionProcessingAllowanceAttempts.state, 'active'),
						isNull(sessionProcessingAllowanceAttempts.providerAttemptKey)
					)
				)
				.returning({ reservationId: sessionProcessingAllowanceAttempts.reservationId });
			if (releasedAttempt === undefined) {
				return false;
			}
			const [releasedReservation] = await database
				.update(sessionProcessingAllowanceReservations)
				.set({
					status: 'released',
					releaseReason: 'abandoned_before_provider_dispatch',
					releasedAt,
					updatedAt: releasedAt
				})
				.where(
					and(
						eq(sessionProcessingAllowanceReservations.id, releasedAttempt.reservationId),
						eq(sessionProcessingAllowanceReservations.status, 'active')
					)
				)
				.returning({ id: sessionProcessingAllowanceReservations.id });
			if (releasedReservation === undefined) {
				throw new Error('Allowance reservation release lost its active reservation.');
			}
			return true;
		});
	}

	private async observeProviderAttempt(
		mapped: MappedAttempt,
		explicit: { outcome: ProcessingAttemptAccountingOutcome; failureClass?: string } | undefined
	): Promise<ProviderAttemptObservation> {
		const providerAttemptKey = mapped.attempt.providerAttemptKey;
		if (providerAttemptKey === null) {
			return { status: 'outcome_unknown' };
		}

		const records =
			mapped.reservation.step === 'transcription'
				? await this.audioAttemptRecords(mapped.reservation.jobId, providerAttemptKey)
				: await this.campaignLogAttemptRecords(mapped.reservation.jobId, providerAttemptKey);
		if (records.length === 0) {
			return explicit?.outcome === 'known_non_execution' ||
				(explicit?.failureClass !== undefined &&
					knownNonExecutionFailureClasses.has(explicit.failureClass))
				? { status: 'known_non_execution' }
				: { status: 'outcome_unknown' };
		}

		const dispatched = records.some(
			(record) => record.providerCorrelationId !== null || record.status === 'completed'
		);
		if (!dispatched) {
			const known = records.every(
				(record) =>
					record.failureClass !== null && knownNonExecutionFailureClasses.has(record.failureClass)
			);
			return known ? { status: 'known_non_execution' } : { status: 'outcome_unknown' };
		}

		if (
			records.some(
				(record) =>
					record.estimatedCostMinorUnits === null ||
					record.costCurrency !== this.options.policy.currency ||
					(mapped.reservation.step === 'transcription' && record.audioDurationMillis === null)
			)
		) {
			return { status: 'outcome_unknown' };
		}

		return {
			status: 'observed',
			outcome:
				explicit?.outcome === 'succeeded' ||
				(explicit === undefined && records.every((record) => record.status === 'completed'))
					? 'succeeded'
					: 'failed',
			processedAudioSeconds:
				mapped.reservation.step === 'transcription'
					? Math.ceil(
							records.reduce((sum, record) => sum + (record.audioDurationMillis ?? 0), 0) / 1_000
						)
					: 0,
			costMinorUnits: records.reduce(
				(sum, record) => sum + (record.estimatedCostMinorUnits ?? 0),
				0
			),
			currency: this.options.policy.currency,
			occurredAt: latestTimestamp(records.map((record) => record.finishedAt ?? record.startedAt))
		};
	}

	private async activationFor(jobId: ProcessingJobId) {
		const [activation] = await this.options.db
			.select({ personId: sessionProcessingActivationStates.personId })
			.from(sessionProcessingActivationStates)
			.where(eq(sessionProcessingActivationStates.jobId, String(jobId)))
			.limit(1);
		return activation;
	}

	private async openAttempts(
		jobId: ProcessingJobId,
		step: ProcessingStep
	): Promise<MappedAttempt[]> {
		const attempts = await this.options.db
			.select()
			.from(sessionProcessingAllowanceAttempts)
			.where(
				and(
					eq(sessionProcessingAllowanceAttempts.jobId, String(jobId)),
					eq(sessionProcessingAllowanceAttempts.step, step),
					inArray(sessionProcessingAllowanceAttempts.state, ['active', 'outcome_unknown'])
				)
			);
		const result: MappedAttempt[] = [];
		for (const attempt of attempts) {
			const [reservation] = await this.options.db
				.select()
				.from(sessionProcessingAllowanceReservations)
				.where(eq(sessionProcessingAllowanceReservations.id, attempt.reservationId))
				.limit(1);
			if (reservation !== undefined) {
				result.push({ attempt, reservation });
			}
		}
		return result;
	}

	private async mappedAttempt(
		claim: ProcessingQueueClaim,
		step: ProcessingStep
	): Promise<MappedAttempt | undefined> {
		const [attempt] = await this.options.db
			.select()
			.from(sessionProcessingAllowanceAttempts)
			.where(
				and(
					eq(sessionProcessingAllowanceAttempts.jobId, String(claim.jobId)),
					eq(sessionProcessingAllowanceAttempts.step, step),
					eq(sessionProcessingAllowanceAttempts.providerAttemptKey, String(claim.attemptId))
				)
			)
			.limit(1);
		if (attempt === undefined) {
			return undefined;
		}
		const [reservation] = await this.options.db
			.select()
			.from(sessionProcessingAllowanceReservations)
			.where(eq(sessionProcessingAllowanceReservations.id, attempt.reservationId))
			.limit(1);
		return reservation === undefined ? undefined : { attempt, reservation };
	}

	private async attemptById(attemptId: string): Promise<MappedAttempt | undefined> {
		const [attempt] = await this.options.db
			.select()
			.from(sessionProcessingAllowanceAttempts)
			.where(eq(sessionProcessingAllowanceAttempts.attemptId, attemptId))
			.limit(1);
		if (attempt === undefined) {
			return undefined;
		}
		const [reservation] = await this.options.db
			.select()
			.from(sessionProcessingAllowanceReservations)
			.where(eq(sessionProcessingAllowanceReservations.id, attempt.reservationId))
			.limit(1);
		return reservation === undefined ? undefined : { attempt, reservation };
	}

	private async attachProviderAttempt(
		attemptId: string,
		step: ProcessingStep,
		providerAttemptKey: string
	): Promise<boolean> {
		const dispatchStartedAt = this.options.clock.now();
		const [updated] = await this.options.db
			.update(sessionProcessingAllowanceAttempts)
			.set({ providerAttemptKey, providerDispatchStartedAt: dispatchStartedAt })
			.where(
				and(
					eq(sessionProcessingAllowanceAttempts.attemptId, attemptId),
					eq(sessionProcessingAllowanceAttempts.step, step),
					eq(sessionProcessingAllowanceAttempts.state, 'active'),
					or(
						isNull(sessionProcessingAllowanceAttempts.providerAttemptKey),
						eq(sessionProcessingAllowanceAttempts.providerAttemptKey, providerAttemptKey)
					)
				)
			)
			.returning({ providerAttemptKey: sessionProcessingAllowanceAttempts.providerAttemptKey });
		return updated?.providerAttemptKey === providerAttemptKey;
	}

	private async audioAttemptRecords(
		jobId: string,
		providerAttemptKey: string
	): Promise<ProviderAttemptRecord[]> {
		const records = await this.options.db
			.select()
			.from(sessionProcessingAudioChunkAttempts)
			.where(eq(sessionProcessingAudioChunkAttempts.jobId, jobId));
		return records
			.filter((record) => record.attemptId.startsWith(`${providerAttemptKey}-`))
			.map((record) => ({
				status: record.status,
				providerCorrelationId: record.providerCorrelationId,
				failureClass: record.failureClass,
				audioDurationMillis: record.audioDurationMillis,
				estimatedCostMinorUnits: record.estimatedCostMinorUnits,
				costCurrency: record.costCurrency,
				startedAt: record.startedAt,
				finishedAt: record.finishedAt
			}));
	}

	private async campaignLogAttemptRecords(
		jobId: string,
		providerAttemptKey: string
	): Promise<ProviderAttemptRecord[]> {
		const records = await this.options.db
			.select()
			.from(sessionProcessingCampaignLogGenerationAttempts)
			.where(eq(sessionProcessingCampaignLogGenerationAttempts.jobId, jobId));
		return records
			.filter((record) => record.attemptId.startsWith(`${providerAttemptKey}-`))
			.map((record) => ({
				status: record.status,
				providerCorrelationId: record.providerCorrelationId,
				failureClass: record.failureClass,
				audioDurationMillis: null,
				estimatedCostMinorUnits: record.estimatedCostMinorUnits,
				costCurrency: record.costCurrency,
				startedAt: record.startedAt,
				finishedAt: record.finishedAt
			}));
	}
}

function requiredAudioSeconds(claim: ProcessingQueueClaim): number {
	const duration = claim.rawAudio.durationSeconds;
	if (duration === undefined || !Number.isFinite(duration) || duration <= 0) {
		throw new Error('Retained audio duration is required before provider accounting.');
	}
	return Math.ceil(duration);
}

function latestTimestamp(values: readonly string[]): string {
	return values.reduce((latest, value) => (value > latest ? value : latest));
}
