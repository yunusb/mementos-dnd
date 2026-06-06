<script lang="ts">
	import { resolve } from '$app/paths';
	import { ShieldAlert } from '@lucide/svelte';

	import SessionMaterials from '$lib/components/campaign-record/session-materials.svelte';
	import { Button } from '$lib/components/ui/button';
	import { openCampaignSession } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.remote';

	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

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

<main class="min-h-svh bg-background text-foreground">
	<div class="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
		{#if sessionQuery.loading && !sessionQuery.ready}
			<section class="space-y-3" aria-busy="true">
				<p class="text-sm font-medium text-muted-foreground">Loading session</p>
				<div class="h-40 rounded-md border border-dashed border-border bg-muted/35"></div>
			</section>
		{:else if sessionQuery.error}
			<section class="rounded-md border border-border bg-card p-6">
				<h1 class="text-xl font-semibold">Session unavailable</h1>
				<p class="mt-2 text-sm leading-6 text-muted-foreground">
					The session could not be opened for the current member.
				</p>
			</section>
		{:else if sessionQuery.ready}
			{@const result = sessionQuery.current}
			{#if result.ok}
				<SessionMaterials session={result.session} />
			{:else}
				<section class="rounded-md border border-border bg-card p-6">
					<div class="flex max-w-xl items-start gap-3">
						<span
							class="inline-flex size-9 items-center justify-center rounded-md border border-amber-200 bg-amber-50 text-amber-800"
						>
							<ShieldAlert class="size-5" aria-hidden="true" />
						</span>
						<div class="space-y-3">
							<div>
								<h1 class="text-xl font-semibold">Session unavailable</h1>
								<p class="mt-2 text-sm leading-6 text-muted-foreground">
									The session could not be opened for the current member.
								</p>
							</div>
							<Button
								href={resolve('/campaigns/[campaignId]', { campaignId: data.campaignId })}
								variant="outline"
							>
								Back to campaign
							</Button>
						</div>
					</div>
				</section>
			{/if}
		{/if}
	</div>
</main>
