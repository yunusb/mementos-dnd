import type { ProcessingStep } from './domain/entities';
import type { ProcessingAttemptId, ProcessingJobId } from './domain/value-objects';
import type {
	AllowancePersonId,
	MoneyMinorUnits,
	ProcessedAudioSeconds,
	ProcessingAllowanceReservationStatus,
	ProcessingUsageOutcome
} from './allowance';

export type ProcessingSafetyAction =
	| 'inspect_processing_safety'
	| 'override_user_allowance'
	| 'change_deployment_ceiling';

export interface ProcessingSafetyPolicySnapshot {
	currency: string;
	rollingWindowSeconds: number;
	userAudioLimitSeconds: ProcessedAudioSeconds;
	deploymentCostLimitMinorUnits: MoneyMinorUnits;
	revision: number;
	updatedAt: string;
}

export interface ProcessingSafetyUsageEntry {
	kind: 'usage';
	personId: AllowancePersonId;
	jobId: ProcessingJobId | string;
	attemptId: ProcessingAttemptId | string;
	state: ProcessingUsageOutcome;
	audioSeconds: ProcessedAudioSeconds;
	costMinorUnits: MoneyMinorUnits;
	currency: string;
	occurredAt: string;
}

export interface ProcessingSafetyReservationEntry {
	kind: 'reservation';
	personId: AllowancePersonId;
	jobId: ProcessingJobId | string;
	attemptId: ProcessingAttemptId | string;
	state: ProcessingAllowanceReservationStatus;
	step?: ProcessingStep;
	audioSeconds: ProcessedAudioSeconds;
	costMinorUnits: MoneyMinorUnits;
	currency: string;
	occurredAt: string;
}

export type ProcessingSafetyEntry = ProcessingSafetyUsageEntry | ProcessingSafetyReservationEntry;

export type OneAttemptOverrideStatus = 'none' | 'authorized' | 'consumed';

export interface PendingProcessingSafetyOverride {
	personId: AllowancePersonId;
	jobId: ProcessingJobId | string;
	attemptId: ProcessingAttemptId | string;
	idempotencyKey: string;
	audioSeconds: ProcessedAudioSeconds;
	costMinorUnits: MoneyMinorUnits;
	currency: string;
	state: 'user_allowance_unavailable' | 'deployment_ceiling_reached';
	updatedAt: string;
	overrideStatus: OneAttemptOverrideStatus;
}

export type ProcessingSafetyAuditEvent =
	| 'one_attempt_override_authorized'
	| 'one_attempt_override_consumed'
	| 'one_attempt_override_ceiling_denied'
	| 'deployment_ceiling_changed';

export interface ProcessingSafetyAuditEntry {
	event: ProcessingSafetyAuditEvent;
	actorPersonId: AllowancePersonId;
	targetPersonId?: AllowancePersonId;
	targetAttemptId?: ProcessingAttemptId | string;
	reason: string;
	occurredAt: string;
	previousCostLimitMinorUnits?: MoneyMinorUnits;
	nextCostLimitMinorUnits?: MoneyMinorUnits;
}

export interface ProcessingSafetySnapshot {
	policy: ProcessingSafetyPolicySnapshot;
	deploymentCostMinorUnits: MoneyMinorUnits;
	activeDeploymentReservedCostMinorUnits: MoneyMinorUnits;
	entries: readonly ProcessingSafetyEntry[];
	pendingOverrides: readonly PendingProcessingSafetyOverride[];
	audit: readonly ProcessingSafetyAuditEntry[];
}

export interface AuthorizeOneAttemptOverridePersistenceCommand {
	actorPersonId: AllowancePersonId;
	expectedActorGrantRevision: number;
	personId: AllowancePersonId;
	attemptId: ProcessingAttemptId | string;
	idempotencyKey: string;
	reason: string;
	currency: string;
	authorizedAt: string;
}

export type AuthorizeOneAttemptOverridePersistenceResult =
	| { status: 'authorized' }
	| { status: 'already_authorized' }
	| { status: 'deployment_ceiling_reached' }
	| { status: 'target_unavailable' }
	| { status: 'actor_authority_changed' };

export interface ChangeDeploymentCeilingPersistenceCommand {
	actorPersonId: AllowancePersonId;
	expectedActorGrantRevision: number;
	currency: string;
	expectedRevision: number;
	deploymentCostLimitMinorUnits: number;
	reason: string;
	changedAt: string;
}

export type ChangeDeploymentCeilingPersistenceResult =
	| { status: 'changed'; revision: number }
	| { status: 'unchanged'; revision: number }
	| { status: 'policy_conflict'; revision: number }
	| { status: 'actor_authority_changed' };

export interface InspectProcessingSafetyQuery {
	actorPersonId: AllowancePersonId | null;
	currency: string;
}

export interface AuthorizeOneAttemptOverrideCommand extends InspectProcessingSafetyQuery {
	attemptReference: string;
	reason: string;
}

export interface ChangeDeploymentCeilingCommand extends InspectProcessingSafetyQuery {
	expectedRevision: number;
	deploymentCostLimitMinorUnits: number;
	reason: string;
}

export interface RedactedProcessingSafetyView {
	policy: {
		currency: string;
		rollingWindowSeconds: number;
		userAudioLimitSeconds: number;
		deploymentCostLimitMinorUnits: number;
		revision: number;
		updatedAt: string;
	};
	deployment: {
		recordedCostMinorUnits: number;
		reservedCostMinorUnits: number;
		remainingCostMinorUnits: number;
		state: 'healthy' | 'near_ceiling' | 'hard_ceiling';
	};
	entries: Array<{
		kind: ProcessingSafetyEntry['kind'];
		personReference: string;
		jobReference: string;
		attemptReference: string;
		state: ProcessingSafetyEntry['state'];
		audioSeconds: number;
		costMinorUnits: number;
		currency: string;
		occurredAt: string;
	}>;
	pendingOverrides: Array<{
		personReference: string;
		jobReference: string;
		attemptReference: string;
		audioSeconds: number;
		costMinorUnits: number;
		currency: string;
		state: PendingProcessingSafetyOverride['state'];
		updatedAt: string;
		overrideStatus: OneAttemptOverrideStatus;
	}>;
	audit: Array<{
		event: ProcessingSafetyAuditEvent;
		actorReference: string;
		targetPersonReference?: string;
		targetAttemptReference?: string;
		reason: string;
		occurredAt: string;
		previousCostLimitMinorUnits?: number;
		nextCostLimitMinorUnits?: number;
	}>;
}

export type OperatorAuthorityRequired = {
	ok: false;
	reason: 'operator_authority_required';
	denialBehavior: 'conceal_operational_facts';
};

export type InspectProcessingSafetyResult =
	| ({ ok: true } & RedactedProcessingSafetyView)
	| OperatorAuthorityRequired;

export type AuthorizeOneAttemptOverrideResult =
	| { ok: true; outcome: 'authorized' | 'already_authorized' }
	| OperatorAuthorityRequired
	| {
			ok: false;
			reason: 'invalid_input' | 'target_unavailable' | 'deployment_ceiling_reached';
	  };

export type ChangeDeploymentCeilingResult =
	| { ok: true; outcome: 'changed' | 'unchanged'; revision: number }
	| OperatorAuthorityRequired
	| { ok: false; reason: 'invalid_input' }
	| { ok: false; reason: 'policy_conflict'; revision: number };
