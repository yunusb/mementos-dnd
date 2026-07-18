import { command, getRequestEvent, query } from '$app/server';

import { getAuthenticatedCallerForRuntimeTarget } from '$lib/server/auth/runtime';
import { getConfiguredProcessingSafetyServiceApi } from '$lib/server/modules/session-processing/processing-safety-wiring';

import { createProcessingSafetyRemoteHandlers } from './processing-safety.adapter';

const handlers = createProcessingSafetyRemoteHandlers({
	getProcessingSafety: () => getConfiguredProcessingSafetyServiceApi(),
	getCaller: () => getAuthenticatedCallerForRuntimeTarget(getRequestEvent())
});

export const inspectProcessingSafety = query('unchecked', (input: unknown) =>
	handlers.inspectProcessingSafety(input)
);

export const authorizeOneAttemptOverride = command('unchecked', (input: unknown) =>
	handlers.authorizeOneAttemptOverride(input)
);

export const changeDeploymentCeiling = command('unchecked', (input: unknown) =>
	handlers.changeDeploymentCeiling(input)
);
