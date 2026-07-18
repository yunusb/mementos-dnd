<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { m } from '$lib/paraglide/messages';

	interface Props {
		kind: 'denied' | 'unavailable';
	}

	let { kind }: Props = $props();
	function title() {
		return kind === 'denied'
			? m.processing_safety_denied_title()
			: m.processing_safety_unavailable_title();
	}
	function description() {
		return kind === 'denied'
			? m.processing_safety_denied_description()
			: m.processing_safety_unavailable_description();
	}
</script>

<section
	class="border-y border-campaign-border py-7"
	aria-labelledby="processing-safety-message-heading"
>
	<p class="text-xs font-semibold tracking-kicker text-muted-foreground uppercase">
		{m.processing_safety_context()}
	</p>
	<h1 id="processing-safety-message-heading" class="mt-2 text-2xl font-ui-emphasis sm:text-3xl">
		{title()}
	</h1>
	<p class="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">{description()}</p>
	<div class="mt-5">
		<Button href="/" variant="outline">{m.processing_safety_back_records()}</Button>
	</div>
</section>
