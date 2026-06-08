<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import {
		Card,
		CardDescription,
		CardFooter,
		CardHeader,
		CardTitle
	} from '$lib/components/ui/card';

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
		headingLevel = 2,
		actionHref,
		actionLabel,
		maxWidth = 'default'
	}: Props = $props();

	const widthClass = $derived(maxWidth === 'narrow' ? 'max-w-xl' : undefined);
	const hasAction = $derived(actionHref !== undefined && actionLabel !== undefined);
</script>

<Card class={widthClass}>
	<CardHeader>
		<CardTitle role="heading" aria-level={headingLevel}>{title}</CardTitle>
		<CardDescription>{description}</CardDescription>
	</CardHeader>
	{#if hasAction}
		<CardFooter>
			<Button href={actionHref} variant="outline">{actionLabel}</Button>
		</CardFooter>
	{/if}
</Card>
