<script lang="ts">
	import { AlertTriangle, BadgeCheck, FileClock, LoaderCircle, RotateCcw } from '@lucide/svelte';

	import { campaignMetadataLabelVariants } from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import CampaignAlert from '$lib/components/campaign-record/molecules/campaign-alert.svelte';
	import { AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import SessionDraftCampaignLog from '$lib/components/campaign-record/organisms/session-draft-campaign-log.svelte';
	import { formatCount } from '$lib/i18n/format';
	import type {
		ReadLatestCampaignLogDraftRevisionRemoteResult,
		RemoteCampaignLogDraftRevision,
		ReadSessionCorrectionDraftReadinessRemoteResult,
		RemoteCampaignLogDraftRevisionMetadata,
		RemoteDraftCampaignLog,
		RemoteOfficialPublishedSessionRecordSummary,
		RemoteSessionCorrectionDraft,
		SaveCampaignLogDraftRevisionRemoteResult,
		StartSessionCorrectionDraftRemoteResult
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';
	import * as m from '$lib/paraglide/messages.js';

	type ReadSessionCorrectionDraftReadiness = (input: {
		campaignId: string;
		sessionId: string;
	}) => Promise<ReadSessionCorrectionDraftReadinessRemoteResult>;
	type StartSessionCorrectionDraft = (input: {
		campaignId: string;
		sessionId: string;
		sourcePublishedRecordId: string;
	}) => Promise<StartSessionCorrectionDraftRemoteResult>;
	type ReadCampaignLogDraftRevision = (input: {
		campaignId: string;
		sessionId: string;
	}) => Promise<ReadLatestCampaignLogDraftRevisionRemoteResult>;
	type SaveCampaignLogDraftRevision = (input: {
		campaignId: string;
		sessionId: string;
		baseRevisionId: string;
		campaignLog: RemoteDraftCampaignLog;
	}) => Promise<SaveCampaignLogDraftRevisionRemoteResult>;
	type CorrectionLoadState = 'idle' | 'loading' | 'ready';
	type CorrectionStartState = 'idle' | 'submitting';
	interface CorrectionFeedback {
		tone: 'success' | 'error';
		title: string;
		message: string;
		latestOfficialRecord?: RemoteOfficialPublishedSessionRecordSummary;
	}

	interface Props {
		campaignId: string;
		sessionId: string;
		readSessionCorrectionDraftReadiness: ReadSessionCorrectionDraftReadiness;
		startSessionCorrectionDraft: StartSessionCorrectionDraft;
		readCampaignLogDraftRevision: ReadCampaignLogDraftRevision;
		saveCampaignLogDraftRevision: SaveCampaignLogDraftRevision;
		refreshKey?: string;
		onCorrectionDraftStateChange?: (
			draft: RemoteSessionCorrectionDraft | null
		) => void | Promise<void>;
		onCorrectionDraftSaved?: (
			draftRevision: RemoteCampaignLogDraftRevision
		) => void | Promise<void>;
		headingLevel?: 2 | 3 | 4;
		showEditor?: boolean;
	}

	let {
		campaignId,
		sessionId,
		readSessionCorrectionDraftReadiness,
		startSessionCorrectionDraft,
		readCampaignLogDraftRevision,
		saveCampaignLogDraftRevision,
		refreshKey = '',
		onCorrectionDraftStateChange = undefined,
		onCorrectionDraftSaved = undefined,
		headingLevel = 2,
		showEditor = true
	}: Props = $props();

	let currentLoadKey = $state('');
	let loadState: CorrectionLoadState = $state('idle');
	let readinessResult = $state<ReadSessionCorrectionDraftReadinessRemoteResult | null>(null);
	let activeCorrectionDraft = $state<RemoteSessionCorrectionDraft | null>(null);
	let confirmationOpen = $state(false);
	let startState: CorrectionStartState = $state('idle');
	let feedback = $state<CorrectionFeedback | null>(null);

	const loadKey = $derived(`${campaignId}:${sessionId}:${refreshKey}`);
	const latestOfficialRecord = $derived(
		readinessResult !== null && readinessResult.ok
			? readinessResult.readiness.latestOfficialRecord
			: null
	);
	const sourceConflictLatestOfficialRecord = $derived(feedback?.latestOfficialRecord ?? null);
	const hasSourceConflict = $derived(sourceConflictLatestOfficialRecord !== null);

	$effect(() => {
		if (currentLoadKey === loadKey) {
			return;
		}

		currentLoadKey = loadKey;
		void loadCorrectionReadiness(loadKey);
	});

	async function loadCorrectionReadiness(expectedLoadKey = loadKey) {
		loadState = 'loading';
		confirmationOpen = false;
		startState = 'idle';
		feedback = feedback?.tone === 'success' ? feedback : null;

		const result = await readSessionCorrectionDraftReadiness({ campaignId, sessionId });
		if (currentLoadKey !== expectedLoadKey) {
			return;
		}

		readinessResult = result;
		loadState = 'ready';
		const draft = result.ok ? (result.readiness.correctionDraft ?? null) : null;
		activeCorrectionDraft = draft;
		await onCorrectionDraftStateChange?.(draft);
	}

	async function confirmStartCorrectionDraft() {
		if (latestOfficialRecord === null || startState === 'submitting') {
			return;
		}

		startState = 'submitting';
		feedback = null;
		const result = await startSessionCorrectionDraft({
			campaignId,
			sessionId,
			sourcePublishedRecordId: latestOfficialRecord.recordId
		});
		startState = 'idle';

		if (result.ok) {
			confirmationOpen = false;
			activeCorrectionDraft = result.correctionDraft;
			feedback = {
				tone: 'success',
				title:
					result.status === 'started' ? m.correction_started_title() : m.correction_active_title(),
				message:
					result.status === 'started'
						? m.correction_started_message({
								version: formatCount(result.correctionDraft.sourceOfficialRecord.versionNumber)
							})
						: m.correction_resumed_message({
								version: formatCount(result.correctionDraft.sourceOfficialRecord.versionNumber)
							})
			};
			await onCorrectionDraftStateChange?.(result.correctionDraft);
			return;
		}

		if (result.code === 'SOURCE_PUBLISHED_RECORD_CHANGED') {
			confirmationOpen = false;
			activeCorrectionDraft = null;
			feedback = {
				tone: 'error',
				title: m.correction_latest_changed(),
				message: m.correction_refresh_from({
					version: formatCount(result.latestOfficialRecord.versionNumber)
				}),
				latestOfficialRecord: result.latestOfficialRecord
			};
			await onCorrectionDraftStateChange?.(null);
			return;
		}

		feedback = {
			tone: 'error',
			title: m.correction_unavailable(),
			message: correctionStartFailureMessage(result)
		};
	}

	async function handleCorrectionDraftRevisionSaved(draftRevision: RemoteCampaignLogDraftRevision) {
		if (activeCorrectionDraft !== null) {
			const updatedCorrectionDraft: RemoteSessionCorrectionDraft = {
				...activeCorrectionDraft,
				status: 'active',
				draftRevision
			};
			activeCorrectionDraft = updatedCorrectionDraft;
			await onCorrectionDraftStateChange?.(updatedCorrectionDraft);
		}

		await onCorrectionDraftSaved?.(draftRevision);
	}

	function correctionUnavailableMessage(
		result: Exclude<ReadSessionCorrectionDraftReadinessRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return m.correction_members_only();
			case 'INVALID_INPUT':
				return m.correction_context_invalid();
			case 'SESSION_NOT_FOUND':
				return m.correction_session_missing();
			case 'NO_PUBLISHED_SESSION_RECORD':
				return m.correction_official_required();
			case 'SOURCE_SNAPSHOT_UNAVAILABLE':
				return m.correction_snapshot_missing();
		}
	}

	function correctionStartFailureMessage(
		result: Exclude<StartSessionCorrectionDraftRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return m.correction_members_only();
			case 'INVALID_INPUT':
				return m.correction_source_invalid();
			case 'SESSION_NOT_FOUND':
				return m.correction_session_missing();
			case 'NO_PUBLISHED_SESSION_RECORD':
				return m.correction_official_required();
			case 'SOURCE_SNAPSHOT_UNAVAILABLE':
				return m.correction_snapshot_missing();
			case 'SOURCE_PUBLISHED_RECORD_CHANGED':
				return m.correction_refresh_latest();
		}
	}

	function revisionHistory(
		draft: RemoteSessionCorrectionDraft
	): RemoteCampaignLogDraftRevisionMetadata[] {
		return [
			{
				campaignId: draft.draftRevision.campaignId,
				sessionId: draft.draftRevision.sessionId,
				revisionId: draft.draftRevision.revisionId,
				origin: draft.draftRevision.origin,
				createdAt: draft.draftRevision.createdAt,
				...(draft.draftRevision.createdBy === undefined
					? {}
					: { createdBy: draft.draftRevision.createdBy })
			}
		];
	}
</script>

{#if activeCorrectionDraft !== null}
	<div class="space-y-4">
		<section
			aria-labelledby="active-correction-context-heading"
			class="border-y border-campaign-border py-3"
		>
			<div class="flex items-start gap-2 text-campaign-state-draft-content">
				<FileClock class="mt-1 size-4 shrink-0" aria-hidden="true" />
				<div class="min-w-0 space-y-1">
					<div
						id="active-correction-context-heading"
						class="text-sm leading-6 font-semibold"
						role="heading"
						aria-level={headingLevel}
					>
						{activeCorrectionDraft.status === 'active'
							? m.correction_active()
							: m.correction_started()}
					</div>
					<p class="text-sm leading-6 text-foreground">
						{m.correction_based_unchanged({
							version: formatCount(activeCorrectionDraft.sourceOfficialRecord.versionNumber)
						})}
					</p>
					<p class="text-sm leading-6 text-muted-foreground">
						{m.correction_transcript_available()}
					</p>
					{#if feedback?.tone === 'success'}
						<p role="status" class="text-sm leading-6 text-campaign-state-official-content">
							{feedback.message}
						</p>
					{/if}
				</div>
			</div>
		</section>

		{#if showEditor}
			<SessionDraftCampaignLog
				{campaignId}
				{sessionId}
				campaignLog={activeCorrectionDraft.draftRevision.campaignLog}
				processingStatus={null}
				hasDraftTranscript={true}
				{readCampaignLogDraftRevision}
				{saveCampaignLogDraftRevision}
				onCampaignLogDraftRevisionSaved={handleCorrectionDraftRevisionSaved}
				{headingLevel}
				headingId="correction-draft-heading"
				headingTitle={m.correction_draft_heading()}
				initialDraftRevision={activeCorrectionDraft.draftRevision}
				initialRevisionHistory={revisionHistory(activeCorrectionDraft)}
				readyDescription={m.correction_edit_description()}
				readyDetail={m.correction_not_official_detail({
					version: formatCount(activeCorrectionDraft.sourceOfficialRecord.versionNumber)
				})}
				editingRevisionLabel={m.correction_editing()}
				editingRevisionDescription={m.correction_editing_description()}
				extraBadges={[
					m.correction_based_short({
						version: formatCount(activeCorrectionDraft.sourceOfficialRecord.versionNumber)
					})
				]}
			/>
		{/if}
	</div>
{:else}
	<section
		aria-labelledby="session-correction-draft-heading"
		class="border-t border-campaign-border pt-4"
	>
		<header class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
			<div class="min-w-0">
				<p class={campaignMetadataLabelVariants({ class: 'text-muted-foreground' })}>
					{m.correction_workflow()}
				</p>
				<div
					id="session-correction-draft-heading"
					class="mt-1 flex items-center gap-2 text-base leading-6 font-semibold text-foreground"
					role="heading"
					aria-level={headingLevel}
				>
					<FileClock class="size-4 shrink-0 text-campaign-state-draft-content" aria-hidden="true" />
					{#if readinessResult !== null && !readinessResult.ok}
						{m.correction_unavailable()}
					{:else}
						{m.correction_start()}
					{/if}
				</div>
			</div>
			<div class="shrink-0 text-sm leading-6 font-semibold">
				{#if latestOfficialRecord !== null}
					<span class="text-campaign-state-official-content">
						{m.correction_based_short({ version: formatCount(latestOfficialRecord.versionNumber) })}
					</span>
				{:else if loadState === 'loading'}
					<span class="text-campaign-state-processing-content">{m.correction_loading()}</span>
				{:else}
					<span class="text-campaign-state-draft-content">{m.chronicle_unavailable()}</span>
				{/if}
			</div>
		</header>

		<div class="mt-3 space-y-4 border-t border-campaign-border pt-3">
			{#if loadState === 'loading'}
				<p role="status" class="flex gap-2 text-sm leading-6 text-muted-foreground">
					<LoaderCircle
						class="mt-1 size-4 shrink-0 animate-spin motion-reduce:animate-none"
						aria-hidden="true"
					/>
					<span>{m.correction_loading_status()}</span>
				</p>
			{:else if latestOfficialRecord !== null}
				{#if hasSourceConflict}
					<div class="space-y-2 text-sm leading-6">
						<p>{m.correction_stale()}</p>
						<p class="text-muted-foreground">
							{m.correction_refresh_current()}
						</p>
					</div>
				{:else}
					<div class="space-y-2 text-sm leading-6">
						<p>
							{m.correction_start_description({
								version: formatCount(latestOfficialRecord.versionNumber)
							})}
						</p>
						<p class="text-muted-foreground">
							{m.correction_official_unchanged({
								version: formatCount(latestOfficialRecord.versionNumber)
							})}
						</p>
						<p class="text-muted-foreground">{m.correction_older_unchanged()}</p>
						<p class="text-muted-foreground">
							{m.correction_transcript_context()}
						</p>
					</div>
				{/if}

				{#if feedback !== null}
					<CampaignAlert
						role={feedback.tone === 'success' ? 'status' : 'alert'}
						tone={feedback.tone === 'success' ? 'official' : 'blocked'}
						class="rounded-sm"
					>
						{#if feedback.tone === 'success'}
							<BadgeCheck class="size-4" aria-hidden="true" />
						{:else}
							<AlertTriangle class="size-4" aria-hidden="true" />
						{/if}
						<AlertTitle role="heading" aria-level={headingLevel + 1}>
							{feedback.title}
						</AlertTitle>
						<AlertDescription class="space-y-2">
							<p>{feedback.message}</p>
							{#if feedback.latestOfficialRecord !== undefined}
								<p>
									{m.publication_latest_official({
										version: formatCount(feedback.latestOfficialRecord.versionNumber)
									})}
								</p>
							{/if}
						</AlertDescription>
					</CampaignAlert>
				{/if}

				{#if confirmationOpen && !hasSourceConflict}
					<CampaignAlert tone="processing" class="rounded-sm">
						<FileClock class="size-4" aria-hidden="true" />
						<AlertTitle role="heading" aria-level={headingLevel + 1}>
							{m.correction_confirm_heading({
								version: formatCount(latestOfficialRecord.versionNumber)
							})}
						</AlertTitle>
						<AlertDescription class="space-y-3">
							<p>
								{m.correction_confirm_description({
									version: formatCount(latestOfficialRecord.versionNumber)
								})}
							</p>
							<ul class="list-disc space-y-1 pl-5">
								<li>
									{m.correction_official_unchanged({
										version: formatCount(latestOfficialRecord.versionNumber)
									})}
								</li>
								<li>{m.correction_not_official()}</li>
								<li>{m.correction_support_unchanged()}</li>
							</ul>
							<div class="flex flex-col gap-2 sm:flex-row">
								<Button
									type="button"
									disabled={startState === 'submitting'}
									onclick={() => void confirmStartCorrectionDraft()}
								>
									{#if startState === 'submitting'}
										<LoaderCircle data-icon="inline-start" class="size-4" aria-hidden="true" />
									{:else}
										<BadgeCheck data-icon="inline-start" class="size-4" aria-hidden="true" />
									{/if}
									<span>
										{m.correction_start_from({
											version: formatCount(latestOfficialRecord.versionNumber)
										})}
									</span>
								</Button>
								<Button
									type="button"
									variant="outline"
									disabled={startState === 'submitting'}
									onclick={() => (confirmationOpen = false)}
								>
									{m.common_cancel()}
								</Button>
							</div>
						</AlertDescription>
					</CampaignAlert>
				{:else}
					<div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
						{#if !hasSourceConflict}
							<Button
								type="button"
								disabled={startState === 'submitting'}
								onclick={() => (confirmationOpen = true)}
							>
								<FileClock data-icon="inline-start" class="size-4" aria-hidden="true" />
								<span>{m.correction_start()}</span>
							</Button>
						{/if}
						<Button
							type="button"
							variant="outline"
							disabled={startState === 'submitting'}
							onclick={() => void loadCorrectionReadiness()}
						>
							<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
							<span>{m.correction_refresh()}</span>
						</Button>
					</div>
				{/if}
			{:else if readinessResult !== null && !readinessResult.ok}
				<CampaignAlert role="status" tone="draft" class="rounded-sm">
					<AlertTriangle class="size-4" aria-hidden="true" />
					<AlertTitle role="heading" aria-level={headingLevel + 1}>
						{m.correction_cannot_start()}
					</AlertTitle>
					<AlertDescription>{correctionUnavailableMessage(readinessResult)}</AlertDescription>
				</CampaignAlert>
			{/if}
		</div>
	</section>
{/if}
