<script lang="ts">
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import { ArrowRight, BookOpen, Plus, X } from '@lucide/svelte';

	import {
		campaignEditorialTitleVariants,
		campaignKickerVariants
	} from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import CampaignIconToken from '$lib/components/campaign-record/atoms/campaign-icon-token.svelte';
	import CampaignContextHeader from '$lib/components/campaign-record/molecules/campaign-context-header.svelte';
	import { Button } from '$lib/components/ui/button';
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
	let createFormVisible = $state(false);
	let titleInput: HTMLInputElement | null = $state(null);

	const hasCampaigns = $derived(campaigns.length > 0);
	const heading = $derived(hasCampaigns ? 'Campaign records' : 'Start a campaign record');
	const archiveSummary = $derived(
		hasCampaigns
			? `${campaigns.length} private ${campaigns.length === 1 ? 'campaign' : 'campaigns'}, visible to your invited member account.`
			: 'Create the private table archive that will hold reviewed, versioned session records.'
	);

	function campaignHref(campaignId: string) {
		return resolve('/campaigns/[campaignId]', { campaignId });
	}

	function campaignMonogram(campaignTitle: string): string {
		const words = campaignTitle.match(/[\p{L}\p{N}]+/gu) ?? [];
		const [firstWord, secondWord] = words;
		if (firstWord === undefined) {
			return 'CR';
		}

		if (secondWord === undefined) {
			return firstWord.slice(0, 2).toLocaleUpperCase();
		}

		return `${firstWord.charAt(0)}${secondWord.charAt(0)}`.toLocaleUpperCase();
	}

	async function showCreateForm() {
		createFormVisible = true;
		error = null;
		await tick();
		titleInput?.focus();
	}

	function hideCreateForm() {
		createFormVisible = false;
		title = '';
		error = null;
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

<section aria-labelledby="campaign-start-heading" class="space-y-7">
	<CampaignContextHeader {heading} headingId="campaign-start-heading" description={archiveSummary}>
		{#snippet kicker()}
			<span>Campaign archive</span>
		{/snippet}

		{#snippet action()}
			{#if hasCampaigns}
				{#if createFormVisible}
					<Button
						type="button"
						variant="outline"
						onclick={hideCreateForm}
						aria-controls="campaign-creation-panel"
						aria-expanded="true"
					>
						<X data-icon="inline-start" class="size-4" aria-hidden="true" />
						<span>Close form</span>
					</Button>
				{:else}
					<Button
						type="button"
						onclick={showCreateForm}
						aria-controls="campaign-creation-panel"
						aria-expanded="false"
					>
						<Plus data-icon="inline-start" class="size-4" aria-hidden="true" />
						<span>New campaign</span>
					</Button>
				{/if}
			{/if}
		{/snippet}
	</CampaignContextHeader>

	{#if hasCampaigns}
		<section aria-labelledby="active-campaigns-heading">
			<div class="flex items-end justify-between gap-4 pb-3">
				<h2
					id="active-campaigns-heading"
					class={campaignKickerVariants({ class: 'text-foreground' })}
				>
					Active tables
				</h2>
				<p class="text-xs text-muted-foreground tabular-nums">
					{String(campaigns.length).padStart(2, '0')}
					{campaigns.length === 1 ? 'record' : 'records'}
				</p>
			</div>

			<ol
				class="divide-y divide-border border-y border-border"
				aria-label="Visible campaign records"
			>
				{#each campaigns as campaign, index (campaign.campaignId)}
					<li class="grid grid-cols-[2.75rem_minmax(0,1fr)]">
						<div
							class="border-r border-border pt-5 pr-3 text-right text-xs text-muted-foreground tabular-nums"
							aria-hidden="true"
						>
							{String(index + 1).padStart(2, '0')}
						</div>

						<div
							class="grid min-w-0 gap-4 py-5 pl-4 sm:grid-cols-[3.25rem_minmax(0,1fr)_auto] sm:items-center sm:pl-5"
						>
							<span
								class={campaignEditorialTitleVariants({
									class: 'hidden text-2xl text-campaign-action sm:block'
								})}
								aria-hidden="true"
							>
								{campaignMonogram(campaign.title)}
							</span>

							<div class="min-w-0">
								<a
									id={`campaign-record-${index + 1}-title`}
									href={campaignHref(campaign.campaignId)}
									class={campaignEditorialTitleVariants({
										class:
											'block w-fit max-w-full text-xl text-foreground underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'
									})}
								>
									{campaign.title}
								</a>
								<p class="mt-1 text-sm leading-5 text-muted-foreground">
									Private table record · Invited member access
								</p>
							</div>

							<a
								href={campaignHref(campaign.campaignId)}
								aria-describedby={`campaign-record-${index + 1}-title`}
								class="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:justify-self-end"
							>
								<span>Open record</span>
								<ArrowRight class="size-4" aria-hidden="true" />
							</a>
						</div>
					</li>
				{/each}
			</ol>
		</section>
	{:else}
		<section class="grid gap-5 border-b border-border pb-5 sm:grid-cols-[auto_minmax(0,1fr)]">
			<CampaignIconToken tone="draft" size="lg" class="mt-0.5">
				<BookOpen class="size-5" aria-hidden="true" />
			</CampaignIconToken>
			<div class="space-y-3">
				<div>
					<h2 class={campaignEditorialTitleVariants({ class: 'text-xl' })}>
						No campaign records yet
					</h2>
					<p class="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
						Name the campaign now. Its first session can then hold a private recording, a review
						draft, and a stable official version for the table.
					</p>
				</div>
				<ol class="grid gap-2 text-sm text-muted-foreground sm:grid-cols-3">
					<li>
						<span class="mr-2 font-medium text-foreground tabular-nums">01</span>Name the table
					</li>
					<li>
						<span class="mr-2 font-medium text-foreground tabular-nums">02</span>Log a session
					</li>
					<li>
						<span class="mr-2 font-medium text-foreground tabular-nums">03</span>Review the record
					</li>
				</ol>
			</div>
		</section>
	{/if}

	{#if !hasCampaigns || createFormVisible}
		{@render CampaignCreationPanel()}
	{/if}
</section>

{#snippet CampaignCreationPanel()}
	<section
		id="campaign-creation-panel"
		aria-labelledby="campaign-creation-heading"
		class="border-b border-border pb-6"
	>
		<div class="mb-4">
			<h2
				id="campaign-creation-heading"
				class={campaignEditorialTitleVariants({ class: 'text-xl' })}
			>
				{hasCampaigns ? 'Add another campaign' : 'Name the campaign'}
			</h2>
			<p class="mt-1 text-sm leading-6 text-muted-foreground">
				Campaign records remain visible only to invited table members.
			</p>
		</div>

		<form class="max-w-xl space-y-3" onsubmit={submitCampaign}>
			<div class="space-y-2">
				<Label for="campaign-title">Campaign name</Label>
				<Input
					id="campaign-title"
					bind:ref={titleInput}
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
				<p id="campaign-title-error" class="text-sm text-destructive" role="alert">{error}</p>
			{/if}
			<Button type="submit" disabled={pending}>
				<Plus data-icon="inline-start" class="size-4" aria-hidden="true" />
				<span>{pending ? 'Creating campaign' : 'Create campaign'}</span>
			</Button>
		</form>
	</section>
{/snippet}
