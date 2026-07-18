import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';

import { getLocale, overwriteGetLocale } from '$lib/paraglide/runtime.js';

import LocaleChangeConfirmation from './locale-change-confirmation.svelte';

describe.sequential('LocaleChangeConfirmation', () => {
	it('presents the complete safe decision in French without flags or private content', async () => {
		const previousLocale = getLocale();
		overwriteGetLocale(() => 'fr');
		try {
			const onKeepEditing = vi.fn();
			const screen = await render(LocaleChangeConfirmation, {
				open: true,
				onSaveAndContinue: vi.fn(),
				onKeepEditing,
				onDiscardAndContinue: vi.fn()
			});

			await expect
				.element(screen.getByRole('alertdialog', { name: 'Changer la langue de l’interface ?' }))
				.toBeVisible();
			await expect
				.element(screen.getByRole('button', { name: 'Enregistrer et continuer' }))
				.toBeVisible();
			await expect
				.element(screen.getByRole('button', { name: 'Continuer la modification' }))
				.toBeVisible();
			await expect
				.element(
					screen.getByRole('button', {
						name: 'Abandonner les modifications et changer de langue'
					})
				)
				.toBeVisible();
			expect(document.body.textContent ?? '').not.toContain('Nadia');
			expect(document.body.textContent ?? '').not.toContain('🇫🇷');

			await screen.getByRole('button', { name: 'Continuer la modification' }).click();
			expect(onKeepEditing).toHaveBeenCalledOnce();
		} finally {
			overwriteGetLocale(() => previousLocale);
		}
	});

	it('prevents duplicate decisions while a save is pending', async () => {
		const screen = await render(LocaleChangeConfirmation, {
			open: true,
			saving: true,
			onSaveAndContinue: vi.fn(),
			onKeepEditing: vi.fn(),
			onDiscardAndContinue: vi.fn()
		});

		await expect
			.element(screen.getByRole('button', { name: 'Saving before changing language' }))
			.toBeDisabled();
		await expect.element(screen.getByRole('button', { name: 'Keep editing' })).toBeDisabled();
		await expect
			.element(screen.getByRole('button', { name: 'Discard edits and change language' }))
			.toBeDisabled();
	});
});
