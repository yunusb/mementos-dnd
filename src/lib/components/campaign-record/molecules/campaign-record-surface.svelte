<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	import {
		campaignRecordSurfaceVariants,
		type CampaignRecordSurfaceVariant
	} from './campaign-molecule-variants';
	import { cn } from '$lib/utils';

	type CampaignRecordSurfaceElement = 'article' | 'div' | 'section';

	type Props = HTMLAttributes<HTMLElement> & {
		children: Snippet;
		element?: CampaignRecordSurfaceElement;
		variant?: CampaignRecordSurfaceVariant;
	};

	let {
		children,
		element = 'article',
		variant = 'record',
		class: className,
		...restProps
	}: Props = $props();
</script>

<svelte:element
	this={element}
	data-surface={variant}
	class={campaignRecordSurfaceVariants({ variant, class: cn(className) })}
	{...restProps}
>
	{@render children()}
</svelte:element>
