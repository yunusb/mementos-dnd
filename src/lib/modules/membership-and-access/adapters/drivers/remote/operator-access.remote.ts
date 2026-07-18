import { command, getRequestEvent, query } from '$app/server';

import { getAuthenticatedCallerForRuntimeTarget } from '$lib/server/auth/runtime';
import { getConfiguredOperatorAccessRuntime } from '$lib/server/modules/membership-and-access/operator-access-wiring';

import { createOperatorAccessRemoteHandlers } from './operator-access.adapter';

const handlers = createOperatorAccessRemoteHandlers({
	getMembershipAndAccess: () => getConfiguredOperatorAccessRuntime().membershipAndAccess,
	redactor: {
		redactPerson: (personId) => getConfiguredOperatorAccessRuntime().redactor.redactPerson(personId)
	},
	getCaller: () => getAuthenticatedCallerForRuntimeTarget(getRequestEvent())
});

export const inspectOperatorAccess = query(() => handlers.inspectOperatorAccess());

export const changeOperatorAccess = command('unchecked', (input: unknown) =>
	handlers.changeOperatorAccess(input)
);
