<script lang="ts">
	import { AlertTriangle, BadgeCheck, FileClock } from '@lucide/svelte';

	import { AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import CampaignAlert from '../molecules/campaign-alert.svelte';
	import CampaignFieldNote from '../molecules/campaign-field-note.svelte';
	import CampaignLedgerRow from '../molecules/campaign-ledger-row.svelte';
	import CampaignRecordSurface from '../molecules/campaign-record-surface.svelte';
	import CampaignStatusActionSummary from '../molecules/campaign-status-action-summary.svelte';
</script>

<main class="min-h-svh bg-campaign-canvas p-5 text-campaign-content sm:p-8">
	<div class="mx-auto grid max-w-5xl gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.55fr)]">
		<CampaignRecordSurface aria-label="Current campaign record" class="overflow-hidden">
			<header class="border-b border-campaign-record-border px-5 py-5 sm:px-7">
				<p
					class="text-xs font-ui-emphasis tracking-kicker text-campaign-record-content-muted uppercase"
				>
					Session chronicle · table record
				</p>
				<h1 class="mt-2 font-serif text-3xl leading-display font-editorial tracking-display">
					The Ashen Coast
				</h1>
			</header>
			<div class="space-y-4 px-5 py-5 sm:px-7">
				<p class="max-w-record font-serif text-record-body leading-record">
					The company secured the western watch while the distant beacon remained unexplained.
				</p>
				<CampaignFieldNote data-testid="campaign-field-note">
					<h2 class="text-sm font-ui-emphasis">Review note</h2>
					<p class="text-sm leading-6">Confirm who first saw the beacon before publication.</p>
				</CampaignFieldNote>
			</div>
		</CampaignRecordSurface>

		<div class="space-y-4">
			<CampaignAlert tone="official" role="status" aria-label="Official update">
				<BadgeCheck class="size-4" aria-hidden="true" />
				<AlertTitle>Saved for table review</AlertTitle>
				<AlertDescription>The retained evidence remains attached.</AlertDescription>
			</CampaignAlert>

			<CampaignAlert tone="blocked" aria-label="Processing failed">
				<AlertTriangle class="size-4" aria-hidden="true" />
				<AlertTitle>Processing needs attention</AlertTitle>
				<AlertDescription>The private recording remains available for retry.</AlertDescription>
			</CampaignAlert>
		</div>

		<div class="lg:col-span-2">
			<CampaignStatusActionSummary
				eyebrow="Official record"
				heading="Publish official record"
				headingId="molecule-publication-heading"
			>
				{#snippet icon()}
					<BadgeCheck
						class="size-4 shrink-0 text-campaign-state-official-content"
						aria-hidden="true"
					/>
				{/snippet}

				{#snippet summary()}
					<p class="font-ui-emphasis text-campaign-state-official-content">
						Create official version 3
					</p>
					<p class="text-campaign-content-muted">Latest saved draft selected</p>
				{/snippet}

				<div class="flex items-start gap-2 text-sm leading-6">
					<FileClock class="mt-1 size-4 shrink-0" aria-hidden="true" />
					<p>Review the retained evidence before publishing.</p>
				</div>
			</CampaignStatusActionSummary>
		</div>

		<ol
			aria-label="Campaign session ledger"
			class="divide-y divide-campaign-border border-y border-campaign-border lg:col-span-2"
		>
			<CampaignLedgerRow
				index={7}
				aria-label="Session 07: Stormwatch"
				contentClass="sm:grid-cols-[minmax(0,1fr)_auto]"
			>
				<div>
					<p class="text-xs font-ui-emphasis tracking-kicker text-campaign-content-muted uppercase">
						Session 07
					</p>
					<h2 class="mt-1 font-serif text-xl font-editorial tracking-display">Stormwatch</h2>
					<p class="mt-1 text-sm text-campaign-content-muted">Draft ready for table review</p>
				</div>
				<a
					href="#molecule-publication-heading"
					class="text-sm font-ui-emphasis text-campaign-action"
				>
					Review draft
				</a>
			</CampaignLedgerRow>
		</ol>
	</div>
</main>
