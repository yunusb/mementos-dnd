<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BetterAuthPanel from '$lib/components/common/organisms/better-auth-panel.svelte';
	import CampaignStart from '$lib/components/campaign-record/organisms/campaign-start.svelte';
	import CampaignArchiveShell from '$lib/components/campaign-record/organisms/campaign-archive-shell.svelte';
	import RouteLoadingState from '$lib/components/common/molecules/route-loading-state.svelte';
	import RouteMessageState from '$lib/components/common/molecules/route-message-state.svelte';
	import {
		createCampaign,
		listVisibleCampaigns
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.remote';
	import { m } from '$lib/paraglide/messages';

	let authenticated = $state<boolean | null>(null);
	const campaignsQuery = $derived(listVisibleCampaigns({}));

	async function createCampaignAndRefresh(input: { title: string }) {
		return createCampaign(input).updates(campaignsQuery);
	}

	function updateAuthenticated(nextAuthenticated: boolean) {
		authenticated = nextAuthenticated;
	}

	function reloadAfterAuthentication() {
		window.location.reload();
	}

	async function openCampaign(campaign: { campaignId: string }) {
		await goto(resolve('/campaigns/[campaignId]', { campaignId: campaign.campaignId }));
	}
</script>

<CampaignArchiveShell>
	<div class="space-y-7 sm:space-y-9">
		<BetterAuthPanel
			onAuthenticatedChange={updateAuthenticated}
			onAuthenticated={reloadAfterAuthentication}
		/>

		{#if campaignsQuery.loading && !campaignsQuery.ready}
			<RouteLoadingState label={m.campaign_loading_records()} />
		{:else if campaignsQuery.error}
			<RouteMessageState
				title={m.campaign_records_unavailable()}
				description={m.campaign_workspace_unavailable_description()}
			/>
		{:else if campaignsQuery.ready && authenticated === true}
			<CampaignStart
				campaigns={campaignsQuery.current.campaigns}
				createCampaign={createCampaignAndRefresh}
				onCampaignCreated={openCampaign}
			/>
		{/if}
	</div>
</CampaignArchiveShell>
