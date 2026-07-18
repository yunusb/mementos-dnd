<script lang="ts">
	import OperationalShell from '$lib/components/common/templates/operational-shell.svelte';
	import ProcessingSafetyBoundaryState from '$lib/components/session-processing/molecules/processing-safety-boundary-state.svelte';
	import ProcessingSafetyLedger from '$lib/components/session-processing/organisms/processing-safety-ledger.svelte';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import {
		changeOperatorAccess,
		inspectOperatorAccess
	} from '$lib/modules/membership-and-access/adapters/drivers/remote/operator-access.remote';
	import {
		authorizeOneAttemptOverride,
		changeDeploymentCeiling,
		inspectProcessingSafety
	} from '$lib/modules/session-processing/adapters/drivers/remote/processing-safety.remote';
	import { m } from '$lib/paraglide/messages';

	const safetyQuery = $derived(inspectProcessingSafety({ currency: 'EUR' }));
	const accessQuery = $derived(inspectOperatorAccess());

	async function authorizeOverride(input: {
		currency: string;
		attemptReference: string;
		reason: string;
	}) {
		const result = await authorizeOneAttemptOverride(input);
		await safetyQuery.refresh();
		return result;
	}

	async function changeCeiling(input: {
		currency: string;
		expectedRevision: number;
		deploymentCostLimitMinorUnits: number;
		reason: string;
	}) {
		const result = await changeDeploymentCeiling(input);
		await safetyQuery.refresh();
		return result;
	}

	async function changeAccess(input: { personReference: string; action: 'grant' | 'revoke' }) {
		const currentAccess = accessQuery.ready ? accessQuery.current : null;
		const selfRevocation =
			input.action === 'revoke' &&
			currentAccess?.ok === true &&
			'currentActorReference' in currentAccess &&
			currentAccess.currentActorReference === input.personReference;
		const result = await changeOperatorAccess(input);
		if (!selfRevocation) {
			await Promise.all([accessQuery.refresh(), safetyQuery.refresh()]);
		}
		return result;
	}
</script>

<svelte:head>
	<title>{m.processing_safety_page_title()}</title>
</svelte:head>

<OperationalShell>
	{#if (safetyQuery.loading && !safetyQuery.ready) || (accessQuery.loading && !accessQuery.ready)}
		<section
			class="border-y border-campaign-border py-6"
			aria-busy="true"
			aria-label={m.processing_safety_loading()}
		>
			<p class="text-xs font-semibold tracking-kicker text-muted-foreground uppercase">
				{m.processing_safety_context()}
			</p>
			<Skeleton class="mt-3 h-8 w-3/4 max-w-xl rounded-none" />
			<Skeleton class="mt-3 h-4 w-full max-w-2xl rounded-none" />
			<div
				class="mt-7 grid gap-4 border-t border-campaign-border pt-5 sm:grid-cols-3"
				aria-hidden="true"
			>
				<Skeleton class="h-14 rounded-none" />
				<Skeleton class="h-14 rounded-none" />
				<Skeleton class="h-14 rounded-none" />
			</div>
		</section>
	{:else if safetyQuery.error || accessQuery.error}
		<ProcessingSafetyBoundaryState kind="unavailable" />
	{:else if safetyQuery.ready && accessQuery.ready}
		{@const safety = safetyQuery.current}
		{@const access = accessQuery.current}
		{#if safety.ok && 'policy' in safety && access.ok && 'grants' in access}
			<ProcessingSafetyLedger
				{safety}
				{access}
				{authorizeOverride}
				{changeCeiling}
				{changeAccess}
			/>
		{:else if (!safety.ok && safety.reason === 'operator_authority_required') || (!access.ok && access.reason === 'operator_authority_required')}
			<ProcessingSafetyBoundaryState kind="denied" />
		{:else}
			<ProcessingSafetyBoundaryState kind="unavailable" />
		{/if}
	{/if}
</OperationalShell>
