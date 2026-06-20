<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	import SessionList from '$lib/components/campaign-record/session-list.svelte';
	import CampaignVocabularyHints from '$lib/components/campaign-record/campaign-vocabulary-hints.svelte';
	import type {
		CreateCampaignSessionRemoteResult,
		RemoteVisibleCampaignSessionView
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

	interface Props {
		campaignId: string;
		campaignTitle?: string;
		sessions: RemoteVisibleCampaignSessionView[];
		canCreateSession?: boolean;
		createCampaignSession?: (input: {
			campaignId: string;
			title: string;
		}) => Promise<CreateCampaignSessionRemoteResult>;
	}

	let {
		campaignId,
		campaignTitle,
		sessions,
		canCreateSession = true,
		createCampaignSession
	}: Props = $props();

	async function openCreatedSession(session: { campaignId: string; sessionId: string }) {
		await goto(
			resolve('/campaigns/[campaignId]/sessions/[sessionId]', {
				campaignId: session.campaignId,
				sessionId: session.sessionId
			})
		);
	}
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,0.42fr)] lg:items-start">
	<SessionList
		{campaignId}
		{campaignTitle}
		{sessions}
		{createCampaignSession}
		{canCreateSession}
		onSessionCreated={openCreatedSession}
	/>
	<aside aria-label="Campaign processing support">
		<CampaignVocabularyHints {campaignId} />
	</aside>
</div>
