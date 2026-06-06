<script lang="ts">
	import { resolve } from '$app/paths';
</script>

<svelte:head>
	<title>Mementos DnD</title>
</svelte:head>

<main class="min-h-svh bg-background text-foreground">
	<section class="mx-auto flex min-h-svh max-w-5xl items-center px-6 py-16">
		<div class="max-w-2xl space-y-5">
			<p class="text-sm font-medium text-muted-foreground">M001</p>
			<h1 class="text-3xl font-semibold tracking-normal text-balance sm:text-5xl">Mementos DnD</h1>
			<p class="max-w-xl text-base leading-7 text-muted-foreground">
				Campaign session records for invited table members.
			</p>
			<a
				href={resolve('/campaigns/[campaignId]', { campaignId: 'campaign-m001' })}
				class="inline-flex h-9 items-center justify-center rounded-md border border-border px-3 text-sm font-medium transition-colors hover:bg-muted"
			>
				Open Campaign Record
			</a>
		</div>
	</section>
</main>
