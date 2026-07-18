<script lang="ts">
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { m } from '$lib/paraglide/messages';

	interface Props {
		open: boolean;
		personReference: string | null;
		action: 'grant' | 'revoke';
		isCurrentActor: boolean;
		pending: boolean;
		onOpenChange: (open: boolean) => void;
		onConfirm: () => void | Promise<void>;
	}

	let { open, personReference, action, isCurrentActor, pending, onOpenChange, onConfirm }: Props =
		$props();
</script>

<AlertDialog.Root {open} {onOpenChange}>
	<AlertDialog.Content class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
		<AlertDialog.Header>
			<AlertDialog.Title class="text-xl leading-tight font-ui-emphasis">
				{action === 'revoke'
					? m.processing_safety_access_revoke_title()
					: m.processing_safety_access_regrant_title()}
			</AlertDialog.Title>
			<AlertDialog.Description class="leading-6 text-pretty">
				{action === 'revoke'
					? isCurrentActor
						? m.processing_safety_access_revoke_self_description()
						: m.processing_safety_access_revoke_description()
					: m.processing_safety_access_regrant_description()}
			</AlertDialog.Description>
		</AlertDialog.Header>

		{#if personReference !== null}
			<dl class="border-y border-campaign-border py-4 text-sm">
				<dt class="text-xs text-muted-foreground">{m.processing_safety_user()}</dt>
				<dd class="mt-1 font-mono text-xs">{personReference}</dd>
			</dl>
		{/if}

		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={pending}>
				{m.processing_safety_override_cancel()}
			</AlertDialog.Cancel>
			<AlertDialog.Action disabled={pending} onclick={onConfirm}>
				{pending
					? m.processing_safety_access_changing()
					: action === 'revoke'
						? m.processing_safety_access_revoke_confirm()
						: m.processing_safety_access_regrant_confirm()}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
