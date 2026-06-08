<script lang="ts">
	import SessionList from '$lib/components/campaign-record/session-list.svelte';
	import CampaignVocabularyHints from '$lib/components/campaign-record/campaign-vocabulary-hints.svelte';
	import type { RemoteVisibleCampaignSessionView } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

	interface Props {
		campaignId: string;
		sessions: RemoteVisibleCampaignSessionView[];
	}

	let { campaignId, sessions }: Props = $props();
</script>

<div class="space-y-6">
	<SessionList {campaignId} {sessions} />
	<CampaignVocabularyHints {campaignId} />
</div>
