<script lang="ts">
	import { Skeleton } from '$lib/components/ui/skeleton';

	interface Props {
		label: string;
		size?: 'sm' | 'md';
	}

	let { label, size = 'sm' }: Props = $props();

	const skeletonClass = $derived(size === 'md' ? 'h-40 rounded-md' : 'h-24 rounded-md');
</script>

<section class="space-y-3" aria-busy="true">
	<p class="text-sm font-medium text-muted-foreground">{label}</p>
	<Skeleton class={skeletonClass} />
</section>
