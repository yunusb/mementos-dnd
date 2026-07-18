<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	import CampaignVocabularyHints from '$lib/components/campaign-record/organisms/campaign-vocabulary-hints.svelte';
	import SessionList from '$lib/components/campaign-record/organisms/session-list.svelte';
	import type {
		CreateCampaignSessionRemoteResult,
		RemoteVisibleCampaignSessionView
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';
	import { m } from '$lib/paraglide/messages';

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

<div class="space-y-10">
	<SessionList
		{campaignId}
		{campaignTitle}
		{sessions}
		{createCampaignSession}
		{canCreateSession}
		onSessionCreated={openCreatedSession}
	/>
	<aside aria-label={m.campaign_processing_support_label()}>
		<CampaignVocabularyHints {campaignId} />
	</aside>
</div>
