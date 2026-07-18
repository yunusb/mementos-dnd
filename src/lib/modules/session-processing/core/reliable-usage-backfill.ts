export type HistoricalProcessingStep = 'transcription' | 'campaign_log_generation';

export type HistoricalUsageIdentityStatus = 'resolved' | 'missing' | 'conflicting';

export interface HistoricalProviderUsageRecord {
	status: string;
	providerName: string | null;
	providerModel: string | null;
	providerCorrelationId: string | null;
	audioDurationMillis: number | null;
	estimatedCostMinorUnits: number | null;
	costCurrency: string | null;
	startedAt: string;
	finishedAt: string | null;
}

export type HistoricalUsageAmbiguityReason =
	| 'missing_identity'
	| 'conflicting_identity'
	| 'missing_source_attempt'
	| 'missing_provider_records'
	| 'unexpected_provider'
	| 'missing_provider_model'
	| 'provider_outcome_not_terminal'
	| 'provider_dispatch_unproven'
	| 'missing_cost'
	| 'currency_mismatch'
	| 'missing_audio_duration'
	| 'invalid_numeric_fact'
	| 'missing_finished_at';

export type HistoricalUsageClassification =
	| { classification: 'already_accounted' }
	| { classification: 'ambiguous'; reason: HistoricalUsageAmbiguityReason }
	| {
			classification: 'reliable';
			outcome: 'succeeded' | 'failed';
			processedAudioSeconds: number;
			costMinorUnits: number;
			currency: string;
			occurredAt: string;
	  };

export function classifyReliableUsageSource(input: {
	step: HistoricalProcessingStep;
	expectedCurrency: string;
	identityStatus: HistoricalUsageIdentityStatus;
	sourceAttemptStatus?: 'resolved' | 'missing';
	alreadyAccounted: boolean;
	records: readonly HistoricalProviderUsageRecord[];
}): HistoricalUsageClassification {
	if (input.alreadyAccounted) {
		return { classification: 'already_accounted' };
	}
	if (input.sourceAttemptStatus === 'missing') {
		return { classification: 'ambiguous', reason: 'missing_source_attempt' };
	}
	if (input.identityStatus !== 'resolved') {
		return {
			classification: 'ambiguous',
			reason: input.identityStatus === 'missing' ? 'missing_identity' : 'conflicting_identity'
		};
	}
	if (input.records.length === 0) {
		return { classification: 'ambiguous', reason: 'missing_provider_records' };
	}

	const expectedProvider = input.step === 'transcription' ? 'mistral_voxtral' : 'mistral';
	if (input.records.some((record) => record.providerName !== expectedProvider)) {
		return { classification: 'ambiguous', reason: 'unexpected_provider' };
	}
	if (
		input.records.some(
			(record) => record.providerModel === null || record.providerModel.trim().length === 0
		)
	) {
		return { classification: 'ambiguous', reason: 'missing_provider_model' };
	}
	if (input.records.some((record) => !isTerminalStatus(record.status))) {
		return { classification: 'ambiguous', reason: 'provider_outcome_not_terminal' };
	}
	if (
		input.records.some(
			(record) =>
				record.providerCorrelationId === null || record.providerCorrelationId.trim().length === 0
		)
	) {
		return { classification: 'ambiguous', reason: 'provider_dispatch_unproven' };
	}
	if (input.records.some((record) => record.estimatedCostMinorUnits === null)) {
		return { classification: 'ambiguous', reason: 'missing_cost' };
	}
	if (input.records.some((record) => record.costCurrency !== input.expectedCurrency)) {
		return { classification: 'ambiguous', reason: 'currency_mismatch' };
	}
	if (
		input.step === 'transcription' &&
		input.records.some((record) => record.audioDurationMillis === null)
	) {
		return { classification: 'ambiguous', reason: 'missing_audio_duration' };
	}
	if (
		input.records.some(
			(record) =>
				!isNonNegativeInteger(record.estimatedCostMinorUnits) ||
				(input.step === 'transcription' && !isNonNegativeInteger(record.audioDurationMillis))
		)
	) {
		return { classification: 'ambiguous', reason: 'invalid_numeric_fact' };
	}
	if (input.records.some((record) => !isValidInstant(record.finishedAt))) {
		return { classification: 'ambiguous', reason: 'missing_finished_at' };
	}

	const audioDurationMillis = input.records.reduce(
		(sum, record) => sum + (record.audioDurationMillis ?? 0),
		0
	);
	const costMinorUnits = input.records.reduce(
		(sum, record) => sum + (record.estimatedCostMinorUnits ?? 0),
		0
	);
	const occurredAt = input.records
		.map((record) => record.finishedAt as string)
		.reduce((latest, candidate) => (candidate > latest ? candidate : latest));

	return {
		classification: 'reliable',
		outcome: input.records.every((record) => record.status === 'completed')
			? 'succeeded'
			: 'failed',
		processedAudioSeconds:
			input.step === 'transcription' ? Math.ceil(audioDurationMillis / 1_000) : 0,
		costMinorUnits,
		currency: input.expectedCurrency,
		occurredAt
	};
}

function isTerminalStatus(status: string): boolean {
	return status === 'completed' || status === 'failed';
}

function isNonNegativeInteger(value: number | null): value is number {
	return value !== null && Number.isSafeInteger(value) && value >= 0;
}

function isValidInstant(value: string | null): value is string {
	return value !== null && value.length > 0 && Number.isFinite(Date.parse(value));
}
