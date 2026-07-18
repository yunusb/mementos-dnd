import type { ProcessingAvailabilityPort } from '$lib/modules/campaign-record/core/spi';
import {
	allowancePersonId,
	currencyCode,
	moneyMinorUnits,
	processedAudioSeconds,
	type ProcessingAllowanceServiceApi
} from '$lib/modules/session-processing/core/api';

export class SessionProcessingServiceAvailabilityPort implements ProcessingAvailabilityPort {
	private readonly currency: string;

	constructor(
		private readonly sessionProcessing: ProcessingAllowanceServiceApi,
		currency: string
	) {
		this.currency = currencyCode(currency);
	}

	async inspectProcessingAvailability(
		request: Parameters<ProcessingAvailabilityPort['inspectProcessingAvailability']>[0]
	) {
		const availability = await this.sessionProcessing.inspectProcessingAllowance({
			personId: allowancePersonId(request.personId),
			requestedAudioSeconds: processedAudioSeconds(0),
			requestedCostMinorUnits: moneyMinorUnits(0),
			currency: this.currency
		});
		if (availability.status === 'deployment_ceiling_reached') {
			return { status: 'processing_temporarily_unavailable' as const };
		}

		return {
			status:
				request.estimatedAudioSeconds !== null &&
				request.estimatedAudioSeconds > availability.remainingAudioSeconds
					? ('user_allowance_unavailable' as const)
					: ('available' as const),
			remainingAudioSeconds: Number(availability.remainingAudioSeconds),
			nextAudioRenewalAt: availability.nextAudioRenewalAt
		};
	}
}
