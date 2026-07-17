<script lang="ts">
	import { AlertTriangle, BadgeCheck, FileClock, LoaderCircle, RotateCcw } from '@lucide/svelte';

	import {
		campaignMetadataLabelVariants,
		campaignStateSurfaceVariants
	} from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import { Alert, AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import SessionDraftCampaignLog from '$lib/components/campaign-record/session-draft-campaign-log.svelte';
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
				title: `Correction draft ${result.status === 'started' ? 'started' : 'active'}.`,
				message: `Correction draft ${result.status === 'started' ? 'started' : 'resumed'} from official v${result.correctionDraft.sourceOfficialRecord.versionNumber}.`
			};
			await onCorrectionDraftStateChange?.(result.correctionDraft);
			return;
		}

		if (result.code === 'SOURCE_PUBLISHED_RECORD_CHANGED') {
			confirmationOpen = false;
			activeCorrectionDraft = null;
			feedback = {
				tone: 'error',
				title: 'Latest official version changed.',
				message: `Refresh before starting from official v${result.latestOfficialRecord.versionNumber}.`,
				latestOfficialRecord: result.latestOfficialRecord
			};
			await onCorrectionDraftStateChange?.(null);
			return;
		}

		feedback = {
			tone: 'error',
			title: 'Correction unavailable',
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
				return 'Correction drafts are only available to campaign members.';
			case 'INVALID_INPUT':
				return 'Correction context could not be loaded for this session.';
			case 'SESSION_NOT_FOUND':
				return 'This session is no longer available.';
			case 'NO_PUBLISHED_SESSION_RECORD':
				return 'An official session record is required before a correction draft can be started.';
			case 'SOURCE_SNAPSHOT_UNAVAILABLE':
				return 'The latest official record is missing the campaign log or transcript context needed for correction.';
		}
	}

	function correctionStartFailureMessage(
		result: Exclude<StartSessionCorrectionDraftRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return 'Correction drafts are only available to campaign members.';
			case 'INVALID_INPUT':
				return 'Correction could not confirm the latest official source.';
			case 'SESSION_NOT_FOUND':
				return 'This session is no longer available.';
			case 'NO_PUBLISHED_SESSION_RECORD':
				return 'An official session record is required before a correction draft can be started.';
			case 'SOURCE_SNAPSHOT_UNAVAILABLE':
				return 'The latest official record is missing the campaign log or transcript context needed for correction.';
			case 'SOURCE_PUBLISHED_RECORD_CHANGED':
				return 'Refresh before starting from the latest official version.';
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
							? 'Active correction draft'
							: 'Correction draft started'}
					</div>
					<p class="text-sm leading-6 text-foreground">
						Based on official v{activeCorrectionDraft.sourceOfficialRecord.versionNumber}. Published
						versions remain unchanged.
					</p>
					<p class="text-sm leading-6 text-muted-foreground">
						Transcript evidence remains available for this correction draft.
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
				headingTitle="Correction draft"
				initialDraftRevision={activeCorrectionDraft.draftRevision}
				initialRevisionHistory={revisionHistory(activeCorrectionDraft)}
				readyDescription="Edit the copied campaign-log sections and save correction draft work for the table."
				readyDetail={`Based on official v${activeCorrectionDraft.sourceOfficialRecord.versionNumber}. The correction draft is not official until published later.`}
				editingRevisionLabel="Editing correction draft"
				editingRevisionDescription="Saving keeps this correction as draft work; it is not official."
				extraBadges={[
					`Based on official v${activeCorrectionDraft.sourceOfficialRecord.versionNumber}`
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
					Correction workflow
				</p>
				<div
					id="session-correction-draft-heading"
					class="mt-1 flex items-center gap-2 text-base leading-6 font-semibold text-foreground"
					role="heading"
					aria-level={headingLevel}
				>
					<FileClock class="size-4 shrink-0 text-campaign-state-draft-content" aria-hidden="true" />
					{#if readinessResult !== null && !readinessResult.ok}
						Correction unavailable
					{:else}
						Start correction draft
					{/if}
				</div>
			</div>
			<div class="shrink-0 text-sm leading-6 font-semibold">
				{#if latestOfficialRecord !== null}
					<span class="text-campaign-state-official-content">
						Based on official v{latestOfficialRecord.versionNumber}
					</span>
				{:else if loadState === 'loading'}
					<span class="text-campaign-state-processing-content">Loading correction context</span>
				{:else}
					<span class="text-campaign-state-draft-content">Unavailable</span>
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
					<span>Loading correction context...</span>
				</p>
			{:else if latestOfficialRecord !== null}
				{#if hasSourceConflict}
					<div class="space-y-2 text-sm leading-6">
						<p>Correction context is stale.</p>
						<p class="text-muted-foreground">
							Refresh before starting from the current latest official version.
						</p>
					</div>
				{:else}
					<div class="space-y-2 text-sm leading-6">
						<p>
							Start an editable correction draft copied from official version
							{latestOfficialRecord.versionNumber}.
						</p>
						<p class="text-muted-foreground">
							Official v{latestOfficialRecord.versionNumber} remains unchanged.
						</p>
						<p class="text-muted-foreground">Older official versions remain unchanged.</p>
						<p class="text-muted-foreground">
							Transcript evidence remains available for correction context.
						</p>
					</div>
				{/if}

				{#if feedback !== null}
					<Alert
						role={feedback.tone === 'success' ? 'status' : 'alert'}
						class={campaignStateSurfaceVariants({
							tone: feedback.tone === 'success' ? 'official' : 'blocked',
							class: 'rounded-sm'
						})}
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
								<p>Latest official v{feedback.latestOfficialRecord.versionNumber}</p>
							{/if}
						</AlertDescription>
					</Alert>
				{/if}

				{#if confirmationOpen && !hasSourceConflict}
					<Alert class={campaignStateSurfaceVariants({ tone: 'processing', class: 'rounded-sm' })}>
						<FileClock class="size-4" aria-hidden="true" />
						<AlertTitle role="heading" aria-level={headingLevel + 1}>
							Start correction draft from official v{latestOfficialRecord.versionNumber}?
						</AlertTitle>
						<AlertDescription class="space-y-3">
							<p>
								This creates an editable correction draft from official version
								{latestOfficialRecord.versionNumber}.
							</p>
							<ul class="list-disc space-y-1 pl-5">
								<li>Official v{latestOfficialRecord.versionNumber} remains unchanged.</li>
								<li>The correction draft is not official until published later.</li>
								<li>Supporting transcript context remains available without mutation.</li>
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
									<span>Start correction draft from v{latestOfficialRecord.versionNumber}</span>
								</Button>
								<Button
									type="button"
									variant="outline"
									disabled={startState === 'submitting'}
									onclick={() => (confirmationOpen = false)}
								>
									Cancel
								</Button>
							</div>
						</AlertDescription>
					</Alert>
				{:else}
					<div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
						{#if !hasSourceConflict}
							<Button
								type="button"
								disabled={startState === 'submitting'}
								onclick={() => (confirmationOpen = true)}
							>
								<FileClock data-icon="inline-start" class="size-4" aria-hidden="true" />
								<span>Start correction draft</span>
							</Button>
						{/if}
						<Button
							type="button"
							variant="outline"
							disabled={startState === 'submitting'}
							onclick={() => void loadCorrectionReadiness()}
						>
							<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
							<span>Refresh correction context</span>
						</Button>
					</div>
				{/if}
			{:else if readinessResult !== null && !readinessResult.ok}
				<Alert
					role="status"
					class={campaignStateSurfaceVariants({ tone: 'draft', class: 'rounded-sm' })}
				>
					<AlertTriangle class="size-4" aria-hidden="true" />
					<AlertTitle role="heading" aria-level={headingLevel + 1}>
						Correction cannot start
					</AlertTitle>
					<AlertDescription>{correctionUnavailableMessage(readinessResult)}</AlertDescription>
				</Alert>
			{/if}
		</div>
	</section>
{/if}
