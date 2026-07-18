<script lang="ts">
	import { browser } from '$app/environment';
	import { AlertCircle, CheckCircle2, FileAudio, ShieldCheck, UploadCloud } from '@lucide/svelte';
	import { tick } from 'svelte';

	import { campaignKickerVariants } from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import CampaignAlert from '$lib/components/campaign-record/molecules/campaign-alert.svelte';
	import SessionAudioAvailability, {
		type SessionAudioAvailabilityPresentation
	} from '$lib/components/campaign-record/molecules/session-audio-availability.svelte';
	import { AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import {
		completeSessionAudioUpload,
		initiateSessionAudioUpload,
		inspectSessionAudioUploadAvailability,
		readSessionAudioUploadState
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-upload.remote';
	import type {
		LocalSessionAudioPartUploadRemoteResult,
		InitiateSessionAudioUploadRemoteResult,
		InspectSessionAudioUploadAvailabilityRemoteResult,
		ReadSessionAudioUploadStateRemoteResult,
		RemoteMultipartUploadInstructions,
		RemoteSessionAudioFile,
		RemoteSessionAudioUpload,
		UploadRemoteFailureResult
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-upload.adapter';
	import { m } from '$lib/paraglide/messages';

	type ReadUploadState = (input: {
		campaignId: string;
		sessionId: string;
		uploadAttemptId: string;
	}) => Promise<ReadSessionAudioUploadStateRemoteResult>;
	type InspectAvailability = (input: {
		campaignId: string;
		sessionId: string;
		estimatedAudioSeconds: number | null;
	}) => Promise<InspectSessionAudioUploadAvailabilityRemoteResult>;
	type InitiateUpload = (input: {
		campaignId: string;
		sessionId: string;
		file: RemoteSessionAudioFile;
		estimatedAudioSeconds: number | null;
	}) => Promise<InitiateSessionAudioUploadRemoteResult>;
	type EstimateAudioDuration = (file: File) => Promise<number | null>;

	interface Props {
		campaignId: string;
		sessionId: string;
		onUploadAccepted?: () => void | Promise<void>;
		readUploadState?: ReadUploadState;
		inspectAvailability?: InspectAvailability;
		initiateUpload?: InitiateUpload;
		estimateAudioDuration?: EstimateAudioDuration;
	}

	type UploadUiState =
		| 'idle'
		| 'restoring'
		| 'preflighting'
		| 'starting'
		| 'uploading'
		| 'accepted'
		| 'failed'
		| 'aborted';

	let {
		campaignId,
		sessionId,
		onUploadAccepted,
		readUploadState = readSessionAudioUploadState,
		inspectAvailability = inspectSessionAudioUploadAvailability,
		initiateUpload = initiateSessionAudioUpload,
		estimateAudioDuration = estimateBrowserAudioDuration
	}: Props = $props();

	let selectedFile: File | null = $state(null);
	let upload: RemoteSessionAudioUpload | null = $state(null);
	let status: UploadUiState = $state('idle');
	let message: string | null = $state(null);
	let restoredStorageKey: string | null = $state(null);
	let fileInput: HTMLInputElement | null = $state(null);
	let estimatedAudioSeconds: number | null = $state(null);
	let availability = $state<SessionAudioAvailabilityPresentation>({ kind: 'loading' });
	let availabilityRequestVersion = 0;
	let selectionVersion = 0;
	let initializedAvailabilityKey: string | null = null;

	const uploadStorageKey = $derived(`mementos:session-audio-upload:${campaignId}:${sessionId}`);
	const isBusy = $derived(isBusyStatus(status));
	const canStartUpload = $derived(
		selectedFile !== null &&
			(availability.kind === 'appears_available' || availability.kind === 'indeterminate') &&
			!isBusy
	);
	const accessDenied = $derived(availability.kind === 'denied');

	$effect(() => {
		const key = `${campaignId}:${sessionId}`;
		if (initializedAvailabilityKey === key) return;
		initializedAvailabilityKey = key;
		availability = { kind: 'loading' };
		void refreshAvailability(null);
	});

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
				message = m.upload_processing_continue();
			} else if (result.upload.state === 'aborted') {
				status = 'aborted';
				message = m.upload_canceled();
			} else {
				localStorage.removeItem(storageKey);
				upload = null;
				status = 'idle';
				message = null;
			}
		});
	});

	async function selectFile(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const nextFile = input.files?.item(0) ?? null;
		selectedFile = nextFile;
		estimatedAudioSeconds = null;
		const currentSelectionVersion = ++selectionVersion;

		if (status === 'failed') {
			status = 'idle';
			message = null;
		}

		if (nextFile === null) {
			await refreshAvailability(null);
			return;
		}

		availability = { kind: 'loading' };
		const estimate = normalizeBrowserDuration(await estimateAudioDuration(nextFile));
		if (currentSelectionVersion !== selectionVersion || selectedFile !== nextFile) return;
		estimatedAudioSeconds = estimate;
		await refreshAvailability(estimate);
	}

	async function prepareReplacement() {
		selectedFile = null;
		upload = null;
		status = 'idle';
		message = null;
		estimatedAudioSeconds = null;
		selectionVersion += 1;
		availability = { kind: 'loading' };
		void refreshAvailability(null);
		await tick();
		fileInput?.focus();
	}

	async function startUpload(event: SubmitEvent) {
		event.preventDefault();
		await beginUpload();
	}

	async function beginUpload() {
		const fileToUpload = selectedFile;

		if (fileToUpload === null) {
			setFailureMessage(m.upload_choose_file());
			return;
		}

		status = 'preflighting';
		message = m.upload_preflight_rechecking();
		const preflight = await refreshAvailability(estimatedAudioSeconds);
		if (!preflightAllowsUpload(preflight)) {
			status = 'idle';
			message = null;
			return;
		}
		status = 'starting';
		message = m.upload_preparing();

		try {
			const result = await initiateUpload({
				campaignId,
				sessionId,
				file: {
					fileName: fileToUpload.name,
					contentType: inferContentType(fileToUpload),
					sizeBytes: fileToUpload.size,
					partCount: partCountFor(fileToUpload.size)
				},
				estimatedAudioSeconds
			});

			if (!result.ok) {
				if (mapInitiationAvailabilityFailure(result)) {
					status = 'idle';
					message = null;
					return;
				}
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
				message = m.upload_step({
					current: part.partNumber,
					total: result.uploadInstructions.parts.length
				});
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

			message = m.upload_finishing();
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
			estimatedAudioSeconds = null;
			selectionVersion += 1;
			if (fileInput !== null) {
				fileInput.value = '';
			}
			persistUploadAttempt(completed.upload.uploadAttemptId);
			status = 'accepted';
			message = m.upload_processing_continue();
			await onUploadAccepted?.();
		} catch {
			setFailureMessage(m.upload_failed());
		}
	}

	async function refreshAvailability(
		estimate: number | null
	): Promise<InspectSessionAudioUploadAvailabilityRemoteResult | null> {
		const requestVersion = ++availabilityRequestVersion;
		availability = { kind: 'loading' };
		let result: InspectSessionAudioUploadAvailabilityRemoteResult;
		try {
			result = await inspectAvailability({
				campaignId,
				sessionId,
				estimatedAudioSeconds: estimate
			});
		} catch {
			result = { ok: false, code: 'PROCESSING_AVAILABILITY_UNAVAILABLE' };
		}

		if (requestVersion !== availabilityRequestVersion) return null;
		availability = availabilityPresentation(result, selectedFile !== null);
		return result;
	}

	function availabilityPresentation(
		result: InspectSessionAudioUploadAvailabilityRemoteResult,
		hasSelection: boolean
	): SessionAudioAvailabilityPresentation {
		if (!result.ok) {
			return result.code === 'ACCESS_DENIED' ? { kind: 'denied' } : { kind: 'unavailable' };
		}

		const shared = {
			remainingAudioSeconds: result.availability.remainingAudioSeconds,
			nextAudioRenewalAt: result.availability.nextAudioRenewalAt
		};
		if (!hasSelection) return { kind: 'available', ...shared };
		if (
			result.availability.state === 'appears_available' &&
			result.availability.estimatedAudioSeconds !== null
		) {
			return {
				kind: 'appears_available',
				estimatedAudioSeconds: result.availability.estimatedAudioSeconds,
				...shared
			};
		}
		if (
			result.availability.state === 'known_insufficient' &&
			result.availability.estimatedAudioSeconds !== null
		) {
			return {
				kind: 'known_insufficient',
				estimatedAudioSeconds: result.availability.estimatedAudioSeconds,
				...shared
			};
		}
		return { kind: 'indeterminate', ...shared };
	}

	function preflightAllowsUpload(
		result: InspectSessionAudioUploadAvailabilityRemoteResult | null
	): boolean {
		return result?.ok === true && result.availability.state !== 'known_insufficient';
	}

	function mapInitiationAvailabilityFailure(failure: UploadRemoteFailureResult): boolean {
		switch (failure.code) {
			case 'PROCESSING_ALLOWANCE_INSUFFICIENT':
				if (estimatedAudioSeconds === null) {
					availability = { kind: 'unavailable' };
					return true;
				}
				availability = {
					kind: 'known_insufficient',
					estimatedAudioSeconds,
					remainingAudioSeconds: failure.remainingAudioSeconds,
					nextAudioRenewalAt: failure.nextAudioRenewalAt
				};
				return true;
			case 'PROCESSING_AVAILABILITY_UNAVAILABLE':
				availability = { kind: 'unavailable' };
				return true;
			case 'REQUEST_THROTTLED':
				availability = { kind: 'throttled', retryAt: failure.retryAt };
				return true;
			case 'ACCESS_DENIED':
				availability = { kind: 'denied' };
				return true;
			default:
				return false;
		}
	}

	async function retryAvailability() {
		if (availability.kind === 'throttled' && selectedFile !== null) {
			await beginUpload();
			return;
		}
		await refreshAvailability(estimatedAudioSeconds);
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
				return m.upload_member_denied();
			case 'INVALID_INPUT':
				return m.upload_choose_file();
			case 'UNSUPPORTED_FORMAT':
				return m.upload_unsupported_format();
			case 'FILE_TOO_LARGE':
				return m.upload_file_too_large();
			case 'DURATION_TOO_LONG':
				return m.upload_duration_too_long();
			case 'INCOMPLETE_MULTIPART_UPLOAD':
				return m.upload_failed();
			case 'UPLOAD_LIMIT_EXCEEDED':
				return m.upload_limit_reached();
			case 'UPLOAD_NOT_FOUND':
				return m.upload_not_found();
			case 'UPLOAD_ABORTED':
				return m.upload_was_canceled();
			case 'UPLOAD_NOT_PENDING':
				return m.upload_not_pending();
			case 'PROCESSING_ALLOWANCE_INSUFFICIENT':
			case 'PROCESSING_AVAILABILITY_UNAVAILABLE':
			case 'REQUEST_THROTTLED':
				return m.upload_failed();
		}
	}

	function isBusyStatus(value: UploadUiState): boolean {
		return (
			value === 'preflighting' ||
			value === 'starting' ||
			value === 'uploading' ||
			value === 'restoring'
		);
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

	function normalizeBrowserDuration(value: number | null): number | null {
		if (value === null || !Number.isFinite(value) || value <= 0) return null;
		const rounded = Math.ceil(value);
		return Number.isSafeInteger(rounded) ? rounded : null;
	}

	async function estimateBrowserAudioDuration(file: File): Promise<number | null> {
		if (!browser) return null;
		const objectUrl = URL.createObjectURL(file);
		const audio = document.createElement('audio');
		audio.preload = 'metadata';

		return new Promise((resolve) => {
			let settled = false;
			const finish = (value: number | null) => {
				if (settled) return;
				settled = true;
				window.clearTimeout(timeout);
				audio.removeAttribute('src');
				audio.load();
				URL.revokeObjectURL(objectUrl);
				resolve(value);
			};
			const timeout = window.setTimeout(() => finish(null), 5_000);
			audio.onloadedmetadata = () => finish(audio.duration);
			audio.onerror = () => finish(null);
			audio.src = objectUrl;
		});
	}
</script>

<section aria-labelledby="upload-heading" class="border-y border-border py-3 sm:py-5">
	<div class="grid gap-3 sm:gap-5 lg:grid-cols-[minmax(15rem,0.7fr)_minmax(0,1fr)] lg:gap-8">
		<header class="min-w-0">
			<p class={campaignKickerVariants()}>
				<FileAudio class="size-4" aria-hidden="true" />
				<span>{m.upload_capture_kicker()}</span>
			</p>
			<h2 id="upload-heading" class="mt-1 text-xl font-semibold tracking-tight">
				{m.upload_heading()}
			</h2>
			<p class="mt-2 hidden max-w-md text-sm leading-6 text-muted-foreground sm:block">
				{m.upload_description()}
			</p>
		</header>

		<div class="min-w-0 space-y-3 sm:space-y-4">
			<div
				class="grid grid-cols-2 gap-3 border-l-2 border-campaign-state-processing-content pl-3 text-xs leading-4 sm:text-sm sm:leading-5"
			>
				<p class="flex items-start gap-2">
					<FileAudio
						class="mt-0.5 size-4 shrink-0 text-campaign-state-processing-content"
						aria-hidden="true"
					/>
					<span
						><strong class="font-semibold">{m.upload_file_rule_label()}</strong>
						{m.upload_file_rule()}</span
					>
				</p>
				<p class="flex items-start gap-2">
					<ShieldCheck
						class="mt-0.5 size-4 shrink-0 text-campaign-state-processing-content"
						aria-hidden="true"
					/>
					<span
						><strong class="font-semibold">{m.upload_privacy_rule_label()}</strong>
						{m.upload_privacy_rule()}</span
					>
				</p>
			</div>

			{#if selectedFile !== null && status !== 'accepted' && !accessDenied}
				<div class="min-w-0 border-y border-border py-2 sm:py-2.5">
					<p class="text-xs font-semibold tracking-wide text-campaign-accent uppercase">
						{m.upload_selected_recording()}
					</p>
					<p class="mt-1 text-sm break-words text-muted-foreground">
						{selectedFile.name} · {formatBytes(selectedFile.size)}
					</p>
				</div>
			{/if}

			{#if status !== 'accepted' && status !== 'uploading' && status !== 'restoring'}
				<SessionAudioAvailability
					{availability}
					hasSelection={selectedFile !== null}
					onRetry={retryAvailability}
				/>
			{/if}

			{#if status === 'starting' || status === 'uploading' || status === 'restoring'}
				<div class="border-l-2 border-campaign-state-processing-content pl-3" role="status">
					<p class="text-sm font-semibold text-campaign-state-processing-content">
						{m.upload_in_progress()}
					</p>
					<p class="mt-0.5 text-sm leading-6 text-muted-foreground">
						{message ?? m.upload_preparing_default()}
					</p>
				</div>
			{:else if status === 'accepted' && upload?.state === 'uploaded' && !accessDenied}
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
							<p class="font-semibold text-campaign-state-official-content">
								{m.upload_accepted()}
							</p>
							<p class="text-xs text-muted-foreground">{m.upload_private_retained()}</p>
						</div>
						<p class="mt-1 truncate text-sm font-medium">
							{upload.rawAudio.fileName} · {formatBytes(upload.rawAudio.sizeBytes)}
						</p>
						<p class="mt-1 text-sm leading-6 text-muted-foreground">{message}</p>
						<p class="text-sm leading-6 text-muted-foreground">
							{m.upload_next_processing()}
						</p>
					</div>
				</div>
			{:else if status === 'failed' && message !== null}
				<CampaignAlert tone="blocked">
					<AlertCircle class="mt-0.5 size-4" aria-hidden="true" />
					<AlertTitle>{m.upload_attention()}</AlertTitle>
					<AlertDescription>{message}</AlertDescription>
				</CampaignAlert>
			{:else if status === 'aborted' && message !== null}
				<p class="border-l-2 border-border pl-3 text-sm text-muted-foreground" role="status">
					{message}
				</p>
			{/if}

			{#if status === 'accepted' && upload?.state === 'uploaded' && !accessDenied}
				<Button type="button" variant="outline" onclick={prepareReplacement}>
					<FileAudio data-icon="inline-start" class="size-4" aria-hidden="true" />
					<span>{m.upload_choose_replacement()}</span>
				</Button>
			{:else if !accessDenied}
				<form class="space-y-3" onsubmit={startUpload}>
					<div class="space-y-2">
						<Label for="session-audio-file">{m.upload_file_label()}</Label>
						<div class="space-y-2 border-y border-border py-3">
							<Input
								id="session-audio-file"
								bind:ref={fileInput}
								type="file"
								accept=".mp3,.m4a,.mp4,.webm,.ogg,audio/mpeg,audio/mp4,audio/webm,audio/ogg"
								disabled={isBusy}
								aria-describedby="session-audio-file-help session-audio-availability"
								onchange={selectFile}
							/>
							<p id="session-audio-file-help" class="text-xs leading-5 text-muted-foreground">
								{m.upload_file_help()}
							</p>
						</div>
					</div>

					{#if canStartUpload}
						<Button type="submit">
							<UploadCloud data-icon="inline-start" class="size-4" aria-hidden="true" />
							<span>{m.upload_start()}</span>
						</Button>
					{/if}
				</form>
			{/if}
		</div>
	</div>
</section>
