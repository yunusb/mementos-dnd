<script lang="ts">
	import {
		campaignEditorialTitleVariants,
		campaignKickerVariants
	} from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import { m } from '$lib/paraglide/messages';

	interface Props {
		label: string;
		size?: 'sm' | 'md';
	}

	let { label, size = 'sm' }: Props = $props();

	const skeletonRowIndexes = $derived(size === 'md' ? [0, 1, 2, 3] : [0, 1, 2]);
</script>

<section
	class="border-y border-campaign-border py-5 sm:py-6"
	role="status"
	aria-label={label}
	aria-busy="true"
>
	<p class={campaignKickerVariants()}>{m.private_campaign_archive()}</p>
	<h1 class={campaignEditorialTitleVariants({ class: 'mt-1 text-2xl sm:text-3xl' })}>{label}</h1>
	<div class="mt-5 space-y-3" aria-hidden="true">
		{#each skeletonRowIndexes as index (index)}
			<div class="grid grid-cols-[2.75rem_minmax(0,1fr)] border-t border-campaign-border pt-3">
				<Skeleton class="h-3 w-6 justify-self-end rounded-none" />
				<div class="space-y-2 pl-4">
					<Skeleton class={index === 0 ? 'h-4 w-2/3 rounded-none' : 'h-4 w-1/2 rounded-none'} />
					<Skeleton class="h-3 w-1/3 rounded-none" />
				</div>
			</div>
		{/each}
	</div>
</section>
