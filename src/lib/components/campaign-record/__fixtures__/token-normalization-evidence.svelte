<script lang="ts">
	import { campaignMetadataLabelVariants } from '../atoms/campaign-atom-variants';
	import CampaignStatusBadge from '../atoms/campaign-status-badge.svelte';
</script>

<main class="min-h-svh bg-campaign-canvas p-6 text-campaign-content sm:p-10">
	<section
		aria-labelledby="token-evidence-heading"
		class="mx-auto max-w-5xl border border-campaign-border bg-campaign-surface p-5 sm:p-8"
	>
		<header class="border-b border-campaign-border pb-5">
			<p class="text-xs font-semibold tracking-kicker text-campaign-action uppercase">
				Editorial Ledger · token proof
			</p>
			<h1
				id="token-evidence-heading"
				class="mt-2 font-serif text-4xl leading-display font-editorial tracking-display"
			>
				The Ashen Coast
			</h1>
			<p class="mt-2 text-sm leading-6 text-campaign-content-muted">
				A sanitized surface fixture for semantic color, type rhythm, and focus treatment.
			</p>
		</header>

		<div class="mt-5 flex flex-wrap gap-x-5 gap-y-2" aria-label="Session state examples">
			<CampaignStatusBadge tone="official">Official record</CampaignStatusBadge>
			<CampaignStatusBadge tone="draft">Draft ready for review</CampaignStatusBadge>
			<CampaignStatusBadge tone="processing">Processing audio</CampaignStatusBadge>
			<CampaignStatusBadge tone="blocked">Action required</CampaignStatusBadge>
		</div>

		<article
			aria-labelledby="chronicle-heading"
			class="mt-6 border border-campaign-record-border bg-campaign-record p-5 text-campaign-record-content sm:p-7"
		>
			<p class={campaignMetadataLabelVariants({ class: 'text-campaign-record-content-muted' })}>
				Chronicle · folio 07
			</p>
			<h2 id="chronicle-heading" class="mt-2 font-serif text-2xl font-editorial tracking-section">
				A bridge held through the storm
			</h2>
			<p class="mt-3 max-w-record font-serif text-record-body leading-record-relaxed">
				The company crossed before nightfall, secured the western watch, and left one question for
				the next gathering: who lit the beacon beyond the ridge?
			</p>
		</article>

		<div class="mt-6 grid gap-4 sm:grid-cols-2">
			<section
				aria-labelledby="warning-heading"
				class="border border-campaign-state-draft-border bg-campaign-state-draft-surface p-4 text-campaign-state-draft-content"
			>
				<p class="text-xs font-semibold tracking-label uppercase">Review state</p>
				<h2 id="warning-heading" class="mt-1 font-semibold">Draft changes are not official yet</h2>
				<p class="mt-1 text-sm leading-6">Review and publish when the table agrees.</p>
			</section>

			<section
				aria-labelledby="failure-heading"
				class="border border-campaign-state-blocked-border bg-campaign-state-blocked-surface p-4 text-campaign-state-blocked-content"
			>
				<p class="text-xs font-semibold tracking-label uppercase">Recovery state</p>
				<h2 id="failure-heading" class="mt-1 font-semibold">Campaign log needs attention</h2>
				<p class="mt-1 text-sm leading-6">The retained recording is safe. Retry when ready.</p>
			</section>
		</div>

		<div class="mt-6 border-t border-campaign-border pt-5">
			<label for="token-focus-field" class="text-sm font-semibold">Vocabulary hint</label>
			<div class="mt-2 flex flex-col gap-3 sm:flex-row">
				<input
					id="token-focus-field"
					value="Captain Veyra"
					class="min-h-10 flex-1 rounded-sm border border-campaign-border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
				/>
				<button
					type="button"
					class="min-h-10 rounded-sm bg-campaign-action px-4 text-sm font-semibold text-campaign-on-action outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
				>
					Save hint
				</button>
			</div>
		</div>
	</section>
</main>
