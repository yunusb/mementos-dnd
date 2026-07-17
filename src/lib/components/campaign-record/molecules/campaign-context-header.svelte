<script lang="ts">
	import type { Snippet } from 'svelte';

	import {
		campaignEditorialTitleVariants,
		campaignKickerVariants
	} from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import { campaignContextHeaderVariants } from './campaign-molecule-variants';

	interface Props {
		heading: string;
		headingId: string;
		description?: string;
		headingLevel?: 1 | 2;
		kicker?: Snippet;
		badges?: Snippet;
		action?: Snippet;
	}

	let {
		heading,
		headingId,
		description,
		headingLevel = 1,
		kicker,
		badges,
		action
	}: Props = $props();

	const headingTag = $derived(`h${headingLevel}`);
</script>

<header class={campaignContextHeaderVariants()}>
	<div class="min-w-0">
		{#if kicker}
			<div class={campaignKickerVariants({ class: 'mb-2.5' })}>
				{@render kicker()}
			</div>
		{/if}

		<svelte:element
			this={headingTag}
			id={headingId}
			class={campaignEditorialTitleVariants({
				class: 'max-w-4xl text-[2rem] leading-display text-balance sm:text-[2.55rem]'
			})}
		>
			{heading}
		</svelte:element>

		{#if description}
			<p class="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{description}</p>
		{/if}

		{#if badges}
			<div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
				{@render badges()}
			</div>
		{/if}
	</div>

	{#if action}
		<div class="shrink-0 *:w-full sm:*:w-auto">
			{@render action()}
		</div>
	{/if}
</header>
