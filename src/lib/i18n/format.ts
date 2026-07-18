import { getLocale, type Locale } from '$lib/paraglide/runtime.js';

export type LocaleFormatOptions = {
	locale?: Locale;
};

export type DateTimeFormatOptions = LocaleFormatOptions & {
	timeZone?: string;
};

const intlLocales: Record<Locale, string> = {
	fr: 'fr-FR',
	en: 'en-GB'
};

export function formatDateTime(
	value: Date | string | number,
	options: DateTimeFormatOptions = {}
): string {
	const date = value instanceof Date ? value : new Date(value);
	if (Number.isNaN(date.getTime())) {
		return '—';
	}

	return new Intl.DateTimeFormat(intlLocale(options.locale), {
		dateStyle: 'medium',
		timeStyle: 'short',
		timeZone: options.timeZone
	}).format(date);
}

export function formatDurationSeconds(value: number, options: LocaleFormatOptions = {}): string {
	const totalSeconds = Math.max(0, Math.round(value));
	const hours = Math.floor(totalSeconds / 3_600);
	const minutes = Math.floor((totalSeconds % 3_600) / 60);
	const seconds = totalSeconds % 60;
	const locale = intlLocale(options.locale);
	const parts: string[] = [];

	if (hours > 0) parts.push(formatUnit(hours, 'hour', locale));
	if (minutes > 0) parts.push(formatUnit(minutes, 'minute', locale));
	if (seconds > 0 || parts.length === 0) parts.push(formatUnit(seconds, 'second', locale));

	return parts.join(' ').replaceAll(/\s+/g, ' ');
}

export function formatCount(value: number, options: LocaleFormatOptions = {}): string {
	return new Intl.NumberFormat(intlLocale(options.locale), {
		maximumFractionDigits: 3
	}).format(value);
}

export function formatMoneyMinorUnits(
	minorUnits: number,
	currency: string,
	options: LocaleFormatOptions = {}
): string {
	const formatter = new Intl.NumberFormat(intlLocale(options.locale), {
		style: 'currency',
		currency
	});
	const minorUnitDigits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
	return formatter.format(minorUnits / 10 ** minorUnitDigits);
}

function intlLocale(locale: Locale | undefined): string {
	return intlLocales[locale ?? getLocale()];
}

function formatUnit(value: number, unit: 'hour' | 'minute' | 'second', locale: string): string {
	return new Intl.NumberFormat(locale, {
		style: 'unit',
		unit,
		unitDisplay: 'short'
	}).format(value);
}
