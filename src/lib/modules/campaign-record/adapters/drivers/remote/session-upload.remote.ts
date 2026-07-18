import { command, getRequestEvent, query } from '$app/server';

import { getAuthenticatedCallerForRuntimeTarget } from '$lib/server/auth/runtime';
import { getCampaignRecordUploadRuntime } from '$lib/server/modules/campaign-record/wiring';

import { createCampaignRecordUploadRemoteHandlers } from './session-upload.adapter';

const runtime = getCampaignRecordUploadRuntime();
const defaultHandlers = createCampaignRecordUploadRemoteHandlers({
	campaignRecord: runtime.campaignRecord,
	localPartUploader: runtime.localPartUploader,
	getCaller: () => getAuthenticatedCallerForRuntimeTarget(getRequestEvent())
});

export const initiateSessionAudioUpload = command('unchecked', (input: unknown) =>
	defaultHandlers.initiateSessionAudioUpload(input)
);

export const inspectSessionAudioUploadAvailability = query('unchecked', (input: unknown) =>
	defaultHandlers.inspectSessionAudioUploadAvailability(input)
);

export const completeSessionAudioUpload = command('unchecked', (input: unknown) =>
	defaultHandlers.completeSessionAudioUpload(input)
);

export const uploadLocalSessionAudioPart = command('unchecked', (input: unknown) =>
	defaultHandlers.uploadLocalSessionAudioPart(input)
);

export const abortSessionAudioUpload = command('unchecked', (input: unknown) =>
	defaultHandlers.abortSessionAudioUpload(input)
);

export const readSessionAudioUploadState = query('unchecked', (input: unknown) =>
	defaultHandlers.readSessionAudioUploadState(input)
);
