<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowRight, BookOpen, Plus, Users } from '@lucide/svelte';

	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent } from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import type {
		CreateCampaignRemoteResult,
		RemoteVisibleCampaignView
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

	interface Props {
		campaigns: RemoteVisibleCampaignView[];
		createCampaign?: (input: { title: string }) => Promise<CreateCampaignRemoteResult>;
		onCampaignCreated?: (campaign: RemoteVisibleCampaignView) => void | Promise<void>;
	}

	let { campaigns, createCampaign, onCampaignCreated }: Props = $props();
	let title = $state('');
	let error = $state<string | null>(null);
	let pending = $state(false);

	const hasCampaigns = $derived(campaigns.length > 0);
	const heading = $derived(hasCampaigns ? 'Campaign records' : 'Start a campaign record');

	function campaignHref(campaignId: string) {
		return resolve('/campaigns/[campaignId]', { campaignId });
	}

	async function submitCampaign(event: SubmitEvent) {
		event.preventDefault();
		const normalizedTitle = title.trim();
		if (normalizedTitle.length === 0) {
			error = 'Campaign name is required.';
			return;
		}

		if (createCampaign === undefined) {
			error = 'Campaign creation is unavailable.';
			return;
		}

		pending = true;
		error = null;
		try {
			const result = await createCampaign({ title: normalizedTitle });
			if (result.ok) {
				title = '';
				await onCampaignCreated?.(result.campaign);
				return;
			}
			error =
				result.code === 'ACCESS_DENIED'
					? 'Campaign creation is unavailable for the current member.'
					: 'Enter a campaign name.';
		} finally {
			pending = false;
		}
	}
</script>

<section aria-labelledby="campaign-start-heading" class="space-y-6">
	<div class="space-y-2 border-b border-border pb-5">
		<div class="flex flex-wrap items-center gap-2 text-sm font-medium text-emerald-700">
			<Users class="size-4" aria-hidden="true" />
			<span>Authenticated table workspace</span>
		</div>
		<h1 id="campaign-start-heading" class="text-3xl font-semibold tracking-normal">{heading}</h1>
		<p class="max-w-2xl text-sm leading-6 text-muted-foreground">
			Create or open a private campaign record before adding session recordings and review drafts.
		</p>
	</div>

	{#if hasCampaigns}
		<ul class="grid gap-3">
			{#each campaigns as campaign (campaign.campaignId)}
				<li>
					<Card>
						<CardContent class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
							<div class="min-w-0 space-y-1">
								<p class="text-xs font-medium text-muted-foreground">Visible campaign</p>
								<a
									href={campaignHref(campaign.campaignId)}
									class="block text-lg font-medium underline-offset-4 hover:underline"
								>
									{campaign.title}
								</a>
							</div>
							<Button href={campaignHref(campaign.campaignId)} variant="outline">
								<span>Open campaign</span>
								<ArrowRight data-icon="inline-end" class="size-4" aria-hidden="true" />
							</Button>
						</CardContent>
					</Card>
				</li>
			{/each}
		</ul>
	{:else}
		<Card class="border border-dashed border-border bg-muted/35 shadow-none ring-0">
			<CardContent>
				<div class="flex items-start gap-3">
					<BookOpen class="mt-0.5 size-5 text-muted-foreground" aria-hidden="true" />
					<div class="space-y-1">
						<h2 class="text-base font-medium">No campaign records yet</h2>
						<p class="text-sm leading-6 text-muted-foreground">
							Create the first campaign record for this local table member.
						</p>
					</div>
				</div>
			</CardContent>
		</Card>
	{/if}

	<form class="max-w-xl space-y-3" onsubmit={submitCampaign}>
		<div class="space-y-2">
			<Label for="campaign-title">Campaign name</Label>
			<Input
				id="campaign-title"
				value={title}
				oninput={(event) => {
					title = event.currentTarget.value;
				}}
				aria-invalid={error !== null}
				aria-describedby={error === null ? undefined : 'campaign-title-error'}
				placeholder="Ashen Coast"
			/>
		</div>
		{#if error !== null}
			<p id="campaign-title-error" class="text-sm text-destructive">{error}</p>
		{/if}
		<Button type="submit" disabled={pending}>
			<Plus data-icon="inline-start" class="size-4" aria-hidden="true" />
			<span>{pending ? 'Creating campaign' : 'Create campaign'}</span>
		</Button>
	</form>
</section>
