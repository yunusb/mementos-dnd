import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import type {
	RemoteCampaignSessionProcessingStatus,
	RemoteDraftTranscript
} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';
import { getLocale, overwriteGetLocale, type Locale } from '$lib/paraglide/runtime.js';

import SessionDraftTranscript from './session-draft-transcript.svelte';
import SessionOfficialChronicle from './session-official-chronicle.svelte';

describe.sequential('campaign record localization matrix', () => {
	it('renders French evidence chrome and locale formatting without changing private content', async () => {
		const restoreLocale = useLocale('fr');
		try {
			const privateSpeaker = 'Speaker of the Ember Court';
			const privateText = 'The rune reads: Leave the moonlit key untouched.';
			const screen = await render(SessionDraftTranscript, {
				transcript: transcript(privateSpeaker, privateText),
				processingStatus: processingStatus()
			});

			await expect
				.element(screen.getByRole('heading', { name: 'Transcription provisoire' }))
				.toBeVisible();
			await expect.element(screen.getByText('Pièce justificative provisoire')).toBeVisible();
			await expect.element(screen.getByText('Mis à jour 12 juin 2026, 15:00')).toBeVisible();
			await expect.element(screen.getByText(privateSpeaker)).toBeVisible();
			await expect.element(screen.getByText(privateText)).toBeVisible();
			await expect
				.element(screen.getByRole('heading', { name: 'Draft transcript' }))
				.not.toBeInTheDocument();
		} finally {
			restoreLocale();
		}
	});

	it('renders English official chrome while preserving generated record lines', async () => {
		const restoreLocale = useLocale('en');
		try {
			const privateTitle = 'La veillée des cendres';
			const privateLine = 'Éloïse confie la clé de lune à Maël.';
			const screen = await render(SessionOfficialChronicle, {
				publishedRecord: {
					recordId: 'record-private-001',
					campaignId: 'campaign-private-001',
					sessionId: 'session-private-001',
					versionNumber: 2,
					title: privateTitle,
					body: `Recap\n${privateLine}`,
					isOfficial: true,
					publishedAt: '2026-06-12T16:00:00.000Z'
				}
			});

			await expect
				.element(screen.getByRole('heading', { name: 'Official session record' }))
				.toBeVisible();
			await expect.element(screen.getByRole('heading', { name: 'Recap' })).toBeVisible();
			await expect.element(screen.getByText(privateTitle)).toBeVisible();
			await expect.element(screen.getByText(privateLine)).toBeVisible();
			await expect
				.element(screen.getByRole('heading', { name: 'Compte rendu officiel de la session' }))
				.not.toBeInTheDocument();
		} finally {
			restoreLocale();
		}
	});
});

function useLocale(locale: Locale): () => void {
	const previousLocale = getLocale();
	overwriteGetLocale(() => locale);
	return () => overwriteGetLocale(() => previousLocale);
}

function transcript(speaker: string, text: string): RemoteDraftTranscript {
	return {
		content: text,
		language: 'en',
		updatedAt: '2026-06-12T15:00:00.000Z',
		sourceRawAudioReferenceId: 'raw-audio-private-001',
		speakerLabelState: 'best_effort',
		segments: [
			{
				startOffsetSeconds: 0,
				endOffsetSeconds: 4,
				speakerLabel: { kind: 'named', label: speaker },
				text
			}
		]
	};
}

function processingStatus(): RemoteCampaignSessionProcessingStatus {
	return {
		status: 'ready_for_review',
		label: 'Provider-owned English label must not render',
		updatedAt: '2026-06-12T15:30:00.000Z'
	};
}
