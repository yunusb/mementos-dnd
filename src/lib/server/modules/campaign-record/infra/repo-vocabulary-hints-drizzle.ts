import { and, asc, eq } from 'drizzle-orm';

import type {
	CampaignVocabularyHintLookup,
	CampaignVocabularyHintRepository,
	CampaignVocabularyHintsLookup
} from '$lib/modules/campaign-record/core/spi';
import type { CampaignVocabularyHint } from '$lib/modules/campaign-record/core/domain/entities';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import { vocabularyHintRecordToDomain, vocabularyHintToRecord } from './mapper';
import { campaignRecordVocabularyHints } from './schema';

export class DrizzleCampaignVocabularyHintRepository implements CampaignVocabularyHintRepository {
	constructor(private readonly db: Us001DrizzleDatabase) {}

	async listCampaignVocabularyHints(
		lookup: CampaignVocabularyHintsLookup
	): Promise<CampaignVocabularyHint[]> {
		const records = await this.db
			.select()
			.from(campaignRecordVocabularyHints)
			.where(eq(campaignRecordVocabularyHints.campaignId, lookup.campaignId))
			.orderBy(asc(campaignRecordVocabularyHints.createdAt), asc(campaignRecordVocabularyHints.id));

		return records.map(vocabularyHintRecordToDomain);
	}

	async getCampaignVocabularyHint(
		lookup: CampaignVocabularyHintLookup
	): Promise<CampaignVocabularyHint | null> {
		const [record] = await this.db
			.select()
			.from(campaignRecordVocabularyHints)
			.where(
				and(
					eq(campaignRecordVocabularyHints.campaignId, lookup.campaignId),
					eq(campaignRecordVocabularyHints.id, lookup.hintId)
				)
			)
			.limit(1);

		return record === undefined ? null : vocabularyHintRecordToDomain(record);
	}

	async saveCampaignVocabularyHint(hint: CampaignVocabularyHint): Promise<void> {
		const record = vocabularyHintToRecord(hint);

		await this.db
			.insert(campaignRecordVocabularyHints)
			.values(record)
			.onConflictDoUpdate({
				target: [campaignRecordVocabularyHints.campaignId, campaignRecordVocabularyHints.id],
				set: {
					text: record.text,
					updatedBy: record.updatedBy,
					updatedAt: record.updatedAt
				}
			});
	}

	async deleteCampaignVocabularyHint(lookup: CampaignVocabularyHintLookup): Promise<void> {
		await this.db
			.delete(campaignRecordVocabularyHints)
			.where(
				and(
					eq(campaignRecordVocabularyHints.campaignId, lookup.campaignId),
					eq(campaignRecordVocabularyHints.id, lookup.hintId)
				)
			);
	}
}
