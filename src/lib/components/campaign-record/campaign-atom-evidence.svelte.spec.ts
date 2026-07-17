import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import '../../../routes/layout.css';
import CampaignAtomEvidence from './__fixtures__/campaign-atom-evidence.svelte';

const statuses = [
	['Official record', 'official'],
	['Draft ready for review', 'draft'],
	['Processing audio', 'processing'],
	['Supporting material', 'supporting'],
	['Action required', 'blocked']
] as const;

describe('Campaign Record atom evidence', () => {
	afterEach(() => {
		document.documentElement.classList.remove('dark');
		document.documentElement.removeAttribute('data-theme');
	});

	it.each(['light', 'dark'] as const)(
		'renders semantic status, icon, and typography contracts in %s mode',
		async (theme) => {
			document.documentElement.classList.toggle('dark', theme === 'dark');
			document.documentElement.dataset.theme = theme;

			const screen = await render(CampaignAtomEvidence);

			for (const [label, tone] of statuses) {
				const status = screen.getByText(label);
				await expect.element(status).toHaveAttribute('data-tone', tone);
				const style = getComputedStyle(status.element());
				expect(style.borderLeftWidth).toBe('0px');
				expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)');
			}

			for (const [size, expectedWidth] of [
				['sm', '20px'],
				['md', '24px'],
				['lg', '28px']
			] as const) {
				const token = screen.getByTestId(`icon-${size}`).element().querySelector('[data-size]');
				expect(token).toBeInstanceOf(HTMLElement);
				expect(token).toHaveAttribute('data-size', size);
				const style = getComputedStyle(token as HTMLElement);
				expect(style.width).toBe(expectedWidth);
				expect(style.borderLeftWidth).toBe('0px');
				expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)');
			}

			const editorialTitle = screen.getByRole('heading', { name: 'The Ashen Coast' });
			const sectionTitle = screen.getByRole('heading', { name: 'Unfinished business' });
			const kicker = screen.getByText('Campaign identity');
			const metadata = screen.getByText('Folio 07 · reviewed draft');

			expect(getComputedStyle(editorialTitle.element()).fontFamily).toContain('Newsreader');
			expect(getComputedStyle(sectionTitle.element()).fontFamily).toContain('Newsreader');
			expect(getComputedStyle(kicker.element()).fontFamily).toContain('Public Sans');
			expect(getComputedStyle(metadata.element()).fontFamily).toContain('Public Sans');
		}
	);
});
