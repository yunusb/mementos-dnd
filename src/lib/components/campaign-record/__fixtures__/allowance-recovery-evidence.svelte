<script lang="ts">
	import SessionProcessingStatus from '$lib/components/campaign-record/organisms/session-processing-status.svelte';
	import type {
		RemoteCampaignSessionProcessingActivation,
		RemoteCampaignSessionProcessingStatus
	} from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';

	type Scenario = 'waiting' | 'renewed' | 'reserving' | 'deployment_pause' | 'reconciliation';

	interface Props {
		scenario?: Scenario;
		theme?: 'light' | 'dark';
	}

	let { scenario = 'waiting', theme = 'light' }: Props = $props();

	const userAllowance = $derived.by<RemoteCampaignSessionProcessingActivation>(() => ({
		status: 'user_allowance_unavailable',
		remainingAudioSeconds: 300,
		nextAudioRenewalAt: '2026-07-19T08:00:00.000Z',
		retryAvailable: scenario === 'renewed' || scenario === 'reserving',
		updatedAt: '2026-07-18T08:00:00.000Z'
	}));
	const activation = $derived<RemoteCampaignSessionProcessingActivation>(
		scenario === 'deployment_pause'
			? {
					...userAllowance,
					status: 'deployment_ceiling_reached',
					nextAudioRenewalAt: null,
					retryAvailable: false
				}
			: scenario === 'reconciliation'
				? {
						...userAllowance,
						status: 'processing_started',
						nextAudioRenewalAt: null,
						retryAvailable: false
					}
				: userAllowance
	);
	const status = $derived<RemoteCampaignSessionProcessingStatus | null>(
		scenario === 'reconciliation'
			? {
					status: 'failed',
					label: 'failed',
					failedStep: 'transcription',
					attention: 'reconciliation',
					updatedAt: '2026-07-18T08:05:00.000Z'
				}
			: null
	);
</script>

<main
	class={theme === 'dark'
		? 'dark min-h-screen bg-background text-foreground'
		: 'min-h-screen bg-background text-foreground'}
>
	<div class="mx-auto max-w-5xl px-4 py-8 sm:px-6">
		<SessionProcessingStatus
			{status}
			{activation}
			onRetryRetainedAudio={() => undefined}
			allowanceRetryState={scenario === 'reserving' ? 'submitting' : 'idle'}
		/>
	</div>
</main>
