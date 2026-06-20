import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { createCampaignRecordUploadRemoteHandlers } from '$lib/modules/campaign-record/adapters/drivers/remote/session-upload.adapter';
import {
	campaignId,
	campaignSessionId,
	sessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import { getAuthenticatedCallerFromEvent } from '$lib/server/auth/fake-local';
import {
	createCampaignRecordUploadRuntime,
	createFakeUs002CampaignRecordServiceApi
} from '$lib/server/modules/campaign-record/wiring';
import { PrivateLocalMultipartObjectStorageAdapter } from '$lib/server/modules/campaign-record/infra/object-storage-private-local';

const roots: string[] = [];

describe('US-020 private local object storage adapter', () => {
	afterEach(async () => {
		await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
	});

	it('stores completed multipart uploads under a private filesystem root without exposing URLs', async () => {
		const root = await privateStorageRoot();
		const storage = new PrivateLocalMultipartObjectStorageAdapter({
			rootDirectory: root,
			now: () => '2026-06-17T18:00:00.000Z',
			createUploadToken: ({ uploadAttemptId, partNumber }) =>
				`private-local-${String(uploadAttemptId)}-${partNumber}`
		});

		const initiated = await storage.initiateMultipartUpload({
			campaignId: campaignId('campaign one'),
			sessionId: campaignSessionId('session/one'),
			uploadAttemptId: sessionAudioUploadAttemptId('upload one'),
			initiatedAt: '2026-06-17T18:00:00.000Z',
			file: {
				fileName: '../session finale.webm',
				contentType: 'audio/webm',
				sizeBytes: 5,
				partCount: 2
			}
		});

		expect(JSON.stringify(initiated)).not.toMatch(/https?:\/\//);
		expect(JSON.stringify(initiated)).not.toContain(root);

		const firstPart = await storage.uploadPart({
			uploadAttemptId: initiated.uploadAttemptId,
			partNumber: 1,
			uploadToken: initiated.parts[0]?.uploadToken ?? '',
			sizeBytes: 3,
			value: new Uint8Array([1, 2, 3])
		});
		const secondPart = await storage.uploadPart({
			uploadAttemptId: initiated.uploadAttemptId,
			partNumber: 2,
			uploadToken: initiated.parts[1]?.uploadToken ?? '',
			sizeBytes: 2,
			value: new Uint8Array([4, 5])
		});

		const completed = await storage.completeMultipartUpload({
			campaignId: campaignId('campaign one'),
			sessionId: campaignSessionId('session/one'),
			uploadAttemptId: sessionAudioUploadAttemptId('upload one'),
			completedParts: [firstPart, secondPart]
		});

		expect(completed).toMatchObject({
			ok: true,
			retainedObject: {
				referenceId: 'raw-audio-upload one',
				storageKey: 'private/raw-audio/campaign-one/session-one/upload-one/session-finale.webm',
				fileName: '../session finale.webm',
				contentType: 'audio/webm',
				sizeBytes: 5
			}
		});
		if (!completed.ok) {
			throw new Error('expected private local upload completion to succeed');
		}

		const retainedPath = path.join(root, completed.retainedObject.storageKey);
		await expect(readFile(retainedPath)).resolves.toEqual(Buffer.from([1, 2, 3, 4, 5]));
	});

	it('selects private local storage from explicit runtime environment without real providers', async () => {
		const root = await privateStorageRoot();
		const runtime = createCampaignRecordUploadRuntime({
			env: {
				APP_TARGET_MODE: 'fake_local',
				CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER: 'private_local',
				CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT: root
			},
			clock: { now: () => '2026-06-17T18:00:00.000Z' },
			nextUploadAttemptId: () => sessionAudioUploadAttemptId('upload-runtime-001')
		});

		expect(runtime.localPartUploader).toBeInstanceOf(PrivateLocalMultipartObjectStorageAdapter);

		const handlers = createCampaignRecordUploadRemoteHandlers({
			campaignRecord: runtime.campaignRecord,
			localPartUploader: runtime.localPartUploader,
			getCaller: () =>
				getAuthenticatedCallerFromEvent({
					locals: {},
					request: new Request('http://local.test', {
						headers: { 'x-mementos-person-id': 'person-member' }
					})
				})
		});

		const initiated = await handlers.initiateSessionAudioUpload({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			file: {
				fileName: 'runtime-smoke.webm',
				contentType: 'audio/webm',
				sizeBytes: 12,
				partCount: 2
			}
		});

		expect(initiated).toMatchObject({ ok: true });
		if (!initiated.ok) {
			throw new Error('expected upload initiation to succeed');
		}

		const partBytes = [new Uint8Array([1, 2, 3, 4, 5, 6]), new Uint8Array([7, 8, 9, 10, 11, 12])];
		const uploadedParts = [];
		for (const [index, part] of initiated.uploadInstructions.parts.entries()) {
			const value = partBytes[index];
			if (value === undefined) {
				throw new Error('expected matching test bytes for upload part');
			}
			const uploaded = await handlers.uploadLocalSessionAudioPart({
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				uploadAttemptId: initiated.upload.uploadAttemptId,
				partNumber: part.partNumber,
				uploadToken: part.uploadToken,
				sizeBytes: value.byteLength,
				value
			});
			expect(uploaded).toMatchObject({ ok: true });
			if (!uploaded.ok) {
				throw new Error('expected private local part upload to succeed');
			}
			uploadedParts.push(uploaded.part);
		}

		const completed = await handlers.completeSessionAudioUpload({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			uploadAttemptId: initiated.upload.uploadAttemptId,
			completedParts: uploadedParts
		});

		expect(completed).toMatchObject({ ok: true, upload: { state: 'uploaded' } });
		const retainedFile = path.join(
			root,
			'private/raw-audio/campaign-m001/session-001/upload-runtime-001/runtime-smoke.webm'
		);
		await expect(readFile(retainedFile)).resolves.toEqual(
			Buffer.from(partBytes.flatMap((part) => [...part]))
		);
	});

	it('keeps fake local storage as the default runtime adapter', async () => {
		const service = createFakeUs002CampaignRecordServiceApi();
		const runtime = createCampaignRecordUploadRuntime({ campaignRecord: service });

		expect(runtime.localPartUploader).not.toBeInstanceOf(PrivateLocalMultipartObjectStorageAdapter);
	});
});

async function privateStorageRoot(): Promise<string> {
	const root = await mkdtemp(path.join(tmpdir(), 'mementos-us020-storage-'));
	roots.push(root);
	return root;
}
