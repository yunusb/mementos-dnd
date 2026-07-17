<script lang="ts">
	import CampaignArchiveShell from '$lib/components/campaign-record/organisms/campaign-archive-shell.svelte';
	import CampaignStart from '$lib/components/campaign-record/organisms/campaign-start.svelte';
	import SessionList from '$lib/components/campaign-record/organisms/session-list.svelte';
	import RouteLoadingState from '$lib/components/common/molecules/route-loading-state.svelte';
	import RouteMessageState from '$lib/components/common/molecules/route-message-state.svelte';

	type EvidenceState = 'archive' | 'first-run' | 'loading' | 'empty' | 'denied';

	interface Props {
		state?: EvidenceState;
		theme?: 'light' | 'dark';
	}

	let { state = 'archive', theme = 'light' }: Props = $props();

	const campaigns = [
		{ campaignId: 'campaign-ashen-coast', title: 'Ashen Coast' },
		{ campaignId: 'campaign-hollow-star', title: 'The Hollow Star' }
	];
</script>

<div class:dark={theme === 'dark'} data-theme={theme}>
	<CampaignArchiveShell maxWidth="6xl">
		{#if state === 'archive'}
			<CampaignStart {campaigns} />
		{:else if state === 'first-run'}
			<CampaignStart campaigns={[]} />
		{:else if state === 'loading'}
			<RouteLoadingState label="Loading campaign records" />
		{:else if state === 'empty'}
			<SessionList campaignId="campaign-ashen-coast" campaignTitle="Ashen Coast" sessions={[]} />
		{:else}
			<RouteMessageState
				title="Campaign unavailable"
				description="This private campaign record is not available for the current member."
				headingLevel={1}
				actionHref="/"
				actionLabel="Return to campaign archive"
			/>
		{/if}
	</CampaignArchiveShell>
</div>
