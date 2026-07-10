<script lang="ts">
	import PageShell from '$lib/components/campaign-record/page-shell.svelte';
	import CampaignOverview from '$lib/components/campaign-record/campaign-overview.svelte';
	import RouteLoadingState from '$lib/components/common/route-loading-state.svelte';
	import RouteMessageCard from '$lib/components/common/route-message-card.svelte';
	import {
		createCampaignSession,
		listVisibleCampaigns,
		listVisibleCampaignSessions
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.remote';

	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const campaignsQuery = $derived(listVisibleCampaigns({ campaignId: data.campaignId }));
	const sessionsQuery = $derived(listVisibleCampaignSessions({ campaignId: data.campaignId }));

	async function createCampaignSessionAndRefresh(input: { campaignId: string; title: string }) {
		return createCampaignSession(input).updates(sessionsQuery);
	}
</script>

<svelte:head>
	<title>Campaign Record · Mementos DnD</title>
</svelte:head>

<PageShell maxWidth="6xl">
	{#if (campaignsQuery.loading && !campaignsQuery.ready) || (sessionsQuery.loading && !sessionsQuery.ready)}
		<RouteLoadingState label="Loading campaign" />
	{:else if campaignsQuery.error || sessionsQuery.error}
		<RouteMessageCard
			title="Campaign load failed"
			description="The campaign sessions could not be opened for this request."
		/>
	{:else if campaignsQuery.ready && sessionsQuery.ready}
		{@const campaignsResult = campaignsQuery.current}
		{@const sessionsResult = sessionsQuery.current}
		{@const visibleCampaign = campaignsResult.campaigns.find(
			(campaign) => campaign.campaignId === data.campaignId
		)}
		{#if sessionsResult.ok}
			<CampaignOverview
				campaignId={data.campaignId}
				campaignTitle={visibleCampaign?.title}
				sessions={sessionsResult.sessions}
				canCreateSession={visibleCampaign !== undefined}
				createCampaignSession={createCampaignSessionAndRefresh}
			/>
		{:else}
			<RouteMessageCard
				title="Campaign unavailable"
				description="The campaign sessions could not be opened for this request."
			/>
		{/if}
	{/if}
</PageShell>
