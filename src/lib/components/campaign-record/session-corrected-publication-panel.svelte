<script lang="ts">
	import { AlertTriangle, BadgeCheck, FileClock, LoaderCircle, RotateCcw } from '@lucide/svelte';

	import {
		campaignEditorialTitleVariants,
		campaignMetadataLabelVariants,
		campaignStateSurfaceVariants
	} from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import { Alert, AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import type {
		PublishCorrectedSessionRecordRemoteResult,
		ReadSessionCorrectedPublicationReadinessRemoteResult,
		RemoteCampaignLogDraftRevisionMetadata,
		RemoteCorrectedPublishedSessionRecordVersion,
		RemoteOfficialPublishedSessionRecordSummary,
		RemoteSessionCorrectedPublicationReadiness
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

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
	const headingTag = $derived(`h${headingLevel}`);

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
				title: `Corrected version ${result.record.versionNumber} published.`,
				message: 'The corrected official session record is now the latest version.'
			};
			await onCorrectedPublished?.(result.record);
			return;
		}

		if (result.code === 'SOURCE_CORRECTION_DRAFT_CHANGED') {
			confirmationOpen = false;
			feedback = {
				tone: 'error',
				title: 'Correction draft changed.',
				message: 'Refresh corrected-publication context before publishing.',
				latestCorrectionDraftRevision: result.latestCorrectionDraftRevision
			};
			return;
		}

		if (result.code === 'SOURCE_PUBLISHED_RECORD_CHANGED') {
			confirmationOpen = false;
			feedback = {
				tone: 'error',
				title: 'Latest official version changed.',
				message: 'Refresh corrected-publication context before publishing.',
				latestOfficialRecord: result.latestOfficialRecord
			};
			return;
		}

		feedback = {
			tone: 'error',
			title: 'Corrected publication unavailable',
			message: publishFailureMessage(result)
		};
	}

	function unavailableMessage(
		result: Exclude<ReadSessionCorrectedPublicationReadinessRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return 'Corrected publication is only available to campaign members.';
			case 'INVALID_INPUT':
				return 'Corrected-publication context could not be loaded for this session.';
			case 'SESSION_NOT_FOUND':
				return 'This session is no longer available.';
			case 'NO_ACTIVE_CORRECTION_DRAFT':
				return 'An active correction draft is required before publishing a corrected version.';
			case 'SOURCE_SNAPSHOT_UNAVAILABLE':
				return 'Corrected publication needs the saved correction draft and stable transcript context.';
		}
	}

	function publishFailureMessage(
		result: Exclude<PublishCorrectedSessionRecordRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return 'Corrected publication is only available to campaign members.';
			case 'INVALID_INPUT':
				return 'Corrected publication could not confirm this source draft.';
			case 'SESSION_NOT_FOUND':
				return 'This session is no longer available.';
			case 'NO_ACTIVE_CORRECTION_DRAFT':
				return 'An active correction draft is required before publishing a corrected version.';
			case 'SOURCE_SNAPSHOT_UNAVAILABLE':
				return 'Corrected publication needs the saved correction draft and stable transcript context.';
			case 'SOURCE_CORRECTION_DRAFT_CHANGED':
				return 'Refresh corrected-publication context before publishing.';
			case 'SOURCE_PUBLISHED_RECORD_CHANGED':
				return 'Refresh corrected-publication context before publishing.';
		}
	}

	function revisionSummary(revision: RemoteCampaignLogDraftRevisionMetadata): string {
		return revision.origin === 'correction_started'
			? 'A refreshed correction draft is available for the table.'
			: 'A newer correction draft is available for the table.';
	}
</script>

<section
	aria-labelledby="session-corrected-publication-heading"
	class="border-y border-campaign-border bg-campaign-surface"
>
	<header
		class="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5"
	>
		<div class="min-w-0">
			<p
				class={campaignMetadataLabelVariants({
					class: 'text-[0.6875rem] text-campaign-state-official-content'
				})}
			>
				Official correction
			</p>
			<svelte:element
				this={headingTag}
				id="session-corrected-publication-heading"
				class={campaignEditorialTitleVariants({
					class: 'mt-1 flex items-center gap-2 text-xl leading-tight'
				})}
			>
				<BadgeCheck
					class="size-4 shrink-0 text-campaign-state-official-content"
					aria-hidden="true"
				/>
				<span>Corrected publication</span>
			</svelte:element>
		</div>

		<div class="min-w-0 text-xs leading-5 sm:max-w-64 sm:text-right">
			{#if feedback?.tone === 'success'}
				<p class="font-semibold text-campaign-state-official-content">Official record updated</p>
				<p class="text-campaign-content-muted">Available in History</p>
			{:else if readiness !== null}
				<p class="font-semibold text-campaign-state-official-content">
					Create official version {readiness.nextVersionNumber}
				</p>
				<p class="text-campaign-content-muted">
					Based on official v{readiness.latestOfficialRecord.versionNumber}
				</p>
			{:else if loadState === 'loading'}
				<p class="text-campaign-state-processing-content">Loading corrected-publication context</p>
			{:else}
				<p class="font-semibold text-campaign-accent-content">Unavailable</p>
			{/if}
		</div>
	</header>

	<div class="space-y-4 border-t border-campaign-border px-4 py-4 sm:px-5">
		{#if feedback?.tone === 'success'}
			<Alert role="status" class={campaignStateSurfaceVariants({ tone: 'official' })}>
				<BadgeCheck class="size-4" aria-hidden="true" />
				<AlertTitle role="heading" aria-level={headingLevel + 1}>
					{feedback.title}
				</AlertTitle>
				<AlertDescription class="space-y-2">
					<p>{feedback.message}</p>
					<p>Older official versions remain available in History.</p>
				</AlertDescription>
			</Alert>
		{:else if loadState === 'loading'}
			<p role="status" class="flex gap-2 text-sm leading-6 text-muted-foreground">
				<LoaderCircle
					class="mt-1 size-4 shrink-0 animate-spin motion-reduce:animate-none"
					aria-hidden="true"
				/>
				<span>Loading corrected-publication context...</span>
			</p>
		{:else if readiness !== null}
			<div class="max-w-record space-y-2 text-sm leading-6">
				<p class="font-medium">
					Publish the latest saved correction draft as the next official table-visible version.
				</p>
				<ul
					class="divide-y divide-campaign-border border-y border-campaign-border text-muted-foreground"
				>
					{#if activeSourceCorrectionDraftRevisionId !== null}
						<li class="py-2">Latest saved correction draft selected</li>
					{/if}
					<li class="py-2">
						Based on official v{readiness.latestOfficialRecord.versionNumber}. Older versions remain
						available and unchanged.
					</li>
					<li class="py-2">
						Transcript evidence will be preserved with this corrected official version.
					</li>
					<li class="py-2">Raw audio is excluded from this published version.</li>
					<li class="py-2">
						Unsaved local correction edits are not included. Save the correction draft first to
						publish them.
					</li>
				</ul>
			</div>

			{#if feedback?.tone === 'error'}
				<Alert role="alert" class={campaignStateSurfaceVariants({ tone: 'draft' })}>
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
							<p>Latest official v{feedback.latestOfficialRecord.versionNumber}</p>
						{/if}
					</AlertDescription>
				</Alert>
			{/if}

			{#if confirmationOpen}
				<Alert class={campaignStateSurfaceVariants({ tone: 'official' })}>
					<FileClock class="size-4" aria-hidden="true" />
					<AlertTitle role="heading" aria-level={headingLevel + 1}>
						Publish corrected version?
					</AlertTitle>
					<AlertDescription class="space-y-3">
						<p>
							This will create official version {readiness.nextVersionNumber} from the latest saved correction
							draft.
						</p>
						<ul class="list-disc space-y-1 pl-5">
							<li>
								Official v{readiness.latestOfficialRecord.versionNumber} and older versions remain available.
							</li>
							<li>
								Supporting transcript evidence will be preserved with this corrected official
								version.
							</li>
							<li>Raw audio is excluded from this published version.</li>
							<li>
								Unsaved local correction edits are not included. Save the correction draft first to
								publish them.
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
								<span>Publish corrected version v{readiness.nextVersionNumber}</span>
							</Button>
							<Button
								type="button"
								variant="outline"
								disabled={publishState === 'submitting'}
								onclick={() => (confirmationOpen = false)}
							>
								Cancel
							</Button>
						</div>
					</AlertDescription>
				</Alert>
			{:else}
				<div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
					<Button
						type="button"
						disabled={publishState === 'submitting'}
						onclick={() => (confirmationOpen = true)}
					>
						<BadgeCheck data-icon="inline-start" class="size-4" aria-hidden="true" />
						<span>Publish corrected version</span>
					</Button>
					<Button
						type="button"
						variant="outline"
						disabled={publishState === 'submitting'}
						onclick={() => void loadCorrectedPublicationReadiness()}
					>
						<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
						<span>Refresh corrected-publication context</span>
					</Button>
				</div>
			{/if}
		{:else if readinessResult !== null && !readinessResult.ok}
			<Alert role="status" class={campaignStateSurfaceVariants({ tone: 'draft' })}>
				<AlertTriangle class="size-4" aria-hidden="true" />
				<AlertTitle role="heading" aria-level={headingLevel + 1}>
					Corrected publication unavailable
				</AlertTitle>
				<AlertDescription>{unavailableMessage(readinessResult)}</AlertDescription>
			</Alert>
		{/if}
	</div>
</section>
