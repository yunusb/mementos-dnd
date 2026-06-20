<script lang="ts">
	import { browser } from '$app/environment';
	import { AlertCircle, CheckCircle2, UploadCloud } from '@lucide/svelte';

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
	import CampaignIconToken from '$lib/components/campaign-record/atoms/campaign-icon-token.svelte';
	import {
		completeSessionAudioUpload,
		initiateSessionAudioUpload,
		readSessionAudioUploadState
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-upload.remote';
	import type {
		LocalSessionAudioPartUploadRemoteResult,
		RemoteMultipartUploadInstructions,
		RemoteSessionAudioUpload,
		UploadRemoteFailureResult
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-upload.adapter';

	interface Props {
		campaignId: string;
		sessionId: string;
		onUploadAccepted?: () => void | Promise<void>;
	}

	type UploadUiState =
		| 'idle'
		| 'restoring'
		| 'starting'
		| 'uploading'
		| 'accepted'
		| 'failed'
		| 'aborted';

	let { campaignId, sessionId, onUploadAccepted }: Props = $props();

	let selectedFile: File | null = $state(null);
	let upload: RemoteSessionAudioUpload | null = $state(null);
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
				localStorage.removeItem(storageKey);
				upload = null;
				status = 'idle';
				message = null;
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
		const fileToUpload = selectedFile;

		if (fileToUpload === null) {
			setFailureMessage('Choose one compressed audio file.');
			return;
		}

		status = 'starting';
		message = 'Preparing multipart upload.';

		try {
			const result = await initiateSessionAudioUpload({
				campaignId,
				sessionId,
				file: {
					fileName: fileToUpload.name,
					contentType: inferContentType(fileToUpload),
					sizeBytes: fileToUpload.size,
					partCount: partCountFor(fileToUpload.size)
				}
			});

			if (!result.ok) {
				setFailure(result);
				return;
			}

			upload = result.upload;
			persistUploadAttempt(result.upload.uploadAttemptId);

			const completedParts = [];
			status = 'uploading';
			for (const part of result.uploadInstructions.parts) {
				const sizeBytes = partSizeFor(
					result.upload.file.sizeBytes,
					result.uploadInstructions.parts.length,
					part.partNumber
				);
				const startByte = partStartFor(
					result.upload.file.sizeBytes,
					result.uploadInstructions.parts.length,
					part.partNumber
				);
				message = `Uploading part ${part.partNumber} of ${result.uploadInstructions.parts.length}.`;
				const localPart = await uploadBrowserPart({
					uploadAttemptId: result.upload.uploadAttemptId,
					part,
					sizeBytes,
					value: fileToUpload.slice(startByte, startByte + sizeBytes)
				});

				if (!localPart.ok) {
					setFailure(localPart);
					return;
				}

				completedParts.push(localPart.part);
			}

			message = 'Completing upload.';
			const completed = await completeSessionAudioUpload({
				campaignId,
				sessionId,
				uploadAttemptId: result.upload.uploadAttemptId,
				completedParts
			});

			if (!completed.ok) {
				setFailure(completed);
				return;
			}

			upload = completed.upload;
			selectedFile = null;
			if (fileInput !== null) {
				fileInput.value = '';
			}
			persistUploadAttempt(completed.upload.uploadAttemptId);
			status = 'accepted';
			message = 'Processing can continue after you leave.';
			await onUploadAccepted?.();
		} catch {
			setFailureMessage('Multipart upload did not finish. Try again.');
		}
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

	function partStartFor(sizeBytes: number, partCount: number, partNumber: number): number {
		let startByte = 0;
		for (let currentPart = 1; currentPart < partNumber; currentPart += 1) {
			startByte += partSizeFor(sizeBytes, partCount, currentPart);
		}
		return startByte;
	}

	async function uploadBrowserPart(input: {
		uploadAttemptId: string;
		part: RemoteMultipartUploadInstructions['parts'][number];
		sizeBytes: number;
		value: Blob;
	}): Promise<LocalSessionAudioPartUploadRemoteResult> {
		const formData = new FormData();
		formData.set('campaignId', campaignId);
		formData.set('sessionId', sessionId);
		formData.set('uploadAttemptId', input.uploadAttemptId);
		formData.set('partNumber', String(input.part.partNumber));
		formData.set('uploadToken', input.part.uploadToken);
		formData.set('sizeBytes', String(input.sizeBytes));
		formData.set('part', input.value, `part-${input.part.partNumber}`);

		const response = await fetch('/api/campaign-record/session-audio-upload/part', {
			method: 'POST',
			credentials: 'same-origin',
			body: formData
		});

		if (!response.ok) {
			return { ok: false, code: 'INCOMPLETE_MULTIPART_UPLOAD' };
		}

		return (await response.json()) as LocalSessionAudioPartUploadRemoteResult;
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
		<CampaignIconToken tone="processing">
			<UploadCloud class="size-4" aria-hidden="true" />
		</CampaignIconToken>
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
			</div>
		</form>

		{#if status === 'starting' || status === 'uploading' || status === 'restoring'}
			<Alert class="mt-4 bg-muted/35" role="status">
				<AlertDescription>{message ?? 'Preparing upload.'}</AlertDescription>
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
