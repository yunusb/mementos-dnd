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
	import { formatDateTime } from '$lib/i18n/format';
	import type { RemoteCampaignSessionProcessingStatus } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';
	import { m } from '$lib/paraglide/messages';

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
	const updatedText = $derived(status === null ? null : formatDateTime(status.updatedAt));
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
			? retryFeedbackMessage('status', m.processing_retry_starting_status())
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
					label: m.processing_no_active(),
					compactLabel: m.processing_no_active(),
					description: m.processing_materials_available(),
					nextAction: m.processing_review_or_upload(),
					tone: 'idle'
				};
			}

			return {
				label: m.processing_none_yet(),
				compactLabel: m.processing_none_yet(),
				description: m.processing_upload_to_start(),
				nextAction: m.processing_upload_next(),
				tone: 'idle'
			};
		}

		switch (processingStatus.status) {
			case 'transcribing':
				return {
					label: m.processing_transcribing(),
					compactLabel: m.processing_transcribing(),
					description: m.processing_transcribing_description(),
					nextAction: m.processing_leave_and_return(),
					tone: 'transcribing'
				};
			case 'generating_campaign_log':
				return {
					label: m.processing_generating_log(),
					compactLabel: m.processing_generating_log(),
					description: m.processing_generating_description(),
					nextAction: m.processing_leave_and_return(),
					tone: 'generating'
				};
			case 'ready_for_review':
				return {
					label: m.processing_ready_review(),
					compactLabel: m.processing_ready_review(),
					description: m.processing_ready_description(),
					nextAction: m.processing_drafts_not_official(),
					tone: 'ready'
				};
			case 'failed': {
				const failedStep = processingFailedStepLabel(processingStatus.failedStep);
				const retryCopy = retryRecoveryCopy(processingStatus.failedStep);

				return {
					label: m.processing_failed(),
					compactLabel: m.processing_failed_compact({
						status: m.processing_failed(),
						step: failedStep
					}),
					description:
						retryCopy === null
							? m.processing_failed_retry_description({ step: failedStep })
							: m.processing_failed_recovery_description({
									step: failedStep,
									recovery: retryCopy
								}),
					nextAction: m.processing_technical_hidden(),
					tone: 'failed'
				};
			}
			case 'abandoned':
				return {
					label: m.processing_abandoned(),
					compactLabel: m.processing_abandoned(),
					description: m.processing_abandoned_description(),
					nextAction: m.processing_abandoned_next(),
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
				label: m.processing_guard_retry_active(),
				message: m.processing_guard_retry_active_message(),
				tone: currentRetryStep === 'transcription' ? 'processing' : 'draft'
			};
		}

		if (currentRetryUnavailableReason !== null && processingStatus?.status === 'failed') {
			return retryUnavailableGuardrail(currentRetryUnavailableReason);
		}

		if (processingStatus === null) {
			return currentIdleMode === 'materials_available'
				? {
						label: m.processing_guard_none(),
						message: m.processing_guard_none_message(),
						tone: 'supporting'
					}
				: {
						label: m.processing_guard_awaiting(),
						message: m.processing_guard_awaiting_message(),
						tone: 'supporting'
					};
		}

		switch (processingStatus.status) {
			case 'transcribing':
			case 'generating_campaign_log':
				return {
					label: m.processing_guard_saved(),
					message: m.processing_guard_saved_message(),
					tone: processingStatus.status === 'transcribing' ? 'processing' : 'draft'
				};
			case 'ready_for_review':
				return {
					label: m.processing_guard_review(),
					message: m.processing_guard_review_message(),
					tone: 'official'
				};
			case 'failed':
				return {
					label: m.processing_guard_recovery(),
					message: m.processing_guard_recovery_message(),
					tone: 'blocked'
				};
			case 'abandoned':
				return {
					label: m.processing_guard_deleted(),
					message: m.processing_guard_deleted_message(),
					tone: 'supporting'
				};
		}
	}

	function retryActiveDescriptor(failedStep: ProcessingFailedStep): StatusDescriptor {
		switch (failedStep) {
			case 'transcription':
				return {
					label: m.processing_transcribing(),
					compactLabel: m.processing_transcribing(),
					description: m.processing_retry_transcription_description(),
					nextAction: m.processing_retry_transcription_next(),
					tone: 'transcribing'
				};
			case 'campaign_log_generation':
				return {
					label: m.processing_generating_log(),
					compactLabel: m.processing_generating_log(),
					description: m.processing_retry_generation_description(),
					nextAction: m.processing_retry_generation_next(),
					tone: 'generating'
				};
		}
	}

	function retryUnavailableDescriptor(reason: RetryUnavailableReason): StatusDescriptor {
		if (reason === 'missing_draft_transcript') {
			return {
				label: m.processing_failed(),
				compactLabel: m.processing_failed_log_compact(),
				description: m.processing_missing_transcript_description(),
				nextAction: m.processing_missing_transcript_next(),
				tone: 'failed'
			};
		}

		if (reason === 'processing_status_not_failed' || reason === 'failed_step_mismatch') {
			return {
				label: m.processing_status_changed(),
				compactLabel: m.processing_status_changed(),
				description: m.processing_status_changed_description(),
				nextAction: m.processing_status_changed_next(),
				tone: 'failed'
			};
		}

		if (reason === 'session_processing_rejected') {
			return {
				label: m.processing_retry_unavailable(),
				compactLabel: m.processing_retry_unavailable(),
				description: m.processing_retry_rejected_description(),
				nextAction: m.processing_retry_rejected_next(),
				tone: 'failed'
			};
		}

		return {
			label: m.processing_failed(),
			compactLabel: m.processing_failed_transcription_compact(),
			description: m.processing_missing_audio_description(),
			nextAction: m.processing_missing_audio_next(),
			tone: 'failed'
		};
	}

	function retryUnavailableGuardrail(reason: RetryUnavailableReason): StatusGuardrail {
		if (reason === 'missing_retained_raw_audio' || reason === 'missing_draft_transcript') {
			return {
				label: m.processing_guard_reupload(),
				message: m.processing_guard_reupload_message(),
				tone: 'blocked'
			};
		}

		if (reason === 'processing_status_not_failed' || reason === 'failed_step_mismatch') {
			return {
				label: m.processing_guard_refresh(),
				message: m.processing_guard_refresh_message(),
				tone: 'blocked'
			};
		}

		return {
			label: m.processing_retry_unavailable(),
			message: m.processing_guard_retry_unavailable_message(),
			tone: 'blocked'
		};
	}

	function retryRecoveryCopy(failedStep: ProcessingFailedStep | undefined): string | null {
		switch (failedStep) {
			case 'transcription':
				return m.processing_recovery_transcription();
			case 'campaign_log_generation':
				return m.processing_recovery_generation();
			default:
				return null;
		}
	}

	function retryActionLabel(failedStep: ProcessingFailedStep): string {
		switch (failedStep) {
			case 'transcription':
				return m.processing_retry_transcription_action();
			case 'campaign_log_generation':
				return m.processing_retry_generation_action();
		}
	}

	function processingFailedStepLabel(failedStep: ProcessingFailedStep | undefined): string {
		if (failedStep === 'transcription') return m.processing_rail_transcript();
		if (failedStep === 'campaign_log_generation') return m.processing_rail_campaign_log();
		return m.processing_step_fallback();
	}

	function requestRetry(failedStep: ProcessingFailedStep) {
		if (retryState === 'submitting' || retryState === 'active') {
			return;
		}

		void onRetry?.(failedStep);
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
			{ index: '01', label: m.processing_rail_capture(), state: states[0] },
			{ index: '02', label: m.processing_rail_transcript(), state: states[1] },
			{ index: '03', label: m.processing_rail_campaign_log(), state: states[2] }
		];
	}

	function railStateLabel(state: ProcessingRailState): string {
		switch (state) {
			case 'complete':
				return m.processing_rail_complete();
			case 'current':
				return m.processing_rail_current();
			case 'upcoming':
				return m.processing_rail_up_next();
			case 'failed':
				return m.processing_rail_failed();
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
				{m.processing_status_heading()}
			</svelte:element>
			<div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
				<p class="text-xl leading-tight font-semibold tracking-tight">{descriptor.label}</p>
				{#if updatedText}
					<time class="text-xs leading-5 text-muted-foreground" datetime={status?.updatedAt}>
						{m.processing_last_updated({ date: updatedText })}
					</time>
				{/if}
			</div>
			<div class="max-w-3xl space-y-1">
				<p class="text-sm leading-6 text-foreground">{descriptor.description}</p>
				<p class="text-sm leading-6 text-muted-foreground">{descriptor.nextAction}</p>
			</div>

			<ol class="grid grid-cols-3 border-y border-border" aria-label={m.processing_steps_label()}>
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
							<span>{m.processing_retry_starting()}</span>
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
