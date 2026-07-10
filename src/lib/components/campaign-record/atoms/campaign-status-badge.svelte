<script lang="ts">
	import type { Snippet } from 'svelte';

	type CampaignTone = 'official' | 'draft' | 'processing' | 'supporting' | 'blocked';

	interface Props {
		children: Snippet;
		tone?: CampaignTone;
		class?: string;
	}

	let { children, tone = 'supporting', class: className }: Props = $props();

	const toneClass = $derived(`campaign-tone-${tone}`);
</script>

<span
	data-tone={tone}
	class={[
		'campaign-status-badge inline-flex max-w-full items-center gap-1.5 border-0 bg-transparent p-0 text-xs leading-5 font-semibold whitespace-normal shadow-none',
		toneClass,
		className
	]}
>
	{@render children()}
</span>
