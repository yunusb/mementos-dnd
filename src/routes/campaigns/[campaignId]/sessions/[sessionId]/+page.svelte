<script lang="ts">
	import { resolve } from '$app/paths';
	import { ShieldAlert } from '@lucide/svelte';

	import PageShell from '$lib/components/campaign-record/page-shell.svelte';
	import SessionMaterials from '$lib/components/campaign-record/session-materials.svelte';
	import { Button } from '$lib/components/ui/button';
	import {
		Card,
		CardContent,
		CardDescription,
		CardHeader,
		CardTitle
	} from '$lib/components/ui/card';
	import { Skeleton } from '$lib/components/ui/skeleton';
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

<PageShell maxWidth="6xl">
	{#if sessionQuery.loading && !sessionQuery.ready}
		<section class="space-y-3" aria-busy="true">
			<p class="text-sm font-medium text-muted-foreground">Loading session</p>
			<Skeleton class="h-40 rounded-md" />
		</section>
	{:else if sessionQuery.error}
		<Card>
			<CardHeader>
				<CardTitle>Session unavailable</CardTitle>
				<CardDescription>The session could not be opened for the current member.</CardDescription>
			</CardHeader>
		</Card>
	{:else if sessionQuery.ready}
		{@const result = sessionQuery.current}
		{#if result.ok}
			<SessionMaterials session={result.session} />
		{:else}
			<Card>
				<CardContent class="flex max-w-xl items-start gap-3 pt-2">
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
				</CardContent>
			</Card>
		{/if}
	{/if}
</PageShell>
