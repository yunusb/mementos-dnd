import type {
	ProcessingAllowanceServiceApi,
	SessionProcessingServiceApi
} from '$lib/modules/session-processing/core/api';
import {
	campaignId as processingCampaignId,
	campaignSessionId as processingCampaignSessionId
} from '$lib/modules/session-processing/core/domain/value-objects';
import type {
	SessionProcessingStatusReader,
	SessionProcessingActivationReader,
	SessionProcessingActivationSnapshot,
	SessionProcessingStatusSnapshot,
	SessionProcessingStatusLookup
} from '$lib/modules/campaign-record/core/spi';

export class SessionProcessingServiceStatusReader
	implements SessionProcessingStatusReader, SessionProcessingActivationReader
{
	constructor(
		private readonly sessionProcessing: SessionProcessingServiceApi,
		private readonly allowance?: ProcessingAllowanceServiceApi
	) {}

	async getLatestProcessingStatus(
		lookup: SessionProcessingStatusLookup
	): Promise<SessionProcessingStatusSnapshot | null> {
		const result = await this.sessionProcessing.inspectProcessingStatus({
			campaignId: processingCampaignId(String(lookup.campaignId)),
			sessionId: processingCampaignSessionId(String(lookup.sessionId))
		});

		if (result.status === null) {
			return null;
		}

		return {
			campaignId: lookup.campaignId,
			sessionId: lookup.sessionId,
			jobId: String(result.status.jobId),
			status: result.status.status,
			failedStep: result.status.failedStep,
			failureClass: result.status.failureClass,
			updatedAt: result.status.updatedAt
		};
	}

	async getRetainedAudioProcessingActivation(
		lookup: SessionProcessingStatusLookup
	): Promise<SessionProcessingActivationSnapshot | null> {
		if (this.allowance === undefined) {
			return null;
		}
		const activation = await this.allowance.inspectRetainedAudioProcessingActivation({
			campaignId: processingCampaignId(String(lookup.campaignId)),
			sessionId: processingCampaignSessionId(String(lookup.sessionId))
		});
		return activation === null
			? null
			: {
					campaignId: lookup.campaignId,
					sessionId: lookup.sessionId,
					...activation
				};
	}
}
