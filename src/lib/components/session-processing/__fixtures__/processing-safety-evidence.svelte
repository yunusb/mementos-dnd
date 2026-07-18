<script lang="ts">
	import ProcessingSafetyLedger from '../organisms/processing-safety-ledger.svelte';
	import { operatorAccessFixture, processingSafetyFixture } from './processing-safety-fixtures';

	interface Props {
		scenario?: 'healthy' | 'near_ceiling' | 'hard_ceiling' | 'override_recorded';
		theme?: 'light' | 'dark';
	}

	let { scenario = 'near_ceiling', theme = 'light' }: Props = $props();
	const safety = $derived(
		processingSafetyFixture(scenario === 'override_recorded' ? 'near_ceiling' : scenario)
	);
	const access = operatorAccessFixture();
</script>

<main
	class={theme === 'dark'
		? 'dark min-h-screen bg-background text-foreground'
		: 'min-h-screen bg-background text-foreground'}
>
	<div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
		<ProcessingSafetyLedger
			{safety}
			{access}
			authorizeOverride={async () =>
				scenario === 'hard_ceiling'
					? { ok: false, reason: 'deployment_ceiling_reached' }
					: { ok: true, outcome: 'authorized' }}
			changeCeiling={async () => ({ ok: true, outcome: 'changed', revision: 4 })}
			changeAccess={async ({ action }) => ({
				ok: true,
				outcome: action === 'grant' ? 'granted' : 'revoked'
			})}
		/>
	</div>
</main>
