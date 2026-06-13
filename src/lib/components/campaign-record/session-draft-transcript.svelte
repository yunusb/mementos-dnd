<script lang="ts">
	import {
		AlertTriangle,
		ChevronLeft,
		ChevronRight,
		FileText,
		LoaderCircle,
		Search as SearchIcon,
		X
	} from '@lucide/svelte';

	import { Alert, AlertDescription } from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent, CardHeader, CardTitle } from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import type {
		RemoteCampaignSessionProcessingStatus,
		RemoteDraftTranscript,
		RemoteDraftTranscriptSearch,
		RemoteDraftTranscriptSearchMatch,
		SearchDraftTranscriptRemoteResult
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

	type SearchTranscript = (input: {
		campaignId: string;
		sessionId: string;
		term: string;
	}) => Promise<SearchDraftTranscriptRemoteResult>;

	interface Props {
		campaignId?: string;
		sessionId?: string;
		transcript: RemoteDraftTranscript | null;
		processingStatus: RemoteCampaignSessionProcessingStatus | null;
		searchTranscript?: SearchTranscript;
		headingLevel?: 2 | 3 | 4;
	}

	type TranscriptStateTone = 'ready' | 'pending' | 'failed' | 'empty';
	type TranscriptSearchState = 'idle' | 'submitting';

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

	let {
		campaignId = undefined,
		sessionId = undefined,
		transcript,
		processingStatus,
		searchTranscript = undefined,
		headingLevel = 2
	}: Props = $props();

	let searchTerm = $state('');
	let searchState: TranscriptSearchState = $state('idle');
	let searchFeedback: TranscriptSearchFeedback | null = $state(null);
	let searchResult: RemoteDraftTranscriptSearch | null = $state(null);
	let currentMatchIndex = $state(0);
	const transcriptState = $derived(describeTranscript(transcript, processingStatus));
	const updatedText = $derived(
		transcript?.updatedAt === undefined ? null : formatUpdatedAt(transcript.updatedAt)
	);
	const segments = $derived(transcript?.segments ?? []);
	const canSearchTranscript = $derived(
		transcript !== null &&
			segments.length > 0 &&
			campaignId !== undefined &&
			sessionId !== undefined &&
			searchTranscript !== undefined
	);
	const matchedSegmentIndexes = $derived(searchMatchIndexes(searchResult));
	const activeMatch = $derived(activeSearchMatch(searchResult, currentMatchIndex));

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
				return 'border-emerald-200 bg-emerald-50 text-emerald-800';
			case 'pending':
				return 'border-sky-200 bg-sky-50 text-sky-800';
			case 'failed':
				return 'border-red-200 bg-red-50 text-red-800';
			case 'empty':
				return 'border-slate-200 bg-slate-50 text-slate-700';
		}
	}
</script>

<Card aria-labelledby="draft-transcript-heading">
	<CardHeader class="flex flex-row items-start gap-3">
		<span
			class={[
				'inline-flex size-8 shrink-0 items-center justify-center rounded-md border',
				transcriptState.tone === 'ready' && 'border-emerald-200 bg-emerald-50 text-emerald-700',
				transcriptState.tone === 'pending' && 'border-sky-200 bg-sky-50 text-sky-700',
				transcriptState.tone === 'failed' && 'border-red-200 bg-red-50 text-red-700',
				transcriptState.tone === 'empty' && 'border-slate-200 bg-slate-50 text-slate-700'
			]}
		>
			{#if transcriptState.tone === 'failed'}
				<AlertTriangle class="size-4" aria-hidden="true" />
			{:else if transcriptState.tone === 'pending'}
				<LoaderCircle class="size-4" aria-hidden="true" />
			{:else}
				<FileText class="size-4" aria-hidden="true" />
			{/if}
		</span>

		<div class="min-w-0 space-y-2">
			<CardTitle id="draft-transcript-heading" role="heading" aria-level={headingLevel}>
				Draft transcript
			</CardTitle>
			<Badge
				variant="outline"
				class={['max-w-full whitespace-normal', badgeToneClass(transcriptState.tone)]}
			>
				{transcriptState.badge}
			</Badge>
		</div>
	</CardHeader>

	<CardContent class="space-y-4">
		<div class="space-y-1">
			<p class="text-sm leading-6 text-foreground">{transcriptState.description}</p>
			<p class="text-sm leading-6 text-muted-foreground">{transcriptState.detail}</p>
			{#if transcript !== null && (transcript.language || updatedText)}
				<p class="text-xs leading-5 text-muted-foreground">
					{transcript.language ?? 'Draft'}{#if updatedText}
						· Updated {updatedText}{/if}
				</p>
			{/if}
		</div>

		{#if canSearchTranscript}
			<form
				class="space-y-3 rounded-md border border-border bg-muted/25 p-3"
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
							placeholder="Find a name, place, or detail"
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
							class="py-2"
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
					<div class="rounded-md border border-emerald-200 bg-emerald-50 p-3">
						<div class="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
							<Badge variant="outline" class="border-emerald-200 bg-background text-emerald-800">
								Match {currentMatchIndex + 1} of {searchResult.matchCount}
							</Badge>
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
						<p class="mb-1 text-xs leading-5 font-medium text-emerald-800">
							{speakerLabelText(activeMatch)}
						</p>
						<p class="text-sm leading-6 break-words whitespace-pre-wrap text-foreground">
							{activeMatch.text}
						</p>
					</div>
				{/if}
			</form>
		{/if}

		{#if transcript !== null}
			{#if segments.length > 0}
				<ol class="space-y-3" aria-label="Draft transcript segments">
					{#each segments as segment, segmentIndex (segmentIndex)}
						{@const searchTone = segmentSearchTone(segmentIndex)}
						<li
							id={`draft-transcript-segment-${segmentIndex}`}
							aria-current={searchTone === 'active' ? 'true' : undefined}
							class={[
								'min-w-0 rounded-md border border-border bg-background px-3 py-3',
								searchTone === 'matched' && 'border-emerald-200 bg-emerald-50/50',
								searchTone === 'active' &&
									'border-emerald-400 bg-emerald-50 ring-2 ring-emerald-200',
								segment.speakerLabel &&
									'grid gap-2 sm:grid-cols-[minmax(7rem,0.24fr)_minmax(0,1fr)]'
							]}
						>
							{#if segment.speakerLabel}
								<span
									class="min-w-0 text-xs leading-5 font-medium break-words text-muted-foreground"
								>
									{segment.speakerLabel.label}
								</span>
							{/if}
							<p class="min-w-0 text-sm leading-6 break-words whitespace-pre-wrap text-foreground">
								{segment.text}
							</p>
						</li>
					{/each}
				</ol>
			{:else}
				<p class="text-sm leading-6 break-words whitespace-pre-wrap text-foreground">
					{transcript.content}
				</p>
			{/if}
		{/if}
	</CardContent>
</Card>
