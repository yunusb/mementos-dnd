<script lang="ts">
	import { LoaderCircle } from '@lucide/svelte';

	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages.js';

	interface Props {
		open?: boolean;
		saving?: boolean;
		saveIssue?: boolean;
		onSaveAndContinue: () => void | Promise<void>;
		onKeepEditing: () => void;
		onDiscardAndContinue: () => void;
	}

	let {
		open = $bindable(false),
		saving = false,
		saveIssue = false,
		onSaveAndContinue,
		onKeepEditing,
		onDiscardAndContinue
	}: Props = $props();
</script>

<AlertDialog.Root bind:open>
	<AlertDialog.Content class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
		<AlertDialog.Header>
			<AlertDialog.Title class="font-serif text-xl leading-tight">
				{m.locale_change_dialog_title()}
			</AlertDialog.Title>
			<AlertDialog.Description class="leading-6 text-pretty">
				{m.locale_change_dialog_description()}
			</AlertDialog.Description>
		</AlertDialog.Header>

		{#if saveIssue}
			<p role="alert" class="text-sm leading-6 font-medium text-campaign-state-blocked-content">
				{m.locale_change_save_issue()}
			</p>
		{/if}

		<AlertDialog.Footer class="flex-col items-stretch sm:grid sm:grid-cols-2">
			<Button
				type="button"
				class="w-full"
				disabled={saving}
				onclick={() => void onSaveAndContinue()}
			>
				{#if saving}
					<LoaderCircle data-icon="inline-start" class="size-4 animate-spin" aria-hidden="true" />
					<span>{m.locale_change_saving_continue()}</span>
				{:else}
					<span>{m.locale_change_save_continue()}</span>
				{/if}
			</Button>
			<Button
				type="button"
				variant="outline"
				class="w-full"
				disabled={saving}
				onclick={onKeepEditing}
			>
				{m.locale_change_keep_editing()}
			</Button>
			<Button
				type="button"
				variant="destructive"
				class="w-full whitespace-normal sm:col-span-2"
				disabled={saving}
				onclick={onDiscardAndContinue}
			>
				{m.locale_change_discard()}
			</Button>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
