import { command, getRequestEvent, query } from '$app/server';

import { getAuthenticatedCallerForRuntimeTarget } from '$lib/server/auth/runtime';
import { getCampaignRecordServiceApi } from '$lib/server/modules/campaign-record/wiring';

import { createCampaignRecordRemoteHandlers } from './session-materials.adapter';

const defaultHandlers = createCampaignRecordRemoteHandlers({
	campaignRecord: getCampaignRecordServiceApi(),
	getCaller: () => getAuthenticatedCallerForRuntimeTarget(getRequestEvent())
});

export const createCampaign = command('unchecked', (input: unknown) =>
	defaultHandlers.createCampaign(input)
);

export const createCampaignSession = command('unchecked', (input: unknown) =>
	defaultHandlers.createCampaignSession(input)
);

export const listVisibleCampaigns = query('unchecked', (input: unknown) =>
	defaultHandlers.listVisibleCampaigns(input)
);

export const openCampaignSession = query('unchecked', (input: unknown) =>
	defaultHandlers.openCampaignSession(input)
);

export const listVisibleCampaignSessions = query('unchecked', (input: unknown) =>
	defaultHandlers.listVisibleCampaignSessions(input)
);

export const readLatestPublishedSessionRecord = query('unchecked', (input: unknown) =>
	defaultHandlers.readLatestPublishedSessionRecord(input)
);

export const searchDraftTranscript = query('unchecked', (input: unknown) =>
	defaultHandlers.searchDraftTranscript(input)
);

export const readLatestCampaignLogDraftRevision = query('unchecked', (input: unknown) =>
	defaultHandlers.readLatestCampaignLogDraftRevision(input)
);

export const readSessionPublicationReadiness = query('unchecked', (input: unknown) =>
	defaultHandlers.readSessionPublicationReadiness(input)
);

export const readSessionCorrectionDraftReadiness = query('unchecked', (input: unknown) =>
	defaultHandlers.readSessionCorrectionDraftReadiness(input)
);

export const readSessionCorrectedPublicationReadiness = query('unchecked', (input: unknown) =>
	defaultHandlers.readSessionCorrectedPublicationReadiness(input)
);

export const readSessionRecordVersionHistory = query('unchecked', (input: unknown) =>
	defaultHandlers.readSessionRecordVersionHistory(input)
);

export const readUnpublishedSessionDeletionReadiness = query('unchecked', (input: unknown) =>
	defaultHandlers.readUnpublishedSessionDeletionReadiness(input)
);

export const saveCampaignLogDraftRevision = command('unchecked', (input: unknown) =>
	defaultHandlers.saveCampaignLogDraftRevision(input)
);

export const publishSessionRecord = command('unchecked', (input: unknown) =>
	defaultHandlers.publishSessionRecord(input)
);

export const publishCorrectedSessionRecord = command('unchecked', (input: unknown) =>
	defaultHandlers.publishCorrectedSessionRecord(input)
);

export const deleteUnpublishedSessionDraft = command('unchecked', (input: unknown) =>
	defaultHandlers.deleteUnpublishedSessionDraft(input)
);

export const startSessionCorrectionDraft = command('unchecked', (input: unknown) =>
	defaultHandlers.startSessionCorrectionDraft(input)
);

export const correctDraftTranscriptText = command('unchecked', (input: unknown) =>
	defaultHandlers.correctDraftTranscriptText(input)
);

export const mapDraftTranscriptSpeakerLabels = command('unchecked', (input: unknown) =>
	defaultHandlers.mapDraftTranscriptSpeakerLabels(input)
);
