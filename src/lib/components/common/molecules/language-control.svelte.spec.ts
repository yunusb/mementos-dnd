import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';

import LanguageControl from './language-control.svelte';

describe('LanguageControl', () => {
	it('shows self-named language choices and exposes the active locale', async () => {
		const screen = await render(LanguageControl, { locale: 'fr' });
		const selector = screen.getByRole('combobox', { name: 'Langue de l’interface' });

		await expect.element(selector).toHaveValue('fr');
		await expect.element(screen.getByRole('option', { name: 'Français' })).toBeInTheDocument();
		await expect.element(screen.getByRole('option', { name: 'English' })).toBeInTheDocument();
	});

	it('requests a guarded locale change from the shared control', async () => {
		const requestLocaleChange = vi.fn(async () => true);
		const screen = await render(LanguageControl, {
			locale: 'fr',
			requestLocaleChange
		});

		await screen.getByRole('combobox', { name: 'Langue de l’interface' }).selectOptions('en');

		expect(requestLocaleChange).toHaveBeenCalledOnce();
		expect(requestLocaleChange).toHaveBeenCalledWith('en');
	});

	it('restores the active locale when a guard rejects the change', async () => {
		const requestLocaleChange = vi.fn(async () => false);
		const screen = await render(LanguageControl, {
			locale: 'fr',
			requestLocaleChange
		});
		const selector = screen.getByRole('combobox', { name: 'Langue de l’interface' });

		await selector.selectOptions('en');

		await expect.element(selector).toHaveValue('fr');
		await expect.element(selector).toHaveFocus();
	});
});
