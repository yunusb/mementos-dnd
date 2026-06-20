<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	import CampaignStart from '$lib/components/campaign-record/campaign-start.svelte';
	import RouteLoadingState from '$lib/components/common/route-loading-state.svelte';
	import RouteMessageCard from '$lib/components/common/route-message-card.svelte';
	import {
		createCampaign,
		listVisibleCampaigns
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.remote';

	const campaignsQuery = $derived(listVisibleCampaigns({}));

	async function createCampaignAndRefresh(input: { title: string }) {
		return createCampaign(input).updates(campaignsQuery);
	}

	async function openCampaign(campaign: { campaignId: string }) {
		await goto(resolve('/campaigns/[campaignId]', { campaignId: campaign.campaignId }));
	}
</script>

<main class="min-h-svh bg-background text-foreground">
	<div class="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
		{#if campaignsQuery.loading && !campaignsQuery.ready}
			<RouteLoadingState label="Loading campaign records" />
		{:else if campaignsQuery.error}
			<RouteMessageCard
				title="Campaign records unavailable"
				description="The campaign workspace could not be opened for the current member."
			/>
		{:else if campaignsQuery.ready}
			<CampaignStart
				campaigns={campaignsQuery.current.campaigns}
				createCampaign={createCampaignAndRefresh}
				onCampaignCreated={openCampaign}
			/>
		{/if}
	</div>
</main>
