import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import '../../../routes/layout.css';
import CampaignMoleculeEvidence from './__fixtures__/campaign-molecule-evidence.svelte';

describe('Campaign Record molecules', () => {
	afterEach(() => {
		document.documentElement.classList.remove('dark');
		document.documentElement.removeAttribute('data-theme');
	});

	it.each(['light', 'dark'] as const)(
		'preserves alert, surface, field-note, and action-summary semantics in %s mode',
		async (theme) => {
			document.documentElement.classList.toggle('dark', theme === 'dark');
			document.documentElement.dataset.theme = theme;

			const screen = await render(CampaignMoleculeEvidence);
			const officialStatus = screen.getByRole('status', { name: 'Official update' });
			const blockedAlert = screen.getByRole('alert', { name: 'Processing failed' });
			const record = screen.getByRole('article', { name: 'Current campaign record' });
			const summary = screen.getByRole('region', { name: 'Publish official record' });
			const ledgerRow = screen.getByRole('listitem', { name: 'Session 07: Stormwatch' });
			const fieldNote = screen.getByTestId('campaign-field-note');

			await expect.element(officialStatus).toHaveAttribute('data-tone', 'official');
			await expect.element(blockedAlert).toHaveAttribute('data-tone', 'blocked');
			await expect.element(summary).toBeVisible();
			await expect.element(ledgerRow).toBeVisible();
			await expect.element(screen.getByText('Review draft')).toBeVisible();
			await expect
				.element(screen.getByRole('heading', { name: 'Publish official record', level: 2 }))
				.toBeVisible();
			await expect.element(screen.getByText('Create official version 3')).toBeVisible();
			await expect
				.element(screen.getByText('Review the retained evidence before publishing.'))
				.toBeVisible();

			const officialStyle = getComputedStyle(officialStatus.element());
			const blockedStyle = getComputedStyle(blockedAlert.element());
			const recordStyle = getComputedStyle(record.element());
			const noteStyle = getComputedStyle(fieldNote.element());

			expect(officialStyle.backgroundColor).not.toBe(blockedStyle.backgroundColor);
			expect(recordStyle.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
			expect(noteStyle.borderLeftWidth).toBe('2px');
			expect(record.element().classList.contains('campaign-document-surface')).toBe(false);
			expect(fieldNote.element().classList.contains('campaign-field-note')).toBe(false);
		}
	);
});
