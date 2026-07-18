<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';

	import ThemeModeToggle from '$lib/components/common/atoms/theme-mode-toggle.svelte';
	import LanguageControl from '$lib/components/common/molecules/language-control.svelte';
	import { m } from '$lib/paraglide/messages';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();
</script>

<main class="min-h-svh bg-campaign-canvas text-foreground">
	<header class="border-b border-campaign-border bg-campaign-surface">
		<div
			class="mx-auto flex min-h-14 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:min-h-16 sm:px-6 lg:px-8"
		>
			<div class="flex min-w-0 items-center gap-3 sm:gap-5">
				<a
					href={resolve('/')}
					class="text-lg font-ui-emphasis tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-xl"
				>
					{m.app_short_name()}
				</a>
				<span class="hidden text-muted-foreground sm:inline" aria-hidden="true">·</span>
				<span
					class="hidden truncate text-xs font-semibold tracking-kicker text-muted-foreground uppercase sm:inline"
				>
					{m.processing_safety_context()}
				</span>
			</div>

			<div class="flex shrink-0 items-center gap-2 sm:gap-4">
				<a
					href={resolve('/')}
					class="hidden text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:inline"
				>
					{m.processing_safety_back_records()}
				</a>
				<LanguageControl />
				<ThemeModeToggle />
			</div>
		</div>
	</header>

	<div class="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
		{@render children()}
	</div>
</main>
