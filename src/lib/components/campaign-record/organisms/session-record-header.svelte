<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowLeft } from '@lucide/svelte';

	import {
		campaignEditorialTitleVariants,
		campaignKickerVariants,
		type CampaignTone
	} from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import CampaignStatusBadge from '$lib/components/campaign-record/atoms/campaign-status-badge.svelte';
	import { Button } from '$lib/components/ui/button';
	import { m } from '$lib/paraglide/messages';

	interface Props {
		campaignId: string;
		campaignName: string;
		description: string;
		sessionTitle: string;
		status: string;
		tone: CampaignTone;
	}

	let { campaignId, campaignName, description, sessionTitle, status, tone }: Props = $props();
</script>

<header
	role="region"
	aria-label={m.session_context_label()}
	class="grid gap-2 border-b border-campaign-border pb-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:gap-8 sm:pb-4"
>
	<div class="flex min-w-0 items-start gap-3 sm:gap-4">
		<span
			class={campaignEditorialTitleVariants({
				class: 'mt-0.5 hidden text-[2rem] leading-none text-campaign-action sm:block'
			})}
			aria-hidden="true"
		>
			{campaignName.slice(0, 1).toLocaleUpperCase()}
		</span>
		<div class="min-w-0">
			<p class={campaignKickerVariants({ class: 'mb-1.5' })}>
				<span>{campaignName}</span>
				<span aria-hidden="true">·</span>
				<span>{m.session_invited_member()}</span>
			</p>
			<h1
				id="session-heading"
				class={campaignEditorialTitleVariants({
					class: 'text-[1.75rem] leading-[1.08] text-balance text-foreground sm:text-[2.2rem]'
				})}
			>
				{sessionTitle}
			</h1>
			<div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
				<CampaignStatusBadge {tone}>{status}</CampaignStatusBadge>
				<p class="hidden text-sm leading-5 text-muted-foreground sm:block">{description}</p>
			</div>
		</div>
	</div>

	<Button
		href={resolve('/campaigns/[campaignId]', { campaignId })}
		variant="ghost"
		class="w-fit justify-self-start px-0 text-primary hover:bg-transparent hover:underline sm:justify-self-end"
	>
		<ArrowLeft data-icon="inline-start" class="size-4" aria-hidden="true" />
		<span>{m.session_back_campaign_archive()}</span>
	</Button>
</header>
