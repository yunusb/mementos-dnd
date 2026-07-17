import { describe, expect, it } from 'vitest';

import {
	campaignDocumentSectionTitleVariants,
	campaignEditorialCopyVariants,
	campaignEditorialTitleVariants,
	campaignIconTokenVariants,
	campaignKickerVariants,
	campaignMetadataLabelVariants,
	campaignStateSurfaceVariants,
	campaignStatusBadgeVariants,
	type CampaignTone
} from './campaign-atom-variants';

const tones = [
	['official', 'text-campaign-state-official-content'],
	['draft', 'text-campaign-state-draft-content'],
	['processing', 'text-campaign-state-processing-content'],
	['supporting', 'text-campaign-state-supporting-content'],
	['blocked', 'text-campaign-state-blocked-content']
] as const satisfies ReadonlyArray<readonly [CampaignTone, string]>;

describe('campaign atom variants', () => {
	it.each(tones)('maps the %s status tone to a static semantic utility', (tone, textClass) => {
		const statusClasses = campaignStatusBadgeVariants({ tone });
		const iconClasses = campaignIconTokenVariants({ tone });

		expect(statusClasses).toContain(textClass);
		expect(iconClasses).toContain(textClass);
		expect(statusClasses).not.toContain('campaign-tone-');
		expect(iconClasses).not.toContain('campaign-tone-');
	});

	it.each([
		['official', 'border-campaign-state-official-border', 'bg-campaign-state-official-surface'],
		['draft', 'border-campaign-state-draft-border', 'bg-campaign-state-draft-surface'],
		[
			'processing',
			'border-campaign-state-processing-border',
			'bg-campaign-state-processing-surface'
		],
		[
			'supporting',
			'border-campaign-state-supporting-border',
			'bg-campaign-state-supporting-surface'
		],
		['blocked', 'border-campaign-state-blocked-border', 'bg-campaign-state-blocked-surface']
	] as const)(
		'maps the %s surface tone to complete semantic border, surface, and text roles',
		(tone, borderClass, surfaceClass) => {
			const classes = campaignStateSurfaceVariants({ tone });

			expect(classes).toContain(borderClass);
			expect(classes).toContain(surfaceClass);
			expect(classes).toContain(`text-campaign-state-${tone}-content`);
		}
	);

	it.each([
		['sm', 'size-5', '[&>svg]:size-3.5'],
		['md', 'size-6', '[&>svg]:size-4'],
		['lg', 'size-7', '[&>svg]:size-5']
	] as const)('keeps the %s icon size contract static', (size, containerClass, iconClass) => {
		const classes = campaignIconTokenVariants({ size });

		expect(classes).toContain(containerClass);
		expect(classes).toContain(iconClass);
	});

	it('owns the accepted editorial and label typography roles', () => {
		expect(campaignEditorialTitleVariants()).toEqual(
			expect.stringContaining(
				'font-serif font-editorial tracking-display [font-optical-sizing:auto]'
			)
		);
		expect(campaignEditorialCopyVariants()).toEqual(
			expect.stringContaining(
				'font-serif font-record-copy text-campaign-record-content [font-optical-sizing:auto]'
			)
		);
		expect(campaignKickerVariants()).toEqual(
			expect.stringContaining(
				'flex flex-wrap items-center gap-2 font-sans text-kicker leading-label font-ui-emphasis text-campaign-action'
			)
		);
		expect(campaignMetadataLabelVariants()).toEqual(
			expect.stringContaining(
				'font-sans text-xs leading-5 font-ui-emphasis tracking-metadata uppercase'
			)
		);
		expect(campaignDocumentSectionTitleVariants()).toEqual(
			expect.stringContaining(
				'inline-flex max-w-full items-center font-serif text-lg leading-section font-editorial tracking-section text-campaign-record-content'
			)
		);
	});

	it('merges caller refinements without retaining conflicting atom utilities', () => {
		const classes = campaignKickerVariants({ class: 'block text-foreground' }).split(' ');

		expect(classes).toContain('block');
		expect(classes).toContain('text-foreground');
		expect(classes).not.toContain('flex');
		expect(classes).not.toContain('text-campaign-action');
	});
});
