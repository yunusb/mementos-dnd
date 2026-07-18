import type {
	ProcessingAllowanceCommandResult,
	ProcessingAllowanceLedgerMutation,
	ProcessingAllowanceLedgerSnapshot,
	ProcessingAllowancePolicy,
	ProcessingAllowanceScope
} from './allowance';

export interface ProcessingAllowanceLedgerPort {
	inspectProcessingAllowance(
		scope: ProcessingAllowanceScope
	): Promise<ProcessingAllowanceLedgerSnapshot>;

	/**
	 * The adapter loads the user and deployment scopes, invokes `decide`, applies its mutation,
	 * and commits as one serialized consistency boundary.
	 */
	transactProcessingAllowance(
		scope: ProcessingAllowanceScope,
		decide: (snapshot: ProcessingAllowanceLedgerSnapshot) => ProcessingAllowanceLedgerMutation
	): Promise<ProcessingAllowanceCommandResult>;
}

export interface ProcessingAllowancePolicyRepositoryPort {
	getProcessingAllowancePolicy(currency: string): Promise<ProcessingAllowancePolicy | null>;
	saveProcessingAllowancePolicy(
		policy: ProcessingAllowancePolicy,
		updatedAt: string
	): Promise<void>;
}
