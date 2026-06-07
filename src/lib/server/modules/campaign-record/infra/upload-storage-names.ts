import type {
	CampaignId,
	CampaignSessionId,
	SessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';

export function rawAudioReferenceIdForUpload(uploadAttemptId: SessionAudioUploadAttemptId): string {
	return `raw-audio-${String(uploadAttemptId)}`;
}

export function rawAudioStorageKey(input: {
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	uploadAttemptId: SessionAudioUploadAttemptId;
	fileName: string;
}): string {
	return [
		'private',
		'raw-audio',
		safeStorageSegment(input.campaignId),
		safeStorageSegment(input.sessionId),
		safeStorageSegment(input.uploadAttemptId),
		safeFileName(input.fileName)
	].join('/');
}

function safeStorageSegment(value: string): string {
	return value.replace(/[^A-Za-z0-9._-]/g, '-');
}

function safeFileName(fileName: string): string {
	const lastSegment = fileName.split(/[\\/]/).at(-1)?.trim() ?? '';
	const normalized = lastSegment.replace(/[^A-Za-z0-9._-]/g, '-');

	return normalized.length === 0 ? 'session-audio' : normalized;
}
