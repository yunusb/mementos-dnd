<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowRight, BadgeCheck, CircleDot, ScrollText } from '@lucide/svelte';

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
	<div class="grid gap-3 p-3 pl-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center">
		<CampaignIconToken {tone} size="lg" class="hidden sm:inline-flex">
			<ScrollText class="size-5" aria-hidden="true" />
		</CampaignIconToken>

		<div class="min-w-0 space-y-2">
			<div class="flex flex-wrap items-center gap-2">
				<span class="campaign-step-marker">
					<CircleDot class="size-3.5" aria-hidden="true" />
					<span>Session ledger</span>
				</span>
				<span class="text-xs font-medium text-muted-foreground">Campaign session</span>
			</div>

			<a
				{href}
				class="block text-lg font-semibold text-foreground underline-offset-4 hover:underline"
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

		<div class="min-w-0 space-y-2 sm:max-w-56 sm:text-right">
			<p class="text-sm font-medium text-foreground">{nextStep}</p>
			<Button {href} variant="outline" class="w-full sm:w-auto">
				<span>Open session</span>
				<ArrowRight data-icon="inline-end" class="size-4" aria-hidden="true" />
			</Button>
		</div>
	</div>
</li>
