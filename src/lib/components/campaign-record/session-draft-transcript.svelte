<script lang="ts">
	import { tick } from 'svelte';
	import {
		AlertTriangle,
		ChevronLeft,
		ChevronRight,
		CheckCircle,
		FileText,
		LoaderCircle,
		Pencil,
		RotateCcw,
		Save,
		Search as SearchIcon,
		X
	} from '@lucide/svelte';

	import {
		campaignMetadataLabelVariants,
		campaignStateSurfaceVariants
	} from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import { Alert, AlertDescription } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import type {
		RemoteCampaignSessionProcessingStatus,
		RemoteDraftTranscript,
		RemoteDraftTranscriptSearch,
		RemoteDraftTranscriptSearchMatch,
		RemoteDraftTranscriptSpeakerLabelMapping,
		CorrectDraftTranscriptTextRemoteResult,
		MapDraftTranscriptSpeakerLabelsRemoteResult,
		SearchDraftTranscriptRemoteResult
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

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
		mappings: readonly RemoteDraftTranscriptSpeakerLabelMapping[];
	}) => Promise<MapDraftTranscriptSpeakerLabelsRemoteResult>;

	interface Props {
		campaignId?: string;
		sessionId?: string;
		transcript: RemoteDraftTranscript | null;
		processingStatus: RemoteCampaignSessionProcessingStatus | null;
		searchTranscript?: SearchTranscript;
		correctTranscript?: CorrectTranscript;
		mapSpeakerLabels?: MapSpeakerLabels;
		headingLevel?: 2 | 3 | 4;
		progressiveDisclosure?: boolean;
		previewSegmentCount?: number;
	}

	type TranscriptStateTone = 'ready' | 'pending' | 'failed' | 'empty';
	type TranscriptSearchState = 'idle' | 'submitting';
	type TranscriptCorrectionState = 'idle' | 'editing' | 'submitting';
	type SpeakerLabelMappingState = 'idle' | 'editing' | 'submitting';
	type RemoteDraftTranscriptSegment = NonNullable<RemoteDraftTranscript['segments']>[number];
	type SpeakerLabelDescriptor = NonNullable<RemoteDraftTranscriptSegment['speakerLabel']>;

	interface TranscriptState {
		badge: string;
		description: string;
		detail: string;
		tone: TranscriptStateTone;
	}

	interface TranscriptSearchFeedback {
		tone: 'status' | 'error';
		message: string;
	}

	interface TranscriptCorrectionFeedback {
		tone: 'status' | 'success' | 'error';
		message: string;
	}

	interface SpeakerLabelMappingFeedback {
		tone: 'status' | 'success' | 'error';
		message: string;
	}

	interface TranscriptSegmentEntry {
		segment: RemoteDraftTranscriptSegment;
		segmentIndex: number;
	}

	let {
		campaignId = undefined,
		sessionId = undefined,
		transcript,
		processingStatus,
		searchTranscript = undefined,
		correctTranscript = undefined,
		mapSpeakerLabels = undefined,
		headingLevel = 2,
		progressiveDisclosure = false,
		previewSegmentCount = 3
	}: Props = $props();

	let savedTranscriptOverride = $state<RemoteDraftTranscript | null>(null);
	let currentTranscriptKey = $state('');
	let searchTerm = $state('');
	let searchState: TranscriptSearchState = $state('idle');
	let searchFeedback: TranscriptSearchFeedback | null = $state(null);
	let searchResult: RemoteDraftTranscriptSearch | null = $state(null);
	let currentMatchIndex = $state(0);
	let correctionState: TranscriptCorrectionState = $state('idle');
	let correctionFeedback: TranscriptCorrectionFeedback | null = $state(null);
	let correctedSegmentTexts = $state<string[]>([]);
	let speakerLabelMappingState: SpeakerLabelMappingState = $state('idle');
	let speakerLabelMappingFeedback: SpeakerLabelMappingFeedback | null = $state(null);
	let speakerLabelDrafts = $state<string[]>([]);
	const currentTranscript = $derived(savedTranscriptOverride ?? transcript);
	const transcriptState = $derived(describeTranscript(currentTranscript, processingStatus));
	const updatedText = $derived(
		currentTranscript?.updatedAt === undefined ? null : formatUpdatedAt(currentTranscript.updatedAt)
	);
	const segments = $derived(currentTranscript?.segments ?? []);
	const mappableSpeakerLabels = $derived(distinctSpeakerLabels(segments));
	const isEditingTranscript = $derived(correctionState !== 'idle');
	const isMappingSpeakerLabels = $derived(speakerLabelMappingState !== 'idle');
	const shouldFoldTranscriptSegments = $derived(
		progressiveDisclosure &&
			!isEditingTranscript &&
			!isMappingSpeakerLabels &&
			segments.length > previewSegmentCount
	);
	const visibleSegmentEntries = $derived(
		transcriptSegmentEntries(
			shouldFoldTranscriptSegments ? segments.slice(0, previewSegmentCount) : segments,
			0
		)
	);
	const foldedSegmentEntries = $derived(
		shouldFoldTranscriptSegments
			? transcriptSegmentEntries(segments.slice(previewSegmentCount), previewSegmentCount)
			: []
	);
	const canMapSpeakerLabels = $derived(
		currentTranscript !== null &&
			currentTranscript.speakerLabelState !== 'unavailable' &&
			mappableSpeakerLabels.length > 0 &&
			campaignId !== undefined &&
			sessionId !== undefined &&
			mapSpeakerLabels !== undefined
	);
	const canStartSpeakerLabelMapping = $derived(canMapSpeakerLabels && !isEditingTranscript);
	const canSearchTranscript = $derived(
		currentTranscript !== null &&
			segments.length > 0 &&
			!isEditingTranscript &&
			!isMappingSpeakerLabels &&
			campaignId !== undefined &&
			sessionId !== undefined &&
			searchTranscript !== undefined
	);
	const canCorrectTranscript = $derived(
		currentTranscript !== null &&
			segments.length > 0 &&
			!isMappingSpeakerLabels &&
			campaignId !== undefined &&
			sessionId !== undefined &&
			correctTranscript !== undefined
	);
	const matchedSegmentIndexes = $derived(searchMatchIndexes(searchResult));
	const activeMatch = $derived(activeSearchMatch(searchResult, currentMatchIndex));
	const transcriptIdentityKey = $derived(
		`${campaignId ?? ''}:${sessionId ?? ''}:${transcript?.updatedAt ?? ''}:${transcript?.content ?? ''}`
	);

	$effect(() => {
		if (currentTranscriptKey === transcriptIdentityKey) {
			return;
		}

		currentTranscriptKey = transcriptIdentityKey;
		savedTranscriptOverride = null;
		resetTranscriptCorrection();
		resetSpeakerLabelMapping();
		clearTranscriptSearch();
	});

	async function submitTranscriptSearch() {
		if (
			!canSearchTranscript ||
			searchState === 'submitting' ||
			campaignId === undefined ||
			sessionId === undefined ||
			searchTranscript === undefined
		) {
			return;
		}

		const term = searchTerm.trim();
		if (term.length === 0) {
			searchResult = null;
			currentMatchIndex = 0;
			searchFeedback = {
				tone: 'error',
				message: 'Enter a search term before searching.'
			};
			return;
		}

		searchState = 'submitting';
		searchResult = null;
		currentMatchIndex = 0;
		searchFeedback = {
			tone: 'status',
			message: 'Searching transcript...'
		};

		const result = await searchTranscript({
			campaignId,
			sessionId,
			term
		});

		searchState = 'idle';

		if (result.ok) {
			searchResult = result.search;
			currentMatchIndex = 0;
			searchFeedback = {
				tone: 'status',
				message: searchResultMessage(result.search)
			};
			return;
		}

		searchResult = null;
		searchFeedback = {
			tone: 'error',
			message: searchFailureMessage(result)
		};
	}

	function clearTranscriptSearch() {
		searchTerm = '';
		searchState = 'idle';
		searchFeedback = null;
		searchResult = null;
		currentMatchIndex = 0;
	}

	function startTranscriptCorrection() {
		if (!canCorrectTranscript) {
			return;
		}

		clearTranscriptSearch();
		resetSpeakerLabelMapping();
		correctedSegmentTexts = segments.map((segment) => segment.text);
		correctionState = 'editing';
		correctionFeedback = {
			tone: 'status',
			message: 'Unsaved changes are only visible to you until saved.'
		};
		void focusFirstTranscriptEditor();
	}

	function startSpeakerLabelMapping() {
		if (!canStartSpeakerLabelMapping) {
			return;
		}

		clearTranscriptSearch();
		resetTranscriptCorrection();
		speakerLabelDrafts = mappableSpeakerLabels.map((label) => label.label);
		speakerLabelMappingState = 'editing';
		speakerLabelMappingFeedback = {
			tone: 'status',
			message: 'Unsaved label changes are only visible to you until saved.'
		};
		void focusFirstSpeakerLabelEditor();
	}

	function discardSpeakerLabelMapping() {
		resetSpeakerLabelMapping();
	}

	function discardTranscriptCorrection() {
		resetTranscriptCorrection();
	}

	async function saveTranscriptCorrection() {
		if (
			!canCorrectTranscript ||
			correctionState === 'submitting' ||
			campaignId === undefined ||
			sessionId === undefined ||
			correctTranscript === undefined
		) {
			return;
		}

		const correctedSegments = correctedSegmentTexts.map((text) => ({ text: text.trim() }));
		if (
			correctedSegments.length !== segments.length ||
			correctedSegments.some((segment) => segment.text.length === 0)
		) {
			correctionFeedback = {
				tone: 'error',
				message: 'Save failed. Transcript segments cannot be blank.'
			};
			return;
		}

		correctionState = 'submitting';
		correctionFeedback = {
			tone: 'status',
			message: 'Saving transcript corrections...'
		};

		const result = await correctTranscript({
			campaignId,
			sessionId,
			correctedSegments
		});

		if (result.ok) {
			savedTranscriptOverride = result.transcript;
			correctedSegmentTexts = [];
			correctionState = 'idle';
			correctionFeedback = {
				tone: 'success',
				message: 'Transcript corrections saved.'
			};
			clearTranscriptSearch();
			void focusSavedCorrectionStatus();
			return;
		}

		correctionState = 'editing';
		correctionFeedback = {
			tone: 'error',
			message: correctionFailureMessage(result)
		};
	}

	async function saveSpeakerLabelMapping() {
		if (
			!canMapSpeakerLabels ||
			speakerLabelMappingState === 'submitting' ||
			campaignId === undefined ||
			sessionId === undefined ||
			mapSpeakerLabels === undefined
		) {
			return;
		}

		const mappings: RemoteDraftTranscriptSpeakerLabelMapping[] = [];
		for (const [index, currentLabel] of mappableSpeakerLabels.entries()) {
			const mappedLabel = (speakerLabelDrafts[index] ?? currentLabel.label).trim();
			if (mappedLabel.length === 0) {
				speakerLabelMappingFeedback = {
					tone: 'error',
					message: 'Save failed. Speaker labels cannot be blank.'
				};
				return;
			}
			mappings.push({ currentLabel, mappedLabel });
		}

		if (mappings.length !== mappableSpeakerLabels.length) {
			speakerLabelMappingFeedback = {
				tone: 'error',
				message: 'Save failed. Speaker labels cannot be blank.'
			};
			return;
		}

		speakerLabelMappingState = 'submitting';
		speakerLabelMappingFeedback = {
			tone: 'status',
			message: 'Saving speaker labels...'
		};

		const result = await mapSpeakerLabels({
			campaignId,
			sessionId,
			mappings
		});

		if (result.ok) {
			savedTranscriptOverride = result.transcript;
			speakerLabelDrafts = [];
			speakerLabelMappingState = 'idle';
			speakerLabelMappingFeedback = {
				tone: 'success',
				message: 'Speaker labels saved.'
			};
			clearTranscriptSearch();
			void focusSavedSpeakerLabelMappingStatus();
			return;
		}

		speakerLabelMappingState = 'editing';
		speakerLabelMappingFeedback = {
			tone: 'error',
			message: speakerLabelMappingFailureMessage(result)
		};
	}

	function updateCorrectedSegmentText(segmentIndex: number, text: string) {
		correctedSegmentTexts = correctedSegmentTexts.map((existingText, index) =>
			index === segmentIndex ? text : existingText
		);
	}

	function updateSpeakerLabelDraft(labelIndex: number, text: string) {
		speakerLabelDrafts = speakerLabelDrafts.map((existingText, index) =>
			index === labelIndex ? text : existingText
		);
	}

	function resetTranscriptCorrection() {
		correctionState = 'idle';
		correctionFeedback = null;
		correctedSegmentTexts = [];
	}

	function resetSpeakerLabelMapping() {
		speakerLabelMappingState = 'idle';
		speakerLabelMappingFeedback = null;
		speakerLabelDrafts = [];
	}

	async function focusFirstTranscriptEditor() {
		await tick();
		document.getElementById('draft-transcript-segment-editor-0')?.focus();
	}

	async function focusSavedCorrectionStatus() {
		await tick();
		document.getElementById('draft-transcript-correction-saved-status')?.focus();
	}

	async function focusFirstSpeakerLabelEditor() {
		await tick();
		document.getElementById('draft-transcript-speaker-label-editor-0')?.focus();
	}

	async function focusSavedSpeakerLabelMappingStatus() {
		await tick();
		document.getElementById('draft-transcript-speaker-label-saved-status')?.focus();
	}

	function showPreviousMatch() {
		if (searchResult === null || searchResult.matchCount < 2) {
			return;
		}

		currentMatchIndex =
			currentMatchIndex === 0 ? searchResult.matchCount - 1 : currentMatchIndex - 1;
	}

	function showNextMatch() {
		if (searchResult === null || searchResult.matchCount < 2) {
			return;
		}

		currentMatchIndex =
			currentMatchIndex >= searchResult.matchCount - 1 ? 0 : currentMatchIndex + 1;
	}

	function describeTranscript(
		currentTranscript: RemoteDraftTranscript | null,
		status: RemoteCampaignSessionProcessingStatus | null
	): TranscriptState {
		if (currentTranscript !== null) {
			if (currentTranscript.speakerLabelState === 'unavailable') {
				return {
					badge: 'Draft supporting material',
					description: 'Speaker labels were not reliable for this recording.',
					detail: campaignLogDetail(status),
					tone: 'ready'
				};
			}

			return {
				badge: 'Draft supporting material',
				description: 'Speaker labels are best-effort and can be corrected later.',
				detail: campaignLogDetail(status),
				tone: 'ready'
			};
		}

		if (status?.status === 'transcribing') {
			return {
				badge: 'Not available yet',
				description: 'Draft transcript is not available yet.',
				detail: 'Audio is retained and transcription is still running.',
				tone: 'pending'
			};
		}

		if (status?.status === 'failed' && status.failedStep === 'transcription') {
			return {
				badge: 'Unavailable',
				description: 'Transcription failed. No draft transcript is available.',
				detail:
					'Retry transcription from the processing status panel. Retained raw audio is available; no re-upload is needed.',
				tone: 'failed'
			};
		}

		return {
			badge: 'Not available yet',
			description: 'No draft transcript yet.',
			detail: 'Upload audio to start transcription for this session.',
			tone: 'empty'
		};
	}

	function activeSearchMatch(
		result: RemoteDraftTranscriptSearch | null,
		matchIndex: number
	): RemoteDraftTranscriptSearchMatch | null {
		if (result === null || result.matches.length === 0) {
			return null;
		}

		return result.matches[Math.min(matchIndex, result.matches.length - 1)] ?? null;
	}

	function searchMatchIndexes(result: RemoteDraftTranscriptSearch | null): Set<number> {
		return new Set(result?.matches.map((match) => match.segmentIndex) ?? []);
	}

	function distinctSpeakerLabels(
		segments: readonly RemoteDraftTranscriptSegment[]
	): SpeakerLabelDescriptor[] {
		const labels: SpeakerLabelDescriptor[] = [];
		const seen: string[] = [];

		for (const segment of segments) {
			if (segment.speakerLabel === undefined) {
				continue;
			}

			const key = `${segment.speakerLabel.kind}:${segment.speakerLabel.label}`;
			if (seen.includes(key)) {
				continue;
			}

			seen.push(key);
			labels.push({
				kind: segment.speakerLabel.kind,
				label: segment.speakerLabel.label
			});
		}

		return labels;
	}

	function transcriptSegmentEntries(
		inputSegments: readonly RemoteDraftTranscriptSegment[],
		startIndex: number
	): TranscriptSegmentEntry[] {
		return inputSegments.map((segment, index) => ({
			segment,
			segmentIndex: startIndex + index
		}));
	}

	function searchResultMessage(result: RemoteDraftTranscriptSearch): string {
		if (result.matchCount === 0) {
			return `No matches for ${result.term}.`;
		}

		return result.matchCount === 1
			? '1 match in draft transcript.'
			: `${result.matchCount} matches in draft transcript.`;
	}

	function searchFailureMessage(
		result: Exclude<SearchDraftTranscriptRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return 'Transcript search is only available to campaign members.';
			case 'INVALID_INPUT':
				return 'Enter a search term before searching.';
			case 'SESSION_NOT_FOUND':
				return 'This session is no longer available.';
			case 'DRAFT_TRANSCRIPT_UNAVAILABLE':
				return 'Draft transcript search is not available for this session.';
		}
	}

	function correctionFailureMessage(
		result: Exclude<CorrectDraftTranscriptTextRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return 'Save failed. Transcript correction is only available to campaign members.';
			case 'INVALID_INPUT':
				return 'Save failed. Transcript segments cannot be blank.';
			case 'SESSION_NOT_FOUND':
				return 'Save failed. This session is no longer available.';
			case 'DRAFT_TRANSCRIPT_UNAVAILABLE':
				return 'Save failed. Your local edits are still here.';
		}
	}

	function speakerLabelMappingFailureMessage(
		result: Exclude<MapDraftTranscriptSpeakerLabelsRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return 'Save failed. Speaker-label mapping is only available to campaign members.';
			case 'INVALID_INPUT':
				return 'Save failed. Speaker labels cannot be blank.';
			case 'SESSION_NOT_FOUND':
				return 'Save failed. This session is no longer available.';
			case 'DRAFT_TRANSCRIPT_UNAVAILABLE':
				return 'Save failed. Your local label edits are still here.';
		}
	}

	function speakerLabelInputLabel(label: SpeakerLabelDescriptor): string {
		return `Save ${label.label} as`;
	}

	function segmentEditorLabel(segment: RemoteDraftTranscriptSegment, segmentIndex: number): string {
		return segment.speakerLabel === undefined
			? `Transcript segment ${segmentIndex + 1}`
			: `Transcript segment ${segmentIndex + 1}, ${segment.speakerLabel.label}`;
	}

	function speakerLabelText(match: RemoteDraftTranscriptSearchMatch): string {
		if (match.speakerLabel !== undefined) {
			return match.speakerLabel.label;
		}

		return searchResult?.speakerLabelState === 'unavailable'
			? 'Speaker label unavailable'
			: 'Unlabeled segment';
	}

	function segmentSearchTone(segmentIndex: number): 'active' | 'matched' | 'none' {
		if (activeMatch?.segmentIndex === segmentIndex) {
			return 'active';
		}

		return matchedSegmentIndexes.has(segmentIndex) ? 'matched' : 'none';
	}

	function transcriptRangeText(segment: RemoteDraftTranscriptSegment): string | null {
		if (segment.startOffsetSeconds === undefined || segment.endOffsetSeconds === undefined) {
			return null;
		}

		return `${formatTranscriptOffset(segment.startOffsetSeconds)}–${formatTranscriptOffset(
			segment.endOffsetSeconds
		)}`;
	}

	function formatTranscriptOffset(seconds: number): string {
		const wholeSeconds = Math.max(0, Math.floor(seconds));
		const minutes = Math.floor(wholeSeconds / 60);
		const remainder = wholeSeconds % 60;
		return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
	}

	function campaignLogDetail(status: RemoteCampaignSessionProcessingStatus | null): string {
		if (status?.status === 'generating_campaign_log') {
			return 'Draft transcript is available while the campaign log is still being prepared.';
		}

		if (status?.status === 'ready_for_review') {
			return 'Use it as supporting material while reviewing generated drafts.';
		}

		return 'Use it as supporting material, not as the official session record.';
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

	function badgeToneClass(tone: TranscriptStateTone): string {
		switch (tone) {
			case 'ready':
				return 'text-campaign-state-supporting-content';
			case 'pending':
				return 'text-campaign-state-processing-content';
			case 'failed':
				return 'text-campaign-state-blocked-content';
			case 'empty':
				return 'text-muted-foreground';
		}
	}
</script>

<section aria-labelledby="draft-transcript-heading" class="min-w-0">
	<header class="border-b border-campaign-border pb-4">
		<p
			class="mb-2 text-xs leading-5 font-semibold tracking-kicker text-campaign-state-processing-content uppercase"
		>
			Table evidence
		</p>
		<div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
			<div class="min-w-0">
				<div
					id="draft-transcript-heading"
					class="font-record text-2xl leading-tight font-medium tracking-section text-foreground"
					role="heading"
					aria-level={headingLevel}
				>
					Draft transcript
				</div>
			</div>
			<span
				class={[
					'inline-flex shrink-0 items-center gap-2 text-sm leading-6 font-semibold',
					badgeToneClass(transcriptState.tone)
				]}
			>
				{#if transcriptState.tone === 'failed'}
					<AlertTriangle class="size-4" aria-hidden="true" />
				{:else if transcriptState.tone === 'pending'}
					<LoaderCircle class="size-4" aria-hidden="true" />
				{:else}
					<FileText class="size-4" aria-hidden="true" />
				{/if}
				<span>{transcriptState.badge}</span>
			</span>
		</div>
	</header>

	<div class="flex flex-col">
		<div class="order-1 space-y-1 border-b border-campaign-border py-3">
			<p class="text-sm leading-6 text-foreground">{transcriptState.description}</p>
			<p class="text-sm leading-6 text-muted-foreground">{transcriptState.detail}</p>
			{#if currentTranscript !== null && (currentTranscript.language || updatedText)}
				<p class="text-xs leading-5 text-muted-foreground">
					{currentTranscript.language ?? 'Draft'}{#if updatedText}
						· Updated {updatedText}{/if}
				</p>
			{/if}
			{#if progressiveDisclosure && currentTranscript !== null}
				<p class="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
					Transcript evidence supports campaign-log review; it is not the official session record.
				</p>
			{/if}
		</div>

		{#if canMapSpeakerLabels && !isEditingTranscript}
			<div
				class={[
					'space-y-3 border-b border-campaign-border py-3',
					speakerLabelMappingState === 'idle' ? 'order-4' : 'order-2'
				]}
			>
				{#if speakerLabelMappingState === 'idle'}
					<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div class="min-w-0 space-y-1">
							<p class={campaignMetadataLabelVariants({ class: 'text-muted-foreground' })}>
								Transcript utility
							</p>
							<p class="text-sm leading-6 text-muted-foreground">
								Map uncertain speaker labels in the current draft transcript.
							</p>
						</div>
						<Button type="button" variant="outline" onclick={startSpeakerLabelMapping}>
							<Pencil data-icon="inline-start" class="size-4" aria-hidden="true" />
							<span>Map speaker labels</span>
						</Button>
					</div>

					{#if speakerLabelMappingFeedback !== null}
						{#if speakerLabelMappingFeedback.tone === 'success'}
							<p
								id="draft-transcript-speaker-label-saved-status"
								role="status"
								tabindex="-1"
								class="flex gap-2 text-sm leading-6 text-campaign-state-official-content outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
							>
								<CheckCircle class="mt-1 size-4 shrink-0" aria-hidden="true" />
								<span>{speakerLabelMappingFeedback.message}</span>
							</p>
						{:else if speakerLabelMappingFeedback.tone === 'error'}
							<Alert
								role="alert"
								variant="destructive"
								class={campaignStateSurfaceVariants({ tone: 'blocked', class: 'rounded-sm py-2' })}
							>
								<AlertDescription>{speakerLabelMappingFeedback.message}</AlertDescription>
							</Alert>
						{:else}
							<p role="status" class="text-sm leading-6 text-muted-foreground">
								{speakerLabelMappingFeedback.message}
							</p>
						{/if}
					{/if}
				{:else}
					<form
						class="space-y-3"
						aria-label="Draft transcript speaker-label mapping"
						onsubmit={(event) => {
							event.preventDefault();
							void saveSpeakerLabelMapping();
						}}
					>
						<div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
							<div class="min-w-0 space-y-1">
								<p class="text-sm leading-6 font-medium text-foreground">Mapping speaker labels</p>
								<p class="text-sm leading-6 text-muted-foreground">
									Unsaved label changes are only visible to you until saved.
								</p>
							</div>
							<div class="flex flex-col gap-2 sm:flex-row">
								<Button type="submit" disabled={speakerLabelMappingState === 'submitting'}>
									{#if speakerLabelMappingState === 'submitting'}
										<LoaderCircle data-icon="inline-start" class="size-4" aria-hidden="true" />
										<span>Saving labels</span>
									{:else}
										<Save data-icon="inline-start" class="size-4" aria-hidden="true" />
										<span>Save labels</span>
									{/if}
								</Button>
								<Button
									type="button"
									variant="outline"
									disabled={speakerLabelMappingState === 'submitting'}
									onclick={discardSpeakerLabelMapping}
								>
									<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
									<span>Discard label changes</span>
								</Button>
							</div>
						</div>

						{#if speakerLabelMappingFeedback !== null && speakerLabelMappingFeedback.message !== 'Unsaved label changes are only visible to you until saved.'}
							{#if speakerLabelMappingFeedback.tone === 'error'}
								<Alert
									role="alert"
									variant="destructive"
									class={campaignStateSurfaceVariants({
										tone: 'blocked',
										class: 'rounded-sm py-2'
									})}
								>
									<AlertDescription>{speakerLabelMappingFeedback.message}</AlertDescription>
								</Alert>
							{:else}
								<p role="status" class="text-sm leading-6 text-muted-foreground">
									{speakerLabelMappingFeedback.message}
								</p>
							{/if}
						{/if}

						<div class="grid gap-3 sm:grid-cols-2">
							{#each mappableSpeakerLabels as label, labelIndex (`${label.kind}:${label.label}`)}
								<div class="min-w-0 space-y-2">
									<Label for={`draft-transcript-speaker-label-editor-${labelIndex}`}>
										{speakerLabelInputLabel(label)}
									</Label>
									<Input
										id={`draft-transcript-speaker-label-editor-${labelIndex}`}
										value={speakerLabelDrafts[labelIndex] ?? label.label}
										disabled={speakerLabelMappingState === 'submitting'}
										aria-invalid={speakerLabelMappingFeedback?.tone === 'error'}
										oninput={(event) =>
											updateSpeakerLabelDraft(labelIndex, event.currentTarget.value)}
									/>
								</div>
							{/each}
						</div>
					</form>
				{/if}
			</div>
		{/if}

		{#if canCorrectTranscript}
			<div
				class={[
					'space-y-3 border-b border-campaign-border py-3',
					correctionState === 'idle' ? 'order-5' : 'order-2'
				]}
			>
				{#if correctionState === 'idle'}
					<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div class="min-w-0 space-y-1">
							<p class={campaignMetadataLabelVariants({ class: 'text-muted-foreground' })}>
								Transcript utility
							</p>
							<p class="text-sm leading-6 text-muted-foreground">
								Correct wording in the current draft without changing official versions.
							</p>
						</div>
						<Button type="button" variant="outline" onclick={startTranscriptCorrection}>
							<Pencil data-icon="inline-start" class="size-4" aria-hidden="true" />
							<span>Correct transcript</span>
						</Button>
					</div>

					{#if correctionFeedback !== null}
						{#if correctionFeedback.tone === 'success'}
							<p
								id="draft-transcript-correction-saved-status"
								role="status"
								tabindex="-1"
								class="flex gap-2 text-sm leading-6 text-campaign-state-official-content outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
							>
								<CheckCircle class="mt-1 size-4 shrink-0" aria-hidden="true" />
								<span>{correctionFeedback.message}</span>
							</p>
						{:else if correctionFeedback.tone === 'error'}
							<Alert
								role="alert"
								variant="destructive"
								class={campaignStateSurfaceVariants({ tone: 'blocked', class: 'rounded-sm py-2' })}
							>
								<AlertDescription>{correctionFeedback.message}</AlertDescription>
							</Alert>
						{:else}
							<p role="status" class="text-sm leading-6 text-muted-foreground">
								{correctionFeedback.message}
							</p>
						{/if}
					{/if}
				{:else}
					<form
						class="space-y-3"
						aria-label="Draft transcript correction"
						onsubmit={(event) => {
							event.preventDefault();
							void saveTranscriptCorrection();
						}}
					>
						<div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
							<div class="min-w-0 space-y-1">
								<p class="text-sm leading-6 font-medium text-foreground">
									Editing draft transcript
								</p>
								<p class="text-sm leading-6 text-muted-foreground">
									Unsaved changes are only visible to you until saved.
								</p>
							</div>
							<div class="flex flex-col gap-2 sm:flex-row">
								<Button type="submit" disabled={correctionState === 'submitting'}>
									{#if correctionState === 'submitting'}
										<LoaderCircle data-icon="inline-start" class="size-4" aria-hidden="true" />
										<span>Saving corrections</span>
									{:else}
										<Save data-icon="inline-start" class="size-4" aria-hidden="true" />
										<span>Save corrections</span>
									{/if}
								</Button>
								<Button
									type="button"
									variant="outline"
									disabled={correctionState === 'submitting'}
									onclick={discardTranscriptCorrection}
								>
									<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
									<span>Discard changes</span>
								</Button>
							</div>
						</div>

						{#if correctionFeedback !== null && correctionFeedback.message !== 'Unsaved changes are only visible to you until saved.'}
							{#if correctionFeedback.tone === 'error'}
								<Alert
									role="alert"
									variant="destructive"
									class={campaignStateSurfaceVariants({
										tone: 'blocked',
										class: 'rounded-sm py-2'
									})}
								>
									<AlertDescription>{correctionFeedback.message}</AlertDescription>
								</Alert>
							{:else}
								<p role="status" class="text-sm leading-6 text-muted-foreground">
									{correctionFeedback.message}
								</p>
							{/if}
						{/if}
					</form>
				{/if}
			</div>
		{/if}

		{#if canSearchTranscript}
			<form
				class="order-2 space-y-3 border-b border-campaign-border py-4"
				aria-label="Draft transcript search"
				onsubmit={(event) => {
					event.preventDefault();
					void submitTranscriptSearch();
				}}
			>
				<div class="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end">
					<div class="min-w-0 space-y-2">
						<Label for="draft-transcript-search">Search transcript</Label>
						<Input
							id="draft-transcript-search"
							bind:value={searchTerm}
							type="search"
							placeholder="Find a speaker, place, event, or phrase"
							aria-invalid={searchFeedback?.tone === 'error'}
							aria-describedby="draft-transcript-search-feedback"
						/>
					</div>
					<Button type="submit" disabled={searchState === 'submitting'}>
						{#if searchState === 'submitting'}
							<LoaderCircle data-icon="inline-start" class="size-4" aria-hidden="true" />
							<span>Searching transcript</span>
						{:else}
							<SearchIcon data-icon="inline-start" class="size-4" aria-hidden="true" />
							<span>Search transcript</span>
						{/if}
					</Button>
					{#if searchTerm.length > 0 || searchFeedback !== null || searchResult !== null}
						<Button type="button" variant="outline" onclick={clearTranscriptSearch}>
							<X data-icon="inline-start" class="size-4" aria-hidden="true" />
							<span>Clear transcript search</span>
						</Button>
					{/if}
				</div>

				{#if searchFeedback !== null}
					{#if searchFeedback.tone === 'error'}
						<Alert
							id="draft-transcript-search-feedback"
							role="alert"
							variant="destructive"
							class={campaignStateSurfaceVariants({ tone: 'blocked', class: 'rounded-sm py-2' })}
						>
							<AlertDescription>{searchFeedback.message}</AlertDescription>
						</Alert>
					{:else}
						<p
							id="draft-transcript-search-feedback"
							role="status"
							class="text-sm leading-6 text-muted-foreground"
						>
							{searchFeedback.message}
						</p>
					{/if}
				{/if}

				{#if searchResult !== null && activeMatch !== null}
					<div
						class="grid min-w-0 grid-cols-[4.75rem_minmax(0,1fr)] border-y border-l-2 border-campaign-border border-l-campaign-state-processing-content bg-campaign-state-processing-surface/40"
					>
						<div
							class="px-3 py-3 text-xs leading-5 text-campaign-state-processing-content tabular-nums"
						>
							{#if activeMatch.startOffsetSeconds !== undefined}
								{formatTranscriptOffset(activeMatch.startOffsetSeconds)}
							{:else}
								—
							{/if}
						</div>
						<div class="min-w-0 border-l border-campaign-border px-3 py-3">
							<div class="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
								<span class="text-xs leading-5 text-muted-foreground tabular-nums">
									Match {currentMatchIndex + 1} of {searchResult.matchCount}
								</span>
								{#if searchResult.matchCount > 1}
									<div class="flex gap-2">
										<Button
											type="button"
											variant="outline"
											size="sm"
											aria-label="Previous match"
											onclick={showPreviousMatch}
										>
											<ChevronLeft class="size-4" aria-hidden="true" />
										</Button>
										<Button
											type="button"
											variant="outline"
											size="sm"
											aria-label="Next match"
											onclick={showNextMatch}
										>
											<ChevronRight class="size-4" aria-hidden="true" />
										</Button>
									</div>
								{/if}
							</div>
							<p class="mb-1 text-sm leading-5 font-semibold text-foreground">
								{speakerLabelText(activeMatch)}
							</p>
							<p class="text-sm leading-6 break-words whitespace-pre-wrap text-foreground">
								{activeMatch.text}
							</p>
						</div>
					</div>
				{/if}
			</form>
		{/if}

		{#if currentTranscript !== null}
			<div class="order-3">
				{#if segments.length > 0}
					<div
						class={campaignMetadataLabelVariants({
							class:
								'hidden grid-cols-[5.5rem_minmax(0,1fr)] border-b border-campaign-border py-2 text-muted-foreground sm:grid'
						})}
					>
						<span class="px-3">Time</span>
						<span class="border-l border-campaign-border px-3">Speaker / excerpt</span>
					</div>
					<ol class="border-b border-campaign-border" aria-label="Draft transcript segments">
						{#each visibleSegmentEntries as { segment, segmentIndex } (segmentIndex)}
							{@render TranscriptSegmentRow(segment, segmentIndex)}
						{/each}
						{#if foldedSegmentEntries.length > 0}
							<li class="min-w-0 border-t border-campaign-border px-3 py-3">
								<details>
									<summary
										class="cursor-pointer text-sm leading-6 font-semibold text-campaign-action underline-offset-4 hover:underline"
									>
										Show full transcript evidence
									</summary>
									<ol class="mt-3 border-b border-campaign-border">
										{#each foldedSegmentEntries as { segment, segmentIndex } (segmentIndex)}
											{@render TranscriptSegmentRow(segment, segmentIndex)}
										{/each}
									</ol>
								</details>
							</li>
						{/if}
					</ol>
				{:else}
					<p
						class="border-y border-campaign-border py-4 text-sm leading-6 break-words whitespace-pre-wrap text-foreground"
					>
						{currentTranscript.content}
					</p>
				{/if}
			</div>
		{/if}
	</div>
</section>

{#snippet TranscriptSegmentRow(segment: RemoteDraftTranscriptSegment, segmentIndex: number)}
	{@const searchTone = segmentSearchTone(segmentIndex)}
	{@const transcriptRange = transcriptRangeText(segment)}
	<li
		id={`draft-transcript-segment-${segmentIndex}`}
		aria-current={searchTone === 'active' ? 'true' : undefined}
		class={[
			'grid min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] border-t border-campaign-border',
			searchTone === 'matched' && 'bg-campaign-state-processing-surface/25',
			searchTone === 'active' &&
				'border-l-2 border-l-campaign-state-processing-content bg-campaign-state-processing-surface/45 ring-2 ring-campaign-state-processing-content/30 outline-none ring-inset'
		]}
	>
		<div
			class="min-w-0 px-3 py-3 text-xs leading-5 text-campaign-state-processing-content tabular-nums"
		>
			{#if transcriptRange !== null}
				<span class="block">{transcriptRange}</span>
			{:else}
				<span class="block text-muted-foreground">
					{String(segmentIndex + 1).padStart(2, '0')}
				</span>
			{/if}
		</div>
		<div class="min-w-0 border-l border-campaign-border px-3 py-3">
			<p class="mb-1 text-sm leading-5 font-semibold break-words text-foreground">
				{segment.speakerLabel?.label ?? 'Unlabeled segment'}
			</p>
			{#if isEditingTranscript}
				<textarea
					id={`draft-transcript-segment-editor-${segmentIndex}`}
					class="min-h-24 w-full min-w-0 resize-y rounded-sm border border-input bg-background px-3 py-2 text-sm leading-6 text-foreground shadow-none transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
					aria-label={segmentEditorLabel(segment, segmentIndex)}
					value={correctedSegmentTexts[segmentIndex] ?? segment.text}
					disabled={correctionState === 'submitting'}
					oninput={(event) => updateCorrectedSegmentText(segmentIndex, event.currentTarget.value)}
				></textarea>
			{:else}
				<p class="min-w-0 text-sm leading-6 break-words whitespace-pre-wrap text-foreground">
					{segment.text}
				</p>
			{/if}
		</div>
	</li>
{/snippet}
