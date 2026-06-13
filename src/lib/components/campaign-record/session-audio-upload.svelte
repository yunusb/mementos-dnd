<script lang="ts">
	import { browser } from '$app/environment';
	import { AlertCircle, CheckCircle2, UploadCloud, XCircle } from '@lucide/svelte';

	import { Alert, AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import {
		Card,
		CardContent,
		CardDescription,
		CardHeader,
		CardTitle
	} from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import {
		abortSessionAudioUpload,
		completeSessionAudioUpload,
		initiateSessionAudioUpload,
		readSessionAudioUploadState,
		uploadLocalSessionAudioPart
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-upload.remote';
	import type {
		RemoteMultipartUploadInstructions,
		RemoteSessionAudioUpload,
		UploadRemoteFailureResult
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-upload.adapter';

	interface Props {
		campaignId: string;
		sessionId: string;
	}

	type UploadUiState =
		| 'idle'
		| 'restoring'
		| 'starting'
		| 'ready_to_upload'
		| 'uploading'
		| 'accepted'
		| 'failed'
		| 'aborted';

	let { campaignId, sessionId }: Props = $props();

	let selectedFile: File | null = $state(null);
	let upload: RemoteSessionAudioUpload | null = $state(null);
	let uploadInstructions: RemoteMultipartUploadInstructions | null = $state(null);
	let status: UploadUiState = $state('idle');
	let message: string | null = $state(null);
	let restoredStorageKey: string | null = $state(null);
	let fileInput: HTMLInputElement | null = $state(null);

	const uploadStorageKey = $derived(`mementos:session-audio-upload:${campaignId}:${sessionId}`);
	const isBusy = $derived(isBusyStatus(status));

	$effect(() => {
		if (!browser || restoredStorageKey === uploadStorageKey) {
			return;
		}

		const storageKey = uploadStorageKey;
		restoredStorageKey = storageKey;
		const uploadAttemptId = localStorage.getItem(storageKey);

		if (uploadAttemptId === null) {
			return;
		}

		status = 'restoring';

		void readSessionAudioUploadState({ campaignId, sessionId, uploadAttemptId }).then((result) => {
			if (restoredStorageKey !== storageKey) {
				return;
			}

			if (!result.ok) {
				localStorage.removeItem(storageKey);
				if (status === 'restoring') {
					status = 'idle';
				}
				return;
			}

			upload = result.upload;
			if (result.upload.state === 'uploaded') {
				status = 'accepted';
				message = 'Processing can continue after you leave.';
			} else if (result.upload.state === 'aborted') {
				status = 'aborted';
				message = 'Upload canceled.';
			} else {
				status = 'idle';
			}
		});
	});

	function selectFile(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		selectedFile = input.files?.item(0) ?? null;

		if (status === 'failed') {
			status = 'idle';
			message = null;
		}
	}

	async function startUpload(event: SubmitEvent) {
		event.preventDefault();

		if (selectedFile === null) {
			setFailureMessage('Choose one compressed audio file.');
			return;
		}

		status = 'starting';
		message = 'Preparing multipart upload.';
		uploadInstructions = null;

		const result = await initiateSessionAudioUpload({
			campaignId,
			sessionId,
			file: {
				fileName: selectedFile.name,
				contentType: inferContentType(selectedFile),
				sizeBytes: selectedFile.size,
				partCount: partCountFor(selectedFile.size)
			}
		});

		if (!result.ok) {
			setFailure(result);
			return;
		}

		upload = result.upload;
		uploadInstructions = result.uploadInstructions;
		persistUploadAttempt(result.upload.uploadAttemptId);
		status = 'ready_to_upload';
		message = 'Multipart upload ready';
	}

	async function completeUpload() {
		if (upload?.state !== 'pending_multipart_upload' || uploadInstructions === null) {
			setFailureMessage('Start upload again before completing it.');
			return;
		}

		status = 'uploading';
		message = 'Uploading audio parts.';

		const completedParts = [];
		for (const part of uploadInstructions.parts) {
			const localPart = await uploadLocalSessionAudioPart({
				campaignId,
				sessionId,
				uploadAttemptId: upload.uploadAttemptId,
				partNumber: part.partNumber,
				uploadToken: part.uploadToken,
				sizeBytes: partSizeFor(
					upload.file.sizeBytes,
					uploadInstructions.parts.length,
					part.partNumber
				)
			});

			if (!localPart.ok) {
				setFailure(localPart);
				return;
			}

			completedParts.push(localPart.part);
		}

		const completed = await completeSessionAudioUpload({
			campaignId,
			sessionId,
			uploadAttemptId: upload.uploadAttemptId,
			completedParts
		});

		if (!completed.ok) {
			setFailure(completed);
			return;
		}

		upload = completed.upload;
		uploadInstructions = null;
		selectedFile = null;
		if (fileInput !== null) {
			fileInput.value = '';
		}
		persistUploadAttempt(completed.upload.uploadAttemptId);
		status = 'accepted';
		message = 'Processing can continue after you leave.';
	}

	async function cancelUpload() {
		if (upload?.state !== 'pending_multipart_upload') {
			return;
		}

		const aborted = await abortSessionAudioUpload({
			campaignId,
			sessionId,
			uploadAttemptId: upload.uploadAttemptId
		});

		if (!aborted.ok) {
			setFailure(aborted);
			return;
		}

		upload = aborted.upload;
		uploadInstructions = null;
		selectedFile = null;
		if (fileInput !== null) {
			fileInput.value = '';
		}
		removePersistedUploadAttempt();
		status = 'aborted';
		message = 'Upload canceled.';
	}

	function setFailure(failure: UploadRemoteFailureResult) {
		setFailureMessage(uploadFailureMessage(failure.code));
	}

	function setFailureMessage(nextMessage: string) {
		status = 'failed';
		message = nextMessage;
	}

	function persistUploadAttempt(uploadAttemptId: string) {
		if (browser) {
			localStorage.setItem(uploadStorageKey, uploadAttemptId);
		}
	}

	function removePersistedUploadAttempt() {
		if (browser) {
			localStorage.removeItem(uploadStorageKey);
		}
	}

	function inferContentType(file: File): string {
		if (file.type.length > 0) {
			return file.type;
		}

		const fileName = file.name.toLowerCase();
		if (fileName.endsWith('.mp3')) return 'audio/mpeg';
		if (fileName.endsWith('.m4a') || fileName.endsWith('.mp4')) return 'audio/mp4';
		if (fileName.endsWith('.webm')) return 'audio/webm';
		if (fileName.endsWith('.ogg')) return 'audio/ogg';
		if (fileName.endsWith('.wav')) return 'audio/wav';
		return 'application/octet-stream';
	}

	function partCountFor(sizeBytes: number): number {
		return Math.max(1, Math.ceil(sizeBytes / (16 * 1024 * 1024)));
	}

	function partSizeFor(sizeBytes: number, partCount: number, partNumber: number): number {
		const baseSize = Math.floor(sizeBytes / partCount);
		const remainder = sizeBytes % partCount;
		return baseSize + (partNumber <= remainder ? 1 : 0);
	}

	function uploadFailureMessage(code: UploadRemoteFailureResult['code']): string {
		switch (code) {
			case 'ACCESS_DENIED':
				return 'This campaign member cannot upload audio for this session.';
			case 'INVALID_INPUT':
				return 'Choose one compressed audio file.';
			case 'UNSUPPORTED_FORMAT':
				return 'Unsupported audio format. Use MP3, M4A, WebM, or Ogg.';
			case 'FILE_TOO_LARGE':
				return 'Audio file is larger than 1 GB.';
			case 'DURATION_TOO_LONG':
				return 'Audio is longer than 6 hours.';
			case 'INCOMPLETE_MULTIPART_UPLOAD':
				return 'Multipart upload did not finish. Try again.';
			case 'UPLOAD_LIMIT_EXCEEDED':
				return 'Upload limit reached for this campaign.';
			case 'UPLOAD_NOT_FOUND':
				return 'Upload attempt was not found.';
			case 'UPLOAD_ABORTED':
				return 'Upload was canceled.';
			case 'UPLOAD_NOT_PENDING':
				return 'Upload is no longer accepting parts.';
		}
	}

	function isBusyStatus(value: UploadUiState): boolean {
		return value === 'starting' || value === 'uploading' || value === 'restoring';
	}

	function formatBytes(sizeBytes: number): string {
		if (sizeBytes >= 1024 * 1024) {
			return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
		}

		if (sizeBytes >= 1024) {
			return `${(sizeBytes / 1024).toFixed(1)} KB`;
		}

		return `${sizeBytes} B`;
	}
</script>

<Card aria-labelledby="upload-heading">
	<CardHeader class="flex flex-row items-center gap-2">
		<span
			class="inline-flex size-8 items-center justify-center rounded-md border border-violet-200 bg-violet-50 text-violet-700"
		>
			<UploadCloud class="size-4" aria-hidden="true" />
		</span>
		<div>
			<CardTitle id="upload-heading" role="heading" aria-level={2}>Session audio upload</CardTitle>
			<CardDescription class="text-xs">MP3, M4A, WebM, or Ogg. 6h and 1 GB max.</CardDescription>
		</div>
	</CardHeader>

	<CardContent>
		<form class="space-y-3" onsubmit={startUpload}>
			<div class="space-y-1.5">
				<Label for="session-audio-file">Session audio file</Label>
				<Input
					id="session-audio-file"
					bind:ref={fileInput}
					type="file"
					accept=".mp3,.m4a,.mp4,.webm,.ogg,audio/mpeg,audio/mp4,audio/webm,audio/ogg"
					disabled={isBusy}
					aria-describedby="session-audio-file-help"
					onchange={selectFile}
				/>
				<p id="session-audio-file-help" class="text-xs leading-5 text-muted-foreground">
					One compressed recording. WAV is not supported for this milestone.
				</p>
			</div>

			<div class="flex flex-wrap gap-2">
				<Button type="submit" disabled={selectedFile === null || isBusy}>
					<UploadCloud data-icon="inline-start" class="size-4" aria-hidden="true" />
					<span>Start upload</span>
				</Button>
				{#if status === 'ready_to_upload' && upload?.state === 'pending_multipart_upload'}
					<Button type="button" variant="secondary" onclick={completeUpload}>
						<CheckCircle2 data-icon="inline-start" class="size-4" aria-hidden="true" />
						<span>Complete upload</span>
					</Button>
					<Button type="button" variant="outline" onclick={cancelUpload}>
						<XCircle data-icon="inline-start" class="size-4" aria-hidden="true" />
						<span>Cancel upload</span>
					</Button>
				{/if}
			</div>
		</form>

		{#if status === 'starting' || status === 'uploading' || status === 'restoring'}
			<Alert class="mt-4 bg-muted/35" role="status">
				<AlertDescription>{message ?? 'Preparing upload.'}</AlertDescription>
			</Alert>
		{:else if status === 'ready_to_upload' && upload?.state === 'pending_multipart_upload'}
			<Alert class="mt-4 border-sky-200 bg-sky-50 text-sky-900" role="status">
				<AlertTitle>Multipart upload ready</AlertTitle>
				<AlertDescription class="text-sky-800">
					{upload.file.fileName} · {formatBytes(upload.file.sizeBytes)}
				</AlertDescription>
			</Alert>
		{:else if status === 'accepted' && upload?.state === 'uploaded'}
			<Alert class="mt-4 border-emerald-200 bg-emerald-50 text-emerald-900" role="status">
				<CheckCircle2 class="mt-0.5 size-4 text-emerald-700" aria-hidden="true" />
				<AlertTitle>Upload accepted</AlertTitle>
				<AlertDescription class="space-y-2 text-emerald-800">
					<span class="block text-xs font-medium text-emerald-900">
						Latest accepted upload attempt
					</span>
					<span>{message}</span>
					<span class="block text-emerald-900">
						{upload.rawAudio.fileName} · {formatBytes(upload.rawAudio.sizeBytes)}
					</span>
				</AlertDescription>
			</Alert>
		{:else if status === 'failed' && message !== null}
			<Alert class="mt-4" variant="destructive">
				<AlertCircle class="mt-0.5 size-4" aria-hidden="true" />
				<AlertDescription>{message}</AlertDescription>
			</Alert>
		{:else if status === 'aborted' && message !== null}
			<Alert class="mt-4 bg-muted/35" role="status">
				<AlertDescription>{message}</AlertDescription>
			</Alert>
		{/if}
	</CardContent>
</Card>
