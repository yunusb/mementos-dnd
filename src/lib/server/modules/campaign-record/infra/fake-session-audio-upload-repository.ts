import type { SessionAudioUploadState } from '$lib/modules/campaign-record/core/domain/entities';
import type {
	RetainedRawAudioLookup,
	RetainedRawAudioReader,
	SessionAudioUploadRepository,
	UploadAttemptLookup
} from '$lib/modules/campaign-record/core/spi';

export class FakeSessionAudioUploadRepository
	implements SessionAudioUploadRepository, RetainedRawAudioReader
{
	private readonly uploadStates = new Map<string, SessionAudioUploadState>();

	async createPendingUpload(state: SessionAudioUploadState): Promise<void> {
		this.uploadStates.set(String(state.uploadAttemptId), state);
	}

	async getUploadAttempt(lookup: UploadAttemptLookup): Promise<SessionAudioUploadState | null> {
		const state = this.uploadStates.get(String(lookup.uploadAttemptId));

		if (
			state === undefined ||
			state.campaignId !== lookup.campaignId ||
			state.sessionId !== lookup.sessionId
		) {
			return null;
		}

		return cloneUploadState(state);
	}

	async markUploadFailedValidation(state: SessionAudioUploadState): Promise<void> {
		this.uploadStates.set(String(state.uploadAttemptId), state);
	}

	async markUploadAborted(state: SessionAudioUploadState): Promise<void> {
		this.uploadStates.set(String(state.uploadAttemptId), state);
	}

	async markUploadAccepted(state: SessionAudioUploadState): Promise<void> {
		this.uploadStates.set(String(state.uploadAttemptId), state);
	}

	async getRetainedRawAudio(lookup: RetainedRawAudioLookup) {
		let retainedRawAudio: (SessionAudioUploadState & { state: 'uploaded' }) | null = null;

		for (const state of this.uploadStates.values()) {
			if (
				state.state === 'uploaded' &&
				state.campaignId === lookup.campaignId &&
				state.sessionId === lookup.sessionId
			) {
				retainedRawAudio = state;
			}
		}

		return retainedRawAudio === null ? null : { ...retainedRawAudio.rawAudio };
	}
}

function cloneUploadState(state: SessionAudioUploadState): SessionAudioUploadState {
	switch (state.state) {
		case 'pending_multipart_upload':
			return { ...state, file: { ...state.file } };
		case 'uploaded':
			return { ...state, file: { ...state.file }, rawAudio: { ...state.rawAudio } };
		case 'rejected':
		case 'aborted':
		case 'failed_validation':
			return { ...state, file: { ...state.file } };
	}
}
