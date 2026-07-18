<script lang="ts">
	import { BookOpenText, History, LayoutDashboard, Search } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	import type { CampaignTone } from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import SessionRecordHeader from '$lib/components/campaign-record/organisms/session-record-header.svelte';
	import * as Tabs from '$lib/components/ui/tabs';
	import { m } from '$lib/paraglide/messages';

	type SessionMode = 'overview' | 'chronicle' | 'evidence' | 'history';

	interface Props {
		activeMode?: SessionMode;
		campaignId: string;
		campaignName: string;
		chronicle: Snippet;
		description: string;
		evidence: Snippet;
		history: Snippet;
		overview: Snippet;
		sessionTitle: string;
		status: string;
		tone: CampaignTone;
	}

	let {
		activeMode = $bindable('overview'),
		campaignId,
		campaignName,
		chronicle,
		description,
		evidence,
		history,
		overview,
		sessionTitle,
		status,
		tone
	}: Props = $props();
</script>

<section aria-labelledby="session-heading" data-slot="session-workspace-shell">
	<SessionRecordHeader {campaignId} {campaignName} {description} {sessionTitle} {status} {tone} />

	<Tabs.Root bind:value={activeMode} class="gap-0">
		<Tabs.List
			variant="line"
			aria-label={m.session_workspace_label()}
			class="grid h-auto w-full grid-cols-4 justify-start border-b border-campaign-border px-0 py-1 sm:flex"
		>
			<Tabs.Trigger
				value="overview"
				class="min-w-0 gap-0 px-1 py-2 text-xs sm:min-w-fit sm:gap-2 sm:px-3 sm:text-sm"
			>
				<LayoutDashboard class="hidden size-4 sm:block" aria-hidden="true" />
				{m.session_tab_overview()}
			</Tabs.Trigger>
			<Tabs.Trigger
				value="chronicle"
				class="min-w-0 gap-0 px-1 py-2 text-xs sm:min-w-fit sm:gap-2 sm:px-3 sm:text-sm"
			>
				<BookOpenText class="hidden size-4 sm:block" aria-hidden="true" />
				{m.session_tab_chronicle()}
			</Tabs.Trigger>
			<Tabs.Trigger
				value="evidence"
				class="min-w-0 gap-0 px-1 py-2 text-xs sm:min-w-fit sm:gap-2 sm:px-3 sm:text-sm"
			>
				<Search class="hidden size-4 sm:block" aria-hidden="true" />
				{m.session_tab_evidence()}
			</Tabs.Trigger>
			<Tabs.Trigger
				value="history"
				class="min-w-0 gap-0 px-1 py-2 text-xs sm:min-w-fit sm:gap-2 sm:px-3 sm:text-sm"
			>
				<History class="hidden size-4 sm:block" aria-hidden="true" />
				{m.session_tab_history()}
			</Tabs.Trigger>
		</Tabs.List>

		<Tabs.Content value="overview" class="space-y-5 pt-3 sm:pt-5" tabindex={0}>
			{@render overview()}
		</Tabs.Content>
		<Tabs.Content value="chronicle" class="space-y-5 pt-5" tabindex={0}>
			{@render chronicle()}
		</Tabs.Content>
		<Tabs.Content value="evidence" class="space-y-4 pt-5" tabindex={0}>
			{@render evidence()}
		</Tabs.Content>
		<Tabs.Content value="history" class="space-y-4 pt-5" tabindex={0}>
			{@render history()}
		</Tabs.Content>
	</Tabs.Root>
</section>
