import { describe, expect, it } from 'vitest';

import {
	formatCount,
	formatDateTime,
	formatDurationSeconds,
	formatMoneyMinorUnits
} from './format';
import { presentationErrorMessage, type PresentationErrorCode } from './presentation-errors';

describe('locale-aware presentation formatting', () => {
	it('formats the same timestamp with locale-specific ordering', () => {
		const value = '2026-07-18T08:05:00.000Z';

		expect(formatDateTime(value, { locale: 'fr', timeZone: 'UTC' })).toBe('18 juil. 2026, 08:05');
		expect(formatDateTime(value, { locale: 'en', timeZone: 'UTC' })).toBe('18 Jul 2026, 08:05');
	});

	it('formats durations without changing the underlying seconds', () => {
		expect(formatDurationSeconds(3_661, { locale: 'fr' })).toBe('1 h 1 min 1 s');
		expect(formatDurationSeconds(3_661, { locale: 'en' })).toBe('1 hr 1 min 1 sec');
		expect(formatDurationSeconds(0, { locale: 'fr' })).toBe('0 s');
	});

	it('formats counts and money from raw values', () => {
		expect(formatCount(12_345.5, { locale: 'fr' })).toBe('12 345,5');
		expect(formatCount(12_345.5, { locale: 'en' })).toBe('12,345.5');

		const frenchMoney = formatMoneyMinorUnits(123_450, 'EUR', { locale: 'fr' });
		const englishMoney = formatMoneyMinorUnits(123_450, 'EUR', { locale: 'en' });
		expect(frenchMoney).toContain('1 234,50');
		expect(englishMoney).toContain('1,234.50');
		expect(frenchMoney).not.toBe(englishMoney);
	});

	it('respects the currency minor-unit scale', () => {
		expect(formatMoneyMinorUnits(123_450, 'JPY', { locale: 'en' })).toContain('123,450');
	});

	it('uses a stable fallback for invalid presentation dates', () => {
		expect(formatDateTime('not-a-date', { locale: 'fr' })).toBe('—');
	});
});

describe('typed presentation error mapping', () => {
	it.each<[PresentationErrorCode, string, string]>([
		[
			'access_denied',
			'Vous n’avez pas accès à cet espace.',
			'You do not have access to this workspace.'
		],
		[
			'dependency_unavailable',
			'Ce service est temporairement indisponible.',
			'This service is temporarily unavailable.'
		],
		[
			'validation_required',
			'Vérifiez les informations requises.',
			'Check the required information.'
		],
		[
			'stale_conflict',
			'Cette version a changé. Actualisez avant de réessayer.',
			'This version changed. Refresh before trying again.'
		],
		[
			'rate_limited',
			'Trop de tentatives. Réessayez plus tard.',
			'Too many attempts. Try again later.'
		],
		['unknown', 'Une erreur inattendue est survenue.', 'An unexpected error occurred.']
	])('maps %s without leaking raw codes', (code, french, english) => {
		expect(presentationErrorMessage(code, { locale: 'fr' })).toBe(french);
		expect(presentationErrorMessage(code, { locale: 'en' })).toBe(english);
	});
});
