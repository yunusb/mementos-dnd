<script lang="ts">
	import PageShell from '$lib/components/campaign-record/page-shell.svelte';
	import CampaignOverview from '$lib/components/campaign-record/campaign-overview.svelte';
	import RouteLoadingState from '$lib/components/common/route-loading-state.svelte';
	import RouteMessageCard from '$lib/components/common/route-message-card.svelte';
	import { listVisibleCampaignSessions } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.remote';

	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const sessionsQuery = $derived(listVisibleCampaignSessions({ campaignId: data.campaignId }));
</script>

<svelte:head>
	<title>Campaign Record · Mementos DnD</title>
</svelte:head>

<PageShell>
	{#if sessionsQuery.loading && !sessionsQuery.ready}
		<RouteLoadingState label="Loading campaign" />
	{:else if sessionsQuery.error}
		<RouteMessageCard
			title="Campaign load failed"
			description="The campaign sessions could not be opened for this request."
		/>
	{:else if sessionsQuery.ready}
		{@const result = sessionsQuery.current}
		{#if result.ok}
			<CampaignOverview campaignId={data.campaignId} sessions={result.sessions} />
		{:else}
			<RouteMessageCard
				title="Campaign unavailable"
				description="The campaign sessions could not be opened for this request."
			/>
		{/if}
	{/if}
</PageShell>
