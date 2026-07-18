import type {
	CampaignId,
	CampaignSessionId,
	ProcessingAttemptId,
	ProcessingJobId
} from './domain/value-objects';
import type { ProcessingStep } from './domain/entities';
import type { ProcessingRawAudioReference, VocabularyContext } from './domain/entities';
import { InvalidSessionProcessingValueError } from './errors';

type StringBrand<TName extends string> = string & { readonly __brand: TName };
type NumberBrand<TName extends string> = number & { readonly __brand: TName };

export type AllowancePersonId = StringBrand<'AllowancePersonId'>;
export type AllowanceIdempotencyKey = StringBrand<'AllowanceIdempotencyKey'>;
export type ProcessingAllowanceReservationId = StringBrand<'ProcessingAllowanceReservationId'>;
export type ProcessingUsageId = StringBrand<'ProcessingUsageId'>;
export type ProcessedAudioSeconds = NumberBrand<'ProcessedAudioSeconds'>;
export type MoneyMinorUnits = NumberBrand<'MoneyMinorUnits'>;

export function allowancePersonId(value: string): AllowancePersonId {
	return nonEmptyString('personId', value) as AllowancePersonId;
}

export function allowanceIdempotencyKey(value: string): AllowanceIdempotencyKey {
	return nonEmptyString('idempotencyKey', value) as AllowanceIdempotencyKey;
}

export function processingAllowanceIdempotencyKey(input: {
	jobId: ProcessingJobId;
	step: ProcessingStep;
	attemptId: ProcessingAttemptId;
}): AllowanceIdempotencyKey {
	return allowanceIdempotencyKey(`${input.jobId}:${input.step}:${input.attemptId}`);
}

export function processingAllowanceReservationId(value: string): ProcessingAllowanceReservationId {
	return nonEmptyString('reservationId', value) as ProcessingAllowanceReservationId;
}

export function processingUsageId(value: string): ProcessingUsageId {
	return nonEmptyString('usageId', value) as ProcessingUsageId;
}

export function processedAudioSeconds(value: number): ProcessedAudioSeconds {
	return nonNegativeInteger('processedAudioSeconds', value) as ProcessedAudioSeconds;
}

export function moneyMinorUnits(value: number): MoneyMinorUnits {
	return nonNegativeInteger('moneyMinorUnits', value) as MoneyMinorUnits;
}

export interface ProcessingAllowancePolicyInput {
	rollingWindowSeconds: number;
	userAudioLimitSeconds: ProcessedAudioSeconds;
	deploymentCostLimitMinorUnits: MoneyMinorUnits;
	currency: string;
}

export interface ProcessingAllowancePolicy extends ProcessingAllowancePolicyInput {
	currency: string;
}

export function processingAllowancePolicy(
	input: ProcessingAllowancePolicyInput
): ProcessingAllowancePolicy {
	if (!Number.isSafeInteger(input.rollingWindowSeconds) || input.rollingWindowSeconds <= 0) {
		throw new InvalidSessionProcessingValueError('rollingWindowSeconds');
	}

	return {
		rollingWindowSeconds: input.rollingWindowSeconds,
		userAudioLimitSeconds: processedAudioSeconds(input.userAudioLimitSeconds),
		deploymentCostLimitMinorUnits: moneyMinorUnits(input.deploymentCostLimitMinorUnits),
		currency: currencyCode(input.currency)
	};
}

export interface ProcessingAllowanceOverride {
	operatorActorId: AllowancePersonId;
	reason: string;
}

export interface ProcessingAllowanceScope {
	personId: AllowancePersonId;
	currency: string;
	idempotencyKey?: AllowanceIdempotencyKey;
}

export interface RollingAudioUsageEntry {
	processedAudioSeconds: ProcessedAudioSeconds;
	occurredAt: string;
}

export type ProcessingAllowanceReservationStatus =
	| 'active'
	| 'outcome_unknown'
	| 'reconciled'
	| 'released';

export interface ReserveProcessingAllowanceCommand {
	personId: AllowancePersonId;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	jobId: ProcessingJobId;
	attemptId: ProcessingAttemptId;
	step: ProcessingStep;
	reservationId: ProcessingAllowanceReservationId;
	idempotencyKey: AllowanceIdempotencyKey;
	requestedAudioSeconds: ProcessedAudioSeconds;
	requestedCostMinorUnits: MoneyMinorUnits;
	currency: string;
	override?: ProcessingAllowanceOverride;
}

export interface ActivateRetainedAudioProcessingCommand {
	personId: AllowancePersonId;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	jobId: ProcessingJobId;
	attemptId: ProcessingAttemptId;
	reservationId: ProcessingAllowanceReservationId;
	idempotencyKey: AllowanceIdempotencyKey;
	rawAudio: ProcessingRawAudioReference;
	vocabularyContext: VocabularyContext;
	requestedCostMinorUnits: MoneyMinorUnits;
	currency: string;
	queuedAt: string;
	maxAttempts: number;
	override?: ProcessingAllowanceOverride;
}

export interface RetainedAudioProcessingWork {
	kind: 'retained_audio_transcription';
	rawAudio: ProcessingRawAudioReference;
	vocabularyContext: VocabularyContext;
	queuedAt: string;
	maxAttempts: number;
}

export type ProcessingActivationState =
	| 'processing_started'
	| 'user_allowance_unavailable'
	| 'deployment_ceiling_reached'
	| 'deleted';

export interface ProcessingActivationRecord {
	personId: AllowancePersonId;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	jobId: ProcessingJobId;
	attemptId: ProcessingAttemptId;
	idempotencyKey: AllowanceIdempotencyKey;
	rawAudioReferenceId: string;
	state: ProcessingActivationState;
	remainingAudioSeconds: ProcessedAudioSeconds;
	nextAudioRenewalAt: string | null;
	requestedAudioSeconds: ProcessedAudioSeconds;
	requestedCostMinorUnits: MoneyMinorUnits;
	currency: string;
	updatedAt: string;
}

export interface InspectRetainedAudioProcessingActivationQuery {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface RetainedAudioProcessingActivationView {
	status: ProcessingActivationState;
	remainingAudioSeconds: number;
	nextAudioRenewalAt: string | null;
	retryAvailable: boolean;
	updatedAt: string;
}

export type ActivateRetainedAudioProcessingResult =
	| {
			status: 'processing_started';
			jobId: ProcessingJobId;
			idempotentReplay: boolean;
	  }
	| {
			status: 'user_allowance_unavailable';
			remainingAudioSeconds: ProcessedAudioSeconds;
			nextAudioRenewalAt: string | null;
	  }
	| { status: 'deployment_ceiling_reached' }
	| { status: 'activation_conflict' };

export interface AbandonRetainedAudioProcessingCommand {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	jobId: ProcessingJobId;
	abandonedAt: string;
	abandonedBy: string;
}

export type AbandonRetainedAudioProcessingResult =
	| { status: 'released'; idempotentReplay: boolean }
	| { status: 'nothing_to_release'; idempotentReplay: boolean }
	| { status: 'provider_dispatch_started' }
	| { status: 'activation_not_found' }
	| { status: 'lifecycle_unavailable' };

export interface ProcessingAllowanceReservation extends ReserveProcessingAllowanceCommand {
	status: ProcessingAllowanceReservationStatus;
	createdAt: string;
	updatedAt: string;
	releaseReason?: ReleaseProcessingAllowanceCommand['reason'];
	releasedAt?: string;
	unknownMarkedAt?: string;
}

export type ProcessingUsageOutcome = 'succeeded' | 'failed';

export interface ProcessingUsageEntry {
	usageId: ProcessingUsageId;
	personId: AllowancePersonId;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	jobId: ProcessingJobId;
	attemptId: ProcessingAttemptId;
	step: ProcessingStep;
	idempotencyKey: AllowanceIdempotencyKey;
	outcome: ProcessingUsageOutcome;
	processedAudioSeconds: ProcessedAudioSeconds;
	costMinorUnits: MoneyMinorUnits;
	currency: string;
	occurredAt: string;
}

export interface ProcessingAllowanceLedgerSnapshot {
	policy?: ProcessingAllowancePolicy;
	userAudioUsage: readonly RollingAudioUsageEntry[];
	activeUserReservedAudioSeconds: ProcessedAudioSeconds;
	deploymentCostMinorUnits: MoneyMinorUnits;
	activeDeploymentReservedCostMinorUnits: MoneyMinorUnits;
	existingReservation: ProcessingAllowanceReservation | null;
	existingUsage: ProcessingUsageEntry | null;
	authorizedOverride?: ProcessingAllowanceOverride;
}

export interface InspectProcessingAllowanceQuery {
	personId: AllowancePersonId;
	requestedAudioSeconds: ProcessedAudioSeconds;
	requestedCostMinorUnits: MoneyMinorUnits;
	currency: string;
	override?: ProcessingAllowanceOverride;
}

interface ProcessingAllowanceAvailabilityDetails {
	rollingWindowStartsAt: string;
	remainingAudioSeconds: ProcessedAudioSeconds;
	remainingDeploymentCostMinorUnits: MoneyMinorUnits;
	nextAudioRenewalAt: string | null;
	overrideApplied: boolean;
}

export type ProcessingAllowanceAvailability = ProcessingAllowanceAvailabilityDetails &
	(
		| { status: 'available' }
		| { status: 'user_allowance_unavailable' }
		| { status: 'deployment_ceiling_reached' }
	);

export type RedactedProcessingAllowanceView = ProcessingAllowanceAvailability;

export type ProcessingAllowanceUnavailable = Exclude<
	ProcessingAllowanceAvailability,
	ProcessingAllowanceAvailabilityDetails & { status: 'available' }
>;

export interface ProcessingAllowanceReservedResult {
	status: 'reserved';
	reservation: ProcessingAllowanceReservation;
	availability: ProcessingAllowanceAvailability;
	idempotentReplay: boolean;
}

export type ReserveProcessingAllowanceResult =
	| ProcessingAllowanceReservedResult
	| ProcessingAllowanceUnavailable
	| { status: 'idempotency_conflict' }
	| { status: 'attempt_already_closed' };

export interface ReconcileProcessingAllowanceCommand {
	personId: AllowancePersonId;
	idempotencyKey: AllowanceIdempotencyKey;
	outcome: ProcessingUsageOutcome;
	usageId: ProcessingUsageId;
	processedAudioSeconds: ProcessedAudioSeconds;
	costMinorUnits: MoneyMinorUnits;
	currency: string;
	occurredAt: string;
}

export type ReconcileProcessingAllowanceResult =
	| {
			status: 'reconciled';
			usage: ProcessingUsageEntry;
			idempotentReplay: boolean;
	  }
	| { status: 'reservation_not_found' }
	| { status: 'reservation_already_released' }
	| { status: 'idempotency_conflict' };

export interface ReleaseProcessingAllowanceCommand {
	personId: AllowancePersonId;
	idempotencyKey: AllowanceIdempotencyKey;
	reason: 'abandoned_before_provider_dispatch' | 'known_provider_non_execution';
	releasedAt: string;
}

export type ReleaseProcessingAllowanceResult =
	| { status: 'released'; idempotentReplay: boolean }
	| { status: 'reservation_not_found' }
	| { status: 'reservation_already_reconciled' }
	| { status: 'outcome_unknown_must_reconcile' }
	| { status: 'idempotency_conflict' };

export interface MarkProcessingAllowanceOutcomeUnknownCommand {
	personId: AllowancePersonId;
	idempotencyKey: AllowanceIdempotencyKey;
	markedAt: string;
}

export type MarkProcessingAllowanceOutcomeUnknownResult =
	| { status: 'outcome_unknown'; idempotentReplay: boolean }
	| { status: 'reservation_not_found' }
	| { status: 'reservation_already_closed' }
	| { status: 'idempotency_conflict' };

export type ProcessingAllowanceCommandResult =
	| ReserveProcessingAllowanceResult
	| ReconcileProcessingAllowanceResult
	| ReleaseProcessingAllowanceResult
	| MarkProcessingAllowanceOutcomeUnknownResult;

export type ProcessingAllowanceLedgerMutation =
	| { kind: 'none'; result: ProcessingAllowanceCommandResult }
	| {
			kind: 'save_reservation';
			reservation: ProcessingAllowanceReservation;
			durableWork?: RetainedAudioProcessingWork;
			activation?: ProcessingActivationRecord;
			consumeAuthorizedOverride?: { idempotencyKey: AllowanceIdempotencyKey; consumedAt: string };
			result: ProcessingAllowanceReservedResult;
	  }
	| {
			kind: 'save_activation_outcome';
			activation: ProcessingActivationRecord;
			result: ProcessingAllowanceUnavailable;
	  }
	| {
			kind: 'save_reservation_transition';
			reservation: ProcessingAllowanceReservation;
			result: ReleaseProcessingAllowanceResult | MarkProcessingAllowanceOutcomeUnknownResult;
	  }
	| {
			kind: 'save_reconciliation';
			reservation: ProcessingAllowanceReservation;
			usage: ProcessingUsageEntry;
			result: ReconcileProcessingAllowanceResult;
	  };

export function inspectAllowance(input: {
	policy: ProcessingAllowancePolicy;
	snapshot: ProcessingAllowanceLedgerSnapshot;
	query: InspectProcessingAllowanceQuery;
	now: string;
}): ProcessingAllowanceAvailability {
	const nowMilliseconds = instantMilliseconds('now', input.now);
	const currency = currencyCode(input.query.currency);
	if (currency !== input.policy.currency) {
		throw new InvalidSessionProcessingValueError('currency');
	}

	const rollingWindowStartsAtMilliseconds =
		nowMilliseconds - input.policy.rollingWindowSeconds * 1_000;
	const includedAudioUsage = input.snapshot.userAudioUsage.filter((entry) => {
		const occurredAt = instantMilliseconds('occurredAt', entry.occurredAt);
		return occurredAt > rollingWindowStartsAtMilliseconds && occurredAt <= nowMilliseconds;
	});
	const finalizedAudioSeconds = includedAudioUsage.reduce(
		(total, entry) => total + entry.processedAudioSeconds,
		0
	);
	const committedAudioSeconds =
		finalizedAudioSeconds + input.snapshot.activeUserReservedAudioSeconds;
	const committedCostMinorUnits =
		input.snapshot.deploymentCostMinorUnits + input.snapshot.activeDeploymentReservedCostMinorUnits;
	const audioRemainingBeforeRequest = Math.max(
		input.policy.userAudioLimitSeconds - committedAudioSeconds,
		0
	);
	const costRemainingBeforeRequest = Math.max(
		input.policy.deploymentCostLimitMinorUnits - committedCostMinorUnits,
		0
	);
	const overrideApplied = input.query.override !== undefined;
	if (input.query.override !== undefined) {
		nonEmptyString('override.reason', input.query.override.reason);
	}

	const common = {
		rollingWindowStartsAt: new Date(rollingWindowStartsAtMilliseconds).toISOString(),
		nextAudioRenewalAt: nextRenewalAt(includedAudioUsage, input.policy.rollingWindowSeconds),
		overrideApplied
	};

	if (input.query.requestedCostMinorUnits > costRemainingBeforeRequest) {
		return {
			status: 'deployment_ceiling_reached',
			...common,
			remainingAudioSeconds: processedAudioSeconds(audioRemainingBeforeRequest),
			remainingDeploymentCostMinorUnits: moneyMinorUnits(costRemainingBeforeRequest)
		};
	}

	if (!overrideApplied && input.query.requestedAudioSeconds > audioRemainingBeforeRequest) {
		return {
			status: 'user_allowance_unavailable',
			...common,
			remainingAudioSeconds: processedAudioSeconds(audioRemainingBeforeRequest),
			remainingDeploymentCostMinorUnits: moneyMinorUnits(costRemainingBeforeRequest)
		};
	}

	return {
		status: 'available',
		...common,
		remainingAudioSeconds: processedAudioSeconds(
			Math.max(audioRemainingBeforeRequest - input.query.requestedAudioSeconds, 0)
		),
		remainingDeploymentCostMinorUnits: moneyMinorUnits(
			costRemainingBeforeRequest - input.query.requestedCostMinorUnits
		)
	};
}

function nextRenewalAt(
	usage: readonly RollingAudioUsageEntry[],
	rollingWindowSeconds: number
): string | null {
	const earliestUsage = usage.reduce<number | null>((earliest, entry) => {
		const occurredAt = instantMilliseconds('occurredAt', entry.occurredAt);
		return earliest === null || occurredAt < earliest ? occurredAt : earliest;
	}, null);

	return earliestUsage === null
		? null
		: new Date(earliestUsage + rollingWindowSeconds * 1_000).toISOString();
}

export function reservationMatchesCommand(
	reservation: ProcessingAllowanceReservation,
	command: ReserveProcessingAllowanceCommand
): boolean {
	return (
		reservation.reservationId === command.reservationId &&
		reservation.personId === command.personId &&
		reservation.campaignId === command.campaignId &&
		reservation.sessionId === command.sessionId &&
		reservation.jobId === command.jobId &&
		reservation.attemptId === command.attemptId &&
		reservation.step === command.step &&
		reservation.requestedAudioSeconds === command.requestedAudioSeconds &&
		reservation.requestedCostMinorUnits === command.requestedCostMinorUnits &&
		reservation.currency === currencyCode(command.currency) &&
		overridesEqual(reservation.override, command.override)
	);
}

export function usageMatchesCommand(
	usage: ProcessingUsageEntry,
	command: ReconcileProcessingAllowanceCommand
): boolean {
	return (
		usage.usageId === command.usageId &&
		usage.personId === command.personId &&
		usage.idempotencyKey === command.idempotencyKey &&
		usage.outcome === command.outcome &&
		usage.processedAudioSeconds === command.processedAudioSeconds &&
		usage.costMinorUnits === command.costMinorUnits &&
		usage.currency === currencyCode(command.currency) &&
		usage.occurredAt === command.occurredAt
	);
}

function overridesEqual(
	left: ProcessingAllowanceOverride | undefined,
	right: ProcessingAllowanceOverride | undefined
): boolean {
	return (
		(left === undefined && right === undefined) ||
		(left !== undefined &&
			right !== undefined &&
			left.operatorActorId === right.operatorActorId &&
			left.reason === right.reason)
	);
}

export function currencyCode(value: string): string {
	const normalized = value.trim().toUpperCase();
	if (!/^[A-Z]{3}$/.test(normalized)) {
		throw new InvalidSessionProcessingValueError('currency');
	}
	return normalized;
}

export function instant(valueName: string, value: string): string {
	instantMilliseconds(valueName, value);
	return value;
}

function instantMilliseconds(valueName: string, value: string): number {
	const milliseconds = Date.parse(value);
	if (!Number.isFinite(milliseconds)) {
		throw new InvalidSessionProcessingValueError(valueName);
	}
	return milliseconds;
}

function nonNegativeInteger(fieldName: string, value: number): number {
	if (!Number.isSafeInteger(value) || value < 0) {
		throw new InvalidSessionProcessingValueError(fieldName);
	}
	return value;
}

function nonEmptyString(fieldName: string, value: string): string {
	const normalized = value.trim();
	if (normalized.length === 0) {
		throw new InvalidSessionProcessingValueError(fieldName);
	}
	return normalized;
}
