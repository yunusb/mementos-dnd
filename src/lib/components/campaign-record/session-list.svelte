<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowRight, BadgeCheck, BookOpen, Users } from '@lucide/svelte';

	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent } from '$lib/components/ui/card';
	import { campaignDisplayName } from '$lib/components/campaign-record/display-labels';
	import SessionProcessingStatus from '$lib/components/campaign-record/session-processing-status.svelte';
	import type { RemoteVisibleCampaignSessionView } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

	interface Props {
		campaignId: string;
		sessions: RemoteVisibleCampaignSessionView[];
	}

	let { campaignId, sessions }: Props = $props();
	const campaignName = $derived(campaignDisplayName(campaignId));
	const officialSessionCount = $derived(
		sessions.filter((session) => session.latestPublishedRecord !== null).length
	);
	const activeProcessingCount = $derived(
		sessions.filter((session) => session.processingStatus !== null).length
	);

	function sessionHref(sessionId: string) {
		return resolve('/campaigns/[campaignId]/sessions/[sessionId]', {
			campaignId,
			sessionId
		});
	}

	function shouldShowProcessingCue(session: RemoteVisibleCampaignSessionView) {
		return session.processingStatus !== null || session.latestPublishedRecord === null;
	}
</script>

<section aria-labelledby="campaign-sessions-heading" class="space-y-5">
	<div
		class="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between"
	>
		<div class="space-y-2">
			<div class="flex flex-wrap items-center gap-2 text-sm font-medium text-emerald-700">
				<Users class="size-4" aria-hidden="true" />
				<span>Invited table access</span>
				<span aria-hidden="true" class="text-muted-foreground">/</span>
				<span class="text-foreground">{campaignName}</span>
			</div>
			<h1 id="campaign-sessions-heading" class="text-3xl font-semibold tracking-normal">
				Campaign Record
			</h1>
			<p class="max-w-2xl text-sm leading-6 text-muted-foreground">
				Shared session materials for {campaignName}. Drafts remain review material until the table
				publishes an official version.
			</p>
			<dl class="grid gap-2 text-sm sm:grid-cols-3">
				<div class="rounded-md border border-border bg-muted/25 px-3 py-2">
					<dt class="text-xs font-medium text-muted-foreground">Visible sessions</dt>
					<dd class="mt-1 font-semibold text-foreground">{sessions.length}</dd>
				</div>
				<div class="rounded-md border border-border bg-muted/25 px-3 py-2">
					<dt class="text-xs font-medium text-muted-foreground">Official records</dt>
					<dd class="mt-1 font-semibold text-foreground">{officialSessionCount}</dd>
				</div>
				<div class="rounded-md border border-border bg-muted/25 px-3 py-2">
					<dt class="text-xs font-medium text-muted-foreground">Processing now</dt>
					<dd class="mt-1 font-semibold text-foreground">{activeProcessingCount}</dd>
				</div>
			</dl>
		</div>
		<Button href="/" variant="outline">Workspace</Button>
	</div>

	{#if sessions.length === 0}
		<Card class="border border-dashed border-border bg-muted/35 shadow-none ring-0">
			<CardContent>
				<div class="flex items-start gap-3">
					<BookOpen class="mt-0.5 size-5 text-muted-foreground" aria-hidden="true" />
					<div class="space-y-1">
						<h2 class="text-base font-medium">No visible sessions</h2>
						<p class="text-sm leading-6 text-muted-foreground">
							This campaign has no sessions available for the current member.
						</p>
					</div>
				</div>
			</CardContent>
		</Card>
	{:else}
		<ul class="grid gap-3">
			{#each sessions as session (session.sessionId)}
				<li>
					<Card>
						<CardContent class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
							<div class="min-w-0 space-y-2">
								<p class="text-xs font-medium tracking-normal text-muted-foreground">
									{campaignName}
								</p>
								<a
									href={sessionHref(session.sessionId)}
									class="block text-lg font-medium underline-offset-4 hover:underline"
								>
									{session.title}
								</a>
								<div class="flex flex-wrap items-center gap-2">
									{#if shouldShowProcessingCue(session)}
										<SessionProcessingStatus status={session.processingStatus} variant="compact" />
									{/if}
									{#if session.latestPublishedRecord}
										<Badge
											variant="outline"
											class="border-emerald-200 bg-emerald-50 text-emerald-800"
										>
											<BadgeCheck class="size-3.5" aria-hidden="true" />
											<span>Official v{session.latestPublishedRecord.versionNumber}</span>
										</Badge>
									{:else}
										<span class="text-sm text-muted-foreground">No official record yet</span>
									{/if}
								</div>
							</div>
							<Button href={sessionHref(session.sessionId)} variant="outline">
								<span>Open session</span>
								<ArrowRight data-icon="inline-end" class="size-4" aria-hidden="true" />
							</Button>
						</CardContent>
					</Card>
				</li>
			{/each}
		</ul>
	{/if}
</section>
