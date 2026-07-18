import { allowancePersonId } from '$lib/modules/session-processing/core/api';
import type { ProcessingSafetyServiceApi } from '$lib/modules/session-processing/core/processing-safety.service';

export interface ProcessingSafetyRemoteCaller {
	personId: string;
}

export type ProcessingSafetyRemoteResult =
	| Awaited<ReturnType<ProcessingSafetyServiceApi['inspectProcessingSafety']>>
	| Awaited<ReturnType<ProcessingSafetyServiceApi['authorizeOneAttemptOverride']>>
	| Awaited<ReturnType<ProcessingSafetyServiceApi['changeDeploymentCeiling']>>
	| { ok: false; reason: 'invalid_input' | 'operational_dependency_unavailable' };

export interface ProcessingSafetyRemoteHandlers {
	inspectProcessingSafety(input: unknown): Promise<ProcessingSafetyRemoteResult>;
	authorizeOneAttemptOverride(input: unknown): Promise<ProcessingSafetyRemoteResult>;
	changeDeploymentCeiling(input: unknown): Promise<ProcessingSafetyRemoteResult>;
}

export function createProcessingSafetyRemoteHandlers(dependencies: {
	getProcessingSafety(): ProcessingSafetyServiceApi;
	getCaller(): Promise<ProcessingSafetyRemoteCaller | null> | ProcessingSafetyRemoteCaller | null;
}): ProcessingSafetyRemoteHandlers {
	return {
		inspectProcessingSafety: async (input) => {
			const parsed = parseInspect(input);
			if (parsed === null) return invalidInput();
			return safely(async () =>
				dependencies.getProcessingSafety().inspectProcessingSafety({
					actorPersonId: callerPersonId(await dependencies.getCaller()),
					currency: parsed.currency
				})
			);
		},
		authorizeOneAttemptOverride: async (input) => {
			const parsed = parseOverride(input);
			if (parsed === null) return invalidInput();
			return safely(async () =>
				dependencies.getProcessingSafety().authorizeOneAttemptOverride({
					actorPersonId: callerPersonId(await dependencies.getCaller()),
					...parsed
				})
			);
		},
		changeDeploymentCeiling: async (input) => {
			const parsed = parseCeiling(input);
			if (parsed === null) return invalidInput();
			return safely(async () =>
				dependencies.getProcessingSafety().changeDeploymentCeiling({
					actorPersonId: callerPersonId(await dependencies.getCaller()),
					...parsed
				})
			);
		}
	};
}

async function safely(
	operation: () => Promise<ProcessingSafetyRemoteResult>
): Promise<ProcessingSafetyRemoteResult> {
	try {
		return await operation();
	} catch {
		return { ok: false, reason: 'operational_dependency_unavailable' };
	}
}

function callerPersonId(caller: ProcessingSafetyRemoteCaller | null) {
	if (caller === null) return null;
	try {
		return allowancePersonId(caller.personId);
	} catch {
		return null;
	}
}

function parseInspect(input: unknown): { currency: string } | null {
	if (!isRecord(input)) return null;
	const currency = stringValue(input.currency);
	return currency === null ? null : { currency };
}

function parseOverride(
	input: unknown
): { currency: string; attemptReference: string; reason: string } | null {
	if (!isRecord(input)) return null;
	const currency = stringValue(input.currency);
	const attemptReference = stringValue(input.attemptReference);
	const reason = stringValue(input.reason);
	return currency === null || attemptReference === null || reason === null
		? null
		: { currency, attemptReference, reason };
}

function parseCeiling(input: unknown): {
	currency: string;
	expectedRevision: number;
	deploymentCostLimitMinorUnits: number;
	reason: string;
} | null {
	if (!isRecord(input)) return null;
	const currency = stringValue(input.currency);
	const reason = stringValue(input.reason);
	if (
		currency === null ||
		reason === null ||
		!Number.isSafeInteger(input.expectedRevision) ||
		!Number.isSafeInteger(input.deploymentCostLimitMinorUnits)
	) {
		return null;
	}
	return {
		currency,
		reason,
		expectedRevision: input.expectedRevision as number,
		deploymentCostLimitMinorUnits: input.deploymentCostLimitMinorUnits as number
	};
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown): string | null {
	return typeof value === 'string' ? value : null;
}

function invalidInput() {
	return { ok: false as const, reason: 'invalid_input' as const };
}
