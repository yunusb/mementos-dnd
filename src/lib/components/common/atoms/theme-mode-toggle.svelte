<script lang="ts">
	import { browser } from '$app/environment';
	import { Moon, Sun } from '@lucide/svelte';

	import { m } from '$lib/paraglide/messages';

	type ThemeMode = 'light' | 'dark';

	let mode: ThemeMode = $state(readInitialThemeMode());
	let ready = $state(false);

	$effect(() => {
		if (!browser) {
			return;
		}

		const savedMode = window.localStorage.getItem('mementos-theme-mode');
		const initialMode: ThemeMode =
			savedMode === 'light' || savedMode === 'dark'
				? savedMode
				: window.matchMedia('(prefers-color-scheme: dark)').matches
					? 'dark'
					: 'light';
		applyThemeMode(initialMode, false);
		ready = true;
	});

	function toggleThemeMode() {
		applyThemeMode(mode === 'dark' ? 'light' : 'dark', true);
	}

	function applyThemeMode(nextMode: ThemeMode, persist: boolean) {
		mode = nextMode;

		if (!browser) {
			return;
		}

		document.documentElement.classList.toggle('dark', nextMode === 'dark');
		document.documentElement.dataset.theme = nextMode;

		if (persist) {
			window.localStorage.setItem('mementos-theme-mode', nextMode);
		}
	}

	function readInitialThemeMode(): ThemeMode {
		if (!browser) {
			return 'light';
		}

		const currentMode = document.documentElement.dataset.theme;

		if (currentMode === 'light' || currentMode === 'dark') {
			return currentMode;
		}

		const savedMode = window.localStorage.getItem('mementos-theme-mode');

		if (savedMode === 'light' || savedMode === 'dark') {
			return savedMode;
		}

		return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
	}
</script>

<button
	type="button"
	role="switch"
	aria-checked={mode === 'dark'}
	aria-label={mode === 'dark' ? m.theme_use_light() : m.theme_use_dark()}
	class="inline-flex h-9 items-center gap-2 border-b border-transparent bg-transparent px-1 text-sm font-medium text-campaign-content transition-colors outline-none hover:border-campaign-content hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-wait disabled:opacity-50 sm:px-2"
	onclick={toggleThemeMode}
	disabled={!ready}
>
	{#if mode === 'dark'}
		<Moon class="size-4" aria-hidden="true" />
		<span class="hidden sm:inline">{m.theme_dark()}</span>
	{:else}
		<Sun class="size-4" aria-hidden="true" />
		<span class="hidden sm:inline">{m.theme_light()}</span>
	{/if}
</button>
