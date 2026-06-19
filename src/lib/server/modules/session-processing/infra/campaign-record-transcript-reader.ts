import { and, asc, eq } from 'drizzle-orm';

import type { CampaignLogGenerationProviderRequest } from '$lib/modules/session-processing/core/spi';
import type {
	MistralSmallTranscriptForCampaignLog,
	MistralSmallTranscriptReader,
	MistralSmallTranscriptSegment
} from '$lib/server/modules/session-processing/infra/mistral-small-campaign-log-generation';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';
import * as schema from '$lib/server/db/schema';

export class DrizzleCampaignRecordTranscriptReaderForMistralSmall implements MistralSmallTranscriptReader {
	constructor(private readonly db: Us001DrizzleDatabase) {}

	async readTranscriptForCampaignLog(
		request: CampaignLogGenerationProviderRequest
	): Promise<MistralSmallTranscriptForCampaignLog> {
		const [transcript] = await this.db
			.select({
				language: schema.campaignRecordDraftTranscripts.language
			})
			.from(schema.campaignRecordDraftTranscripts)
			.where(
				and(
					eq(schema.campaignRecordDraftTranscripts.campaignId, String(request.campaignId)),
					eq(schema.campaignRecordDraftTranscripts.sessionId, String(request.sessionId))
				)
			)
			.limit(1);

		const segments = await this.db
			.select({
				segmentIndex: schema.campaignRecordDraftTranscriptSegments.segmentIndex,
				text: schema.campaignRecordDraftTranscriptSegments.text,
				startOffsetMilliseconds:
					schema.campaignRecordDraftTranscriptSegments.startOffsetMilliseconds,
				endOffsetMilliseconds: schema.campaignRecordDraftTranscriptSegments.endOffsetMilliseconds,
				speakerLabelKind: schema.campaignRecordDraftTranscriptSegments.speakerLabelKind,
				speakerLabel: schema.campaignRecordDraftTranscriptSegments.speakerLabel
			})
			.from(schema.campaignRecordDraftTranscriptSegments)
			.where(
				and(
					eq(schema.campaignRecordDraftTranscriptSegments.campaignId, String(request.campaignId)),
					eq(schema.campaignRecordDraftTranscriptSegments.sessionId, String(request.sessionId))
				)
			)
			.orderBy(asc(schema.campaignRecordDraftTranscriptSegments.segmentIndex));

		return {
			language: transcript?.language ?? 'fr',
			segments: segments.map(toMistralSmallSegment)
		};
	}
}

function toMistralSmallSegment(
	record: Pick<
		typeof schema.campaignRecordDraftTranscriptSegments.$inferSelect,
		| 'segmentIndex'
		| 'text'
		| 'startOffsetMilliseconds'
		| 'endOffsetMilliseconds'
		| 'speakerLabelKind'
		| 'speakerLabel'
	>
): MistralSmallTranscriptSegment {
	const segment: MistralSmallTranscriptSegment = {
		segmentId: `segment-${String(record.segmentIndex + 1).padStart(4, '0')}`,
		text: record.text
	};

	if (record.startOffsetMilliseconds !== null) {
		segment.startOffsetSeconds = record.startOffsetMilliseconds / 1000;
	}
	if (record.endOffsetMilliseconds !== null) {
		segment.endOffsetSeconds = record.endOffsetMilliseconds / 1000;
	}
	if (
		(record.speakerLabelKind === 'named' || record.speakerLabelKind === 'placeholder') &&
		record.speakerLabel !== null
	) {
		segment.speakerLabel = {
			kind: record.speakerLabelKind,
			label: record.speakerLabel
		};
	}

	return segment;
}
