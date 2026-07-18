import { currencyCode, instant, moneyMinorUnits } from './allowance';
import type {
	AuthorizeOneAttemptOverrideCommand,
	AuthorizeOneAttemptOverrideResult,
	ChangeDeploymentCeilingCommand,
	ChangeDeploymentCeilingResult,
	InspectProcessingSafetyQuery,
	InspectProcessingSafetyResult,
	OperatorAuthorityRequired,
	ProcessingSafetyAction,
	ProcessingSafetySnapshot,
	RedactedProcessingSafetyView
} from './processing-safety';
import type {
	ProcessingSafetyAuthorityDecision,
	ProcessingSafetyAuthorityPort,
	ProcessingSafetyReferenceRedactorPort,
	ProcessingSafetyRepositoryPort
} from './processing-safety.spi';

export interface ProcessingSafetyServiceApi {
	inspectProcessingSafety(
		query: InspectProcessingSafetyQuery
	): Promise<InspectProcessingSafetyResult>;
	authorizeOneAttemptOverride(
		command: AuthorizeOneAttemptOverrideCommand
	): Promise<AuthorizeOneAttemptOverrideResult>;
	changeDeploymentCeiling(
		command: ChangeDeploymentCeilingCommand
	): Promise<ChangeDeploymentCeilingResult>;
}

export interface ProcessingSafetyServiceDependencies {
	authority: ProcessingSafetyAuthorityPort;
	repository: ProcessingSafetyRepositoryPort;
	redactor: ProcessingSafetyReferenceRedactorPort;
	clock: { now(): string };
}

export function createProcessingSafetyServiceApi(
	dependencies: ProcessingSafetyServiceDependencies
): ProcessingSafetyServiceApi {
	return {
		inspectProcessingSafety: (query) => inspect(dependencies, query),
		authorizeOneAttemptOverride: (command) => authorizeOverride(dependencies, command),
		changeDeploymentCeiling: (command) => changeCeiling(dependencies, command)
	};
}

async function inspect(
	dependencies: ProcessingSafetyServiceDependencies,
	query: InspectProcessingSafetyQuery
): Promise<InspectProcessingSafetyResult> {
	const authority = await resolveAuthority(
		dependencies,
		query.actorPersonId,
		'inspect_processing_safety'
	);
	if (!authority.allowed) return authorityRequired();
	const currency = normalizeCurrency(query.currency);
	if (currency === null) return authorityRequired();
	const snapshot = await dependencies.repository.inspectProcessingSafety(currency);
	return { ok: true, ...redactSnapshot(snapshot, dependencies.redactor) };
}

async function authorizeOverride(
	dependencies: ProcessingSafetyServiceDependencies,
	command: AuthorizeOneAttemptOverrideCommand
): Promise<AuthorizeOneAttemptOverrideResult> {
	const firstAuthority = await resolveAuthority(
		dependencies,
		command.actorPersonId,
		'override_user_allowance'
	);
	if (!firstAuthority.allowed) return authorityRequired();

	const currency = normalizeCurrency(command.currency);
	const reason = normalizeReason(command.reason);
	const attemptReference = command.attemptReference.trim();
	if (currency === null || reason === null || attemptReference.length === 0) {
		return { ok: false, reason: 'invalid_input' };
	}
	const snapshot = await dependencies.repository.inspectProcessingSafety(currency);
	const target = snapshot.pendingOverrides.find(
		(candidate) =>
			dependencies.redactor.redact('attempt', String(candidate.attemptId)) === attemptReference
	);
	if (target === undefined || target.state !== 'user_allowance_unavailable') {
		return { ok: false, reason: 'target_unavailable' };
	}

	const currentAuthority = await resolveAuthority(
		dependencies,
		command.actorPersonId,
		'override_user_allowance'
	);
	if (!currentAuthority.allowed) return authorityRequired();
	const result = await dependencies.repository.authorizeOneAttemptOverride({
		actorPersonId: currentAuthority.actorPersonId,
		expectedActorGrantRevision: currentAuthority.grantRevision,
		personId: target.personId,
		attemptId: target.attemptId,
		idempotencyKey: target.idempotencyKey,
		reason,
		currency,
		authorizedAt: instant('authorizedAt', dependencies.clock.now())
	});
	if (result.status === 'actor_authority_changed') return authorityRequired();
	if (result.status === 'deployment_ceiling_reached') {
		return { ok: false, reason: 'deployment_ceiling_reached' };
	}
	if (result.status === 'target_unavailable') {
		return { ok: false, reason: 'target_unavailable' };
	}
	return {
		ok: true,
		outcome: result.status === 'authorized' ? 'authorized' : 'already_authorized'
	};
}

async function changeCeiling(
	dependencies: ProcessingSafetyServiceDependencies,
	command: ChangeDeploymentCeilingCommand
): Promise<ChangeDeploymentCeilingResult> {
	const firstAuthority = await resolveAuthority(
		dependencies,
		command.actorPersonId,
		'change_deployment_ceiling'
	);
	if (!firstAuthority.allowed) return authorityRequired();
	const currency = normalizeCurrency(command.currency);
	const reason = normalizeReason(command.reason);
	if (
		currency === null ||
		reason === null ||
		!Number.isSafeInteger(command.expectedRevision) ||
		command.expectedRevision < 1 ||
		!Number.isSafeInteger(command.deploymentCostLimitMinorUnits) ||
		command.deploymentCostLimitMinorUnits < 0
	) {
		return { ok: false, reason: 'invalid_input' };
	}
	const currentAuthority = await resolveAuthority(
		dependencies,
		command.actorPersonId,
		'change_deployment_ceiling'
	);
	if (!currentAuthority.allowed) return authorityRequired();
	const result = await dependencies.repository.changeDeploymentCeiling({
		actorPersonId: currentAuthority.actorPersonId,
		expectedActorGrantRevision: currentAuthority.grantRevision,
		currency,
		expectedRevision: command.expectedRevision,
		deploymentCostLimitMinorUnits: moneyMinorUnits(command.deploymentCostLimitMinorUnits),
		reason,
		changedAt: instant('changedAt', dependencies.clock.now())
	});
	if (result.status === 'actor_authority_changed') return authorityRequired();
	if (result.status === 'policy_conflict') {
		return { ok: false, reason: 'policy_conflict', revision: result.revision };
	}
	return { ok: true, outcome: result.status, revision: result.revision };
}

function redactSnapshot(
	snapshot: ProcessingSafetySnapshot,
	redactor: ProcessingSafetyReferenceRedactorPort
): RedactedProcessingSafetyView {
	const recorded = Number(snapshot.deploymentCostMinorUnits);
	const reserved = Number(snapshot.activeDeploymentReservedCostMinorUnits);
	const limit = Number(snapshot.policy.deploymentCostLimitMinorUnits);
	const remaining = Math.max(limit - recorded - reserved, 0);
	const state =
		remaining === 0
			? ('hard_ceiling' as const)
			: remaining <= limit * 0.2
				? ('near_ceiling' as const)
				: ('healthy' as const);
	return {
		policy: {
			currency: snapshot.policy.currency,
			rollingWindowSeconds: snapshot.policy.rollingWindowSeconds,
			userAudioLimitSeconds: Number(snapshot.policy.userAudioLimitSeconds),
			deploymentCostLimitMinorUnits: limit,
			revision: snapshot.policy.revision,
			updatedAt: snapshot.policy.updatedAt
		},
		deployment: {
			recordedCostMinorUnits: recorded,
			reservedCostMinorUnits: reserved,
			remainingCostMinorUnits: remaining,
			state
		},
		entries: snapshot.entries.map((entry) => ({
			kind: entry.kind,
			personReference: redactor.redact('person', String(entry.personId)),
			jobReference: redactor.redact('job', String(entry.jobId)),
			attemptReference: redactor.redact('attempt', String(entry.attemptId)),
			state: entry.state,
			audioSeconds: Number(entry.audioSeconds),
			costMinorUnits: Number(entry.costMinorUnits),
			currency: entry.currency,
			occurredAt: entry.occurredAt
		})),
		pendingOverrides: snapshot.pendingOverrides.map((entry) => ({
			personReference: redactor.redact('person', String(entry.personId)),
			jobReference: redactor.redact('job', String(entry.jobId)),
			attemptReference: redactor.redact('attempt', String(entry.attemptId)),
			audioSeconds: Number(entry.audioSeconds),
			costMinorUnits: Number(entry.costMinorUnits),
			currency: entry.currency,
			state: entry.state,
			updatedAt: entry.updatedAt,
			overrideStatus: entry.overrideStatus
		})),
		audit: snapshot.audit.map((entry) => ({
			event: entry.event,
			actorReference: redactor.redact('person', String(entry.actorPersonId)),
			...(entry.targetPersonId === undefined
				? {}
				: { targetPersonReference: redactor.redact('person', String(entry.targetPersonId)) }),
			...(entry.targetAttemptId === undefined
				? {}
				: { targetAttemptReference: redactor.redact('attempt', String(entry.targetAttemptId)) }),
			reason: entry.reason,
			occurredAt: entry.occurredAt,
			...(entry.previousCostLimitMinorUnits === undefined
				? {}
				: { previousCostLimitMinorUnits: Number(entry.previousCostLimitMinorUnits) }),
			...(entry.nextCostLimitMinorUnits === undefined
				? {}
				: { nextCostLimitMinorUnits: Number(entry.nextCostLimitMinorUnits) })
		}))
	};
}

function resolveAuthority(
	dependencies: { authority: ProcessingSafetyAuthorityPort },
	personId: InspectProcessingSafetyQuery['actorPersonId'],
	action: ProcessingSafetyAction
): Promise<ProcessingSafetyAuthorityDecision> {
	return dependencies.authority.resolveCurrentOperatorAuthority({ personId, action });
}

function normalizeCurrency(value: string): string | null {
	try {
		return currencyCode(value);
	} catch {
		return null;
	}
}

function normalizeReason(value: string): string | null {
	const normalized = value.trim();
	return normalized.length > 0 && normalized.length <= 500 ? normalized : null;
}

function authorityRequired(): OperatorAuthorityRequired {
	return {
		ok: false,
		reason: 'operator_authority_required',
		denialBehavior: 'conceal_operational_facts'
	};
}
