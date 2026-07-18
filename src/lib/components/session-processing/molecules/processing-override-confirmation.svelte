<script lang="ts">
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { formatDurationSeconds, formatMoneyMinorUnits } from '$lib/i18n/format';
	import { m } from '$lib/paraglide/messages';

	interface Target {
		personReference: string;
		attemptReference: string;
		audioSeconds: number;
		costMinorUnits: number;
		currency: string;
	}

	interface Props {
		open: boolean;
		target: Target | null;
		headroomMinorUnits: number;
		pending: boolean;
		onOpenChange: (open: boolean) => void;
		onConfirm: (reason: string) => void | Promise<void>;
	}

	let { open, target, headroomMinorUnits, pending, onOpenChange, onConfirm }: Props = $props();
	let reason = $state('');
	let error = $state<string | null>(null);

	$effect(() => {
		if (!open) {
			reason = '';
			error = null;
		}
	});

	async function confirm() {
		const normalized = reason.trim();
		if (normalized.length === 0) {
			error = m.processing_safety_override_reason_required();
			return;
		}
		error = null;
		await onConfirm(normalized);
	}
</script>

<AlertDialog.Root {open} {onOpenChange}>
	<AlertDialog.Content class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
		<AlertDialog.Header>
			<AlertDialog.Title class="text-xl leading-tight font-ui-emphasis">
				{m.processing_safety_override_title()}
			</AlertDialog.Title>
			<AlertDialog.Description class="leading-6 text-pretty">
				{m.processing_safety_override_description()}
			</AlertDialog.Description>
		</AlertDialog.Header>

		{#if target !== null}
			<dl class="grid gap-3 border-y border-campaign-border py-4 text-sm sm:grid-cols-2">
				<div>
					<dt class="text-xs text-muted-foreground">{m.processing_safety_user()}</dt>
					<dd class="mt-1 font-mono text-xs">{target.personReference}</dd>
				</div>
				<div>
					<dt class="text-xs text-muted-foreground">{m.processing_safety_attempt()}</dt>
					<dd class="mt-1 font-mono text-xs">{target.attemptReference}</dd>
				</div>
				<div>
					<dt class="text-xs text-muted-foreground">{m.processing_safety_audio()}</dt>
					<dd class="mt-1 tabular-nums">{formatDurationSeconds(target.audioSeconds)}</dd>
				</div>
				<div>
					<dt class="text-xs text-muted-foreground">{m.processing_safety_headroom()}</dt>
					<dd class="mt-1 tabular-nums">
						{formatMoneyMinorUnits(headroomMinorUnits, target.currency)}
					</dd>
				</div>
			</dl>
		{/if}

		<div class="space-y-2">
			<Label for="processing-override-reason">{m.processing_safety_override_reason()}</Label>
			<Input
				id="processing-override-reason"
				value={reason}
				oninput={(event) => {
					reason = event.currentTarget.value;
				}}
				disabled={pending}
				aria-invalid={error !== null}
				aria-describedby="processing-override-reason-help"
			/>
			<p
				id="processing-override-reason-help"
				class={error === null ? 'text-xs text-muted-foreground' : 'text-xs text-destructive'}
			>
				{error ?? m.processing_safety_override_reason_hint()}
			</p>
		</div>

		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={pending}
				>{m.processing_safety_override_cancel()}</AlertDialog.Cancel
			>
			<AlertDialog.Action disabled={pending} onclick={confirm}>
				{pending
					? m.processing_safety_override_confirming()
					: m.processing_safety_override_confirm()}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
