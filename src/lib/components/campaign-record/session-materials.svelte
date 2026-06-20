<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		ArrowLeft,
		BadgeCheck,
		FileAudio,
		FileText,
		Mic,
		ScrollText,
		ShieldCheck
	} from '@lucide/svelte';

	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import {
		Card,
		CardContent,
		CardDescription,
		CardHeader,
		CardTitle
	} from '$lib/components/ui/card';
	import { campaignDisplayName } from '$lib/components/campaign-record/display-labels';
	import SessionAudioUpload from '$lib/components/campaign-record/session-audio-upload.svelte';
	import SessionCorrectionDraftPanel from '$lib/components/campaign-record/session-correction-draft-panel.svelte';
	import SessionCorrectedPublicationPanel from '$lib/components/campaign-record/session-corrected-publication-panel.svelte';
	import SessionDraftCampaignLog from '$lib/components/campaign-record/session-draft-campaign-log.svelte';
	import SessionDraftTranscript from '$lib/components/campaign-record/session-draft-transcript.svelte';
	import SessionPublicationPanel from '$lib/components/campaign-record/session-publication-panel.svelte';
	import SessionProcessingStatus from '$lib/components/campaign-record/session-processing-status.svelte';
	import SessionRecordVersionHistory from '$lib/components/campaign-record/session-record-version-history.svelte';
	import SessionUnpublishedDeletionPanel from '$lib/components/campaign-record/session-unpublished-deletion-panel.svelte';
	import type {
		CorrectDraftTranscriptTextRemoteResult,
		DeleteUnpublishedSessionDraftRemoteResult,
		MapDraftTranscriptSpeakerLabelsRemoteResult,
		PublishCorrectedSessionRecordRemoteResult,
		PublishSessionRecordRemoteResult,
		RemoteCampaignLogDraftRevision,
		RemoteCampaignSessionMaterial,
		RemoteCampaignSessionView,
		RemoteCorrectedPublishedSessionRecordVersion,
		RemotePublishedSessionRecordVersion,
		RemoteSessionCorrectionDraft,
		RemoteSessionRecordVersionHistoryEntry,
		ReadLatestCampaignLogDraftRevisionRemoteResult,
		ReadSessionCorrectedPublicationReadinessRemoteResult,
		ReadSessionCorrectionDraftReadinessRemoteResult,
		ReadSessionRecordVersionHistoryRemoteResult,
		ReadSessionPublicationReadinessRemoteResult,
		ReadUnpublishedSessionDeletionReadinessRemoteResult,
		SaveCampaignLogDraftRevisionRemoteResult,
		SearchDraftTranscriptRemoteResult,
		StartSessionCorrectionDraftRemoteResult
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';
	import { retryFailedProcessingStep } from '$lib/modules/campaign-record/adapters/drivers/remote/session-processing.remote';
	import type {
		ProcessingRetryRemoteNotRetryable,
		RetryFailedProcessingStepRemoteResult
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-processing.adapter';
	import {
		correctDraftTranscriptText,
		mapDraftTranscriptSpeakerLabels,
		publishCorrectedSessionRecord as publishCorrectedSessionRecordRemote,
		publishSessionRecord as publishSessionRecordRemote,
		readLatestCampaignLogDraftRevision as readLatestCampaignLogDraftRevisionRemote,
		readSessionCorrectedPublicationReadiness as readSessionCorrectedPublicationReadinessRemote,
		readSessionCorrectionDraftReadiness as readSessionCorrectionDraftReadinessRemote,
		readSessionRecordVersionHistory as readSessionRecordVersionHistoryRemote,
		readSessionPublicationReadiness as readSessionPublicationReadinessRemote,
		readUnpublishedSessionDeletionReadiness as readUnpublishedSessionDeletionReadinessRemote,
		saveCampaignLogDraftRevision as saveCampaignLogDraftRevisionRemote,
		searchDraftTranscript,
		deleteUnpublishedSessionDraft as deleteUnpublishedSessionDraftRemote,
		startSessionCorrectionDraft as startSessionCorrectionDraftRemote
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.remote';

	type ProcessingFailedStep = NonNullable<
		NonNullable<RemoteCampaignSessionView['processingStatus']>['failedStep']
	>;
	type PublishedRecordMaterial = Extract<
		RemoteCampaignSessionMaterial,
		{ materialType: 'published_session_record' }
	>['publishedRecord'];
	type OptimisticVersionHistoryEntry =
		| RemoteSessionRecordVersionHistoryEntry
		| (PublishedRecordMaterial & { current: boolean });
	type RetryUiState = 'idle' | 'submitting' | 'active';

	interface RetryFeedback {
		tone: 'status' | 'success' | 'error';
		message: string;
	}
	interface SessionOverviewItem {
		label: string;
		value: string;
		description: string;
		tone: 'official' | 'draft' | 'processing' | 'supporting' | 'blocked';
	}
	interface PrimarySessionAction {
		href: string;
		label: string;
		description: string;
	}

	type RetryProcessingStep = (input: {
		campaignId: string;
		sessionId: string;
		failedStep: ProcessingFailedStep;
	}) => Promise<RetryFailedProcessingStepRemoteResult>;
	type SearchTranscript = (input: {
		campaignId: string;
		sessionId: string;
		term: string;
	}) => Promise<SearchDraftTranscriptRemoteResult>;
	type CorrectTranscript = (input: {
		campaignId: string;
		sessionId: string;
		correctedSegments: readonly { text: string }[];
	}) => Promise<CorrectDraftTranscriptTextRemoteResult>;
	type MapSpeakerLabels = (input: {
		campaignId: string;
		sessionId: string;
		mappings: readonly {
			currentLabel: {
				kind: 'named' | 'placeholder';
				label: string;
			};
			mappedLabel: string;
		}[];
	}) => Promise<MapDraftTranscriptSpeakerLabelsRemoteResult>;
	type ReadCampaignLogDraftRevision = (input: {
		campaignId: string;
		sessionId: string;
	}) => Promise<ReadLatestCampaignLogDraftRevisionRemoteResult>;
	type SaveCampaignLogDraftRevision = (input: {
		campaignId: string;
		sessionId: string;
		baseRevisionId: string;
		campaignLog: NonNullable<
			Extract<RemoteCampaignSessionMaterial, { materialType: 'draft_campaign_log' }>['campaignLog']
		>;
	}) => Promise<SaveCampaignLogDraftRevisionRemoteResult>;
	type ReadSessionPublicationReadiness = (input: {
		campaignId: string;
		sessionId: string;
	}) => Promise<ReadSessionPublicationReadinessRemoteResult>;
	type PublishSessionRecord = (input: {
		campaignId: string;
		sessionId: string;
		sourceDraftRevisionId: string;
	}) => Promise<PublishSessionRecordRemoteResult>;
	type ReadSessionCorrectionDraftReadiness = (input: {
		campaignId: string;
		sessionId: string;
	}) => Promise<ReadSessionCorrectionDraftReadinessRemoteResult>;
	type StartSessionCorrectionDraft = (input: {
		campaignId: string;
		sessionId: string;
		sourcePublishedRecordId: string;
	}) => Promise<StartSessionCorrectionDraftRemoteResult>;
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
	type ReadSessionRecordVersionHistory = (input: {
		campaignId: string;
		sessionId: string;
		requestKey?: string;
	}) => Promise<ReadSessionRecordVersionHistoryRemoteResult>;
	type ReadUnpublishedSessionDeletionReadiness = (input: {
		campaignId: string;
		sessionId: string;
	}) => Promise<ReadUnpublishedSessionDeletionReadinessRemoteResult>;
	type DeleteUnpublishedSessionDraft = (input: {
		campaignId: string;
		sessionId: string;
	}) => Promise<DeleteUnpublishedSessionDraftRemoteResult>;

	interface Props {
		session: RemoteCampaignSessionView;
		campaignTitle?: string;
		retryProcessingStep?: RetryProcessingStep;
		searchTranscript?: SearchTranscript;
		correctTranscript?: CorrectTranscript;
		mapSpeakerLabels?: MapSpeakerLabels;
		readCampaignLogDraftRevision?: ReadCampaignLogDraftRevision;
		saveCampaignLogDraftRevision?: SaveCampaignLogDraftRevision;
		readSessionPublicationReadiness?: ReadSessionPublicationReadiness;
		publishSessionRecord?: PublishSessionRecord;
		readSessionCorrectionDraftReadiness?: ReadSessionCorrectionDraftReadiness;
		startSessionCorrectionDraft?: StartSessionCorrectionDraft;
		readSessionCorrectedPublicationReadiness?: ReadSessionCorrectedPublicationReadiness;
		publishCorrectedSessionRecord?: PublishCorrectedSessionRecord;
		readSessionRecordVersionHistory?: ReadSessionRecordVersionHistory;
		readUnpublishedSessionDeletionReadiness?: ReadUnpublishedSessionDeletionReadiness;
		deleteUnpublishedSessionDraft?: DeleteUnpublishedSessionDraft;
		onSessionRefresh?: () => void | Promise<void>;
	}

	let {
		session,
		campaignTitle,
		retryProcessingStep = retryFailedProcessingStep,
		searchTranscript = searchDraftTranscript,
		correctTranscript = correctDraftTranscriptText,
		mapSpeakerLabels = mapDraftTranscriptSpeakerLabels,
		readCampaignLogDraftRevision = readLatestCampaignLogDraftRevisionRemote,
		saveCampaignLogDraftRevision = saveCampaignLogDraftRevisionRemote,
		readSessionPublicationReadiness = readSessionPublicationReadinessRemote,
		publishSessionRecord = publishSessionRecordRemote,
		readSessionCorrectionDraftReadiness = readSessionCorrectionDraftReadinessRemote,
		startSessionCorrectionDraft = startSessionCorrectionDraftRemote,
		readSessionCorrectedPublicationReadiness = readSessionCorrectedPublicationReadinessRemote,
		publishCorrectedSessionRecord = publishCorrectedSessionRecordRemote,
		readSessionRecordVersionHistory = readSessionRecordVersionHistoryRemote,
		readUnpublishedSessionDeletionReadiness = readUnpublishedSessionDeletionReadinessRemote,
		deleteUnpublishedSessionDraft = deleteUnpublishedSessionDraftRemote,
		onSessionRefresh = undefined
	}: Props = $props();

	let retryState: RetryUiState = $state('idle');
	let retryStep: ProcessingFailedStep | null = $state(null);
	let retryFeedback: RetryFeedback | null = $state(null);
	let retryUnavailableStep: ProcessingFailedStep | null = $state(null);
	let currentSessionKey = $state('');
	let publicationRefreshVersion = $state(0);
	let correctionRefreshVersion = $state(0);
	let correctedPublicationRefreshVersion = $state(0);
	let historyRefreshVersion = $state(0);
	let publishedRecordOverride: RemoteCampaignSessionMaterial | null = $state(null);
	let activeCorrectionDraft: RemoteSessionCorrectionDraft | null = $state(null);
	let correctedPublicationRecentlyPublished = $state(false);
	let optimisticVersionHistory = $state<OptimisticVersionHistoryEntry[] | null>(null);
	let unpublishedSessionDeleted = $state(false);

	const materials = $derived({
		rawAudio: session.materials.find((material) => material.materialType === 'raw_audio'),
		transcript: session.materials.find((material) => material.materialType === 'draft_transcript'),
		campaignLog: session.materials.find(
			(material) => material.materialType === 'draft_campaign_log'
		),
		publishedRecord:
			publishedRecordOverride ??
			session.materials.find((material) => material.materialType === 'published_session_record')
	});
	const campaignName = $derived(campaignTitle ?? campaignDisplayName(session.campaignId));
	const hasReviewableMaterials = $derived(
		materials.transcript?.materialType === 'draft_transcript' ||
			materials.campaignLog?.materialType === 'draft_campaign_log' ||
			materials.publishedRecord?.materialType === 'published_session_record'
	);
	const recordOverview = $derived(describeRecordOverview());
	const supportOverview = $derived(describeSupportOverview());
	const primarySessionAction = $derived(describePrimarySessionAction());
	const sessionKey = $derived(`${session.campaignId}:${session.sessionId}`);

	$effect(() => {
		if (currentSessionKey === sessionKey) {
			return;
		}

		currentSessionKey = sessionKey;
		retryState = 'idle';
		retryStep = null;
		retryFeedback = null;
		retryUnavailableStep = null;
		publicationRefreshVersion = 0;
		correctionRefreshVersion = 0;
		correctedPublicationRefreshVersion = 0;
		historyRefreshVersion = 0;
		publishedRecordOverride = null;
		activeCorrectionDraft = null;
		correctedPublicationRecentlyPublished = false;
		optimisticVersionHistory = null;
		unpublishedSessionDeleted = false;
	});

	$effect(() => {
		if (retryState !== 'active' || retryStep === null) {
			return;
		}

		const currentStatus = session.processingStatus?.status;
		if (currentStatus === 'ready_for_review') {
			retryState = 'idle';
			retryStep = null;
			retryFeedback = {
				tone: 'success',
				message: 'Retry finished. Draft materials are ready for review.'
			};
			return;
		}

		if (retryStep === 'transcription' && currentStatus === 'generating_campaign_log') {
			retryState = 'idle';
			retryStep = null;
			retryFeedback = {
				tone: 'status',
				message: 'Transcription retry finished. Campaign-log generation is continuing.'
			};
		}
	});

	async function retryFailedStep(failedStep: ProcessingFailedStep) {
		if (retryState === 'submitting' || retryState === 'active') {
			return;
		}

		retryState = 'submitting';
		retryStep = failedStep;
		retryFeedback = null;
		retryUnavailableStep = null;

		const result = await retryProcessingStep({
			campaignId: session.campaignId,
			sessionId: session.sessionId,
			failedStep
		});

		if (!result.ok) {
			retryState = 'idle';
			retryFeedback = {
				tone: 'error',
				message: retryFailureMessage(result)
			};
			if (result.code === 'NOT_RETRYABLE') {
				retryUnavailableStep = failedStep;
			}
			return;
		}

		retryState = 'active';
		retryFeedback = {
			tone: 'status',
			message: retryStartedMessage(result.retriedStep)
		};

		await onSessionRefresh?.();
	}

	async function handleCampaignLogDraftRevisionSaved() {
		publicationRefreshVersion += 1;
		await onSessionRefresh?.();
	}

	async function handleCorrectionDraftSaved(draftRevision: RemoteCampaignLogDraftRevision) {
		if (activeCorrectionDraft !== null) {
			activeCorrectionDraft = {
				...activeCorrectionDraft,
				status: 'active',
				draftRevision
			};
		}
		correctedPublicationRefreshVersion += 1;
		await onSessionRefresh?.();
	}

	async function handleSessionPublished(record: RemotePublishedSessionRecordVersion) {
		const previousOfficialRecord =
			materials.publishedRecord?.materialType === 'published_session_record'
				? materials.publishedRecord.publishedRecord
				: null;
		publishedRecordOverride = {
			materialType: 'published_session_record',
			publishedRecord: record
		};
		optimisticVersionHistory = optimisticHistoryFromPublication(record, previousOfficialRecord);
		publicationRefreshVersion += 1;
		correctionRefreshVersion += 1;
		historyRefreshVersion += 1;
		correctedPublicationRecentlyPublished = false;
		await onSessionRefresh?.();
	}

	async function handleCorrectedSessionPublished(
		record: RemoteCorrectedPublishedSessionRecordVersion
	) {
		const previousOfficialRecord =
			materials.publishedRecord?.materialType === 'published_session_record'
				? materials.publishedRecord.publishedRecord
				: null;
		publishedRecordOverride = {
			materialType: 'published_session_record',
			publishedRecord: record
		};
		optimisticVersionHistory = optimisticHistoryFromPublication(record, previousOfficialRecord);
		publicationRefreshVersion += 1;
		correctionRefreshVersion += 1;
		historyRefreshVersion += 1;
		activeCorrectionDraft = null;
		correctedPublicationRecentlyPublished = true;
	}

	async function handleUnpublishedSessionDeleted() {
		unpublishedSessionDeleted = true;
		await onSessionRefresh?.();
	}

	function handleCorrectionDraftStateChange(draft: RemoteSessionCorrectionDraft | null) {
		activeCorrectionDraft = draft;
		if (draft !== null) {
			correctedPublicationRecentlyPublished = false;
		}
	}

	function optimisticHistoryFromPublication(
		record: RemotePublishedSessionRecordVersion | RemoteCorrectedPublishedSessionRecordVersion,
		previousOfficialRecord: PublishedRecordMaterial | null
	): OptimisticVersionHistoryEntry[] {
		return [
			{ ...record, current: true },
			...(previousOfficialRecord === null ? [] : [{ ...previousOfficialRecord, current: false }])
		];
	}

	function retryStartedMessage(failedStep: ProcessingFailedStep): string {
		switch (failedStep) {
			case 'transcription':
				return 'Retry started from transcription. Retained raw audio is being reused.';
			case 'campaign_log_generation':
				return 'Retry started from campaign-log generation. The draft transcript is being reused.';
		}
	}

	function retryFailureMessage(
		result: Exclude<RetryFailedProcessingStepRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return 'Retry is only available to campaign members.';
			case 'INVALID_INPUT':
				return 'Retry could not start from this processing state.';
			case 'SESSION_NOT_FOUND':
				return 'This session is no longer available.';
			case 'NOT_RETRYABLE':
				return notRetryableMessage(result);
		}
	}

	function notRetryableMessage(result: ProcessingRetryRemoteNotRetryable): string {
		switch (result.notRetryableReason) {
			case 'missing_retained_raw_audio':
				return 'Retry cannot start because the retained raw audio is no longer available.';
			case 'missing_draft_transcript':
				return 'Retry cannot start because the draft transcript needed for campaign-log generation is not available.';
			case 'processing_status_not_failed':
			case 'failed_step_mismatch':
				return 'Retry is not available from the current processing state.';
			case 'session_processing_rejected':
				return 'Retry could not start. The failed step remains visible if retry becomes available again.';
		}
	}

	function formatDuration(seconds: number | undefined): string {
		if (seconds === undefined) {
			return 'Unknown';
		}

		const hours = Math.floor(seconds / 3600);
		const minutes = Math.floor((seconds % 3600) / 60);

		return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
	}

	function materialDescription(material: RemoteCampaignSessionMaterial): string {
		switch (material.materialType) {
			case 'raw_audio':
				return 'Retained private recording';
			case 'published_session_record':
				return 'Stable published version';
			case 'draft_transcript':
			case 'draft_campaign_log':
				return '';
		}
	}

	function describeRecordOverview(): SessionOverviewItem {
		if (unpublishedSessionDeleted) {
			return {
				label: 'Current record',
				value: 'Draft deleted',
				description: 'This workspace no longer exposes draft materials for the table.',
				tone: 'blocked'
			};
		}

		if (activeCorrectionDraft !== null) {
			return {
				label: 'Current record',
				value: 'Correction draft active',
				description: 'The official record stays stable until this correction is published.',
				tone: 'draft'
			};
		}

		if (materials.publishedRecord?.materialType === 'published_session_record') {
			return {
				label: 'Current record',
				value: `Official v${materials.publishedRecord.publishedRecord.versionNumber}`,
				description: 'The table-visible record is stable; draft changes need publication.',
				tone: 'official'
			};
		}

		if (materials.campaignLog?.materialType === 'draft_campaign_log') {
			return {
				label: 'Current record',
				value: 'Draft ready for review',
				description: 'Review and save the campaign log before creating an official version.',
				tone: 'draft'
			};
		}

		if (session.processingStatus !== null) {
			return {
				label: 'Current record',
				value: session.processingStatus.label,
				description: 'Processing is building the draft campaign record.',
				tone: session.processingStatus.status === 'failed' ? 'blocked' : 'processing'
			};
		}

		return {
			label: 'Current record',
			value: 'No draft yet',
			description: 'Upload compressed session audio to start the campaign record.',
			tone: 'supporting'
		};
	}

	function describeSupportOverview(): SessionOverviewItem {
		if (materials.transcript?.materialType === 'draft_transcript') {
			return {
				label: 'Supporting material',
				value: 'Draft transcript available',
				description: 'Transcript search, correction, and speaker labels support record review.',
				tone: 'supporting'
			};
		}

		if (materials.rawAudio?.materialType === 'raw_audio') {
			return {
				label: 'Supporting material',
				value: 'Raw audio retained',
				description: 'Private audio is retained for processing and retry paths.',
				tone: 'supporting'
			};
		}

		return {
			label: 'Supporting material',
			value: 'Awaiting upload',
			description: 'No transcript or retained audio is visible for this session yet.',
			tone: 'supporting'
		};
	}

	function describePrimarySessionAction(): PrimarySessionAction {
		if (unpublishedSessionDeleted) {
			return {
				href: '#session-heading',
				label: 'Review deleted state',
				description: 'This session should stay unavailable after deletion.'
			};
		}

		if (activeCorrectionDraft !== null) {
			return {
				href: '#draft-campaign-log-heading',
				label: 'Review correction draft',
				description: 'Finish the correction draft before publishing a new version.'
			};
		}

		if (materials.campaignLog?.materialType === 'draft_campaign_log') {
			return {
				href: '#draft-campaign-log-heading',
				label: 'Review draft campaign log',
				description: 'Campaign log review is the primary table workflow.'
			};
		}

		if (session.processingStatus?.status === 'failed') {
			return {
				href: '#session-processing-status-heading',
				label: 'Review recovery action',
				description: 'Retry is available only from supported failed processing states.'
			};
		}

		if (materials.transcript?.materialType === 'draft_transcript') {
			return {
				href: '#draft-transcript-heading',
				label: 'Review draft transcript',
				description:
					'Transcript material is ready, while campaign-log generation may still be pending.'
			};
		}

		if (session.processingStatus !== null) {
			return {
				href: '#session-processing-status-heading',
				label: 'Check processing status',
				description: 'Processing status is durable; you can return later.'
			};
		}

		return {
			href: '#upload-heading',
			label: 'Upload session audio',
			description: 'Use one compressed recording to start the local MVP flow.'
		};
	}

	function overviewToneClass(tone: SessionOverviewItem['tone']): string {
		switch (tone) {
			case 'official':
				return 'border-emerald-200 bg-emerald-50/70';
			case 'draft':
				return 'border-amber-200 bg-amber-50/70';
			case 'processing':
				return 'border-sky-200 bg-sky-50/70';
			case 'supporting':
				return 'border-slate-200 bg-slate-50/70';
			case 'blocked':
				return 'border-red-200 bg-red-50/70';
		}
	}
</script>

<section class="space-y-6" aria-labelledby="session-heading">
	<div
		class="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between"
	>
		<div class="space-y-2">
			<p class="text-sm font-medium text-emerald-700">
				{campaignName} / Campaign session
			</p>
			<h1 id="session-heading" class="text-3xl font-semibold tracking-normal">{session.title}</h1>
			<p class="text-sm leading-6 text-muted-foreground">
				The campaign log is the table record. Transcript, raw audio, processing, correction, and
				deletion controls stay supporting.
			</p>
			<div class="flex flex-wrap gap-2">
				<Badge variant="outline" class="border-emerald-200 bg-emerald-50 text-emerald-800">
					<ShieldCheck class="size-3.5" aria-hidden="true" />
					<span>Invited table member</span>
				</Badge>
				<Badge
					variant="outline"
					class={['max-w-full whitespace-normal', overviewToneClass(recordOverview.tone)]}
				>
					{recordOverview.value}
				</Badge>
				<Badge
					variant="outline"
					class={['max-w-full whitespace-normal', overviewToneClass(supportOverview.tone)]}
				>
					{supportOverview.value}
				</Badge>
			</div>
		</div>
		<Button
			href={resolve('/campaigns/[campaignId]', { campaignId: session.campaignId })}
			variant="outline"
		>
			<ArrowLeft data-icon="inline-start" class="size-4" aria-hidden="true" />
			<span>{campaignName}</span>
		</Button>
	</div>

	<section
		aria-labelledby="session-overview-heading"
		class="grid gap-3 rounded-lg border border-border bg-muted/20 p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
	>
		<h2 id="session-overview-heading" class="sr-only">Session review overview</h2>
		<div class={['min-w-0 rounded-md border px-3 py-3', overviewToneClass(recordOverview.tone)]}>
			<div class="flex items-start gap-3">
				<ScrollText class="mt-0.5 size-5 shrink-0" aria-hidden="true" />
				<div class="min-w-0 space-y-1">
					<p class="text-xs font-medium text-muted-foreground">{recordOverview.label}</p>
					<p class="font-semibold break-words text-foreground">{recordOverview.value}</p>
					<p class="text-sm leading-6 text-muted-foreground">{recordOverview.description}</p>
				</div>
			</div>
		</div>
		<div class={['min-w-0 rounded-md border px-3 py-3', overviewToneClass(supportOverview.tone)]}>
			<div class="flex items-start gap-3">
				{#if materials.transcript?.materialType === 'draft_transcript'}
					<FileText class="mt-0.5 size-5 shrink-0" aria-hidden="true" />
				{:else}
					<FileAudio class="mt-0.5 size-5 shrink-0" aria-hidden="true" />
				{/if}
				<div class="min-w-0 space-y-1">
					<p class="text-xs font-medium text-muted-foreground">{supportOverview.label}</p>
					<p class="font-semibold break-words text-foreground">{supportOverview.value}</p>
					<p class="text-sm leading-6 text-muted-foreground">{supportOverview.description}</p>
				</div>
			</div>
		</div>
		<div
			class="flex min-w-48 flex-col justify-center gap-2 rounded-md border border-border bg-background px-3 py-3"
		>
			<p class="text-xs font-medium text-muted-foreground">Primary action</p>
			<Button href={primarySessionAction.href}>
				<span>{primarySessionAction.label}</span>
			</Button>
			<p class="text-sm leading-6 text-muted-foreground">{primarySessionAction.description}</p>
		</div>
	</section>

	<SessionProcessingStatus
		status={session.processingStatus}
		idleMode={hasReviewableMaterials ? 'materials_available' : 'awaiting_upload'}
		onRetry={retryFailedStep}
		{retryState}
		{retryStep}
		{retryFeedback}
		retryUnavailable={retryUnavailableStep !== null &&
			session.processingStatus?.status === 'failed' &&
			session.processingStatus.failedStep === retryUnavailableStep}
		retryUnavailableMessage={retryFeedback?.tone === 'error' ? retryFeedback.message : null}
	/>

	<SessionUnpublishedDeletionPanel
		campaignId={session.campaignId}
		sessionId={session.sessionId}
		sessionTitle={session.title}
		{readUnpublishedSessionDeletionReadiness}
		{deleteUnpublishedSessionDraft}
		refreshKey={`${sessionKey}:${publicationRefreshVersion}`}
		onDeleted={handleUnpublishedSessionDeleted}
	/>

	{#if !unpublishedSessionDeleted}
		<div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.65fr)]">
			<div class="space-y-4">
				{#if activeCorrectionDraft === null}
					<SessionDraftCampaignLog
						campaignId={session.campaignId}
						sessionId={session.sessionId}
						campaignLog={materials.campaignLog?.materialType === 'draft_campaign_log'
							? materials.campaignLog.campaignLog
							: null}
						processingStatus={session.processingStatus}
						hasDraftTranscript={materials.transcript?.materialType === 'draft_transcript'}
						{readCampaignLogDraftRevision}
						{saveCampaignLogDraftRevision}
						onCampaignLogDraftRevisionSaved={handleCampaignLogDraftRevisionSaved}
					/>

					<SessionPublicationPanel
						campaignId={session.campaignId}
						sessionId={session.sessionId}
						{readSessionPublicationReadiness}
						{publishSessionRecord}
						refreshKey={`${sessionKey}:${publicationRefreshVersion}`}
						onPublished={handleSessionPublished}
					/>
				{/if}

				{#if materials.publishedRecord?.materialType === 'published_session_record'}
					{@render MaterialSection({
						title: 'Official session record',
						tone: 'official',
						icon: BadgeCheck,
						material: materials.publishedRecord
					})}

					{#key `${sessionKey}:${historyRefreshVersion}:${optimisticVersionHistory?.length ?? 0}`}
						<SessionRecordVersionHistory
							campaignId={session.campaignId}
							sessionId={session.sessionId}
							{readSessionRecordVersionHistory}
							optimisticVersions={optimisticVersionHistory}
							refreshKey={`${sessionKey}:${historyRefreshVersion}`}
						/>
					{/key}
				{/if}

				<SessionCorrectionDraftPanel
					campaignId={session.campaignId}
					sessionId={session.sessionId}
					{readSessionCorrectionDraftReadiness}
					{startSessionCorrectionDraft}
					{readCampaignLogDraftRevision}
					{saveCampaignLogDraftRevision}
					refreshKey={`${sessionKey}:${publicationRefreshVersion}:${correctionRefreshVersion}`}
					onCorrectionDraftStateChange={handleCorrectionDraftStateChange}
					onCorrectionDraftSaved={handleCorrectionDraftSaved}
				/>

				{#if activeCorrectionDraft !== null || correctedPublicationRecentlyPublished}
					<SessionCorrectedPublicationPanel
						campaignId={session.campaignId}
						sessionId={session.sessionId}
						{readSessionCorrectedPublicationReadiness}
						{publishCorrectedSessionRecord}
						sourceCorrectionDraftRevisionId={activeCorrectionDraft?.draftRevision.revisionId}
						refreshKey={`${sessionKey}:${correctedPublicationRefreshVersion}`}
						onCorrectedPublished={handleCorrectedSessionPublished}
					/>
				{/if}

				<SessionDraftTranscript
					campaignId={session.campaignId}
					sessionId={session.sessionId}
					transcript={materials.transcript?.materialType === 'draft_transcript'
						? materials.transcript.transcript
						: null}
					processingStatus={session.processingStatus}
					{searchTranscript}
					{correctTranscript}
					{mapSpeakerLabels}
				/>
			</div>

			<div class="space-y-4">
				<SessionAudioUpload
					campaignId={session.campaignId}
					sessionId={session.sessionId}
					onUploadAccepted={onSessionRefresh}
				/>

				{#if materials.rawAudio?.materialType === 'raw_audio'}
					{@render MaterialSection({
						title: 'Raw audio',
						tone: 'audio',
						icon: Mic,
						material: materials.rawAudio
					})}
				{/if}
			</div>
		</div>
	{/if}
</section>

{#snippet MaterialSection({
	title,
	tone,
	icon: Icon,
	material
}: {
	title: string;
	tone: 'official' | 'audio';
	icon: typeof BadgeCheck;
	material: RemoteCampaignSessionMaterial;
})}
	<Card aria-labelledby={`material-${tone}`} role="region">
		<CardHeader class="flex flex-row items-start gap-2">
			<span
				class={[
					'inline-flex size-8 shrink-0 items-center justify-center rounded-md border',
					tone === 'official' && 'border-emerald-200 bg-emerald-50 text-emerald-700',
					tone === 'audio' && 'border-sky-200 bg-sky-50 text-sky-700'
				]}
			>
				<Icon class="size-4" aria-hidden="true" />
			</span>
			<div class="min-w-0 space-y-1">
				<CardTitle id={`material-${tone}`} role="heading" aria-level={2}>{title}</CardTitle>
				<CardDescription class="text-xs">{materialDescription(material)}</CardDescription>
			</div>
		</CardHeader>

		<CardContent>
			{#if material.materialType === 'raw_audio'}
				<dl class="grid gap-2 text-sm">
					<div>
						<dt class="text-muted-foreground">File</dt>
						<dd class="font-medium">
							{material.rawAudio.fileName ?? material.rawAudio.referenceId}
						</dd>
					</div>
					<div class="grid grid-cols-2 gap-3">
						<div>
							<dt class="text-muted-foreground">Type</dt>
							<dd>{material.rawAudio.contentType ?? 'Private audio reference'}</dd>
						</div>
						<div>
							<dt class="text-muted-foreground">Duration</dt>
							<dd>{formatDuration(material.rawAudio.durationSeconds)}</dd>
						</div>
					</div>
				</dl>
			{:else if material.materialType === 'published_session_record'}
				<Badge variant="outline" class="mb-3 border-emerald-200 bg-emerald-50 text-emerald-800">
					Official v{material.publishedRecord.versionNumber}
				</Badge>
				<h3 class="mb-2 text-sm font-medium">{material.publishedRecord.title}</h3>
				<p class="text-sm leading-6 text-foreground">{material.publishedRecord.body}</p>
			{/if}
		</CardContent>
	</Card>
{/snippet}
