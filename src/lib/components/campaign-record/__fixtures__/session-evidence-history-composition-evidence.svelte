<script lang="ts">
	import SessionDraftTranscript from '../organisms/session-draft-transcript.svelte';
	import SessionRecordVersionHistory from '../organisms/session-record-version-history.svelte';
	import SessionWorkspaceShell from '../organisms/session-workspace-shell.svelte';
	import type {
		CorrectDraftTranscriptTextRemoteResult,
		MapDraftTranscriptSpeakerLabelsRemoteResult,
		ReadSessionRecordVersionHistoryRemoteResult,
		RemoteDraftTranscript,
		SearchDraftTranscriptRemoteResult
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

	type EvidenceScenario = 'evidence' | 'history';
	interface Props {
		scenario?: EvidenceScenario;
	}

	let { scenario = 'evidence' }: Props = $props();

	const transcript = transcriptFixture();

	async function searchTranscript(): Promise<SearchDraftTranscriptRemoteResult> {
		return {
			ok: true,
			search: {
				term: 'western seal',
				matchCount: 2,
				language: 'en',
				updatedAt: '2026-07-17T17:35:00.000Z',
				speakerLabelState: 'best_effort',
				matches: [
					{
						segmentIndex: 1,
						startOffsetSeconds: 5,
						endOffsetSeconds: 11,
						speakerLabel: { kind: 'named', label: 'Mira' },
						text: 'The western seal is cracked, but the silver key still fits.'
					},
					{
						segmentIndex: 3,
						startOffsetSeconds: 18,
						endOffsetSeconds: 25,
						speakerLabel: { kind: 'named', label: 'Archivist Vale' },
						text: 'Restore the western seal before the lanterns fade.'
					}
				]
			}
		};
	}

	async function correctTranscript(): Promise<CorrectDraftTranscriptTextRemoteResult> {
		return { ok: true, transcript };
	}

	async function mapSpeakerLabels(): Promise<MapDraftTranscriptSpeakerLabelsRemoteResult> {
		return { ok: true, transcript };
	}

	async function readHistory(): Promise<ReadSessionRecordVersionHistoryRemoteResult> {
		return {
			ok: true,
			history: {
				campaignId: 'campaign-evidence',
				sessionId: 'session-evidence',
				versions: [
					{
						recordId: 'official-v3',
						campaignId: 'campaign-evidence',
						sessionId: 'session-evidence',
						versionNumber: 3,
						title: 'The Lantern Vault · corrected',
						body: 'The western seal was restored shortly after moonrise.',
						publishedAt: '2026-07-17T18:30:00.000Z',
						publishedBy: 'table-member',
						sourceDraftRevisionId: 'correction-v3',
						supportingTranscriptSnapshotReferenceId: 'snapshot-v3',
						isOfficial: true,
						current: true,
						correctionSource: {
							correctionDraftRevisionId: 'correction-v3',
							sourceOfficialRecord: {
								recordId: 'official-v2',
								campaignId: 'campaign-evidence',
								sessionId: 'session-evidence',
								versionNumber: 2,
								title: 'The Lantern Vault',
								publishedAt: '2026-07-17T18:00:00.000Z',
								isOfficial: true
							}
						}
					},
					{
						recordId: 'official-v2',
						campaignId: 'campaign-evidence',
						sessionId: 'session-evidence',
						versionNumber: 2,
						title: 'The Lantern Vault',
						body: 'The party restored the western seal before moonrise.',
						publishedAt: '2026-07-17T18:00:00.000Z',
						publishedBy: 'table-member',
						sourceDraftRevisionId: 'draft-v2',
						supportingTranscriptSnapshotReferenceId: 'snapshot-v2',
						isOfficial: true,
						current: false
					},
					{
						recordId: 'official-v1',
						campaignId: 'campaign-evidence',
						sessionId: 'session-evidence',
						versionNumber: 1,
						title: 'The first vault account',
						body: 'The table first entered the archive at dusk.',
						publishedAt: '2026-07-10T18:00:00.000Z',
						publishedBy: 'table-member',
						sourceDraftRevisionId: 'draft-v1',
						supportingTranscriptSnapshotReferenceId: 'snapshot-v1',
						isOfficial: true,
						current: false
					}
				]
			}
		};
	}

	function transcriptFixture(): RemoteDraftTranscript {
		return {
			content: 'Sanitized transcript evidence for the Lantern Vault session.',
			language: 'en',
			updatedAt: '2026-07-17T17:35:00.000Z',
			speakerLabelState: 'best_effort',
			segments: [
				{
					startOffsetSeconds: 0,
					endOffsetSeconds: 5,
					speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
					text: 'The lanterns are fading beneath the old bridge.'
				},
				{
					startOffsetSeconds: 5,
					endOffsetSeconds: 11,
					speakerLabel: { kind: 'named', label: 'Mira' },
					text: 'The western seal is cracked, but the silver key still fits.'
				},
				{
					startOffsetSeconds: 11,
					endOffsetSeconds: 18,
					speakerLabel: { kind: 'named', label: 'Clara' },
					text: 'Keep watch while I open the archive gate.'
				},
				{
					startOffsetSeconds: 18,
					endOffsetSeconds: 25,
					speakerLabel: { kind: 'named', label: 'Archivist Vale' },
					text: 'Restore the western seal before the lanterns fade.'
				},
				{
					startOffsetSeconds: 25,
					endOffsetSeconds: 31,
					speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
					text: 'Then we follow the moon-silver compass north.'
				}
			]
		};
	}
</script>

<div class="min-h-screen bg-background px-4 py-8 text-foreground sm:px-8">
	<div class="mx-auto max-w-6xl">
		<SessionWorkspaceShell
			activeMode={scenario}
			campaignId="campaign-evidence"
			campaignName="The Moonlit Archive"
			description={scenario === 'history'
				? 'The current official record comes first. Earlier versions remain unchanged.'
				: 'Transcript evidence is private supporting material for Chronicle review.'}
			sessionTitle="The Lantern Vault"
			status="Official v3"
			tone="official"
		>
			{#snippet overview()}
				<p class="text-sm text-muted-foreground">Overview evidence</p>
			{/snippet}

			{#snippet chronicle()}
				<p class="text-sm text-muted-foreground">Chronicle remains the primary table record.</p>
			{/snippet}

			{#snippet evidence()}
				<SessionDraftTranscript
					campaignId="campaign-evidence"
					sessionId="session-evidence"
					{transcript}
					processingStatus={null}
					{searchTranscript}
					{correctTranscript}
					{mapSpeakerLabels}
					progressiveDisclosure
				/>
			{/snippet}

			{#snippet history()}
				<SessionRecordVersionHistory
					campaignId="campaign-evidence"
					sessionId="session-evidence"
					readSessionRecordVersionHistory={readHistory}
				/>
			{/snippet}
		</SessionWorkspaceShell>
	</div>
</div>
