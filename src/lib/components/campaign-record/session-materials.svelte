<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowLeft, BadgeCheck, FileText, Mic, ScrollText } from '@lucide/svelte';

	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent, CardHeader, CardTitle } from '$lib/components/ui/card';
	import SessionAudioUpload from '$lib/components/campaign-record/session-audio-upload.svelte';
	import SessionProcessingStatus from '$lib/components/campaign-record/session-processing-status.svelte';
	import type {
		RemoteCampaignSessionMaterial,
		RemoteCampaignSessionView
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

	interface Props {
		session: RemoteCampaignSessionView;
	}

	let { session }: Props = $props();

	const materials = $derived({
		rawAudio: session.materials.find((material) => material.materialType === 'raw_audio'),
		transcript: session.materials.find((material) => material.materialType === 'draft_transcript'),
		campaignLog: session.materials.find(
			(material) => material.materialType === 'draft_campaign_log'
		),
		publishedRecord: session.materials.find(
			(material) => material.materialType === 'published_session_record'
		)
	});

	function formatDuration(seconds: number | undefined): string {
		if (seconds === undefined) {
			return 'Unknown';
		}

		const hours = Math.floor(seconds / 3600);
		const minutes = Math.floor((seconds % 3600) / 60);

		return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
	}
</script>

<section class="space-y-6" aria-labelledby="session-heading">
	<div
		class="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between"
	>
		<div class="space-y-2">
			<p class="text-sm font-medium text-emerald-700">Campaign session</p>
			<h1 id="session-heading" class="text-3xl font-semibold tracking-normal">{session.title}</h1>
			<p class="text-sm leading-6 text-muted-foreground">
				Raw audio, draft materials, and the current official session record.
			</p>
		</div>
		<Button
			href={resolve('/campaigns/[campaignId]', { campaignId: session.campaignId })}
			variant="outline"
		>
			<ArrowLeft data-icon="inline-start" class="size-4" aria-hidden="true" />
			<span>Campaign</span>
		</Button>
	</div>

	<SessionProcessingStatus status={session.processingStatus} />

	<div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.65fr)]">
		<div class="space-y-4">
			{#if materials.publishedRecord?.materialType === 'published_session_record'}
				{@render MaterialSection({
					title: 'Official session record',
					tone: 'official',
					icon: BadgeCheck,
					material: materials.publishedRecord
				})}
			{/if}

			{#if materials.campaignLog?.materialType === 'draft_campaign_log'}
				{@render MaterialSection({
					title: 'Draft campaign log',
					tone: 'log',
					icon: ScrollText,
					material: materials.campaignLog
				})}
			{/if}
		</div>

		<div class="space-y-4">
			<SessionAudioUpload campaignId={session.campaignId} sessionId={session.sessionId} />

			{#if materials.rawAudio?.materialType === 'raw_audio'}
				{@render MaterialSection({
					title: 'Raw audio',
					tone: 'audio',
					icon: Mic,
					material: materials.rawAudio
				})}
			{/if}

			{#if materials.transcript?.materialType === 'draft_transcript'}
				{@render MaterialSection({
					title: 'Draft transcript',
					tone: 'transcript',
					icon: FileText,
					material: materials.transcript
				})}
			{/if}
		</div>
	</div>
</section>

{#snippet MaterialSection({
	title,
	tone,
	icon: Icon,
	material
}: {
	title: string;
	tone: 'official' | 'log' | 'audio' | 'transcript';
	icon: typeof BadgeCheck;
	material: RemoteCampaignSessionMaterial;
})}
	<Card aria-labelledby={`material-${tone}`}>
		<CardHeader class="flex flex-row items-center gap-2">
			<span
				class={[
					'inline-flex size-8 items-center justify-center rounded-md border',
					tone === 'official' && 'border-emerald-200 bg-emerald-50 text-emerald-700',
					tone === 'log' && 'border-amber-200 bg-amber-50 text-amber-800',
					tone === 'audio' && 'border-sky-200 bg-sky-50 text-sky-700',
					tone === 'transcript' && 'border-slate-200 bg-slate-50 text-slate-700'
				]}
			>
				<Icon class="size-4" aria-hidden="true" />
			</span>
			<CardTitle id={`material-${tone}`} role="heading" aria-level={2}>{title}</CardTitle>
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
			{:else if material.materialType === 'draft_transcript'}
				<p class="text-sm leading-6 text-foreground">{material.transcript.content}</p>
				{#if material.transcript.language || material.transcript.updatedAt}
					<p class="mt-3 text-xs text-muted-foreground">
						{material.transcript.language ?? 'Draft'} · {material.transcript.updatedAt ??
							'not dated'}
					</p>
				{/if}
			{:else if material.materialType === 'draft_campaign_log'}
				{#if material.campaignLog.title}
					<h3 class="mb-2 text-sm font-medium">{material.campaignLog.title}</h3>
				{/if}
				<p class="text-sm leading-6 text-foreground">{material.campaignLog.content}</p>
			{:else if material.materialType === 'published_session_record'}
				<Badge variant="outline" class="mb-3 border-emerald-200 bg-emerald-50 text-emerald-800">
					Official v{material.publishedRecord.versionNumber}
				</Badge>
				<h3 class="mb-2 text-sm font-medium">{material.publishedRecord.title}</h3>
				<p class="text-sm leading-6 text-foreground">{material.publishedRecord.body}</p>
			{/if}
		</CardContent>
	</Card>
{/snippet}
