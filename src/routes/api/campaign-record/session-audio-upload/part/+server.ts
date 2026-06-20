import { json, type RequestHandler } from '@sveltejs/kit';

import { getAuthenticatedCallerForRuntimeTarget } from '$lib/server/auth/runtime';
import { getCampaignRecordUploadRuntime } from '$lib/server/modules/campaign-record/wiring';
import { createCampaignRecordUploadRemoteHandlers } from '$lib/modules/campaign-record/adapters/drivers/remote/session-upload.adapter';

const runtime = getCampaignRecordUploadRuntime();

export const POST: RequestHandler = async (event) => {
	const input = await parsePartUploadForm(event.request);
	if (input === null) {
		return json({ ok: false, code: 'INVALID_INPUT' });
	}

	const handlers = createCampaignRecordUploadRemoteHandlers({
		campaignRecord: runtime.campaignRecord,
		localPartUploader: runtime.localPartUploader,
		getCaller: () => getAuthenticatedCallerForRuntimeTarget(event)
	});
	const result = await handlers.uploadLocalSessionAudioPart(input);
	return json(result);
};

async function parsePartUploadForm(request: Request): Promise<{
	campaignId: string;
	sessionId: string;
	uploadAttemptId: string;
	partNumber: number;
	uploadToken: string;
	sizeBytes: number;
	value: Uint8Array;
} | null> {
	let formData: FormData;
	try {
		formData = await request.formData();
	} catch {
		return null;
	}

	const campaignId = formString(formData, 'campaignId');
	const sessionId = formString(formData, 'sessionId');
	const uploadAttemptId = formString(formData, 'uploadAttemptId');
	const partNumber = formPositiveSafeInteger(formData, 'partNumber');
	const uploadToken = formString(formData, 'uploadToken');
	const sizeBytes = formNonNegativeSafeInteger(formData, 'sizeBytes');
	const value = await formBytes(formData, 'part');

	if (
		campaignId === null ||
		sessionId === null ||
		uploadAttemptId === null ||
		partNumber === null ||
		uploadToken === null ||
		sizeBytes === null ||
		value === null ||
		value.byteLength !== sizeBytes
	) {
		return null;
	}

	return {
		campaignId,
		sessionId,
		uploadAttemptId,
		partNumber,
		uploadToken,
		sizeBytes,
		value
	};
}

function formString(formData: FormData, key: string): string | null {
	const value = formData.get(key);
	if (typeof value !== 'string') {
		return null;
	}

	const normalized = value.trim();
	return normalized.length === 0 ? null : normalized;
}

function formPositiveSafeInteger(formData: FormData, key: string): number | null {
	const value = Number(formString(formData, key));
	return Number.isSafeInteger(value) && value > 0 ? value : null;
}

function formNonNegativeSafeInteger(formData: FormData, key: string): number | null {
	const value = Number(formString(formData, key));
	return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

async function formBytes(formData: FormData, key: string): Promise<Uint8Array | null> {
	const value = formData.get(key);
	if (!(value instanceof Blob)) {
		return null;
	}

	return new Uint8Array(await value.arrayBuffer());
}
