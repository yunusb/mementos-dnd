<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		campaignIconTokenVariants,
		type CampaignIconSize,
		type CampaignTone
	} from './campaign-atom-variants';

	interface Props {
		children: Snippet;
		tone?: CampaignTone;
		size?: CampaignIconSize;
		class?: string;
	}

	let { children, tone = 'supporting', size = 'md', class: className }: Props = $props();
</script>

<span
	data-tone={tone}
	data-size={size}
	class={campaignIconTokenVariants({ tone, size, class: className })}
>
	{@render children()}
</span>
