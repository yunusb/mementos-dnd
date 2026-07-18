<script lang="ts">
	import { ArrowRight } from '@lucide/svelte';

	import { Button } from '$lib/components/ui/button';
	import { formatMoneyMinorUnits } from '$lib/i18n/format';
	import { m } from '$lib/paraglide/messages';
	import OperationalStateLabel from '../atoms/operational-state-label.svelte';

	interface Props {
		currency: string;
		recorded: number;
		committed: number;
		headroom: number;
		state: 'healthy' | 'near_ceiling' | 'hard_ceiling';
		exceptionCount: number;
		onReviewExceptions: () => void;
		onChangeCeiling: () => void;
	}

	let {
		currency,
		recorded,
		committed,
		headroom,
		state,
		exceptionCount,
		onReviewExceptions,
		onChangeCeiling
	}: Props = $props();

	function stateLabel() {
		return state === 'healthy'
			? m.processing_safety_state_healthy()
			: state === 'near_ceiling'
				? m.processing_safety_state_near()
				: m.processing_safety_state_hard();
	}

	function stateTone() {
		return state === 'healthy'
			? ('stable' as const)
			: state === 'near_ceiling'
				? ('attention' as const)
				: ('blocked' as const);
	}

	function exceptionLabel() {
		return exceptionCount === 0
			? m.processing_safety_exceptions_none()
			: exceptionCount === 1
				? m.processing_safety_exceptions_one()
				: m.processing_safety_exceptions_many({ count: exceptionCount });
	}
</script>

<section class="border-y border-campaign-border" aria-labelledby="deployment-ceiling-heading">
	<div class="flex flex-wrap items-center justify-between gap-3 py-3">
		<div>
			<p id="deployment-ceiling-heading" class="text-xs font-semibold tracking-kicker uppercase">
				{m.processing_safety_deployment_ceiling()}
			</p>
			<p class="mt-1 text-sm text-muted-foreground">{exceptionLabel()}</p>
		</div>
		<OperationalStateLabel label={stateLabel()} tone={stateTone()} />
	</div>

	<dl class="grid border-t border-campaign-border sm:grid-cols-3">
		<div class="py-4 sm:pr-6">
			<dt class="text-xs font-medium tracking-label text-muted-foreground uppercase">
				{m.processing_safety_recorded()}
			</dt>
			<dd class="mt-1 text-xl font-ui-emphasis tabular-nums">
				{formatMoneyMinorUnits(recorded, currency)}
			</dd>
		</div>
		<div class="border-t border-campaign-border py-4 sm:border-t-0 sm:border-l sm:px-6">
			<dt class="text-xs font-medium tracking-label text-muted-foreground uppercase">
				{m.processing_safety_committed()}
			</dt>
			<dd class="mt-1 text-xl font-ui-emphasis tabular-nums">
				{formatMoneyMinorUnits(committed, currency)}
			</dd>
		</div>
		<div class="border-t border-campaign-border py-4 sm:border-t-0 sm:border-l sm:pl-6">
			<dt class="text-xs font-medium tracking-label text-muted-foreground uppercase">
				{m.processing_safety_headroom()}
			</dt>
			<dd class="mt-1 text-xl font-ui-emphasis tabular-nums">
				{formatMoneyMinorUnits(headroom, currency)}
			</dd>
		</div>
	</dl>

	<div
		class="flex flex-col gap-2 border-t border-campaign-border py-3 sm:flex-row sm:justify-between"
	>
		<Button type="button" variant="ghost" class="justify-start px-0" onclick={onChangeCeiling}>
			{m.processing_safety_ceiling_change()}
		</Button>
		{#if exceptionCount > 0}
			<Button type="button" variant="outline" onclick={onReviewExceptions}>
				{m.processing_safety_review_exceptions()}
				<ArrowRight data-icon="inline-end" class="size-4" aria-hidden="true" />
			</Button>
		{/if}
	</div>
</section>
