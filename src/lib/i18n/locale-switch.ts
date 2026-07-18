import { setLocale, type Locale } from '$lib/paraglide/runtime';

export type LocaleChangeGuard = (locale: Locale) => boolean | Promise<boolean>;
export type ApplyLocale = (locale: Locale) => void | Promise<void>;

const localeChangeGuards = new Set<LocaleChangeGuard>();
let localeChangeRequestInFlight = false;

export function registerLocaleChangeGuard(guard: LocaleChangeGuard): () => void {
	localeChangeGuards.add(guard);

	return () => {
		localeChangeGuards.delete(guard);
	};
}

export async function requestInterfaceLocaleChange(
	locale: Locale,
	applyLocale: ApplyLocale = setLocale
): Promise<boolean> {
	if (localeChangeRequestInFlight) {
		return false;
	}

	localeChangeRequestInFlight = true;
	try {
		for (const guard of localeChangeGuards) {
			if (!(await guard(locale))) {
				return false;
			}
		}

		await applyLocale(locale);
		return true;
	} finally {
		localeChangeRequestInFlight = false;
	}
}
