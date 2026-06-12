<script lang="ts">
	import { AlertTriangle, CheckCircle2, Clock3, FileClock, LoaderCircle } from '@lucide/svelte';

	import { Badge } from '$lib/components/ui/badge';
	import type { RemoteCampaignSessionProcessingStatus } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

	interface Props {
		status: RemoteCampaignSessionProcessingStatus | null;
		variant?: 'panel' | 'compact';
		headingLevel?: 2 | 3 | 4;
	}

	type StatusTone = 'idle' | 'transcribing' | 'generating' | 'ready' | 'failed';

	interface StatusDescriptor {
		label: string;
		compactLabel: string;
		description: string;
		nextAction: string;
		tone: StatusTone;
	}

	let { status, variant = 'panel', headingLevel = 2 }: Props = $props();

	const descriptor = $derived(describeStatus(status));
	const updatedText = $derived(status === null ? null : formatUpdatedAt(status.updatedAt));
	const headingTag = $derived(`h${headingLevel}`);

	function describeStatus(
		processingStatus: RemoteCampaignSessionProcessingStatus | null
	): StatusDescriptor {
		if (processingStatus === null) {
			return {
				label: 'No processing yet',
				compactLabel: 'No processing yet',
				description:
					'Upload audio to start transcription and campaign-log generation for this session.',
				nextAction: 'Upload is the next step.',
				tone: 'idle'
			};
		}

		switch (processingStatus.status) {
			case 'transcribing':
				return {
					label: processingStatus.label,
					compactLabel: processingStatus.label,
					description: 'Audio is retained. Draft transcript is being prepared.',
					nextAction: 'You can leave and return later; this durable status is saved.',
					tone: 'transcribing'
				};
			case 'generating_campaign_log':
				return {
					label: processingStatus.label,
					compactLabel: processingStatus.label,
					description: 'Transcription is complete. Draft campaign log is being prepared.',
					nextAction: 'You can leave and return later; this durable status is saved.',
					tone: 'generating'
				};
			case 'ready_for_review':
				return {
					label: processingStatus.label,
					compactLabel: processingStatus.label,
					description: 'Draft transcript and draft campaign log are available for table review.',
					nextAction: 'These are drafts, not the official session record.',
					tone: 'ready'
				};
			case 'failed': {
				const failedStep = processingStatus.failedStepLabel ?? 'Processing';

				return {
					label: processingStatus.label,
					compactLabel: `${processingStatus.label}: ${failedStep}`,
					description: `${failedStep} failed. Retry support is planned for a later recovery flow.`,
					nextAction: 'Provider details stay hidden from this table-facing view.',
					tone: 'failed'
				};
			}
		}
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

	function panelToneClass(tone: StatusTone): string {
		switch (tone) {
			case 'idle':
				return 'border-slate-200 bg-slate-50/70';
			case 'transcribing':
				return 'border-sky-200 bg-sky-50/70';
			case 'generating':
				return 'border-amber-200 bg-amber-50/70';
			case 'ready':
				return 'border-emerald-200 bg-emerald-50/70';
			case 'failed':
				return 'border-red-200 bg-red-50/70';
		}
	}

	function iconToneClass(tone: StatusTone): string {
		switch (tone) {
			case 'idle':
				return 'border-slate-200 bg-white text-slate-700';
			case 'transcribing':
				return 'border-sky-200 bg-white text-sky-700';
			case 'generating':
				return 'border-amber-200 bg-white text-amber-800';
			case 'ready':
				return 'border-emerald-200 bg-white text-emerald-700';
			case 'failed':
				return 'border-red-200 bg-white text-red-700';
		}
	}

	function compactToneClass(tone: StatusTone): string {
		switch (tone) {
			case 'idle':
				return 'border-slate-200 bg-slate-50 text-slate-700';
			case 'transcribing':
				return 'border-sky-200 bg-sky-50 text-sky-800';
			case 'generating':
				return 'border-amber-200 bg-amber-50 text-amber-900';
			case 'ready':
				return 'border-emerald-200 bg-emerald-50 text-emerald-800';
			case 'failed':
				return 'border-red-200 bg-red-50 text-red-800';
		}
	}
</script>

{#if variant === 'compact'}
	<Badge
		variant="outline"
		class={['max-w-full whitespace-normal', compactToneClass(descriptor.tone)]}
	>
		{@render StatusIcon({ className: 'size-3.5 shrink-0' })}
		<span class="min-w-0">{descriptor.compactLabel}</span>
	</Badge>
{:else}
	<section
		aria-labelledby="session-processing-status-heading"
		class={[
			'rounded-lg border px-4 py-4 shadow-sm',
			'grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start',
			panelToneClass(descriptor.tone)
		]}
	>
		<span
			class={[
				'inline-flex size-10 items-center justify-center rounded-md border',
				iconToneClass(descriptor.tone)
			]}
		>
			{@render StatusIcon({ className: 'size-5' })}
		</span>

		<div class="min-w-0 space-y-2">
			<svelte:element
				this={headingTag}
				id="session-processing-status-heading"
				class="text-sm font-medium text-muted-foreground"
			>
				Processing status
			</svelte:element>
			<div class="flex flex-wrap items-center gap-2">
				<p class="text-xl font-semibold tracking-normal text-foreground">{descriptor.label}</p>
				{#if updatedText}
					<span class="text-xs leading-5 text-muted-foreground">Last updated {updatedText}</span>
				{/if}
			</div>
			<p class="text-sm leading-6 text-foreground">{descriptor.description}</p>
			<p class="text-sm leading-6 text-muted-foreground">{descriptor.nextAction}</p>
		</div>
	</section>
{/if}

{#snippet StatusIcon({ className }: { className: string })}
	{#if descriptor.tone === 'idle'}
		<Clock3 class={className} aria-hidden="true" />
	{:else if descriptor.tone === 'transcribing'}
		<LoaderCircle class={className} aria-hidden="true" />
	{:else if descriptor.tone === 'generating'}
		<FileClock class={className} aria-hidden="true" />
	{:else if descriptor.tone === 'ready'}
		<CheckCircle2 class={className} aria-hidden="true" />
	{:else}
		<AlertTriangle class={className} aria-hidden="true" />
	{/if}
{/snippet}
