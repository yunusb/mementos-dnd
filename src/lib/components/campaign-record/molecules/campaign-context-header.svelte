<script lang="ts">
	import type { Snippet } from 'svelte';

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

<header
	class="campaign-context-header flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
>
	<div class="min-w-0 space-y-2">
		{#if kicker}
			<div class="campaign-kicker">
				{@render kicker()}
			</div>
		{/if}

		<svelte:element
			this={headingTag}
			id={headingId}
			class="campaign-editorial-title text-3xl text-balance sm:text-4xl"
		>
			{heading}
		</svelte:element>

		{#if description}
			<p class="max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
		{/if}

		{#if badges}
			<div class="flex flex-wrap gap-2">
				{@render badges()}
			</div>
		{/if}
	</div>

	{#if action}
		<div class="shrink-0">
			{@render action()}
		</div>
	{/if}
</header>
