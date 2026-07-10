<script lang="ts">
	import { AlertTriangle, History, LoaderCircle } from '@lucide/svelte';

	import { Alert, AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Card, CardContent, CardHeader, CardTitle } from '$lib/components/ui/card';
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

<Card role="region" aria-labelledby="session-version-history-heading">
	<CardHeader class="flex flex-row items-start gap-3">
		<span
			class="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-700"
		>
			<History class="size-4" aria-hidden="true" />
		</span>
		<div class="min-w-0 space-y-2">
			<CardTitle id="session-version-history-heading" role="heading" aria-level={headingLevel}>
				Version history
			</CardTitle>
			<p class="text-sm leading-6 text-muted-foreground">
				Current and older official records remain readable without mutation controls.
			</p>
		</div>
	</CardHeader>

	<CardContent class="space-y-4">
		{#if loadState === 'loading' && visibleHistory === null}
			<p role="status" class="flex gap-2 text-sm leading-6 text-muted-foreground">
				<LoaderCircle class="mt-1 size-4 shrink-0 animate-spin" aria-hidden="true" />
				<span>Loading version history...</span>
			</p>
		{:else if visibleHistory !== null}
			{#if loadState === 'loading'}
				<p role="status" class="flex gap-2 text-sm leading-6 text-muted-foreground">
					<LoaderCircle class="mt-1 size-4 shrink-0 animate-spin" aria-hidden="true" />
					<span>Refreshing version history...</span>
				</p>
			{/if}
			<ol class="space-y-3">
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
				<details class="rounded-md border border-border bg-muted/25 px-3 py-3">
					<summary
						class="cursor-pointer text-sm leading-6 font-medium text-foreground underline-offset-4 hover:underline"
					>
						{olderVersionSummary(olderVersions.length)}
					</summary>
					<ol class="mt-3 space-y-3">
						{#each olderVersions as version (version.recordId)}
							{@render VersionHistoryEntry(version)}
						{/each}
					</ol>
				</details>
			{/if}
		{:else if historyResult !== null && !historyResult.ok}
			<Alert role="status" class="border-amber-300 bg-amber-50 text-amber-950">
				<AlertTriangle class="size-4" aria-hidden="true" />
				<AlertTitle role="heading" aria-level={headingLevel + 1}>
					Version history unavailable
				</AlertTitle>
				<AlertDescription>{unavailableMessage(historyResult)}</AlertDescription>
			</Alert>
		{/if}
	</CardContent>
</Card>

{#snippet VersionHistoryEntry(version: VersionHistoryDisplayEntry)}
	<li class="space-y-2 rounded-md border border-border bg-background p-3">
		<div class="flex flex-wrap items-center gap-2">
			<Badge
				variant="outline"
				class={[
					version.current && 'border-emerald-200 bg-emerald-50 text-emerald-800',
					!version.current && 'text-muted-foreground'
				]}
			>
				{versionBadge(version)}
			</Badge>
			<time datetime={version.publishedAt} class="text-xs text-muted-foreground tabular-nums">
				{formattedPublicationDate(version.publishedAt)}
			</time>
		</div>
		<div class="space-y-1">
			<p class="text-sm font-medium">{version.title}</p>
			{#if version.current}
				<p class="text-sm leading-6 text-muted-foreground">
					This is the current table-visible record.
				</p>
			{:else}
				<p class="text-sm leading-6 text-foreground">{version.body}</p>
			{/if}
		</div>
		{#if 'correctionSource' in version}
			<p class="text-xs leading-5 break-words text-muted-foreground">
				Corrected from official v{version.correctionSource.sourceOfficialRecord.versionNumber}.
			</p>
		{:else}
			<p class="text-xs leading-5 text-muted-foreground">
				Published from the reviewed campaign log.
			</p>
		{/if}
	</li>
{/snippet}
