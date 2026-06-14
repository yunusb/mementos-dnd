<script lang="ts">
	import {
		AlertTriangle,
		CheckCircle2,
		Clock3,
		FileClock,
		LoaderCircle,
		RotateCcw
	} from '@lucide/svelte';

	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import type { RemoteCampaignSessionProcessingStatus } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

	type ProcessingFailedStep = NonNullable<RemoteCampaignSessionProcessingStatus['failedStep']>;
	type IdleMode = 'awaiting_upload' | 'materials_available';
	type RetryUiState = 'idle' | 'submitting' | 'active';
	type RetryFeedbackTone = 'status' | 'success' | 'error';

	interface RetryFeedback {
		tone: RetryFeedbackTone;
		message: string;
	}

	interface Props {
		status: RemoteCampaignSessionProcessingStatus | null;
		variant?: 'panel' | 'compact';
		headingLevel?: 2 | 3 | 4;
		idleMode?: IdleMode;
		onRetry?: (failedStep: ProcessingFailedStep) => void | Promise<void>;
		retryState?: RetryUiState;
		retryStep?: ProcessingFailedStep | null;
		retryFeedback?: RetryFeedback | null;
		retryUnavailable?: boolean;
		retryUnavailableMessage?: string | null;
	}

	type StatusTone = 'idle' | 'transcribing' | 'generating' | 'ready' | 'failed';

	interface StatusDescriptor {
		label: string;
		compactLabel: string;
		description: string;
		nextAction: string;
		tone: StatusTone;
	}

	let {
		status,
		variant = 'panel',
		headingLevel = 2,
		idleMode = 'awaiting_upload',
		onRetry = undefined,
		retryState = 'idle',
		retryStep = null,
		retryFeedback = null,
		retryUnavailable = false,
		retryUnavailableMessage = null
	}: Props = $props();

	const failedStepForAction = $derived(
		status?.status === 'failed' && status.failedStep !== undefined ? status.failedStep : null
	);
	const activeRetryStep = $derived(retryStep ?? failedStepForAction);
	const descriptor = $derived(describeStatus(status, idleMode, retryState, activeRetryStep));
	const updatedText = $derived(status === null ? null : formatUpdatedAt(status.updatedAt));
	const headingTag = $derived(`h${headingLevel}`);
	const canShowRetryAction = $derived(
		variant === 'panel' &&
			failedStepForAction !== null &&
			onRetry !== undefined &&
			retryState !== 'active' &&
			!retryUnavailable
	);
	const retryMessage = $derived(
		retryState === 'submitting'
			? retryFeedbackMessage('status', 'Retry starting.')
			: retryState === 'active'
				? null
				: retryUnavailable && retryUnavailableMessage !== null
					? retryFeedbackMessage('error', retryUnavailableMessage)
					: retryFeedback
	);

	function describeStatus(
		processingStatus: RemoteCampaignSessionProcessingStatus | null,
		currentIdleMode: IdleMode,
		currentRetryState: RetryUiState,
		currentRetryStep: ProcessingFailedStep | null
	): StatusDescriptor {
		if (currentRetryState === 'active' && currentRetryStep !== null) {
			return retryActiveDescriptor(currentRetryStep);
		}

		if (processingStatus === null) {
			if (currentIdleMode === 'materials_available') {
				return {
					label: 'No active processing',
					compactLabel: 'No active processing',
					description: 'Session materials are available for review.',
					nextAction:
						'Review the materials below. Upload only if this session needs a new recording.',
					tone: 'idle'
				};
			}

			return {
				label: 'No processing yet',
				compactLabel: 'No processing yet',
				description:
					'Upload audio to start transcription and campaign-log generation for this session.',
				nextAction: 'Upload is the next step.',
				tone: 'idle'
			};
		}

		switch (processingStatus.status) {
			case 'transcribing':
				return {
					label: processingStatus.label,
					compactLabel: processingStatus.label,
					description: 'Audio is retained. Draft transcript is being prepared.',
					nextAction: 'You can leave and return later; this durable status is saved.',
					tone: 'transcribing'
				};
			case 'generating_campaign_log':
				return {
					label: processingStatus.label,
					compactLabel: processingStatus.label,
					description: 'Transcription is complete. Draft campaign log is being prepared.',
					nextAction: 'You can leave and return later; this durable status is saved.',
					tone: 'generating'
				};
			case 'ready_for_review':
				return {
					label: processingStatus.label,
					compactLabel: processingStatus.label,
					description: 'Draft transcript and draft campaign log are available for table review.',
					nextAction: 'These are drafts, not the official session record.',
					tone: 'ready'
				};
			case 'failed': {
				const failedStep = processingStatus.failedStepLabel ?? 'Processing';
				const retryCopy = retryRecoveryCopy(processingStatus.failedStep);

				return {
					label: processingStatus.label,
					compactLabel: `${processingStatus.label}: ${failedStep}`,
					description:
						retryCopy === null
							? `${failedStep} failed. Retry is available from the failed processing step.`
							: `${failedStep} failed. ${retryCopy}`,
					nextAction: 'Provider details stay hidden from this table-facing view.',
					tone: 'failed'
				};
			}
			case 'abandoned':
				return {
					label: processingStatus.label,
					compactLabel: processingStatus.label,
					description: 'This unpublished draft was deleted during processing.',
					nextAction: 'Late processing results will not update the campaign record.',
					tone: 'idle'
				};
		}
	}

	function retryActiveDescriptor(failedStep: ProcessingFailedStep): StatusDescriptor {
		switch (failedStep) {
			case 'transcription':
				return {
					label: 'Transcribing',
					compactLabel: 'Transcribing',
					description: 'Retry started from transcription. Retained raw audio is being reused.',
					nextAction: 'No re-upload is needed. You can leave and return later.',
					tone: 'transcribing'
				};
			case 'campaign_log_generation':
				return {
					label: 'Generating Campaign Log',
					compactLabel: 'Generating Campaign Log',
					description:
						'Retry started from campaign-log generation. The draft transcript is being reused.',
					nextAction: 'Successful transcription will not rerun. You can leave and return later.',
					tone: 'generating'
				};
		}
	}

	function retryRecoveryCopy(failedStep: ProcessingFailedStep | undefined): string | null {
		switch (failedStep) {
			case 'transcription':
				return 'Retry will use the retained raw audio. No re-upload is needed.';
			case 'campaign_log_generation':
				return 'Retry will use the existing draft transcript. Transcription will not rerun.';
			default:
				return null;
		}
	}

	function retryActionLabel(failedStep: ProcessingFailedStep): string {
		switch (failedStep) {
			case 'transcription':
				return 'Retry transcription';
			case 'campaign_log_generation':
				return 'Retry campaign-log generation';
		}
	}

	function requestRetry(failedStep: ProcessingFailedStep) {
		if (retryState === 'submitting' || retryState === 'active') {
			return;
		}

		void onRetry?.(failedStep);
	}

	function formatUpdatedAt(value: string): string {
		const parsed = new Date(value);

		if (Number.isNaN(parsed.getTime())) {
			return value;
		}

		return new Intl.DateTimeFormat('en-GB', {
			day: '2-digit',
			month: 'short',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
			timeZone: 'UTC',
			timeZoneName: 'short'
		}).format(parsed);
	}

	function panelToneClass(tone: StatusTone): string {
		switch (tone) {
			case 'idle':
				return 'border-slate-200 bg-slate-50/70';
			case 'transcribing':
				return 'border-sky-200 bg-sky-50/70';
			case 'generating':
				return 'border-amber-200 bg-amber-50/70';
			case 'ready':
				return 'border-emerald-200 bg-emerald-50/70';
			case 'failed':
				return 'border-red-200 bg-red-50/70';
		}
	}

	function iconToneClass(tone: StatusTone): string {
		switch (tone) {
			case 'idle':
				return 'border-slate-200 bg-white text-slate-700';
			case 'transcribing':
				return 'border-sky-200 bg-white text-sky-700';
			case 'generating':
				return 'border-amber-200 bg-white text-amber-800';
			case 'ready':
				return 'border-emerald-200 bg-white text-emerald-700';
			case 'failed':
				return 'border-red-200 bg-white text-red-700';
		}
	}

	function compactToneClass(tone: StatusTone): string {
		switch (tone) {
			case 'idle':
				return 'border-slate-200 bg-slate-50 text-slate-700';
			case 'transcribing':
				return 'border-sky-200 bg-sky-50 text-sky-800';
			case 'generating':
				return 'border-amber-200 bg-amber-50 text-amber-900';
			case 'ready':
				return 'border-emerald-200 bg-emerald-50 text-emerald-800';
			case 'failed':
				return 'border-red-200 bg-red-50 text-red-800';
		}
	}

	function retryMessageClass(tone: RetryFeedbackTone): string {
		switch (tone) {
			case 'status':
				return 'border-sky-200 bg-sky-50 text-sky-900';
			case 'success':
				return 'border-emerald-200 bg-emerald-50 text-emerald-900';
			case 'error':
				return 'border-red-200 bg-red-50 text-red-900';
		}
	}

	function retryFeedbackMessage(tone: RetryFeedbackTone, message: string): RetryFeedback {
		return { tone, message };
	}
</script>

{#if variant === 'compact'}
	<Badge
		variant="outline"
		class={['max-w-full whitespace-normal', compactToneClass(descriptor.tone)]}
	>
		{@render StatusIcon({ className: 'size-3.5 shrink-0' })}
		<span class="min-w-0">{descriptor.compactLabel}</span>
	</Badge>
{:else}
	<section
		aria-labelledby="session-processing-status-heading"
		class={[
			'rounded-lg border px-4 py-4 shadow-sm',
			'grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start',
			panelToneClass(descriptor.tone)
		]}
	>
		<span
			class={[
				'inline-flex size-10 items-center justify-center rounded-md border',
				iconToneClass(descriptor.tone)
			]}
		>
			{@render StatusIcon({ className: 'size-5' })}
		</span>

		<div class="min-w-0 space-y-2">
			<svelte:element
				this={headingTag}
				id="session-processing-status-heading"
				class="text-sm font-medium text-muted-foreground"
			>
				Processing status
			</svelte:element>
			<div class="flex flex-wrap items-center gap-2">
				<p class="text-xl font-semibold tracking-normal text-foreground">{descriptor.label}</p>
				{#if updatedText}
					<span class="text-xs leading-5 text-muted-foreground">Last updated {updatedText}</span>
				{/if}
			</div>
			<p class="text-sm leading-6 text-foreground">{descriptor.description}</p>
			<p class="text-sm leading-6 text-muted-foreground">{descriptor.nextAction}</p>
			{#if retryMessage !== null}
				<p
					role={retryMessage.tone === 'error' ? 'alert' : 'status'}
					class={[
						'rounded-md border px-3 py-2 text-sm leading-6',
						retryMessageClass(retryMessage.tone)
					]}
				>
					{retryMessage.message}
				</p>
			{/if}
			{#if canShowRetryAction && failedStepForAction !== null}
				<div class="flex flex-wrap items-center gap-2 pt-1">
					<Button
						type="button"
						variant={retryState === 'submitting' ? 'secondary' : 'default'}
						disabled={retryState === 'submitting'}
						onclick={() => requestRetry(failedStepForAction)}
					>
						{#if retryState === 'submitting'}
							<LoaderCircle data-icon="inline-start" class="size-4" aria-hidden="true" />
							<span>Retry starting</span>
						{:else}
							<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
							<span>{retryActionLabel(failedStepForAction)}</span>
						{/if}
					</Button>
				</div>
			{/if}
		</div>
	</section>
{/if}

{#snippet StatusIcon({ className }: { className: string })}
	{#if descriptor.tone === 'idle'}
		<Clock3 class={className} aria-hidden="true" />
	{:else if descriptor.tone === 'transcribing'}
		<LoaderCircle class={className} aria-hidden="true" />
	{:else if descriptor.tone === 'generating'}
		<FileClock class={className} aria-hidden="true" />
	{:else if descriptor.tone === 'ready'}
		<CheckCircle2 class={className} aria-hidden="true" />
	{:else}
		<AlertTriangle class={className} aria-hidden="true" />
	{/if}
{/snippet}
