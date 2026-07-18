import { describe, expect, it } from 'vitest';

import { authenticatedPersonId } from '$lib/modules/campaign-record/core/domain/value-objects';
import {
	allowancePersonId,
	processedAudioSeconds,
	processingAllowancePolicy,
	processingUsageId,
	allowanceIdempotencyKey,
	moneyMinorUnits
} from '$lib/modules/session-processing/core/api';
import type {
	ProcessingAllowanceLedgerSnapshot,
	ProcessingAllowanceScope
} from '$lib/modules/session-processing/core/allowance';
import { createProcessingAllowanceServiceApi } from '$lib/modules/session-processing/core/api';
import type { ProcessingAllowanceLedgerPort } from '$lib/modules/session-processing/core/spi';
import {
	campaignId,
	campaignSessionId,
	processingAttemptId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import { SessionProcessingServiceAvailabilityPort } from './session-processing-availability-port';

const now = '2026-07-18T12:00:00.000Z';

describe('SessionProcessingServiceAvailabilityPort', () => {
	it('counts caller usage from another campaign while exposing no campaign or monetary facts', async () => {
		const ledger = new InspectOnlyAllowanceLedger();
		ledger.snapshot.userAudioUsage = [
			{
				processedAudioSeconds: processedAudioSeconds(2_400),
				occurredAt: '2026-07-17T12:00:00.000Z'
			}
		];
		const port = availabilityPort(ledger);

		const result = await port.inspectProcessingAvailability({
			personId: authenticatedPersonId('person-member'),
			estimatedAudioSeconds: 1_300
		});

		expect(result).toStrictEqual({
			status: 'user_allowance_unavailable',
			remainingAudioSeconds: 1_200,
			nextAudioRenewalAt: '2026-08-16T12:00:00.000Z'
		});
		expect(ledger.scopes).toStrictEqual([
			{ personId: allowancePersonId('person-member'), currency: 'EUR' }
		]);
		expect(JSON.stringify(result)).not.toMatch(/campaign-other|cost|currency|deployment/i);
	});

	it('reports total current remaining time when the estimate appears to fit', async () => {
		const port = availabilityPort(new InspectOnlyAllowanceLedger());

		await expect(
			port.inspectProcessingAvailability({
				personId: authenticatedPersonId('person-member'),
				estimatedAudioSeconds: 1_800
			})
		).resolves.toStrictEqual({
			status: 'available',
			remainingAudioSeconds: 3_600,
			nextAudioRenewalAt: null
		});
	});
});

function availabilityPort(ledger: ProcessingAllowanceLedgerPort) {
	const service = createProcessingAllowanceServiceApi({
		ledger,
		clock: { now: () => now },
		policy: processingAllowancePolicy({
			rollingWindowSeconds: 30 * 24 * 60 * 60,
			userAudioLimitSeconds: processedAudioSeconds(3_600),
			deploymentCostLimitMinorUnits: moneyMinorUnits(10_000),
			currency: 'EUR'
		})
	});
	return new SessionProcessingServiceAvailabilityPort(service, 'EUR');
}

class InspectOnlyAllowanceLedger implements ProcessingAllowanceLedgerPort {
	readonly scopes: ProcessingAllowanceScope[] = [];
	readonly snapshot: ProcessingAllowanceLedgerSnapshot = {
		userAudioUsage: [],
		activeUserReservedAudioSeconds: processedAudioSeconds(0),
		deploymentCostMinorUnits: moneyMinorUnits(0),
		activeDeploymentReservedCostMinorUnits: moneyMinorUnits(0),
		existingReservation: null,
		existingUsage: null
	};

	async inspectProcessingAllowance(scope: ProcessingAllowanceScope) {
		this.scopes.push(scope);
		return structuredClone(this.snapshot);
	}

	async transactProcessingAllowance() {
		return {
			status: 'reconciled' as const,
			idempotentReplay: true,
			usage: {
				usageId: processingUsageId('usage-unused'),
				personId: allowancePersonId('person-unused'),
				campaignId: campaignId('campaign-unused'),
				sessionId: campaignSessionId('session-unused'),
				jobId: processingJobId('job-unused'),
				attemptId: processingAttemptId('attempt-unused'),
				step: 'transcription' as const,
				idempotencyKey: allowanceIdempotencyKey('unused'),
				outcome: 'succeeded' as const,
				processedAudioSeconds: processedAudioSeconds(0),
				costMinorUnits: moneyMinorUnits(0),
				currency: 'EUR',
				occurredAt: now
			}
		};
	}
}
