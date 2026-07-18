<script lang="ts" module>
	export type SessionProcessingRailState =
		| 'complete'
		| 'current'
		| 'waiting'
		| 'upcoming'
		| 'attention';

	export interface SessionProcessingRailStep {
		index: string;
		label: string;
		state: SessionProcessingRailState;
		stateLabel: string;
	}
</script>

<script lang="ts">
	interface Props {
		label: string;
		steps: readonly SessionProcessingRailStep[];
	}

	let { label, steps }: Props = $props();

	function stateClass(state: SessionProcessingRailState): string {
		switch (state) {
			case 'complete':
				return 'border-campaign-state-official-content text-campaign-state-official-content';
			case 'current':
				return 'border-campaign-state-processing-content text-campaign-state-processing-content';
			case 'waiting':
				return 'border-campaign-accent text-campaign-accent';
			case 'attention':
				return 'border-campaign-state-blocked-content text-campaign-state-blocked-content';
			case 'upcoming':
				return 'border-border text-muted-foreground';
		}
	}
</script>

<ol class="grid grid-cols-2 border-y border-border sm:grid-cols-5" aria-label={label}>
	{#each steps as step (step.index)}
		<li
			class={['border-l-2 py-2.5 pl-2 first:border-l-0 sm:pl-3', stateClass(step.state)]}
			aria-current={step.state === 'current' || step.state === 'waiting' ? 'step' : undefined}
		>
			<p class="text-[0.65rem] font-semibold tracking-kicker uppercase tabular-nums">
				{step.index} / {step.stateLabel}
			</p>
			<p class="mt-0.5 text-xs font-semibold sm:text-sm">{step.label}</p>
		</li>
	{/each}
</ol>
