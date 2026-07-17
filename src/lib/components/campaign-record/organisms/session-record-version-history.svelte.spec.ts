import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import SessionRecordVersionHistory from './session-record-version-history.svelte';

describe('SessionRecordVersionHistory', () => {
	it('keeps the corrected current version first and older official versions collapsed', async () => {
		expect.hasAssertions();

		const screen = await render(SessionRecordVersionHistory, {
			campaignId: 'campaign-private-001',
			sessionId: 'session-private-001',
			readSessionRecordVersionHistory: async () => ({
				ok: true,
				history: {
					campaignId: 'campaign-private-001',
					sessionId: 'session-private-001',
					versions: [
						{
							recordId: 'official-private-v3',
							campaignId: 'campaign-private-001',
							sessionId: 'session-private-001',
							versionNumber: 3,
							title: 'The Lantern Vault · corrected',
							body: 'Current corrected account.',
							publishedAt: '2026-07-17T18:30:00.000Z',
							publishedBy: 'member-private-001',
							sourceDraftRevisionId: 'draft-private-v3',
							supportingTranscriptSnapshotReferenceId: 'snapshot-private-v3',
							isOfficial: true,
							current: true,
							correctionSource: {
								correctionDraftRevisionId: 'correction-private-v3',
								sourceOfficialRecord: {
									recordId: 'official-private-v2',
									campaignId: 'campaign-private-001',
									sessionId: 'session-private-001',
									versionNumber: 2,
									title: 'The Lantern Vault',
									publishedAt: '2026-07-17T18:00:00.000Z',
									isOfficial: true
								}
							}
						},
						{
							recordId: 'official-private-v2',
							campaignId: 'campaign-private-001',
							sessionId: 'session-private-001',
							versionNumber: 2,
							title: 'The Lantern Vault',
							body: 'The party restored the western seal before moonrise.',
							publishedAt: '2026-07-17T18:00:00.000Z',
							publishedBy: 'member-private-001',
							sourceDraftRevisionId: 'draft-private-v2',
							supportingTranscriptSnapshotReferenceId: 'snapshot-private-v2',
							isOfficial: true,
							current: false
						},
						{
							recordId: 'official-private-v1',
							campaignId: 'campaign-private-001',
							sessionId: 'session-private-001',
							versionNumber: 1,
							title: 'The first vault account',
							body: 'The table first entered the archive at dusk.',
							publishedAt: '2026-07-10T18:00:00.000Z',
							publishedBy: 'member-private-001',
							sourceDraftRevisionId: 'draft-private-v1',
							supportingTranscriptSnapshotReferenceId: 'snapshot-private-v1',
							isOfficial: true,
							current: false
						}
					]
				}
			})
		});

		await expect.element(screen.getByText('v3 current corrected version')).toBeVisible();
		await expect.element(screen.getByText('Corrected from official v2.')).toBeVisible();
		await expect.element(screen.getByText('Show 2 older official versions')).toBeVisible();
		await expect
			.element(screen.getByText('The party restored the western seal before moonrise.'))
			.not.toBeVisible();

		await screen.getByText('Show 2 older official versions').click();

		await expect
			.element(screen.getByText('The party restored the western seal before moonrise.'))
			.toBeVisible();
		await expect
			.element(screen.getByText('The table first entered the archive at dusk.'))
			.toBeVisible();
		expect(document.body.textContent ?? '').not.toContain('official-private');
		expect(document.body.textContent ?? '').not.toContain('snapshot-private');
		expect(document.body.textContent ?? '').not.toContain('draft-private');
	});

	it('renders a private-safe unavailable state for denied history', async () => {
		expect.hasAssertions();

		const screen = await render(SessionRecordVersionHistory, {
			campaignId: 'campaign-private-denied',
			sessionId: 'session-private-denied',
			readSessionRecordVersionHistory: async () => ({
				ok: false,
				code: 'ACCESS_DENIED',
				accessReason: 'not_campaign_member',
				denialBehavior: 'conceal_resource'
			})
		});

		await expect.element(screen.getByText('Version history unavailable')).toBeVisible();
		await expect
			.element(screen.getByText('Version history is only available to campaign members.'))
			.toBeVisible();
		expect(document.body.textContent ?? '').not.toContain('campaign-private-denied');
		expect(document.body.textContent ?? '').not.toContain('session-private-denied');
	});
});
