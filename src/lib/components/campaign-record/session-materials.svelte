<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		ArrowLeft,
		BadgeCheck,
		BookOpenText,
		History,
		LayoutDashboard,
		Mic,
		Search,
		ShieldCheck
	} from '@lucide/svelte';

	import { Button } from '$lib/components/ui/button';
	import {
		Card,
		CardContent,
		CardDescription,
		CardHeader,
		CardTitle
	} from '$lib/components/ui/card';
	import * as Tabs from '$lib/components/ui/tabs';
	import { campaignDisplayName } from '$lib/components/campaign-record/display-labels';
	import CampaignIconToken from '$lib/components/campaign-record/atoms/campaign-icon-token.svelte';
	import CampaignStatusBadge from '$lib/components/campaign-record/atoms/campaign-status-badge.svelte';
	import CampaignContextHeader from '$lib/components/campaign-record/molecules/campaign-context-header.svelte';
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
		RemoteCampaignLogDraftRevisionMetadata,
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
	type SessionMode = 'overview' | 'chronicle' | 'evidence' | 'history';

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
		mode: SessionMode;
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
	const shouldPrioritizeCapture = $derived(
		!hasReviewableMaterials && !unpublishedSessionDeleted && session.processingStatus === null
	);
	const recordOverview = $derived(describeRecordOverview());
	const supportOverview = $derived(describeSupportOverview());
	const primarySessionAction = $derived(describePrimarySessionAction());
	const sessionKey = $derived(`${session.campaignId}:${session.sessionId}`);
	const hasOfficialRecordWorkflow = $derived(
		materials.campaignLog?.materialType === 'draft_campaign_log' ||
			materials.publishedRecord?.materialType === 'published_session_record' ||
			activeCorrectionDraft !== null ||
			correctedPublicationRecentlyPublished
	);
	// The initial mode intentionally snapshots the initial session; the session-key effect resets later sessions.
	// svelte-ignore state_referenced_locally
	let activeMode = $state<SessionMode>(defaultSessionMode(session));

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
		activeMode = defaultSessionMode(session);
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
		activeMode = 'overview';
		await onSessionRefresh?.();
	}

	function handleCorrectionDraftStateChange(draft: RemoteSessionCorrectionDraft | null) {
		activeCorrectionDraft = draft;
		if (draft !== null) {
			correctedPublicationRecentlyPublished = false;
			activeMode = 'chronicle';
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

	function correctionRevisionHistory(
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

		if (
			session.processingStatus !== null &&
			session.processingStatus.status !== 'ready_for_review'
		) {
			return {
				label: 'Current record',
				value: session.processingStatus.label,
				description: 'Processing is building the draft campaign record.',
				tone: session.processingStatus.status === 'failed' ? 'blocked' : 'processing'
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
				mode: 'overview',
				label: 'Review deleted state',
				description: 'This session should stay unavailable after deletion.'
			};
		}

		if (activeCorrectionDraft !== null) {
			return {
				mode: 'chronicle',
				label: 'Review correction draft',
				description: 'Finish the correction draft before publishing a new version.'
			};
		}

		if (session.processingStatus?.status === 'failed') {
			return {
				mode: 'overview',
				label: 'Review recovery action',
				description: 'Retry is available only from supported failed processing states.'
			};
		}

		if (
			session.processingStatus !== null &&
			session.processingStatus.status !== 'ready_for_review'
		) {
			return {
				mode: 'overview',
				label: 'Check processing status',
				description: 'Processing status is durable; you can return later.'
			};
		}

		if (materials.campaignLog?.materialType === 'draft_campaign_log') {
			return {
				mode: 'chronicle',
				label: 'Review draft campaign log',
				description: 'Campaign log review is the primary table workflow.'
			};
		}

		if (materials.transcript?.materialType === 'draft_transcript') {
			return {
				mode: 'evidence',
				label: 'Review draft transcript',
				description:
					'Transcript material is ready, while campaign-log generation may still be pending.'
			};
		}

		return {
			mode: 'overview',
			label: 'Upload session audio',
			description: 'Use one compressed recording to start the local MVP flow.'
		};
	}

	function defaultSessionMode(value: RemoteCampaignSessionView): SessionMode {
		if (value.processingStatus !== null && value.processingStatus.status !== 'ready_for_review') {
			return 'overview';
		}

		if (
			value.materials.some(
				(material) =>
					material.materialType === 'draft_campaign_log' ||
					material.materialType === 'published_session_record'
			)
		) {
			return 'chronicle';
		}

		if (value.materials.some((material) => material.materialType === 'draft_transcript')) {
			return 'evidence';
		}

		return 'overview';
	}
</script>

<section class="space-y-6" aria-labelledby="session-heading">
	<CampaignContextHeader
		heading={session.title}
		headingId="session-heading"
		description="The campaign log is the table record. Transcript, raw audio, processing, correction, and deletion controls stay supporting."
	>
		{#snippet kicker()}
			<span>{campaignName} / Campaign session</span>
		{/snippet}

		{#snippet badges()}
			<CampaignStatusBadge tone="official">
				<ShieldCheck class="size-3.5" aria-hidden="true" />
				<span>Invited table member</span>
			</CampaignStatusBadge>
			<CampaignStatusBadge tone={recordOverview.tone}>
				{recordOverview.value}
			</CampaignStatusBadge>
			<CampaignStatusBadge tone={supportOverview.tone}>
				{supportOverview.value}
			</CampaignStatusBadge>
		{/snippet}

		{#snippet action()}
			<Button
				href={resolve('/campaigns/[campaignId]', { campaignId: session.campaignId })}
				variant="outline"
			>
				<ArrowLeft data-icon="inline-start" class="size-4" aria-hidden="true" />
				<span>{campaignName}</span>
			</Button>
		{/snippet}
	</CampaignContextHeader>

	<section
		aria-labelledby="session-overview-heading"
		class="grid grid-cols-2 gap-4 border-y border-campaign-archive-line py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center"
	>
		<h2 id="session-overview-heading" class="sr-only">Session review overview</h2>
		<div class="min-w-0 space-y-1.5">
			<p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
				{recordOverview.label}
			</p>
			<CampaignStatusBadge tone={recordOverview.tone}>{recordOverview.value}</CampaignStatusBadge>
			<p class="hidden text-sm leading-5 text-muted-foreground sm:block">
				{recordOverview.description}
			</p>
		</div>
		<div class="min-w-0 space-y-1.5">
			<p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
				{supportOverview.label}
			</p>
			<CampaignStatusBadge tone={supportOverview.tone}>{supportOverview.value}</CampaignStatusBadge>
			<p class="hidden text-sm leading-5 text-muted-foreground sm:block">
				{supportOverview.description}
			</p>
		</div>
		<div
			class="col-span-2 flex min-w-48 flex-col justify-center gap-1.5 md:col-span-1 md:items-end md:text-right"
		>
			<p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">Next step</p>
			<Button
				onclick={() => {
					activeMode = primarySessionAction.mode;
				}}
			>
				<span>{primarySessionAction.label}</span>
			</Button>
			<p class="hidden max-w-64 text-sm leading-5 text-muted-foreground sm:block">
				{primarySessionAction.description}
			</p>
		</div>
	</section>

	<Tabs.Root bind:value={activeMode} class="gap-5">
		<Tabs.List
			variant="line"
			aria-label="Session workspace"
			class="campaign-mode-list grid h-auto w-full grid-cols-4 justify-start border-b border-campaign-archive-line px-0 pb-2 sm:flex sm:px-1"
		>
			<Tabs.Trigger
				value="overview"
				class="min-w-0 gap-0 px-1 py-2 text-xs sm:min-w-fit sm:gap-2 sm:px-3 sm:text-sm"
			>
				<LayoutDashboard class="hidden size-4 sm:block" aria-hidden="true" />
				Overview
			</Tabs.Trigger>
			<Tabs.Trigger
				value="chronicle"
				class="min-w-0 gap-0 px-1 py-2 text-xs sm:min-w-fit sm:gap-2 sm:px-3 sm:text-sm"
			>
				<BookOpenText class="hidden size-4 sm:block" aria-hidden="true" />
				Chronicle
			</Tabs.Trigger>
			<Tabs.Trigger
				value="evidence"
				class="min-w-0 gap-0 px-1 py-2 text-xs sm:min-w-fit sm:gap-2 sm:px-3 sm:text-sm"
			>
				<Search class="hidden size-4 sm:block" aria-hidden="true" />
				Evidence
			</Tabs.Trigger>
			<Tabs.Trigger
				value="history"
				class="min-w-0 gap-0 px-1 py-2 text-xs sm:min-w-fit sm:gap-2 sm:px-3 sm:text-sm"
			>
				<History class="hidden size-4 sm:block" aria-hidden="true" />
				History
			</Tabs.Trigger>
		</Tabs.List>

		<Tabs.Content value="overview" class="space-y-5" tabindex={0}>
			{#if shouldPrioritizeCapture}
				<SessionAudioUpload
					campaignId={session.campaignId}
					sessionId={session.sessionId}
					onUploadAccepted={onSessionRefresh}
				/>
			{/if}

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

			{#if !unpublishedSessionDeleted}
				<div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.42fr)]">
					{#if materials.rawAudio?.materialType === 'raw_audio'}
						{@render MaterialSection({
							title: 'Raw audio',
							tone: 'audio',
							icon: Mic,
							material: materials.rawAudio
						})}
					{/if}
					<div class="space-y-4">
						{#if !shouldPrioritizeCapture}
							{#if materials.rawAudio?.materialType === 'raw_audio'}
								<details class="campaign-surface rounded-md border px-3 py-3">
									<summary
										class="cursor-pointer text-sm font-medium text-foreground underline-offset-4 hover:underline"
									>
										Replace retained audio
									</summary>
									<div class="mt-4">
										<SessionAudioUpload
											campaignId={session.campaignId}
											sessionId={session.sessionId}
											onUploadAccepted={onSessionRefresh}
										/>
									</div>
								</details>
							{:else}
								<SessionAudioUpload
									campaignId={session.campaignId}
									sessionId={session.sessionId}
									onUploadAccepted={onSessionRefresh}
								/>
							{/if}
						{/if}
					</div>
				</div>
			{/if}

			<SessionUnpublishedDeletionPanel
				campaignId={session.campaignId}
				sessionId={session.sessionId}
				sessionTitle={session.title}
				{readUnpublishedSessionDeletionReadiness}
				{deleteUnpublishedSessionDraft}
				refreshKey={`${sessionKey}:${publicationRefreshVersion}`}
				onDeleted={handleUnpublishedSessionDeleted}
			/>
		</Tabs.Content>

		<Tabs.Content value="chronicle" class="space-y-5" tabindex={0}>
			{#if unpublishedSessionDeleted}
				<p class="text-sm text-muted-foreground">This session record is no longer available.</p>
			{:else}
				<div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(19rem,0.44fr)] xl:items-start">
					<div class="min-w-0 space-y-4">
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
						{:else}
							<div class="campaign-tone-draft space-y-1 rounded-md border px-3 py-3">
								<h2 class="text-sm font-semibold">Active correction draft</h2>
								<p class="text-sm leading-6">
									Based on official v{activeCorrectionDraft.sourceOfficialRecord.versionNumber}.
									Published versions remain unchanged until this correction is published.
								</p>
							</div>
							<SessionDraftCampaignLog
								campaignId={session.campaignId}
								sessionId={session.sessionId}
								campaignLog={activeCorrectionDraft.draftRevision.campaignLog}
								processingStatus={null}
								hasDraftTranscript={true}
								{readCampaignLogDraftRevision}
								{saveCampaignLogDraftRevision}
								onCampaignLogDraftRevisionSaved={handleCorrectionDraftSaved}
								headingId="correction-draft-heading"
								headingTitle="Correction draft"
								initialDraftRevision={activeCorrectionDraft.draftRevision}
								initialRevisionHistory={correctionRevisionHistory(activeCorrectionDraft)}
								readyDescription="Review or edit the copied campaign-log sections for the table."
								readyDetail={`Based on official v${activeCorrectionDraft.sourceOfficialRecord.versionNumber}. The correction remains draft work until published.`}
								editingRevisionLabel="Editing correction draft"
								editingRevisionDescription="Saving keeps this correction as draft work; it is not official."
								extraBadges={[
									`Based on official v${activeCorrectionDraft.sourceOfficialRecord.versionNumber}`
								]}
							/>
						{/if}
					</div>

					{#if hasOfficialRecordWorkflow}
						<aside aria-labelledby="official-record-workflow-heading" class="space-y-4">
							<div class="flex items-start gap-3">
								<CampaignIconToken tone="official">
									<BadgeCheck class="size-4" aria-hidden="true" />
								</CampaignIconToken>
								<div class="min-w-0 space-y-1">
									<h2 id="official-record-workflow-heading" class="text-lg font-semibold">
										Official record
									</h2>
									<p class="text-sm leading-6 text-muted-foreground">
										Publish the saved chronicle or read the latest table-visible version.
									</p>
								</div>
							</div>

							{#if activeCorrectionDraft === null}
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
							{/if}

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
						</aside>
					{/if}
				</div>
			{/if}
		</Tabs.Content>

		<Tabs.Content value="evidence" class="space-y-4" tabindex={0}>
			{#if unpublishedSessionDeleted}
				<p class="text-sm text-muted-foreground">Supporting evidence is no longer available.</p>
			{:else}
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
					progressiveDisclosure
				/>
			{/if}
		</Tabs.Content>

		<Tabs.Content value="history" class="space-y-4" tabindex={0}>
			{#if unpublishedSessionDeleted}
				<p class="text-sm text-muted-foreground">Session history is no longer available.</p>
			{:else if materials.publishedRecord?.materialType === 'published_session_record'}
				<div class="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(19rem,0.44fr)] xl:items-start">
					{#key `${sessionKey}:${historyRefreshVersion}:${optimisticVersionHistory?.length ?? 0}`}
						<SessionRecordVersionHistory
							campaignId={session.campaignId}
							sessionId={session.sessionId}
							{readSessionRecordVersionHistory}
							optimisticVersions={optimisticVersionHistory}
							refreshKey={`${sessionKey}:${historyRefreshVersion}`}
						/>
					{/key}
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
						showEditor={false}
					/>
				</div>
			{:else}
				<Card class="campaign-surface shadow-none ring-0">
					<CardHeader>
						<CardTitle>No official history yet</CardTitle>
						<CardDescription>
							Publish the saved chronicle to create the table's first stable version.
						</CardDescription>
					</CardHeader>
				</Card>
			{/if}
		</Tabs.Content>
	</Tabs.Root>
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
			<CampaignIconToken tone={tone === 'official' ? 'official' : 'processing'}>
				<Icon class="size-4" aria-hidden="true" />
			</CampaignIconToken>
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
				<CampaignStatusBadge tone="official" class="mb-3">
					Official v{material.publishedRecord.versionNumber}
				</CampaignStatusBadge>
				<h3 class="mb-2 text-sm font-medium">{material.publishedRecord.title}</h3>
				<p class="text-sm leading-6 text-foreground">{material.publishedRecord.body}</p>
			{/if}
		</CardContent>
	</Card>
{/snippet}
