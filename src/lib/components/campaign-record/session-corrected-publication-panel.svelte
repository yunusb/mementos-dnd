<script lang="ts">
	import { AlertTriangle, BadgeCheck, FileClock, LoaderCircle, RotateCcw } from '@lucide/svelte';

	import { Alert, AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent, CardHeader, CardTitle } from '$lib/components/ui/card';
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

<Card
	role="region"
	aria-labelledby="session-corrected-publication-heading"
	class="campaign-record-sheet border-emerald-200/70"
>
	<CardHeader class="flex flex-row items-start gap-3">
		<span
			class="campaign-icon-token inline-flex size-9 shrink-0 items-center justify-center border border-emerald-200 bg-emerald-50 text-emerald-700"
		>
			<BadgeCheck class="size-4" aria-hidden="true" />
		</span>
		<div class="min-w-0 space-y-2">
			<CardTitle
				id="session-corrected-publication-heading"
				role="heading"
				aria-level={headingLevel}
			>
				Corrected publication
			</CardTitle>
			<div class="flex flex-wrap gap-2">
				{#if readiness !== null}
					<Badge
						variant="outline"
						class="campaign-status-badge border-emerald-200 bg-emerald-50 text-emerald-800"
					>
						Create official version {readiness.nextVersionNumber}
					</Badge>
					<Badge variant="outline" class="campaign-status-badge max-w-full whitespace-normal">
						Based on official v{readiness.latestOfficialRecord.versionNumber}
					</Badge>
				{:else if loadState === 'loading'}
					<Badge variant="outline" class="campaign-status-badge">
						Loading corrected-publication context
					</Badge>
				{:else}
					<Badge
						variant="outline"
						class="campaign-status-badge border-amber-200 bg-amber-50 text-amber-900"
					>
						Unavailable
					</Badge>
				{/if}
			</div>
		</div>
	</CardHeader>

	<CardContent class="space-y-4">
		{#if loadState === 'loading'}
			<p role="status" class="flex gap-2 text-sm leading-6 text-muted-foreground">
				<LoaderCircle class="mt-1 size-4 shrink-0 animate-spin" aria-hidden="true" />
				<span>Loading corrected-publication context...</span>
			</p>
		{:else if readiness !== null}
			<div class="space-y-2 text-sm leading-6">
				<p>Publish the latest saved correction draft as the next official table-visible version.</p>
				{#if activeSourceCorrectionDraftRevisionId !== null}
					<p class="text-muted-foreground">Latest saved correction draft selected</p>
				{/if}
				<p class="text-muted-foreground">
					Based on official v{readiness.latestOfficialRecord.versionNumber}. Older versions remain
					available and unchanged.
				</p>
				<p class="text-muted-foreground">
					Transcript evidence will be snapshotted for this corrected official version.
				</p>
				<p class="text-muted-foreground">Raw audio is excluded from this published version.</p>
				<p class="text-muted-foreground">
					Unsaved local correction edits are not included. Save the correction draft first to
					publish them.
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
						{#if feedback.tone === 'error' && feedback.latestCorrectionDraftRevision !== undefined}
							<p class="break-words">{revisionSummary(feedback.latestCorrectionDraftRevision)}</p>
						{/if}
						{#if feedback.tone === 'error' && feedback.latestOfficialRecord !== undefined}
							<p>Latest official v{feedback.latestOfficialRecord.versionNumber}</p>
						{/if}
					</AlertDescription>
				</Alert>
			{/if}

			{#if confirmationOpen}
				<Alert class="border-emerald-200 bg-emerald-50 text-emerald-950">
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
							<li>Supporting transcript state is snapshotted or referenced.</li>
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
			{:else if feedback?.tone === 'success'}
				<div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
					<Button
						type="button"
						variant="outline"
						onclick={() => void loadCorrectedPublicationReadiness()}
					>
						<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
						<span>Refresh corrected-publication context</span>
					</Button>
				</div>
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
			<Alert role="status" class="border-amber-300 bg-amber-50 text-amber-950">
				<AlertTriangle class="size-4" aria-hidden="true" />
				<AlertTitle role="heading" aria-level={headingLevel + 1}>
					Corrected publication unavailable
				</AlertTitle>
				<AlertDescription>{unavailableMessage(readinessResult)}</AlertDescription>
			</Alert>
		{/if}
	</CardContent>
</Card>
