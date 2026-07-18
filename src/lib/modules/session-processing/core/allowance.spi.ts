import type {
	AbandonRetainedAudioProcessingCommand,
	AbandonRetainedAudioProcessingResult,
	ProcessingAllowanceCommandResult,
	ProcessingAllowanceLedgerMutation,
	ProcessingAllowanceLedgerSnapshot,
	ProcessingAllowancePolicy,
	ProcessingAllowanceScope
} from './allowance';

export interface RetainedAudioProcessingLifecyclePort {
	abandonRetainedAudioProcessing(
		command: AbandonRetainedAudioProcessingCommand
	): Promise<Exclude<AbandonRetainedAudioProcessingResult, { status: 'lifecycle_unavailable' }>>;
}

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
