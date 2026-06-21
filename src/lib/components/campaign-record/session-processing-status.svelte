<script lang="ts">
	import {
		AlertTriangle,
		CheckCircle2,
		Clock3,
		FileClock,
		LoaderCircle,
		RotateCcw
	} from '@lucide/svelte';

	import { Button } from '$lib/components/ui/button';
	import CampaignIconToken from '$lib/components/campaign-record/atoms/campaign-icon-token.svelte';
	import CampaignStatusBadge from '$lib/components/campaign-record/atoms/campaign-status-badge.svelte';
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
	type CampaignTone = 'official' | 'draft' | 'processing' | 'supporting' | 'blocked';

	interface StatusDescriptor {
		label: string;
		compactLabel: string;
		description: string;
		nextAction: string;
		tone: StatusTone;
	}
	interface StatusGuardrail {
		label: string;
		message: string;
		tone: CampaignTone;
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
	const guardrail = $derived(describeGuardrail(status, idleMode, retryState, activeRetryStep));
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
					nextAction: 'Technical error details stay hidden from this table-facing view.',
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

	function describeGuardrail(
		processingStatus: RemoteCampaignSessionProcessingStatus | null,
		currentIdleMode: IdleMode,
		currentRetryState: RetryUiState,
		currentRetryStep: ProcessingFailedStep | null
	): StatusGuardrail {
		if (currentRetryState === 'active' && currentRetryStep !== null) {
			return {
				label: 'Retry in progress',
				message: 'The retry uses retained table material and can be checked later.',
				tone: currentRetryStep === 'transcription' ? 'processing' : 'draft'
			};
		}

		if (processingStatus === null) {
			return currentIdleMode === 'materials_available'
				? {
						label: 'No active job',
						message: 'Review materials stay available without starting another processing run.',
						tone: 'supporting'
					}
				: {
						label: 'Awaiting capture',
						message: 'Upload one compressed recording to start the table record workflow.',
						tone: 'supporting'
					};
		}

		switch (processingStatus.status) {
			case 'transcribing':
			case 'generating_campaign_log':
				return {
					label: 'Saved processing step',
					message: 'Safe to leave and return while the table record is prepared.',
					tone: processingStatus.status === 'transcribing' ? 'processing' : 'draft'
				};
			case 'ready_for_review':
				return {
					label: 'Review gate',
					message: 'Draft materials are ready; an official record still requires table review.',
					tone: 'official'
				};
			case 'failed':
				return {
					label: 'Recovery guardrail',
					message: 'Failed step remains visible until retry succeeds.',
					tone: 'blocked'
				};
			case 'abandoned':
				return {
					label: 'Deleted draft guardrail',
					message: 'Late processing results are ignored for this deleted draft.',
					tone: 'supporting'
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
		return `campaign-tone-${campaignToneForStatus(tone)}`;
	}

	function campaignToneForStatus(tone: StatusTone): CampaignTone {
		switch (tone) {
			case 'idle':
				return 'supporting';
			case 'transcribing':
				return 'processing';
			case 'generating':
				return 'draft';
			case 'ready':
				return 'official';
			case 'failed':
				return 'blocked';
		}
	}

	function retryMessageClass(tone: RetryFeedbackTone): string {
		switch (tone) {
			case 'status':
				return 'campaign-tone-processing';
			case 'success':
				return 'campaign-tone-official';
			case 'error':
				return 'campaign-tone-blocked';
		}
	}

	function retryFeedbackMessage(tone: RetryFeedbackTone, message: string): RetryFeedback {
		return { tone, message };
	}
</script>

{#if variant === 'compact'}
	<CampaignStatusBadge tone={campaignToneForStatus(descriptor.tone)}>
		{@render StatusIcon({ className: 'size-3.5 shrink-0' })}
		<span class="min-w-0">{descriptor.compactLabel}</span>
	</CampaignStatusBadge>
{:else}
	<section
		aria-labelledby="session-processing-status-heading"
		class={[
			'campaign-record-sheet rounded-lg border px-4 py-4 shadow-sm',
			'grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start',
			panelToneClass(descriptor.tone)
		]}
	>
		<CampaignIconToken tone={campaignToneForStatus(descriptor.tone)} size="lg">
			{@render StatusIcon({ className: 'size-5' })}
		</CampaignIconToken>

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
			<div class="campaign-field-note flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
				<CampaignStatusBadge tone={guardrail.tone}>{guardrail.label}</CampaignStatusBadge>
				<p class="text-sm leading-6 text-muted-foreground">{guardrail.message}</p>
			</div>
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
