<script lang="ts">
	import { AlertTriangle, BadgeCheck, FileClock, LoaderCircle, RotateCcw } from '@lucide/svelte';

	import CampaignAlert from '$lib/components/campaign-record/molecules/campaign-alert.svelte';
	import CampaignStatusActionSummary from '$lib/components/campaign-record/molecules/campaign-status-action-summary.svelte';
	import { AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import { formatCount } from '$lib/i18n/format';
	import type {
		PublishCorrectedSessionRecordRemoteResult,
		ReadSessionCorrectedPublicationReadinessRemoteResult,
		RemoteCampaignLogDraftRevisionMetadata,
		RemoteCorrectedPublishedSessionRecordVersion,
		RemoteOfficialPublishedSessionRecordSummary,
		RemoteSessionCorrectedPublicationReadiness
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';
	import * as m from '$lib/paraglide/messages.js';

	type ReadSessionCorrectedPublicationReadiness = (input: {
		campaignId: string;
		sessionId: string;
	}) => Promise<ReadSessionCorrectedPublicationReadinessRemoteResult>;
	type PublishCorrectedSessionRecord = (input: {
		campaignId: string;
		sessionId: string;
		sourceCorrectionDraftRevisionId: string;
		sourcePublishedRecordId: string;
	}) => Promise<PublishCorrectedSessionRecordRemoteResult>;
	type CorrectedPublicationLoadState = 'idle' | 'loading' | 'ready';
	type PublishState = 'idle' | 'submitting';
	type CorrectedPublicationFeedback =
		| {
				tone: 'success';
				title: string;
				message: string;
		  }
		| {
				tone: 'error';
				title: string;
				message: string;
				latestCorrectionDraftRevision?: RemoteCampaignLogDraftRevisionMetadata;
				latestOfficialRecord?: RemoteOfficialPublishedSessionRecordSummary;
		  };

	interface Props {
		campaignId: string;
		sessionId: string;
		readSessionCorrectedPublicationReadiness: ReadSessionCorrectedPublicationReadiness;
		publishCorrectedSessionRecord: PublishCorrectedSessionRecord;
		sourceCorrectionDraftRevisionId?: string;
		refreshKey?: string;
		onCorrectedPublished?: (
			record: RemoteCorrectedPublishedSessionRecordVersion
		) => void | Promise<void>;
		headingLevel?: 2 | 3 | 4;
	}

	let {
		campaignId,
		sessionId,
		readSessionCorrectedPublicationReadiness,
		publishCorrectedSessionRecord,
		sourceCorrectionDraftRevisionId = undefined,
		refreshKey = '',
		onCorrectedPublished = undefined,
		headingLevel = 2
	}: Props = $props();

	let currentLoadKey = $state('');
	let loadState = $state<CorrectedPublicationLoadState>('idle');
	let readinessResult = $state<ReadSessionCorrectedPublicationReadinessRemoteResult | null>(null);
	let confirmationOpen = $state(false);
	let publishState = $state<PublishState>('idle');
	let feedback = $state<CorrectedPublicationFeedback | null>(null);

	const loadKey = $derived(`${campaignId}:${sessionId}:${refreshKey}`);
	const readiness = $derived(correctedPublicationReadiness(readinessResult));
	const activeSourceCorrectionDraftRevisionId = $derived(
		readiness === null
			? null
			: (sourceCorrectionDraftRevisionId ?? readiness.correctionDraft.draftRevision.revisionId)
	);

	$effect(() => {
		if (currentLoadKey === loadKey) {
			return;
		}

		currentLoadKey = loadKey;
		void loadCorrectedPublicationReadiness(loadKey);
	});

	async function loadCorrectedPublicationReadiness(expectedLoadKey = loadKey) {
		loadState = 'loading';
		confirmationOpen = false;
		publishState = 'idle';
		feedback = feedback?.tone === 'success' ? feedback : null;

		const result = await readSessionCorrectedPublicationReadiness({ campaignId, sessionId });
		if (currentLoadKey !== expectedLoadKey) {
			return;
		}

		readinessResult = result;
		loadState = 'ready';
	}

	function correctedPublicationReadiness(
		result: ReadSessionCorrectedPublicationReadinessRemoteResult | null
	): RemoteSessionCorrectedPublicationReadiness | null {
		return result !== null && result.ok ? result.readiness : null;
	}

	async function confirmCorrectedPublication() {
		if (
			readiness === null ||
			activeSourceCorrectionDraftRevisionId === null ||
			publishState === 'submitting'
		) {
			return;
		}

		publishState = 'submitting';
		feedback = null;
		const result = await publishCorrectedSessionRecord({
			campaignId,
			sessionId,
			sourceCorrectionDraftRevisionId: activeSourceCorrectionDraftRevisionId,
			sourcePublishedRecordId: readiness.latestOfficialRecord.recordId
		});
		publishState = 'idle';

		if (result.ok) {
			confirmationOpen = false;
			feedback = {
				tone: 'success',
				title: m.corrected_publication_success_title({
					version: formatCount(result.record.versionNumber)
				}),
				message: m.corrected_publication_success_message()
			};
			await onCorrectedPublished?.(result.record);
			return;
		}

		if (result.code === 'SOURCE_CORRECTION_DRAFT_CHANGED') {
			confirmationOpen = false;
			feedback = {
				tone: 'error',
				title: m.corrected_publication_draft_changed(),
				message: m.corrected_publication_refresh_before(),
				latestCorrectionDraftRevision: result.latestCorrectionDraftRevision
			};
			return;
		}

		if (result.code === 'SOURCE_PUBLISHED_RECORD_CHANGED') {
			confirmationOpen = false;
			feedback = {
				tone: 'error',
				title: m.corrected_publication_latest_changed(),
				message: m.corrected_publication_refresh_before(),
				latestOfficialRecord: result.latestOfficialRecord
			};
			return;
		}

		feedback = {
			tone: 'error',
			title: m.corrected_publication_unavailable(),
			message: publishFailureMessage(result)
		};
	}

	function unavailableMessage(
		result: Exclude<ReadSessionCorrectedPublicationReadinessRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return m.corrected_publication_members_only();
			case 'INVALID_INPUT':
				return m.corrected_publication_context_invalid();
			case 'SESSION_NOT_FOUND':
				return m.publication_session_missing();
			case 'NO_ACTIVE_CORRECTION_DRAFT':
				return m.corrected_publication_draft_required();
			case 'SOURCE_SNAPSHOT_UNAVAILABLE':
				return m.corrected_publication_snapshot_required();
		}
	}

	function publishFailureMessage(
		result: Exclude<PublishCorrectedSessionRecordRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return m.corrected_publication_members_only();
			case 'INVALID_INPUT':
				return m.corrected_publication_source_invalid();
			case 'SESSION_NOT_FOUND':
				return m.publication_session_missing();
			case 'NO_ACTIVE_CORRECTION_DRAFT':
				return m.corrected_publication_draft_required();
			case 'SOURCE_SNAPSHOT_UNAVAILABLE':
				return m.corrected_publication_snapshot_required();
			case 'SOURCE_CORRECTION_DRAFT_CHANGED':
				return m.corrected_publication_refresh_before();
			case 'SOURCE_PUBLISHED_RECORD_CHANGED':
				return m.corrected_publication_refresh_before();
		}
	}

	function revisionSummary(revision: RemoteCampaignLogDraftRevisionMetadata): string {
		return revision.origin === 'correction_started'
			? m.corrected_publication_refreshed_draft()
			: m.corrected_publication_newer_draft();
	}
</script>

<CampaignStatusActionSummary
	eyebrow={m.corrected_publication_eyebrow()}
	heading={m.corrected_publication_heading()}
	headingId="session-corrected-publication-heading"
	{headingLevel}
>
	{#snippet icon()}
		<BadgeCheck class="size-4 shrink-0 text-campaign-state-official-content" aria-hidden="true" />
	{/snippet}

	{#snippet summary()}
		{#if feedback?.tone === 'success'}
			<p class="font-semibold text-campaign-state-official-content">{m.publication_updated()}</p>
			<p class="text-campaign-content-muted">{m.publication_available_history()}</p>
		{:else if readiness !== null}
			<p class="font-semibold text-campaign-state-official-content">
				{m.publication_create_version({ version: formatCount(readiness.nextVersionNumber) })}
			</p>
			<p class="text-campaign-content-muted">
				{m.corrected_publication_based({
					version: formatCount(readiness.latestOfficialRecord.versionNumber)
				})}
			</p>
		{:else if loadState === 'loading'}
			<p class="text-campaign-state-processing-content">{m.corrected_publication_loading()}</p>
		{:else}
			<p class="font-semibold text-campaign-accent-content">{m.chronicle_unavailable()}</p>
		{/if}
	{/snippet}

	{#if feedback?.tone === 'success'}
		<CampaignAlert role="status" tone="official">
			<BadgeCheck class="size-4" aria-hidden="true" />
			<AlertTitle role="heading" aria-level={headingLevel + 1}>
				{feedback.title}
			</AlertTitle>
			<AlertDescription class="space-y-2">
				<p>{feedback.message}</p>
				<p>{m.publication_older_remain()}</p>
			</AlertDescription>
		</CampaignAlert>
	{:else if loadState === 'loading'}
		<p role="status" class="flex gap-2 text-sm leading-6 text-muted-foreground">
			<LoaderCircle
				class="mt-1 size-4 shrink-0 animate-spin motion-reduce:animate-none"
				aria-hidden="true"
			/>
			<span>{m.corrected_publication_loading_status()}</span>
		</p>
	{:else if readiness !== null}
		<div class="max-w-record space-y-2 text-sm leading-6">
			<p class="font-medium">
				{m.corrected_publication_description()}
			</p>
			<ul
				class="divide-y divide-campaign-border border-y border-campaign-border text-muted-foreground"
			>
				{#if activeSourceCorrectionDraftRevisionId !== null}
					<li class="py-2">{m.corrected_publication_draft_selected()}</li>
				{/if}
				<li class="py-2">
					{m.corrected_publication_based_unchanged({
						version: formatCount(readiness.latestOfficialRecord.versionNumber)
					})}
				</li>
				<li class="py-2">
					{m.corrected_publication_transcript_preserved()}
				</li>
				<li class="py-2">{m.publication_audio_excluded()}</li>
				<li class="py-2">
					{m.corrected_publication_unsaved_excluded()}
				</li>
			</ul>
		</div>

		{#if feedback?.tone === 'error'}
			<CampaignAlert role="alert" tone="draft">
				<AlertTriangle class="size-4" aria-hidden="true" />
				<AlertTitle role="heading" aria-level={headingLevel + 1}>
					{feedback.title}
				</AlertTitle>
				<AlertDescription class="space-y-2">
					<p>{feedback.message}</p>
					{#if feedback.latestCorrectionDraftRevision !== undefined}
						<p class="break-words">{revisionSummary(feedback.latestCorrectionDraftRevision)}</p>
					{/if}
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

		{#if confirmationOpen}
			<CampaignAlert tone="official">
				<FileClock class="size-4" aria-hidden="true" />
				<AlertTitle role="heading" aria-level={headingLevel + 1}>
					{m.corrected_publication_confirm_heading()}
				</AlertTitle>
				<AlertDescription class="space-y-3">
					<p>
						{m.corrected_publication_confirm_description({
							version: formatCount(readiness.nextVersionNumber)
						})}
					</p>
					<ul class="list-disc space-y-1 pl-5">
						<li>
							{m.corrected_publication_versions_remain({
								version: formatCount(readiness.latestOfficialRecord.versionNumber)
							})}
						</li>
						<li>
							{m.corrected_publication_support_preserved()}
						</li>
						<li>{m.publication_audio_excluded()}</li>
						<li>
							{m.corrected_publication_unsaved_excluded()}
						</li>
					</ul>
					<div class="flex flex-col gap-2 sm:flex-row">
						<Button
							type="button"
							disabled={publishState === 'submitting'}
							onclick={() => void confirmCorrectedPublication()}
						>
							{#if publishState === 'submitting'}
								<LoaderCircle data-icon="inline-start" class="size-4" aria-hidden="true" />
							{:else}
								<BadgeCheck data-icon="inline-start" class="size-4" aria-hidden="true" />
							{/if}
							<span>
								{m.corrected_publication_publish_version({
									version: formatCount(readiness.nextVersionNumber)
								})}
							</span>
						</Button>
						<Button
							type="button"
							variant="outline"
							disabled={publishState === 'submitting'}
							onclick={() => (confirmationOpen = false)}
						>
							{m.common_cancel()}
						</Button>
					</div>
				</AlertDescription>
			</CampaignAlert>
		{:else}
			<div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
				<Button
					type="button"
					disabled={publishState === 'submitting'}
					onclick={() => (confirmationOpen = true)}
				>
					<BadgeCheck data-icon="inline-start" class="size-4" aria-hidden="true" />
					<span>{m.corrected_publication_publish()}</span>
				</Button>
				<Button
					type="button"
					variant="outline"
					disabled={publishState === 'submitting'}
					onclick={() => void loadCorrectedPublicationReadiness()}
				>
					<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
					<span>{m.corrected_publication_refresh()}</span>
				</Button>
			</div>
		{/if}
	{:else if readinessResult !== null && !readinessResult.ok}
		<CampaignAlert role="status" tone="draft">
			<AlertTriangle class="size-4" aria-hidden="true" />
			<AlertTitle role="heading" aria-level={headingLevel + 1}>
				{m.corrected_publication_unavailable()}
			</AlertTitle>
			<AlertDescription>{unavailableMessage(readinessResult)}</AlertDescription>
		</CampaignAlert>
	{/if}
</CampaignStatusActionSummary>
