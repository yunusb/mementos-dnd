import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';

import type {
	ReadSessionAudioUploadStateRemoteResult,
	RemoteSessionAudioUpload
} from '$lib/modules/campaign-record/adapters/drivers/remote/session-upload.adapter';

import SessionAudioUpload from './session-audio-upload.svelte';

describe('SessionAudioUpload accepted state', () => {
	beforeEach(() => {
		localStorage.clear();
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
		await expect.element(screen.getByRole('button', { name: 'Start upload' })).toBeDisabled();
		expect(readUploadState).toHaveBeenCalledWith({
			campaignId,
			sessionId,
			uploadAttemptId
		});
	});
});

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
