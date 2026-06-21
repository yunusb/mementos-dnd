<script lang="ts">
	import type { Snippet } from 'svelte';

	import { Badge } from '$lib/components/ui/badge';

	type CampaignTone = 'official' | 'draft' | 'processing' | 'supporting' | 'blocked';

	interface Props {
		children: Snippet;
		tone?: CampaignTone;
		class?: string;
	}

	let { children, tone = 'supporting', class: className }: Props = $props();

	const toneClass = $derived(`campaign-tone-${tone}`);
</script>

<Badge
	variant="outline"
	class={['campaign-status-badge max-w-full whitespace-normal', toneClass, className]}
>
	{@render children()}
</Badge>
