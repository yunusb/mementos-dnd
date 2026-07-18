<script lang="ts">
	import { AlertTriangle, BadgeCheck, FileClock, LoaderCircle, RotateCcw } from '@lucide/svelte';

	import CampaignAlert from '$lib/components/campaign-record/molecules/campaign-alert.svelte';
	import CampaignStatusActionSummary from '$lib/components/campaign-record/molecules/campaign-status-action-summary.svelte';
	import { AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import { formatCount } from '$lib/i18n/format';
	import type {
		PublishSessionRecordRemoteResult,
		ReadSessionPublicationReadinessRemoteResult,
		RemoteCampaignLogDraftRevisionMetadata,
		RemotePublishedSessionRecordVersion,
		RemoteSessionPublicationReadiness
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';
	import * as m from '$lib/paraglide/messages.js';

	type ReadSessionPublicationReadiness = (input: {
		campaignId: string;
		sessionId: string;
	}) => Promise<ReadSessionPublicationReadinessRemoteResult>;
	type PublishSessionRecord = (input: {
		campaignId: string;
		sessionId: string;
		sourceDraftRevisionId: string;
	}) => Promise<PublishSessionRecordRemoteResult>;
	type PublicationLoadState = 'idle' | 'loading' | 'ready';
	type PublishState = 'idle' | 'submitting';
	type PublicationFeedback =
		| {
				tone: 'success';
				title: string;
				message: string;
		  }
		| {
				tone: 'error';
				title: string;
				message: string;
				latestDraftRevision?: RemoteCampaignLogDraftRevisionMetadata;
		  };

	interface Props {
		campaignId: string;
		sessionId: string;
		readSessionPublicationReadiness: ReadSessionPublicationReadiness;
		publishSessionRecord: PublishSessionRecord;
		refreshKey?: string;
		onPublished?: (record: RemotePublishedSessionRecordVersion) => void | Promise<void>;
		headingLevel?: 2 | 3 | 4;
	}

	let {
		campaignId,
		sessionId,
		readSessionPublicationReadiness,
		publishSessionRecord,
		refreshKey = '',
		onPublished = undefined,
		headingLevel = 2
	}: Props = $props();

	let currentLoadKey = $state('');
	let loadState = $state<PublicationLoadState>('idle');
	let readinessResult = $state<ReadSessionPublicationReadinessRemoteResult | null>(null);
	let confirmationOpen = $state(false);
	let publishState = $state<PublishState>('idle');
	let feedback = $state<PublicationFeedback | null>(null);

	const loadKey = $derived(`${campaignId}:${sessionId}:${refreshKey}`);
	const readiness = $derived(publicationReadiness(readinessResult));

	$effect(() => {
		if (currentLoadKey === loadKey) {
			return;
		}

		currentLoadKey = loadKey;
		void loadPublicationReadiness(loadKey);
	});

	async function loadPublicationReadiness(expectedLoadKey = loadKey) {
		loadState = 'loading';
		confirmationOpen = false;
		publishState = 'idle';
		feedback = feedback?.tone === 'success' ? feedback : null;

		const result = await readSessionPublicationReadiness({ campaignId, sessionId });
		if (currentLoadKey !== expectedLoadKey) {
			return;
		}

		readinessResult = result;
		loadState = 'ready';
	}

	function publicationReadiness(
		result: ReadSessionPublicationReadinessRemoteResult | null
	): RemoteSessionPublicationReadiness | null {
		return result !== null && result.ok ? result.readiness : null;
	}

	async function confirmPublication() {
		if (readiness === null || publishState === 'submitting') {
			return;
		}

		publishState = 'submitting';
		feedback = null;

		const result = await publishSessionRecord({
			campaignId,
			sessionId,
			sourceDraftRevisionId: readiness.latestDraftRevision.revisionId
		});

		publishState = 'idle';
		if (result.ok) {
			confirmationOpen = false;
			feedback = {
				tone: 'success',
				title: m.publication_success_title({
					version: formatCount(result.record.versionNumber)
				}),
				message: m.publication_success_message()
			};
			await onPublished?.(result.record);
			return;
		}

		if (result.code === 'SOURCE_DRAFT_CHANGED') {
			confirmationOpen = false;
			feedback = {
				tone: 'error',
				title: m.publication_draft_changed(),
				message: m.publication_refresh_before(),
				latestDraftRevision: result.latestDraftRevision
			};
			return;
		}

		feedback = {
			tone: 'error',
			title: m.publication_unavailable(),
			message: publishFailureMessage(result)
		};
	}

	function unavailableMessage(
		result: Exclude<ReadSessionPublicationReadinessRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return m.publication_members_only();
			case 'INVALID_INPUT':
				return m.publication_context_invalid();
			case 'SESSION_NOT_FOUND':
				return m.publication_session_missing();
			case 'DRAFT_CAMPAIGN_LOG_UNAVAILABLE':
				return m.publication_draft_required();
			case 'SUPPORTING_TRANSCRIPT_UNAVAILABLE':
				return m.publication_transcript_required();
		}
	}

	function publishFailureMessage(
		result: Exclude<PublishSessionRecordRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return m.publication_members_only();
			case 'INVALID_INPUT':
				return m.publication_source_invalid();
			case 'SESSION_NOT_FOUND':
				return m.publication_session_missing();
			case 'DRAFT_CAMPAIGN_LOG_UNAVAILABLE':
				return m.publication_draft_required();
			case 'SUPPORTING_TRANSCRIPT_UNAVAILABLE':
				return m.publication_transcript_required();
			case 'SOURCE_DRAFT_CHANGED':
				return m.publication_refresh_before();
		}
	}

	function newerDraftSummary(): string {
		return m.publication_newer_draft();
	}
</script>

<CampaignStatusActionSummary
	eyebrow={m.publication_eyebrow()}
	heading={m.publication_heading()}
	headingId="session-publication-heading"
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
			{#if readiness.latestOfficialRecord !== null}
				<p class="text-campaign-content-muted">
					{m.publication_latest_official({
						version: formatCount(readiness.latestOfficialRecord.versionNumber)
					})}
				</p>
			{/if}
		{:else if loadState === 'loading'}
			<p class="text-campaign-state-processing-content">{m.publication_loading()}</p>
		{:else}
			<p class="font-semibold text-campaign-accent-content">{m.publication_unavailable()}</p>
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
			<span>{m.publication_loading_status()}</span>
		</p>
	{:else if readiness !== null}
		<div class="max-w-record space-y-2 text-sm leading-6">
			<p class="font-medium text-foreground">
				{m.publication_description()}
			</p>
			<ul
				class="divide-y divide-campaign-border border-y border-campaign-border text-muted-foreground"
			>
				<li class="py-2">{m.publication_draft_selected()}</li>
				<li class="py-2">{m.publication_transcript_preserved()}</li>
				<li class="py-2">{m.publication_audio_excluded()}</li>
				<li class="py-2">{m.publication_unsaved_excluded()}</li>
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
					{#if feedback.latestDraftRevision !== undefined}
						<p>{newerDraftSummary()}</p>
					{/if}
				</AlertDescription>
			</CampaignAlert>
		{/if}

		{#if confirmationOpen}
			<CampaignAlert tone="official">
				<FileClock class="size-4" aria-hidden="true" />
				<AlertTitle role="heading" aria-level={headingLevel + 1}>
					{m.publication_confirm_heading()}
				</AlertTitle>
				<AlertDescription class="space-y-3">
					<p>
						{m.publication_confirm_description({
							version: formatCount(readiness.nextVersionNumber)
						})}
					</p>
					<ul class="list-disc space-y-1 pl-5">
						<li>{m.publication_table_latest()}</li>
						<li>{m.publication_transcript_preserved()}</li>
						<li>{m.publication_audio_excluded()}</li>
						<li>{m.publication_unsaved_excluded()}</li>
					</ul>
					<div class="flex flex-col gap-2 sm:flex-row">
						<Button
							type="button"
							disabled={publishState === 'submitting'}
							onclick={() => void confirmPublication()}
						>
							{#if publishState === 'submitting'}
								<LoaderCircle data-icon="inline-start" class="size-4" aria-hidden="true" />
							{:else}
								<BadgeCheck data-icon="inline-start" class="size-4" aria-hidden="true" />
							{/if}
							<span>
								{m.publication_publish_version({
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
					<span>{m.publication_publish_latest()}</span>
				</Button>
				<Button
					type="button"
					variant="outline"
					disabled={publishState === 'submitting'}
					onclick={() => void loadPublicationReadiness()}
				>
					<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
					<span>{m.publication_refresh()}</span>
				</Button>
			</div>
		{/if}
	{:else if readinessResult !== null && !readinessResult.ok}
		<CampaignAlert role="status" tone="draft">
			<AlertTriangle class="size-4" aria-hidden="true" />
			<AlertTitle role="heading" aria-level={headingLevel + 1}>
				{m.publication_unavailable()}
			</AlertTitle>
			<AlertDescription>{unavailableMessage(readinessResult)}</AlertDescription>
		</CampaignAlert>
	{/if}
</CampaignStatusActionSummary>
