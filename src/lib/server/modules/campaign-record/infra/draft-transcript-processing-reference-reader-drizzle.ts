import { and, eq } from 'drizzle-orm';

import type {
	DraftTranscriptProcessingReference,
	DraftTranscriptProcessingReferenceReader,
	SessionProcessingStatusLookup
} from '$lib/modules/campaign-record/core/spi';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import * as schema from '$lib/server/db/schema';

export class DrizzleDraftTranscriptProcessingReferenceReader implements DraftTranscriptProcessingReferenceReader {
	constructor(private readonly db: Us001DrizzleDatabase) {}

	async getDraftTranscriptProcessingReference(
		lookup: SessionProcessingStatusLookup
	): Promise<DraftTranscriptProcessingReference | null> {
		const [transcript] = await this.db
			.select({
				language: schema.campaignRecordDraftTranscripts.language
			})
			.from(schema.campaignRecordDraftTranscripts)
			.where(
				and(
					eq(schema.campaignRecordDraftTranscripts.campaignId, String(lookup.campaignId)),
					eq(schema.campaignRecordDraftTranscripts.sessionId, String(lookup.sessionId))
				)
			)
			.limit(1);

		if (transcript === undefined) {
			return null;
		}

		return {
			transcriptReferenceId: `transcript-draft-${String(lookup.campaignId)}-${String(lookup.sessionId)}`,
			language: transcript.language ?? 'fr'
		};
	}
}
