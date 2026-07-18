<script lang="ts">
	import { AlertTriangle, CheckCircle, LoaderCircle } from '@lucide/svelte';

	import { campaignMetadataLabelVariants } from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import CampaignAlert from '$lib/components/campaign-record/molecules/campaign-alert.svelte';
	import { AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import { formatCount, formatDateTime } from '$lib/i18n/format';
	import type {
		RemoteOfficialPublishedSessionRecordSummary,
		ReadSessionRecordVersionHistoryRemoteResult,
		RemoteSessionRecordVersionHistory,
		RemoteSessionRecordVersionHistoryEntry
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';
	import * as m from '$lib/paraglide/messages.js';

	type ReadSessionRecordVersionHistory = (input: {
		campaignId: string;
		sessionId: string;
		requestKey?: string;
	}) => Promise<ReadSessionRecordVersionHistoryRemoteResult>;
	type HistoryLoadState = 'idle' | 'loading' | 'ready';
	type VersionHistoryDisplayEntry =
		| RemoteSessionRecordVersionHistoryEntry
		| (RemoteOfficialPublishedSessionRecordSummary & { body: string; current: boolean });

	interface Props {
		campaignId: string;
		sessionId: string;
		readSessionRecordVersionHistory: ReadSessionRecordVersionHistory;
		optimisticVersions?: readonly VersionHistoryDisplayEntry[] | null;
		refreshKey?: string;
		headingLevel?: 2 | 3 | 4;
	}

	let {
		campaignId,
		sessionId,
		readSessionRecordVersionHistory,
		optimisticVersions = null,
		refreshKey = '',
		headingLevel = 2
	}: Props = $props();

	let currentLoadKey = $state('');
	let loadState = $state<HistoryLoadState>('idle');
	let historyResult = $state<ReadSessionRecordVersionHistoryRemoteResult | null>(null);

	const loadKey = $derived(`${campaignId}:${sessionId}:${refreshKey}`);
	const history = $derived(versionHistory(historyResult));
	const visibleHistory = $derived(
		history ??
			(optimisticVersions !== null && optimisticVersions.length > 0
				? {
						campaignId,
						sessionId,
						versions: optimisticVersions
					}
				: null)
	);
	const uniqueVersions = $derived(
		visibleHistory === null ? [] : deduplicateVersionEntries(visibleHistory.versions)
	);
	const currentVersions = $derived(uniqueVersions.filter((version) => version.current));
	const olderVersions = $derived(
		currentVersions.length > 0
			? uniqueVersions.filter((version) => !version.current)
			: uniqueVersions.slice(1)
	);

	$effect(() => {
		if (currentLoadKey === loadKey) {
			return;
		}

		currentLoadKey = loadKey;
		void loadVersionHistory(loadKey);
	});

	async function loadVersionHistory(expectedLoadKey = loadKey) {
		loadState = 'loading';
		const result = await readSessionRecordVersionHistory({
			campaignId,
			sessionId,
			requestKey: expectedLoadKey
		}).catch(
			(): ReadSessionRecordVersionHistoryRemoteResult => ({
				ok: false,
				code: 'INVALID_INPUT'
			})
		);
		if (currentLoadKey !== expectedLoadKey) {
			return;
		}

		historyResult = result;
		loadState = 'ready';
	}

	function versionHistory(
		result: ReadSessionRecordVersionHistoryRemoteResult | null
	): RemoteSessionRecordVersionHistory | null {
		return result !== null && result.ok ? result.history : null;
	}

	function deduplicateVersionEntries(
		versions: readonly VersionHistoryDisplayEntry[]
	): VersionHistoryDisplayEntry[] {
		const uniqueVersions: VersionHistoryDisplayEntry[] = [];
		for (const version of versions) {
			const existingIndex = uniqueVersions.findIndex(
				(uniqueVersion) => uniqueVersion.recordId === version.recordId
			);
			if (existingIndex === -1) {
				uniqueVersions.push(version);
				continue;
			}

			if (!uniqueVersions[existingIndex].current && version.current) {
				uniqueVersions[existingIndex] = version;
			}
		}

		return uniqueVersions;
	}

	function versionBadge(version: VersionHistoryDisplayEntry): string {
		if (version.current && 'correctionSource' in version) {
			return m.history_badge_current_corrected({ version: formatCount(version.versionNumber) });
		}

		if (version.current) {
			return m.history_badge_current_official({ version: formatCount(version.versionNumber) });
		}

		return m.history_badge_older_official({ version: formatCount(version.versionNumber) });
	}

	function olderVersionSummary(count: number): string {
		return count === 1
			? m.history_show_older_one()
			: m.history_show_older_many({ count: formatCount(count) });
	}

	function formattedPublicationDate(value: string): string {
		const publishedAt = new Date(value);
		if (Number.isNaN(publishedAt.getTime())) {
			return m.history_date_unavailable();
		}

		return formatDateTime(publishedAt, { timeZone: 'UTC' });
	}

	function unavailableMessage(
		result: Exclude<ReadSessionRecordVersionHistoryRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return m.history_members_only();
			case 'INVALID_INPUT':
				return m.history_load_invalid();
			case 'SESSION_NOT_FOUND':
				return m.history_session_missing();
		}
	}
</script>

<section aria-labelledby="session-version-history-heading" class="min-w-0">
	<header class="border-b border-campaign-border pb-4">
		<p
			class="text-xs leading-5 font-semibold tracking-kicker text-campaign-state-processing-content uppercase"
		>
			{m.history_kicker()}
		</p>
		<div
			id="session-version-history-heading"
			class="font-record mt-2 text-2xl leading-tight font-medium tracking-section text-foreground"
			role="heading"
			aria-level={headingLevel}
		>
			{m.history_heading()}
		</div>
		<p class="mt-1 text-sm leading-6 text-muted-foreground">
			{m.history_description()}
		</p>
	</header>

	<div class="space-y-3">
		{#if loadState === 'loading' && visibleHistory === null}
			<p role="status" class="flex gap-2 py-4 text-sm leading-6 text-muted-foreground">
				<LoaderCircle
					class="mt-1 size-4 shrink-0 animate-spin motion-reduce:animate-none"
					aria-hidden="true"
				/>
				<span>{m.history_loading()}</span>
			</p>
		{:else if visibleHistory !== null}
			{#if loadState === 'loading'}
				<p role="status" class="flex gap-2 pt-3 text-sm leading-6 text-muted-foreground">
					<LoaderCircle
						class="mt-1 size-4 shrink-0 animate-spin motion-reduce:animate-none"
						aria-hidden="true"
					/>
					<span>{m.history_refreshing()}</span>
				</p>
			{/if}
			<div
				class={campaignMetadataLabelVariants({
					class:
						'hidden grid-cols-[4.5rem_minmax(0,1fr)_minmax(10rem,0.6fr)] border-b border-campaign-border py-2 text-muted-foreground md:grid'
				})}
			>
				<span>{m.history_column_version()}</span>
				<span>{m.history_column_publication()}</span>
				<span>{m.history_column_origin()}</span>
			</div>
			<ol class="divide-y divide-campaign-border border-b border-campaign-border">
				{#each currentVersions as version (version.recordId)}
					{@render VersionHistoryEntry(version)}
				{/each}
				{#if currentVersions.length === 0}
					{#each uniqueVersions.slice(0, 1) as version (version.recordId)}
						{@render VersionHistoryEntry(version)}
					{/each}
				{/if}
			</ol>
			{#if olderVersions.length > 0}
				<details class="border-b border-campaign-border">
					<summary
						class="cursor-pointer py-3 text-sm leading-6 font-semibold text-campaign-action underline-offset-4 hover:underline"
					>
						{olderVersionSummary(olderVersions.length)}
					</summary>
					<ol class="divide-y divide-campaign-border border-t border-campaign-border">
						{#each olderVersions as version (version.recordId)}
							{@render VersionHistoryEntry(version)}
						{/each}
					</ol>
				</details>
			{/if}
		{:else if historyResult !== null && !historyResult.ok}
			<CampaignAlert role="status" tone="draft" class="mt-3 rounded-sm">
				<AlertTriangle class="size-4" aria-hidden="true" />
				<AlertTitle role="heading" aria-level={headingLevel + 1}>
					{m.history_unavailable()}
				</AlertTitle>
				<AlertDescription>{unavailableMessage(historyResult)}</AlertDescription>
			</CampaignAlert>
		{/if}
	</div>
</section>

{#snippet VersionHistoryEntry(version: VersionHistoryDisplayEntry)}
	<li
		class="grid min-w-0 grid-cols-[4.5rem_minmax(0,1fr)] gap-y-2 py-4 md:grid-cols-[4.5rem_minmax(0,1fr)_minmax(10rem,0.6fr)]"
	>
		<div class="font-record text-xl leading-6 font-medium text-foreground tabular-nums">
			{m.history_version_short({ version: String(version.versionNumber).padStart(2, '0') })}
		</div>
		<div class="min-w-0 space-y-1 pr-3">
			<p
				class={[
					'flex items-center gap-2 text-sm leading-5 font-semibold',
					version.current ? 'text-campaign-state-official-content' : 'text-foreground'
				]}
			>
				{#if version.current}
					<CheckCircle class="size-4 shrink-0" aria-hidden="true" />
				{/if}
				<span>{versionBadge(version)}</span>
			</p>
			<p class="text-sm leading-5 font-medium text-foreground">{version.title}</p>
			<time
				datetime={version.publishedAt}
				class="block text-xs leading-5 text-muted-foreground tabular-nums"
			>
				{m.history_published_at({ date: formattedPublicationDate(version.publishedAt) })}
			</time>
			{#if version.current}
				<p class="text-sm leading-6 text-muted-foreground">
					{m.history_current_description()}
				</p>
			{:else}
				<p class="text-sm leading-6 whitespace-pre-line text-foreground">{version.body}</p>
			{/if}
		</div>
		<div class="col-start-2 min-w-0 text-xs leading-5 text-muted-foreground md:col-start-auto">
			{#if 'correctionSource' in version}
				<p class="break-words">
					{m.history_corrected_from({
						version: formatCount(version.correctionSource.sourceOfficialRecord.versionNumber)
					})}
				</p>
			{:else}
				<p>{m.history_published_from_review()}</p>
			{/if}
		</div>
	</li>
{/snippet}
