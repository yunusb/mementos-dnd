import { command, getRequestEvent, query } from '$app/server';

import { getAuthenticatedCallerFromEvent } from '$lib/server/auth/fake-local';
import { getCampaignRecordServiceApi } from '$lib/server/modules/campaign-record/wiring';

import { createCampaignVocabularyHintRemoteHandlers } from './vocabulary-hints.adapter';

const defaultHandlers = createCampaignVocabularyHintRemoteHandlers({
	campaignRecord: getCampaignRecordServiceApi(),
	getCaller: () => getAuthenticatedCallerFromEvent(getRequestEvent())
});

export const listCampaignVocabularyHints = query('unchecked', (input: unknown) =>
	defaultHandlers.listCampaignVocabularyHints(input)
);

export const addCampaignVocabularyHint = command('unchecked', (input: unknown) =>
	defaultHandlers.addCampaignVocabularyHint(input)
);

export const editCampaignVocabularyHint = command('unchecked', (input: unknown) =>
	defaultHandlers.editCampaignVocabularyHint(input)
);

export const removeCampaignVocabularyHint = command('unchecked', (input: unknown) =>
	defaultHandlers.removeCampaignVocabularyHint(input)
);
