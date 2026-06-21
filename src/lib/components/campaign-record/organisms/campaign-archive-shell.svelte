<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import { BookMarked } from '@lucide/svelte';

	import CampaignIconToken from '$lib/components/campaign-record/atoms/campaign-icon-token.svelte';
	import ThemeModeToggle from '$lib/components/common/atoms/theme-mode-toggle.svelte';

	interface Props {
		children: Snippet;
		maxWidth?: '5xl' | '6xl';
	}

	let { children, maxWidth = '5xl' }: Props = $props();

	const widthClass = $derived(maxWidth === '6xl' ? 'max-w-6xl' : 'max-w-5xl');
</script>

<main class="campaign-archive-shell min-h-svh text-foreground">
	<div
		class={['campaign-archive-frame mx-auto w-full px-4 py-5 sm:px-6 sm:py-6 lg:px-8', widthClass]}
	>
		<header class="mb-6 flex flex-wrap items-center justify-between gap-3">
			<a
				href={resolve('/')}
				class="group inline-flex min-w-0 items-center gap-3 rounded-md text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
				aria-label="Open Mementos DnD campaign archive"
			>
				<CampaignIconToken tone="draft" size="lg">
					<BookMarked class="size-5" aria-hidden="true" />
				</CampaignIconToken>
				<span class="min-w-0">
					<span class="block text-sm font-semibold tracking-normal text-foreground">
						Mementos DnD
					</span>
					<span class="block text-xs font-medium tracking-normal text-campaign-brass">
						Campaign Archive
					</span>
				</span>
			</a>
			<ThemeModeToggle />
		</header>

		{@render children()}
	</div>
</main>
