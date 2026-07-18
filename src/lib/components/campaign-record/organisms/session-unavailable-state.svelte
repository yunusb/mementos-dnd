<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowLeft, ShieldAlert } from '@lucide/svelte';

	import { campaignKickerVariants } from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import { Button } from '$lib/components/ui/button';
	import { m } from '$lib/paraglide/messages';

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
				<span>{m.session_access_boundary()}</span>
			</p>
			<h1 id="session-unavailable-heading" class="mt-1 text-xl font-semibold tracking-tight">
				{m.session_unavailable()}
			</h1>
			<p class="mt-2 text-sm leading-6 text-muted-foreground">
				{m.session_unavailable_description()}
			</p>

			<div class="mt-5 border-l-2 border-campaign-state-processing-content pl-3">
				<p class="text-sm font-semibold">{m.session_unavailable_private_hidden()}</p>
				<p class="mt-1 text-sm leading-6 text-muted-foreground">
					{m.session_unavailable_return_guidance()}
				</p>
			</div>

			<Button
				href={resolve('/campaigns/[campaignId]', { campaignId })}
				variant="outline"
				class="mt-5"
			>
				<ArrowLeft data-icon="inline-start" class="size-4" aria-hidden="true" />
				<span>{m.session_back_campaign_workspace()}</span>
			</Button>
		</div>
	</div>
</section>
