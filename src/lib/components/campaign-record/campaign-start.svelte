<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowRight, BookOpen, Map, Plus, ScrollText, Users } from '@lucide/svelte';

	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent } from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import CampaignIconToken from '$lib/components/campaign-record/atoms/campaign-icon-token.svelte';
	import CampaignStatusBadge from '$lib/components/campaign-record/atoms/campaign-status-badge.svelte';
	import CampaignContextHeader from '$lib/components/campaign-record/molecules/campaign-context-header.svelte';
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
	<CampaignContextHeader
		{heading}
		headingId="campaign-start-heading"
		description="Create or open a private campaign record before adding session recordings and review drafts."
	>
		{#snippet kicker()}
			<Users class="size-4" aria-hidden="true" />
			<span>Authenticated table workspace</span>
		{/snippet}
	</CampaignContextHeader>

	{#if hasCampaigns}
		<ul class="grid gap-3" aria-label="Visible campaign records">
			{#each campaigns as campaign (campaign.campaignId)}
				<li class="campaign-ledger-row overflow-hidden">
					<div class="grid gap-3 p-3 pl-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center">
						<CampaignIconToken tone="draft" size="lg" class="hidden sm:inline-flex">
							<Map class="size-5" aria-hidden="true" />
						</CampaignIconToken>
						<div class="min-w-0 space-y-2">
							<div class="flex flex-wrap items-center gap-2">
								<span class="campaign-step-marker">Campaign archive</span>
								<CampaignStatusBadge tone="official">Visible to this member</CampaignStatusBadge>
							</div>
							<a
								href={campaignHref(campaign.campaignId)}
								class="block text-lg font-semibold text-foreground underline-offset-4 hover:underline"
							>
								{campaign.title}
							</a>
							<p class="text-sm leading-6 text-muted-foreground">
								Open the table record to add sessions, vocabulary, and generated materials.
							</p>
						</div>
						<Button
							href={campaignHref(campaign.campaignId)}
							variant="outline"
							class="w-full sm:w-auto"
						>
							<span>Open campaign</span>
							<ArrowRight data-icon="inline-end" class="size-4" aria-hidden="true" />
						</Button>
					</div>
				</li>
			{/each}
		</ul>
	{:else}
		<Card class="campaign-record-sheet shadow-none ring-0">
			<CardContent>
				<div class="grid gap-4 md:grid-cols-[auto_minmax(0,1fr)]">
					<CampaignIconToken tone="draft" size="lg">
						<BookOpen class="size-5" aria-hidden="true" />
					</CampaignIconToken>
					<div class="space-y-3">
						<div class="space-y-1">
							<h2 class="text-base font-semibold">No campaign records yet</h2>
							<p class="text-sm leading-6 text-muted-foreground">
								Create the shared archive before adding session recordings, draft logs, and official
								versions.
							</p>
						</div>
						<div class="grid gap-2 text-sm sm:grid-cols-3">
							<span class="campaign-step-marker">1. Name the campaign</span>
							<span class="campaign-step-marker">2. Create a session</span>
							<span class="campaign-step-marker">3. Upload audio</span>
						</div>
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
			{#if hasCampaigns}
				<ScrollText data-icon="inline-start" class="size-4" aria-hidden="true" />
			{:else}
				<Plus data-icon="inline-start" class="size-4" aria-hidden="true" />
			{/if}
			<span>{pending ? 'Creating campaign' : 'Create campaign'}</span>
		</Button>
	</form>
</section>
