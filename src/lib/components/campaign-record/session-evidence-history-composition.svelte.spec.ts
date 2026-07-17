import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import SessionEvidenceHistoryCompositionEvidence from './__fixtures__/session-evidence-history-composition-evidence.svelte';

describe('session Evidence and History organism composition', () => {
	it('keeps long transcript evidence progressively disclosed', async () => {
		expect.hasAssertions();

		const screen = await render(SessionEvidenceHistoryCompositionEvidence, {
			scenario: 'evidence'
		});

		await expect.element(screen.getByRole('heading', { name: 'Draft transcript' })).toBeVisible();
		await expect
			.element(
				screen.getByText(
					'Transcript evidence supports campaign-log review; it is not the official session record.'
				)
			)
			.toBeVisible();
		await expect
			.element(screen.getByText('Keep watch while I open the archive gate.'))
			.toBeVisible();
		await expect
			.element(screen.getByText('Restore the western seal before the lanterns fade.'))
			.not.toBeVisible();

		await screen.getByText('Show full transcript evidence').click();

		await expect
			.element(screen.getByText('Restore the western seal before the lanterns fade.'))
			.toBeVisible();
	});

	it('keeps transcript search inside supporting Evidence', async () => {
		expect.hasAssertions();

		const screen = await render(SessionEvidenceHistoryCompositionEvidence, {
			scenario: 'evidence'
		});

		await screen.getByRole('searchbox', { name: 'Search transcript' }).fill('western seal');
		await screen.getByRole('button', { name: 'Search transcript' }).click();

		await expect.element(screen.getByText('2 matches in draft transcript.')).toBeVisible();
		await expect.element(screen.getByText('Match 1 of 2')).toBeVisible();
		const searchForm = screen.getByRole('form', { name: 'Draft transcript search' });
		await expect
			.element(searchForm.getByText('The western seal is cracked, but the silver key still fits.'))
			.toBeVisible();
	});

	it('keeps the current corrected version first and older History collapsed', async () => {
		expect.hasAssertions();

		const screen = await render(SessionEvidenceHistoryCompositionEvidence, {
			scenario: 'history'
		});

		await expect.element(screen.getByRole('heading', { name: 'Version history' })).toBeVisible();
		await expect.element(screen.getByText('v3 current corrected version')).toBeVisible();
		await expect.element(screen.getByText('Show 2 older official versions')).toBeVisible();
		await expect
			.element(screen.getByText('The party restored the western seal before moonrise.'))
			.not.toBeVisible();

		await screen.getByText('Show 2 older official versions').click();

		await expect
			.element(screen.getByText('The party restored the western seal before moonrise.'))
			.toBeVisible();
	});
});
