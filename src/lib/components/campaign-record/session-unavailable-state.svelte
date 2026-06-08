<script lang="ts">
	import { resolve } from '$app/paths';
	import { ShieldAlert } from '@lucide/svelte';

	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent } from '$lib/components/ui/card';

	interface Props {
		campaignId: string;
	}

	let { campaignId }: Props = $props();
</script>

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
			<Button href={resolve('/campaigns/[campaignId]', { campaignId })} variant="outline">
				Back to campaign
			</Button>
		</div>
	</CardContent>
</Card>
