<script lang="ts">
	import {
		AlertTriangle,
		BadgeCheck,
		BookOpenText,
		LoaderCircle,
		ScrollText
	} from '@lucide/svelte';

	import {
		campaignDocumentSectionTitleVariants,
		campaignEditorialCopyVariants,
		campaignEditorialTitleVariants,
		campaignKickerVariants,
		campaignMetadataLabelVariants
	} from '../atoms/campaign-atom-variants';
	import CampaignIconToken from '../atoms/campaign-icon-token.svelte';
	import CampaignStatusBadge from '../atoms/campaign-status-badge.svelte';
</script>

<main class="min-h-svh bg-campaign-canvas p-5 text-campaign-content sm:p-8">
	<article class="mx-auto max-w-4xl border border-campaign-border bg-campaign-surface p-5 sm:p-7">
		<header class="border-b border-campaign-border pb-5">
			<p class={campaignKickerVariants()}>Campaign identity</p>
			<h1 class={campaignEditorialTitleVariants({ class: 'mt-2 text-4xl leading-display' })}>
				The Ashen Coast
			</h1>
			<p class={campaignMetadataLabelVariants({ class: 'mt-2 text-campaign-content-muted' })}>
				Folio 07 · reviewed draft
			</p>
		</header>

		<section aria-labelledby="status-atoms-heading" class="border-b border-campaign-border py-5">
			<h2 id="status-atoms-heading" class="text-sm font-ui-emphasis">State labels</h2>
			<div class="mt-3 grid gap-2 sm:grid-cols-2">
				<CampaignStatusBadge tone="official">Official record</CampaignStatusBadge>
				<CampaignStatusBadge tone="draft">Draft ready for review</CampaignStatusBadge>
				<CampaignStatusBadge tone="processing">Processing audio</CampaignStatusBadge>
				<CampaignStatusBadge tone="supporting">Supporting material</CampaignStatusBadge>
				<CampaignStatusBadge tone="blocked">Action required</CampaignStatusBadge>
			</div>
		</section>

		<section aria-labelledby="icon-atoms-heading" class="border-b border-campaign-border py-5">
			<h2 id="icon-atoms-heading" class="text-sm font-ui-emphasis">Unboxed icon tokens</h2>
			<div class="mt-3 flex flex-wrap items-end gap-6">
				<div data-testid="icon-sm" class="grid justify-items-center gap-1 text-xs">
					<CampaignIconToken tone="official" size="sm">
						<BadgeCheck aria-hidden="true" />
					</CampaignIconToken>
					<span>Official</span>
				</div>
				<div data-testid="icon-md" class="grid justify-items-center gap-1 text-xs">
					<CampaignIconToken tone="draft" size="md">
						<BookOpenText aria-hidden="true" />
					</CampaignIconToken>
					<span>Draft</span>
				</div>
				<div data-testid="icon-lg" class="grid justify-items-center gap-1 text-xs">
					<CampaignIconToken tone="processing" size="lg">
						<LoaderCircle aria-hidden="true" />
					</CampaignIconToken>
					<span>Processing</span>
				</div>
				<div class="grid justify-items-center gap-1 text-xs">
					<CampaignIconToken tone="supporting" size="md">
						<ScrollText aria-hidden="true" />
					</CampaignIconToken>
					<span>Supporting</span>
				</div>
				<div class="grid justify-items-center gap-1 text-xs">
					<CampaignIconToken tone="blocked" size="md">
						<AlertTriangle aria-hidden="true" />
					</CampaignIconToken>
					<span>Blocked</span>
				</div>
			</div>
		</section>

		<section aria-labelledby="section-title" class="pt-5">
			<h2 id="section-title" class={campaignDocumentSectionTitleVariants()}>Unfinished business</h2>
			<p class={campaignEditorialCopyVariants({ class: 'mt-2 max-w-record leading-record' })}>
				The company secured the western watch. The distant beacon remains unexplained and ready for
				table review.
			</p>
		</section>
	</article>
</main>
