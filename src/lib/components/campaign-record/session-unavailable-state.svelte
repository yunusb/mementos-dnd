<script lang="ts">
	import { resolve } from '$app/paths';
	import { ShieldAlert } from '@lucide/svelte';

	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent } from '$lib/components/ui/card';
	import { campaignDisplayName } from '$lib/components/campaign-record/display-labels';

	interface Props {
		campaignId: string;
	}

	let { campaignId }: Props = $props();
	const campaignName = $derived(campaignDisplayName(campaignId));
</script>

<Card>
	<CardContent class="flex max-w-2xl items-start gap-3 pt-2">
		<span
			class="inline-flex size-9 items-center justify-center rounded-md border border-amber-200 bg-amber-50 text-amber-800"
		>
			<ShieldAlert class="size-5" aria-hidden="true" />
		</span>
		<div class="space-y-3">
			<div>
				<p class="text-sm font-medium text-amber-800">{campaignName}</p>
				<h1 class="text-xl font-semibold">Session unavailable</h1>
				<p class="mt-2 text-sm leading-6 text-muted-foreground">
					This session is hidden for the current access state or no longer exists. Private audio,
					transcript, and campaign-log material stay concealed.
				</p>
			</div>
			<Button href={resolve('/campaigns/[campaignId]', { campaignId })} variant="outline">
				Back to {campaignName}
			</Button>
		</div>
	</CardContent>
</Card>
