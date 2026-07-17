<script lang="ts">
	import CampaignOverviewTemplate from '$lib/components/campaign-record/templates/campaign-overview-template.svelte';
	import CampaignPageTemplate from '$lib/components/campaign-record/templates/campaign-page-template.svelte';
	import RouteLoadingState from '$lib/components/common/molecules/route-loading-state.svelte';
	import RouteMessageState from '$lib/components/common/molecules/route-message-state.svelte';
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

<CampaignPageTemplate maxWidth="6xl">
	{#if (campaignsQuery.loading && !campaignsQuery.ready) || (sessionsQuery.loading && !sessionsQuery.ready)}
		<RouteLoadingState label="Loading campaign" />
	{:else if campaignsQuery.error || sessionsQuery.error}
		<RouteMessageState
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
			<CampaignOverviewTemplate
				campaignId={data.campaignId}
				campaignTitle={visibleCampaign?.title}
				sessions={sessionsResult.sessions}
				canCreateSession={visibleCampaign !== undefined}
				createCampaignSession={createCampaignSessionAndRefresh}
			/>
		{:else}
			<RouteMessageState
				title="Campaign unavailable"
				description="The campaign sessions could not be opened for this request."
			/>
		{/if}
	{/if}
</CampaignPageTemplate>
