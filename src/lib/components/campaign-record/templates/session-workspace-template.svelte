<script lang="ts">
	import { browser } from '$app/environment';
	import { BadgeCheck, Mic } from '@lucide/svelte';

	import { campaignEditorialTitleVariants } from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import { campaignDisplayName } from '$lib/components/campaign-record/display-labels';
	import CampaignFieldNote from '$lib/components/campaign-record/molecules/campaign-field-note.svelte';
	import CampaignRecordSurface from '$lib/components/campaign-record/molecules/campaign-record-surface.svelte';
	import SessionAudioUpload from '$lib/components/campaign-record/organisms/session-audio-upload.svelte';
	import SessionCorrectedPublicationPanel from '$lib/components/campaign-record/organisms/session-corrected-publication-panel.svelte';
	import SessionCorrectionDraftPanel from '$lib/components/campaign-record/organisms/session-correction-draft-panel.svelte';
	import SessionDraftCampaignLog from '$lib/components/campaign-record/organisms/session-draft-campaign-log.svelte';
	import SessionDraftTranscript from '$lib/components/campaign-record/organisms/session-draft-transcript.svelte';
	import SessionOfficialChronicle from '$lib/components/campaign-record/organisms/session-official-chronicle.svelte';
	import SessionProcessingStatus from '$lib/components/campaign-record/organisms/session-processing-status.svelte';
	import SessionPublicationPanel from '$lib/components/campaign-record/organisms/session-publication-panel.svelte';
	import SessionRecordVersionHistory from '$lib/components/campaign-record/organisms/session-record-version-history.svelte';
	import SessionUnpublishedDeletionPanel from '$lib/components/campaign-record/organisms/session-unpublished-deletion-panel.svelte';
	import SessionWorkspaceShell from '$lib/components/campaign-record/organisms/session-workspace-shell.svelte';
	import { formatCount, formatDurationSeconds } from '$lib/i18n/format';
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
	import {
		retryFailedProcessingStep,
		retryRetainedAudioProcessing
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-processing.remote';
	import type {
		ProcessingRetryRemoteNotRetryable,
		RetainedAudioRecoveryRemoteResult,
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
	import * as m from '$lib/paraglide/messages.js';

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
	type RetryProcessingStep = (input: {
		campaignId: string;
		sessionId: string;
		failedStep: ProcessingFailedStep;
	}) => Promise<RetryFailedProcessingStepRemoteResult>;
	type RetryRetainedAudio = (input: {
		campaignId: string;
		sessionId: string;
	}) => Promise<RetainedAudioRecoveryRemoteResult>;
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
		retryRetainedAudio?: RetryRetainedAudio;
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
		retryRetainedAudio = retryRetainedAudioProcessing,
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
	let allowanceRetryState: RetryUiState = $state('idle');
	let allowanceRetryFeedback: RetryFeedback | null = $state(null);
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
		!hasReviewableMaterials &&
			!unpublishedSessionDeleted &&
			session.processingStatus === null &&
			session.processingActivation === null
	);
	const sessionKey = $derived(`${session.campaignId}:${session.sessionId}`);
	const deletionReadinessRefreshKey = $derived(
		[
			sessionKey,
			publicationRefreshVersion,
			session.processingStatus?.status ?? 'no-processing-status',
			session.processingStatus?.updatedAt ?? 'no-processing-update',
			session.processingActivation?.status ?? 'no-processing-activation',
			session.processingActivation?.updatedAt ?? 'no-activation-update'
		].join(':')
	);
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
		allowanceRetryState = 'idle';
		allowanceRetryFeedback = null;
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
		activeMode = readStoredSessionMode(sessionKey) ?? defaultSessionMode(session);
	});

	$effect(() => {
		if (!browser || currentSessionKey !== sessionKey) {
			return;
		}

		try {
			window.sessionStorage.setItem(sessionModeStorageKey(sessionKey), activeMode);
		} catch {
			// A private browsing policy may disable session storage; mode selection still works in memory.
		}
	});

	$effect(() => {
		const activation = session.processingActivation;
		if (
			!browser ||
			onSessionRefresh === undefined ||
			activation?.status !== 'user_allowance_unavailable' ||
			activation.retryAvailable ||
			activation.nextAudioRenewalAt === null
		) {
			return;
		}

		const renewalAt = Date.parse(activation.nextAudioRenewalAt);
		if (!Number.isFinite(renewalAt)) {
			return;
		}

		const maximumBrowserTimeoutMilliseconds = 2_147_000_000;
		const delay = Math.min(
			Math.max(renewalAt - Date.now(), 0) + 50,
			maximumBrowserTimeoutMilliseconds
		);
		const timer = window.setTimeout(() => void onSessionRefresh(), delay);

		return () => window.clearTimeout(timer);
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
				message: m.workspace_retry_finished()
			};
			return;
		}

		if (retryStep === 'transcription' && currentStatus === 'generating_campaign_log') {
			retryState = 'idle';
			retryStep = null;
			retryFeedback = {
				tone: 'status',
				message: m.workspace_retry_transcription_finished()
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

	async function retryRetainedRecording() {
		if (allowanceRetryState !== 'idle' || !session.processingActivation?.retryAvailable) {
			return;
		}

		allowanceRetryState = 'submitting';
		allowanceRetryFeedback = null;

		try {
			const result = await retryRetainedAudio({
				campaignId: session.campaignId,
				sessionId: session.sessionId
			});

			if (!result.ok) {
				allowanceRetryState = 'idle';
				allowanceRetryFeedback = {
					tone: 'error',
					message: retainedAudioRetryFailureMessage(result)
				};
				return;
			}

			switch (result.processing.status) {
				case 'processing_started':
					allowanceRetryState = 'active';
					allowanceRetryFeedback = null;
					break;
				case 'user_allowance_unavailable':
					allowanceRetryState = 'idle';
					allowanceRetryFeedback = {
						tone: 'status',
						message: m.workspace_allowance_still_waiting()
					};
					break;
				case 'deployment_ceiling_reached':
					allowanceRetryState = 'idle';
					allowanceRetryFeedback = {
						tone: 'status',
						message: m.workspace_shared_capacity_paused()
					};
					break;
				case 'processing_temporarily_unavailable':
					allowanceRetryState = 'idle';
					allowanceRetryFeedback = {
						tone: 'error',
						message: m.workspace_processing_temporarily_unavailable()
					};
					break;
			}

			await onSessionRefresh?.();
		} catch {
			allowanceRetryState = 'idle';
			allowanceRetryFeedback = {
				tone: 'error',
				message: m.workspace_processing_temporarily_unavailable()
			};
		}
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
		allowanceRetryState = 'idle';
		allowanceRetryFeedback = null;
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
				return m.processing_retry_transcription_description();
			case 'campaign_log_generation':
				return m.processing_retry_generation_description();
		}
	}

	function retryFailureMessage(
		result: Exclude<RetryFailedProcessingStepRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return m.workspace_retry_members_only();
			case 'INVALID_INPUT':
				return m.workspace_retry_invalid();
			case 'SESSION_NOT_FOUND':
				return m.chronicle_session_missing();
			case 'NOT_RETRYABLE':
				return notRetryableMessage(result);
			case 'REQUEST_THROTTLED':
				return m.workspace_retry_rejected();
		}
	}

	function retainedAudioRetryFailureMessage(
		result: Exclude<RetainedAudioRecoveryRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return m.workspace_retry_members_only();
			case 'INVALID_INPUT':
				return m.workspace_retry_invalid();
			case 'SESSION_NOT_FOUND':
				return m.chronicle_session_missing();
			case 'RETAINED_AUDIO_MISSING':
				return m.workspace_retry_missing_audio();
			case 'REQUEST_THROTTLED':
				return m.workspace_retry_rejected();
		}
	}

	function notRetryableMessage(result: ProcessingRetryRemoteNotRetryable): string {
		switch (result.notRetryableReason) {
			case 'missing_retained_raw_audio':
				return m.workspace_retry_missing_audio();
			case 'missing_draft_transcript':
				return m.workspace_retry_missing_transcript();
			case 'processing_status_not_failed':
			case 'failed_step_mismatch':
				return m.workspace_retry_current_state();
			case 'session_processing_rejected':
				return m.workspace_retry_rejected();
		}
	}

	function formatDuration(seconds: number | undefined): string {
		if (seconds === undefined) {
			return m.workspace_unknown();
		}

		return formatDurationSeconds(seconds);
	}

	function describeRecordOverview(): SessionOverviewItem {
		if (unpublishedSessionDeleted) {
			return {
				label: m.workspace_current_record(),
				value: m.processing_abandoned(),
				description: m.workspace_deleted_description(),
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
					label: m.workspace_current_record(),
					value: m.processing_status_changed(),
					description: m.workspace_status_changed_description(),
					tone: 'blocked'
				};
			}

			if (retryUnavailableReason === 'session_processing_rejected') {
				return {
					label: m.workspace_current_record(),
					value: m.processing_retry_unavailable(),
					description: m.workspace_retry_unavailable_description(),
					tone: 'blocked'
				};
			}

			return {
				label: m.workspace_current_record(),
				value: m.processing_guard_reupload(),
				description:
					retryUnavailableStep === 'transcription'
						? m.workspace_reupload_audio()
						: m.workspace_reupload_transcript(),
				tone: 'blocked'
			};
		}

		if (session.processingStatus?.attention === 'reconciliation') {
			return {
				label: m.workspace_current_record(),
				value: m.processing_reconciliation(),
				description: m.processing_reconciliation_next(),
				tone: 'blocked'
			};
		}

		if (session.processingActivation?.status === 'user_allowance_unavailable') {
			return {
				label: m.workspace_current_record(),
				value: session.processingActivation.retryAvailable
					? m.processing_allowance_ready()
					: m.processing_allowance_waiting(),
				description: session.processingActivation.retryAvailable
					? m.processing_allowance_ready_next()
					: m.processing_allowance_waiting_next(),
				tone: session.processingActivation.retryAvailable ? 'processing' : 'draft'
			};
		}

		if (session.processingActivation?.status === 'deployment_ceiling_reached') {
			return {
				label: m.workspace_current_record(),
				value: m.processing_deployment_paused(),
				description: m.processing_deployment_paused_next(),
				tone: 'draft'
			};
		}

		if (
			session.processingActivation?.status === 'processing_started' &&
			session.processingStatus === null
		) {
			return {
				label: m.workspace_current_record(),
				value: m.processing_allowance_started(),
				description: m.processing_allowance_started_description(),
				tone: 'processing'
			};
		}

		if (activeCorrectionDraft !== null) {
			return {
				label: m.workspace_current_record(),
				value: m.workspace_correction_active_value(),
				description: m.workspace_correction_active_description(),
				tone: 'draft'
			};
		}

		if (
			session.processingStatus !== null &&
			session.processingStatus.status !== 'ready_for_review'
		) {
			if (session.processingStatus.status === 'failed') {
				return {
					label: m.workspace_current_record(),
					value: processingStatusLabel(session.processingStatus.status),
					description: m.workspace_processing_stopped({
						step: failedStepLabel(session.processingStatus.failedStep)
					}),
					tone: 'blocked'
				};
			}

			return {
				label: m.workspace_current_record(),
				value: processingStatusLabel(session.processingStatus.status),
				description: m.workspace_processing_description(),
				tone: 'processing'
			};
		}

		if (
			officialRecordCurrent &&
			materials.publishedRecord?.materialType === 'published_session_record'
		) {
			return {
				label: m.workspace_current_record(),
				value: m.workspace_official_value({
					version: formatCount(materials.publishedRecord.publishedRecord.versionNumber)
				}),
				description: m.workspace_official_description(),
				tone: 'official'
			};
		}

		if (materials.campaignLog?.materialType === 'draft_campaign_log') {
			return {
				label: m.workspace_current_record(),
				value: m.workspace_draft_ready(),
				description: m.workspace_draft_ready_description(),
				tone: 'draft'
			};
		}

		if (materials.publishedRecord?.materialType === 'published_session_record') {
			return {
				label: m.workspace_current_record(),
				value: m.workspace_official_value({
					version: formatCount(materials.publishedRecord.publishedRecord.versionNumber)
				}),
				description: m.workspace_official_description(),
				tone: 'official'
			};
		}

		return {
			label: m.workspace_current_record(),
			value: m.workspace_no_draft(),
			description: m.workspace_no_draft_description(),
			tone: 'supporting'
		};
	}

	function processingStatusLabel(
		status: NonNullable<RemoteCampaignSessionView['processingStatus']>['status']
	): string {
		switch (status) {
			case 'transcribing':
				return m.processing_transcribing();
			case 'generating_campaign_log':
				return m.processing_generating_log();
			case 'ready_for_review':
				return m.processing_ready_review();
			case 'failed':
				return m.processing_failed();
			case 'abandoned':
				return m.processing_abandoned();
		}
	}

	function failedStepLabel(step: ProcessingFailedStep | undefined): string {
		switch (step) {
			case 'transcription':
				return m.processing_rail_transcript();
			case 'campaign_log_generation':
				return m.processing_rail_campaign_log();
			case undefined:
				return m.processing_step_fallback();
		}
	}

	function sessionModeStorageKey(value: string): string {
		return `mementos-session-mode:${value}`;
	}

	function readStoredSessionMode(value: string): SessionMode | null {
		if (!browser) {
			return null;
		}

		try {
			const storedMode = window.sessionStorage.getItem(sessionModeStorageKey(value));
			return isSessionMode(storedMode) ? storedMode : null;
		} catch {
			return null;
		}
	}

	function isSessionMode(value: string | null): value is SessionMode {
		return (
			value === 'overview' || value === 'chronicle' || value === 'evidence' || value === 'history'
		);
	}

	function defaultSessionMode(value: RemoteCampaignSessionView): SessionMode {
		if (value.processingActivation !== null) {
			return 'overview';
		}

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

<SessionWorkspaceShell
	bind:activeMode
	campaignId={session.campaignId}
	{campaignName}
	description={recordOverview.description}
	sessionTitle={session.title}
	status={recordOverview.value}
	tone={recordOverview.tone}
>
	{#snippet overview()}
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
				activation={session.processingActivation}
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
				onRetryRetainedAudio={retryRetainedRecording}
				{allowanceRetryState}
				{allowanceRetryFeedback}
			/>
		{/if}

		{#if !unpublishedSessionDeleted}
			<div class="space-y-5">
				{#if materials.rawAudio?.materialType === 'raw_audio'}
					{@render RawAudioMaterial(materials.rawAudio)}
				{/if}
				{#if !shouldPrioritizeCapture && session.processingActivation === null}
					{#if materials.rawAudio?.materialType === 'raw_audio'}
						<details class="border-y border-campaign-border py-3">
							<summary
								class="cursor-pointer text-sm font-semibold text-primary underline-offset-4 hover:underline"
							>
								{m.workspace_replace_audio()}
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
			refreshKey={deletionReadinessRefreshKey}
			onDeleted={handleUnpublishedSessionDeleted}
		/>
	{/snippet}

	{#snippet chronicle()}
		{#if unpublishedSessionDeleted}
			<p class="text-sm text-muted-foreground">{m.workspace_session_unavailable()}</p>
		{:else}
			<div class="space-y-6">
				<div class="min-w-0 space-y-4">
					{#if activeCorrectionDraft !== null}
						<CampaignFieldNote>
							<h2 class="text-sm font-semibold">{m.correction_active()}</h2>
							<p class="text-sm leading-6">
								{m.workspace_correction_field_description({
									version: formatCount(activeCorrectionDraft.sourceOfficialRecord.versionNumber)
								})}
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
							headingTitle={m.correction_draft_heading()}
							initialDraftRevision={activeCorrectionDraft.draftRevision}
							initialRevisionHistory={correctionRevisionHistory(activeCorrectionDraft)}
							readyDescription={m.workspace_correction_review()}
							readyDetail={m.workspace_correction_draft_detail({
								version: formatCount(activeCorrectionDraft.sourceOfficialRecord.versionNumber)
							})}
							editingRevisionLabel={m.correction_editing()}
							editingRevisionDescription={m.correction_editing_description()}
							extraBadges={[
								m.correction_based_short({
									version: formatCount(activeCorrectionDraft.sourceOfficialRecord.versionNumber)
								})
							]}
						/>
					{:else if officialRecordCurrent && materials.publishedRecord?.materialType === 'published_session_record'}
						<SessionOfficialChronicle publishedRecord={materials.publishedRecord.publishedRecord} />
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
									{m.workspace_publication_heading()}
								</h2>
								<p class="text-sm leading-6 text-muted-foreground">
									{m.workspace_publication_description()}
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
							<SessionOfficialChronicle
								publishedRecord={materials.publishedRecord.publishedRecord}
							/>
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
	{/snippet}

	{#snippet evidence()}
		{#if unpublishedSessionDeleted}
			<p class="text-sm text-muted-foreground">{m.workspace_evidence_unavailable()}</p>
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
	{/snippet}

	{#snippet history()}
		{#if unpublishedSessionDeleted}
			<p class="text-sm text-muted-foreground">{m.workspace_history_unavailable()}</p>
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
			<section class="border-y border-campaign-border py-5" aria-labelledby="empty-history-heading">
				<h2 id="empty-history-heading" class={campaignEditorialTitleVariants({ class: 'text-xl' })}>
					{m.workspace_empty_history()}
				</h2>
				<p class="mt-1 text-sm leading-6 text-muted-foreground">
					{m.workspace_empty_history_description()}
				</p>
			</section>
		{/if}
	{/snippet}
</SessionWorkspaceShell>

{#snippet RawAudioMaterial(
	material: Extract<RemoteCampaignSessionMaterial, { materialType: 'raw_audio' }>
)}
	<CampaignRecordSurface
		element="section"
		aria-labelledby="material-audio"
		variant="plain"
		class="border-y border-campaign-border py-4"
	>
		<header class="flex items-start gap-2.5">
			<Mic
				class="mt-0.5 size-4 shrink-0 text-campaign-state-processing-content"
				aria-hidden="true"
			/>
			<div class="min-w-0">
				<h2 id="material-audio" class={campaignEditorialTitleVariants({ class: 'text-xl' })}>
					{m.workspace_audio_heading()}
				</h2>
				<p class="mt-0.5 text-xs text-muted-foreground">{m.workspace_audio_description()}</p>
			</div>
		</header>

		<dl class="mt-4 grid gap-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-6">
			<div class="min-w-0">
				<dt class="text-xs font-medium text-muted-foreground">{m.workspace_audio_file()}</dt>
				<dd class="mt-0.5 truncate font-medium">
					{material.rawAudio.fileName ?? m.workspace_audio_private_recording()}
				</dd>
			</div>
			<div>
				<dt class="text-xs font-medium text-muted-foreground">{m.workspace_audio_type()}</dt>
				<dd class="mt-0.5">{material.rawAudio.contentType ?? m.workspace_audio_private_type()}</dd>
			</div>
			<div>
				<dt class="text-xs font-medium text-muted-foreground">{m.workspace_audio_duration()}</dt>
				<dd class="mt-0.5 tabular-nums">{formatDuration(material.rawAudio.durationSeconds)}</dd>
			</div>
		</dl>
	</CampaignRecordSurface>
{/snippet}
