<script lang="ts">
	import type { Snippet } from 'svelte';

	import CampaignArchiveShell from '$lib/components/campaign-record/organisms/campaign-archive-shell.svelte';

	interface Props {
		children: Snippet;
		maxWidth?: '5xl' | '6xl' | '7xl';
	}

	let { children, maxWidth = '5xl' }: Props = $props();
</script>

<CampaignArchiveShell {maxWidth}>
	{@render children()}
</CampaignArchiveShell>
