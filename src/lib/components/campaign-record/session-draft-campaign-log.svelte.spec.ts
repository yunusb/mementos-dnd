import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import type {
	RemoteCampaignSessionProcessingStatus,
	RemoteDraftCampaignLog
} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

import SessionDraftCampaignLog from './session-draft-campaign-log.svelte';

describe('SessionDraftCampaignLog', () => {
	it('renders all MVP sections in stable order as draft content', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftCampaignLog, {
			campaignLog: campaignLog(),
			processingStatus: status({ status: 'ready_for_review', label: 'Ready for Review' }),
			hasDraftTranscript: true
		});

		await expect.element(screen.getByRole('heading', { name: 'Draft campaign log' })).toBeVisible();
		await expect.element(screen.getByText('Draft, not official')).toBeVisible();
		await expect.element(screen.getByText('Generated draft material')).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Recap' })).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Key events' })).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'NPCs encountered' })).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Locations visited' })).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Quest updates' })).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Loot / rewards' })).toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Character moments' })).toBeVisible();
		await expect
			.element(screen.getByRole('heading', { name: 'Unresolved questions' }))
			.toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Next-session hooks' })).toBeVisible();
		await expect
			.element(screen.getByText('Use the draft transcript below as supporting material.'))
			.toBeVisible();

		const bodyText = document.body.textContent ?? '';
		expect(bodyText.indexOf('Recap')).toBeLessThan(bodyText.indexOf('Key events'));
		expect(bodyText.indexOf('Key events')).toBeLessThan(bodyText.indexOf('NPCs encountered'));
		expect(bodyText.indexOf('NPCs encountered')).toBeLessThan(
			bodyText.indexOf('Locations visited')
		);
		expect(bodyText.indexOf('Locations visited')).toBeLessThan(bodyText.indexOf('Quest updates'));
		expect(bodyText.indexOf('Quest updates')).toBeLessThan(bodyText.indexOf('Loot / rewards'));
		expect(bodyText.indexOf('Loot / rewards')).toBeLessThan(bodyText.indexOf('Character moments'));
		expect(bodyText.indexOf('Character moments')).toBeLessThan(
			bodyText.indexOf('Unresolved questions')
		);
		expect(bodyText.indexOf('Unresolved questions')).toBeLessThan(
			bodyText.indexOf('Next-session hooks')
		);
	});

	it('renders a section review overview without editing or publication controls', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftCampaignLog, {
			campaignLog: campaignLog(),
			processingStatus: status({ status: 'ready_for_review', label: 'Ready for Review' }),
			hasDraftTranscript: true
		});

		await expect
			.element(screen.getByText('Review generated sections before editing or publication.'))
			.toBeVisible();
		const sectionOverview = screen.getByRole('navigation', {
			name: 'Campaign log section overview'
		});
		await expect.element(sectionOverview).toBeVisible();
		await expect.element(sectionOverview.getByRole('link', { name: 'Recap' })).toBeVisible();
		await expect.element(sectionOverview.getByRole('link', { name: 'Key events' })).toBeVisible();
		await expect
			.element(sectionOverview.getByRole('link', { name: 'NPCs encountered' }))
			.toBeVisible();
		await expect
			.element(sectionOverview.getByRole('link', { name: 'Locations visited' }))
			.toBeVisible();
		await expect
			.element(sectionOverview.getByRole('link', { name: 'Quest updates' }))
			.toBeVisible();
		await expect
			.element(sectionOverview.getByRole('link', { name: 'Loot / rewards' }))
			.toBeVisible();
		await expect
			.element(sectionOverview.getByRole('link', { name: 'Character moments' }))
			.toBeVisible();
		await expect
			.element(sectionOverview.getByRole('link', { name: 'Unresolved questions' }))
			.toBeVisible();
		await expect
			.element(sectionOverview.getByRole('link', { name: 'Next-session hooks' }))
			.toBeVisible();
		await expect.element(screen.getByRole('button', { name: /edit/i })).not.toBeInTheDocument();
		await expect.element(screen.getByRole('button', { name: /save/i })).not.toBeInTheDocument();
		await expect.element(screen.getByRole('button', { name: /publish/i })).not.toBeInTheDocument();
		await expect.element(screen.getByRole('button', { name: /approve/i })).not.toBeInTheDocument();
	});

	it('keeps empty sections visible with explicit empty copy', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftCampaignLog, {
			campaignLog: campaignLog(),
			processingStatus: status({ status: 'ready_for_review', label: 'Ready for Review' }),
			hasDraftTranscript: true
		});

		await expect
			.element(screen.getByText('No loot or rewards detected in this draft.'))
			.toBeVisible();
		await expect.element(screen.getByRole('heading', { name: 'Loot / rewards' })).toBeVisible();
	});

	it('renders uncertainty notes as review context without official-record language', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftCampaignLog, {
			campaignLog: campaignLog(),
			processingStatus: status({ status: 'ready_for_review', label: 'Ready for Review' }),
			hasDraftTranscript: true
		});

		await expect.element(screen.getByRole('heading', { name: 'Needs table review' })).toBeVisible();
		await expect
			.element(screen.getByText('The transcript does not identify who sent the raven warning.'))
			.toBeVisible();
		await expect.element(screen.getByText('Official v2')).not.toBeInTheDocument();
	});

	it('renders source references as review support without transcript text or provider details', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftCampaignLog, {
			campaignLog: campaignLog(),
			processingStatus: status({ status: 'ready_for_review', label: 'Ready for Review' }),
			hasDraftTranscript: true
		});

		await expect.element(screen.getByText('Source: 00:00-00:04')).toBeVisible();
		await expect.element(screen.getByText('Source: transcript segment')).toBeVisible();
		await expect.element(screen.getByText('Source: 00:10-00:16')).toBeVisible();
		await expect.element(screen.getByText('draft transcript text')).not.toBeInTheDocument();
		await expect.element(screen.getByText('provider')).not.toBeInTheDocument();
	});

	it('renders generating state without speculative campaign-log content', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftCampaignLog, {
			campaignLog: null,
			processingStatus: status({
				status: 'generating_campaign_log',
				label: 'Generating Campaign Log'
			}),
			hasDraftTranscript: true
		});

		await expect.element(screen.getByText('Campaign log is not available yet.')).toBeVisible();
		await expect
			.element(
				screen.getByText('The draft transcript is ready. The campaign log is being prepared.')
			)
			.toBeVisible();
		await expect.element(screen.getByText('Return to the chapel')).not.toBeInTheDocument();
	});

	it('renders failed campaign-log generation without provider details or draft content', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftCampaignLog, {
			campaignLog: null,
			processingStatus: status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'campaign_log_generation',
				failedStepLabel: 'Campaign Log Generation'
			}),
			hasDraftTranscript: true
		});

		await expect
			.element(
				screen.getByText('Campaign-log generation failed. No draft campaign log is available.')
			)
			.toBeVisible();
		await expect
			.element(
				screen.getByText(
					'Retry campaign-log generation from the processing status panel. The existing draft transcript remains available below.'
				)
			)
			.toBeVisible();
		await expect.element(screen.getByText('provider')).not.toBeInTheDocument();
		await expect.element(screen.getByText('Return to the chapel')).not.toBeInTheDocument();
	});

	it('hides stale draft content when campaign-log generation is failed', async () => {
		expect.hasAssertions();

		const screen = await render(SessionDraftCampaignLog, {
			campaignLog: campaignLog(),
			processingStatus: status({
				status: 'failed',
				label: 'Failed',
				failedStep: 'campaign_log_generation',
				failedStepLabel: 'Campaign Log Generation'
			}),
			hasDraftTranscript: true
		});

		await expect
			.element(
				screen.getByText('Campaign-log generation failed. No draft campaign log is available.')
			)
			.toBeVisible();
		await expect.element(screen.getByText('Generated draft material')).not.toBeInTheDocument();
		await expect.element(screen.getByText('Return to the chapel')).not.toBeInTheDocument();
	});
});

function campaignLog(overrides: Partial<RemoteDraftCampaignLog> = {}): RemoteDraftCampaignLog {
	return {
		title: 'The ambush at dawn',
		content: 'Generated draft material.',
		updatedAt: '2026-06-12T16:00:00.000Z',
		schemaVersion: 'campaign_log.v1',
		language: 'fr',
		sourceTranscriptReferenceId: 'transcript-draft-session-001',
		isOfficial: false,
		sections: {
			recap: {
				description: 'The party crossed the old bridge before dawn.',
				sourceReferences: [{ startOffsetSeconds: 0, endOffsetSeconds: 4 }]
			},
			keyEvents: [
				{
					title: 'Ravens above the road',
					description: 'The ravens circled while the party approached the bridge.',
					sourceReferences: [{ transcriptSegmentId: 'segment-001' }]
				}
			],
			npcsEncountered: [
				{
					name: 'Ireena',
					description: 'Helped the party interpret the warning.'
				}
			],
			locationsVisited: [
				{
					name: 'Old bridge',
					description: 'A crossing marked by worn pillar runes.'
				}
			],
			questUpdates: [
				{
					title: 'Find the relic',
					description: 'The runes pointed toward the chapel.'
				}
			],
			lootRewards: [],
			characterMoments: [
				{
					title: 'Nadia refused the bargain',
					description: 'Nadia chose not to trade the relic map.',
					involvedNames: ['Nadia']
				}
			],
			unresolvedQuestions: [
				{
					title: 'Raven warning',
					description: 'The sender of the warning remains unknown.'
				}
			],
			nextSessionHooks: [
				{
					title: 'Return to the chapel',
					description: 'Follow the rune clue before nightfall.'
				}
			]
		},
		uncertainties: [
			{
				description: 'The transcript does not identify who sent the raven warning.',
				confidence: 'low',
				sourceReferences: [{ startOffsetSeconds: 10, endOffsetSeconds: 16 }]
			}
		],
		...overrides
	};
}

function status(
	overrides: Partial<RemoteCampaignSessionProcessingStatus>
): RemoteCampaignSessionProcessingStatus {
	return {
		status: 'ready_for_review',
		label: 'Ready for Review',
		updatedAt: '2026-06-12T16:30:00.000Z',
		...overrides
	};
}
