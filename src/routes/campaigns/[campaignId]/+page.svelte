<script lang="ts">
	import SessionList from '$lib/components/campaign-record/session-list.svelte';
	import { listVisibleCampaignSessions } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.remote';

	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const sessionsQuery = $derived(listVisibleCampaignSessions({ campaignId: data.campaignId }));
</script>

<svelte:head>
	<title>Campaign Record · Mementos DnD</title>
</svelte:head>

<main class="min-h-svh bg-background text-foreground">
	<div class="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
		{#if sessionsQuery.loading && !sessionsQuery.ready}
			<section class="space-y-3" aria-busy="true">
				<p class="text-sm font-medium text-muted-foreground">Loading campaign</p>
				<div class="h-24 rounded-md border border-dashed border-border bg-muted/35"></div>
			</section>
		{:else if sessionsQuery.error}
			<section class="rounded-md border border-border bg-card p-6">
				<h1 class="text-xl font-semibold">Campaign load failed</h1>
				<p class="mt-2 text-sm leading-6 text-muted-foreground">
					The campaign sessions could not be opened for this request.
				</p>
			</section>
		{:else if sessionsQuery.ready}
			{@const result = sessionsQuery.current}
			{#if result.ok}
				<SessionList campaignId={data.campaignId} sessions={result.sessions} />
			{:else}
				<section class="rounded-md border border-border bg-card p-6">
					<h1 class="text-xl font-semibold">Campaign unavailable</h1>
					<p class="mt-2 text-sm leading-6 text-muted-foreground">
						The campaign sessions could not be opened for this request.
					</p>
				</section>
			{/if}
		{/if}
	</div>
</main>
