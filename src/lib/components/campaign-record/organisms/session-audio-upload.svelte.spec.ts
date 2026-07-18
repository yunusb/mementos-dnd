import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';

import type {
	ReadSessionAudioUploadStateRemoteResult,
	RemoteSessionAudioUpload,
	InspectSessionAudioUploadAvailabilityRemoteResult
} from '$lib/modules/campaign-record/adapters/drivers/remote/session-upload.adapter';
import { getLocale, overwriteGetLocale } from '$lib/paraglide/runtime.js';

import SessionAudioUpload from './session-audio-upload.svelte';

describe.sequential('SessionAudioUpload availability and accepted states', () => {
	beforeEach(() => {
		localStorage.clear();
		document.documentElement.classList.remove('dark');
		document.documentElement.removeAttribute('data-theme');
		overwriteGetLocale(() => 'en');
	});

	afterEach(async () => {
		localStorage.clear();
		document.documentElement.classList.remove('dark');
		document.documentElement.removeAttribute('data-theme');
		overwriteGetLocale(() => 'en');
		await page.viewport(1280, 900);
	});

	it('keeps a stable loading row, then shows caller-only remaining time before selection', async () => {
		let resolveAvailability!: (result: InspectSessionAudioUploadAvailabilityRemoteResult) => void;
		const inspectAvailability = vi.fn(
			() =>
				new Promise<InspectSessionAudioUploadAvailabilityRemoteResult>((resolve) => {
					resolveAvailability = resolve;
				})
		);
		const screen = await render(SessionAudioUpload, {
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			inspectAvailability
		});

		await expect.element(screen.getByText('Checking processing availability…')).toBeVisible();
		const availabilityStatus = screen.getByRole('status', { name: 'Processing availability' });
		await expect.element(availabilityStatus).toHaveAttribute('aria-live', 'polite');
		const fileInput = screen.getByLabelText('Session audio file');
		fileInput.element().focus();
		await expect.element(fileInput).toHaveFocus();
		resolveAvailability(
			availability({
				state: 'indeterminate',
				estimatedAudioSeconds: null,
				remainingAudioSeconds: 15_600,
				nextAudioRenewalAt: '2026-07-21T16:30:00.000Z'
			})
		);

		await expect.element(screen.getByText('Processing availability')).toBeVisible();
		await expect.element(screen.getByText(/4 hrs 20 mins remaining/i)).toBeVisible();
		await expect.element(fileInput).toHaveFocus();
		expect(inspectAvailability).toHaveBeenCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			estimatedAudioSeconds: null
		});
		expect(document.body.textContent ?? '').not.toMatch(
			/price|provider|deployment|other campaign/i
		);
	});

	it('compares a long selected filename with approximate duration and refreshes before start', async () => {
		const inspectAvailability = vi.fn(async (input: { estimatedAudioSeconds: number | null }) =>
			availability({
				state: input.estimatedAudioSeconds === null ? 'indeterminate' : 'appears_available',
				estimatedAudioSeconds: input.estimatedAudioSeconds,
				remainingAudioSeconds: 7_200,
				nextAudioRenewalAt: null
			})
		);
		const initiateUpload = vi.fn(async () => ({
			ok: false as const,
			code: 'PROCESSING_AVAILABILITY_UNAVAILABLE' as const
		}));
		const screen = await render(SessionAudioUpload, {
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			inspectAvailability,
			estimateAudioDuration: async () => 3_600,
			initiateUpload
		});
		const fileName =
			'the-very-long-private-recording-name-that-must-not-push-the-action-off-screen.webm';
		await screen
			.getByLabelText('Session audio file')
			.upload(new File(['private bytes'], fileName, { type: 'audio/webm' }));

		await expect.element(screen.getByText(fileName, { exact: false })).toBeVisible();
		await expect.element(screen.getByText(/Approximately 1 hr/i)).toBeVisible();
		await expect.element(screen.getByText(/appears to fit/i)).toBeVisible();
		const start = screen.getByRole('button', { name: 'Start upload' });
		await expect.element(start).toBeEnabled();
		await start.click();

		await expect.element(screen.getByText(/temporarily unavailable/i)).toBeVisible();
		expect(inspectAvailability).toHaveBeenLastCalledWith({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			estimatedAudioSeconds: 3_600
		});
		expect(initiateUpload).toHaveBeenCalledWith(
			expect.objectContaining({ estimatedAudioSeconds: 3_600 })
		);
	});

	it('does not announce upload progress while the final advisory preflight is pending', async () => {
		let inspectionCount = 0;
		let resolvePreflight!: (result: InspectSessionAudioUploadAvailabilityRemoteResult) => void;
		const inspectAvailability = vi.fn(async (input: { estimatedAudioSeconds: number | null }) => {
			inspectionCount += 1;
			if (inspectionCount < 3) {
				return availability({
					state: input.estimatedAudioSeconds === null ? 'indeterminate' : 'appears_available',
					estimatedAudioSeconds: input.estimatedAudioSeconds,
					remainingAudioSeconds: 7_200,
					nextAudioRenewalAt: null
				});
			}
			return new Promise<InspectSessionAudioUploadAvailabilityRemoteResult>((resolve) => {
				resolvePreflight = resolve;
			});
		});
		const initiateUpload = vi.fn(async () => ({
			ok: false as const,
			code: 'PROCESSING_AVAILABILITY_UNAVAILABLE' as const
		}));
		const screen = await render(SessionAudioUpload, {
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			inspectAvailability,
			estimateAudioDuration: async () => 3_600,
			initiateUpload
		});
		await screen
			.getByLabelText('Session audio file')
			.upload(new File(['private bytes'], 'preflight.webm', { type: 'audio/webm' }));
		await screen.getByRole('button', { name: 'Start upload' }).click();

		expect(inspectAvailability).toHaveBeenCalledTimes(3);
		expect(
			screen.getByRole('status', { name: 'Processing availability' }).element().textContent
		).toContain('Checking this recording against your processing availability');
		await expect.element(screen.getByText('Upload in progress')).not.toBeInTheDocument();
		expect(initiateUpload).not.toHaveBeenCalled();

		resolvePreflight(
			availability({
				state: 'appears_available',
				estimatedAudioSeconds: 3_600,
				remainingAudioSeconds: 7_200,
				nextAudioRenewalAt: null
			})
		);
		await expect.element(screen.getByText(/temporarily unavailable/i)).toBeVisible();
	});

	it('keeps the file and removes upload start when the estimate is known insufficient', async () => {
		await page.viewport(390, 844);
		document.documentElement.classList.add('dark');
		const initiateUpload = vi.fn();
		const screen = await render(SessionAudioUpload, {
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			inspectAvailability: async (input: { estimatedAudioSeconds: number | null }) =>
				availability({
					state: input.estimatedAudioSeconds === null ? 'indeterminate' : 'known_insufficient',
					estimatedAudioSeconds: input.estimatedAudioSeconds,
					remainingAudioSeconds: 4_200,
					nextAudioRenewalAt: '2026-07-21T16:30:00.000Z'
				}),
			estimateAudioDuration: async () => 13_320,
			initiateUpload
		});
		await screen
			.getByLabelText('Session audio file')
			.upload(new File(['private bytes'], 'selected-session.m4a', { type: 'audio/mp4' }));

		await expect.element(screen.getByText('selected-session.m4a', { exact: false })).toBeVisible();
		await expect.element(screen.getByText(/3 hrs 42 mins/i)).toBeVisible();
		await expect.element(screen.getByText(/1 hr 10 mins/i)).toBeVisible();
		await expect.element(screen.getByText('No audio has been uploaded.')).toBeVisible();
		await expect
			.element(screen.getByRole('button', { name: 'Start upload' }))
			.not.toBeInTheDocument();
		expect(initiateUpload).not.toHaveBeenCalled();
		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);
	});

	it('preserves indeterminate selection and distinguishes a temporary request throttle', async () => {
		const initiateUpload = vi.fn(async () => ({
			ok: false as const,
			code: 'REQUEST_THROTTLED' as const,
			retryAt: '2026-07-18T12:00:30.000Z'
		}));
		const screen = await render(SessionAudioUpload, {
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			inspectAvailability: async () =>
				availability({
					state: 'indeterminate',
					estimatedAudioSeconds: null,
					remainingAudioSeconds: 4_200,
					nextAudioRenewalAt: null
				}),
			estimateAudioDuration: async () => null,
			initiateUpload
		});
		await screen
			.getByLabelText('Session audio file')
			.upload(new File(['private bytes'], 'duration-unavailable.ogg', { type: 'audio/ogg' }));

		await expect.element(screen.getByText(/duration could not be estimated/i)).toBeVisible();
		await screen.getByRole('button', { name: 'Start upload' }).click();
		await expect.element(screen.getByText(/temporarily limited/i)).toBeVisible();
		await expect.element(screen.getByText('No audio has been uploaded.')).toBeVisible();
		await expect
			.element(screen.getByText('duration-unavailable.ogg', { exact: false }))
			.toBeVisible();
		await expect.element(screen.getByRole('button', { name: 'Try upload again' })).toBeVisible();
		expect(document.body.textContent ?? '').not.toMatch(
			/allowance exhausted|upload limit reached/i
		);
	});

	it('localizes dependency and access states without exposing allowance or selected-file facts', async () => {
		const previousLocale = getLocale();
		overwriteGetLocale(() => 'fr');
		try {
			const unavailable = await render(SessionAudioUpload, {
				campaignId: 'campaign-private',
				sessionId: 'session-private',
				inspectAvailability: async () => ({
					ok: false,
					code: 'PROCESSING_AVAILABILITY_UNAVAILABLE'
				})
			});
			await expect
				.element(unavailable.getByText('Disponibilité temporairement inaccessible'))
				.toBeVisible();
			await expect
				.element(unavailable.getByRole('button', { name: 'Vérifier à nouveau' }))
				.toBeVisible();
			unavailable.unmount();

			const denied = await render(SessionAudioUpload, {
				campaignId: 'campaign-private',
				sessionId: 'session-private',
				inspectAvailability: async () => ({
					ok: false,
					code: 'ACCESS_DENIED',
					accessReason: 'not_campaign_member',
					denialBehavior: 'conceal_resource'
				})
			});
			await expect.element(denied.getByText('Téléversement indisponible')).toBeVisible();
			await expect
				.element(denied.getByLabelText('Fichier audio de la session'))
				.not.toBeInTheDocument();
			expect(document.body.textContent ?? '').not.toMatch(
				/campaign-private|session-private|restant|audio\.ogg/i
			);
			denied.unmount();

			const localizedTiming = await render(SessionAudioUpload, {
				campaignId: 'campaign-localized',
				sessionId: 'session-localized',
				inspectAvailability: async () =>
					availability({
						state: 'indeterminate',
						estimatedAudioSeconds: null,
						remainingAudioSeconds: 4_200,
						nextAudioRenewalAt: '2026-07-21T16:30:00.000Z'
					})
			});
			await expect.element(localizedTiming.getByText(/21 juil\. 2026/)).toBeVisible();
		} finally {
			overwriteGetLocale(() => previousLocale);
		}
	});

	it('conceals a previously selected private filename if access is denied on refresh', async () => {
		let inspectionCount = 0;
		const privateFileName = 'private-table-recording-after-membership-revocation.ogg';
		const screen = await render(SessionAudioUpload, {
			campaignId: 'campaign-private',
			sessionId: 'session-private',
			inspectAvailability: async () => {
				inspectionCount += 1;
				return inspectionCount === 1
					? availability({
							state: 'indeterminate',
							estimatedAudioSeconds: null,
							remainingAudioSeconds: 4_200,
							nextAudioRenewalAt: null
						})
					: {
							ok: false as const,
							code: 'ACCESS_DENIED' as const,
							accessReason: 'not_campaign_member' as const,
							denialBehavior: 'conceal_resource' as const
						};
			},
			estimateAudioDuration: async () => 600
		});
		await screen
			.getByLabelText('Session audio file')
			.upload(new File(['private bytes'], privateFileName, { type: 'audio/ogg' }));

		await expect.element(screen.getByText('Upload unavailable')).toBeVisible();
		await expect
			.element(screen.getByText(privateFileName, { exact: false }))
			.not.toBeInTheDocument();
		await expect.element(screen.getByLabelText('Session audio file')).not.toBeInTheDocument();
		expect(document.body.textContent ?? '').not.toContain('campaign-private');
		expect(document.body.textContent ?? '').not.toContain('session-private');
	});

	it('keeps the accepted upload compact until replacement is explicitly requested', async () => {
		expect.hasAssertions();
		const campaignId = 'campaign-m001';
		const sessionId = 'session-001';
		const uploadAttemptId = 'upload-attempt-001';
		localStorage.setItem(
			`mementos:session-audio-upload:${campaignId}:${sessionId}`,
			uploadAttemptId
		);
		const readUploadState = vi.fn(
			async (): Promise<ReadSessionAudioUploadStateRemoteResult> => ({
				ok: true,
				upload: acceptedUpload({ campaignId, sessionId, uploadAttemptId })
			})
		);

		const screen = await render(SessionAudioUpload, {
			campaignId,
			sessionId,
			readUploadState
		});

		await expect.element(screen.getByText('Upload accepted')).toBeVisible();
		await expect.element(screen.getByText(/table-session\.webm/)).toBeVisible();
		await expect.element(screen.getByLabelText('Session audio file')).not.toBeInTheDocument();
		await expect
			.element(screen.getByRole('button', { name: 'Start upload' }))
			.not.toBeInTheDocument();

		const replacementAction = screen.getByRole('button', {
			name: 'Choose replacement recording'
		});
		await expect.element(replacementAction).toBeVisible();
		await replacementAction.click();

		const fileInput = screen.getByLabelText('Session audio file');
		await expect.element(fileInput).toBeVisible();
		await expect.element(fileInput).toHaveFocus();
		await expect.element(screen.getByText('Upload accepted')).not.toBeInTheDocument();
		await expect
			.element(screen.getByRole('button', { name: 'Start upload' }))
			.not.toBeInTheDocument();
		expect(readUploadState).toHaveBeenCalledWith({
			campaignId,
			sessionId,
			uploadAttemptId
		});
	});
});

function availability(
	value: Extract<InspectSessionAudioUploadAvailabilityRemoteResult, { ok: true }>['availability']
): InspectSessionAudioUploadAvailabilityRemoteResult {
	return { ok: true, availability: value };
}

function acceptedUpload(input: {
	campaignId: string;
	sessionId: string;
	uploadAttemptId: string;
}): RemoteSessionAudioUpload {
	return {
		state: 'uploaded',
		...input,
		file: {
			fileName: 'table-session.webm',
			contentType: 'audio/webm',
			sizeBytes: 1024,
			partCount: 1
		},
		rawAudio: {
			referenceId: 'raw-audio-reference-001',
			fileName: 'table-session.webm',
			contentType: 'audio/webm',
			sizeBytes: 1024
		},
		uploadedAt: '2026-07-11T10:00:00.000Z'
	};
}
