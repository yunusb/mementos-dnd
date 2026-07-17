import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import '../../../routes/layout.css';
import TokenNormalizationEvidence from './__fixtures__/token-normalization-evidence.svelte';

describe('canonical Editorial Ledger tokens', () => {
	afterEach(() => {
		document.documentElement.classList.remove('dark');
		document.documentElement.removeAttribute('data-theme');
	});

	it.each(['light', 'dark'] as const)(
		'renders semantic roles and focus treatment in %s mode',
		async (theme) => {
			document.documentElement.classList.toggle('dark', theme === 'dark');
			document.documentElement.dataset.theme = theme;

			const screen = await render(TokenNormalizationEvidence);
			const record = screen.getByRole('article', { name: 'A bridge held through the storm' });
			const warning = screen.getByRole('region', { name: 'Draft changes are not official yet' });
			const failure = screen.getByRole('region', { name: 'Campaign log needs attention' });
			const input = screen.getByLabelText('Vocabulary hint');

			await expect.element(screen.getByRole('heading', { name: 'The Ashen Coast' })).toBeVisible();
			await expect.element(screen.getByText('Draft ready for review')).toBeVisible();
			await expect.element(record).toBeVisible();
			await expect.element(warning).toBeVisible();
			await expect.element(failure).toBeVisible();

			const recordStyle = getComputedStyle(record.element());
			const warningStyle = getComputedStyle(warning.element());
			const failureStyle = getComputedStyle(failure.element());
			expect(recordStyle.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
			expect(warningStyle.color).not.toBe(failureStyle.color);
			expect(warningStyle.backgroundColor).not.toBe(failureStyle.backgroundColor);

			await input.click();
			await expect.element(input).toHaveFocus();
			const inputStyle = getComputedStyle(input.element());
			expect(inputStyle.boxShadow).not.toBe('none');
		}
	);
});
