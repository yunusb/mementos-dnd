import { describe, expect, it } from 'vitest';

import { classifyReliableUsageSource } from './reliable-usage-backfill';

describe('reliable historical provider usage classification', () => {
	it('aggregates complete transcription facts with one ceiling operation', () => {
		expect(
			classifyReliableUsageSource({
				step: 'transcription',
				expectedCurrency: 'EUR',
				identityStatus: 'resolved',
				alreadyAccounted: false,
				records: [
					record({ audioDurationMillis: 1_001, estimatedCostMinorUnits: 7 }),
					record({
						status: 'failed',
						audioDurationMillis: 999,
						estimatedCostMinorUnits: 3,
						finishedAt: '2026-06-08T12:00:03.000Z'
					})
				]
			})
		).toStrictEqual({
			classification: 'reliable',
			outcome: 'failed',
			processedAudioSeconds: 2,
			costMinorUnits: 10,
			currency: 'EUR',
			occurredAt: '2026-06-08T12:00:03.000Z'
		});
	});

	it('counts an existing provider-attempt mapping without duplicating usage', () => {
		expect(
			classifyReliableUsageSource({
				step: 'campaign_log_generation',
				expectedCurrency: 'EUR',
				identityStatus: 'resolved',
				alreadyAccounted: true,
				records: []
			})
		).toStrictEqual({ classification: 'already_accounted' });
	});

	it.each([
		['missing_source_attempt', { sourceAttemptStatus: 'missing' as const }],
		['missing_identity', { identityStatus: 'missing' as const }],
		['conflicting_identity', { identityStatus: 'conflicting' as const }],
		['missing_provider_records', { records: [] }],
		['unexpected_provider', { records: [record({ providerName: 'fake_local' })] }],
		['missing_provider_model', { records: [record({ providerModel: null })] }],
		['provider_outcome_not_terminal', { records: [record({ status: 'processing' })] }],
		['provider_dispatch_unproven', { records: [record({ providerCorrelationId: null })] }],
		['missing_cost', { records: [record({ estimatedCostMinorUnits: null })] }],
		['currency_mismatch', { records: [record({ costCurrency: 'USD' })] }],
		['missing_audio_duration', { records: [record({ audioDurationMillis: null })] }],
		['missing_finished_at', { records: [record({ finishedAt: null })] }]
	])('marks %s facts ambiguous', (reason, override) => {
		expect(
			classifyReliableUsageSource({
				step: 'transcription',
				expectedCurrency: 'EUR',
				identityStatus: 'resolved',
				alreadyAccounted: false,
				records: [record()],
				...override
			})
		).toStrictEqual({ classification: 'ambiguous', reason });
	});
});

function record(
	override: Partial<{
		status: string;
		providerName: string | null;
		providerModel: string | null;
		providerCorrelationId: string | null;
		audioDurationMillis: number | null;
		estimatedCostMinorUnits: number | null;
		costCurrency: string | null;
		startedAt: string;
		finishedAt: string | null;
	}> = {}
) {
	return {
		status: 'completed',
		providerName: 'mistral_voxtral',
		providerModel: 'voxtral-mini-2507',
		providerCorrelationId: 'provider-correlation',
		audioDurationMillis: 1_000,
		estimatedCostMinorUnits: 5,
		costCurrency: 'EUR',
		startedAt: '2026-06-08T12:00:00.000Z',
		finishedAt: '2026-06-08T12:00:02.000Z',
		...override
	};
}
