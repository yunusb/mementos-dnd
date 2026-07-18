import type {
	ProcessingAllowanceCommandResult,
	ProcessingAllowanceLedgerMutation,
	ProcessingAllowanceLedgerSnapshot,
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
