<script lang="ts">
	import { AlertTriangle, BadgeCheck, FileClock, LoaderCircle, RotateCcw } from '@lucide/svelte';

	import { Alert, AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent, CardHeader, CardTitle } from '$lib/components/ui/card';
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

	function revisionSummary(revision: RemoteCampaignLogDraftRevisionMetadata): string {
		return `${revision.revisionId} · ${revisionOriginText(revision)} · ${revisionActorText(revision)}`;
	}

	function revisionOriginText(revision: RemoteCampaignLogDraftRevisionMetadata): string {
		return revision.origin === 'generated' ? 'generated' : 'member saved';
	}

	function revisionActorText(revision: RemoteCampaignLogDraftRevisionMetadata): string {
		return revision.createdBy ?? 'system';
	}
</script>

<Card aria-labelledby="session-publication-heading" class="border-emerald-200/70">
	<CardHeader class="flex flex-row items-start gap-3">
		<span
			class="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700"
		>
			<BadgeCheck class="size-4" aria-hidden="true" />
		</span>
		<div class="min-w-0 space-y-2">
			<CardTitle id="session-publication-heading" role="heading" aria-level={headingLevel}>
				Publish official session record
			</CardTitle>
			<div class="flex flex-wrap gap-2">
				{#if readiness !== null}
					<Badge variant="outline" class="border-emerald-200 bg-emerald-50 text-emerald-800">
						Create official version {readiness.nextVersionNumber}
					</Badge>
					{#if readiness.latestOfficialRecord !== null}
						<Badge variant="outline" class="max-w-full whitespace-normal">
							Latest official v{readiness.latestOfficialRecord.versionNumber}
						</Badge>
					{/if}
				{:else if loadState === 'loading'}
					<Badge variant="outline">Loading publication context</Badge>
				{:else}
					<Badge variant="outline" class="border-amber-200 bg-amber-50 text-amber-900">
						Publication unavailable
					</Badge>
				{/if}
			</div>
		</div>
	</CardHeader>

	<CardContent class="space-y-4">
		{#if loadState === 'loading'}
			<p role="status" class="flex gap-2 text-sm leading-6 text-muted-foreground">
				<LoaderCircle class="mt-1 size-4 shrink-0 animate-spin" aria-hidden="true" />
				<span>Loading publication context...</span>
			</p>
		{:else if readiness !== null}
			<div class="space-y-2 text-sm leading-6">
				<p class="text-foreground">
					This creates the latest official table-visible record from the latest saved draft.
				</p>
				<p class="break-words text-muted-foreground">
					Source draft {readiness.latestDraftRevision.revisionId}
				</p>
				<p class="break-words text-muted-foreground">
					Transcript snapshot/reference: {readiness.supportingTranscriptSnapshotReferenceId}
				</p>
				<p class="text-muted-foreground">Raw audio is excluded from this published version.</p>
				<p class="text-muted-foreground">
					Unsaved local edits are not included. Save a draft revision first to publish them.
				</p>
			</div>

			{#if feedback !== null}
				<Alert
					role={feedback.tone === 'success' ? 'status' : 'alert'}
					class={[
						feedback.tone === 'success' && 'border-emerald-200 bg-emerald-50 text-emerald-950',
						feedback.tone === 'error' && 'border-amber-300 bg-amber-50 text-amber-950'
					]}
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
						{#if feedback.tone === 'error' && feedback.latestDraftRevision !== undefined}
							<p class="break-words">{revisionSummary(feedback.latestDraftRevision)}</p>
						{/if}
					</AlertDescription>
				</Alert>
			{/if}

			{#if confirmationOpen}
				<Alert class="border-emerald-200 bg-emerald-50 text-emerald-950">
					<FileClock class="size-4" aria-hidden="true" />
					<AlertTitle role="heading" aria-level={headingLevel + 1}>
						Publish official session record?
					</AlertTitle>
					<AlertDescription class="space-y-3">
						<p>
							This will create official version {readiness.nextVersionNumber} for this session from draft
							revision {readiness.latestDraftRevision.revisionId}.
						</p>
						<ul class="list-disc space-y-1 pl-5">
							<li>The table will see this as the latest official session record.</li>
							<li>Supporting transcript state is snapshotted or referenced.</li>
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
			<Alert role="status" class="border-amber-300 bg-amber-50 text-amber-950">
				<AlertTriangle class="size-4" aria-hidden="true" />
				<AlertTitle role="heading" aria-level={headingLevel + 1}>
					Publication unavailable
				</AlertTitle>
				<AlertDescription>{unavailableMessage(readinessResult)}</AlertDescription>
			</Alert>
		{/if}
	</CardContent>
</Card>
