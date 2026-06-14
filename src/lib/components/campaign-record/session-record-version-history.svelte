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

	function versionBadge(version: VersionHistoryDisplayEntry): string {
		if (version.current && 'correctionSource' in version) {
			return `v${version.versionNumber} current corrected version`;
		}

		if (version.current) {
			return `v${version.versionNumber} current official`;
		}

		return `v${version.versionNumber} older official`;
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
				{#each visibleHistory.versions as version (version.recordId)}
					<li class="space-y-2 rounded-md border border-border p-3">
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
							<span class="text-xs text-muted-foreground">{version.publishedAt}</span>
						</div>
						<div class="space-y-1">
							<p class="text-sm font-medium">{version.title}</p>
							<p class="text-sm leading-6 text-foreground">{version.body}</p>
						</div>
						{#if 'correctionSource' in version}
							<p class="text-xs leading-5 break-words text-muted-foreground">
								Source correction draft {version.correctionSource.correctionDraftRevisionId}; based
								on official v{version.correctionSource.sourceOfficialRecord.versionNumber}.
							</p>
						{/if}
					</li>
				{/each}
			</ol>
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
