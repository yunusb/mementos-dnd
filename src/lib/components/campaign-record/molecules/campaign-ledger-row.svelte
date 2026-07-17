<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	import { cn } from '$lib/utils';

	type Props = HTMLAttributes<HTMLLIElement> & {
		children: Snippet;
		contentClass?: string;
		index: number | string;
	};

	let { children, contentClass, index, class: className, ...restProps }: Props = $props();

	const indexLabel = $derived(typeof index === 'number' ? String(index).padStart(2, '0') : index);
</script>

<li class={cn('grid grid-cols-[2.75rem_minmax(0,1fr)]', className)} {...restProps}>
	<div
		class="border-r border-campaign-border pt-5 pr-3 text-right text-xs text-campaign-content-muted tabular-nums"
		aria-hidden="true"
	>
		{indexLabel}
	</div>

	<div
		class={cn(
			'grid min-w-0 gap-4 py-5 pl-4 sm:pl-5 lg:grid-cols-[minmax(10rem,1fr)_minmax(11rem,0.8fr)_minmax(11rem,0.9fr)_auto] lg:items-center',
			contentClass
		)}
	>
		{@render children()}
	</div>
</li>
