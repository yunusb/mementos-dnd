<script lang="ts">
	import { AlertCircle, BookText, LoaderCircle, Plus, Save, Trash2 } from '@lucide/svelte';

	import {
		campaignEditorialTitleVariants,
		campaignKickerVariants
	} from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import CampaignAlert from '$lib/components/campaign-record/molecules/campaign-alert.svelte';
	import { AlertDescription } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { formatCount, formatDateTime } from '$lib/i18n/format';
	import CampaignIconToken from '$lib/components/campaign-record/atoms/campaign-icon-token.svelte';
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
	import { m } from '$lib/paraglide/messages';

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
			setError(m.vocabulary_enter_before_saving());
			return;
		}

		isAdding = true;
		feedback = { tone: 'status', message: m.vocabulary_adding_status() };

		const result = await addCampaignVocabularyHint({
			campaignId,
			text
		});

		isAdding = false;
		await handleMutationResult(result, {
			successMessage: m.vocabulary_added_status(),
			afterSuccess: () => {
				newHintText = '';
			}
		});
	}

	async function saveHint(hint: RemoteCampaignVocabularyHint) {
		const text = editText(hint).trim();
		if (text.length === 0) {
			setError(m.vocabulary_enter_before_saving());
			return;
		}

		savingHintId = hint.hintId;
		feedback = { tone: 'status', message: m.vocabulary_saving_status() };

		const result = await editCampaignVocabularyHint({
			campaignId,
			hintId: hint.hintId,
			text
		});

		savingHintId = null;
		await handleMutationResult(result, {
			successMessage: m.vocabulary_saved_status(),
			afterSuccess: () => clearEditText(hint.hintId)
		});
	}

	async function removeHint(hint: RemoteCampaignVocabularyHint) {
		removingHintId = hint.hintId;
		feedback = { tone: 'status', message: m.vocabulary_removing_status() };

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
		feedback = { tone: 'success', message: m.vocabulary_removed_status() };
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
				return m.vocabulary_members_only();
			case 'INVALID_INPUT':
				return m.vocabulary_enter_before_saving();
			case 'HINT_NOT_FOUND':
				return m.vocabulary_no_longer_available();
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
	<section
		aria-labelledby="vocabulary-hints-heading"
		class="border-y border-border py-5"
		aria-busy="true"
	>
		<div class="flex items-start gap-3" role="status">
			<CampaignIconToken tone="processing" class="mt-0.5">
				<LoaderCircle class="size-4 animate-spin" aria-hidden="true" />
			</CampaignIconToken>
			<div>
				<p class={campaignKickerVariants()}>{m.vocabulary_processing_context()}</p>
				<h2
					id="vocabulary-hints-heading"
					class={campaignEditorialTitleVariants({ class: 'mt-1 text-xl' })}
				>
					{m.vocabulary_heading()}
				</h2>
				<p class="mt-1 text-sm text-muted-foreground">{m.vocabulary_loading()}</p>
			</div>
		</div>
	</section>
{:else if hintsQuery.error}
	{@render VocabularyUnavailable('vocabulary-hints-failed-heading')}
{:else if hintsQuery.ready}
	{@const result = hintsQuery.current}
	{#if canRenderHints(result)}
		<section aria-labelledby="vocabulary-hints-heading" class="border-y border-border">
			<header class="grid gap-3 py-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-start">
				<CampaignIconToken tone="processing" class="mt-0.5">
					<BookText class="size-4" aria-hidden="true" />
				</CampaignIconToken>
				<div class="min-w-0">
					<p class={campaignKickerVariants()}>{m.vocabulary_processing_context()}</p>
					<h2
						id="vocabulary-hints-heading"
						class={campaignEditorialTitleVariants({ class: 'mt-1 text-xl' })}
					>
						{m.vocabulary_heading()}
					</h2>
					<p class="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
						{m.vocabulary_description()}
					</p>
				</div>
				<p class="text-xs text-muted-foreground tabular-nums sm:text-right">
					{result.hints.length === 1
						? m.vocabulary_count_saved_one()
						: m.vocabulary_count_saved_many({ count: formatCount(result.hints.length) })}
				</p>
			</header>

			<div class="space-y-5 border-t border-border py-5">
				<form class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end" onsubmit={addHint}>
					<div class="space-y-1.5">
						<Label for="campaign-vocabulary-hint">{m.vocabulary_hint_label()}</Label>
						<Input
							id="campaign-vocabulary-hint"
							bind:value={newHintText}
							placeholder={m.vocabulary_hint_placeholder()}
							disabled={isBusy}
							aria-describedby="campaign-vocabulary-hint-help"
						/>
						<p id="campaign-vocabulary-hint-help" class="text-xs leading-5 text-muted-foreground">
							{m.vocabulary_hint_help()}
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
						<span>{m.vocabulary_add_action()}</span>
					</Button>
				</form>

				{#if feedback !== null}
					<CampaignAlert
						tone={feedback.tone === 'success'
							? 'official'
							: feedback.tone === 'status'
								? 'processing'
								: 'blocked'}
						role={feedback.tone === 'error' ? 'alert' : 'status'}
					>
						{#if feedback.tone === 'error'}
							<AlertCircle class="mt-0.5 size-4" aria-hidden="true" />
						{/if}
						<AlertDescription>{feedback.message}</AlertDescription>
					</CampaignAlert>
				{/if}

				{#if result.hints.length === 0}
					<div class="border-t border-border pt-4">
						<h3 class="text-sm font-medium">{m.vocabulary_empty_heading()}</h3>
						<p class="mt-1 text-sm leading-6 text-muted-foreground">
							{m.vocabulary_empty_description()}
						</p>
					</div>
				{:else}
					<ul class="divide-y divide-border border-y border-border">
						{#each result.hints as hint (hint.hintId)}
							<li class="py-4">
								<form
									class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
									onsubmit={(event) => {
										event.preventDefault();
										void saveHint(hint);
									}}
								>
									<div class="space-y-1.5">
										<Label for={`campaign-vocabulary-hint-${hint.hintId}`} class="sr-only">
											{m.vocabulary_edit_label({ hint: hint.text })}
										</Label>
										<Input
											id={`campaign-vocabulary-hint-${hint.hintId}`}
											value={editText(hint)}
											disabled={isBusy}
											aria-label={m.vocabulary_edit_label({ hint: hint.text })}
											oninput={(event) => updateEditText(hint.hintId, event)}
										/>
										<p class="text-xs text-muted-foreground">
											{m.vocabulary_last_updated({ date: formatDateTime(hint.updatedAt) })}
										</p>
									</div>

									<div class="flex flex-wrap gap-2 sm:justify-end">
										<Button
											type="submit"
											variant="secondary"
											disabled={isBusy}
											aria-label={m.vocabulary_save_label({ hint: hint.text })}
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
											<span>{m.vocabulary_save_action()}</span>
										</Button>
										<Button
											type="button"
											variant="destructive"
											disabled={isBusy}
											aria-label={m.vocabulary_remove_label({ hint: hint.text })}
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
											<span>{m.vocabulary_remove_action()}</span>
										</Button>
									</div>
								</form>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		</section>
	{:else}
		{@render VocabularyUnavailable('vocabulary-hints-denied-heading')}
	{/if}
{/if}

{#snippet VocabularyUnavailable(headingId: string)}
	<section aria-labelledby={headingId} class="border-y border-border py-5">
		<p class={campaignKickerVariants()}>{m.vocabulary_processing_context()}</p>
		<h2 id={headingId} class={campaignEditorialTitleVariants({ class: 'mt-1 text-xl' })}>
			{m.vocabulary_unavailable()}
		</h2>
		<p class="mt-1 text-sm leading-6 text-muted-foreground">
			{m.vocabulary_unavailable_description()}
		</p>
	</section>
{/snippet}
