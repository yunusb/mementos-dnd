export interface AuthenticatedCaller {
	personId: string;
}

export interface FakeLocalAuthEvent {
	locals: App.Locals;
	request: Pick<Request, 'headers'>;
	cookies?: {
		get(name: string): string | undefined;
	};
}

const localPersonCookieName = 'mementos_person_id';
const localPersonHeaderName = 'x-mementos-person-id';

export function getAuthenticatedCallerFromEvent(
	event: FakeLocalAuthEvent
): AuthenticatedCaller | null {
	const personId = firstNonEmptyString(
		event.locals.authenticatedPersonId,
		event.cookies?.get(localPersonCookieName),
		event.request.headers.get(localPersonHeaderName)
	);

	return personId === null ? null : { personId };
}

function firstNonEmptyString(...values: Array<string | null | undefined>): string | null {
	for (const value of values) {
		if (typeof value !== 'string') {
			continue;
		}

		const normalized = value.trim();
		if (normalized.length > 0) {
			return normalized;
		}
	}

	return null;
}
