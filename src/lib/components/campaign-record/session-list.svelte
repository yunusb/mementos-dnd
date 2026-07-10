<script lang="ts">
	import { BookOpen, Plus, ScrollText, Sparkles, Users } from '@lucide/svelte';

	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent } from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import CampaignIconToken from '$lib/components/campaign-record/atoms/campaign-icon-token.svelte';
	import CampaignContextHeader from '$lib/components/campaign-record/molecules/campaign-context-header.svelte';
	import SessionLedgerRow from '$lib/components/campaign-record/molecules/session-ledger-row.svelte';
	import { campaignDisplayName } from '$lib/components/campaign-record/display-labels';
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
	let createFormVisible = $state(false);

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
	const reviewReadyCount = $derived(
		sessions.filter((session) => session.processingStatus?.status === 'ready_for_review').length
	);
	const sessionFormHeading = $derived(
		sessions.length === 0 ? 'Create the first session' : 'Log the next session'
	);
	const sessionFormDescription = $derived(
		sessions.length === 0
			? `Start a session record for ${campaignName}; upload is the next step after creation.`
			: 'Add the next table night to the archive, then upload the recording from the session workspace.'
	);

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
	<CampaignContextHeader
		heading={visibleCampaignName}
		headingId="campaign-sessions-heading"
		description={canCreateSession || sessions.length > 0
			? 'The table chronicle: captured sessions, drafts that need review, and stable official records.'
			: 'No private session materials are visible for the current access state.'}
	>
		{#snippet kicker()}
			<Users class="size-4" aria-hidden="true" />
			<span>{accessLabel}</span>
			<span aria-hidden="true" class="text-muted-foreground">/</span>
			<span class="text-foreground">Campaign archive</span>
		{/snippet}

		{#snippet badges()}
			<dl class="grid grid-cols-3 gap-1.5 text-sm sm:gap-2">
				<div class="campaign-stat">
					<dt class="text-xs font-medium text-muted-foreground">Visible sessions</dt>
					<dd class="mt-1 font-semibold text-foreground">{sessions.length}</dd>
				</div>
				<div class="campaign-stat">
					<dt class="text-xs font-medium text-muted-foreground">Official records</dt>
					<dd class="mt-1 font-semibold text-foreground">{officialSessionCount}</dd>
				</div>
				<div class="campaign-stat">
					<dt class="text-xs font-medium text-muted-foreground">Processing now</dt>
					<dd class="mt-1 font-semibold text-foreground">{activeProcessingCount}</dd>
				</div>
			</dl>
		{/snippet}

		{#snippet action()}
			{#if canCreateSession}
				<Button
					onclick={() => {
						createFormVisible = !createFormVisible;
					}}
					aria-expanded={sessions.length === 0 || createFormVisible}
					aria-controls="session-capture-panel"
				>
					<Plus data-icon="inline-start" class="size-4" aria-hidden="true" />
					<span>{sessions.length === 0 ? 'Create first session' : 'New session'}</span>
				</Button>
			{:else}
				<Button href="/" variant="outline">Workspace</Button>
			{/if}
		{/snippet}
	</CampaignContextHeader>

	{#if sessions.length === 0 && canCreateSession}
		{@render SessionCapturePanel()}
	{:else if sessions.length === 0}
		<Card class="campaign-surface-dashed shadow-none ring-0">
			<CardContent>
				<div class="flex items-start gap-3">
					<CampaignIconToken tone="supporting" class="mt-0.5">
						<BookOpen class="size-4" aria-hidden="true" />
					</CampaignIconToken>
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
		{#if canCreateSession && createFormVisible}
			{@render SessionCapturePanel()}
		{/if}

		<section aria-labelledby="session-ledger-heading" class="space-y-3">
			<div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
				<div class="space-y-1">
					<p class="campaign-kicker">
						<ScrollText class="size-4" aria-hidden="true" />
						<span>Session ledger</span>
					</p>
					<h2 id="session-ledger-heading" class="campaign-editorial-title text-2xl">
						Table chronicle
					</h2>
				</div>
				{#if reviewReadyCount > 0}
					<p class="text-sm font-medium text-campaign-field">
						{reviewReadyCount} ready for table review
					</p>
				{/if}
			</div>

			<ul class="grid gap-3">
				{#each sessions as session (session.sessionId)}
					<SessionLedgerRow {campaignId} {session} />
				{/each}
			</ul>
		</section>
	{/if}
</section>

{#snippet SessionCapturePanel()}
	<Card id="session-capture-panel" class="campaign-entry-panel shadow-none ring-0">
		<CardContent>
			<div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.7fr)] lg:items-start">
				<div class="flex items-start gap-3">
					<CampaignIconToken tone={sessions.length === 0 ? 'draft' : 'processing'} class="mt-0.5">
						{#if sessions.length === 0}
							<BookOpen class="size-4" aria-hidden="true" />
						{:else}
							<Sparkles class="size-4" aria-hidden="true" />
						{/if}
					</CampaignIconToken>
					<div class="space-y-1">
						<div class="space-y-1">
							<h2 class="text-base font-semibold">{sessionFormHeading}</h2>
							<p class="text-sm leading-6 text-muted-foreground">
								{sessionFormDescription}
							</p>
						</div>
					</div>
				</div>

				<form class="space-y-3" onsubmit={submitSession}>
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
					<Button type="submit" disabled={createPending} class="w-full sm:w-auto">
						<Plus data-icon="inline-start" class="size-4" aria-hidden="true" />
						<span>{createPending ? 'Creating session' : 'Create session'}</span>
					</Button>
				</form>
			</div>
		</CardContent>
	</Card>
{/snippet}
