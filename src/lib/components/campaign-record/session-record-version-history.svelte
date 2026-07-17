<script lang="ts">
	import { AlertTriangle, CheckCircle, LoaderCircle } from '@lucide/svelte';

	import { campaignMetadataLabelVariants } from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import CampaignAlert from '$lib/components/campaign-record/molecules/campaign-alert.svelte';
	import { AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import type {
		RemoteOfficialPublishedSessionRecordSummary,
		ReadSessionRecordVersionHistoryRemoteResult,
		RemoteSessionRecordVersionHistory,
		RemoteSessionRecordVersionHistoryEntry
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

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
			return `v${version.versionNumber} current corrected version`;
		}

		if (version.current) {
			return `v${version.versionNumber} current official`;
		}

		return `v${version.versionNumber} older official`;
	}

	function olderVersionSummary(count: number): string {
		return `Show ${count} older official version${count === 1 ? '' : 's'}`;
	}

	function formattedPublicationDate(value: string): string {
		const publishedAt = new Date(value);
		if (Number.isNaN(publishedAt.getTime())) {
			return 'Publication date unavailable';
		}

		return new Intl.DateTimeFormat('en-GB', {
			day: '2-digit',
			month: 'short',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
			timeZone: 'UTC',
			timeZoneName: 'short'
		}).format(publishedAt);
	}

	function unavailableMessage(
		result: Exclude<ReadSessionRecordVersionHistoryRemoteResult, { ok: true }>
	): string {
		switch (result.code) {
			case 'ACCESS_DENIED':
				return 'Version history is only available to campaign members.';
			case 'INVALID_INPUT':
				return 'Version history could not be loaded for this session.';
			case 'SESSION_NOT_FOUND':
				return 'This session is no longer available.';
		}
	}
</script>

<section aria-labelledby="session-version-history-heading" class="min-w-0">
	<header class="border-b border-campaign-border pb-4">
		<p
			class="text-xs leading-5 font-semibold tracking-kicker text-campaign-state-processing-content uppercase"
		>
			Official record history
		</p>
		<div
			id="session-version-history-heading"
			class="font-record mt-2 text-2xl leading-tight font-medium tracking-section text-foreground"
			role="heading"
			aria-level={headingLevel}
		>
			Version history
		</div>
		<p class="mt-1 text-sm leading-6 text-muted-foreground">
			Current official record first. Earlier versions remain unchanged.
		</p>
	</header>

	<div class="space-y-3">
		{#if loadState === 'loading' && visibleHistory === null}
			<p role="status" class="flex gap-2 py-4 text-sm leading-6 text-muted-foreground">
				<LoaderCircle
					class="mt-1 size-4 shrink-0 animate-spin motion-reduce:animate-none"
					aria-hidden="true"
				/>
				<span>Loading version history...</span>
			</p>
		{:else if visibleHistory !== null}
			{#if loadState === 'loading'}
				<p role="status" class="flex gap-2 pt-3 text-sm leading-6 text-muted-foreground">
					<LoaderCircle
						class="mt-1 size-4 shrink-0 animate-spin motion-reduce:animate-none"
						aria-hidden="true"
					/>
					<span>Refreshing version history...</span>
				</p>
			{/if}
			<div
				class={campaignMetadataLabelVariants({
					class:
						'hidden grid-cols-[4.5rem_minmax(0,1fr)_minmax(10rem,0.6fr)] border-b border-campaign-border py-2 text-muted-foreground md:grid'
				})}
			>
				<span>Version</span>
				<span>Publication</span>
				<span>Origin</span>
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
					Version history unavailable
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
			v{String(version.versionNumber).padStart(2, '0')}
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
				Published {formattedPublicationDate(version.publishedAt)}
			</time>
			{#if version.current}
				<p class="text-sm leading-6 text-muted-foreground">
					This is the current table-visible record.
				</p>
			{:else}
				<p class="text-sm leading-6 whitespace-pre-line text-foreground">{version.body}</p>
			{/if}
		</div>
		<div class="col-start-2 min-w-0 text-xs leading-5 text-muted-foreground md:col-start-auto">
			{#if 'correctionSource' in version}
				<p class="break-words">
					Corrected from official v{version.correctionSource.sourceOfficialRecord.versionNumber}.
				</p>
			{:else}
				<p>Published from the reviewed campaign log.</p>
			{/if}
		</div>
	</li>
{/snippet}
