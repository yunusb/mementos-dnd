import { command, getRequestEvent } from '$app/server';

import { getAuthenticatedCallerForRuntimeTarget } from '$lib/server/auth/runtime';
import { getCampaignRecordServiceApi } from '$lib/server/modules/campaign-record/wiring';

import {
	createCampaignRecordProcessingRemoteHandlers,
	createCampaignRecordRetainedAudioRecoveryRemoteHandlers
} from './session-processing.adapter';

const defaultHandlers = createCampaignRecordProcessingRemoteHandlers({
	campaignRecord: getCampaignRecordServiceApi(),
	getCaller: () => getAuthenticatedCallerForRuntimeTarget(getRequestEvent())
});
const retainedAudioRecoveryHandlers = createCampaignRecordRetainedAudioRecoveryRemoteHandlers({
	campaignRecord: getCampaignRecordServiceApi(),
	getCaller: () => getAuthenticatedCallerForRuntimeTarget(getRequestEvent())
});

export const retryFailedProcessingStep = command('unchecked', (input: unknown) =>
	defaultHandlers.retryFailedProcessingStep(input)
);

export const retryRetainedAudioProcessing = command('unchecked', (input: unknown) =>
	retainedAudioRecoveryHandlers.retryRetainedAudioProcessing(input)
);
