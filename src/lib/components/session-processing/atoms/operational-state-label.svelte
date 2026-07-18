<script lang="ts">
	import { cn } from '$lib/utils';

	interface Props {
		label: string;
		tone: 'stable' | 'attention' | 'blocked' | 'pending' | 'neutral';
	}

	let { label, tone }: Props = $props();

	function toneClass() {
		return tone === 'stable'
			? 'text-campaign-state-official-content'
			: tone === 'attention'
				? 'text-campaign-accent-content'
				: tone === 'blocked'
					? 'text-campaign-state-blocked-content'
					: tone === 'pending'
						? 'text-campaign-state-processing-content'
						: 'text-muted-foreground';
	}
</script>

<span
	class={cn(
		'inline-flex items-center gap-2 text-xs font-semibold tracking-label uppercase',
		toneClass()
	)}
>
	<span
		class={cn(
			'size-1.5 rounded-full bg-current',
			tone === 'blocked' || tone === 'attention' ? 'ring-3 ring-current/15' : undefined
		)}
		aria-hidden="true"
	></span>
	{label}
</span>
