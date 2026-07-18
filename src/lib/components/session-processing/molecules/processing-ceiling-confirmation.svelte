<script lang="ts">
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { m } from '$lib/paraglide/messages';

	interface Props {
		open: boolean;
		currentValue: number;
		pending: boolean;
		onOpenChange: (open: boolean) => void;
		onConfirm: (value: number, reason: string) => void | Promise<void>;
	}

	let { open, currentValue, pending, onOpenChange, onConfirm }: Props = $props();
	let value = $state('');
	let reason = $state('');
	let valueError = $state<string | null>(null);
	let reasonError = $state<string | null>(null);

	$effect(() => {
		if (open) value = String(currentValue);
		if (!open) {
			reason = '';
			valueError = null;
			reasonError = null;
		}
	});

	async function confirm() {
		const parsed = Number(value);
		valueError =
			Number.isSafeInteger(parsed) && parsed >= 0
				? null
				: m.processing_safety_ceiling_value_invalid();
		reasonError = reason.trim().length > 0 ? null : m.processing_safety_ceiling_reason_required();
		if (valueError !== null || reasonError !== null) return;
		await onConfirm(parsed, reason.trim());
	}
</script>

<AlertDialog.Root {open} {onOpenChange}>
	<AlertDialog.Content class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
		<AlertDialog.Header>
			<AlertDialog.Title class="text-xl leading-tight font-ui-emphasis">
				{m.processing_safety_ceiling_title()}
			</AlertDialog.Title>
			<AlertDialog.Description class="leading-6 text-pretty">
				{m.processing_safety_ceiling_description()}
			</AlertDialog.Description>
		</AlertDialog.Header>

		<div class="space-y-4">
			<div class="space-y-2">
				<Label for="processing-ceiling-value">{m.processing_safety_ceiling_value()}</Label>
				<Input
					id="processing-ceiling-value"
					type="number"
					min="0"
					step="1"
					{value}
					oninput={(event) => {
						value = event.currentTarget.value;
					}}
					disabled={pending}
					aria-invalid={valueError !== null}
					aria-describedby={valueError === null ? undefined : 'processing-ceiling-value-error'}
				/>
				{#if valueError !== null}
					<p id="processing-ceiling-value-error" class="text-xs text-destructive">{valueError}</p>
				{/if}
			</div>
			<div class="space-y-2">
				<Label for="processing-ceiling-reason">{m.processing_safety_ceiling_reason()}</Label>
				<Input
					id="processing-ceiling-reason"
					value={reason}
					oninput={(event) => {
						reason = event.currentTarget.value;
					}}
					disabled={pending}
					aria-invalid={reasonError !== null}
					aria-describedby={reasonError === null ? undefined : 'processing-ceiling-reason-error'}
				/>
				{#if reasonError !== null}
					<p id="processing-ceiling-reason-error" class="text-xs text-destructive">{reasonError}</p>
				{/if}
			</div>
		</div>

		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={pending}
				>{m.processing_safety_override_cancel()}</AlertDialog.Cancel
			>
			<AlertDialog.Action disabled={pending} onclick={confirm}>
				{pending ? m.processing_safety_ceiling_changing() : m.processing_safety_ceiling_confirm()}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
