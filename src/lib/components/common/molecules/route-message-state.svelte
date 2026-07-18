<script lang="ts">
	import {
		campaignEditorialTitleVariants,
		campaignKickerVariants
	} from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import { Button } from '$lib/components/ui/button';
	import { m } from '$lib/paraglide/messages';

	interface Props {
		title: string;
		description: string;
		headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
		actionHref?: string;
		actionLabel?: string;
		maxWidth?: 'default' | 'narrow';
	}

	let {
		title,
		description,
		headingLevel = 1,
		actionHref,
		actionLabel,
		maxWidth = 'default'
	}: Props = $props();

	const widthClass = $derived(maxWidth === 'narrow' ? 'max-w-xl' : 'max-w-3xl');
	const hasAction = $derived(actionHref !== undefined && actionLabel !== undefined);
</script>

<section
	class={['border-y border-campaign-border py-6 sm:py-7', widthClass]}
	aria-labelledby="route-message-heading"
>
	<p class={campaignKickerVariants()}>{m.private_campaign_archive()}</p>
	<div
		id="route-message-heading"
		class={campaignEditorialTitleVariants({ class: 'mt-1 text-2xl sm:text-3xl' })}
		role="heading"
		aria-level={headingLevel}
	>
		{title}
	</div>
	<p class="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
	{#if hasAction}
		<div class="mt-5">
			<Button href={actionHref} variant="outline">{actionLabel}</Button>
		</div>
	{/if}
</section>
