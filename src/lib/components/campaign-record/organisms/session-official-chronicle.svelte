<script lang="ts">
	import { BadgeCheck } from '@lucide/svelte';

	import {
		campaignEditorialCopyVariants,
		campaignEditorialTitleVariants
	} from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import CampaignStatusBadge from '$lib/components/campaign-record/atoms/campaign-status-badge.svelte';
	import CampaignRecordSurface from '$lib/components/campaign-record/molecules/campaign-record-surface.svelte';
	import type { RemoteCampaignSessionMaterial } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';
	import * as m from '$lib/paraglide/messages.js';

	type PublishedRecord = Extract<
		RemoteCampaignSessionMaterial,
		{ materialType: 'published_session_record' }
	>['publishedRecord'];

	interface PublishedChronicleSection {
		key: string;
		label: string;
		lines: string[];
	}

	interface Props {
		publishedRecord: PublishedRecord;
	}

	const publishedChronicleLabels = [
		'Recap',
		'Key events',
		'NPCs encountered',
		'Locations visited',
		'Quest updates',
		'Loot / rewards',
		'Character moments',
		'Unresolved questions',
		'Next-session hooks'
	] as const;

	const localizedChronicleLabels = $derived([
		m.chronicle_section_recap(),
		m.chronicle_section_key_events(),
		m.chronicle_section_npcs(),
		m.chronicle_section_locations(),
		m.chronicle_section_quests(),
		m.chronicle_section_loot(),
		m.chronicle_section_characters(),
		m.chronicle_section_questions(),
		m.chronicle_section_hooks()
	]);

	let { publishedRecord }: Props = $props();

	const sections = $derived(publishedChronicleSections(publishedRecord.body));

	function publishedChronicleSections(body: string): PublishedChronicleSection[] {
		const sectionLines: Record<string, string[]> = {};
		for (const block of body.split(/\n\s*\n/)) {
			const lines = block
				.split(/\r?\n/)
				.map((line) => line.trim())
				.filter((line) => line.length > 0);
			const label = publishedChronicleLabels.find((candidate) => candidate === lines[0]);
			if (label === undefined) {
				continue;
			}

			sectionLines[label] = lines
				.slice(1)
				.map((line) =>
					line === 'No entries detected in this draft.'
						? m.chronicle_official_empty_section()
						: line
				);
		}

		if (Object.keys(sectionLines).length === 0) {
			sectionLines.Recap = [body.trim() || m.chronicle_official_empty_recap()];
		}

		return publishedChronicleLabels.map((sourceLabel, index) => {
			const lines = sectionLines[sourceLabel]?.filter((line) => line.length > 0);
			return {
				key: sourceLabel,
				label: localizedChronicleLabels[index],
				lines:
					lines !== undefined && lines.length > 0
						? lines
						: sourceLabel === 'Recap'
							? [m.chronicle_official_empty_recap()]
							: [m.chronicle_official_empty_section()]
			};
		});
	}
</script>

<CampaignRecordSurface
	element="section"
	aria-labelledby="official-session-record-heading"
	variant="record"
	class="overflow-hidden"
>
	<header class="flex items-start gap-2.5 px-4 py-4 sm:px-5">
		<BadgeCheck
			class="mt-0.5 size-4 shrink-0 text-campaign-state-official-content"
			aria-hidden="true"
		/>
		<div class="min-w-0">
			<h2
				id="official-session-record-heading"
				class={campaignEditorialTitleVariants({ class: 'text-xl' })}
			>
				{m.chronicle_official_heading()}
			</h2>
			<p class="mt-0.5 text-xs text-muted-foreground">{m.chronicle_official_description()}</p>
		</div>
	</header>

	<div class="border-t border-campaign-record-border">
		<div class="px-4 py-4 sm:px-5">
			<CampaignStatusBadge tone="official">
				{m.session_official_version_short({ version: publishedRecord.versionNumber })}
			</CampaignStatusBadge>
			<h3 class={campaignEditorialTitleVariants({ class: 'mt-3 text-xl' })}>
				{publishedRecord.title}
			</h3>
		</div>
		<div class="border-t border-campaign-record-border">
			{#each sections as section, index (section.key)}
				<section
					data-official-chronicle-section-index={String(index + 1).padStart(2, '0')}
					class="grid grid-cols-[3rem_minmax(0,1fr)] border-b border-campaign-record-border last:border-b-0 sm:grid-cols-[4rem_minmax(0,1fr)]"
				>
					<p
						class="px-3 py-4 text-center text-xs font-semibold tracking-[0.16em] text-campaign-record-content-muted tabular-nums sm:px-4 sm:py-5"
						aria-hidden="true"
					>
						{String(index + 1).padStart(2, '0')}
					</p>
					<div class="border-l border-campaign-record-border px-4 py-4 sm:px-5 sm:py-5">
						<h4 class={campaignEditorialTitleVariants({ class: 'text-lg leading-tight' })}>
							{section.label}
						</h4>
						<div class="mt-2 max-w-[70ch] space-y-2">
							{#each section.lines as line, lineIndex (lineIndex)}
								<p class={campaignEditorialCopyVariants({ class: 'text-base leading-7' })}>
									{line}
								</p>
							{/each}
						</div>
					</div>
				</section>
			{/each}
		</div>
	</div>
</CampaignRecordSurface>
