<script lang="ts">
	import type { Snippet } from 'svelte';
	import { campaignStatusBadgeVariants, type CampaignTone } from './campaign-atom-variants';

	interface Props {
		children: Snippet;
		tone?: CampaignTone;
		class?: string;
	}

	let { children, tone = 'supporting', class: className }: Props = $props();
</script>

<span data-tone={tone} class={campaignStatusBadgeVariants({ tone, class: className })}>
	{@render children()}
</span>
