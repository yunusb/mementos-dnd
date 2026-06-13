<script lang="ts">
	import { AlertTriangle, FileText, LoaderCircle } from '@lucide/svelte';

	import { Badge } from '$lib/components/ui/badge';
	import { Card, CardContent, CardHeader, CardTitle } from '$lib/components/ui/card';
	import type {
		RemoteCampaignSessionProcessingStatus,
		RemoteDraftTranscript
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

	interface Props {
		transcript: RemoteDraftTranscript | null;
		processingStatus: RemoteCampaignSessionProcessingStatus | null;
		headingLevel?: 2 | 3 | 4;
	}

	type TranscriptStateTone = 'ready' | 'pending' | 'failed' | 'empty';

	interface TranscriptState {
		badge: string;
		description: string;
		detail: string;
		tone: TranscriptStateTone;
	}

	let { transcript, processingStatus, headingLevel = 2 }: Props = $props();

	const transcriptState = $derived(describeTranscript(transcript, processingStatus));
	const updatedText = $derived(
		transcript?.updatedAt === undefined ? null : formatUpdatedAt(transcript.updatedAt)
	);
	const segments = $derived(transcript?.segments ?? []);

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

		{#if transcript !== null}
			{#if segments.length > 0}
				<ol class="space-y-3" aria-label="Draft transcript segments">
					{#each segments as segment, segmentIndex (segmentIndex)}
						<li
							class={[
								'min-w-0 rounded-md border border-border bg-background px-3 py-3',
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
