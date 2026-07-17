<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowLeft, ShieldAlert } from '@lucide/svelte';

	import { campaignKickerVariants } from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import { Button } from '$lib/components/ui/button';

	interface Props {
		campaignId: string;
	}

	let { campaignId }: Props = $props();
</script>

<section
	aria-labelledby="session-unavailable-heading"
	class="grid grid-cols-[2.75rem_minmax(0,1fr)] border-y border-border"
>
	<div
		class="border-r border-border pt-6 pr-3 text-right text-xs text-muted-foreground tabular-nums"
		aria-hidden="true"
	>
		—
	</div>

	<div class="min-w-0 py-6 pl-4 sm:pl-5">
		<div class="max-w-2xl">
			<p class={campaignKickerVariants()}>
				<ShieldAlert class="size-4" aria-hidden="true" />
				<span>Table access boundary</span>
			</p>
			<h1 id="session-unavailable-heading" class="mt-1 text-xl font-semibold tracking-tight">
				Session unavailable
			</h1>
			<p class="mt-2 text-sm leading-6 text-muted-foreground">
				This session is hidden for the current access state or no longer exists. Private audio,
				transcript, and campaign-log material stay concealed.
			</p>

			<div class="mt-5 border-l-2 border-campaign-state-processing-content pl-3">
				<p class="text-sm font-semibold">No private session material is shown from this state.</p>
				<p class="mt-1 text-sm leading-6 text-muted-foreground">
					Return to the campaign workspace to continue with records visible to this member.
				</p>
			</div>

			<Button
				href={resolve('/campaigns/[campaignId]', { campaignId })}
				variant="outline"
				class="mt-5"
			>
				<ArrowLeft data-icon="inline-start" class="size-4" aria-hidden="true" />
				<span>Back to campaign workspace</span>
			</Button>
		</div>
	</div>
</section>
