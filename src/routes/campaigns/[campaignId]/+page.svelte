<script lang="ts">
	import PageShell from '$lib/components/campaign-record/page-shell.svelte';
	import SessionList from '$lib/components/campaign-record/session-list.svelte';
	import { Card, CardDescription, CardHeader, CardTitle } from '$lib/components/ui/card';
	import { Skeleton } from '$lib/components/ui/skeleton';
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
		<section class="space-y-3" aria-busy="true">
			<p class="text-sm font-medium text-muted-foreground">Loading campaign</p>
			<Skeleton class="h-24 rounded-md" />
		</section>
	{:else if sessionsQuery.error}
		<Card>
			<CardHeader>
				<CardTitle>Campaign load failed</CardTitle>
				<CardDescription>
					The campaign sessions could not be opened for this request.
				</CardDescription>
			</CardHeader>
		</Card>
	{:else if sessionsQuery.ready}
		{@const result = sessionsQuery.current}
		{#if result.ok}
			<SessionList campaignId={data.campaignId} sessions={result.sessions} />
		{:else}
			<Card>
				<CardHeader>
					<CardTitle>Campaign unavailable</CardTitle>
					<CardDescription>
						The campaign sessions could not be opened for this request.
					</CardDescription>
				</CardHeader>
			</Card>
		{/if}
	{/if}
</PageShell>
