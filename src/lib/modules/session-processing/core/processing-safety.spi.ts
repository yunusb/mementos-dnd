import type { AllowancePersonId } from './allowance';
import type {
	AuthorizeOneAttemptOverridePersistenceCommand,
	AuthorizeOneAttemptOverridePersistenceResult,
	ChangeDeploymentCeilingPersistenceCommand,
	ChangeDeploymentCeilingPersistenceResult,
	ProcessingSafetyAction,
	ProcessingSafetySnapshot
} from './processing-safety';

export type ProcessingSafetyAuthorityDecision =
	| {
			allowed: true;
			actorPersonId: AllowancePersonId;
			grantRevision: number;
	  }
	| { allowed: false };

export interface ProcessingSafetyAuthorityPort {
	resolveCurrentOperatorAuthority(query: {
		personId: AllowancePersonId | null;
		action: ProcessingSafetyAction;
	}): Promise<ProcessingSafetyAuthorityDecision>;
}

export interface ProcessingSafetyReferenceRedactorPort {
	redact(kind: 'person' | 'job' | 'attempt', value: string): string;
}

export interface ProcessingSafetyRepositoryPort {
	inspectProcessingSafety(currency: string): Promise<ProcessingSafetySnapshot>;
	authorizeOneAttemptOverride(
		command: AuthorizeOneAttemptOverridePersistenceCommand
	): Promise<AuthorizeOneAttemptOverridePersistenceResult>;
	changeDeploymentCeiling(
		command: ChangeDeploymentCeilingPersistenceCommand
	): Promise<ChangeDeploymentCeilingPersistenceResult>;
}
