import * as m from '$lib/paraglide/messages.js';
import type { Locale } from '$lib/paraglide/runtime.js';

export type PresentationErrorCode =
	| 'access_denied'
	| 'dependency_unavailable'
	| 'validation_required'
	| 'stale_conflict'
	| 'rate_limited'
	| 'unknown';

type ErrorMessage = (inputs?: Record<string, never>, options?: { locale?: Locale }) => string;

const messageByCode: Record<PresentationErrorCode, ErrorMessage> = {
	access_denied: m.error_access_denied,
	dependency_unavailable: m.error_dependency_unavailable,
	validation_required: m.error_validation_required,
	stale_conflict: m.error_stale_conflict,
	rate_limited: m.error_rate_limited,
	unknown: m.error_unknown
};

export function presentationErrorMessage(
	code: PresentationErrorCode,
	options: { locale?: Locale } = {}
): string {
	return messageByCode[code](undefined, options);
}
