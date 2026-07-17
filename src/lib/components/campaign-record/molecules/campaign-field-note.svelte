<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	import { campaignFieldNoteVariants } from './campaign-molecule-variants';
	import { cn } from '$lib/utils';

	type Props = HTMLAttributes<HTMLDivElement> & {
		children: Snippet;
	};

	let { children, class: className, ...restProps }: Props = $props();
</script>

<div
	data-slot="campaign-field-note"
	class={campaignFieldNoteVariants({ class: cn(className) })}
	{...restProps}
>
	{@render children()}
</div>
