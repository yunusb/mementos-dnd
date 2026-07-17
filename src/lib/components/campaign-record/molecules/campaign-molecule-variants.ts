import { tv, type VariantProps } from 'tailwind-variants';

export const campaignContextHeaderVariants = tv({
	base: 'grid gap-5 border-b border-campaign-border pb-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:gap-8 sm:pb-6'
});

export const campaignRecordSurfaceVariants = tv({
	variants: {
		variant: {
			record:
				'rounded-document border border-campaign-record-border bg-campaign-record text-campaign-record-content shadow-record-inset',
			plain: ''
		}
	},
	defaultVariants: {
		variant: 'record'
	}
});

export const campaignFieldNoteVariants = tv({
	base: 'space-y-1 rounded-none border-y border-campaign-border border-l-2 border-l-campaign-field-note-border bg-campaign-field-note-surface px-3 py-3'
});

export const campaignStatusActionSummaryVariants = tv({
	base: 'border-y border-campaign-border bg-campaign-surface'
});

export type CampaignRecordSurfaceVariant = NonNullable<
	VariantProps<typeof campaignRecordSurfaceVariants>['variant']
>;
