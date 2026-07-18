<script module lang="ts">
	export type SessionAudioAvailabilityPresentation =
		| { kind: 'loading' }
		| {
				kind: 'available';
				remainingAudioSeconds: number;
				nextAudioRenewalAt: string | null;
		  }
		| {
				kind: 'appears_available';
				estimatedAudioSeconds: number;
				remainingAudioSeconds: number;
				nextAudioRenewalAt: string | null;
		  }
		| {
				kind: 'known_insufficient';
				estimatedAudioSeconds: number;
				remainingAudioSeconds: number;
				nextAudioRenewalAt: string | null;
		  }
		| {
				kind: 'indeterminate';
				remainingAudioSeconds: number;
				nextAudioRenewalAt: string | null;
		  }
		| { kind: 'throttled'; retryAt: string }
		| { kind: 'unavailable' }
		| { kind: 'denied' };
</script>

<script lang="ts">
	import { AlertTriangle, Clock3, Hourglass, RotateCcw, ShieldX } from '@lucide/svelte';

	import { Button } from '$lib/components/ui/button';
	import { formatDateTime, formatDurationSeconds } from '$lib/i18n/format';
	import { m } from '$lib/paraglide/messages';

	interface Props {
		availability: SessionAudioAvailabilityPresentation;
		hasSelection?: boolean;
		onRetry?: () => void | Promise<void>;
	}

	let { availability, hasSelection = false, onRetry }: Props = $props();

	const capacity = $derived(
		availability.kind === 'available' ||
			availability.kind === 'appears_available' ||
			availability.kind === 'known_insufficient' ||
			availability.kind === 'indeterminate'
			? availability
			: null
	);
	const renewal = $derived(
		capacity?.nextAudioRenewalAt === null || capacity === null
			? m.upload_availability_renewal_pending()
			: formatDateTime(capacity.nextAudioRenewalAt)
	);
</script>

<section
	id="session-audio-availability"
	aria-label={m.upload_availability_label()}
	aria-live="polite"
	aria-atomic="true"
	role={availability.kind === 'denied' ? 'alert' : 'status'}
	class="border-y border-border py-2.5 text-sm leading-5 sm:py-3 sm:leading-6"
>
	{#if availability.kind === 'loading'}
		<div class="flex items-start gap-2 text-campaign-state-processing-content">
			<Clock3 class="mt-1 size-4 shrink-0" aria-hidden="true" />
			<p>
				{hasSelection ? m.upload_selection_checking() : m.upload_availability_checking()}
			</p>
		</div>
	{:else if availability.kind === 'denied'}
		<div class="flex items-start gap-2 text-campaign-state-blocked-content">
			<ShieldX class="mt-1 size-4 shrink-0" aria-hidden="true" />
			<div>
				<p class="font-semibold">{m.upload_access_unavailable_title()}</p>
				<p class="mt-0.5 text-muted-foreground">
					{m.upload_access_unavailable_description()}
				</p>
			</div>
		</div>
	{:else if availability.kind === 'unavailable'}
		<div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
			<div class="flex items-start gap-2 text-campaign-state-processing-content">
				<AlertTriangle class="mt-1 size-4 shrink-0" aria-hidden="true" />
				<div>
					<p class="font-semibold">{m.upload_availability_unavailable_title()}</p>
					<p class="mt-0.5 text-muted-foreground">
						{m.upload_availability_unavailable_description()}
					</p>
				</div>
			</div>
			{#if onRetry !== undefined}
				<Button type="button" variant="outline" onclick={onRetry}>
					<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
					<span>{m.upload_availability_retry()}</span>
				</Button>
			{/if}
		</div>
	{:else if availability.kind === 'throttled'}
		<div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
			<div class="flex items-start gap-2 text-campaign-accent-content">
				<Hourglass class="mt-1 size-4 shrink-0" aria-hidden="true" />
				<div>
					<p class="font-semibold">{m.upload_throttled_title()}</p>
					<p class="mt-0.5 text-muted-foreground">
						{m.upload_throttled_description({ retry: formatDateTime(availability.retryAt) })}
					</p>
					<p class="mt-1 font-medium">{m.upload_no_audio_transferred()}</p>
				</div>
			</div>
			{#if onRetry !== undefined}
				<Button type="button" variant="outline" onclick={onRetry}>
					<RotateCcw data-icon="inline-start" class="size-4" aria-hidden="true" />
					<span>{m.upload_try_again()}</span>
				</Button>
			{/if}
		</div>
	{:else if capacity !== null}
		<div class="flex items-start gap-2">
			{#if availability.kind === 'known_insufficient'}
				<Hourglass class="mt-1 size-4 shrink-0 text-campaign-accent" aria-hidden="true" />
			{:else}
				<Clock3
					class="mt-1 size-4 shrink-0 text-campaign-state-processing-content"
					aria-hidden="true"
				/>
			{/if}
			<div class="min-w-0 flex-1">
				<p class="font-semibold">{m.upload_availability_label()}</p>
				{#if availability.kind === 'available'}
					<p class="mt-0.5 text-muted-foreground">
						{m.upload_availability_remaining({
							remaining: formatDurationSeconds(availability.remainingAudioSeconds)
						})}
						· {availability.nextAudioRenewalAt === null
							? renewal
							: m.upload_availability_renews({ renewal })}
					</p>
				{:else}
					<dl
						class="mt-2 grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 sm:grid-cols-[auto_minmax(0,1fr)]"
					>
						{#if availability.kind !== 'indeterminate'}
							<dt class="text-muted-foreground">{m.upload_estimated_label()}</dt>
							<dd class="tabular-nums">
								{m.upload_estimated_duration({
									duration: formatDurationSeconds(availability.estimatedAudioSeconds)
								})}
							</dd>
						{/if}
						<dt class="text-muted-foreground">{m.upload_available_label()}</dt>
						<dd class="tabular-nums">
							{formatDurationSeconds(availability.remainingAudioSeconds)}
						</dd>
						<dt class="text-muted-foreground">{m.upload_renews_label()}</dt>
						<dd class="tabular-nums">{renewal}</dd>
					</dl>

					{#if availability.kind === 'appears_available'}
						<p class="mt-2 text-muted-foreground">{m.upload_appears_fit()}</p>
					{:else if availability.kind === 'indeterminate'}
						<p class="mt-2 text-muted-foreground">{m.upload_estimate_indeterminate()}</p>
					{:else}
						<p class="mt-2 font-semibold text-campaign-accent-content">
							{m.upload_known_insufficient_title()}
						</p>
						<p class="text-muted-foreground">{m.upload_known_insufficient_description()}</p>
						<p class="mt-1 font-medium">{m.upload_no_audio_transferred()}</p>
						<p class="text-muted-foreground">{m.upload_known_insufficient_next()}</p>
					{/if}
				{/if}
			</div>
		</div>
	{/if}
</section>
