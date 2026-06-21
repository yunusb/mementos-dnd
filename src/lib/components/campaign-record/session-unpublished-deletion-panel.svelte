<script lang="ts">
	import { AlertTriangle, CheckCircle2, LoaderCircle, RotateCcw, Trash2 } from '@lucide/svelte';

	import { Alert, AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import {
		Card,
		CardContent,
		CardDescription,
		CardHeader,
		CardTitle
	} from '$lib/components/ui/card';
	import CampaignIconToken from '$lib/components/campaign-record/atoms/campaign-icon-token.svelte';
	import CampaignStatusBadge from '$lib/components/campaign-record/atoms/campaign-status-badge.svelte';
	import type {
		DeleteUnpublishedSessionDraftRemoteResult,
		ReadUnpublishedSessionDeletionReadinessRemoteResult,
		RemoteUnpublishedSessionDeletionReadiness
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

	type ReadUnpublishedSessionDeletionReadiness = (input: {
		campaignId: string;
		sessionId: string;
	}) => Promise<ReadUnpublishedSessionDeletionReadinessRemoteResult>;
	type DeleteUnpublishedSessionDraft = (input: {
		campaignId: string;
		sessionId: string;
	}) => Promise<DeleteUnpublishedSessionDraftRemoteResult>;
	type DeletionLoadState = 'idle' | 'loading' | 'ready';
	type DeleteState = 'idle' | 'submitting' | 'deleted';
	type DeletionTone = 'ready' | 'success' | 'unavailable' | 'danger';

	interface DeletionFeedback {
		tone: 'success' | 'error';
		title: string;
		message: string;
	}

	interface DeletionDisplay {
		title: string;
		message: string;
		tone: DeletionTone;
	}

	interface Props {
		campaignId: string;
		sessionId: string;
		sessionTitle: string;
		readUnpublishedSessionDeletionReadiness: ReadUnpublishedSessionDeletionReadiness;
		deleteUnpublishedSessionDraft: DeleteUnpublishedSessionDraft;
		refreshKey?: string;
		onDeleted?: () => void | Promise<void>;
		headingLevel?: 2 | 3 | 4;
	}

	let {
		campaignId,
		sessionId,
		sessionTitle,
		readUnpublishedSessionDeletionReadiness,
		deleteUnpublishedSessionDraft,
		refreshKey = '',
		onDeleted = undefined,
		headingLevel = 2
	}: Props = $props();

	let currentLoadKey = $state('');
	let loadState = $state<DeletionLoadState>('idle');
	let readinessResult = $state<ReadUnpublishedSessionDeletionReadinessRemoteResult | null>(null);
	let confirmationOpen = $state(false);
	let deleteState = $state<DeleteState>('idle');
	let feedback = $state<DeletionFeedback | null>(null);
	let deletedNotified = $state(false);

	const loadKey = $derived(`${campaignId}:${sessionId}:${refreshKey}`);
	const readiness = $derived(unpublishedDeletionReadiness(readinessResult));
	const activeProcessing = $derived(readiness?.activeProcessing ?? null);
	const activeStepDisplay = $derived(
		activeProcessing === null ? null : activeProcessingStepLabel(activeProcessing.activeStep)
	);
	const actionLabel = $derived(
		activeProcessing === null ? 'Delete unpublished draft' : 'Delete in-progress draft'
	);
	const submittingMessage = $derived(
		activeProcessing === null
			? 'Deleting unpublished draft...'
			: 'Deleting in-progress draft. Late processing results will not recreate this draft.'
	);
	const displaySessionTitle = $derived(readiness?.title ?? sessionTitle);
	const unavailableDisplay = $derived(
		readinessResult !== null && !readinessResult.ok
			? deletionUnavailableDisplay(readinessResult)
			: null
	);
	const isGone = $derived(
		deleteState === 'deleted' ||
			(readinessResult !== null &&
				!readinessResult.ok &&
				(readinessResult.code === 'SESSION_ALREADY_DELETED' ||
					readinessResult.code === 'SESSION_NOT_FOUND'))
	);

	$effect(() => {
		if (currentLoadKey === loadKey) {
			return;
		}

		currentLoadKey = loadKey;
		void loadDeletionReadiness(loadKey);
	});

	$effect(() => {
		if (!isGone || deletedNotified) {
			return;
		}

		deletedNotified = true;
		void onDeleted?.();
	});

	async function loadDeletionReadiness(expectedLoadKey = loadKey) {
		loadState = 'loading';
		confirmationOpen = false;
		deleteState = deleteState === 'deleted' ? 'deleted' : 'idle';
		feedback = feedback?.tone === 'success' ? feedback : null;

		const result = await readUnpublishedSessionDeletionReadiness({ campaignId, sessionId });
		if (currentLoadKey !== expectedLoadKey) {
			return;
		}

		readinessResult = result;
		loadState = 'ready';
	}

	function unpublishedDeletionReadiness(
		result: ReadUnpublishedSessionDeletionReadinessRemoteResult | null
	): RemoteUnpublishedSessionDeletionReadiness | null {
		return result !== null && result.ok ? result.readiness : null;
	}

	async function confirmDeletion() {
		if (readiness === null || deleteState === 'submitting') {
			return;
		}

		deleteState = 'submitting';
		feedback = null;

		const result = await deleteUnpublishedSessionDraft({ campaignId, sessionId });
		deleteState = 'idle';

		if (result.ok) {
			confirmationOpen = false;
			deleteState = 'deleted';
			const deletedActiveProcessing =
				result.deletion.abandonedProcessing ?? readiness.activeProcessing ?? null;
			feedback = {
				tone: 'success',
				title:
					deletedActiveProcessing === null
						? 'Unpublished draft deleted.'
						: 'In-progress draft deleted.',
				message:
					deletedActiveProcessing === null
						? `${readiness.title} is no longer in this workspace.`
						: 'Later processing results will not recreate this deleted draft.'
			};
			return;
		}

		if (result.code === 'SESSION_ALREADY_DELETED' || result.code === 'SESSION_NOT_FOUND') {
			confirmationOpen = false;
			deleteState = 'deleted';
			feedback = {
				tone: 'success',
				title:
					result.code === 'SESSION_ALREADY_DELETED'
						? 'Unpublished draft already deleted'
						: 'Session no longer available',
				message:
					result.code === 'SESSION_ALREADY_DELETED'
						? 'This unpublished draft is no longer in the campaign workspace.'
						: 'This session is no longer available to this workspace.'
			};
			return;
		}

		feedback = {
			tone: 'error',
			title: deletionUnavailableDisplay(result).title,
			message: deletionUnavailableDisplay(result).message
		};
	}

	function deletionUnavailableDisplay(
		result: Exclude<
			| ReadUnpublishedSessionDeletionReadinessRemoteResult
			| DeleteUnpublishedSessionDraftRemoteResult,
			{ ok: true }
		>
	): DeletionDisplay {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return {
					title: 'Deletion unavailable',
					message: 'Deletion is only available to campaign members.',
					tone: 'unavailable'
				};
			case 'INVALID_INPUT':
				return {
					title: 'Deletion unavailable',
					message: 'Deletion context could not be loaded for this session.',
					tone: 'unavailable'
				};
			case 'SESSION_NOT_FOUND':
				return {
					title: 'Session no longer available',
					message: 'This session is no longer available to this workspace.',
					tone: 'success'
				};
			case 'PUBLISHED_RECORD_DELETION_DEFERRED':
				return {
					title: 'Published record deletion deferred',
					message: 'Official records stay available in this MVP.',
					tone: 'unavailable'
				};
			case 'ACTIVE_PROCESSING_DELETION_UNAVAILABLE':
				return {
					title: 'Deletion unavailable while processing',
					message: 'Wait until processing finishes or fails before deleting draft work.',
					tone: 'unavailable'
				};
			case 'SESSION_ALREADY_DELETED':
				return {
					title: 'Unpublished draft already deleted',
					message: 'This unpublished draft is no longer in the campaign workspace.',
					tone: 'success'
				};
			case 'UNPUBLISHED_SESSION_DELETION_UNAVAILABLE':
				return {
					title: 'Unpublished deletion unavailable',
					message: 'This unpublished draft cannot be deleted right now.',
					tone: 'unavailable'
				};
		}
	}

	function materialLabel(
		materialClass: RemoteUnpublishedSessionDeletionReadiness['productAccessibleMaterials'][number]
	) {
		switch (materialClass) {
			case 'raw_audio':
				return 'Product-accessible raw audio';
			case 'draft_transcript':
				return 'Draft transcript';
			case 'draft_campaign_log':
				return 'Generated campaign log';
			case 'draft_revision':
				return 'Generated draft revisions';
		}
	}

	function activeProcessingStepLabel(
		activeStep: NonNullable<
			RemoteUnpublishedSessionDeletionReadiness['activeProcessing']
		>['activeStep']
	) {
		switch (activeStep) {
			case 'transcription':
				return 'Transcribing';
			case 'campaign_log_generation':
				return 'Generating campaign log';
		}
	}

	function panelToneClass(tone: DeletionTone): string {
		switch (tone) {
			case 'ready':
				return 'border-red-200/80';
			case 'danger':
				return 'border-red-300 bg-red-50/70';
			case 'success':
				return 'border-emerald-200 bg-emerald-50/70';
			case 'unavailable':
				return 'border-amber-200 bg-amber-50/60';
		}
	}
</script>

<Card
	aria-labelledby="unpublished-session-deletion-heading"
	role="region"
	class={[
		'campaign-record-sheet',
		panelToneClass(
			deleteState === 'deleted'
				? 'success'
				: feedback?.tone === 'error'
					? 'danger'
					: (unavailableDisplay?.tone ?? 'ready')
		)
	]}
>
	<CardHeader class="flex flex-row items-start gap-3">
		<CampaignIconToken
			tone={deleteState === 'deleted' || unavailableDisplay?.tone === 'success'
				? 'official'
				: unavailableDisplay !== null
					? 'draft'
					: 'blocked'}
		>
			{#if deleteState === 'deleted' || unavailableDisplay?.tone === 'success'}
				<CheckCircle2 class="size-4" aria-hidden="true" />
			{:else if unavailableDisplay !== null}
				<AlertTriangle class="size-4" aria-hidden="true" />
			{:else}
				<Trash2 class="size-4" aria-hidden="true" />
			{/if}
		</CampaignIconToken>
		<div class="min-w-0 space-y-2">
			<CardTitle id="unpublished-session-deletion-heading" role="heading" aria-level={headingLevel}>
				{#if feedback?.tone === 'success'}
					{feedback.title}
				{:else if unavailableDisplay !== null}
					{unavailableDisplay.title}
				{:else if activeProcessing !== null}
					Delete in-progress draft
				{:else}
					Delete unpublished draft
				{/if}
			</CardTitle>
			<CardDescription>
				{#if deleteState === 'deleted'}
					Removed from the campaign workspace.
				{:else if activeProcessing !== null}
					Delete this in-progress draft from the campaign workspace.
				{:else if readiness !== null}
					Available only while this session has no official published record and no active
					processing.
				{:else if loadState === 'loading'}
					Loading deletion context.
				{:else}
					Deletion is not available for this session state.
				{/if}
			</CardDescription>
			<div class="flex flex-wrap gap-2">
				<CampaignStatusBadge
					tone={deleteState === 'deleted' || unavailableDisplay?.tone === 'success'
						? 'official'
						: unavailableDisplay !== null
							? 'draft'
							: 'blocked'}
				>
					Deletion guardrail
				</CampaignStatusBadge>
				{#if activeProcessing !== null}
					<CampaignStatusBadge tone="processing">Active processing</CampaignStatusBadge>
				{:else if readiness !== null}
					<CampaignStatusBadge tone="supporting">Unpublished only</CampaignStatusBadge>
				{:else}
					<CampaignStatusBadge tone="supporting">No destructive action</CampaignStatusBadge>
				{/if}
			</div>
		</div>
	</CardHeader>

	<CardContent class="space-y-4">
		{#if loadState === 'loading'}
			<p role="status" class="flex gap-2 text-sm leading-6 text-muted-foreground">
				<LoaderCircle class="mt-1 size-4 shrink-0 animate-spin" aria-hidden="true" />
				<span>Loading deletion context...</span>
			</p>
		{:else if feedback !== null}
			<Alert
				role={feedback.tone === 'success' ? 'status' : 'alert'}
				class={[
					feedback.tone === 'success' && 'border-emerald-200 bg-emerald-50 text-emerald-950',
					feedback.tone === 'error' && 'border-red-200 bg-red-50 text-red-950'
				]}
			>
				{#if feedback.tone === 'success'}
					<CheckCircle2 class="size-4" aria-hidden="true" />
				{:else}
					<AlertTriangle class="size-4" aria-hidden="true" />
				{/if}
				{#if feedback.tone === 'error'}
					<AlertTitle role="heading" aria-level={headingLevel + 1}>
						{feedback.title}
					</AlertTitle>
				{/if}
				<AlertDescription>{feedback.message}</AlertDescription>
			</Alert>
		{/if}

		{#if readiness !== null && deleteState !== 'deleted'}
			<div class="space-y-3 text-sm leading-6">
				{#if activeProcessing !== null}
					<div class="space-y-2">
						<p>Processing for this draft will no longer update the workspace.</p>
						<p>Late processing results will not recreate the draft.</p>
						<p class="text-muted-foreground">
							Private cleanup stays behind the workspace boundary.
						</p>
					</div>
				{:else}
					<p>
						Deleting removes the unpublished draft from the campaign workspace for table members.
					</p>
					<p class="text-muted-foreground">
						Official records stay unchanged; private draft materials stop appearing in member views.
					</p>
				{/if}
				<div class="flex flex-wrap gap-2" aria-label="Deletion scope">
					{#each readiness.productAccessibleMaterials as materialClass (materialClass)}
						<Badge
							variant="outline"
							class="campaign-status-badge border-red-200 bg-red-50 text-red-800"
						>
							{materialLabel(materialClass)}
						</Badge>
					{/each}
				</div>
			</div>

			{#if confirmationOpen}
				<Alert class="border-red-200 bg-red-50 text-red-950">
					<Trash2 class="size-4" aria-hidden="true" />
					<AlertTitle role="heading" aria-level={headingLevel + 1}>
						{activeProcessing === null
							? `Delete ${displaySessionTitle}?`
							: 'Delete in-progress draft?'}
					</AlertTitle>
					<AlertDescription class="space-y-3">
						{#if activeProcessing !== null}
							<p>{displaySessionTitle} is still processing.</p>
							{#if activeStepDisplay !== null}
								<p>Active step: {activeStepDisplay}</p>
							{/if}
							<p>This removes the unpublished draft from the campaign workspace now.</p>
						{:else}
							<p>
								This removes the unpublished draft from the campaign workspace for table members.
							</p>
						{/if}
						<ul class="list-disc space-y-1 pl-5">
							<li>
								{activeProcessing === null
									? 'Product-accessible raw audio stops appearing in workspace views.'
									: 'Raw audio references stop appearing in workspace views.'}
							</li>
							<li>
								Draft transcript and generated campaign log stop appearing in workspace views.
							</li>
							<li>Generated draft revisions stop appearing in workspace views.</li>
							<li>Published official records are not changed by this action.</li>
							{#if activeProcessing !== null}
								<li>Late processing results will be ignored for this deleted draft.</li>
								<li>Background processing cleanup is handled separately.</li>
							{/if}
						</ul>
						{#if deleteState === 'submitting'}
							<p role="status" class="flex gap-2 text-sm leading-6">
								<LoaderCircle class="mt-1 size-4 shrink-0 animate-spin" aria-hidden="true" />
								<span>{submittingMessage}</span>
							</p>
						{/if}
						<div class="flex flex-col gap-2 sm:flex-row">
							<Button
								type="button"
								variant="destructive"
								disabled={deleteState === 'submitting'}
								onclick={() => void confirmDeletion()}
							>
								{#if deleteState === 'submitting'}
									<LoaderCircle data-icon="inline-start" class="size-4" aria-hidden="true" />
								{:else}
									<Trash2 data-icon="inline-start" class="size-4" aria-hidden="true" />
								{/if}
								<span
									>{activeProcessing === null
										? 'Confirm deletion'
										: 'Delete in-progress draft'}</span
								>
							</Button>
							<Button
								type="button"
								variant="outline"
								disabled={deleteState === 'submitting'}
								onclick={() => (confirmationOpen = false)}
							>
								Cancel deletion
							</Button>
						</div>
					</AlertDescription>
				</Alert>
			{:else}
				<div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
					<Button
						type="button"
						variant="destructive"
						disabled={deleteState === 'submitting'}
						onclick={() => (confirmationOpen = true)}
					>
						<Trash2 data-icon="inline-start" class="size-4" aria-hidden="true" />
						<span>{actionLabel}</span>
					</Button>
					<Button
						type="button"
						variant="outline"
						disabled={deleteState === 'submitting'}
						onclick={() => void loadDeletionReadiness()}
					>
						<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
						<span>Refresh deletion context</span>
					</Button>
				</div>
			{/if}
		{:else if unavailableDisplay !== null && feedback === null}
			<Alert
				role="status"
				class={[
					unavailableDisplay.tone === 'success' &&
						'border-emerald-200 bg-emerald-50 text-emerald-950',
					unavailableDisplay.tone !== 'success' && 'border-amber-300 bg-amber-50 text-amber-950'
				]}
			>
				{#if unavailableDisplay.tone === 'success'}
					<CheckCircle2 class="size-4" aria-hidden="true" />
				{:else}
					<AlertTriangle class="size-4" aria-hidden="true" />
				{/if}
				<AlertDescription>{unavailableDisplay.message}</AlertDescription>
			</Alert>
		{/if}
	</CardContent>
</Card>
