<script lang="ts">
	import { browser } from '$app/environment';
	import { Moon, Sun } from '@lucide/svelte';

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
	aria-label={mode === 'dark' ? 'Use light theme' : 'Use dark theme'}
	class="inline-flex h-9 items-center gap-2 rounded-md border border-campaign-archive-line bg-campaign-archive-surface/85 px-3 text-sm font-medium text-campaign-archive-ink shadow-xs transition outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
	onclick={toggleThemeMode}
	disabled={!ready}
>
	{#if mode === 'dark'}
		<Moon class="size-4" aria-hidden="true" />
		<span>Dark</span>
	{:else}
		<Sun class="size-4" aria-hidden="true" />
		<span>Light</span>
	{/if}
</button>
