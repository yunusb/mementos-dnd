<script lang="ts">
	import CampaignFieldNote from '../molecules/campaign-field-note.svelte';
	import SessionCorrectedPublicationPanel from '../organisms/session-corrected-publication-panel.svelte';
	import SessionDraftCampaignLog from '../organisms/session-draft-campaign-log.svelte';
	import SessionOfficialChronicle from '../organisms/session-official-chronicle.svelte';
	import SessionPublicationPanel from '../organisms/session-publication-panel.svelte';
	import SessionWorkspaceShell from '../organisms/session-workspace-shell.svelte';
	import type {
		ReadLatestCampaignLogDraftRevisionRemoteResult,
		ReadSessionCorrectedPublicationReadinessRemoteResult,
		ReadSessionPublicationReadinessRemoteResult,
		RemoteCampaignLogDraftRevision,
		RemoteCampaignLogDraftRevisionMetadata,
		RemoteDraftCampaignLog,
		RemotePublishedSessionRecordVersion,
		RemoteSessionCorrectionDraft,
		SaveCampaignLogDraftRevisionRemoteResult
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

	type EvidenceState = 'draft' | 'stale' | 'official' | 'corrected';
	type SessionMode = 'overview' | 'chronicle' | 'evidence' | 'history';

	interface Props {
		scenario?: EvidenceState;
	}

	let { scenario = 'draft' }: Props = $props();
	let activeMode = $state<SessionMode>('chronicle');

	const draft = campaignLogDraft();
	const draftRevision = campaignLogDraftRevision();
	const official = officialRecord();
	const correction = correctionDraft();
	const status = $derived(
		scenario === 'official'
			? 'Official v2'
			: scenario === 'corrected'
				? 'Correction draft active'
				: 'Draft ready for review'
	);
	const tone = $derived(scenario === 'official' ? 'official' : 'draft');

	async function readDraft(): Promise<ReadLatestCampaignLogDraftRevisionRemoteResult> {
		return {
			ok: true,
			draftRevision: scenario === 'corrected' ? correction.draftRevision : draftRevision,
			revisionHistory: [
				scenario === 'corrected'
					? revisionMetadata(correction.draftRevision)
					: revisionMetadata(draftRevision)
			]
		};
	}

	async function saveDraft(): Promise<SaveCampaignLogDraftRevisionRemoteResult> {
		if (scenario === 'stale') {
			return {
				ok: false,
				code: 'STALE_DRAFT_REVISION',
				latestRevision: {
					...revisionMetadata(draftRevision),
					revisionId: 'newer-saved-draft',
					createdAt: '2026-07-17T18:12:00.000Z'
				}
			};
		}

		return {
			ok: true,
			draftRevision,
			revisionHistory: [revisionMetadata(draftRevision)]
		};
	}

	async function readPublication(): Promise<ReadSessionPublicationReadinessRemoteResult> {
		return {
			ok: true,
			readiness: {
				campaignId: 'campaign-evidence',
				sessionId: 'session-evidence',
				latestDraftRevision: revisionMetadata(draftRevision),
				latestOfficialRecord: null,
				nextVersionNumber: 1,
				supportingTranscriptSnapshotReferenceId: 'supporting-evidence-snapshot'
			}
		};
	}

	async function publishRecord() {
		return { ok: true as const, record: official };
	}

	async function readCorrectedPublication(): Promise<ReadSessionCorrectedPublicationReadinessRemoteResult> {
		return {
			ok: true,
			readiness: {
				campaignId: 'campaign-evidence',
				sessionId: 'session-evidence',
				correctionDraft: correction,
				latestOfficialRecord: official,
				nextVersionNumber: 3,
				supportingTranscriptSnapshotReferenceId: 'supporting-correction-snapshot'
			}
		};
	}

	async function publishCorrectedRecord() {
		return {
			ok: true as const,
			record: {
				...official,
				recordId: 'official-record-v3',
				versionNumber: 3,
				title: 'The Lantern Vault · corrected',
				sourceDraftRevisionId: correction.draftRevision.revisionId,
				correctionSource: {
					correctionDraftRevisionId: correction.draftRevision.revisionId,
					sourceOfficialRecord: official
				}
			}
		};
	}

	function revisionMetadata(
		revision: RemoteCampaignLogDraftRevision
	): RemoteCampaignLogDraftRevisionMetadata {
		return {
			campaignId: revision.campaignId,
			sessionId: revision.sessionId,
			revisionId: revision.revisionId,
			origin: revision.origin,
			createdAt: revision.createdAt,
			...(revision.createdBy === undefined ? {} : { createdBy: revision.createdBy })
		};
	}

	function campaignLogDraft(): RemoteDraftCampaignLog {
		return {
			title: 'The Lantern Vault',
			content: 'The party restored the western seal before moonrise.',
			updatedAt: '2026-07-17T17:40:00.000Z',
			schemaVersion: 'campaign_log.v1',
			language: 'en',
			isOfficial: false,
			sections: {
				recap: {
					description:
						'The party entered the Lantern Vault, restored the western seal, and escaped before moonrise.'
				},
				keyEvents: [
					{ description: 'The silver key opened the archive gate.' },
					{ description: 'Mira restored the western seal.' }
				],
				npcsEncountered: [
					{ name: 'Archivist Vale', description: 'Warned the party about the final seal.' }
				],
				locationsVisited: [
					{ name: 'Lantern Vault', description: 'A moonlit archive beneath the old bridge.' }
				],
				questUpdates: [
					{ title: 'The broken seals', description: 'One seal remains somewhere to the north.' }
				],
				lootRewards: [
					{ title: 'Moon-silver compass', description: 'Its needle turns toward the final seal.' }
				],
				characterMoments: [
					{ description: 'Mira chose to protect the archive rather than pursue the thief.' }
				],
				unresolvedQuestions: [{ description: 'Who opened the first seal?' }],
				nextSessionHooks: [{ description: 'Follow the moon-silver compass north.' }]
			},
			uncertainties: [{ description: 'The warning did not reveal who first entered the vault.' }]
		};
	}

	function campaignLogDraftRevision(): RemoteCampaignLogDraftRevision {
		return {
			campaignId: 'campaign-evidence',
			sessionId: 'session-evidence',
			revisionId: 'saved-draft-v1',
			origin: 'member_saved',
			createdAt: '2026-07-17T17:40:00.000Z',
			createdBy: 'table-member',
			campaignLog: draft
		};
	}

	function officialRecord(): RemotePublishedSessionRecordVersion {
		return {
			recordId: 'official-record-v2',
			campaignId: 'campaign-evidence',
			sessionId: 'session-evidence',
			versionNumber: 2,
			title: 'The Lantern Vault',
			body: [
				'Recap\nThe party restored the western seal before moonrise.',
				'Key events\nThe silver key opened the archive gate.\nMira restored the western seal.',
				'NPCs encountered\nArchivist Vale warned the party about the final seal.',
				'Locations visited\nThe Lantern Vault beneath the old bridge.',
				'Quest updates\nOne broken seal remains to the north.',
				'Loot / rewards\nA moon-silver compass points toward the final seal.',
				'Character moments\nMira protected the archive rather than pursue the thief.',
				'Unresolved questions\nWho opened the first seal?',
				'Next-session hooks\nFollow the moon-silver compass north.'
			].join('\n\n'),
			publishedAt: '2026-07-17T17:55:00.000Z',
			publishedBy: 'table-member',
			sourceDraftRevisionId: 'saved-draft-v1',
			supportingTranscriptSnapshotReferenceId: 'supporting-official-snapshot',
			isOfficial: true
		};
	}

	function correctionDraft(): RemoteSessionCorrectionDraft {
		const correctionLog = {
			...draft,
			content: 'The party restored the western seal after moonrise.',
			updatedAt: '2026-07-17T18:05:00.000Z',
			sections: {
				...draft.sections!,
				recap: {
					description:
						'The party entered the Lantern Vault and restored the western seal shortly after moonrise.'
				}
			}
		} satisfies RemoteDraftCampaignLog;

		return {
			status: 'active',
			campaignId: 'campaign-evidence',
			sessionId: 'session-evidence',
			sourceOfficialRecord: official,
			supportingTranscriptSnapshotReferenceId: 'supporting-correction-snapshot',
			draftRevision: {
				campaignId: 'campaign-evidence',
				sessionId: 'session-evidence',
				revisionId: 'correction-draft-v1',
				origin: 'correction_started',
				createdAt: '2026-07-17T18:05:00.000Z',
				createdBy: 'table-member',
				campaignLog: correctionLog
			}
		};
	}
</script>

<div class="min-h-screen bg-background px-4 py-8 text-foreground sm:px-8">
	<div class="mx-auto max-w-6xl">
		<SessionWorkspaceShell
			bind:activeMode
			campaignId="campaign-evidence"
			campaignName="The Moonlit Archive"
			description={scenario === 'corrected'
				? 'The official record remains stable while the correction is reviewed.'
				: scenario === 'official'
					? 'The table-visible record is stable. Start a correction from History to change it.'
					: 'Review the session Chronicle before the table treats it as official.'}
			sessionTitle="The Lantern Vault"
			{status}
			{tone}
		>
			{#snippet overview()}
				<p class="text-sm text-muted-foreground">Overview evidence</p>
			{/snippet}

			{#snippet chronicle()}
				{#if scenario === 'official'}
					<SessionOfficialChronicle publishedRecord={official} />
				{:else if scenario === 'corrected'}
					<div class="space-y-6">
						<CampaignFieldNote>
							<h2 class="text-sm font-semibold">Active correction draft</h2>
							<p class="text-sm leading-6">
								Based on official v2. Published versions remain unchanged until this correction is
								published.
							</p>
						</CampaignFieldNote>
						<SessionDraftCampaignLog
							campaignId="campaign-evidence"
							sessionId="session-evidence"
							campaignLog={correction.draftRevision.campaignLog}
							processingStatus={null}
							hasDraftTranscript={true}
							readCampaignLogDraftRevision={readDraft}
							saveCampaignLogDraftRevision={saveDraft}
							headingId="correction-draft-heading"
							headingTitle="Correction draft"
							initialDraftRevision={correction.draftRevision}
							initialRevisionHistory={[revisionMetadata(correction.draftRevision)]}
							readyDescription="Review or edit the corrected Chronicle sections for the table."
							readyDetail="Based on official v2. The correction remains draft work until published."
							editingRevisionLabel="Editing correction draft"
							editingRevisionDescription="Saving keeps this correction as draft work; it is not official."
							extraBadges={['Based on official v2']}
						/>
						<section class="space-y-4 border-t border-campaign-border pt-5">
							<SessionCorrectedPublicationPanel
								campaignId="campaign-evidence"
								sessionId="session-evidence"
								readSessionCorrectedPublicationReadiness={readCorrectedPublication}
								publishCorrectedSessionRecord={publishCorrectedRecord}
								sourceCorrectionDraftRevisionId={correction.draftRevision.revisionId}
							/>
						</section>
					</div>
				{:else}
					<div class="space-y-6">
						<SessionDraftCampaignLog
							campaignId="campaign-evidence"
							sessionId="session-evidence"
							campaignLog={draft}
							processingStatus={null}
							hasDraftTranscript={true}
							readCampaignLogDraftRevision={readDraft}
							saveCampaignLogDraftRevision={saveDraft}
						/>
						<section class="space-y-4 border-t border-campaign-border pt-5">
							<SessionPublicationPanel
								campaignId="campaign-evidence"
								sessionId="session-evidence"
								readSessionPublicationReadiness={readPublication}
								publishSessionRecord={publishRecord}
							/>
						</section>
					</div>
				{/if}
			{/snippet}

			{#snippet evidence()}
				<p class="text-sm text-muted-foreground">Evidence remains private and folded.</p>
			{/snippet}

			{#snippet history()}
				<p class="text-sm text-muted-foreground">Official versions remain available in History.</p>
			{/snippet}
		</SessionWorkspaceShell>
	</div>
</div>
