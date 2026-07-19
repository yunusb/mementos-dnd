import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';

import '../../../../routes/layout.css';
import LanguageControl from './language-control.svelte';

describe('LanguageControl', () => {
	afterEach(() => {
		document.documentElement.classList.remove('dark');
		document.documentElement.removeAttribute('data-theme');
	});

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

	it('keeps the selected language visibly foregrounded in dark mode', async () => {
		document.documentElement.classList.add('dark');
		document.documentElement.dataset.theme = 'dark';
		const screen = await render(LanguageControl, { locale: 'en' });
		const selector = screen.getByRole('combobox', { name: 'Interface language' });

		await expect.element(selector).toHaveValue('en');
		expect(getComputedStyle(selector.element()).color).toBe('rgb(242, 240, 232)');
	});
});
