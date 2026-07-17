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
	import CampaignStatusBadge from '$lib/components/campaign-record/atoms/campaign-status-badge.svelte';
	import type { RemoteCampaignSessionProcessingStatus } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

	type ProcessingFailedStep = NonNullable<RemoteCampaignSessionProcessingStatus['failedStep']>;
	type IdleMode = 'awaiting_upload' | 'materials_available';
	type RetryUiState = 'idle' | 'submitting' | 'active';
	type RetryFeedbackTone = 'status' | 'success' | 'error';
	type RetryUnavailableReason =
		| 'missing_retained_raw_audio'
		| 'missing_draft_transcript'
		| 'processing_status_not_failed'
		| 'failed_step_mismatch'
		| 'session_processing_rejected';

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
		retryUnavailableReason?: RetryUnavailableReason | null;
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
	type ProcessingRailState = 'complete' | 'current' | 'upcoming' | 'failed';

	interface ProcessingRailStep {
		index: string;
		label: string;
		state: ProcessingRailState;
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
		retryUnavailableReason = null
	}: Props = $props();

	const failedStepForAction = $derived(
		status?.status === 'failed' && status.failedStep !== undefined ? status.failedStep : null
	);
	const activeRetryStep = $derived(retryStep ?? failedStepForAction);
	const descriptor = $derived(
		describeStatus(status, idleMode, retryState, activeRetryStep, retryUnavailableReason)
	);
	const guardrail = $derived(
		describeGuardrail(status, idleMode, retryState, activeRetryStep, retryUnavailableReason)
	);
	const processingRail = $derived(
		describeProcessingRail(status, idleMode, retryState, activeRetryStep)
	);
	const updatedText = $derived(status === null ? null : formatUpdatedAt(status.updatedAt));
	const headingTag = $derived(`h${headingLevel}`);
	const canShowRetryAction = $derived(
		variant === 'panel' &&
			failedStepForAction !== null &&
			onRetry !== undefined &&
			retryState !== 'active' &&
			retryUnavailableReason === null
	);
	const retryMessage = $derived(
		retryState === 'submitting'
			? retryFeedbackMessage('status', 'Retry starting.')
			: retryState === 'active'
				? null
				: retryFeedback
	);

	function describeStatus(
		processingStatus: RemoteCampaignSessionProcessingStatus | null,
		currentIdleMode: IdleMode,
		currentRetryState: RetryUiState,
		currentRetryStep: ProcessingFailedStep | null,
		currentRetryUnavailableReason: RetryUnavailableReason | null
	): StatusDescriptor {
		if (currentRetryState === 'active' && currentRetryStep !== null) {
			return retryActiveDescriptor(currentRetryStep);
		}

		if (currentRetryUnavailableReason !== null && processingStatus?.status === 'failed') {
			return retryUnavailableDescriptor(currentRetryUnavailableReason);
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
		currentRetryStep: ProcessingFailedStep | null,
		currentRetryUnavailableReason: RetryUnavailableReason | null
	): StatusGuardrail {
		if (currentRetryState === 'active' && currentRetryStep !== null) {
			return {
				label: 'Retry in progress',
				message: 'The retry uses retained table material and can be checked later.',
				tone: currentRetryStep === 'transcription' ? 'processing' : 'draft'
			};
		}

		if (currentRetryUnavailableReason !== null && processingStatus?.status === 'failed') {
			return retryUnavailableGuardrail(currentRetryUnavailableReason);
		}

		if (processingStatus === null) {
			return currentIdleMode === 'materials_available'
				? {
						label: 'No processing in progress',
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

	function retryUnavailableDescriptor(reason: RetryUnavailableReason): StatusDescriptor {
		if (reason === 'missing_draft_transcript') {
			return {
				label: 'Failed',
				compactLabel: 'Failed: Campaign Log Generation',
				description:
					'Campaign-log generation failed, and the draft transcript needed for retry is no longer available.',
				nextAction:
					'Choose the session recording below and upload it again to rebuild the draft materials.',
				tone: 'failed'
			};
		}

		if (reason === 'processing_status_not_failed' || reason === 'failed_step_mismatch') {
			return {
				label: 'Status changed',
				compactLabel: 'Status changed',
				description: 'The processing state changed before retry could start.',
				nextAction: 'Reload the session before choosing another recovery action.',
				tone: 'failed'
			};
		}

		if (reason === 'session_processing_rejected') {
			return {
				label: 'Retry unavailable',
				compactLabel: 'Retry unavailable',
				description: 'Retry could not start from this failed processing step.',
				nextAction: 'Reload the session later to check whether retry is available again.',
				tone: 'failed'
			};
		}

		return {
			label: 'Failed',
			compactLabel: 'Failed: Transcription',
			description: 'Transcription failed, and the retained recording is no longer available.',
			nextAction: 'Choose the session recording below and upload it again to restart processing.',
			tone: 'failed'
		};
	}

	function retryUnavailableGuardrail(reason: RetryUnavailableReason): StatusGuardrail {
		if (reason === 'missing_retained_raw_audio' || reason === 'missing_draft_transcript') {
			return {
				label: 'Re-upload required',
				message: 'A new accepted recording will restart processing from transcription.',
				tone: 'blocked'
			};
		}

		if (reason === 'processing_status_not_failed' || reason === 'failed_step_mismatch') {
			return {
				label: 'Refresh session state',
				message: 'Reload before choosing another processing recovery action.',
				tone: 'blocked'
			};
		}

		return {
			label: 'Retry unavailable',
			message: 'The failed step stays visible. Reload later to check recovery again.',
			tone: 'blocked'
		};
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
				return 'border-campaign-state-processing-content text-campaign-state-processing-content';
			case 'success':
				return 'border-campaign-state-official-content text-campaign-state-official-content';
			case 'error':
				return 'border-campaign-state-blocked-content text-campaign-state-blocked-content';
		}
	}

	function guardrailClass(tone: CampaignTone): string {
		switch (tone) {
			case 'official':
				return 'border-campaign-state-official-content text-campaign-state-official-content';
			case 'draft':
				return 'border-campaign-accent text-campaign-accent';
			case 'processing':
				return 'border-campaign-state-processing-content text-campaign-state-processing-content';
			case 'blocked':
				return 'border-campaign-state-blocked-content text-campaign-state-blocked-content';
			case 'supporting':
				return 'border-border text-foreground';
		}
	}

	function retryFeedbackMessage(tone: RetryFeedbackTone, message: string): RetryFeedback {
		return { tone, message };
	}

	function describeProcessingRail(
		processingStatus: RemoteCampaignSessionProcessingStatus | null,
		currentIdleMode: IdleMode,
		currentRetryState: RetryUiState,
		currentRetryStep: ProcessingFailedStep | null
	): ProcessingRailStep[] {
		const states: ProcessingRailState[] = ['upcoming', 'upcoming', 'upcoming'];

		if (currentRetryState === 'active' && currentRetryStep !== null) {
			states[0] = 'complete';
			states[1] = currentRetryStep === 'transcription' ? 'current' : 'complete';
			states[2] = currentRetryStep === 'campaign_log_generation' ? 'current' : 'upcoming';
		} else if (processingStatus === null) {
			if (currentIdleMode === 'materials_available') {
				states.fill('complete');
			} else {
				states[0] = 'current';
			}
		} else {
			switch (processingStatus.status) {
				case 'transcribing':
					states[0] = 'complete';
					states[1] = 'current';
					break;
				case 'generating_campaign_log':
					states[0] = 'complete';
					states[1] = 'complete';
					states[2] = 'current';
					break;
				case 'ready_for_review':
					states.fill('complete');
					break;
				case 'failed':
					states[0] = 'complete';
					if (processingStatus.failedStep === 'campaign_log_generation') {
						states[1] = 'complete';
						states[2] = 'failed';
					} else {
						states[1] = 'failed';
					}
					break;
				case 'abandoned':
					states[0] = 'complete';
					break;
			}
		}

		return [
			{ index: '01', label: 'Capture', state: states[0] },
			{ index: '02', label: 'Transcript', state: states[1] },
			{ index: '03', label: 'Campaign log', state: states[2] }
		];
	}

	function railStateLabel(state: ProcessingRailState): string {
		switch (state) {
			case 'complete':
				return 'Complete';
			case 'current':
				return 'Current';
			case 'upcoming':
				return 'Up next';
			case 'failed':
				return 'Failed';
		}
	}

	function railStateClass(state: ProcessingRailState): string {
		switch (state) {
			case 'complete':
				return 'border-campaign-state-official-content text-campaign-state-official-content';
			case 'current':
				return 'border-campaign-state-processing-content text-campaign-state-processing-content';
			case 'failed':
				return 'border-campaign-state-blocked-content text-campaign-state-blocked-content';
			case 'upcoming':
				return 'border-border text-muted-foreground';
		}
	}

	function statusTextClass(tone: StatusTone): string {
		switch (tone) {
			case 'idle':
				return 'text-foreground';
			case 'transcribing':
				return 'text-campaign-state-processing-content';
			case 'generating':
				return 'text-campaign-accent';
			case 'ready':
				return 'text-campaign-state-official-content';
			case 'failed':
				return 'text-campaign-state-blocked-content';
		}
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
		class="grid grid-cols-[2.75rem_minmax(0,1fr)] border-y border-border"
	>
		<div
			class={[
				'flex justify-end border-r border-border pt-5 pr-3',
				statusTextClass(descriptor.tone)
			]}
			aria-hidden="true"
		>
			{@render StatusIcon({ className: 'size-4 shrink-0' })}
		</div>

		<div class="min-w-0 space-y-4 py-5 pl-4 sm:pl-5">
			<svelte:element
				this={headingTag}
				id="session-processing-status-heading"
				class="text-xs font-semibold tracking-kicker text-muted-foreground uppercase"
			>
				Processing status
			</svelte:element>
			<div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
				<p class="text-xl leading-tight font-semibold tracking-tight">{descriptor.label}</p>
				{#if updatedText}
					<time class="text-xs leading-5 text-muted-foreground" datetime={status?.updatedAt}>
						Last updated {updatedText}
					</time>
				{/if}
			</div>
			<div class="max-w-3xl space-y-1">
				<p class="text-sm leading-6 text-foreground">{descriptor.description}</p>
				<p class="text-sm leading-6 text-muted-foreground">{descriptor.nextAction}</p>
			</div>

			<ol class="grid grid-cols-3 border-y border-border" aria-label="Processing steps">
				{#each processingRail as step (step.index)}
					<li
						class={['border-l-2 py-2.5 pl-2 first:border-l-0 sm:pl-3', railStateClass(step.state)]}
					>
						<p class="text-[0.65rem] font-semibold tracking-kicker uppercase tabular-nums">
							{step.index} / {railStateLabel(step.state)}
						</p>
						<p class="mt-0.5 text-xs font-semibold sm:text-sm">{step.label}</p>
					</li>
				{/each}
			</ol>

			<div class={['border-l-2 pl-3', guardrailClass(guardrail.tone)]}>
				<p class="text-sm font-semibold">{guardrail.label}</p>
				<p class="mt-0.5 text-sm leading-6 text-muted-foreground">{guardrail.message}</p>
			</div>
			{#if retryMessage !== null}
				<p
					role={retryMessage.tone === 'error' ? 'alert' : 'status'}
					class={['border-l-2 py-1 pl-3 text-sm leading-6', retryMessageClass(retryMessage.tone)]}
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
