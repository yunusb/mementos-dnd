<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowRight, BadgeCheck, BookOpen, Plus, Users } from '@lucide/svelte';

	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent } from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { campaignDisplayName } from '$lib/components/campaign-record/display-labels';
	import SessionProcessingStatus from '$lib/components/campaign-record/session-processing-status.svelte';
	import type {
		CreateCampaignSessionRemoteResult,
		RemoteCreatedCampaignSessionView,
		RemoteVisibleCampaignSessionView
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

	interface Props {
		campaignId: string;
		campaignTitle?: string;
		sessions: RemoteVisibleCampaignSessionView[];
		createCampaignSession?: (input: {
			campaignId: string;
			title: string;
		}) => Promise<CreateCampaignSessionRemoteResult>;
		onSessionCreated?: (session: RemoteCreatedCampaignSessionView) => void | Promise<void>;
		canCreateSession?: boolean;
	}

	let {
		campaignId,
		campaignTitle,
		sessions,
		createCampaignSession,
		onSessionCreated,
		canCreateSession = true
	}: Props = $props();
	let sessionTitle = $state('');
	let createError = $state<string | null>(null);
	let createPending = $state(false);

	const campaignName = $derived(campaignTitle ?? campaignDisplayName(campaignId));
	const visibleCampaignName = $derived(
		canCreateSession || sessions.length > 0 ? campaignName : 'Private campaign workspace'
	);
	const accessLabel = $derived(
		canCreateSession || sessions.length > 0 ? 'Invited table access' : 'Private campaign access'
	);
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

	async function submitSession(event: SubmitEvent) {
		event.preventDefault();
		const title = sessionTitle.trim();
		if (title.length === 0) {
			createError = 'Session title is required.';
			return;
		}

		if (createCampaignSession === undefined) {
			createError = 'Session creation is unavailable.';
			return;
		}

		createPending = true;
		createError = null;
		try {
			const result = await createCampaignSession({ campaignId, title });
			if (result.ok) {
				sessionTitle = '';
				await onSessionCreated?.(result.session);
				return;
			}
			createError =
				result.code === 'ACCESS_DENIED'
					? 'Session creation is unavailable for the current member.'
					: 'Enter a session title.';
		} finally {
			createPending = false;
		}
	}
</script>

<section aria-labelledby="campaign-sessions-heading" class="space-y-5">
	<div
		class="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between"
	>
		<div class="space-y-2">
			<div class="flex flex-wrap items-center gap-2 text-sm font-medium text-emerald-700">
				<Users class="size-4" aria-hidden="true" />
				<span>{accessLabel}</span>
				<span aria-hidden="true" class="text-muted-foreground">/</span>
				<span class="text-foreground">{visibleCampaignName}</span>
			</div>
			<h1 id="campaign-sessions-heading" class="text-3xl font-semibold tracking-normal">
				Campaign Record
			</h1>
			<p class="max-w-2xl text-sm leading-6 text-muted-foreground">
				{#if canCreateSession || sessions.length > 0}
					Shared session materials for {campaignName}. Drafts remain review material until the table
					publishes an official version.
				{:else}
					No private session materials are visible for the current access state.
				{/if}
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

	{#if sessions.length === 0 && canCreateSession}
		<Card class="border border-dashed border-border bg-muted/35 shadow-none ring-0">
			<CardContent>
				<div class="space-y-4">
					<div class="flex items-start gap-3">
						<BookOpen class="mt-0.5 size-5 text-muted-foreground" aria-hidden="true" />
						<div class="space-y-1">
							<h2 class="text-base font-medium">Create the first session</h2>
							<p class="text-sm leading-6 text-muted-foreground">
								Start a session record for {campaignName}; upload is the next step after creation.
							</p>
						</div>
					</div>
					<form class="max-w-xl space-y-3" onsubmit={submitSession}>
						<div class="space-y-2">
							<Label for="session-title">Session title</Label>
							<Input
								id="session-title"
								value={sessionTitle}
								oninput={(event) => {
									sessionTitle = event.currentTarget.value;
								}}
								aria-invalid={createError !== null}
								aria-describedby={createError === null ? undefined : 'session-title-error'}
								placeholder="Session zero"
							/>
						</div>
						{#if createError !== null}
							<p id="session-title-error" class="text-sm text-destructive">{createError}</p>
						{/if}
						<Button type="submit" disabled={createPending}>
							<Plus data-icon="inline-start" class="size-4" aria-hidden="true" />
							<span>{createPending ? 'Creating session' : 'Create session'}</span>
						</Button>
					</form>
				</div>
			</CardContent>
		</Card>
	{:else if sessions.length === 0}
		<Card class="border border-dashed border-border bg-muted/35 shadow-none ring-0">
			<CardContent>
				<div class="flex items-start gap-3">
					<BookOpen class="mt-0.5 size-5 text-muted-foreground" aria-hidden="true" />
					<div class="space-y-1">
						<h2 class="text-base font-medium">No visible sessions</h2>
						<p class="text-sm leading-6 text-muted-foreground">
							No campaign sessions are available for the current member.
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
