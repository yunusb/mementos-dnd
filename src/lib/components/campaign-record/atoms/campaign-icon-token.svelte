<script lang="ts">
	import type { Snippet } from 'svelte';

	type CampaignTone = 'official' | 'draft' | 'processing' | 'supporting' | 'blocked';
	type IconSize = 'sm' | 'md' | 'lg';

	interface Props {
		children: Snippet;
		tone?: CampaignTone;
		size?: IconSize;
		class?: string;
	}

	let { children, tone = 'supporting', size = 'md', class: className }: Props = $props();

	const toneClass = $derived(`campaign-tone-${tone}`);
	const sizeClass = $derived(
		size === 'sm'
			? 'size-5 [&>svg]:size-3.5'
			: size === 'lg'
				? 'size-7 [&>svg]:size-5'
				: 'size-6 [&>svg]:size-4'
	);
</script>

<span
	class={[
		'campaign-icon-token inline-flex shrink-0 items-center justify-center border-0 bg-transparent shadow-none',
		toneClass,
		sizeClass,
		className
	]}
>
	{@render children()}
</span>
