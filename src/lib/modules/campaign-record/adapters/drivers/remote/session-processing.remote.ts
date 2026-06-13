import { command, getRequestEvent } from '$app/server';

import { getAuthenticatedCallerFromEvent } from '$lib/server/auth/fake-local';
import { getCampaignRecordServiceApi } from '$lib/server/modules/campaign-record/wiring';

import { createCampaignRecordProcessingRemoteHandlers } from './session-processing.adapter';

const defaultHandlers = createCampaignRecordProcessingRemoteHandlers({
	campaignRecord: getCampaignRecordServiceApi(),
	getCaller: () => getAuthenticatedCallerFromEvent(getRequestEvent())
});

export const retryFailedProcessingStep = command('unchecked', (input: unknown) =>
	defaultHandlers.retryFailedProcessingStep(input)
);
