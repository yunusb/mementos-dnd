import { command, getRequestEvent, query } from '$app/server';

import { getAuthenticatedCallerFromEvent } from '$lib/server/auth/fake-local';
import { getCampaignRecordServiceApi } from '$lib/server/modules/campaign-record/wiring';

import { createCampaignRecordUploadRemoteHandlers } from './session-upload.adapter';

const defaultHandlers = createCampaignRecordUploadRemoteHandlers({
	campaignRecord: getCampaignRecordServiceApi(),
	getCaller: () => getAuthenticatedCallerFromEvent(getRequestEvent())
});

export const initiateSessionAudioUpload = command('unchecked', (input: unknown) =>
	defaultHandlers.initiateSessionAudioUpload(input)
);

export const completeSessionAudioUpload = command('unchecked', (input: unknown) =>
	defaultHandlers.completeSessionAudioUpload(input)
);

export const abortSessionAudioUpload = command('unchecked', (input: unknown) =>
	defaultHandlers.abortSessionAudioUpload(input)
);

export const readSessionAudioUploadState = query('unchecked', (input: unknown) =>
	defaultHandlers.readSessionAudioUploadState(input)
);
