<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	import {
		campaignEditorialTitleVariants,
		campaignMetadataLabelVariants
	} from '../atoms/campaign-atom-variants';
	import { campaignStatusActionSummaryVariants } from './campaign-molecule-variants';
	import { cn } from '$lib/utils';

	type Props = HTMLAttributes<HTMLElement> & {
		children: Snippet;
		eyebrow: string;
		heading: string;
		headingId: string;
		headingLevel?: 2 | 3 | 4;
		icon?: Snippet;
		summary?: Snippet;
	};

	let {
		children,
		eyebrow,
		heading,
		headingId,
		headingLevel = 2,
		icon,
		summary,
		class: className,
		...restProps
	}: Props = $props();

	const headingTag = $derived(`h${headingLevel}`);
</script>

<section
	aria-labelledby={headingId}
	data-slot="campaign-status-action-summary"
	class={campaignStatusActionSummaryVariants({ class: cn(className) })}
	{...restProps}
>
	<header
		class="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5"
	>
		<div class="min-w-0">
			<p
				class={campaignMetadataLabelVariants({
					class: 'text-[0.6875rem] text-campaign-state-official-content'
				})}
			>
				{eyebrow}
			</p>
			<svelte:element
				this={headingTag}
				id={headingId}
				class={campaignEditorialTitleVariants({
					class: 'mt-1 flex items-center gap-2 text-xl leading-tight'
				})}
			>
				{#if icon}{@render icon()}{/if}
				<span>{heading}</span>
			</svelte:element>
		</div>

		{#if summary}
			<div class="min-w-0 text-xs leading-5 sm:max-w-64 sm:text-right">
				{@render summary()}
			</div>
		{/if}
	</header>

	<div class="space-y-4 border-t border-campaign-border px-4 py-4 sm:px-5">
		{@render children()}
	</div>
</section>
