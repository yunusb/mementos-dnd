<script lang="ts">
	import CampaignPageTemplate from '$lib/components/campaign-record/templates/campaign-page-template.svelte';
	import SessionUnavailableState from '$lib/components/campaign-record/organisms/session-unavailable-state.svelte';
	import SessionWorkspaceTemplate from '$lib/components/campaign-record/templates/session-workspace-template.svelte';
	import RouteLoadingState from '$lib/components/common/molecules/route-loading-state.svelte';
	import RouteMessageState from '$lib/components/common/molecules/route-message-state.svelte';
	import {
		listVisibleCampaigns,
		openCampaignSession
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.remote';
	import { m } from '$lib/paraglide/messages';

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
	<title>{m.session_page_title()}</title>
</svelte:head>

<CampaignPageTemplate maxWidth="7xl">
	{#if (campaignsQuery.loading && !campaignsQuery.ready) || (sessionQuery.loading && !sessionQuery.ready)}
		<RouteLoadingState label={m.session_loading()} size="md" />
	{:else if campaignsQuery.error || sessionQuery.error}
		<RouteMessageState
			title={m.session_unavailable()}
			description={m.session_open_failed()}
			headingLevel={1}
			maxWidth="narrow"
		/>
	{:else if campaignsQuery.ready && sessionQuery.ready}
		{@const visibleCampaign = campaignsQuery.current.campaigns.find(
			(campaign) => campaign.campaignId === data.campaignId
		)}
		{@const result = sessionQuery.current}
		{#if result.ok}
			<SessionWorkspaceTemplate
				session={result.session}
				campaignTitle={visibleCampaign?.title}
				onSessionRefresh={() => sessionQuery.refresh()}
			/>
		{:else}
			<SessionUnavailableState campaignId={data.campaignId} />
		{/if}
	{/if}
</CampaignPageTemplate>
