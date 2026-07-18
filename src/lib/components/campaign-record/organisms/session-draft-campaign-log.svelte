<script lang="ts">
	import { tick } from 'svelte';
	import {
		AlertTriangle,
		ChevronDown,
		CheckCircle,
		FileClock,
		LoaderCircle,
		PencilLine,
		RotateCcw,
		Save,
		ScrollText
	} from '@lucide/svelte';

	import {
		campaignDocumentSectionTitleVariants,
		campaignEditorialTitleVariants
	} from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import CampaignAlert from '$lib/components/campaign-record/molecules/campaign-alert.svelte';
	import LocaleChangeConfirmation from '$lib/components/campaign-record/molecules/locale-change-confirmation.svelte';
	import CampaignRecordSurface from '$lib/components/campaign-record/molecules/campaign-record-surface.svelte';
	import { AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import { Label } from '$lib/components/ui/label';
	import { formatDateTime } from '$lib/i18n/format';
	import { registerLocaleChangeGuard } from '$lib/i18n/locale-switch';
	import type {
		RemoteCampaignSessionProcessingStatus,
		RemoteCampaignLogDraftRevision,
		RemoteCampaignLogDraftRevisionMetadata,
		RemoteDraftCampaignLog,
		RemoteDraftCampaignLogSectionItem,
		RemoteDraftCampaignLogSections,
		RemoteDraftCampaignLogSourceReference,
		ReadLatestCampaignLogDraftRevisionRemoteResult,
		SaveCampaignLogDraftRevisionRemoteResult
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';
	import * as m from '$lib/paraglide/messages.js';

	type ReadCampaignLogDraftRevision = (input: {
		campaignId: string;
		sessionId: string;
	}) => Promise<ReadLatestCampaignLogDraftRevisionRemoteResult>;
	type SaveCampaignLogDraftRevision = (input: {
		campaignId: string;
		sessionId: string;
		baseRevisionId: string;
		campaignLog: RemoteDraftCampaignLog;
	}) => Promise<SaveCampaignLogDraftRevisionRemoteResult>;
	type CampaignLogSaveState = 'idle' | 'submitting';
	type CampaignLogSaveOutcome = 'saved' | 'invalid' | 'stale' | 'failed' | 'unavailable';
	type CampaignLogRevisionLoadState = 'idle' | 'loading' | 'ready' | 'unavailable';
	type StaleConflictLoadIntent = 'load' | 'discard';
	type StaleConflictLoadState = 'idle' | 'loading';

	interface Props {
		campaignId?: string;
		sessionId?: string;
		campaignLog: RemoteDraftCampaignLog | null;
		processingStatus: RemoteCampaignSessionProcessingStatus | null;
		hasDraftTranscript?: boolean;
		readCampaignLogDraftRevision?: ReadCampaignLogDraftRevision;
		saveCampaignLogDraftRevision?: SaveCampaignLogDraftRevision;
		onCampaignLogDraftRevisionSaved?: (
			draftRevision: RemoteCampaignLogDraftRevision
		) => void | Promise<void>;
		onUnsavedChangesChange?: (hasUnsavedChanges: boolean) => void;
		headingLevel?: 2 | 3 | 4;
		headingId?: string;
		headingTitle?: string;
		initialDraftRevision?: RemoteCampaignLogDraftRevision;
		initialRevisionHistory?: RemoteCampaignLogDraftRevisionMetadata[];
		readyDescription?: string;
		readyDetail?: string;
		editingRevisionLabel?: string;
		editingRevisionDescription?: string;
		extraBadges?: readonly string[];
	}

	type CampaignLogTone = 'ready' | 'pending' | 'failed' | 'empty';

	interface CampaignLogState {
		badge: string;
		description: string;
		detail: string;
		tone: CampaignLogTone;
	}

	interface CampaignLogSectionDescriptor {
		key: keyof RemoteDraftCampaignLogSections;
		id: string;
		label: string;
		emptyCopy: string;
		items: readonly RemoteDraftCampaignLogSectionItem[];
		recap?: string;
		sourceReferences?: readonly RemoteDraftCampaignLogSourceReference[];
	}

	interface CampaignLogSaveFeedback {
		tone: 'status' | 'success' | 'error';
		message: string;
	}

	let {
		campaignId = undefined,
		sessionId = undefined,
		campaignLog,
		processingStatus,
		hasDraftTranscript = false,
		readCampaignLogDraftRevision = undefined,
		saveCampaignLogDraftRevision = undefined,
		onCampaignLogDraftRevisionSaved = undefined,
		onUnsavedChangesChange = undefined,
		headingLevel = 2,
		headingId = 'draft-campaign-log-heading',
		headingTitle = m.chronicle_draft_heading(),
		initialDraftRevision = undefined,
		initialRevisionHistory = undefined,
		readyDescription = undefined,
		readyDetail = undefined,
		editingRevisionLabel = m.chronicle_editing_latest(),
		editingRevisionDescription = m.chronicle_editing_description(),
		extraBadges = []
	}: Props = $props();

	let loadedDraftRevision = $state<RemoteCampaignLogDraftRevision | null>(null);
	let revisionHistory = $state<RemoteCampaignLogDraftRevisionMetadata[]>([]);
	let revisionLoadState: CampaignLogRevisionLoadState = $state('idle');
	let currentRevisionLoadKey = $state('');
	let draftSections = $state<RemoteDraftCampaignLogSections | null>(null);
	let currentEditorKey = $state('');
	let hasLocalDraftChanges = $state(false);
	let saveState: CampaignLogSaveState = $state('idle');
	let saveFeedback: CampaignLogSaveFeedback | null = $state(null);
	let staleConflictLatestRevision = $state<RemoteCampaignLogDraftRevisionMetadata | null>(null);
	let staleConflictAcknowledged = $state(false);
	let staleConflictLoadState: StaleConflictLoadState = $state('idle');
	let chronicleEditMode = $state(false);
	let selectedSection = $state<keyof RemoteDraftCampaignLogSections>('recap');
	let lastReportedUnsavedChanges = $state<boolean | null>(null);
	let localeChangeConfirmationOpen = $state(false);
	let localeChangeSaving = $state(false);
	let localeChangeSaveIssue = $state(false);
	let pendingLocaleChangeDecision = $state<{
		promise: Promise<boolean>;
		resolve: (accepted: boolean) => void;
	} | null>(null);
	const visibleCampaignLog = $derived(
		shouldHideCurrentCampaignLog(campaignLog, processingStatus) ? null : campaignLog
	);
	const currentCampaignLog = $derived(loadedDraftRevision?.campaignLog ?? visibleCampaignLog);
	const editorEnabled = $derived(
		currentCampaignLog !== null &&
			currentCampaignLog.sections !== undefined &&
			loadedDraftRevision !== null &&
			campaignId !== undefined &&
			sessionId !== undefined &&
			saveCampaignLogDraftRevision !== undefined
	);
	const sectionEditorActive = $derived(editorEnabled && chronicleEditMode);
	const campaignLogState = $derived(
		describeCampaignLog(
			currentCampaignLog,
			processingStatus,
			hasDraftTranscript,
			sectionEditorActive,
			readyDescription,
			readyDetail
		)
	);
	const visibleSections = $derived(draftSections ?? currentCampaignLog?.sections);
	const sectionDescriptors = $derived(
		visibleSections === undefined ? [] : campaignLogSections(visibleSections)
	);
	const activeSection = $derived(
		sectionDescriptors.find((section) => Object.is(section.key, selectedSection)) ??
			sectionDescriptors[0]
	);
	const updatedText = $derived(
		currentCampaignLog?.updatedAt === undefined
			? null
			: formatUpdatedAt(currentCampaignLog.updatedAt)
	);
	const uncertainties = $derived(currentCampaignLog?.uncertainties ?? []);
	const hasUnsavedChanges = $derived(editorEnabled && hasLocalDraftChanges);
	const hasStaleConflict = $derived(staleConflictLatestRevision !== null);
	const revisionLoadKey = $derived(
		`${campaignId ?? ''}:${sessionId ?? ''}:${initialDraftRevision?.revisionId ?? 'remote'}:${visibleCampaignLog?.updatedAt ?? ''}:${visibleCampaignLog?.content ?? ''}:${visibleCampaignLog?.sections === undefined ? 'simple' : 'structured'}`
	);
	const editorKey = $derived(
		`${loadedDraftRevision?.revisionId ?? ''}:${currentCampaignLog?.updatedAt ?? ''}:${currentCampaignLog?.content ?? ''}`
	);
	const headingTag = $derived(`h${headingLevel}`);

	$effect(() => {
		if (lastReportedUnsavedChanges === hasUnsavedChanges) {
			return;
		}

		lastReportedUnsavedChanges = hasUnsavedChanges;
		onUnsavedChangesChange?.(hasUnsavedChanges);
	});

	$effect(() => {
		const unregister = registerLocaleChangeGuard(requestLocaleChangeDecision);

		return () => {
			unregister();
			const pendingDecision = pendingLocaleChangeDecision;
			pendingLocaleChangeDecision = null;
			pendingDecision?.resolve(false);
		};
	});

	$effect(() => {
		if (!localeChangeConfirmationOpen && pendingLocaleChangeDecision !== null) {
			finishLocaleChangeDecision(false);
		}
	});

	$effect(() => {
		if (
			campaignId === undefined ||
			sessionId === undefined ||
			readCampaignLogDraftRevision === undefined ||
			visibleCampaignLog === null ||
			visibleCampaignLog.sections === undefined
		) {
			currentRevisionLoadKey = '';
			loadedDraftRevision = null;
			revisionHistory = [];
			revisionLoadState = 'idle';
			clearStaleConflict();
			return;
		}

		if (currentRevisionLoadKey === revisionLoadKey) {
			return;
		}

		currentRevisionLoadKey = revisionLoadKey;
		if (initialDraftRevision !== undefined) {
			loadedDraftRevision = initialDraftRevision;
			revisionHistory = initialRevisionHistory ?? [draftRevisionMetadata(initialDraftRevision)];
			revisionLoadState = 'ready';
			clearStaleConflict();
			return;
		}

		void loadDraftRevision(revisionLoadKey);
	});

	$effect(() => {
		if (currentEditorKey === editorKey) {
			return;
		}

		currentEditorKey = editorKey;
		saveState = 'idle';
		hasLocalDraftChanges = false;
		clearStaleConflict();
		draftSections =
			currentCampaignLog?.sections === undefined
				? null
				: cloneDraftCampaignLogSections(currentCampaignLog.sections);
	});

	async function loadDraftRevision(loadKey: string) {
		if (
			campaignId === undefined ||
			sessionId === undefined ||
			readCampaignLogDraftRevision === undefined
		) {
			return;
		}

		revisionLoadState = 'loading';
		if (saveFeedback?.tone !== 'success') {
			saveFeedback = null;
		}

		const result = await readCampaignLogDraftRevision({ campaignId, sessionId });
		if (currentRevisionLoadKey !== loadKey) {
			return;
		}

		if (result.ok) {
			loadedDraftRevision = result.draftRevision;
			revisionHistory = [...result.revisionHistory];
			revisionLoadState = 'ready';
			clearStaleConflict();
			return;
		}

		loadedDraftRevision = null;
		revisionHistory = [];
		revisionLoadState = 'unavailable';
		clearStaleConflict();
		saveFeedback = {
			tone: 'error',
			message: revisionReadFailureMessage(result)
		};
	}

	function shouldHideCurrentCampaignLog(
		currentCampaignLog: RemoteDraftCampaignLog | null,
		status: RemoteCampaignSessionProcessingStatus | null
	): boolean {
		return (
			currentCampaignLog !== null &&
			(status?.status === 'generating_campaign_log' ||
				(status?.status === 'failed' && status.failedStep === 'campaign_log_generation'))
		);
	}

	function describeCampaignLog(
		currentCampaignLog: RemoteDraftCampaignLog | null,
		status: RemoteCampaignSessionProcessingStatus | null,
		transcriptAvailable: boolean,
		canEdit: boolean,
		overrideDescription: string | undefined,
		overrideDetail: string | undefined
	): CampaignLogState {
		if (currentCampaignLog !== null) {
			return {
				badge: m.chronicle_draft_badge(),
				description:
					overrideDescription ??
					(canEdit ? m.chronicle_edit_description() : m.chronicle_review_description()),
				detail:
					overrideDetail ??
					(transcriptAvailable
						? m.chronicle_transcript_support()
						: m.chronicle_transcript_pending_support()),
				tone: 'ready'
			};
		}

		if (status?.status === 'generating_campaign_log') {
			return {
				badge: m.chronicle_not_available_yet(),
				description: m.chronicle_log_not_available(),
				detail: transcriptAvailable
					? m.chronicle_log_preparing()
					: m.chronicle_transcript_required(),
				tone: 'pending'
			};
		}

		if (status?.status === 'failed' && status.failedStep === 'campaign_log_generation') {
			return {
				badge: m.chronicle_unavailable(),
				description: m.chronicle_generation_failed(),
				detail: m.chronicle_generation_retry(),
				tone: 'failed'
			};
		}

		return {
			badge: m.chronicle_not_available_yet(),
			description: m.chronicle_log_not_available(),
			detail:
				status?.status === 'transcribing'
					? m.chronicle_transcript_required()
					: m.chronicle_upload_wait(),
			tone: 'empty'
		};
	}

	function campaignLogSections(
		sections: RemoteDraftCampaignLogSections
	): readonly CampaignLogSectionDescriptor[] {
		return [
			{
				key: 'recap',
				id: 'campaign-log-recap',
				label: m.chronicle_section_recap(),
				emptyCopy: m.chronicle_empty_recap(),
				items: [],
				recap: sections.recap.description,
				sourceReferences: sections.recap.sourceReferences
			},
			{
				key: 'keyEvents',
				id: 'campaign-log-key-events',
				label: m.chronicle_section_key_events(),
				emptyCopy: m.chronicle_empty_key_events(),
				items: sections.keyEvents
			},
			{
				key: 'npcsEncountered',
				id: 'campaign-log-npcs',
				label: m.chronicle_section_npcs(),
				emptyCopy: m.chronicle_empty_npcs(),
				items: sections.npcsEncountered
			},
			{
				key: 'locationsVisited',
				id: 'campaign-log-locations',
				label: m.chronicle_section_locations(),
				emptyCopy: m.chronicle_empty_locations(),
				items: sections.locationsVisited
			},
			{
				key: 'questUpdates',
				id: 'campaign-log-quests',
				label: m.chronicle_section_quests(),
				emptyCopy: m.chronicle_empty_quests(),
				items: sections.questUpdates
			},
			{
				key: 'lootRewards',
				id: 'campaign-log-loot',
				label: m.chronicle_section_loot(),
				emptyCopy: m.chronicle_empty_loot(),
				items: sections.lootRewards
			},
			{
				key: 'characterMoments',
				id: 'campaign-log-character-moments',
				label: m.chronicle_section_characters(),
				emptyCopy: m.chronicle_empty_characters(),
				items: sections.characterMoments
			},
			{
				key: 'unresolvedQuestions',
				id: 'campaign-log-questions',
				label: m.chronicle_section_questions(),
				emptyCopy: m.chronicle_empty_questions(),
				items: sections.unresolvedQuestions
			},
			{
				key: 'nextSessionHooks',
				id: 'campaign-log-hooks',
				label: m.chronicle_section_hooks(),
				emptyCopy: m.chronicle_empty_hooks(),
				items: sections.nextSessionHooks
			}
		];
	}

	function updateRecapDescription(value: string) {
		if (draftSections === null) {
			return;
		}

		draftSections = {
			...draftSections,
			recap: {
				...draftSections.recap,
				description: value
			}
		};
		hasLocalDraftChanges = true;
	}

	function updateSectionItemDescription(sectionId: string, itemIndex: number, value: string) {
		if (draftSections === null) {
			return;
		}

		switch (sectionId) {
			case 'campaign-log-key-events':
				draftSections = {
					...draftSections,
					keyEvents: draftSections.keyEvents.map((item, index) =>
						index === itemIndex ? { ...item, description: value } : item
					)
				};
				hasLocalDraftChanges = true;
				return;
			case 'campaign-log-npcs':
				draftSections = {
					...draftSections,
					npcsEncountered: draftSections.npcsEncountered.map((item, index) =>
						index === itemIndex ? { ...item, description: value } : item
					)
				};
				hasLocalDraftChanges = true;
				return;
			case 'campaign-log-locations':
				draftSections = {
					...draftSections,
					locationsVisited: draftSections.locationsVisited.map((item, index) =>
						index === itemIndex ? { ...item, description: value } : item
					)
				};
				hasLocalDraftChanges = true;
				return;
			case 'campaign-log-quests':
				draftSections = {
					...draftSections,
					questUpdates: draftSections.questUpdates.map((item, index) =>
						index === itemIndex ? { ...item, description: value } : item
					)
				};
				hasLocalDraftChanges = true;
				return;
			case 'campaign-log-loot':
				draftSections = {
					...draftSections,
					lootRewards: draftSections.lootRewards.map((item, index) =>
						index === itemIndex ? { ...item, description: value } : item
					)
				};
				hasLocalDraftChanges = true;
				return;
			case 'campaign-log-character-moments':
				draftSections = {
					...draftSections,
					characterMoments: draftSections.characterMoments.map((item, index) =>
						index === itemIndex ? { ...item, description: value } : item
					)
				};
				hasLocalDraftChanges = true;
				return;
			case 'campaign-log-questions':
				draftSections = {
					...draftSections,
					unresolvedQuestions: draftSections.unresolvedQuestions.map((item, index) =>
						index === itemIndex ? { ...item, description: value } : item
					)
				};
				hasLocalDraftChanges = true;
				return;
			case 'campaign-log-hooks':
				draftSections = {
					...draftSections,
					nextSessionHooks: draftSections.nextSessionHooks.map((item, index) =>
						index === itemIndex ? { ...item, description: value } : item
					)
				};
				hasLocalDraftChanges = true;
				return;
			default:
				return;
		}
	}

	function updateEmptySectionDescription(sectionId: string, value: string) {
		if (draftSections === null) {
			return;
		}

		switch (sectionId) {
			case 'campaign-log-loot':
				draftSections = {
					...draftSections,
					lootRewards: value.length === 0 ? [] : [{ description: value }]
				};
				hasLocalDraftChanges = true;
				return;
			case 'campaign-log-key-events':
				draftSections = {
					...draftSections,
					keyEvents: value.length === 0 ? [] : [{ description: value }]
				};
				hasLocalDraftChanges = true;
				return;
			case 'campaign-log-npcs':
				draftSections = {
					...draftSections,
					npcsEncountered: value.length === 0 ? [] : [{ description: value }]
				};
				hasLocalDraftChanges = true;
				return;
			case 'campaign-log-locations':
				draftSections = {
					...draftSections,
					locationsVisited: value.length === 0 ? [] : [{ description: value }]
				};
				hasLocalDraftChanges = true;
				return;
			case 'campaign-log-quests':
				draftSections = {
					...draftSections,
					questUpdates: value.length === 0 ? [] : [{ description: value }]
				};
				hasLocalDraftChanges = true;
				return;
			case 'campaign-log-character-moments':
				draftSections = {
					...draftSections,
					characterMoments: value.length === 0 ? [] : [{ description: value }]
				};
				hasLocalDraftChanges = true;
				return;
			case 'campaign-log-questions':
				draftSections = {
					...draftSections,
					unresolvedQuestions: value.length === 0 ? [] : [{ description: value }]
				};
				hasLocalDraftChanges = true;
				return;
			case 'campaign-log-hooks':
				draftSections = {
					...draftSections,
					nextSessionHooks: value.length === 0 ? [] : [{ description: value }]
				};
				hasLocalDraftChanges = true;
				return;
			default:
				return;
		}
	}

	function discardDraftChanges() {
		if (currentCampaignLog?.sections === undefined) {
			return;
		}

		draftSections = cloneDraftCampaignLogSections(currentCampaignLog.sections);
		hasLocalDraftChanges = false;
		clearStaleConflict();
		saveFeedback = null;
	}

	async function saveDraftRevision(): Promise<CampaignLogSaveOutcome> {
		if (
			!editorEnabled ||
			!hasUnsavedChanges ||
			saveState === 'submitting' ||
			draftSections === null ||
			currentCampaignLog === null ||
			loadedDraftRevision === null ||
			campaignId === undefined ||
			sessionId === undefined ||
			saveCampaignLogDraftRevision === undefined ||
			hasStaleConflict
		) {
			return 'unavailable';
		}

		const validationMessage = validateDraftSections(draftSections);
		if (validationMessage !== null) {
			saveFeedback = {
				tone: 'error',
				message: validationMessage
			};
			return 'invalid';
		}

		saveState = 'submitting';
		saveFeedback = {
			tone: 'status',
			message: m.chronicle_saving_revision_status()
		};

		let result: SaveCampaignLogDraftRevisionRemoteResult;
		try {
			result = await saveCampaignLogDraftRevision({
				campaignId,
				sessionId,
				baseRevisionId: loadedDraftRevision.revisionId,
				campaignLog: campaignLogForSave(currentCampaignLog, draftSections)
			});
		} catch {
			saveState = 'idle';
			clearStaleConflict();
			saveFeedback = {
				tone: 'error',
				message: m.chronicle_save_invalid()
			};
			return 'failed';
		}

		saveState = 'idle';

		if (result.ok) {
			loadedDraftRevision = result.draftRevision;
			revisionHistory = [...result.revisionHistory];
			draftSections =
				result.draftRevision.campaignLog.sections === undefined
					? null
					: cloneDraftCampaignLogSections(result.draftRevision.campaignLog.sections);
			hasLocalDraftChanges = false;
			clearStaleConflict();
			saveFeedback = {
				tone: 'success',
				message: m.chronicle_revision_saved()
			};
			await onCampaignLogDraftRevisionSaved?.(result.draftRevision);
			void focusSavedDraftRevisionStatus();
			return 'saved';
		}

		if (result.code === 'STALE_DRAFT_REVISION') {
			staleConflictLatestRevision = result.latestRevision;
			staleConflictAcknowledged = false;
			saveFeedback = null;
			void focusStaleDraftRevisionConflict();
			return 'stale';
		}

		clearStaleConflict();
		saveFeedback = {
			tone: 'error',
			message: saveFailureMessage(result)
		};
		return 'failed';
	}

	function requestLocaleChangeDecision(): boolean | Promise<boolean> {
		if (!hasUnsavedChanges) {
			return true;
		}

		if (pendingLocaleChangeDecision !== null) {
			return pendingLocaleChangeDecision.promise;
		}

		let resolveDecision: (accepted: boolean) => void = () => undefined;
		const promise = new Promise<boolean>((resolve) => {
			resolveDecision = resolve;
		});
		pendingLocaleChangeDecision = { promise, resolve: resolveDecision };
		localeChangeSaveIssue = false;
		localeChangeConfirmationOpen = true;
		return promise;
	}

	async function saveBeforeLocaleChange() {
		if (localeChangeSaving) {
			return;
		}

		localeChangeSaving = true;
		localeChangeSaveIssue = false;
		const outcome = await saveDraftRevision();
		localeChangeSaving = false;

		if (outcome === 'saved') {
			finishLocaleChangeDecision(true);
			return;
		}

		localeChangeSaveIssue = true;
	}

	function keepEditingAfterLocaleChangeRequest() {
		finishLocaleChangeDecision(false);
	}

	function discardBeforeLocaleChange() {
		discardDraftChanges();
		finishLocaleChangeDecision(true);
	}

	function finishLocaleChangeDecision(accepted: boolean) {
		const pendingDecision = pendingLocaleChangeDecision;
		if (pendingDecision === null) {
			return;
		}

		pendingLocaleChangeDecision = null;
		localeChangeConfirmationOpen = false;
		localeChangeSaving = false;
		localeChangeSaveIssue = false;
		pendingDecision.resolve(accepted);
	}

	async function loadLatestDraftAfterStaleConflict(intent: StaleConflictLoadIntent) {
		if (
			campaignId === undefined ||
			sessionId === undefined ||
			readCampaignLogDraftRevision === undefined ||
			staleConflictLoadState === 'loading'
		) {
			return;
		}

		staleConflictLoadState = 'loading';
		saveFeedback = {
			tone: 'status',
			message: intent === 'discard' ? m.chronicle_discard_loading() : m.chronicle_loading_latest()
		};

		const result = await readCampaignLogDraftRevision({ campaignId, sessionId });
		staleConflictLoadState = 'idle';

		if (!result.ok) {
			saveFeedback = {
				tone: 'error',
				message: revisionReadFailureMessage(result)
			};
			void focusStaleDraftRevisionConflict();
			return;
		}

		loadedDraftRevision = result.draftRevision;
		revisionHistory = [...result.revisionHistory];
		draftSections =
			result.draftRevision.campaignLog.sections === undefined
				? null
				: cloneDraftCampaignLogSections(result.draftRevision.campaignLog.sections);
		hasLocalDraftChanges = false;
		clearStaleConflict();
		saveFeedback = {
			tone: 'success',
			message: intent === 'discard' ? m.chronicle_discard_loaded() : m.chronicle_latest_loaded()
		};
		void focusSavedDraftRevisionStatus();
	}

	function keepLocalTextVisibleAfterStaleConflict() {
		staleConflictAcknowledged = true;
	}

	function clearStaleConflict() {
		staleConflictLatestRevision = null;
		staleConflictAcknowledged = false;
		staleConflictLoadState = 'idle';
	}

	function campaignLogForSave(
		sourceCampaignLog: RemoteDraftCampaignLog,
		sections: RemoteDraftCampaignLogSections
	): RemoteDraftCampaignLog {
		const draftCampaignLog: RemoteDraftCampaignLog = {
			content: sections.recap.description,
			schemaVersion: 'campaign_log.v1',
			language: sourceCampaignLog.language ?? 'fr',
			isOfficial: false,
			sections,
			uncertainties: sourceCampaignLog.uncertainties ?? []
		};

		if (sourceCampaignLog.title !== undefined) {
			draftCampaignLog.title = sourceCampaignLog.title;
		}
		if (sourceCampaignLog.updatedAt !== undefined) {
			draftCampaignLog.updatedAt = sourceCampaignLog.updatedAt;
		}
		if (sourceCampaignLog.sourceTranscriptReferenceId !== undefined) {
			draftCampaignLog.sourceTranscriptReferenceId = sourceCampaignLog.sourceTranscriptReferenceId;
		}

		return draftCampaignLog;
	}

	function validateDraftSections(sections: RemoteDraftCampaignLogSections): string | null {
		if (sections.recap.description.trim().length === 0) {
			return m.chronicle_validation_recap();
		}

		const invalidSection = [
			{ label: m.chronicle_section_key_events(), items: sections.keyEvents },
			{ label: m.chronicle_section_npcs(), items: sections.npcsEncountered },
			{ label: m.chronicle_section_locations(), items: sections.locationsVisited },
			{ label: m.chronicle_section_quests(), items: sections.questUpdates },
			{ label: m.chronicle_section_loot(), items: sections.lootRewards },
			{ label: m.chronicle_section_characters(), items: sections.characterMoments },
			{ label: m.chronicle_section_questions(), items: sections.unresolvedQuestions },
			{ label: m.chronicle_section_hooks(), items: sections.nextSessionHooks }
		].find((section) => section.items.some((item) => item.description.trim().length === 0));

		if (invalidSection !== undefined) {
			return m.chronicle_validation_section({ section: invalidSection.label });
		}

		return null;
	}

	function saveFailureMessage(
		result: Exclude<SaveCampaignLogDraftRevisionRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return m.chronicle_save_members_only();
			case 'INVALID_INPUT':
				return m.chronicle_save_invalid();
			case 'SESSION_NOT_FOUND':
				return m.chronicle_save_session_missing();
			case 'DRAFT_CAMPAIGN_LOG_UNAVAILABLE':
				return m.chronicle_save_unavailable();
			case 'STALE_DRAFT_REVISION':
				return m.chronicle_save_stale();
		}
	}

	function revisionReadFailureMessage(
		result: Exclude<ReadLatestCampaignLogDraftRevisionRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return m.chronicle_revision_members_only();
			case 'INVALID_INPUT':
				return m.chronicle_revision_invalid();
			case 'SESSION_NOT_FOUND':
				return m.chronicle_session_missing();
			case 'DRAFT_CAMPAIGN_LOG_UNAVAILABLE':
				return m.chronicle_revision_unavailable();
		}
	}

	async function focusSavedDraftRevisionStatus() {
		await tick();
		document.getElementById('campaign-log-draft-revision-saved-status')?.focus();
	}

	async function beginChronicleEditing() {
		chronicleEditMode = true;
		await tick();

		if (activeSection === undefined) {
			return;
		}

		const editorId =
			activeSection.recap !== undefined
				? `${activeSection.id}-editor`
				: activeSection.items.length > 0
					? `${activeSection.id}-item-0-editor`
					: `${activeSection.id}-empty-editor`;
		document.getElementById(editorId)?.focus();
	}

	async function focusStaleDraftRevisionConflict() {
		await tick();
		document.getElementById('campaign-log-draft-revision-stale-conflict')?.focus();
	}

	function cloneDraftCampaignLogSections(
		sections: RemoteDraftCampaignLogSections
	): RemoteDraftCampaignLogSections {
		return {
			recap: {
				...sections.recap,
				sourceReferences:
					sections.recap.sourceReferences === undefined
						? undefined
						: sections.recap.sourceReferences.map((sourceReference) => ({ ...sourceReference }))
			},
			keyEvents: cloneDraftCampaignLogSectionItems(sections.keyEvents),
			npcsEncountered: cloneDraftCampaignLogSectionItems(sections.npcsEncountered),
			locationsVisited: cloneDraftCampaignLogSectionItems(sections.locationsVisited),
			questUpdates: cloneDraftCampaignLogSectionItems(sections.questUpdates),
			lootRewards: cloneDraftCampaignLogSectionItems(sections.lootRewards),
			characterMoments: cloneDraftCampaignLogSectionItems(sections.characterMoments),
			unresolvedQuestions: cloneDraftCampaignLogSectionItems(sections.unresolvedQuestions),
			nextSessionHooks: cloneDraftCampaignLogSectionItems(sections.nextSessionHooks)
		};
	}

	function cloneDraftCampaignLogSectionItems(
		items: readonly RemoteDraftCampaignLogSectionItem[]
	): RemoteDraftCampaignLogSectionItem[] {
		return items.map((item) => ({
			...item,
			involvedNames: item.involvedNames === undefined ? undefined : [...item.involvedNames],
			sourceReferences:
				item.sourceReferences === undefined
					? undefined
					: item.sourceReferences.map((sourceReference) => ({ ...sourceReference }))
		}));
	}

	function draftRevisionMetadata(
		revision: RemoteCampaignLogDraftRevision
	): RemoteCampaignLogDraftRevisionMetadata {
		return {
			campaignId: revision.campaignId,
			sessionId: revision.sessionId,
			revisionId: revision.revisionId,
			origin: revision.origin,
			createdAt: revision.createdAt,
			...(revision.createdBy === undefined ? {} : { createdBy: revision.createdBy })
		};
	}

	function revisionOriginText(revision: RemoteCampaignLogDraftRevisionMetadata): string {
		switch (revision.origin) {
			case 'generated':
				return m.chronicle_origin_generated();
			case 'correction_started':
				return m.chronicle_origin_correction();
			case 'member_saved':
				return m.chronicle_origin_saved();
		}
	}

	function revisionActorText(revision: RemoteCampaignLogDraftRevisionMetadata): string {
		return revision.createdBy === undefined
			? m.chronicle_actor_system()
			: m.chronicle_actor_member();
	}

	function latestRevisionConflictText(revision: RemoteCampaignLogDraftRevisionMetadata): string {
		return m.chronicle_latest_saved_by({
			actor: revisionActorText(revision),
			date: formatUpdatedAt(revision.createdAt)
		});
	}

	function editingRevisionText(): string {
		return `${editingRevisionLabel}.`;
	}

	function revisionTimelineText(
		revision: RemoteCampaignLogDraftRevisionMetadata,
		revisionIndex: number
	): string {
		const position = revisionIndex === 0 ? m.chronicle_latest_saved() : m.chronicle_earlier_saved();
		return m.chronicle_revision_timeline({
			position,
			origin: revisionOriginText(revision),
			actor: revisionActorText(revision),
			date: formatUpdatedAt(revision.createdAt)
		});
	}

	function formatUpdatedAt(value: string): string {
		const parsed = new Date(value);

		if (Number.isNaN(parsed.getTime())) {
			return value;
		}

		return formatDateTime(parsed, { timeZone: 'UTC' });
	}

	function stateToneClass(tone: CampaignLogTone): string {
		switch (tone) {
			case 'ready':
				return 'text-campaign-accent-content';
			case 'pending':
				return 'text-campaign-state-processing-content';
			case 'failed':
				return 'text-campaign-state-blocked-content';
			case 'empty':
				return 'text-campaign-content-muted';
		}
	}

	function itemLabel(item: RemoteDraftCampaignLogSectionItem): string | null {
		return item.title ?? item.name ?? null;
	}

	function sectionPreview(section: CampaignLogSectionDescriptor): string {
		if (section.recap !== undefined) {
			return section.recap;
		}

		return section.items[0]?.description ?? section.emptyCopy;
	}

	function confidenceText(confidence: RemoteDraftCampaignLogSectionItem['confidence']): string {
		if (confidence === undefined) {
			return '';
		}

		return m.chronicle_confidence({ confidence });
	}

	function sourceReferenceLabels(
		sourceReferences: readonly RemoteDraftCampaignLogSourceReference[] | undefined
	): readonly string[] {
		if (sourceReferences === undefined) {
			return [];
		}

		return sourceReferences
			.map(sourceReferenceLabel)
			.filter((label): label is string => label !== null);
	}

	function sourceReferenceLabel(
		sourceReference: RemoteDraftCampaignLogSourceReference
	): string | null {
		const range = sourceRangeText(sourceReference);

		if (range !== null) {
			return m.chronicle_evidence_range({ range });
		}

		if (sourceReference.transcriptSegmentId !== undefined) {
			return m.chronicle_evidence_segment();
		}

		return null;
	}

	function sourceRangeText(sourceReference: RemoteDraftCampaignLogSourceReference): string | null {
		if (
			sourceReference.startOffsetSeconds === undefined ||
			sourceReference.endOffsetSeconds === undefined
		) {
			return null;
		}

		return `${formatOffset(sourceReference.startOffsetSeconds)}-${formatOffset(
			sourceReference.endOffsetSeconds
		)}`;
	}

	function formatOffset(seconds: number): string {
		const totalSeconds = Math.max(0, Math.floor(seconds));
		const minutes = Math.floor(totalSeconds / 60);
		const remainingSeconds = totalSeconds % 60;

		return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
	}
</script>

{#snippet ChronicleEditActions(mobile: boolean)}
	<Button
		type="button"
		class={mobile ? 'w-full' : undefined}
		aria-label={mobile ? m.chronicle_save_section_changes() : undefined}
		disabled={!hasUnsavedChanges || saveState === 'submitting' || hasStaleConflict}
		onclick={() => void saveDraftRevision()}
	>
		{#if saveState === 'submitting'}
			<LoaderCircle data-icon="inline-start" class="size-4" aria-hidden="true" />
			<span>{m.chronicle_saving_revision()}</span>
		{:else}
			<Save data-icon="inline-start" class="size-4" aria-hidden="true" />
			<span>{m.chronicle_save_revision()}</span>
		{/if}
	</Button>
	<Button
		type="button"
		variant="outline"
		class={mobile ? 'w-full' : undefined}
		aria-label={mobile ? m.chronicle_discard_section_changes() : undefined}
		disabled={!hasUnsavedChanges || saveState === 'submitting' || hasStaleConflict}
		onclick={discardDraftChanges}
	>
		<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
		<span>{m.chronicle_discard_changes()}</span>
	</Button>
	<Button
		type="button"
		variant="ghost"
		class={mobile ? 'w-full' : undefined}
		aria-label={mobile ? m.chronicle_finish_editing() : undefined}
		disabled={hasUnsavedChanges || saveState === 'submitting'}
		onclick={() => {
			chronicleEditMode = false;
		}}
	>
		<ScrollText data-icon="inline-start" class="size-4" aria-hidden="true" />
		<span>{m.chronicle_return_reading()}</span>
	</Button>
{/snippet}

<LocaleChangeConfirmation
	bind:open={localeChangeConfirmationOpen}
	saving={localeChangeSaving}
	saveIssue={localeChangeSaveIssue}
	onSaveAndContinue={saveBeforeLocaleChange}
	onKeepEditing={keepEditingAfterLocaleChangeRequest}
	onDiscardAndContinue={discardBeforeLocaleChange}
/>

<CampaignRecordSurface aria-labelledby={headingId} class="overflow-clip">
	<header class="border-b border-campaign-record-border px-4 py-5 sm:px-7 sm:py-6">
		<div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
			<div class="min-w-0">
				<p
					class="text-[0.6875rem] leading-4 font-semibold tracking-kicker text-campaign-content-muted uppercase"
				>
					{m.chronicle_kicker()}
				</p>
				<svelte:element
					this={headingTag}
					id={headingId}
					class={campaignEditorialTitleVariants({
						class: 'mt-2 text-2xl leading-tight sm:text-3xl'
					})}
				>
					{headingTitle}
				</svelte:element>
			</div>

			<div class="min-w-0 sm:max-w-64 sm:text-right">
				<p
					class={[
						'inline-flex items-center gap-2 text-xs leading-5 font-semibold tracking-label uppercase',
						stateToneClass(campaignLogState.tone)
					]}
				>
					{#if campaignLogState.tone === 'failed'}
						<AlertTriangle class="size-3.5 shrink-0" aria-hidden="true" />
					{:else if campaignLogState.tone === 'pending'}
						<FileClock class="size-3.5 shrink-0" aria-hidden="true" />
					{:else}
						<ScrollText class="size-3.5 shrink-0" aria-hidden="true" />
					{/if}
					<span>{campaignLogState.badge}</span>
				</p>
				{#if loadedDraftRevision !== null}
					<p class="mt-1 text-xs leading-5 text-campaign-content-muted">
						{m.chronicle_latest_saved()}
					</p>
				{:else if currentCampaignLog !== null}
					<p class="mt-1 text-xs leading-5 text-campaign-content-muted">
						{m.chronicle_generated_material()}
					</p>
				{/if}
				{#each extraBadges as badge (badge)}
					<p class="text-xs leading-5 text-campaign-content-muted">{badge}</p>
				{/each}
			</div>
		</div>

		<div class="mt-5 max-w-record space-y-1">
			<p class="font-serif text-record-body leading-record text-campaign-record-content">
				{campaignLogState.description}
			</p>
			<p class="text-sm leading-6 text-campaign-content-muted">{campaignLogState.detail}</p>
			{#if currentCampaignLog !== null && (currentCampaignLog.language || updatedText)}
				<p class="pt-1 text-xs leading-5 text-campaign-content-muted" data-tabular>
					{currentCampaignLog.language ?? m.chronicle_draft_language()}{#if updatedText}
						· {m.chronicle_updated({ date: updatedText })}{/if}
				</p>
			{/if}
		</div>
	</header>

	{#if revisionLoadState === 'loading'}
		<p
			role="status"
			class="flex gap-2 border-b border-campaign-record-border px-4 py-3 text-sm leading-6 text-campaign-content-muted sm:px-7"
		>
			<LoaderCircle class="mt-1 size-4 shrink-0" aria-hidden="true" />
			<span>{m.chronicle_loading_latest()}</span>
		</p>
	{/if}

	{#if editorEnabled && loadedDraftRevision !== null}
		<section
			aria-label={m.chronicle_editing_status()}
			class="border-b border-campaign-record-border"
		>
			<div class="space-y-3 px-4 py-4 sm:px-7">
				<div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
					<div class="min-w-0 space-y-1">
						<p class="text-sm leading-6 font-semibold text-campaign-record-content">
							{chronicleEditMode ? editingRevisionText() : m.chronicle_reviewing_latest()}
						</p>
						<p class="text-sm leading-6 text-campaign-content-muted">
							{chronicleEditMode ? editingRevisionDescription : m.chronicle_read_guidance()}
						</p>
						{#if hasUnsavedChanges}
							<p class="text-sm leading-6 font-medium text-campaign-accent-content">
								{m.chronicle_unsaved_private()}
							</p>
						{/if}
					</div>
					<div class={['flex flex-col gap-2 sm:flex-row', chronicleEditMode && 'hidden sm:flex']}>
						{#if chronicleEditMode}
							{@render ChronicleEditActions(false)}
						{:else}
							<Button type="button" onclick={() => void beginChronicleEditing()}>
								<PencilLine data-icon="inline-start" class="size-4" aria-hidden="true" />
								<span>{m.chronicle_edit_action()}</span>
							</Button>
						{/if}
					</div>
				</div>

				{#if staleConflictLatestRevision !== null}
					<CampaignAlert
						id="campaign-log-draft-revision-stale-conflict"
						role="alert"
						tabindex={-1}
						tone="draft"
						class="outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
					>
						<AlertTriangle class="size-4" aria-hidden="true" />
						<AlertTitle role="heading" aria-level={headingLevel + 1}>
							{m.chronicle_stale_heading()}
						</AlertTitle>
						<AlertDescription class="space-y-3">
							<p>{m.chronicle_stale_local_preserved()}</p>
							<p class="break-words">{latestRevisionConflictText(staleConflictLatestRevision)}</p>
							{#if staleConflictAcknowledged}
								<p>{m.chronicle_stale_kept()}</p>
							{/if}
							<div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
								<Button
									type="button"
									disabled={staleConflictLoadState === 'loading'}
									onclick={() => void loadLatestDraftAfterStaleConflict('load')}
								>
									{#if staleConflictLoadState === 'loading'}
										<LoaderCircle data-icon="inline-start" class="size-4" aria-hidden="true" />
									{:else}
										<FileClock data-icon="inline-start" class="size-4" aria-hidden="true" />
									{/if}
									<span>{m.chronicle_load_latest()}</span>
								</Button>
								<Button
									type="button"
									variant="outline"
									disabled={staleConflictLoadState === 'loading'}
									onclick={keepLocalTextVisibleAfterStaleConflict}
								>
									<ScrollText data-icon="inline-start" class="size-4" aria-hidden="true" />
									<span>{m.chronicle_keep_local()}</span>
								</Button>
								<Button
									type="button"
									variant="outline"
									disabled={staleConflictLoadState === 'loading'}
									onclick={() => void loadLatestDraftAfterStaleConflict('discard')}
								>
									<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
									<span>{m.chronicle_discard_local()}</span>
								</Button>
							</div>
						</AlertDescription>
					</CampaignAlert>
				{/if}

				{#if saveFeedback !== null}
					{#if saveFeedback.tone === 'success'}
						<p
							id="campaign-log-draft-revision-saved-status"
							role="status"
							tabindex="-1"
							class="flex gap-2 text-sm leading-6 text-campaign-state-official-content outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
						>
							<CheckCircle class="mt-1 size-4 shrink-0" aria-hidden="true" />
							<span>{saveFeedback.message}</span>
						</p>
					{:else if saveFeedback.tone === 'error'}
						<CampaignAlert role="alert" tone="blocked" class="py-2">
							<AlertDescription>{saveFeedback.message}</AlertDescription>
						</CampaignAlert>
					{:else}
						<p role="status" class="text-sm leading-6 text-muted-foreground">
							{saveFeedback.message}
						</p>
					{/if}
				{/if}

				{#if revisionHistory.length > 0}
					<div class="border-t border-campaign-record-border pt-3">
						<p class="text-xs font-semibold tracking-normal text-campaign-content-muted">
							{m.chronicle_saved_timeline()}
						</p>
						<ul class="mt-1 space-y-1 text-xs leading-5 text-campaign-content-muted">
							{#each revisionHistory as revision, revisionIndex (revision.revisionId)}
								<li class="break-words">
									{revisionTimelineText(revision, revisionIndex)}
								</li>
							{/each}
						</ul>
					</div>
				{/if}
			</div>
		</section>
	{:else if saveFeedback !== null && saveFeedback.tone === 'error'}
		<CampaignAlert role="alert" tone="blocked" class="m-4 py-2 sm:m-7">
			<AlertDescription>{saveFeedback.message}</AlertDescription>
		</CampaignAlert>
	{/if}

	{#if currentCampaignLog !== null && currentCampaignLog.sections !== undefined}
		<nav
			aria-label={m.chronicle_section_overview()}
			class="hidden min-w-0 border-b border-campaign-record-border px-4 py-3 sm:block sm:px-7"
		>
			<p class="text-xs font-semibold tracking-label text-campaign-content-muted uppercase">
				{m.chronicle_sections_review()}
			</p>
			<ol class="mt-3 grid gap-x-5 gap-y-2 md:grid-cols-3">
				{#each sectionDescriptors as section, sectionIndex (section.key)}
					<li class="min-w-0 border-t border-campaign-record-border pt-2">
						<a
							href={`#${section.id}`}
							onclick={() => {
								selectedSection = section.key;
							}}
							class="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-2 text-xs leading-5 text-campaign-record-content underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
						>
							<span
								aria-hidden="true"
								class="font-semibold text-campaign-content-muted"
								data-tabular>{String(sectionIndex + 1).padStart(2, '0')}</span
							>
							<span>{section.label}</span>
						</a>
					</li>
				{/each}
			</ol>
		</nav>
	{/if}

	{#if uncertainties.length > 0}
		<section
			aria-labelledby="campaign-log-uncertainties"
			class="min-w-0 border-b border-campaign-record-border px-4 py-4 sm:px-7"
		>
			<h3
				id="campaign-log-uncertainties"
				class="text-xs font-semibold tracking-label text-campaign-accent-content uppercase"
			>
				{m.chronicle_needs_review()}
			</h3>
			<ul class="mt-2 max-w-record space-y-2">
				{#each uncertainties as uncertainty, uncertaintyIndex (uncertaintyIndex)}
					{@const sourceLabels = sourceReferenceLabels(uncertainty.sourceReferences)}
					<li class="font-serif text-base leading-record break-words text-campaign-record-content">
						{uncertainty.description}
						{#if sourceLabels.length > 0}
							<p
								class="mt-1 font-sans text-xs leading-5 break-words text-campaign-state-processing-content"
							>
								{#each sourceLabels as sourceLabel, sourceIndex (sourceIndex)}
									<span>{sourceLabel}</span>{#if sourceIndex < sourceLabels.length - 1}
										<span aria-hidden="true"> · </span>
									{/if}
								{/each}
							</p>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if currentCampaignLog !== null && currentCampaignLog.sections !== undefined}
		<div aria-label={m.chronicle_sections_label()}>
			{#each sectionDescriptors as section, sectionIndex (section.key)}
				{@const expanded = Object.is(section.key, selectedSection)}
				<section
					aria-labelledby={section.id}
					data-chronicle-section-index={String(sectionIndex + 1).padStart(2, '0')}
					class="grid min-w-0 grid-cols-[3rem_minmax(0,1fr)] border-b border-campaign-record-border last:border-b-0 sm:grid-cols-[4.25rem_minmax(0,1fr)]"
				>
					<div
						aria-hidden="true"
						class="border-r border-campaign-record-border px-2 py-4 text-center text-xs leading-6 font-semibold tracking-kicker text-campaign-content-muted sm:py-5"
						data-tabular
					>
						{String(sectionIndex + 1).padStart(2, '0')}
					</div>

					<div class="min-w-0 px-4 py-4 sm:px-6 sm:py-5">
						<h3 id={section.id}>
							<button
								type="button"
								aria-expanded={expanded}
								aria-controls={`${section.id}-content`}
								class="flex w-full items-center justify-between gap-3 rounded-sm text-left text-campaign-record-content outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
								onclick={() => {
									selectedSection = section.key;
								}}
							>
								<span class={campaignDocumentSectionTitleVariants()}>{section.label}</span>
								<ChevronDown
									class={[
										'size-4 shrink-0 text-campaign-content-muted transition-transform',
										expanded && 'rotate-180'
									]}
									aria-hidden="true"
								/>
							</button>
						</h3>

						{#if expanded}
							<div id={`${section.id}-content`} class="max-w-record pt-2">
								{#if section.recap !== undefined}
									{@const sourceLabels = sourceReferenceLabels(section.sourceReferences)}
									{#if sectionEditorActive}
										<div class="space-y-2">
											<Label for={`${section.id}-editor`}>
												{m.chronicle_section_recap()}
											</Label>
											<textarea
												id={`${section.id}-editor`}
												class="min-h-32 w-full resize-y rounded-sm border border-campaign-border-input bg-transparent px-3 py-2 font-serif text-base leading-record text-campaign-record-content outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
												value={section.recap}
												disabled={saveState === 'submitting'}
												aria-invalid={saveFeedback?.tone === 'error'}
												oninput={(event) => updateRecapDescription(event.currentTarget.value)}
											></textarea>
										</div>
									{:else}
										<p
											class="font-serif text-record-body leading-record-relaxed break-words whitespace-pre-wrap text-campaign-record-content"
										>
											{section.recap}
										</p>
									{/if}
									{#if sourceLabels.length > 0}
										<p
											class="mt-2 font-sans text-xs leading-5 break-words text-campaign-state-processing-content"
										>
											{#each sourceLabels as sourceLabel, sourceIndex (sourceIndex)}
												<span>{sourceLabel}</span>{#if sourceIndex < sourceLabels.length - 1}
													<span aria-hidden="true"> · </span>
												{/if}
											{/each}
										</p>
									{/if}
								{:else if section.items.length > 0}
									<ol class="space-y-4">
										{#each section.items as item, itemIndex (itemIndex)}
											{@const sourceLabels = sourceReferenceLabels(item.sourceReferences)}
											<li class="min-w-0">
												{#if itemLabel(item) !== null}
													<p
														class="font-serif text-base leading-6 font-semibold break-words text-campaign-record-content"
													>
														{itemLabel(item)}
													</p>
												{/if}
												{#if sectionEditorActive}
													<div class="mt-2 space-y-2">
														<Label for={`${section.id}-item-${itemIndex}-editor`}>
															{m.chronicle_item_description({
																section: section.label,
																number: itemIndex + 1
															})}
														</Label>
														<textarea
															id={`${section.id}-item-${itemIndex}-editor`}
															class="min-h-28 w-full resize-y rounded-sm border border-campaign-border-input bg-transparent px-3 py-2 font-serif text-base leading-record text-campaign-record-content outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
															value={item.description}
															disabled={saveState === 'submitting'}
															aria-invalid={saveFeedback?.tone === 'error'}
															oninput={(event) =>
																updateSectionItemDescription(
																	section.id,
																	itemIndex,
																	event.currentTarget.value
																)}
														></textarea>
													</div>
												{:else}
													<p
														class="mt-1 font-serif text-record-body leading-record-relaxed break-words whitespace-pre-wrap text-campaign-record-content"
													>
														{item.description}
													</p>
												{/if}
												{#if item.involvedNames !== undefined || item.confidence !== undefined}
													<p
														class="mt-1 font-sans text-xs leading-5 break-words text-campaign-content-muted"
													>
														{#if item.involvedNames !== undefined}
															{m.chronicle_involved({ names: item.involvedNames.join(', ') })}
														{/if}
														{#if item.involvedNames !== undefined && item.confidence !== undefined}
															·
														{/if}
														{confidenceText(item.confidence)}
													</p>
												{/if}
												{#if sourceLabels.length > 0}
													<p
														class="mt-1 font-sans text-xs leading-5 break-words text-campaign-state-processing-content"
													>
														{#each sourceLabels as sourceLabel, sourceIndex (sourceIndex)}
															<span>{sourceLabel}</span>{#if sourceIndex < sourceLabels.length - 1}
																<span aria-hidden="true"> · </span>
															{/if}
														{/each}
													</p>
												{/if}
											</li>
										{/each}
									</ol>
								{:else if sectionEditorActive}
									<div class="space-y-2">
										<Label for={`${section.id}-empty-editor`}>
											{m.chronicle_section_notes({ section: section.label })}
										</Label>
										<textarea
											id={`${section.id}-empty-editor`}
											class="min-h-28 w-full resize-y rounded-sm border border-campaign-border-input bg-transparent px-3 py-2 font-serif text-base leading-record text-campaign-record-content outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
											value=""
											disabled={saveState === 'submitting'}
											placeholder={section.emptyCopy}
											oninput={(event) =>
												updateEmptySectionDescription(section.id, event.currentTarget.value)}
										></textarea>
									</div>
								{:else}
									<p class="font-serif text-base leading-record text-campaign-content-muted">
										{section.emptyCopy}
									</p>
								{/if}

								{#if sectionEditorActive}
									<div
										role="group"
										aria-label={m.chronicle_mobile_actions()}
										class="mt-4 grid gap-2 border-t border-campaign-record-border pt-3 sm:hidden"
									>
										<p class="text-xs leading-5 text-campaign-content-muted">
											{hasUnsavedChanges
												? m.chronicle_unsaved_mobile()
												: m.chronicle_no_unsaved_mobile()}
										</p>
										{@render ChronicleEditActions(true)}
									</div>
								{/if}
							</div>
						{:else}
							<p
								class="line-clamp-2 max-w-record pt-2 font-serif text-base leading-record text-campaign-content-muted"
							>
								{sectionPreview(section)}
							</p>
						{/if}
					</div>
				</section>
			{/each}
		</div>
	{:else if currentCampaignLog !== null}
		<div class="px-4 py-5 sm:px-7 sm:py-6">
			<p
				class="max-w-record font-serif text-record-body leading-record-relaxed break-words whitespace-pre-wrap text-campaign-record-content"
			>
				{currentCampaignLog.content}
			</p>
		</div>
	{/if}
</CampaignRecordSurface>
