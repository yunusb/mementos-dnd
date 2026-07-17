<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	import { campaignStateSurfaceVariants, type CampaignTone } from '../atoms/campaign-atom-variants';
	import { Alert } from '$lib/components/ui/alert';
	import { cn } from '$lib/utils';

	type CampaignAlertRole = 'alert' | 'status';

	type Props = HTMLAttributes<HTMLDivElement> & {
		children: Snippet;
		tone?: CampaignTone;
		role?: CampaignAlertRole;
	};

	let {
		children,
		tone = 'supporting',
		role = 'alert',
		class: className,
		...restProps
	}: Props = $props();
</script>

<Alert
	variant={tone === 'blocked' ? 'destructive' : 'default'}
	{role}
	data-tone={tone}
	class={campaignStateSurfaceVariants({ tone, class: cn(className) })}
	{...restProps}
>
	{@render children()}
</Alert>
