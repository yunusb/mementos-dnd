<script lang="ts">
	import SessionAudioUpload from '$lib/components/campaign-record/organisms/session-audio-upload.svelte';
	import SessionProcessingStatus from '$lib/components/campaign-record/organisms/session-processing-status.svelte';
	import SessionUnavailableState from '$lib/components/campaign-record/organisms/session-unavailable-state.svelte';
	import SessionUnpublishedDeletionPanel from '$lib/components/campaign-record/organisms/session-unpublished-deletion-panel.svelte';
	import SessionWorkspaceShell from '$lib/components/campaign-record/organisms/session-workspace-shell.svelte';

	type EvidenceState = 'upload' | 'processing' | 'failed' | 'deletion' | 'denied';
	type SessionMode = 'overview' | 'chronicle' | 'evidence' | 'history';

	interface Props {
		state?: EvidenceState;
		theme?: 'light' | 'dark';
	}

	let { state: evidenceState = 'processing', theme = 'light' }: Props = $props();
	let activeMode: SessionMode = $state('overview');

	const processingStatus = {
		status: 'transcribing' as const,
		label: 'Transcribing',
		updatedAt: '2026-07-17T14:30:00.000Z'
	};
	const failedStatus = {
		status: 'failed' as const,
		label: 'Processing failed',
		failedStep: 'transcription' as const,
		failedStepLabel: 'Transcription',
		updatedAt: '2026-07-17T14:32:00.000Z'
	};
	const readDeletionReadiness = async () => ({
		ok: true as const,
		readiness: {
			campaignId: 'campaign-ashen-coast',
			sessionId: 'session-stormwatch',
			title: 'Stormwatch',
			productAccessibleMaterials: [
				'raw_audio' as const,
				'draft_transcript' as const,
				'draft_campaign_log' as const,
				'draft_revision' as const
			]
		}
	});
	const deleteDraft = async () => ({
		ok: true as const,
		deletion: {
			campaignId: 'campaign-ashen-coast',
			sessionId: 'session-stormwatch',
			deletedAt: '2026-07-17T14:35:00.000Z',
			deletedBy: 'table-member'
		}
	});

	const status = $derived(
		evidenceState === 'failed'
			? 'Processing needs attention'
			: evidenceState === 'processing'
				? 'Processing session audio'
				: 'No draft yet'
	);
	const description = $derived(
		evidenceState === 'failed'
			? 'The private recording remains retained for a safe retry.'
			: evidenceState === 'processing'
				? 'Audio is retained while the draft transcript is prepared.'
				: 'Upload compressed session audio to start the campaign record.'
	);
	const tone = $derived(
		evidenceState === 'failed'
			? 'blocked'
			: evidenceState === 'processing'
				? 'processing'
				: 'supporting'
	);
</script>

<div class:dark={theme === 'dark'} data-theme={theme}>
	<main class="min-h-svh bg-campaign-canvas px-4 py-6 text-foreground sm:px-6 sm:py-8 lg:px-8">
		<div class="mx-auto max-w-7xl">
			{#if evidenceState === 'denied'}
				<SessionUnavailableState campaignId="campaign-ashen-coast" />
			{:else}
				<SessionWorkspaceShell
					bind:activeMode
					campaignId="campaign-ashen-coast"
					campaignName="Ashen Coast"
					{description}
					sessionTitle="Stormwatch"
					{status}
					{tone}
				>
					{#snippet overview()}
						{#if evidenceState === 'upload'}
							<SessionAudioUpload
								campaignId="campaign-ashen-coast"
								sessionId="session-stormwatch"
							/>
						{:else if evidenceState === 'failed'}
							<SessionProcessingStatus status={failedStatus} onRetry={() => undefined} />
						{:else if evidenceState === 'deletion'}
							<SessionUnpublishedDeletionPanel
								campaignId="campaign-ashen-coast"
								sessionId="session-stormwatch"
								sessionTitle="Stormwatch"
								readUnpublishedSessionDeletionReadiness={readDeletionReadiness}
								deleteUnpublishedSessionDraft={deleteDraft}
							/>
						{:else}
							<SessionProcessingStatus status={processingStatus} />
						{/if}
					{/snippet}

					{#snippet chronicle()}
						<p class="border-y border-campaign-border py-5 text-sm text-muted-foreground">
							Chronicle workspace evidence
						</p>
					{/snippet}

					{#snippet evidence()}
						<p class="border-y border-campaign-border py-5 text-sm text-muted-foreground">
							Evidence workspace evidence
						</p>
					{/snippet}

					{#snippet history()}
						<p class="border-y border-campaign-border py-5 text-sm text-muted-foreground">
							History workspace evidence
						</p>
					{/snippet}
				</SessionWorkspaceShell>
			{/if}
		</div>
	</main>
</div>
