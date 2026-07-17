import { createTV, type VariantProps } from 'tailwind-variants';

const tv = createTV({
	twMergeConfig: {
		extend: {
			theme: {
				'font-weight': ['editorial', 'record-copy', 'ui-emphasis'],
				text: ['kicker', 'record-body'],
				leading: ['display', 'label', 'record', 'record-relaxed', 'section'],
				tracking: ['display', 'kicker', 'label', 'metadata', 'section']
			}
		}
	}
});

export const campaignStatusBadgeVariants = tv({
	base: 'inline-flex max-w-full items-center gap-1.5 rounded-none border-0 bg-transparent p-0 pr-0.5 font-sans text-xs leading-5 font-ui-emphasis whitespace-normal shadow-none',
	variants: {
		tone: {
			official: 'text-campaign-state-official-content',
			draft: 'text-campaign-state-draft-content',
			processing: 'text-campaign-state-processing-content',
			supporting: 'text-campaign-state-supporting-content',
			blocked: 'text-campaign-state-blocked-content'
		}
	},
	defaultVariants: {
		tone: 'supporting'
	}
});

export const campaignIconTokenVariants = tv({
	base: 'inline-flex shrink-0 items-center justify-center rounded-none border-0 bg-transparent p-0 shadow-none',
	variants: {
		tone: {
			official: 'text-campaign-state-official-content',
			draft: 'text-campaign-state-draft-content',
			processing: 'text-campaign-state-processing-content',
			supporting: 'text-campaign-state-supporting-content',
			blocked: 'text-campaign-state-blocked-content'
		},
		size: {
			sm: 'size-5 [&>svg]:size-3.5',
			md: 'size-6 [&>svg]:size-4',
			lg: 'size-7 [&>svg]:size-5'
		}
	},
	defaultVariants: {
		tone: 'supporting',
		size: 'md'
	}
});

export const campaignStateSurfaceVariants = tv({
	variants: {
		tone: {
			official:
				'border-campaign-state-official-border bg-campaign-state-official-surface text-campaign-state-official-content',
			draft:
				'border-campaign-state-draft-border bg-campaign-state-draft-surface text-campaign-state-draft-content',
			processing:
				'border-campaign-state-processing-border bg-campaign-state-processing-surface text-campaign-state-processing-content',
			supporting:
				'border-campaign-state-supporting-border bg-campaign-state-supporting-surface text-campaign-state-supporting-content',
			blocked:
				'border-campaign-state-blocked-border bg-campaign-state-blocked-surface text-campaign-state-blocked-content'
		}
	},
	defaultVariants: {
		tone: 'supporting'
	}
});

export const campaignEditorialTitleVariants = tv({
	base: 'font-serif font-editorial tracking-display [font-optical-sizing:auto]'
});

export const campaignEditorialCopyVariants = tv({
	base: 'font-serif font-record-copy text-campaign-record-content [font-optical-sizing:auto]'
});

export const campaignKickerVariants = tv({
	base: 'flex flex-wrap items-center gap-2 font-sans text-kicker leading-label font-ui-emphasis text-campaign-action'
});

export const campaignMetadataLabelVariants = tv({
	base: 'font-sans text-xs leading-5 font-ui-emphasis tracking-metadata uppercase'
});

export const campaignDocumentSectionTitleVariants = tv({
	base: 'inline-flex max-w-full items-center font-serif text-lg leading-section font-editorial tracking-section text-campaign-record-content'
});

export type CampaignTone = NonNullable<VariantProps<typeof campaignStatusBadgeVariants>['tone']>;
export type CampaignIconSize = NonNullable<VariantProps<typeof campaignIconTokenVariants>['size']>;
