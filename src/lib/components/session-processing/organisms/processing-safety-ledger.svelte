<script lang="ts">
	import { ShieldAlert } from '@lucide/svelte';

	import { Button } from '$lib/components/ui/button';
	import * as Tabs from '$lib/components/ui/tabs';
	import { formatDateTime, formatDurationSeconds, formatMoneyMinorUnits } from '$lib/i18n/format';
	import type { OperatorAccessRemoteResult } from '$lib/modules/membership-and-access/adapters/drivers/remote/operator-access.adapter';
	import type { ProcessingSafetyRemoteResult } from '$lib/modules/session-processing/adapters/drivers/remote/processing-safety.adapter';
	import { m } from '$lib/paraglide/messages';
	import OperationalStateLabel from '../atoms/operational-state-label.svelte';
	import OperatorAccessConfirmation from '../molecules/operator-access-confirmation.svelte';
	import ProcessingCeilingConfirmation from '../molecules/processing-ceiling-confirmation.svelte';
	import ProcessingOverrideConfirmation from '../molecules/processing-override-confirmation.svelte';
	import ProcessingSafetySummary from '../molecules/processing-safety-summary.svelte';

	type SafetyView = Extract<ProcessingSafetyRemoteResult, { ok: true; policy: unknown }>;
	type AccessView = Extract<OperatorAccessRemoteResult, { ok: true; grants: unknown }>;
	type OverrideTarget = SafetyView['pendingOverrides'][number];

	interface Props {
		safety: SafetyView;
		access: AccessView;
		authorizeOverride: (input: {
			currency: string;
			attemptReference: string;
			reason: string;
		}) => Promise<ProcessingSafetyRemoteResult>;
		changeCeiling: (input: {
			currency: string;
			expectedRevision: number;
			deploymentCostLimitMinorUnits: number;
			reason: string;
		}) => Promise<ProcessingSafetyRemoteResult>;
		changeAccess: (input: {
			personReference: string;
			action: 'grant' | 'revoke';
		}) => Promise<OperatorAccessRemoteResult>;
	}

	let { safety, access, authorizeOverride, changeCeiling, changeAccess }: Props = $props();
	let activeTab = $state('usage');
	let selectedOverride = $state<OverrideTarget | null>(null);
	let overrideOpen = $state(false);
	let ceilingOpen = $state(false);
	let accessConfirmationOpen = $state(false);
	let selectedAccessChange = $state<{
		personReference: string;
		action: 'grant' | 'revoke';
	} | null>(null);
	let pendingAction = $state(false);
	let authorityEnded = $state(false);
	let statusMessage = $state<string | null>(null);
	let ledgerHeading: HTMLElement | null = $state(null);
	let statusMessageElement: HTMLParagraphElement | null = $state(null);

	function exceptionCount() {
		return (
			safety.pendingOverrides.filter((entry) => entry.overrideStatus !== 'consumed').length +
			safety.entries.filter(
				(entry) => entry.kind === 'reservation' && entry.state === 'outcome_unknown'
			).length
		);
	}

	function updatedAt() {
		return (
			[
				safety.policy.updatedAt,
				...safety.entries.map((entry) => entry.occurredAt),
				...safety.pendingOverrides.map((entry) => entry.updatedAt),
				...safety.audit.map((entry) => entry.occurredAt),
				...access.audit.map((entry) => entry.occurredAt)
			]
				.toSorted()
				.at(-1) ?? safety.policy.updatedAt
		);
	}

	function combinedAudit() {
		return [
			...safety.audit.map((entry) => ({
				event: entry.event,
				actorReference: entry.actorReference,
				targetReference: entry.targetAttemptReference ?? entry.targetPersonReference,
				reason: entry.reason,
				occurredAt: entry.occurredAt
			})),
			...access.audit.map((entry) => ({
				event: entry.event,
				actorReference: entry.actorReference,
				targetReference: entry.personReference,
				reason: null,
				occurredAt: entry.occurredAt
			}))
		].toSorted((left, right) => right.occurredAt.localeCompare(left.occurredAt));
	}

	function reviewExceptions() {
		activeTab = 'usage';
		requestAnimationFrame(() => ledgerHeading?.focus());
	}

	function openOverride(target: OverrideTarget) {
		selectedOverride = target;
		overrideOpen = true;
		statusMessage = null;
	}

	function showTerminalStatus(message: string) {
		statusMessage = message;
		requestAnimationFrame(() => {
			requestAnimationFrame(() => statusMessageElement?.focus());
		});
	}

	async function confirmOverride(reason: string) {
		if (selectedOverride === null) return;
		pendingAction = true;
		try {
			const result = await authorizeOverride({
				currency: selectedOverride.currency,
				attemptReference: selectedOverride.attemptReference,
				reason
			});
			if (result.ok && 'outcome' in result) {
				overrideOpen = false;
				showTerminalStatus(
					result.outcome === 'already_authorized'
						? m.processing_safety_override_already()
						: m.processing_safety_override_success()
				);
			} else if (!result.ok && result.reason === 'deployment_ceiling_reached') {
				overrideOpen = false;
				showTerminalStatus(m.processing_safety_override_ceiling_denied());
			} else if (!result.ok && result.reason === 'operator_authority_required') {
				authorityEnded = true;
			} else {
				statusMessage = m.processing_safety_override_failed();
			}
		} catch {
			statusMessage = m.processing_safety_override_failed();
		} finally {
			pendingAction = false;
		}
	}

	async function confirmCeiling(value: number, reason: string) {
		pendingAction = true;
		try {
			const result = await changeCeiling({
				currency: safety.policy.currency,
				expectedRevision: safety.policy.revision,
				deploymentCostLimitMinorUnits: value,
				reason
			});
			if (result.ok && 'outcome' in result) {
				ceilingOpen = false;
				showTerminalStatus(m.processing_safety_ceiling_changed());
			} else if (!result.ok && result.reason === 'policy_conflict') {
				ceilingOpen = false;
				showTerminalStatus(m.processing_safety_ceiling_conflict());
			} else if (!result.ok && result.reason === 'operator_authority_required') {
				authorityEnded = true;
			} else {
				statusMessage = m.processing_safety_ceiling_failed();
			}
		} catch {
			statusMessage = m.processing_safety_ceiling_failed();
		} finally {
			pendingAction = false;
		}
	}

	async function updateAccess(personReference: string, action: 'grant' | 'revoke') {
		pendingAction = true;
		statusMessage = null;
		try {
			const result = await changeAccess({ personReference, action });
			if (result.ok && 'outcome' in result) {
				accessConfirmationOpen = false;
				if (action === 'revoke' && personReference === access.currentActorReference) {
					authorityEnded = true;
					return;
				}
				showTerminalStatus(m.processing_safety_access_changed());
			} else if (!result.ok && result.reason === 'operator_authority_required') {
				authorityEnded = true;
			} else {
				statusMessage = m.processing_safety_access_change_failed();
			}
		} catch {
			statusMessage = m.processing_safety_access_change_failed();
		} finally {
			pendingAction = false;
		}
	}

	function confirmAccessChange(personReference: string, action: 'grant' | 'revoke') {
		selectedAccessChange = { personReference, action };
		accessConfirmationOpen = true;
		statusMessage = null;
	}

	function entryStateLabel(state: string): string {
		switch (state) {
			case 'active':
				return m.processing_safety_state_active();
			case 'outcome_unknown':
				return m.processing_safety_state_unknown();
			case 'reconciled':
				return m.processing_safety_state_reconciled();
			case 'released':
				return m.processing_safety_state_released();
			case 'succeeded':
				return m.processing_safety_state_succeeded();
			default:
				return m.processing_safety_state_failed();
		}
	}

	function entryStateTone(state: string) {
		if (state === 'succeeded' || state === 'reconciled' || state === 'released') {
			return 'stable' as const;
		}
		if (state === 'outcome_unknown' || state === 'active') return 'pending' as const;
		return 'blocked' as const;
	}

	function auditEventLabel(event: string): string {
		switch (event) {
			case 'one_attempt_override_authorized':
				return m.processing_safety_audit_override_authorized();
			case 'one_attempt_override_consumed':
				return m.processing_safety_audit_override_consumed();
			case 'one_attempt_override_ceiling_denied':
				return m.processing_safety_audit_override_denied();
			case 'deployment_ceiling_changed':
				return m.processing_safety_audit_ceiling_changed();
			case 'operator_authority_bootstrapped':
				return m.processing_safety_audit_grant_bootstrapped();
			case 'operator_authority_recovered':
				return m.processing_safety_audit_grant_recovered();
			case 'operator_authority_granted':
				return m.processing_safety_audit_granted();
			default:
				return m.processing_safety_audit_revoked();
		}
	}
</script>

{#if authorityEnded}
	<section class="border-y border-campaign-border py-8" aria-labelledby="authority-ended-heading">
		<ShieldAlert class="size-5 text-campaign-state-blocked-content" aria-hidden="true" />
		<h1 id="authority-ended-heading" class="mt-3 text-2xl font-ui-emphasis">
			{m.processing_safety_revoked_title()}
		</h1>
		<p class="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
			{m.processing_safety_revoked_description()}
		</p>
	</section>
{:else}
	<div class="space-y-7 sm:space-y-9">
		<header
			class="grid gap-5 border-b border-campaign-border pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end"
		>
			<div>
				<p class="text-xs font-semibold tracking-kicker text-muted-foreground uppercase">
					{m.processing_safety_context()}
				</p>
				<h1
					class="mt-2 max-w-4xl text-3xl leading-tight font-ui-emphasis tracking-tight text-balance sm:text-4xl"
				>
					{m.processing_safety_heading()}
				</h1>
				<p class="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
					{m.processing_safety_description()}
				</p>
			</div>
			<div class="text-sm lg:text-right">
				<p class="font-mono text-xs">
					{m.processing_safety_operator({ reference: access.currentActorReference })}
				</p>
				<p class="mt-1 text-xs text-muted-foreground">
					{m.processing_safety_updated({ date: formatDateTime(updatedAt()) })}
				</p>
			</div>
		</header>

		<p
			class="border-l-2 border-campaign-state-processing-content pl-3 text-xs leading-5 text-muted-foreground"
		>
			{m.processing_safety_private_notice()}
		</p>

		<ProcessingSafetySummary
			currency={safety.policy.currency}
			recorded={safety.deployment.recordedCostMinorUnits}
			committed={safety.deployment.reservedCostMinorUnits}
			headroom={safety.deployment.remainingCostMinorUnits}
			state={safety.deployment.state}
			exceptionCount={exceptionCount()}
			onReviewExceptions={reviewExceptions}
			onChangeCeiling={() => {
				ceilingOpen = true;
				statusMessage = null;
			}}
		/>

		{#if statusMessage !== null}
			<p
				bind:this={statusMessageElement}
				tabindex="-1"
				class="border-y border-campaign-border py-3 text-sm outline-none"
				role="status"
				aria-live="polite"
			>
				{statusMessage}
			</p>
		{/if}

		<Tabs.Root bind:value={activeTab} class="gap-0">
			<Tabs.List
				variant="line"
				class="w-full justify-start overflow-x-auto border-b border-campaign-border"
			>
				<Tabs.Trigger value="usage" class="px-1 text-xs sm:px-1.5 sm:text-sm"
					>{m.processing_safety_usage_tab()}</Tabs.Trigger
				>
				<Tabs.Trigger value="access" class="px-1 text-xs sm:px-1.5 sm:text-sm"
					>{m.processing_safety_access_tab()}</Tabs.Trigger
				>
				<Tabs.Trigger value="audit" class="px-1 text-xs sm:px-1.5 sm:text-sm"
					>{m.processing_safety_audit_tab()}</Tabs.Trigger
				>
			</Tabs.List>

			<Tabs.Content value="usage" class="pt-6" tabindex={0}>
				<section aria-labelledby="processing-usage-heading">
					<h2
						id="processing-usage-heading"
						bind:this={ledgerHeading}
						tabindex="-1"
						class="text-xl font-ui-emphasis outline-none"
					>
						{m.processing_safety_usage_heading()}
					</h2>
					<p class="mt-1 text-sm text-muted-foreground">
						{m.processing_safety_usage_description()}
					</p>

					{#if safety.pendingOverrides.length === 0 && safety.entries.length === 0}
						<p class="mt-6 border-y border-campaign-border py-5 text-sm text-muted-foreground">
							{m.processing_safety_usage_empty()}
						</p>
					{:else}
						<ul
							class="mt-5 border-t border-campaign-border"
							aria-label={m.processing_safety_usage_heading()}
						>
							{#each safety.pendingOverrides as entry (entry.attemptReference)}
								<li class="border-b border-campaign-border py-4">
									<dl
										class="grid gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1.2fr_0.8fr_0.8fr_auto] lg:items-center"
									>
										<div class="min-w-0">
											<dt class="text-xs text-muted-foreground">{m.processing_safety_user()}</dt>
											<dd class="mt-1 truncate font-mono text-xs">{entry.personReference}</dd>
											<dd class="mt-1 truncate font-mono text-[0.68rem] text-muted-foreground">
												{entry.jobReference}
											</dd>
										</div>
										<div class="min-w-0">
											<dt class="text-xs text-muted-foreground">{m.processing_safety_attempt()}</dt>
											<dd class="mt-1 truncate font-mono text-xs">{entry.attemptReference}</dd>
										</div>
										<div>
											<dt class="text-xs text-muted-foreground">{m.processing_safety_audio()}</dt>
											<dd class="mt-1 text-sm tabular-nums">
												{formatDurationSeconds(entry.audioSeconds)}
											</dd>
										</div>
										<div>
											<dt class="text-xs text-muted-foreground">{m.processing_safety_state()}</dt>
											<dd class="mt-1">
												<OperationalStateLabel
													label={entry.state === 'user_allowance_unavailable'
														? m.processing_safety_state_allowance()
														: m.processing_safety_state_ceiling()}
													tone={entry.state === 'user_allowance_unavailable'
														? 'attention'
														: 'blocked'}
												/>
											</dd>
										</div>
										<div class="sm:col-span-2 lg:col-span-1 lg:justify-self-end">
											{#if entry.state === 'user_allowance_unavailable' && entry.overrideStatus === 'none'}
												<Button
													type="button"
													variant="outline"
													size="sm"
													onclick={() => openOverride(entry)}
												>
													{m.processing_safety_review()}
												</Button>
											{/if}
										</div>
									</dl>
								</li>
							{/each}

							{#each safety.entries as entry (`${entry.kind}:${entry.attemptReference}`)}
								<li class="border-b border-campaign-border py-4">
									<dl
										class="grid gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1.2fr_0.8fr_0.8fr_auto] lg:items-center"
									>
										<div class="min-w-0">
											<dt class="text-xs text-muted-foreground">{m.processing_safety_user()}</dt>
											<dd class="mt-1 truncate font-mono text-xs">{entry.personReference}</dd>
											<dd class="mt-1 truncate font-mono text-[0.68rem] text-muted-foreground">
												{entry.jobReference}
											</dd>
										</div>
										<div class="min-w-0">
											<dt class="text-xs text-muted-foreground">{m.processing_safety_attempt()}</dt>
											<dd class="mt-1 truncate font-mono text-xs">{entry.attemptReference}</dd>
											<dd class="mt-1 text-xs text-muted-foreground">
												{formatDateTime(entry.occurredAt)}
											</dd>
										</div>
										<div>
											<dt class="text-xs text-muted-foreground">{m.processing_safety_audio()}</dt>
											<dd class="mt-1 text-sm tabular-nums">
												{formatDurationSeconds(entry.audioSeconds)}
											</dd>
										</div>
										<div>
											<dt class="text-xs text-muted-foreground">{m.processing_safety_cost()}</dt>
											<dd class="mt-1 text-sm tabular-nums">
												{formatMoneyMinorUnits(entry.costMinorUnits, entry.currency)}
											</dd>
										</div>
										<div class="sm:col-span-2 lg:col-span-1 lg:justify-self-end">
											<OperationalStateLabel
												label={entryStateLabel(entry.state)}
												tone={entryStateTone(entry.state)}
											/>
										</div>
									</dl>
								</li>
							{/each}
						</ul>
					{/if}
				</section>
			</Tabs.Content>

			<Tabs.Content value="access" class="pt-6" tabindex={0}>
				<section aria-labelledby="operator-access-heading">
					<h2 id="operator-access-heading" class="text-xl font-ui-emphasis">
						{m.processing_safety_access_heading()}
					</h2>
					<p class="mt-1 text-sm text-muted-foreground">
						{m.processing_safety_access_description()}
					</p>
					{#if access.grants.length === 0}
						<p class="mt-5 border-y border-campaign-border py-5 text-sm text-muted-foreground">
							{m.processing_safety_access_empty()}
						</p>
					{:else}
						<ul class="mt-5 border-t border-campaign-border">
							{#each access.grants as grant (grant.personReference)}
								<li
									class="grid gap-4 border-b border-campaign-border py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
								>
									<div>
										<div class="flex flex-wrap items-center gap-3">
											<span class="font-mono text-xs">{grant.personReference}</span>
											<OperationalStateLabel
												label={grant.status === 'active'
													? m.processing_safety_access_active()
													: m.processing_safety_access_revoked()}
												tone={grant.status === 'active' ? 'stable' : 'neutral'}
											/>
										</div>
										<p class="mt-2 text-xs text-muted-foreground">
											{m.processing_safety_access_granted_by({
												reference: grant.grantedByReference
											})}
											· {m.processing_safety_access_granted_at({
												date: formatDateTime(grant.grantedAt)
											})}
											· {m.processing_safety_access_revision({ revision: grant.revision })}
										</p>
										{#if grant.revokedByReference !== undefined && grant.revokedAt !== undefined}
											<p class="mt-1 text-xs text-muted-foreground">
												{m.processing_safety_access_revoked_by({
													reference: grant.revokedByReference
												})}
												· {m.processing_safety_access_revoked_at({
													date: formatDateTime(grant.revokedAt)
												})}
											</p>
										{/if}
									</div>
									<Button
										type="button"
										variant={grant.status === 'active' ? 'destructive' : 'outline'}
										size="sm"
										disabled={pendingAction}
										onclick={() =>
											confirmAccessChange(
												grant.personReference,
												grant.status === 'active' ? 'revoke' : 'grant'
											)}
									>
										{pendingAction
											? m.processing_safety_access_changing()
											: grant.status === 'active'
												? m.processing_safety_access_revoke()
												: m.processing_safety_access_regrant()}
									</Button>
								</li>
							{/each}
						</ul>
					{/if}
				</section>
			</Tabs.Content>

			<Tabs.Content value="audit" class="pt-6" tabindex={0}>
				<section aria-labelledby="processing-audit-heading">
					<h2 id="processing-audit-heading" class="text-xl font-ui-emphasis">
						{m.processing_safety_audit_heading()}
					</h2>
					<p class="mt-1 text-sm text-muted-foreground">
						{m.processing_safety_audit_description()}
					</p>
					{#if combinedAudit().length === 0}
						<p class="mt-5 border-y border-campaign-border py-5 text-sm text-muted-foreground">
							{m.processing_safety_audit_empty()}
						</p>
					{:else}
						<ol class="mt-5 border-t border-campaign-border">
							{#each combinedAudit() as entry, index (`${entry.event}:${entry.occurredAt}:${index}`)}
								<li class="grid grid-cols-[2.5rem_minmax(0,1fr)] border-b border-campaign-border">
									<span
										class="border-r border-campaign-border py-4 pr-3 text-right text-xs text-muted-foreground tabular-nums"
										aria-hidden="true"
									>
										{String(index + 1).padStart(2, '0')}
									</span>
									<div class="py-4 pl-4">
										<p class="text-sm font-medium">{auditEventLabel(entry.event)}</p>
										<p class="mt-1 text-xs text-muted-foreground">
											{m.processing_safety_audit_actor({ reference: entry.actorReference })}
											{#if entry.targetReference !== undefined}
												· {m.processing_safety_audit_target({ reference: entry.targetReference })}
											{/if}
											· {formatDateTime(entry.occurredAt)}
										</p>
										{#if entry.reason !== null}
											<p class="mt-2 text-xs leading-5">
												{m.processing_safety_audit_reason({ reason: entry.reason })}
											</p>
										{/if}
									</div>
								</li>
							{/each}
						</ol>
					{/if}
				</section>
			</Tabs.Content>
		</Tabs.Root>
	</div>

	<ProcessingOverrideConfirmation
		open={overrideOpen}
		target={selectedOverride}
		headroomMinorUnits={safety.deployment.remainingCostMinorUnits}
		pending={pendingAction}
		onOpenChange={(open) => {
			overrideOpen = open;
		}}
		onConfirm={confirmOverride}
	/>
	<ProcessingCeilingConfirmation
		open={ceilingOpen}
		currentValue={safety.policy.deploymentCostLimitMinorUnits}
		pending={pendingAction}
		onOpenChange={(open) => {
			ceilingOpen = open;
		}}
		onConfirm={confirmCeiling}
	/>
	<OperatorAccessConfirmation
		open={accessConfirmationOpen}
		personReference={selectedAccessChange?.personReference ?? null}
		action={selectedAccessChange?.action ?? 'revoke'}
		isCurrentActor={selectedAccessChange?.personReference === access.currentActorReference}
		pending={pendingAction}
		onOpenChange={(open) => {
			accessConfirmationOpen = open;
		}}
		onConfirm={() => {
			if (selectedAccessChange !== null) {
				return updateAccess(selectedAccessChange.personReference, selectedAccessChange.action);
			}
		}}
	/>
{/if}
