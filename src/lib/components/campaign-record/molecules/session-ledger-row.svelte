<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowRight, BadgeCheck, ScrollText } from '@lucide/svelte';

	import CampaignIconToken from '$lib/components/campaign-record/atoms/campaign-icon-token.svelte';
	import CampaignStatusBadge from '$lib/components/campaign-record/atoms/campaign-status-badge.svelte';
	import { Button } from '$lib/components/ui/button';
	import SessionProcessingStatus from '$lib/components/campaign-record/session-processing-status.svelte';
	import type { RemoteVisibleCampaignSessionView } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

	interface Props {
		campaignId: string;
		session: RemoteVisibleCampaignSessionView;
	}

	let { campaignId, session }: Props = $props();

	const href = $derived(
		resolve('/campaigns/[campaignId]/sessions/[sessionId]', {
			campaignId,
			sessionId: session.sessionId
		})
	);
	const nextStep = $derived(describeNextStep(session));
	const tone = $derived(
		session.latestPublishedRecord !== null
			? 'official'
			: session.processingStatus?.status === 'failed'
				? 'blocked'
				: session.processingStatus !== null
					? 'processing'
					: 'supporting'
	);

	function shouldShowProcessingCue(value: RemoteVisibleCampaignSessionView) {
		return value.processingStatus !== null || value.latestPublishedRecord === null;
	}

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
</script>

<li class="campaign-ledger-row overflow-hidden">
	<div
		class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 p-3 pl-5 sm:grid-cols-[auto_minmax(0,1fr)_minmax(10rem,auto)_auto] sm:gap-3"
	>
		<CampaignIconToken {tone} class="hidden sm:inline-flex">
			<ScrollText class="size-4" aria-hidden="true" />
		</CampaignIconToken>

		<div class="col-start-1 row-start-1 min-w-0 space-y-1.5 sm:col-start-auto sm:row-start-auto">
			<a
				{href}
				class="campaign-editorial-title block truncate text-lg text-foreground underline-offset-4 hover:underline"
			>
				{session.title}
			</a>

			<div class="flex flex-wrap items-center gap-2">
				{#if shouldShowProcessingCue(session)}
					<SessionProcessingStatus status={session.processingStatus} variant="compact" />
				{/if}
				{#if session.latestPublishedRecord}
					<CampaignStatusBadge tone="official">
						<BadgeCheck class="size-3.5" aria-hidden="true" />
						<span>Official v{session.latestPublishedRecord.versionNumber}</span>
					</CampaignStatusBadge>
				{:else}
					<CampaignStatusBadge tone="supporting">No official record yet</CampaignStatusBadge>
				{/if}
			</div>
		</div>

		<p
			class="col-start-1 row-start-2 text-xs leading-5 font-medium text-muted-foreground sm:col-start-auto sm:row-start-auto sm:text-right sm:text-sm sm:text-foreground"
		>
			{nextStep}
		</p>
		<Button
			{href}
			variant="ghost"
			size="icon-sm"
			aria-label={`Open ${session.title}`}
			class="col-start-2 row-span-2 row-start-1 sm:col-start-auto sm:row-span-1 sm:row-start-auto"
		>
			<ArrowRight class="size-4" aria-hidden="true" />
		</Button>
	</div>
</li>
