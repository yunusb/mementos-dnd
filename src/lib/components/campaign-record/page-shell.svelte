<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		children: Snippet;
		maxWidth?: '5xl' | '6xl';
	}

	let { children, maxWidth = '5xl' }: Props = $props();

	const widthClass = $derived(maxWidth === '6xl' ? 'max-w-6xl' : 'max-w-5xl');
</script>

<main class="min-h-svh bg-background text-foreground">
	<div class={['mx-auto w-full px-4 py-8 sm:px-6 lg:px-8', widthClass]}>
		{@render children()}
	</div>
</main>
