<script lang="ts">
	import { tick } from 'svelte';
	import { BookOpen, Plus, ScrollText, Users, X } from '@lucide/svelte';

	import {
		campaignEditorialTitleVariants,
		campaignKickerVariants
	} from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import CampaignIconToken from '$lib/components/campaign-record/atoms/campaign-icon-token.svelte';
	import { campaignDisplayName } from '$lib/components/campaign-record/display-labels';
	import CampaignContextHeader from '$lib/components/campaign-record/molecules/campaign-context-header.svelte';
	import SessionLedgerRow from '$lib/components/campaign-record/molecules/session-ledger-row.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { formatCount } from '$lib/i18n/format';
	import type {
		CreateCampaignSessionRemoteResult,
		RemoteCreatedCampaignSessionView,
		RemoteVisibleCampaignSessionView
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';
	import { m } from '$lib/paraglide/messages';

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
	let sessionTitleInput: HTMLInputElement | null = $state(null);

	const campaignName = $derived(campaignTitle ?? campaignDisplayName(campaignId));
	const visibleCampaignName = $derived(
		canCreateSession || sessions.length > 0 ? campaignName : m.session_private_workspace()
	);
	const accessLabel = $derived(
		canCreateSession || sessions.length > 0
			? m.session_invited_table_access()
			: m.session_private_campaign_access()
	);
	const officialSessionCount = $derived(
		sessions.filter((session) => session.latestPublishedRecord !== null).length
	);
	const activeProcessingCount = $derived(
		sessions.filter(
			(session) =>
				session.processingStatus?.status === 'transcribing' ||
				session.processingStatus?.status === 'generating_campaign_log' ||
				(session.processingStatus === null &&
					session.processingActivation?.status === 'processing_started')
		).length
	);
	const reviewReadyCount = $derived(
		sessions.filter((session) => session.processingStatus?.status === 'ready_for_review').length
	);
	const campaignSummary = $derived(summarySentence());
	const sessionFormHeading = $derived(
		sessions.length === 0 ? m.session_create_first() : m.session_log_next()
	);
	const sessionFormDescription = $derived(
		sessions.length === 0
			? m.session_create_first_description({ campaign: campaignName })
			: m.session_log_next_description()
	);

	function summarySentence(): string {
		if (!canCreateSession && sessions.length === 0) {
			return m.session_none_visible_summary();
		}

		const details = [
			sessions.length === 1
				? m.session_summary_session_one()
				: m.session_summary_session_many({ count: formatCount(sessions.length) }),
			officialSessionCount === 1
				? m.session_summary_official_one()
				: m.session_summary_official_many({ count: formatCount(officialSessionCount) }),
			m.session_summary_processing({ count: formatCount(activeProcessingCount) })
		];
		if (reviewReadyCount > 0) {
			details.push(
				reviewReadyCount === 1
					? m.session_summary_ready_one()
					: m.session_summary_ready_many({ count: formatCount(reviewReadyCount) })
			);
		}

		return m.session_summary({ details: details.join(' · ') });
	}

	async function showCreateForm() {
		createFormVisible = true;
		createError = null;
		await tick();
		sessionTitleInput?.focus();
	}

	function hideCreateForm() {
		createFormVisible = false;
		sessionTitle = '';
		createError = null;
	}

	async function submitSession(event: SubmitEvent) {
		event.preventDefault();
		const title = sessionTitle.trim();
		if (title.length === 0) {
			createError = m.session_title_required();
			return;
		}

		if (createCampaignSession === undefined) {
			createError = m.session_creation_unavailable();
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
				result.code === 'ACCESS_DENIED' ? m.session_creation_denied() : m.session_title_prompt();
		} finally {
			createPending = false;
		}
	}
</script>

<section aria-labelledby="campaign-sessions-heading" class="space-y-7">
	<CampaignContextHeader
		heading={visibleCampaignName}
		headingId="campaign-sessions-heading"
		description={campaignSummary}
	>
		{#snippet kicker()}
			<Users class="size-4" aria-hidden="true" />
			<span>{accessLabel}</span>
			<span aria-hidden="true" class="text-muted-foreground">/</span>
			<span class="text-foreground">{m.campaign_archive()}</span>
		{/snippet}

		{#snippet action()}
			{#if canCreateSession && sessions.length > 0}
				{#if createFormVisible}
					<Button
						type="button"
						variant="outline"
						onclick={hideCreateForm}
						aria-expanded="true"
						aria-controls="session-capture-panel"
					>
						<X data-icon="inline-start" class="size-4" aria-hidden="true" />
						<span>{m.session_close_form()}</span>
					</Button>
				{:else}
					<Button
						type="button"
						onclick={showCreateForm}
						aria-expanded="false"
						aria-controls="session-capture-panel"
					>
						<Plus data-icon="inline-start" class="size-4" aria-hidden="true" />
						<span>{m.session_new()}</span>
					</Button>
				{/if}
			{:else if !canCreateSession}
				<Button href="/" variant="outline">{m.session_workspace_action()}</Button>
			{/if}
		{/snippet}
	</CampaignContextHeader>

	{#if sessions.length === 0 && canCreateSession}
		{@render SessionCapturePanel()}
	{:else if sessions.length === 0}
		<section
			class="flex items-start gap-3 border-y border-border py-5"
			aria-labelledby="no-visible-sessions-heading"
		>
			<CampaignIconToken tone="supporting" class="mt-0.5">
				<BookOpen class="size-4" aria-hidden="true" />
			</CampaignIconToken>
			<div>
				<h2
					id="no-visible-sessions-heading"
					class={campaignEditorialTitleVariants({ class: 'text-xl' })}
				>
					{m.session_no_visible_heading()}
				</h2>
				<p class="mt-1 text-sm leading-6 text-muted-foreground">
					{m.session_no_visible_description()}
				</p>
			</div>
		</section>
	{:else}
		{#if canCreateSession && createFormVisible}
			{@render SessionCapturePanel()}
		{/if}

		<section aria-labelledby="session-ledger-heading">
			<div class="flex items-end justify-between gap-4 pb-3">
				<div>
					<p class={campaignKickerVariants()}>
						<ScrollText class="size-4" aria-hidden="true" />
						<span>{m.session_ledger()}</span>
					</p>
					<h2
						id="session-ledger-heading"
						class={campaignEditorialTitleVariants({ class: 'mt-1 text-2xl' })}
					>
						{m.session_table_chronicle()}
					</h2>
				</div>
				<p class="text-xs text-muted-foreground tabular-nums">
					{String(sessions.length).padStart(2, '0')}
					{sessions.length === 1 ? m.session_record_count_one() : m.session_record_count_many()}
				</p>
			</div>

			<ol
				class="divide-y divide-border border-y border-border"
				aria-label={m.session_campaign_sessions_label()}
			>
				{#each sessions as session, index (session.sessionId)}
					<SessionLedgerRow {campaignId} {session} index={index + 1} />
				{/each}
			</ol>
		</section>
	{/if}
</section>

{#snippet SessionCapturePanel()}
	<section
		id="session-capture-panel"
		aria-labelledby="session-capture-heading"
		class="border-y border-border py-5"
	>
		<div class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.72fr)] lg:items-start">
			<div class="flex items-start gap-3">
				<CampaignIconToken tone={sessions.length === 0 ? 'draft' : 'processing'} class="mt-0.5">
					<BookOpen class="size-4" aria-hidden="true" />
				</CampaignIconToken>
				<div>
					<h2
						id="session-capture-heading"
						class={campaignEditorialTitleVariants({ class: 'text-xl' })}
					>
						{sessionFormHeading}
					</h2>
					<p class="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">
						{sessionFormDescription}
					</p>
				</div>
			</div>

			<form class="space-y-3" onsubmit={submitSession}>
				<div class="space-y-2">
					<Label for="session-title">{m.session_title_label()}</Label>
					<Input
						id="session-title"
						bind:ref={sessionTitleInput}
						value={sessionTitle}
						oninput={(event) => {
							sessionTitle = event.currentTarget.value;
						}}
						aria-invalid={createError !== null}
						aria-describedby={createError === null ? undefined : 'session-title-error'}
						placeholder={m.session_title_placeholder()}
					/>
				</div>
				{#if createError !== null}
					<p id="session-title-error" class="text-sm text-destructive" role="alert">
						{createError}
					</p>
				{/if}
				<Button type="submit" disabled={createPending} class="w-full sm:w-auto">
					<Plus data-icon="inline-start" class="size-4" aria-hidden="true" />
					<span>{createPending ? m.session_creating() : m.session_create()}</span>
				</Button>
			</form>
		</div>
	</section>
{/snippet}
