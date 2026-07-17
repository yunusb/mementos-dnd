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
	import CampaignRecordSurface from '$lib/components/campaign-record/molecules/campaign-record-surface.svelte';
	import { AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import { Label } from '$lib/components/ui/label';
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
		headingTitle = 'Draft campaign log',
		initialDraftRevision = undefined,
		initialRevisionHistory = undefined,
		readyDescription = undefined,
		readyDetail = undefined,
		editingRevisionLabel = 'Editing latest saved draft',
		editingRevisionDescription = 'Saving creates a new draft revision for the table.',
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
				badge: 'Draft, not official',
				description:
					overrideDescription ??
					(canEdit
						? 'Edit sections and save a new draft revision for the table.'
						: 'Review generated sections before editing or publication.'),
				detail:
					overrideDetail ??
					(transcriptAvailable
						? 'Use the draft transcript below as supporting material.'
						: 'Review against the transcript when it becomes available.'),
				tone: 'ready'
			};
		}

		if (status?.status === 'generating_campaign_log') {
			return {
				badge: 'Not available yet',
				description: 'Campaign log is not available yet.',
				detail: transcriptAvailable
					? 'The draft transcript is ready. The campaign log is being prepared.'
					: 'A draft transcript is needed before the campaign log can be generated.',
				tone: 'pending'
			};
		}

		if (status?.status === 'failed' && status.failedStep === 'campaign_log_generation') {
			return {
				badge: 'Unavailable',
				description: 'Campaign-log generation failed. No draft campaign log is available.',
				detail:
					'Retry campaign-log generation from the processing status panel. The existing draft transcript remains available below.',
				tone: 'failed'
			};
		}

		return {
			badge: 'Not available yet',
			description: 'Campaign log is not available yet.',
			detail:
				status?.status === 'transcribing'
					? 'A draft transcript is needed before the campaign log can be generated.'
					: 'Upload audio and wait for processing to produce a draft campaign log.',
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
				label: 'Recap',
				emptyCopy: 'No recap was detected in this draft.',
				items: [],
				recap: sections.recap.description,
				sourceReferences: sections.recap.sourceReferences
			},
			{
				key: 'keyEvents',
				id: 'campaign-log-key-events',
				label: 'Key events',
				emptyCopy: 'No key events detected in this draft.',
				items: sections.keyEvents
			},
			{
				key: 'npcsEncountered',
				id: 'campaign-log-npcs',
				label: 'NPCs encountered',
				emptyCopy: 'No NPCs detected in this draft.',
				items: sections.npcsEncountered
			},
			{
				key: 'locationsVisited',
				id: 'campaign-log-locations',
				label: 'Locations visited',
				emptyCopy: 'No locations detected in this draft.',
				items: sections.locationsVisited
			},
			{
				key: 'questUpdates',
				id: 'campaign-log-quests',
				label: 'Quest updates',
				emptyCopy: 'No quest updates detected in this draft.',
				items: sections.questUpdates
			},
			{
				key: 'lootRewards',
				id: 'campaign-log-loot',
				label: 'Loot / rewards',
				emptyCopy: 'No loot or rewards detected in this draft.',
				items: sections.lootRewards
			},
			{
				key: 'characterMoments',
				id: 'campaign-log-character-moments',
				label: 'Character moments',
				emptyCopy: 'No character moments detected in this draft.',
				items: sections.characterMoments
			},
			{
				key: 'unresolvedQuestions',
				id: 'campaign-log-questions',
				label: 'Unresolved questions',
				emptyCopy: 'No unresolved questions detected in this draft.',
				items: sections.unresolvedQuestions
			},
			{
				key: 'nextSessionHooks',
				id: 'campaign-log-hooks',
				label: 'Next-session hooks',
				emptyCopy: 'No next-session hooks detected in this draft.',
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

	async function saveDraftRevision() {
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
			return;
		}

		const validationMessage = validateDraftSections(draftSections);
		if (validationMessage !== null) {
			saveFeedback = {
				tone: 'error',
				message: validationMessage
			};
			return;
		}

		saveState = 'submitting';
		saveFeedback = {
			tone: 'status',
			message: 'Saving draft revision...'
		};

		const result = await saveCampaignLogDraftRevision({
			campaignId,
			sessionId,
			baseRevisionId: loadedDraftRevision.revisionId,
			campaignLog: campaignLogForSave(currentCampaignLog, draftSections)
		});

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
				message: 'Draft revision saved.'
			};
			await onCampaignLogDraftRevisionSaved?.(result.draftRevision);
			void focusSavedDraftRevisionStatus();
			return;
		}

		if (result.code === 'STALE_DRAFT_REVISION') {
			staleConflictLatestRevision = result.latestRevision;
			staleConflictAcknowledged = false;
			saveFeedback = null;
			void focusStaleDraftRevisionConflict();
			return;
		}

		clearStaleConflict();
		saveFeedback = {
			tone: 'error',
			message: saveFailureMessage(result)
		};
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
			message:
				intent === 'discard'
					? 'Discarding local edits and loading the latest saved draft...'
					: 'Loading latest saved draft...'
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
			message:
				intent === 'discard'
					? 'Local edits discarded. Latest saved draft loaded.'
					: 'Latest saved draft loaded.'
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
			return 'Save failed. Recap cannot be blank.';
		}

		const invalidSection = [
			{ label: 'Key events', items: sections.keyEvents },
			{ label: 'NPCs encountered', items: sections.npcsEncountered },
			{ label: 'Locations visited', items: sections.locationsVisited },
			{ label: 'Quest updates', items: sections.questUpdates },
			{ label: 'Loot / rewards', items: sections.lootRewards },
			{ label: 'Character moments', items: sections.characterMoments },
			{ label: 'Unresolved questions', items: sections.unresolvedQuestions },
			{ label: 'Next-session hooks', items: sections.nextSessionHooks }
		].find((section) => section.items.some((item) => item.description.trim().length === 0));

		if (invalidSection !== undefined) {
			return `Save failed. ${invalidSection.label} entries cannot be blank.`;
		}

		return null;
	}

	function saveFailureMessage(
		result: Exclude<SaveCampaignLogDraftRevisionRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return 'Save failed. Draft editing is only available to campaign members.';
			case 'INVALID_INPUT':
				return 'Save failed. Check the campaign-log sections and try again.';
			case 'SESSION_NOT_FOUND':
				return 'Save failed. This session is no longer available.';
			case 'DRAFT_CAMPAIGN_LOG_UNAVAILABLE':
				return 'Save failed. The draft campaign log is not available for this session.';
			case 'STALE_DRAFT_REVISION':
				return 'Another table member saved a newer draft. Your local text has not been saved or discarded.';
		}
	}

	function revisionReadFailureMessage(
		result: Exclude<ReadLatestCampaignLogDraftRevisionRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return 'Draft revision editing is only available to campaign members.';
			case 'INVALID_INPUT':
				return 'Draft revision context could not be loaded for this session.';
			case 'SESSION_NOT_FOUND':
				return 'This session is no longer available.';
			case 'DRAFT_CAMPAIGN_LOG_UNAVAILABLE':
				return 'The draft campaign log is not available for this session.';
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
				return 'generated draft';
			case 'correction_started':
				return 'correction draft';
			case 'member_saved':
				return 'saved draft';
		}
	}

	function revisionActorText(revision: RemoteCampaignLogDraftRevisionMetadata): string {
		return revision.createdBy === undefined ? 'the system' : 'a table member';
	}

	function latestRevisionConflictText(revision: RemoteCampaignLogDraftRevisionMetadata): string {
		return `Latest saved draft saved by ${revisionActorText(
			revision
		)} · ${formatUpdatedAt(revision.createdAt)}.`;
	}

	function editingRevisionText(): string {
		return `${editingRevisionLabel}.`;
	}

	function revisionTimelineText(
		revision: RemoteCampaignLogDraftRevisionMetadata,
		revisionIndex: number
	): string {
		const position = revisionIndex === 0 ? 'Latest saved draft' : 'Earlier saved draft';
		return `${position} · ${revisionOriginText(revision)} · ${revisionActorText(
			revision
		)} · ${formatUpdatedAt(revision.createdAt)}`;
	}

	function formatUpdatedAt(value: string): string {
		const parsed = new Date(value);

		if (Number.isNaN(parsed.getTime())) {
			return value;
		}

		return new Intl.DateTimeFormat('en-GB', {
			day: '2-digit',
			month: 'short',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
			timeZone: 'UTC',
			timeZoneName: 'short'
		}).format(parsed);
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

		return `Confidence: ${confidence}`;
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
			return `Evidence: ${range}`;
		}

		if (sourceReference.transcriptSegmentId !== undefined) {
			return 'Evidence: transcript segment';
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
		aria-label={mobile ? 'Save section changes' : undefined}
		disabled={!hasUnsavedChanges || saveState === 'submitting' || hasStaleConflict}
		onclick={() => void saveDraftRevision()}
	>
		{#if saveState === 'submitting'}
			<LoaderCircle data-icon="inline-start" class="size-4" aria-hidden="true" />
			<span>Saving draft revision</span>
		{:else}
			<Save data-icon="inline-start" class="size-4" aria-hidden="true" />
			<span>Save draft revision</span>
		{/if}
	</Button>
	<Button
		type="button"
		variant="outline"
		class={mobile ? 'w-full' : undefined}
		aria-label={mobile ? 'Discard section changes' : undefined}
		disabled={!hasUnsavedChanges || saveState === 'submitting' || hasStaleConflict}
		onclick={discardDraftChanges}
	>
		<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
		<span>Discard changes</span>
	</Button>
	<Button
		type="button"
		variant="ghost"
		class={mobile ? 'w-full' : undefined}
		aria-label={mobile ? 'Finish section editing' : undefined}
		disabled={hasUnsavedChanges || saveState === 'submitting'}
		onclick={() => {
			chronicleEditMode = false;
		}}
	>
		<ScrollText data-icon="inline-start" class="size-4" aria-hidden="true" />
		<span>Return to reading</span>
	</Button>
{/snippet}

<CampaignRecordSurface aria-labelledby={headingId} class="overflow-clip">
	<header class="border-b border-campaign-record-border px-4 py-5 sm:px-7 sm:py-6">
		<div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
			<div class="min-w-0">
				<p
					class="text-[0.6875rem] leading-4 font-semibold tracking-kicker text-campaign-content-muted uppercase"
				>
					Session chronicle · table record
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
					<p class="mt-1 text-xs leading-5 text-campaign-content-muted">Latest saved draft</p>
				{:else if currentCampaignLog !== null}
					<p class="mt-1 text-xs leading-5 text-campaign-content-muted">Generated draft material</p>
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
					{currentCampaignLog.language ?? 'Draft'}{#if updatedText}
						· Updated {updatedText}{/if}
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
			<span>Loading latest saved draft...</span>
		</p>
	{/if}

	{#if editorEnabled && loadedDraftRevision !== null}
		<section aria-label="Chronicle editing status" class="border-b border-campaign-record-border">
			<div class="space-y-3 px-4 py-4 sm:px-7">
				<div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
					<div class="min-w-0 space-y-1">
						<p class="text-sm leading-6 font-semibold text-campaign-record-content">
							{chronicleEditMode ? editingRevisionText() : 'Reviewing latest saved draft.'}
						</p>
						<p class="text-sm leading-6 text-campaign-content-muted">
							{chronicleEditMode
								? editingRevisionDescription
								: 'Read one section at a time. Open the editor only when the table record needs a change.'}
						</p>
						{#if hasUnsavedChanges}
							<p class="text-sm leading-6 font-medium text-campaign-accent-content">
								Unsaved changes are only visible to you until saved.
							</p>
						{/if}
					</div>
					<div class={['flex flex-col gap-2 sm:flex-row', chronicleEditMode && 'hidden sm:flex']}>
						{#if chronicleEditMode}
							{@render ChronicleEditActions(false)}
						{:else}
							<Button type="button" onclick={() => void beginChronicleEditing()}>
								<PencilLine data-icon="inline-start" class="size-4" aria-hidden="true" />
								<span>Edit chronicle</span>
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
							A newer saved draft exists.
						</AlertTitle>
						<AlertDescription class="space-y-3">
							<p>Your local text was not saved or discarded.</p>
							<p class="break-words">{latestRevisionConflictText(staleConflictLatestRevision)}</p>
							{#if staleConflictAcknowledged}
								<p>Keeping local text visible here. It is still not saved for the table.</p>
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
									<span>Load latest saved draft</span>
								</Button>
								<Button
									type="button"
									variant="outline"
									disabled={staleConflictLoadState === 'loading'}
									onclick={keepLocalTextVisibleAfterStaleConflict}
								>
									<ScrollText data-icon="inline-start" class="size-4" aria-hidden="true" />
									<span>Keep local text visible</span>
								</Button>
								<Button
									type="button"
									variant="outline"
									disabled={staleConflictLoadState === 'loading'}
									onclick={() => void loadLatestDraftAfterStaleConflict('discard')}
								>
									<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
									<span>Discard local edits</span>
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
							Saved draft timeline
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
			aria-label="Campaign log section overview"
			class="hidden min-w-0 border-b border-campaign-record-border px-4 py-3 sm:block sm:px-7"
		>
			<p class="text-xs font-semibold tracking-label text-campaign-content-muted uppercase">
				Sections to review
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
				Needs table review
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
		<div aria-label="Draft campaign log sections">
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
											<Label for={`${section.id}-editor`}>Recap</Label>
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
															{section.label} item {itemIndex + 1} description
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
															Involved: {item.involvedNames.join(', ')}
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
										<Label for={`${section.id}-empty-editor`}>{section.label} notes</Label>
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
										aria-label="Mobile chronicle actions"
										class="mt-4 grid gap-2 border-t border-campaign-record-border pt-3 sm:hidden"
									>
										<p class="text-xs leading-5 text-campaign-content-muted">
											{hasUnsavedChanges
												? 'Unsaved changes stay private until saved.'
												: 'No unsaved changes in this section.'}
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
