import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import SessionOfficialChronicle from './session-official-chronicle.svelte';

describe('SessionOfficialChronicle', () => {
	it('renders the official record as a complete numbered Chronicle without private references', async () => {
		expect.hasAssertions();

		const screen = await render(SessionOfficialChronicle, {
			publishedRecord: {
				recordId: 'published-record-private-001',
				campaignId: 'campaign-private-001',
				sessionId: 'session-private-001',
				versionNumber: 3,
				title: 'The Lantern Vault',
				publishedAt: '2026-07-17T18:00:00.000Z',
				isOfficial: true,
				body: [
					'Recap\nThe party sealed the lantern vault.',
					'Key events\nThe western seal was restored.',
					'NPCs encountered\nArchivist Vale offered a warning.',
					'Locations visited\nThe lantern vault.',
					'Quest updates\nReturn the silver key.',
					'Loot / rewards\nA moon-silver compass.',
					'Character moments\nMira kept watch at the gate.',
					'Unresolved questions\nWho opened the first seal?',
					'Next-session hooks\nFollow the compass north.'
				].join('\n\n')
			}
		});

		await expect
			.element(screen.getByRole('region', { name: 'Official session record' }))
			.toBeVisible();
		await expect.element(screen.getByText('Official v3')).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'The Lantern Vault' })).toBeVisible();
		expect(document.querySelectorAll('[data-official-chronicle-section-index]')).toHaveLength(9);
		expect(
			Array.from(
				document.querySelectorAll<HTMLElement>('[data-official-chronicle-section-index]')
			).map((section) => section.dataset.officialChronicleSectionIndex)
		).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09']);
		expect(document.body.textContent ?? '').not.toContain('published-record-private-001');
		expect(document.body.textContent ?? '').not.toContain('campaign-private-001');
		expect(document.body.textContent ?? '').not.toContain('session-private-001');
	});

	it('keeps every Chronicle section present when an older official body is incomplete', async () => {
		expect.hasAssertions();

		const screen = await render(SessionOfficialChronicle, {
			publishedRecord: {
				recordId: 'published-record-legacy',
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				versionNumber: 1,
				title: 'Legacy record',
				publishedAt: '2026-06-20T18:00:00.000Z',
				isOfficial: true,
				body: 'A legacy summary without section labels.'
			}
		});

		await expect
			.element(screen.getByText('A legacy summary without section labels.'))
			.toBeVisible();
		await expect
			.element(screen.getByText('No entries recorded in this official version.').first())
			.toBeVisible();
		expect(document.querySelectorAll('[data-official-chronicle-section-index]')).toHaveLength(9);
	});
});
