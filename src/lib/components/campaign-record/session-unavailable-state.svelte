<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowLeft, ShieldAlert } from '@lucide/svelte';

	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent } from '$lib/components/ui/card';
	import CampaignIconToken from '$lib/components/campaign-record/atoms/campaign-icon-token.svelte';
	import CampaignStatusBadge from '$lib/components/campaign-record/atoms/campaign-status-badge.svelte';

	interface Props {
		campaignId: string;
	}

	let { campaignId }: Props = $props();
</script>

<Card class="campaign-record-sheet shadow-none ring-0">
	<CardContent>
		<div class="flex max-w-2xl items-start gap-3">
			<CampaignIconToken tone="draft" size="lg">
				<ShieldAlert class="size-5" aria-hidden="true" />
			</CampaignIconToken>
			<div class="min-w-0 space-y-4">
				<div class="space-y-2">
					<p class="campaign-kicker">
						<ShieldAlert class="size-4" aria-hidden="true" />
						<span>Table access boundary</span>
					</p>
					<h1 class="text-xl font-semibold">Session unavailable</h1>
					<p class="text-sm leading-6 text-muted-foreground">
						This session is hidden for the current access state or no longer exists. Private audio,
						transcript, and campaign-log material stay concealed.
					</p>
					<div class="flex flex-wrap gap-2">
						<CampaignStatusBadge tone="draft">Private session</CampaignStatusBadge>
						<CampaignStatusBadge tone="supporting">No private material shown</CampaignStatusBadge>
					</div>
				</div>

				<div class="campaign-field-note p-3">
					<p class="text-sm font-medium">No private session material is shown from this state.</p>
					<p class="mt-1 text-sm leading-6 text-muted-foreground">
						Return to the campaign workspace to continue with records visible to this member.
					</p>
				</div>

				<Button href={resolve('/campaigns/[campaignId]', { campaignId })} variant="outline">
					<ArrowLeft data-icon="inline-start" class="size-4" aria-hidden="true" />
					<span>Back to campaign workspace</span>
				</Button>
			</div>
		</div>
	</CardContent>
</Card>
