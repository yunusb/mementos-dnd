import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import SessionChronicleCompositionEvidence from './__fixtures__/session-chronicle-composition-evidence.svelte';

describe('session Chronicle organism composition', () => {
	it('keeps draft review and official publication actions in Chronicle', async () => {
		expect.hasAssertions();

		const screen = await render(SessionChronicleCompositionEvidence, { scenario: 'draft' });

		await expect.element(screen.getByRole('heading', { name: 'Draft campaign log' })).toBeVisible();
		await expect.element(screen.getByRole('button', { name: 'Edit chronicle' })).toBeVisible();
		await expect.element(screen.getByText('Publish official session record')).toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Publish latest saved draft' }))
			.toBeVisible();
	});

	it('keeps the stale-save recovery state visible and focused', async () => {
		expect.hasAssertions();

		const screen = await render(SessionChronicleCompositionEvidence, { scenario: 'stale' });
		await screen.getByRole('button', { name: 'Edit chronicle' }).click();
		await screen.getByRole('textbox', { name: 'Recap' }).fill('A locally corrected recap.');
		await screen.getByRole('button', { name: 'Save draft revision' }).click();

		const conflict = screen.getByRole('alert').filter({ hasText: 'A newer saved draft exists.' });
		await expect.element(conflict).toBeVisible();
		await expect.element(conflict).toHaveFocus();
		await expect
			.element(screen.getByRole('button', { name: 'Load latest saved draft' }))
			.toBeVisible();
	});

	it('keeps an official Chronicle complete and editing-free', async () => {
		expect.hasAssertions();

		const screen = await render(SessionChronicleCompositionEvidence, { scenario: 'official' });

		await expect
			.element(screen.getByRole('region', { name: 'Official session record' }))
			.toBeVisible();
		expect(document.querySelectorAll('[data-official-chronicle-section-index]')).toHaveLength(9);
		await expect
			.element(screen.getByRole('button', { name: 'Edit chronicle' }))
			.not.toBeInTheDocument();
	});

	it('keeps corrected publication next to the active correction draft', async () => {
		expect.hasAssertions();

		const screen = await render(SessionChronicleCompositionEvidence, { scenario: 'corrected' });

		await expect
			.element(screen.getByRole('heading', { name: 'Correction draft', exact: true }))
			.toBeVisible();
		await expect.element(screen.getByText('Corrected publication')).toBeVisible();
		await expect.element(screen.getByText('Create official version 3')).toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Publish corrected version' }))
			.toBeVisible();
	});
});
