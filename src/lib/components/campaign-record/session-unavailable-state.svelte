<script lang="ts">
	import { resolve } from '$app/paths';
	import { ShieldAlert } from '@lucide/svelte';

	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent } from '$lib/components/ui/card';
	import CampaignIconToken from '$lib/components/campaign-record/atoms/campaign-icon-token.svelte';

	interface Props {
		campaignId: string;
	}

	let { campaignId }: Props = $props();
</script>

<Card class="campaign-surface ring-0">
	<CardContent class="flex max-w-2xl items-start gap-3 pt-2">
		<CampaignIconToken tone="draft" size="lg">
			<ShieldAlert class="size-5" aria-hidden="true" />
		</CampaignIconToken>
		<div class="space-y-3">
			<div>
				<p class="text-sm font-medium text-campaign-brass">Private campaign access</p>
				<h1 class="text-xl font-semibold">Session unavailable</h1>
				<p class="mt-2 text-sm leading-6 text-muted-foreground">
					This session is hidden for the current access state or no longer exists. Private audio,
					transcript, and campaign-log material stay concealed.
				</p>
			</div>
			<Button href={resolve('/campaigns/[campaignId]', { campaignId })} variant="outline">
				Back to campaign workspace
			</Button>
		</div>
	</CardContent>
</Card>
