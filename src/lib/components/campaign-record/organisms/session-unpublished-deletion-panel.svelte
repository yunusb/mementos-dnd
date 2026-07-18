<script lang="ts">
	import {
		AlertTriangle,
		CheckCircle2,
		ChevronDown,
		LoaderCircle,
		RotateCcw,
		Trash2
	} from '@lucide/svelte';

	import CampaignAlert from '$lib/components/campaign-record/molecules/campaign-alert.svelte';
	import { AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import type {
		DeleteUnpublishedSessionDraftRemoteResult,
		ReadUnpublishedSessionDeletionReadinessRemoteResult,
		RemoteUnpublishedSessionDeletionReadiness
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';
	import * as m from '$lib/paraglide/messages.js';

	type ReadUnpublishedSessionDeletionReadiness = (input: {
		campaignId: string;
		sessionId: string;
	}) => Promise<ReadUnpublishedSessionDeletionReadinessRemoteResult>;
	type DeleteUnpublishedSessionDraft = (input: {
		campaignId: string;
		sessionId: string;
	}) => Promise<DeleteUnpublishedSessionDraftRemoteResult>;
	type DeletionLoadState = 'idle' | 'loading' | 'ready';
	type DeleteState = 'idle' | 'submitting' | 'deleted';
	type DeletionTone = 'ready' | 'success' | 'unavailable' | 'danger';

	interface DeletionFeedback {
		tone: 'success' | 'error';
		title: string;
		message: string;
	}

	interface DeletionDisplay {
		title: string;
		message: string;
		tone: DeletionTone;
	}

	interface Props {
		campaignId: string;
		sessionId: string;
		sessionTitle: string;
		readUnpublishedSessionDeletionReadiness: ReadUnpublishedSessionDeletionReadiness;
		deleteUnpublishedSessionDraft: DeleteUnpublishedSessionDraft;
		refreshKey?: string;
		onDeleted?: () => void | Promise<void>;
		headingLevel?: 2 | 3 | 4;
	}

	let {
		campaignId,
		sessionId,
		sessionTitle,
		readUnpublishedSessionDeletionReadiness,
		deleteUnpublishedSessionDraft,
		refreshKey = '',
		onDeleted = undefined,
		headingLevel = 2
	}: Props = $props();

	let currentLoadKey = $state('');
	let loadState = $state<DeletionLoadState>('idle');
	let readinessResult = $state<ReadUnpublishedSessionDeletionReadinessRemoteResult | null>(null);
	let confirmationOpen = $state(false);
	let deleteState = $state<DeleteState>('idle');
	let feedback = $state<DeletionFeedback | null>(null);
	let deletedNotified = $state(false);

	const loadKey = $derived(`${campaignId}:${sessionId}:${refreshKey}`);
	const readiness = $derived(unpublishedDeletionReadiness(readinessResult));
	const activeProcessing = $derived(readiness?.activeProcessing ?? null);
	const activeStepDisplay = $derived(
		activeProcessing === null ? null : activeProcessingStepLabel(activeProcessing.activeStep)
	);
	const actionLabel = $derived(
		activeProcessing === null ? m.deletion_action_unpublished() : m.deletion_action_processing()
	);
	const submittingMessage = $derived(
		activeProcessing === null ? m.deletion_submitting() : m.deletion_submitting_processing()
	);
	const displaySessionTitle = $derived(readiness?.title ?? sessionTitle);
	const headingTag = $derived(`h${headingLevel}`);
	const unavailableDisplay = $derived(
		readinessResult !== null && !readinessResult.ok
			? deletionUnavailableDisplay(readinessResult)
			: null
	);
	const isGone = $derived(
		deleteState === 'deleted' ||
			(readinessResult !== null &&
				!readinessResult.ok &&
				(readinessResult.code === 'SESSION_ALREADY_DELETED' ||
					readinessResult.code === 'SESSION_NOT_FOUND'))
	);

	$effect(() => {
		if (currentLoadKey === loadKey) {
			return;
		}

		currentLoadKey = loadKey;
		void loadDeletionReadiness(loadKey);
	});

	$effect(() => {
		if (!isGone || deletedNotified) {
			return;
		}

		deletedNotified = true;
		void onDeleted?.();
	});

	async function loadDeletionReadiness(expectedLoadKey = loadKey) {
		loadState = 'loading';
		confirmationOpen = false;
		deleteState = deleteState === 'deleted' ? 'deleted' : 'idle';
		feedback = feedback?.tone === 'success' ? feedback : null;

		const result = await readUnpublishedSessionDeletionReadiness({ campaignId, sessionId });
		if (currentLoadKey !== expectedLoadKey) {
			return;
		}

		readinessResult = result;
		loadState = 'ready';
	}

	function unpublishedDeletionReadiness(
		result: ReadUnpublishedSessionDeletionReadinessRemoteResult | null
	): RemoteUnpublishedSessionDeletionReadiness | null {
		return result !== null && result.ok ? result.readiness : null;
	}

	async function confirmDeletion() {
		if (readiness === null || deleteState === 'submitting') {
			return;
		}

		deleteState = 'submitting';
		feedback = null;

		const result = await deleteUnpublishedSessionDraft({ campaignId, sessionId });
		deleteState = 'idle';

		if (result.ok) {
			confirmationOpen = false;
			deleteState = 'deleted';
			const deletedActiveProcessing =
				result.deletion.abandonedProcessing ?? readiness.activeProcessing ?? null;
			feedback = {
				tone: 'success',
				title:
					deletedActiveProcessing === null
						? m.deletion_success_unpublished()
						: m.deletion_success_processing(),
				message:
					deletedActiveProcessing === null
						? m.deletion_success_named({ title: readiness.title })
						: m.deletion_success_late_ignored()
			};
			return;
		}

		if (result.code === 'SESSION_ALREADY_DELETED' || result.code === 'SESSION_NOT_FOUND') {
			confirmationOpen = false;
			deleteState = 'deleted';
			feedback = {
				tone: 'success',
				title:
					result.code === 'SESSION_ALREADY_DELETED'
						? m.deletion_already_deleted()
						: m.deletion_session_missing_title(),
				message:
					result.code === 'SESSION_ALREADY_DELETED'
						? m.deletion_already_deleted_message()
						: m.deletion_session_missing()
			};
			return;
		}

		feedback = {
			tone: 'error',
			title: deletionUnavailableDisplay(result).title,
			message: deletionUnavailableDisplay(result).message
		};
	}

	function deletionUnavailableDisplay(
		result: Exclude<
			| ReadUnpublishedSessionDeletionReadinessRemoteResult
			| DeleteUnpublishedSessionDraftRemoteResult,
			{ ok: true }
		>
	): DeletionDisplay {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return {
					title: m.deletion_unavailable(),
					message: m.deletion_members_only(),
					tone: 'unavailable'
				};
			case 'INVALID_INPUT':
				return {
					title: m.deletion_unavailable(),
					message: m.deletion_context_invalid(),
					tone: 'unavailable'
				};
			case 'SESSION_NOT_FOUND':
				return {
					title: m.deletion_session_missing_title(),
					message: m.deletion_session_missing(),
					tone: 'success'
				};
			case 'PUBLISHED_RECORD_DELETION_DEFERRED':
				return {
					title: m.deletion_published_deferred(),
					message: m.deletion_published_deferred_message(),
					tone: 'unavailable'
				};
			case 'ACTIVE_PROCESSING_DELETION_UNAVAILABLE':
				return {
					title: m.deletion_processing_unavailable(),
					message: m.deletion_processing_unavailable_message(),
					tone: 'unavailable'
				};
			case 'SESSION_ALREADY_DELETED':
				return {
					title: m.deletion_already_deleted(),
					message: m.deletion_already_deleted_message(),
					tone: 'success'
				};
			case 'UNPUBLISHED_SESSION_DELETION_UNAVAILABLE':
				return {
					title: m.deletion_unpublished_unavailable(),
					message: m.deletion_unpublished_unavailable_message(),
					tone: 'unavailable'
				};
		}
	}

	function materialLabel(
		materialClass: RemoteUnpublishedSessionDeletionReadiness['productAccessibleMaterials'][number]
	) {
		switch (materialClass) {
			case 'raw_audio':
				return m.deletion_material_audio();
			case 'draft_transcript':
				return m.deletion_material_transcript();
			case 'draft_campaign_log':
				return m.deletion_material_log();
			case 'draft_revision':
				return m.deletion_material_revisions();
		}
	}

	function activeProcessingStepLabel(
		activeStep: NonNullable<
			RemoteUnpublishedSessionDeletionReadiness['activeProcessing']
		>['activeStep']
	) {
		switch (activeStep) {
			case 'transcription':
				return m.deletion_step_transcribing();
			case 'campaign_log_generation':
				return m.deletion_step_log();
		}
	}
</script>

<section class="border-y border-border">
	<details class="group">
		<summary
			class="grid cursor-pointer list-none grid-cols-[2.75rem_minmax(0,1fr)] [&::-webkit-details-marker]:hidden"
		>
			<span
				class="border-r border-border pt-4 pr-3 text-right text-[0.65rem] font-semibold tracking-kicker text-muted-foreground uppercase"
				aria-hidden="true"
			>
				{m.deletion_control_short()}
			</span>
			<span class="flex min-w-0 items-start gap-3 py-4 pl-4 sm:pl-5">
				<span
					class={[
						'mt-0.5 shrink-0',
						deleteState === 'deleted' || unavailableDisplay?.tone === 'success'
							? 'text-campaign-state-official-content'
							: unavailableDisplay !== null
								? 'text-campaign-accent'
								: 'text-campaign-state-blocked-content'
					]}
				>
					{#if deleteState === 'deleted' || unavailableDisplay?.tone === 'success'}
						<CheckCircle2 class="size-4" aria-hidden="true" />
					{:else if unavailableDisplay !== null}
						<AlertTriangle class="size-4" aria-hidden="true" />
					{:else}
						<Trash2 class="size-4" aria-hidden="true" />
					{/if}
				</span>
				<span class="min-w-0 flex-1">
					<span class="block text-base font-semibold tracking-tight">
						{m.deletion_controls()}
					</span>
					<span class="mt-0.5 block text-xs leading-5 text-muted-foreground">
						{#if deleteState === 'deleted'}
							{m.deletion_summary_removed()}
						{:else if activeProcessing !== null}
							{m.deletion_summary_processing()}
						{:else if readiness !== null}
							{m.deletion_summary_unpublished()}
						{:else if loadState === 'loading'}
							{m.deletion_summary_loading()}
						{:else}
							{m.deletion_summary_guardrails()}
						{/if}
					</span>
				</span>
				<ChevronDown
					class="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
					aria-hidden="true"
				/>
			</span>
		</summary>

		<div class="grid grid-cols-[2.75rem_minmax(0,1fr)] border-t border-border">
			<div class="border-r border-border" aria-hidden="true"></div>
			<div
				role="region"
				aria-labelledby="unpublished-session-deletion-heading"
				class="min-w-0 space-y-4 py-5 pl-4 sm:pl-5"
			>
				<header class="min-w-0">
					<svelte:element
						this={headingTag}
						id="unpublished-session-deletion-heading"
						class="text-xl font-semibold tracking-tight"
					>
						{#if feedback?.tone === 'success'}
							{feedback.title}
						{:else if unavailableDisplay !== null}
							{unavailableDisplay.title}
						{:else if activeProcessing !== null}
							{m.deletion_action_processing()}
						{:else}
							{m.deletion_action_unpublished()}
						{/if}
					</svelte:element>
					<p class="mt-1 text-sm leading-6 text-muted-foreground">
						{#if deleteState === 'deleted'}
							{m.deletion_removed()}
						{:else if activeProcessing !== null}
							{m.deletion_processing_description()}
						{:else if readiness !== null}
							{m.deletion_available_description()}
						{:else if loadState === 'loading'}
							{m.deletion_loading_description()}
						{:else}
							{m.deletion_state_unavailable()}
						{/if}
					</p>
					<p class="mt-2 text-xs font-semibold text-muted-foreground">
						{m.deletion_guardrail({
							state:
								activeProcessing !== null
									? m.deletion_guardrail_processing()
									: readiness !== null
										? m.deletion_guardrail_unpublished()
										: m.deletion_guardrail_none()
						})}
					</p>
				</header>

				{#if loadState === 'loading'}
					<p role="status" class="flex gap-2 text-sm leading-6 text-muted-foreground">
						<LoaderCircle
							class="mt-1 size-4 shrink-0 animate-spin motion-reduce:animate-none"
							aria-hidden="true"
						/>
						<span>{m.deletion_loading_status()}</span>
					</p>
				{:else if feedback !== null}
					<CampaignAlert
						role={feedback.tone === 'success' ? 'status' : 'alert'}
						tone={feedback.tone === 'success' ? 'official' : 'blocked'}
					>
						{#if feedback.tone === 'success'}
							<CheckCircle2 class="size-4" aria-hidden="true" />
						{:else}
							<AlertTriangle class="size-4" aria-hidden="true" />
						{/if}
						{#if feedback.tone === 'error'}
							<AlertTitle role="heading" aria-level={headingLevel + 1}>
								{feedback.title}
							</AlertTitle>
						{/if}
						<AlertDescription>{feedback.message}</AlertDescription>
					</CampaignAlert>
				{/if}

				{#if readiness !== null && deleteState !== 'deleted'}
					<div class="space-y-3 text-sm leading-6">
						{#if activeProcessing !== null}
							<div class="space-y-2">
								<p>{m.deletion_processing_stops()}</p>
								<p>{m.deletion_late_no_recreate()}</p>
								<p class="text-muted-foreground">
									{m.deletion_cleanup_private()}
								</p>
							</div>
						{:else}
							<p>
								{m.deletion_member_removal()}
							</p>
							<p class="text-muted-foreground">
								{m.deletion_official_unchanged()}
							</p>
						{/if}
						<div
							class="flex flex-wrap gap-x-4 gap-y-1 border-y border-border py-2 text-xs text-muted-foreground"
							aria-label={m.deletion_scope()}
						>
							{#each readiness.productAccessibleMaterials as materialClass (materialClass)}
								<span class="border-l-2 border-campaign-state-blocked-content pl-2">
									{materialLabel(materialClass)}
								</span>
							{/each}
						</div>
					</div>

					{#if confirmationOpen}
						<CampaignAlert tone="blocked">
							<Trash2 class="size-4" aria-hidden="true" />
							<AlertTitle role="heading" aria-level={headingLevel + 1}>
								{activeProcessing === null
									? m.deletion_confirm_named({ title: displaySessionTitle })
									: m.deletion_confirm_processing()}
							</AlertTitle>
							<AlertDescription class="space-y-3">
								{#if activeProcessing !== null}
									<p>{m.deletion_still_processing({ title: displaySessionTitle })}</p>
									{#if activeStepDisplay !== null}
										<p>{m.deletion_active_step({ step: activeStepDisplay })}</p>
									{/if}
									<p>{m.deletion_removes_now()}</p>
								{:else}
									<p>
										{m.deletion_removes_members()}
									</p>
								{/if}
								<ul class="list-disc space-y-1 pl-5">
									<li>
										{activeProcessing === null
											? m.deletion_audio_stops()
											: m.deletion_audio_refs_stop()}
									</li>
									<li>
										{m.deletion_transcript_log_stop()}
									</li>
									<li>{m.deletion_revisions_stop()}</li>
									<li>{m.deletion_published_unchanged()}</li>
									{#if activeProcessing !== null}
										<li>{m.deletion_late_ignored()}</li>
										<li>{m.deletion_cleanup_separate()}</li>
									{/if}
								</ul>
								{#if deleteState === 'submitting'}
									<p role="status" class="flex gap-2 text-sm leading-6">
										<LoaderCircle
											class="mt-1 size-4 shrink-0 animate-spin motion-reduce:animate-none"
											aria-hidden="true"
										/>
										<span>{submittingMessage}</span>
									</p>
								{/if}
								<div class="flex flex-col gap-2 sm:flex-row">
									<Button
										type="button"
										variant="destructive"
										disabled={deleteState === 'submitting'}
										onclick={() => void confirmDeletion()}
									>
										{#if deleteState === 'submitting'}
											<LoaderCircle data-icon="inline-start" class="size-4" aria-hidden="true" />
										{:else}
											<Trash2 data-icon="inline-start" class="size-4" aria-hidden="true" />
										{/if}
										<span
											>{activeProcessing === null
												? m.deletion_confirm()
												: m.deletion_action_processing()}</span
										>
									</Button>
									<Button
										type="button"
										variant="outline"
										disabled={deleteState === 'submitting'}
										onclick={() => (confirmationOpen = false)}
									>
										{m.deletion_cancel()}
									</Button>
								</div>
							</AlertDescription>
						</CampaignAlert>
					{:else}
						<div class="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:flex-wrap">
							<Button
								type="button"
								variant="outline"
								class="border-campaign-state-blocked-content text-campaign-state-blocked-content hover:bg-campaign-state-blocked-surface hover:text-campaign-state-blocked-content"
								disabled={deleteState === 'submitting'}
								onclick={() => (confirmationOpen = true)}
							>
								<Trash2 data-icon="inline-start" class="size-4" aria-hidden="true" />
								<span>{actionLabel}</span>
							</Button>
							<Button
								type="button"
								variant="ghost"
								disabled={deleteState === 'submitting'}
								onclick={() => void loadDeletionReadiness()}
							>
								<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
								<span>{m.deletion_refresh()}</span>
							</Button>
						</div>
					{/if}
				{:else if unavailableDisplay !== null && feedback === null}
					<div
						role="status"
						class={[
							'border-l-2 py-1 pl-3 text-sm leading-6',
							unavailableDisplay.tone === 'success' &&
								'border-campaign-state-official-content text-campaign-state-official-content',
							unavailableDisplay.tone !== 'success' && 'border-campaign-accent text-campaign-accent'
						]}
					>
						{unavailableDisplay.message}
					</div>
				{/if}
			</div>
		</div>
	</details>
</section>
