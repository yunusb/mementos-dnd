<script lang="ts">
	import { browser } from '$app/environment';
	import { AlertCircle, CheckCircle2, FileAudio, ShieldCheck, UploadCloud } from '@lucide/svelte';
	import { tick } from 'svelte';

	import { campaignKickerVariants } from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import CampaignAlert from '$lib/components/campaign-record/molecules/campaign-alert.svelte';
	import { AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import {
		completeSessionAudioUpload,
		initiateSessionAudioUpload,
		readSessionAudioUploadState
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-upload.remote';
	import type {
		LocalSessionAudioPartUploadRemoteResult,
		ReadSessionAudioUploadStateRemoteResult,
		RemoteMultipartUploadInstructions,
		RemoteSessionAudioUpload,
		UploadRemoteFailureResult
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-upload.adapter';

	type ReadUploadState = (input: {
		campaignId: string;
		sessionId: string;
		uploadAttemptId: string;
	}) => Promise<ReadSessionAudioUploadStateRemoteResult>;

	interface Props {
		campaignId: string;
		sessionId: string;
		onUploadAccepted?: () => void | Promise<void>;
		readUploadState?: ReadUploadState;
	}

	type UploadUiState =
		| 'idle'
		| 'restoring'
		| 'starting'
		| 'uploading'
		| 'accepted'
		| 'failed'
		| 'aborted';

	let {
		campaignId,
		sessionId,
		onUploadAccepted,
		readUploadState = readSessionAudioUploadState
	}: Props = $props();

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

		void readUploadState({ campaignId, sessionId, uploadAttemptId }).then((result) => {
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

	async function prepareReplacement() {
		selectedFile = null;
		upload = null;
		status = 'idle';
		message = null;
		await tick();
		fileInput?.focus();
	}

	async function startUpload(event: SubmitEvent) {
		event.preventDefault();
		const fileToUpload = selectedFile;

		if (fileToUpload === null) {
			setFailureMessage('Choose one compressed audio file.');
			return;
		}

		status = 'starting';
		message = 'Preparing your recording.';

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
				message = `Uploading your recording · step ${part.partNumber} of ${result.uploadInstructions.parts.length}.`;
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

			message = 'Finishing your recording upload.';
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
			setFailureMessage('Recording upload did not finish. Try again.');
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
				return 'Recording upload did not finish. Try again.';
			case 'UPLOAD_LIMIT_EXCEEDED':
				return 'Upload limit reached for this campaign.';
			case 'UPLOAD_NOT_FOUND':
				return 'That recording upload is no longer available. Choose the file and start again.';
			case 'UPLOAD_ABORTED':
				return 'Upload was canceled.';
			case 'UPLOAD_NOT_PENDING':
				return 'That recording upload can no longer continue. Choose the file and start again.';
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

<section aria-labelledby="upload-heading" class="border-y border-border py-5">
	<div class="grid gap-5 lg:grid-cols-[minmax(15rem,0.7fr)_minmax(0,1fr)] lg:gap-8">
		<header class="min-w-0">
			<p class={campaignKickerVariants()}>
				<FileAudio class="size-4" aria-hidden="true" />
				<span>Capture / private table material</span>
			</p>
			<h2 id="upload-heading" class="mt-1 text-xl font-semibold tracking-tight">
				Session audio upload
			</h2>
			<p class="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
				Capture one table recording for transcription and campaign-log generation.
			</p>
		</header>

		<div class="min-w-0 space-y-4">
			<div
				class="grid gap-2 border-l-2 border-campaign-state-processing-content pl-3 text-sm leading-5 sm:grid-cols-2"
			>
				<p class="flex items-start gap-2">
					<FileAudio
						class="mt-0.5 size-4 shrink-0 text-campaign-state-processing-content"
						aria-hidden="true"
					/>
					<span
						><strong class="font-semibold">File.</strong> MP3, M4A, WebM, or Ogg; up to 6 hours and 1
						GB.</span
					>
				</p>
				<p class="flex items-start gap-2">
					<ShieldCheck
						class="mt-0.5 size-4 shrink-0 text-campaign-state-processing-content"
						aria-hidden="true"
					/>
					<span
						><strong class="font-semibold">Privacy.</strong> Raw audio remains private table material.</span
					>
				</p>
			</div>

			{#if status === 'starting' || status === 'uploading' || status === 'restoring'}
				<div class="border-l-2 border-campaign-state-processing-content pl-3" role="status">
					<p class="text-sm font-semibold text-campaign-state-processing-content">
						Upload in progress
					</p>
					<p class="mt-0.5 text-sm leading-6 text-muted-foreground">
						{message ?? 'Preparing upload.'}
					</p>
				</div>
			{:else if status === 'accepted' && upload?.state === 'uploaded'}
				<div
					class="grid grid-cols-[auto_minmax(0,1fr)] gap-3 border-y border-border py-3"
					role="status"
				>
					<CheckCircle2
						class="mt-0.5 size-4 text-campaign-state-official-content"
						aria-hidden="true"
					/>
					<div class="min-w-0">
						<div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
							<p class="font-semibold text-campaign-state-official-content">Upload accepted</p>
							<p class="text-xs text-muted-foreground">Private recording retained</p>
						</div>
						<p class="mt-1 truncate text-sm font-medium">
							{upload.rawAudio.fileName} · {formatBytes(upload.rawAudio.sizeBytes)}
						</p>
						<p class="mt-1 text-sm leading-6 text-muted-foreground">{message}</p>
						<p class="text-sm leading-6 text-muted-foreground">
							Next step: processing builds a draft transcript and campaign log for review.
						</p>
					</div>
				</div>
			{:else if status === 'failed' && message !== null}
				<CampaignAlert tone="blocked">
					<AlertCircle class="mt-0.5 size-4" aria-hidden="true" />
					<AlertTitle>Upload needs attention</AlertTitle>
					<AlertDescription>{message}</AlertDescription>
				</CampaignAlert>
			{:else if status === 'aborted' && message !== null}
				<p class="border-l-2 border-border pl-3 text-sm text-muted-foreground" role="status">
					{message}
				</p>
			{/if}

			{#if status === 'accepted' && upload?.state === 'uploaded'}
				<Button type="button" variant="outline" onclick={prepareReplacement}>
					<FileAudio data-icon="inline-start" class="size-4" aria-hidden="true" />
					<span>Choose replacement recording</span>
				</Button>
			{:else}
				<form class="space-y-3" onsubmit={startUpload}>
					<div class="space-y-2">
						<Label for="session-audio-file">Session audio file</Label>
						<div class="space-y-2 border-y border-border py-3">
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
								One compressed recording. WAV is not supported for this milestone. After acceptance,
								it is safe to leave and return.
							</p>
						</div>
					</div>

					{#if selectedFile !== null}
						<div
							class="flex flex-wrap items-center justify-between gap-2 border-y border-border py-2.5"
						>
							<div class="min-w-0">
								<p class="text-xs font-semibold tracking-wide text-campaign-accent uppercase">
									Ready to upload
								</p>
								<p class="truncate text-sm text-muted-foreground">
									{selectedFile.name} · {formatBytes(selectedFile.size)}
								</p>
							</div>
						</div>
					{/if}

					<Button type="submit" disabled={selectedFile === null || isBusy}>
						<UploadCloud data-icon="inline-start" class="size-4" aria-hidden="true" />
						<span>Start upload</span>
					</Button>
				</form>
			{/if}
		</div>
	</div>
</section>
