<script lang="ts">
	import { AlertCircle, BookText, LoaderCircle, Plus, Save, Trash2 } from '@lucide/svelte';

	import { Alert, AlertDescription } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import {
		Card,
		CardContent,
		CardDescription,
		CardHeader,
		CardTitle
	} from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import CampaignIconToken from '$lib/components/campaign-record/atoms/campaign-icon-token.svelte';
	import CampaignStatusBadge from '$lib/components/campaign-record/atoms/campaign-status-badge.svelte';
	import {
		addCampaignVocabularyHint,
		editCampaignVocabularyHint,
		listCampaignVocabularyHints,
		removeCampaignVocabularyHint
	} from '$lib/modules/campaign-record/adapters/drivers/remote/vocabulary-hints.remote';
	import type {
		CampaignVocabularyHintMutationRemoteResult,
		ListCampaignVocabularyHintsRemoteResult,
		RemoteCampaignVocabularyHint,
		RemoveCampaignVocabularyHintRemoteResult,
		VocabularyHintRemoteFailureResult
	} from '$lib/modules/campaign-record/adapters/drivers/remote/vocabulary-hints.adapter';

	interface Props {
		campaignId: string;
	}

	type Feedback =
		| {
				tone: 'error';
				message: string;
		  }
		| {
				tone: 'success' | 'status';
				message: string;
		  };

	let { campaignId }: Props = $props();

	const hintsQuery = $derived(listCampaignVocabularyHints({ campaignId }));

	let newHintText = $state('');
	let editTextByHintId: Record<string, string> = $state({});
	let feedback: Feedback | null = $state(null);
	let isAdding = $state(false);
	let savingHintId: string | null = $state(null);
	let removingHintId: string | null = $state(null);

	const isBusy = $derived(isAdding || savingHintId !== null || removingHintId !== null);

	async function addHint(event: SubmitEvent) {
		event.preventDefault();

		const text = newHintText.trim();
		if (text.length === 0) {
			setError('Enter a vocabulary hint before saving.');
			return;
		}

		isAdding = true;
		feedback = { tone: 'status', message: 'Adding vocabulary hint.' };

		const result = await addCampaignVocabularyHint({
			campaignId,
			text
		});

		isAdding = false;
		await handleMutationResult(result, {
			successMessage: 'Vocabulary hint added.',
			afterSuccess: () => {
				newHintText = '';
			}
		});
	}

	async function saveHint(hint: RemoteCampaignVocabularyHint) {
		const text = editText(hint).trim();
		if (text.length === 0) {
			setError('Enter a vocabulary hint before saving.');
			return;
		}

		savingHintId = hint.hintId;
		feedback = { tone: 'status', message: 'Saving vocabulary hint.' };

		const result = await editCampaignVocabularyHint({
			campaignId,
			hintId: hint.hintId,
			text
		});

		savingHintId = null;
		await handleMutationResult(result, {
			successMessage: 'Vocabulary hint saved.',
			afterSuccess: () => clearEditText(hint.hintId)
		});
	}

	async function removeHint(hint: RemoteCampaignVocabularyHint) {
		removingHintId = hint.hintId;
		feedback = { tone: 'status', message: 'Removing vocabulary hint.' };

		const result = await removeCampaignVocabularyHint({
			campaignId,
			hintId: hint.hintId
		});

		removingHintId = null;
		await handleRemoveResult(result, hint.hintId);
	}

	async function handleMutationResult(
		result: CampaignVocabularyHintMutationRemoteResult,
		options: {
			successMessage: string;
			afterSuccess: () => void;
		}
	) {
		if (!result.ok) {
			setError(failureMessage(result));
			return;
		}

		options.afterSuccess();
		await hintsQuery.refresh();
		feedback = { tone: 'success', message: options.successMessage };
	}

	async function handleRemoveResult(
		result: RemoveCampaignVocabularyHintRemoteResult,
		hintId: string
	) {
		if (!result.ok) {
			setError(failureMessage(result));
			return;
		}

		clearEditText(hintId);
		await hintsQuery.refresh();
		feedback = { tone: 'success', message: 'Vocabulary hint removed.' };
	}

	function editText(hint: RemoteCampaignVocabularyHint): string {
		return editTextByHintId[hint.hintId] ?? hint.text;
	}

	function updateEditText(hintId: string, event: Event) {
		const input = event.currentTarget;
		if (!(input instanceof HTMLInputElement)) {
			return;
		}

		editTextByHintId = {
			...editTextByHintId,
			[hintId]: input.value
		};
	}

	function clearEditText(hintId: string) {
		const remaining = { ...editTextByHintId };
		delete remaining[hintId];
		editTextByHintId = remaining;
	}

	function setError(message: string) {
		feedback = { tone: 'error', message };
	}

	function failureMessage(failure: VocabularyHintRemoteFailureResult): string {
		switch (failure.code) {
			case 'ACCESS_DENIED':
				return 'Vocabulary hints are only available to campaign members.';
			case 'INVALID_INPUT':
				return 'Enter a vocabulary hint before saving.';
			case 'HINT_NOT_FOUND':
				return 'This vocabulary hint is no longer available.';
		}
	}

	function canRenderHints(result: ListCampaignVocabularyHintsRemoteResult): result is {
		ok: true;
		hints: RemoteCampaignVocabularyHint[];
	} {
		return result.ok;
	}
</script>

{#if hintsQuery.loading && !hintsQuery.ready}
	<Card aria-labelledby="vocabulary-hints-heading" class="campaign-record-sheet shadow-none ring-0">
		<CardHeader class="flex flex-row items-center gap-2">
			<CampaignIconToken tone="processing">
				<LoaderCircle class="size-4 animate-spin" aria-hidden="true" />
			</CampaignIconToken>
			<div>
				<CardTitle id="vocabulary-hints-heading" role="heading" aria-level={2}>
					Vocabulary hints
				</CardTitle>
				<CardDescription>Loading campaign vocabulary.</CardDescription>
			</div>
		</CardHeader>
	</Card>
{:else if hintsQuery.error}
	<Card
		aria-labelledby="vocabulary-hints-failed-heading"
		class="campaign-record-sheet shadow-none ring-0"
	>
		<CardHeader>
			<CardTitle id="vocabulary-hints-failed-heading" role="heading" aria-level={2}>
				Vocabulary hints unavailable
			</CardTitle>
			<CardDescription>Campaign vocabulary could not be opened for this request.</CardDescription>
		</CardHeader>
	</Card>
{:else if hintsQuery.ready}
	{@const result = hintsQuery.current}
	{#if canRenderHints(result)}
		<Card
			aria-labelledby="vocabulary-hints-heading"
			class="campaign-record-sheet shadow-none ring-0"
		>
			<CardHeader class="flex flex-row items-start gap-3">
				<CampaignIconToken tone="processing">
					<BookText class="size-4" aria-hidden="true" />
				</CampaignIconToken>
				<div class="min-w-0 space-y-2">
					<CardTitle id="vocabulary-hints-heading" role="heading" aria-level={2}>
						Vocabulary hints
					</CardTitle>
					<CardDescription>
						Names, places, and table-specific terms that help future session processing.
					</CardDescription>
					<div class="flex flex-wrap gap-2">
						<CampaignStatusBadge tone="supporting">
							{result.hints.length} saved {result.hints.length === 1 ? 'hint' : 'hints'}
						</CampaignStatusBadge>
						<CampaignStatusBadge tone="processing">Processing support</CampaignStatusBadge>
					</div>
				</div>
			</CardHeader>

			<CardContent class="space-y-4">
				<div class="campaign-field-note p-3">
					<p class="text-sm font-medium">Table vocabulary</p>
					<p class="mt-1 text-sm leading-6 text-muted-foreground">
						Add character names, locations, factions, spells, or house terms before processing a
						recording.
					</p>
				</div>

				<form class="space-y-3" onsubmit={addHint}>
					<div class="space-y-1.5">
						<Label for="campaign-vocabulary-hint">Vocabulary hint</Label>
						<Input
							id="campaign-vocabulary-hint"
							bind:value={newHintText}
							placeholder="Strahd von Zarovich"
							disabled={isBusy}
							aria-describedby="campaign-vocabulary-hint-help"
						/>
						<p id="campaign-vocabulary-hint-help" class="text-xs leading-5 text-muted-foreground">
							Add one name, location, or table-specific term at a time.
						</p>
					</div>

					<Button type="submit" disabled={isBusy}>
						{#if isAdding}
							<LoaderCircle
								data-icon="inline-start"
								class="size-4 animate-spin"
								aria-hidden="true"
							/>
						{:else}
							<Plus data-icon="inline-start" class="size-4" aria-hidden="true" />
						{/if}
						<span>Add hint</span>
					</Button>
				</form>

				{#if feedback !== null}
					<Alert
						variant={feedback.tone === 'error' ? 'destructive' : 'default'}
						class={feedback.tone === 'success'
							? 'campaign-tone-official'
							: feedback.tone === 'status'
								? 'campaign-tone-processing'
								: undefined}
						role={feedback.tone === 'error' ? 'alert' : 'status'}
					>
						{#if feedback.tone === 'error'}
							<AlertCircle class="mt-0.5 size-4" aria-hidden="true" />
						{/if}
						<AlertDescription>{feedback.message}</AlertDescription>
					</Alert>
				{/if}

				{#if result.hints.length === 0}
					<div class="campaign-surface-dashed p-4">
						<h3 class="text-sm font-medium">No vocabulary hints yet</h3>
						<p class="mt-1 text-sm leading-6 text-muted-foreground">
							The campaign remains usable without hints; add names before a lore-heavy session.
						</p>
					</div>
				{:else}
					<ul class="space-y-3">
						{#each result.hints as hint (hint.hintId)}
							<li class="campaign-field-note p-3">
								<form
									class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"
									onsubmit={(event) => {
										event.preventDefault();
										void saveHint(hint);
									}}
								>
									<div class="space-y-1.5">
										<Label for={`campaign-vocabulary-hint-${hint.hintId}`} class="sr-only">
											Edit vocabulary hint {hint.text}
										</Label>
										<Input
											id={`campaign-vocabulary-hint-${hint.hintId}`}
											value={editText(hint)}
											disabled={isBusy}
											aria-label={`Edit vocabulary hint ${hint.text}`}
											oninput={(event) => updateEditText(hint.hintId, event)}
										/>
										<p class="text-xs text-muted-foreground">
											Last updated {hint.updatedAt}
										</p>
									</div>

									<div class="flex flex-wrap gap-2 sm:justify-end">
										<Button
											type="submit"
											variant="secondary"
											disabled={isBusy}
											aria-label={`Save ${hint.text}`}
										>
											{#if savingHintId === hint.hintId}
												<LoaderCircle
													data-icon="inline-start"
													class="size-4 animate-spin"
													aria-hidden="true"
												/>
											{:else}
												<Save data-icon="inline-start" class="size-4" aria-hidden="true" />
											{/if}
											<span>Save</span>
										</Button>
										<Button
											type="button"
											variant="destructive"
											disabled={isBusy}
											aria-label={`Remove ${hint.text}`}
											onclick={() => removeHint(hint)}
										>
											{#if removingHintId === hint.hintId}
												<LoaderCircle
													data-icon="inline-start"
													class="size-4 animate-spin"
													aria-hidden="true"
												/>
											{:else}
												<Trash2 data-icon="inline-start" class="size-4" aria-hidden="true" />
											{/if}
											<span>Remove</span>
										</Button>
									</div>
								</form>
							</li>
						{/each}
					</ul>
				{/if}
			</CardContent>
		</Card>
	{:else}
		<Card
			aria-labelledby="vocabulary-hints-denied-heading"
			class="campaign-record-sheet shadow-none ring-0"
		>
			<CardHeader>
				<CardTitle id="vocabulary-hints-denied-heading" role="heading" aria-level={2}>
					Vocabulary hints unavailable
				</CardTitle>
				<CardDescription>Campaign vocabulary could not be opened for this request.</CardDescription>
			</CardHeader>
		</Card>
	{/if}
{/if}
