<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';

	let { children } = $props();
</script>

<svelte:head>
	<script>
		(() => {
			try {
				const savedMode = window.localStorage.getItem('mementos-theme-mode');
				const mode =
					savedMode === 'light' || savedMode === 'dark'
						? savedMode
						: window.matchMedia('(prefers-color-scheme: dark)').matches
							? 'dark'
							: 'light';
				document.documentElement.classList.toggle('dark', mode === 'dark');
				document.documentElement.dataset.theme = mode;
			} catch {
				document.documentElement.dataset.theme = 'light';
			}
		})();
	</script>
	<link rel="icon" href={favicon} />
</svelte:head>
{@render children()}
