<script lang="ts">
	import PageShell from '$lib/components/campaign-record/page-shell.svelte';
	import SessionMaterials from '$lib/components/campaign-record/session-materials.svelte';
	import SessionUnavailableState from '$lib/components/campaign-record/session-unavailable-state.svelte';
	import RouteLoadingState from '$lib/components/common/route-loading-state.svelte';
	import RouteMessageCard from '$lib/components/common/route-message-card.svelte';
	import {
		listVisibleCampaigns,
		openCampaignSession
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.remote';

	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const campaignsQuery = $derived(listVisibleCampaigns({ campaignId: data.campaignId }));
	const sessionQuery = $derived(
		openCampaignSession({
			campaignId: data.campaignId,
			sessionId: data.sessionId
		})
	);
</script>

<svelte:head>
	<title>Session · Mementos DnD</title>
</svelte:head>

<PageShell maxWidth="6xl">
	{#if (campaignsQuery.loading && !campaignsQuery.ready) || (sessionQuery.loading && !sessionQuery.ready)}
		<RouteLoadingState label="Loading session" size="md" />
	{:else if campaignsQuery.error || sessionQuery.error}
		<RouteMessageCard
			title="Session unavailable"
			description="The session could not be opened for the current member."
			headingLevel={1}
			maxWidth="narrow"
		/>
	{:else if campaignsQuery.ready && sessionQuery.ready}
		{@const visibleCampaign = campaignsQuery.current.campaigns.find(
			(campaign) => campaign.campaignId === data.campaignId
		)}
		{@const result = sessionQuery.current}
		{#if result.ok}
			<SessionMaterials
				session={result.session}
				campaignTitle={visibleCampaign?.title}
				onSessionRefresh={() => sessionQuery.refresh()}
			/>
		{:else}
			<SessionUnavailableState campaignId={data.campaignId} />
		{/if}
	{/if}
</PageShell>
