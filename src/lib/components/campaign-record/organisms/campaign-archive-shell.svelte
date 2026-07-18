<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';

	import { campaignEditorialTitleVariants } from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import ThemeModeToggle from '$lib/components/common/atoms/theme-mode-toggle.svelte';
	import LanguageControl from '$lib/components/common/molecules/language-control.svelte';
	import { m } from '$lib/paraglide/messages';

	interface Props {
		children: Snippet;
		maxWidth?: '5xl' | '6xl' | '7xl';
	}

	let { children, maxWidth = '5xl' }: Props = $props();

	const widthClass = $derived(
		maxWidth === '7xl' ? 'max-w-7xl' : maxWidth === '6xl' ? 'max-w-6xl' : 'max-w-5xl'
	);
</script>

<main class="min-h-svh bg-campaign-canvas text-foreground">
	<header class="border-b border-campaign-border bg-campaign-surface">
		<div
			class={[
				'mx-auto flex min-h-14 w-full items-center justify-between gap-4 px-4 sm:min-h-16 sm:px-6 lg:px-8',
				widthClass
			]}
		>
			<a
				href={resolve('/')}
				class="group inline-flex min-w-0 items-center gap-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
				aria-label={m.campaign_archive_open_label()}
			>
				<span
					class={campaignEditorialTitleVariants({
						class: 'truncate text-2xl leading-none text-foreground sm:text-[1.7rem]'
					})}
				>
					{m.app_short_name()}
				</span>
				<span
					class="hidden border-l border-campaign-border pl-4 text-[0.68rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase sm:inline"
				>
					{m.table_records()}
				</span>
			</a>

			<div class="flex shrink-0 items-center gap-2 sm:gap-4">
				<span
					class="hidden text-[0.68rem] font-semibold tracking-kicker text-muted-foreground uppercase md:inline"
				>
					{m.private_table_material()}
				</span>
				<LanguageControl />
				<ThemeModeToggle />
			</div>
		</div>
	</header>

	<div class={['relative mx-auto w-full px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10', widthClass]}>
		{@render children()}
	</div>
</main>
