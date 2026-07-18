<script lang="ts">
	import HomeLandingTemplate from '$lib/components/common/templates/home-landing-template.svelte';
	import { m } from '$lib/paraglide/messages';
</script>

<svelte:head>
	<title>{m.app_name()}</title>
</svelte:head>

<HomeLandingTemplate />
