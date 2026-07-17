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
		PublishSessionRecordRemoteResult,
		ReadSessionPublicationReadinessRemoteResult,
		RemoteCampaignLogDraftRevisionMetadata,
		RemotePublishedSessionRecordVersion,
		RemoteSessionPublicationReadiness
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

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
	const headingTag = $derived(`h${headingLevel}`);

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
				title: `Official version ${result.record.versionNumber} published.`,
				message: 'The latest official session record has been updated for the table.'
			};
			await onPublished?.(result.record);
			return;
		}

		if (result.code === 'SOURCE_DRAFT_CHANGED') {
			confirmationOpen = false;
			feedback = {
				tone: 'error',
				title: 'Latest saved draft changed.',
				message: 'Refresh publication context before publishing.',
				latestDraftRevision: result.latestDraftRevision
			};
			return;
		}

		feedback = {
			tone: 'error',
			title: 'Publication unavailable',
			message: publishFailureMessage(result)
		};
	}

	function unavailableMessage(
		result: Exclude<ReadSessionPublicationReadinessRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return 'Publication is only available to campaign members.';
			case 'INVALID_INPUT':
				return 'Publication context could not be loaded for this session.';
			case 'SESSION_NOT_FOUND':
				return 'This session is no longer available.';
			case 'DRAFT_CAMPAIGN_LOG_UNAVAILABLE':
				return 'A latest saved draft campaign log is required before publication.';
			case 'SUPPORTING_TRANSCRIPT_UNAVAILABLE':
				return 'Publication needs a stable supporting transcript before an official version can be created.';
		}
	}

	function publishFailureMessage(
		result: Exclude<PublishSessionRecordRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return 'Publication is only available to campaign members.';
			case 'INVALID_INPUT':
				return 'Publication could not confirm this source draft.';
			case 'SESSION_NOT_FOUND':
				return 'This session is no longer available.';
			case 'DRAFT_CAMPAIGN_LOG_UNAVAILABLE':
				return 'A latest saved draft campaign log is required before publication.';
			case 'SUPPORTING_TRANSCRIPT_UNAVAILABLE':
				return 'Publication needs a stable supporting transcript before an official version can be created.';
			case 'SOURCE_DRAFT_CHANGED':
				return 'Refresh publication context before publishing.';
		}
	}

	function newerDraftSummary(): string {
		return 'A newer saved draft is available for the table.';
	}
</script>

<section
	aria-labelledby="session-publication-heading"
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
				Official record
			</p>
			<svelte:element
				this={headingTag}
				id="session-publication-heading"
				class={campaignEditorialTitleVariants({
					class: 'mt-1 flex items-center gap-2 text-xl leading-tight'
				})}
			>
				<BadgeCheck
					class="size-4 shrink-0 text-campaign-state-official-content"
					aria-hidden="true"
				/>
				<span>Publish official session record</span>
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
				{#if readiness.latestOfficialRecord !== null}
					<p class="text-campaign-content-muted">
						Latest official v{readiness.latestOfficialRecord.versionNumber}
					</p>
				{/if}
			{:else if loadState === 'loading'}
				<p class="text-campaign-state-processing-content">Loading publication context</p>
			{:else}
				<p class="font-semibold text-campaign-accent-content">Publication unavailable</p>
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
				<span>Loading publication context...</span>
			</p>
		{:else if readiness !== null}
			<div class="max-w-record space-y-2 text-sm leading-6">
				<p class="font-medium text-foreground">
					This creates the latest official table-visible record from the latest saved draft.
				</p>
				<ul
					class="divide-y divide-campaign-border border-y border-campaign-border text-muted-foreground"
				>
					<li class="py-2">Latest saved draft selected</li>
					<li class="py-2">Transcript evidence will be preserved with this official version.</li>
					<li class="py-2">Raw audio is excluded from this published version.</li>
					<li class="py-2">
						Unsaved local edits are not included. Save a draft revision first to publish them.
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
						{#if feedback.latestDraftRevision !== undefined}
							<p>{newerDraftSummary()}</p>
						{/if}
					</AlertDescription>
				</Alert>
			{/if}

			{#if confirmationOpen}
				<Alert class={campaignStateSurfaceVariants({ tone: 'official' })}>
					<FileClock class="size-4" aria-hidden="true" />
					<AlertTitle role="heading" aria-level={headingLevel + 1}>
						Publish official session record?
					</AlertTitle>
					<AlertDescription class="space-y-3">
						<p>
							This will create official version {readiness.nextVersionNumber} for this session from the
							latest saved draft.
						</p>
						<ul class="list-disc space-y-1 pl-5">
							<li>The table will see this as the latest official session record.</li>
							<li>Supporting transcript evidence will be preserved with this official version.</li>
							<li>Raw audio is excluded from this published version.</li>
							<li>
								Unsaved local edits are not included. Save a draft revision first to publish them.
							</li>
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
								<span>Publish version {readiness.nextVersionNumber}</span>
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
						<span>Publish latest saved draft</span>
					</Button>
					<Button
						type="button"
						variant="outline"
						disabled={publishState === 'submitting'}
						onclick={() => void loadPublicationReadiness()}
					>
						<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
						<span>Refresh publication context</span>
					</Button>
				</div>
			{/if}
		{:else if readinessResult !== null && !readinessResult.ok}
			<Alert role="status" class={campaignStateSurfaceVariants({ tone: 'draft' })}>
				<AlertTriangle class="size-4" aria-hidden="true" />
				<AlertTitle role="heading" aria-level={headingLevel + 1}>
					Publication unavailable
				</AlertTitle>
				<AlertDescription>{unavailableMessage(readinessResult)}</AlertDescription>
			</Alert>
		{/if}
	</div>
</section>
