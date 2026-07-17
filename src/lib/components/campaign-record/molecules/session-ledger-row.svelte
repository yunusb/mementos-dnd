<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowRight, BadgeCheck } from '@lucide/svelte';

	import { campaignEditorialTitleVariants } from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import CampaignStatusBadge from '$lib/components/campaign-record/atoms/campaign-status-badge.svelte';
	import SessionProcessingStatus from '$lib/components/campaign-record/session-processing-status.svelte';
	import type { RemoteVisibleCampaignSessionView } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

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
		if (value.processingStatus?.status === 'ready_for_review') {
			return 'Review the draft campaign log';
		}

		if (value.processingStatus?.status === 'failed') {
			return 'Resolve failed processing';
		}

		if (value.processingStatus !== null) {
			return 'Processing is active';
		}

		if (value.latestPublishedRecord !== null) {
			return `Official version ${value.latestPublishedRecord.versionNumber} is table-visible`;
		}

		return 'Capture or review session material';
	}

	function describeAction(value: RemoteVisibleCampaignSessionView): string {
		if (value.processingStatus?.status === 'ready_for_review') {
			return 'Review';
		}

		if (value.processingStatus?.status === 'failed') {
			return 'Recover';
		}

		if (value.processingStatus !== null) {
			return 'View progress';
		}

		if (value.latestPublishedRecord !== null) {
			return 'Open record';
		}

		return 'Open session';
	}
</script>

<li class="grid grid-cols-[2.75rem_minmax(0,1fr)]">
	<div
		class="border-r border-border pt-5 pr-3 text-right text-xs text-muted-foreground tabular-nums"
		aria-hidden="true"
	>
		{String(index).padStart(2, '0')}
	</div>

	<div
		class="grid min-w-0 gap-4 py-5 pl-4 sm:pl-5 lg:grid-cols-[minmax(10rem,1fr)_minmax(11rem,0.8fr)_minmax(11rem,0.9fr)_auto] lg:items-center"
	>
		<div class="min-w-0">
			<p
				class="mb-1 text-[0.68rem] font-semibold tracking-kicker text-muted-foreground uppercase tabular-nums"
			>
				Session {String(index).padStart(2, '0')}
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
			{#if session.processingStatus !== null}
				<SessionProcessingStatus status={session.processingStatus} variant="compact" />
			{:else if session.latestPublishedRecord}
				<CampaignStatusBadge tone="official">
					<BadgeCheck class="size-3.5" aria-hidden="true" />
					<span>Official v{session.latestPublishedRecord.versionNumber}</span>
				</CampaignStatusBadge>
			{:else}
				<CampaignStatusBadge tone="supporting">No official record yet</CampaignStatusBadge>
			{/if}
		</div>

		<p class="text-sm leading-5 text-muted-foreground lg:text-foreground">{nextStep}</p>

		<a
			{href}
			aria-label={`${actionLabel}: ${session.title}`}
			class="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none lg:justify-self-end"
		>
			<span>{actionLabel}</span>
			<ArrowRight class="size-4" aria-hidden="true" />
		</a>
	</div>
</li>
