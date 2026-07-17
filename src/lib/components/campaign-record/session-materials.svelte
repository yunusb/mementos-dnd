<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		ArrowLeft,
		BadgeCheck,
		BookOpenText,
		History,
		LayoutDashboard,
		Mic,
		Search
	} from '@lucide/svelte';

	import {
		campaignEditorialCopyVariants,
		campaignEditorialTitleVariants,
		campaignKickerVariants
	} from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import { Button } from '$lib/components/ui/button';
	import * as Tabs from '$lib/components/ui/tabs';
	import { campaignDisplayName } from '$lib/components/campaign-record/display-labels';
	import CampaignStatusBadge from '$lib/components/campaign-record/atoms/campaign-status-badge.svelte';
	import CampaignFieldNote from '$lib/components/campaign-record/molecules/campaign-field-note.svelte';
	import CampaignRecordSurface from '$lib/components/campaign-record/molecules/campaign-record-surface.svelte';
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
		RemoteSessionPublicationReadiness,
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
	type RetryUnavailableReason = ProcessingRetryRemoteNotRetryable['notRetryableReason'];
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
	interface PublishedChronicleSection {
		label: string;
		lines: string[];
	}

	const publishedChronicleLabels = [
		'Recap',
		'Key events',
		'NPCs encountered',
		'Locations visited',
		'Quest updates',
		'Loot / rewards',
		'Character moments',
		'Unresolved questions',
		'Next-session hooks'
	] as const;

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
	let retryUnavailableReason: RetryUnavailableReason | null = $state(null);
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
	let publicationContextLoadKey = $state('');
	let publicationReadinessContext = $state<RemoteSessionPublicationReadiness | null>(null);
	let hasLocalCampaignLogEdits = $state(false);
	let sessionPublicationRecentlyPublished = $state(false);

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
	const sessionKey = $derived(`${session.campaignId}:${session.sessionId}`);
	const publicationContextKey = $derived(
		`${sessionKey}:${publicationRefreshVersion}:${materials.campaignLog?.materialType === 'draft_campaign_log' ? 'draft' : 'no-draft'}:${materials.publishedRecord?.materialType === 'published_session_record' ? materials.publishedRecord.publishedRecord.recordId : 'no-official'}`
	);
	const hasNewerDraftThanOfficial = $derived(isDraftNewerThanOfficial());
	const officialRecordCurrent = $derived(
		activeCorrectionDraft === null &&
			materials.publishedRecord?.materialType === 'published_session_record' &&
			!hasNewerDraftThanOfficial &&
			!hasLocalCampaignLogEdits
	);
	const showStandardPublication = $derived(
		activeCorrectionDraft === null &&
			materials.campaignLog?.materialType === 'draft_campaign_log' &&
			(sessionPublicationRecentlyPublished ||
				materials.publishedRecord?.materialType !== 'published_session_record' ||
				hasNewerDraftThanOfficial ||
				hasLocalCampaignLogEdits)
	);
	const hasOfficialRecordWorkflow = $derived(
		showStandardPublication ||
			activeCorrectionDraft !== null ||
			correctedPublicationRecentlyPublished
	);
	const recordOverview = $derived(describeRecordOverview());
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
		retryUnavailableReason = null;
		publicationRefreshVersion = 0;
		correctionRefreshVersion = 0;
		correctedPublicationRefreshVersion = 0;
		historyRefreshVersion = 0;
		publishedRecordOverride = null;
		activeCorrectionDraft = null;
		correctedPublicationRecentlyPublished = false;
		optimisticVersionHistory = null;
		unpublishedSessionDeleted = false;
		publicationReadinessContext = null;
		hasLocalCampaignLogEdits = false;
		sessionPublicationRecentlyPublished = false;
		activeMode = defaultSessionMode(session);
	});

	$effect(() => {
		if (publicationContextLoadKey === publicationContextKey) {
			return;
		}

		publicationContextLoadKey = publicationContextKey;
		if (materials.campaignLog?.materialType !== 'draft_campaign_log') {
			publicationReadinessContext = null;
			return;
		}

		void loadPublicationContext(publicationContextKey);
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

	$effect(() => {
		if (retryUnavailableReason === null) {
			return;
		}

		if (
			session.processingStatus?.status !== 'failed' ||
			session.processingStatus.failedStep !== retryUnavailableStep
		) {
			clearRetryUi();
		}
	});

	async function loadPublicationContext(expectedLoadKey: string) {
		const result = await readSessionPublicationReadiness({
			campaignId: session.campaignId,
			sessionId: session.sessionId
		});
		if (publicationContextLoadKey !== expectedLoadKey) {
			return;
		}

		publicationReadinessContext = result.ok ? result.readiness : null;
	}

	function isDraftNewerThanOfficial(): boolean {
		if (materials.campaignLog?.materialType !== 'draft_campaign_log') {
			return false;
		}

		if (materials.publishedRecord?.materialType !== 'published_session_record') {
			return true;
		}

		const currentOfficial = materials.publishedRecord.publishedRecord;
		const readiness = publicationReadinessContext;
		if (
			readiness === null ||
			readiness.latestOfficialRecord === null ||
			readiness.latestOfficialRecord.recordId !== currentOfficial.recordId
		) {
			return false;
		}

		const draftCreatedAt = Date.parse(readiness.latestDraftRevision.createdAt);
		const officialPublishedAt = Date.parse(currentOfficial.publishedAt);
		return (
			Number.isFinite(draftCreatedAt) &&
			Number.isFinite(officialPublishedAt) &&
			draftCreatedAt > officialPublishedAt
		);
	}

	async function retryFailedStep(failedStep: ProcessingFailedStep) {
		if (retryState === 'submitting' || retryState === 'active') {
			return;
		}

		retryState = 'submitting';
		retryStep = failedStep;
		retryFeedback = null;
		retryUnavailableStep = null;
		retryUnavailableReason = null;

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
				retryUnavailableReason = result.notRetryableReason;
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

	async function handleUploadAccepted() {
		clearRetryUi();
		await onSessionRefresh?.();
	}

	function clearRetryUi() {
		retryState = 'idle';
		retryStep = null;
		retryFeedback = null;
		retryUnavailableStep = null;
		retryUnavailableReason = null;
	}

	async function handleCampaignLogDraftRevisionSaved() {
		sessionPublicationRecentlyPublished = false;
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
		sessionPublicationRecentlyPublished = true;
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
		sessionPublicationRecentlyPublished = false;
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
			sessionPublicationRecentlyPublished = false;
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

	function publishedChronicleSections(body: string): PublishedChronicleSection[] {
		const sectionLines: Record<string, string[]> = {};
		for (const block of body.split(/\n\s*\n/)) {
			const lines = block
				.split(/\r?\n/)
				.map((line) => line.trim())
				.filter((line) => line.length > 0);
			const label = publishedChronicleLabels.find((candidate) => candidate === lines[0]);
			if (label === undefined) {
				continue;
			}

			sectionLines[label] = lines
				.slice(1)
				.map((line) =>
					line === 'No entries detected in this draft.'
						? 'No entries recorded in this official version.'
						: line
				);
		}

		if (Object.keys(sectionLines).length === 0) {
			sectionLines.Recap = [body.trim() || 'No recap recorded in this official version.'];
		}

		return publishedChronicleLabels.map((label) => {
			const lines = sectionLines[label]?.filter((line) => line.length > 0);
			return {
				label,
				lines:
					lines !== undefined && lines.length > 0
						? lines
						: label === 'Recap'
							? ['No recap recorded in this official version.']
							: ['No entries recorded in this official version.']
			};
		});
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

		if (
			retryUnavailableReason !== null &&
			session.processingStatus?.status === 'failed' &&
			session.processingStatus.failedStep === retryUnavailableStep
		) {
			if (
				retryUnavailableReason === 'processing_status_not_failed' ||
				retryUnavailableReason === 'failed_step_mismatch'
			) {
				return {
					label: 'Current record',
					value: 'Status changed',
					description:
						'The processing state changed. Reload the session before choosing another recovery action.',
					tone: 'blocked'
				};
			}

			if (retryUnavailableReason === 'session_processing_rejected') {
				return {
					label: 'Current record',
					value: 'Retry unavailable',
					description:
						'Retry could not start. Reload the session later to check the failed step again.',
					tone: 'blocked'
				};
			}

			return {
				label: 'Current record',
				value: 'Re-upload required',
				description:
					retryUnavailableStep === 'transcription'
						? 'The retained recording is unavailable. Choose the session recording in Overview and upload it again.'
						: 'The draft transcript needed for retry is unavailable. Upload the session recording again from Overview.',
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
			if (session.processingStatus.status === 'failed') {
				return {
					label: 'Current record',
					value: session.processingStatus.label,
					description: `${session.processingStatus.failedStepLabel ?? 'Processing'} stopped. Open Overview to review the safe recovery action.`,
					tone: 'blocked'
				};
			}

			return {
				label: 'Current record',
				value: session.processingStatus.label,
				description: 'Processing is building the draft campaign record.',
				tone: 'processing'
			};
		}

		if (
			officialRecordCurrent &&
			materials.publishedRecord?.materialType === 'published_session_record'
		) {
			return {
				label: 'Current record',
				value: `Official v${materials.publishedRecord.publishedRecord.versionNumber}`,
				description:
					'The table-visible record is stable. Start a correction from History to change it.',
				tone: 'official'
			};
		}

		if (materials.campaignLog?.materialType === 'draft_campaign_log') {
			return {
				label: 'Current record',
				value: 'Draft ready for review',
				description: 'Review and save the campaign log before publishing an official version.',
				tone: 'draft'
			};
		}

		if (materials.publishedRecord?.materialType === 'published_session_record') {
			return {
				label: 'Current record',
				value: `Official v${materials.publishedRecord.publishedRecord.versionNumber}`,
				description:
					'The table-visible record is stable. Start a correction from History to change it.',
				tone: 'official'
			};
		}

		return {
			label: 'Current record',
			value: 'No draft yet',
			description: 'Upload compressed session audio to start the campaign record.',
			tone: 'supporting'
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

<section aria-labelledby="session-heading">
	<header
		role="region"
		aria-label="Session record context"
		class="grid gap-4 border-b border-campaign-border pb-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:gap-8"
	>
		<div class="flex min-w-0 items-start gap-3 sm:gap-4">
			<span
				class={campaignEditorialTitleVariants({
					class: 'mt-0.5 hidden text-[2rem] leading-none text-campaign-action sm:block'
				})}
				aria-hidden="true"
			>
				{campaignName.slice(0, 1).toLocaleUpperCase()}
			</span>
			<div class="min-w-0">
				<p class={campaignKickerVariants({ class: 'mb-1.5' })}>
					<span>{campaignName}</span>
					<span aria-hidden="true">·</span>
					<span>Invited table member</span>
				</p>
				<h1
					id="session-heading"
					class={campaignEditorialTitleVariants({
						class: 'text-[1.75rem] leading-[1.08] text-balance text-foreground sm:text-[2.2rem]'
					})}
				>
					{session.title}
				</h1>
				<div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
					<CampaignStatusBadge tone={recordOverview.tone}
						>{recordOverview.value}</CampaignStatusBadge
					>
					<p class="text-sm leading-5 text-muted-foreground">{recordOverview.description}</p>
				</div>
			</div>
		</div>

		<Button
			href={resolve('/campaigns/[campaignId]', { campaignId: session.campaignId })}
			variant="ghost"
			class="w-fit justify-self-start px-0 text-primary hover:bg-transparent hover:underline sm:justify-self-end"
		>
			<ArrowLeft data-icon="inline-start" class="size-4" aria-hidden="true" />
			<span>Campaign archive</span>
		</Button>
	</header>

	<Tabs.Root bind:value={activeMode} class="gap-0">
		<Tabs.List
			variant="line"
			aria-label="Session workspace"
			class="campaign-mode-list grid h-auto w-full grid-cols-4 justify-start border-b border-campaign-border px-0 py-1 sm:flex"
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

		<Tabs.Content value="overview" class="space-y-5 pt-5" tabindex={0}>
			{#if shouldPrioritizeCapture}
				<SessionAudioUpload
					campaignId={session.campaignId}
					sessionId={session.sessionId}
					onUploadAccepted={handleUploadAccepted}
				/>
			{/if}

			{#if !shouldPrioritizeCapture}
				<SessionProcessingStatus
					status={session.processingStatus}
					idleMode={hasReviewableMaterials ? 'materials_available' : 'awaiting_upload'}
					onRetry={retryFailedStep}
					{retryState}
					{retryStep}
					{retryFeedback}
					retryUnavailableReason={retryUnavailableStep !== null &&
					session.processingStatus?.status === 'failed' &&
					session.processingStatus.failedStep === retryUnavailableStep
						? retryUnavailableReason
						: null}
				/>
			{/if}

			{#if !unpublishedSessionDeleted}
				<div class="space-y-5">
					{#if materials.rawAudio?.materialType === 'raw_audio'}
						{@render MaterialSection({
							title: 'Raw audio',
							tone: 'audio',
							icon: Mic,
							material: materials.rawAudio
						})}
					{/if}
					{#if !shouldPrioritizeCapture}
						{#if materials.rawAudio?.materialType === 'raw_audio'}
							<details class="border-y border-campaign-border py-3">
								<summary
									class="cursor-pointer text-sm font-semibold text-primary underline-offset-4 hover:underline"
								>
									Replace retained audio
								</summary>
								<div class="mt-4">
									<SessionAudioUpload
										campaignId={session.campaignId}
										sessionId={session.sessionId}
										onUploadAccepted={handleUploadAccepted}
									/>
								</div>
							</details>
						{:else}
							<SessionAudioUpload
								campaignId={session.campaignId}
								sessionId={session.sessionId}
								onUploadAccepted={handleUploadAccepted}
							/>
						{/if}
					{/if}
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

		<Tabs.Content value="chronicle" class="space-y-5 pt-5" tabindex={0}>
			{#if unpublishedSessionDeleted}
				<p class="text-sm text-muted-foreground">This session record is no longer available.</p>
			{:else}
				<div class="space-y-6">
					<div class="min-w-0 space-y-4">
						{#if activeCorrectionDraft !== null}
							<CampaignFieldNote>
								<h2 class="text-sm font-semibold">Active correction draft</h2>
								<p class="text-sm leading-6">
									Based on official v{activeCorrectionDraft.sourceOfficialRecord.versionNumber}.
									Published versions remain unchanged until this correction is published.
								</p>
							</CampaignFieldNote>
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
						{:else if officialRecordCurrent && materials.publishedRecord?.materialType === 'published_session_record'}
							{@render MaterialSection({
								title: 'Official session record',
								tone: 'official',
								icon: BadgeCheck,
								material: materials.publishedRecord
							})}
						{:else}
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
								onUnsavedChangesChange={(hasUnsavedChanges) =>
									(hasLocalCampaignLogEdits = hasUnsavedChanges)}
							/>
						{/if}
					</div>

					{#if hasOfficialRecordWorkflow}
						<section
							aria-labelledby="official-record-workflow-heading"
							class="space-y-4 border-t border-campaign-border pt-5"
						>
							<div class="flex items-start gap-2.5">
								<BadgeCheck
									class="mt-0.5 size-4 text-campaign-state-official-content"
									aria-hidden="true"
								/>
								<div class="min-w-0 space-y-1">
									<h2
										id="official-record-workflow-heading"
										class={campaignEditorialTitleVariants({ class: 'text-xl' })}
									>
										Publication
									</h2>
									<p class="text-sm leading-6 text-muted-foreground">
										Publish the saved chronicle or read the latest table-visible version.
									</p>
								</div>
							</div>

							{#if showStandardPublication}
								<SessionPublicationPanel
									campaignId={session.campaignId}
									sessionId={session.sessionId}
									{readSessionPublicationReadiness}
									{publishSessionRecord}
									refreshKey={`${sessionKey}:${publicationRefreshVersion}`}
									onPublished={handleSessionPublished}
								/>
							{/if}

							{#if materials.publishedRecord?.materialType === 'published_session_record' && !officialRecordCurrent}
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
						</section>
					{/if}
				</div>
			{/if}
		</Tabs.Content>

		<Tabs.Content value="evidence" class="space-y-4 pt-5" tabindex={0}>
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

		<Tabs.Content value="history" class="space-y-4 pt-5" tabindex={0}>
			{#if unpublishedSessionDeleted}
				<p class="text-sm text-muted-foreground">Session history is no longer available.</p>
			{:else if materials.publishedRecord?.materialType === 'published_session_record'}
				<div class="space-y-6">
					{#key `${sessionKey}:${historyRefreshVersion}:${optimisticVersionHistory?.length ?? 0}`}
						<SessionRecordVersionHistory
							campaignId={session.campaignId}
							sessionId={session.sessionId}
							{readSessionRecordVersionHistory}
							optimisticVersions={optimisticVersionHistory}
							refreshKey={`${sessionKey}:${historyRefreshVersion}`}
						/>
					{/key}
					<div class="border-t border-campaign-border pt-5">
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
				</div>
			{:else}
				<section
					class="border-y border-campaign-border py-5"
					aria-labelledby="empty-history-heading"
				>
					<h2
						id="empty-history-heading"
						class={campaignEditorialTitleVariants({ class: 'text-xl' })}
					>
						No official history yet
					</h2>
					<p class="mt-1 text-sm leading-6 text-muted-foreground">
						Publish the saved chronicle to create the table's first stable version.
					</p>
				</section>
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
	<CampaignRecordSurface
		element="section"
		aria-labelledby={`material-${tone}`}
		variant={tone === 'official' ? 'record' : 'plain'}
		class={tone === 'official' ? 'overflow-hidden' : 'border-y border-campaign-border py-4'}
	>
		<header class={['flex items-start gap-2.5', tone === 'official' && 'px-4 py-4 sm:px-5']}>
			<Icon
				class={[
					'mt-0.5 size-4 shrink-0',
					tone === 'official'
						? 'text-campaign-state-official-content'
						: 'text-campaign-state-processing-content'
				]}
				aria-hidden="true"
			/>
			<div class="min-w-0">
				<h2 id={`material-${tone}`} class={campaignEditorialTitleVariants({ class: 'text-xl' })}>
					{title}
				</h2>
				<p class="mt-0.5 text-xs text-muted-foreground">{materialDescription(material)}</p>
			</div>
		</header>

		{#if material.materialType === 'raw_audio'}
			<dl class="mt-4 grid gap-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-6">
				<div class="min-w-0">
					<dt class="text-xs font-medium text-muted-foreground">File</dt>
					<dd class="mt-0.5 truncate font-medium">
						{material.rawAudio.fileName ?? 'Private session recording'}
					</dd>
				</div>
				<div>
					<dt class="text-xs font-medium text-muted-foreground">Type</dt>
					<dd class="mt-0.5">{material.rawAudio.contentType ?? 'Private audio'}</dd>
				</div>
				<div>
					<dt class="text-xs font-medium text-muted-foreground">Duration</dt>
					<dd class="mt-0.5 tabular-nums">{formatDuration(material.rawAudio.durationSeconds)}</dd>
				</div>
			</dl>
		{:else if material.materialType === 'published_session_record'}
			<div class="border-t border-campaign-record-border">
				<div class="px-4 py-4 sm:px-5">
					<CampaignStatusBadge tone="official">
						Official v{material.publishedRecord.versionNumber}
					</CampaignStatusBadge>
					<h3 class={campaignEditorialTitleVariants({ class: 'mt-3 text-xl' })}>
						{material.publishedRecord.title}
					</h3>
				</div>
				<div class="border-t border-campaign-record-border">
					{#each publishedChronicleSections(material.publishedRecord.body) as section, index (section.label)}
						<section
							data-official-chronicle-section-index={String(index + 1).padStart(2, '0')}
							class="grid grid-cols-[3rem_minmax(0,1fr)] border-b border-campaign-record-border last:border-b-0 sm:grid-cols-[4rem_minmax(0,1fr)]"
						>
							<p
								class="px-3 py-4 text-center text-xs font-semibold tracking-[0.16em] text-campaign-record-content-muted tabular-nums sm:px-4 sm:py-5"
								aria-hidden="true"
							>
								{String(index + 1).padStart(2, '0')}
							</p>
							<div class="border-l border-campaign-record-border px-4 py-4 sm:px-5 sm:py-5">
								<h4 class={campaignEditorialTitleVariants({ class: 'text-lg leading-tight' })}>
									{section.label}
								</h4>
								<div class="mt-2 max-w-[70ch] space-y-2">
									{#each section.lines as line, lineIndex (lineIndex)}
										<p class={campaignEditorialCopyVariants({ class: 'text-base leading-7' })}>
											{line}
										</p>
									{/each}
								</div>
							</div>
						</section>
					{/each}
				</div>
			</div>
		{/if}
	</CampaignRecordSurface>
{/snippet}
