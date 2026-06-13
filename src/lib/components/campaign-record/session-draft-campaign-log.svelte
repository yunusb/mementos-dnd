<script lang="ts">
	import { AlertTriangle, FileClock, ScrollText } from '@lucide/svelte';

	import { Badge } from '$lib/components/ui/badge';
	import { Card, CardContent, CardHeader, CardTitle } from '$lib/components/ui/card';
	import type {
		RemoteCampaignSessionProcessingStatus,
		RemoteDraftCampaignLog,
		RemoteDraftCampaignLogSectionItem,
		RemoteDraftCampaignLogSections,
		RemoteDraftCampaignLogSourceReference
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

	interface Props {
		campaignLog: RemoteDraftCampaignLog | null;
		processingStatus: RemoteCampaignSessionProcessingStatus | null;
		hasDraftTranscript?: boolean;
		headingLevel?: 2 | 3 | 4;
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

	let {
		campaignLog,
		processingStatus,
		hasDraftTranscript = false,
		headingLevel = 2
	}: Props = $props();

	const visibleCampaignLog = $derived(
		shouldHideCurrentCampaignLog(campaignLog, processingStatus) ? null : campaignLog
	);
	const campaignLogState = $derived(
		describeCampaignLog(visibleCampaignLog, processingStatus, hasDraftTranscript)
	);
	const sectionDescriptors = $derived(
		visibleCampaignLog?.sections === undefined
			? []
			: campaignLogSections(visibleCampaignLog.sections)
	);
	const updatedText = $derived(
		visibleCampaignLog?.updatedAt === undefined
			? null
			: formatUpdatedAt(visibleCampaignLog.updatedAt)
	);
	const uncertainties = $derived(visibleCampaignLog?.uncertainties ?? []);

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
		transcriptAvailable: boolean
	): CampaignLogState {
		if (currentCampaignLog !== null) {
			return {
				badge: 'Draft, not official',
				description: 'Review generated sections before editing or publication.',
				detail: transcriptAvailable
					? 'Use the draft transcript below as supporting material.'
					: 'Review against the transcript when it becomes available.',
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

	function badgeToneClass(tone: CampaignLogTone): string {
		switch (tone) {
			case 'ready':
				return 'border-amber-200 bg-amber-50 text-amber-900';
			case 'pending':
				return 'border-sky-200 bg-sky-50 text-sky-800';
			case 'failed':
				return 'border-red-200 bg-red-50 text-red-800';
			case 'empty':
				return 'border-slate-200 bg-slate-50 text-slate-700';
		}
	}

	function iconToneClass(tone: CampaignLogTone): string {
		switch (tone) {
			case 'ready':
				return 'border-amber-200 bg-amber-50 text-amber-800';
			case 'pending':
				return 'border-sky-200 bg-sky-50 text-sky-700';
			case 'failed':
				return 'border-red-200 bg-red-50 text-red-700';
			case 'empty':
				return 'border-slate-200 bg-slate-50 text-slate-700';
		}
	}

	function itemLabel(item: RemoteDraftCampaignLogSectionItem): string | null {
		return item.title ?? item.name ?? null;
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
			return `Source: ${range}`;
		}

		if (sourceReference.transcriptSegmentId !== undefined) {
			return 'Source: transcript segment';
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

<Card aria-labelledby="draft-campaign-log-heading" class="border-amber-200/70">
	<CardHeader class="flex flex-row items-start gap-3">
		<span
			class={[
				'inline-flex size-8 shrink-0 items-center justify-center rounded-md border',
				iconToneClass(campaignLogState.tone)
			]}
		>
			{#if campaignLogState.tone === 'failed'}
				<AlertTriangle class="size-4" aria-hidden="true" />
			{:else if campaignLogState.tone === 'pending'}
				<FileClock class="size-4" aria-hidden="true" />
			{:else}
				<ScrollText class="size-4" aria-hidden="true" />
			{/if}
		</span>

		<div class="min-w-0 space-y-2">
			<CardTitle id="draft-campaign-log-heading" role="heading" aria-level={headingLevel}>
				Draft campaign log
			</CardTitle>
			<div class="flex flex-wrap gap-2">
				<Badge
					variant="outline"
					class={['max-w-full whitespace-normal', badgeToneClass(campaignLogState.tone)]}
				>
					{campaignLogState.badge}
				</Badge>
				{#if visibleCampaignLog !== null}
					<Badge variant="outline" class="max-w-full whitespace-normal">
						Generated draft material
					</Badge>
				{/if}
			</div>
		</div>
	</CardHeader>

	<CardContent class="space-y-5">
		<div class="space-y-1">
			<p class="text-sm leading-6 text-foreground">{campaignLogState.description}</p>
			<p class="text-sm leading-6 text-muted-foreground">{campaignLogState.detail}</p>
			{#if visibleCampaignLog !== null && (visibleCampaignLog.language || updatedText)}
				<p class="text-xs leading-5 text-muted-foreground">
					{visibleCampaignLog.language ?? 'Draft'}{#if updatedText}
						· Updated {updatedText}{/if}
				</p>
			{/if}
		</div>

		{#if visibleCampaignLog !== null && visibleCampaignLog.sections !== undefined}
			<nav
				aria-label="Campaign log section overview"
				class="min-w-0 rounded-md border border-border bg-muted/30 px-3 py-3"
			>
				<p class="text-sm font-medium text-foreground">Sections to review</p>
				<ul class="mt-3 flex flex-wrap gap-2">
					{#each sectionDescriptors as section (section.key)}
						<li class="min-w-0">
							<a
								href={`#${section.id}`}
								class="inline-flex max-w-full items-center rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium break-words text-foreground underline-offset-4 hover:bg-muted hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
							>
								{section.label}
							</a>
						</li>
					{/each}
				</ul>
			</nav>
		{/if}

		{#if uncertainties.length > 0}
			<section
				aria-labelledby="campaign-log-uncertainties"
				class="min-w-0 rounded-md border border-amber-200 bg-amber-50/70 px-3 py-3"
			>
				<h3 id="campaign-log-uncertainties" class="text-sm font-medium text-amber-950">
					Needs table review
				</h3>
				<ul class="mt-2 space-y-2">
					{#each uncertainties as uncertainty, uncertaintyIndex (uncertaintyIndex)}
						{@const sourceLabels = sourceReferenceLabels(uncertainty.sourceReferences)}
						<li class="text-sm leading-6 break-words text-amber-950">
							{uncertainty.description}
							{#if sourceLabels.length > 0}
								<p class="mt-1 text-xs leading-5 break-words text-amber-900">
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

		{#if visibleCampaignLog !== null && visibleCampaignLog.sections !== undefined}
			<div class="space-y-5" aria-label="Draft campaign log sections">
				{#each sectionDescriptors as section (section.key)}
					<section
						aria-labelledby={section.id}
						class="min-w-0 border-t border-border pt-4 first:border-t-0 first:pt-0"
					>
						<h3 id={section.id} class="text-base font-semibold tracking-normal text-foreground">
							{section.label}
						</h3>

						{#if section.recap !== undefined}
							{@const sourceLabels = sourceReferenceLabels(section.sourceReferences)}
							<p class="mt-2 text-sm leading-6 break-words whitespace-pre-wrap text-foreground">
								{section.recap}
							</p>
							{#if sourceLabels.length > 0}
								<p class="mt-1 text-xs leading-5 break-words text-muted-foreground">
									{#each sourceLabels as sourceLabel, sourceIndex (sourceIndex)}
										<span>{sourceLabel}</span>{#if sourceIndex < sourceLabels.length - 1}
											<span aria-hidden="true"> · </span>
										{/if}
									{/each}
								</p>
							{/if}
						{:else if section.items.length > 0}
							<ol class="mt-3 space-y-3">
								{#each section.items as item, itemIndex (itemIndex)}
									{@const sourceLabels = sourceReferenceLabels(item.sourceReferences)}
									<li class="min-w-0">
										{#if itemLabel(item) !== null}
											<p class="text-sm font-medium break-words text-foreground">
												{itemLabel(item)}
											</p>
										{/if}
										<p
											class="mt-1 text-sm leading-6 break-words whitespace-pre-wrap text-foreground"
										>
											{item.description}
										</p>
										{#if item.involvedNames !== undefined || item.confidence !== undefined}
											<p class="mt-1 text-xs leading-5 break-words text-muted-foreground">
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
											<p class="mt-1 text-xs leading-5 break-words text-muted-foreground">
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
						{:else}
							<p class="mt-2 text-sm leading-6 text-muted-foreground">{section.emptyCopy}</p>
						{/if}
					</section>
				{/each}
			</div>
		{:else if visibleCampaignLog !== null}
			<p class="text-sm leading-6 break-words whitespace-pre-wrap text-foreground">
				{visibleCampaignLog.content}
			</p>
		{/if}
	</CardContent>
</Card>
