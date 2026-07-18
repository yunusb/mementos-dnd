<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowRight, BadgeCheck } from '@lucide/svelte';

	import { campaignEditorialTitleVariants } from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import CampaignStatusBadge from '$lib/components/campaign-record/atoms/campaign-status-badge.svelte';
	import CampaignLedgerRow from '$lib/components/campaign-record/molecules/campaign-ledger-row.svelte';
	import SessionProcessingStatus from '$lib/components/campaign-record/organisms/session-processing-status.svelte';
	import type { RemoteVisibleCampaignSessionView } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';
	import { m } from '$lib/paraglide/messages';

	interface Props {
		campaignId: string;
		session: RemoteVisibleCampaignSessionView;
		index?: number;
	}

	let { campaignId, session, index = 1 }: Props = $props();

	const href = $derived(
		resolve('/campaigns/[campaignId]/sessions/[sessionId]', {
			campaignId,
			sessionId: session.sessionId
		})
	);
	const nextStep = $derived(describeNextStep(session));
	const actionLabel = $derived(describeAction(session));
	const recordTitle = $derived(
		session.latestPublishedRecord?.title !== session.title
			? session.latestPublishedRecord?.title
			: undefined
	);

	function describeNextStep(value: RemoteVisibleCampaignSessionView): string {
		if (value.processingActivation?.status === 'user_allowance_unavailable') {
			return value.processingActivation.retryAvailable
				? m.session_next_allowance_ready()
				: m.session_next_allowance_waiting();
		}

		if (value.processingActivation?.status === 'deployment_ceiling_reached') {
			return m.session_next_deployment_paused();
		}

		if (value.processingActivation?.status === 'processing_started') {
			return m.session_next_processing_active();
		}

		if (value.processingStatus?.status === 'ready_for_review') {
			return m.session_next_review_draft();
		}

		if (value.processingStatus?.status === 'failed') {
			return m.session_next_resolve_processing();
		}

		if (value.processingStatus !== null) {
			return m.session_next_processing_active();
		}

		if (value.latestPublishedRecord !== null) {
			return m.session_next_official_visible({
				version: value.latestPublishedRecord.versionNumber
			});
		}

		return m.session_next_capture_or_review();
	}

	function describeAction(value: RemoteVisibleCampaignSessionView): string {
		if (
			value.processingActivation?.status === 'user_allowance_unavailable' &&
			value.processingActivation.retryAvailable
		) {
			return m.session_action_recover();
		}

		if (value.processingActivation !== null) {
			return m.session_action_view_progress();
		}

		if (value.processingStatus?.status === 'ready_for_review') {
			return m.session_action_review();
		}

		if (value.processingStatus?.status === 'failed') {
			return m.session_action_recover();
		}

		if (value.processingStatus !== null) {
			return m.session_action_view_progress();
		}

		if (value.latestPublishedRecord !== null) {
			return m.session_action_open_record();
		}

		return m.session_action_open_session();
	}
</script>

<CampaignLedgerRow {index}>
	<div class="min-w-0">
		<p
			class="mb-1 text-[0.68rem] font-semibold tracking-kicker text-muted-foreground uppercase tabular-nums"
		>
			{m.session_number_label({ number: String(index).padStart(2, '0') })}
		</p>
		<a
			{href}
			class={campaignEditorialTitleVariants({
				class:
					'block w-fit max-w-full text-xl leading-tight text-foreground underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'
			})}
		>
			{session.title}
		</a>
		{#if recordTitle}
			<p class="mt-1 truncate text-sm text-muted-foreground">{recordTitle}</p>
		{/if}
	</div>

	<div class="flex min-w-0 flex-col items-start gap-1.5">
		{#if session.processingStatus !== null || session.processingActivation !== null}
			<SessionProcessingStatus
				status={session.processingStatus}
				activation={session.processingActivation}
				variant="compact"
			/>
		{:else if session.latestPublishedRecord}
			<CampaignStatusBadge tone="official">
				<BadgeCheck class="size-3.5" aria-hidden="true" />
				<span
					>{m.session_official_version_short({
						version: session.latestPublishedRecord.versionNumber
					})}</span
				>
			</CampaignStatusBadge>
		{:else}
			<CampaignStatusBadge tone="supporting">{m.session_no_official_record()}</CampaignStatusBadge>
		{/if}
	</div>

	<p class="text-sm leading-5 text-muted-foreground lg:text-foreground">{nextStep}</p>

	<a
		{href}
		aria-label={m.session_action_label({ action: actionLabel, title: session.title })}
		class="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none lg:justify-self-end"
	>
		<span>{actionLabel}</span>
		<ArrowRight class="size-4" aria-hidden="true" />
	</a>
</CampaignLedgerRow>
