import { and, asc, desc, eq } from 'drizzle-orm';

import type {
	CampaignSessionsLookup,
	LatestPublishedSessionRecordLookup,
	LatestPublishedSessionRecordReader,
	DraftTranscriptMaterialWriter,
	SessionMaterialReader,
	SessionMaterialsLookup
} from '$lib/modules/campaign-record/core/spi';
import type {
	CampaignSessionMaterials,
	CampaignSessionSummary,
	DraftTranscriptMaterialWrite,
	PublishedSessionRecord
} from '$lib/modules/campaign-record/core/domain/entities';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import {
	publishedRecordToDomain,
	sessionRecordToMaterials,
	sessionRecordToSummary
} from './mapper';
import {
	campaignRecordPublishedSessionRecords,
	campaignRecordDraftTranscriptSegments,
	campaignRecordDraftTranscripts,
	campaignRecordSessionMaterials,
	campaignRecordSessions
} from './schema';

export class DrizzleCampaignSessionMaterialRepository
	implements
		SessionMaterialReader,
		LatestPublishedSessionRecordReader,
		DraftTranscriptMaterialWriter
{
	constructor(private readonly db: Us001DrizzleDatabase) {}

	async getSessionMaterials(
		lookup: SessionMaterialsLookup
	): Promise<CampaignSessionMaterials | null> {
		const [session] = await this.db
			.select()
			.from(campaignRecordSessions)
			.where(
				and(
					eq(campaignRecordSessions.campaignId, lookup.campaignId),
					eq(campaignRecordSessions.id, lookup.sessionId)
				)
			)
			.limit(1);

		if (session === undefined) {
			return null;
		}

		const materials = await this.db
			.select()
			.from(campaignRecordSessionMaterials)
			.where(
				and(
					eq(campaignRecordSessionMaterials.campaignId, lookup.campaignId),
					eq(campaignRecordSessionMaterials.sessionId, lookup.sessionId)
				)
			);
		const latestPublishedRecord = await this.getLatestPublishedSessionRecord(lookup);
		const draftTranscript = await this.getDraftTranscript(lookup);
		const draftTranscriptSegments =
			draftTranscript === null ? [] : await this.listDraftTranscriptSegments(lookup);

		return sessionRecordToMaterials({
			session,
			materials,
			draftTranscript,
			draftTranscriptSegments,
			latestPublishedRecord
		});
	}

	async listCampaignSessions(lookup: CampaignSessionsLookup): Promise<CampaignSessionSummary[]> {
		const records = await this.db
			.select()
			.from(campaignRecordSessions)
			.where(eq(campaignRecordSessions.campaignId, lookup.campaignId));

		return records.map(sessionRecordToSummary);
	}

	async getLatestPublishedSessionRecord(
		lookup: LatestPublishedSessionRecordLookup
	): Promise<PublishedSessionRecord | null> {
		const [record] = await this.db
			.select()
			.from(campaignRecordPublishedSessionRecords)
			.where(
				and(
					eq(campaignRecordPublishedSessionRecords.campaignId, lookup.campaignId),
					eq(campaignRecordPublishedSessionRecords.sessionId, lookup.sessionId)
				)
			)
			.orderBy(desc(campaignRecordPublishedSessionRecords.versionNumber))
			.limit(1);

		return record === undefined ? null : publishedRecordToDomain(record);
	}

	async saveDraftTranscriptMaterial(write: DraftTranscriptMaterialWrite): Promise<void> {
		await this.db.transaction(async (tx) => {
			await tx
				.insert(campaignRecordSessionMaterials)
				.values({
					campaignId: write.campaignId,
					sessionId: write.sessionId,
					materialType: 'draft_transcript',
					transcriptContent: write.transcript.content,
					transcriptLanguage: write.transcript.language ?? null,
					transcriptUpdatedAt: write.transcript.updatedAt ?? null
				})
				.onConflictDoUpdate({
					target: [
						campaignRecordSessionMaterials.campaignId,
						campaignRecordSessionMaterials.sessionId,
						campaignRecordSessionMaterials.materialType
					],
					set: {
						transcriptContent: write.transcript.content,
						transcriptLanguage: write.transcript.language ?? null,
						transcriptUpdatedAt: write.transcript.updatedAt ?? null
					}
				});

			await tx
				.insert(campaignRecordDraftTranscripts)
				.values({
					campaignId: write.campaignId,
					sessionId: write.sessionId,
					content: write.transcript.content,
					language: write.transcript.language ?? null,
					sourceRawAudioReferenceId: write.transcript.sourceRawAudioReferenceId ?? null,
					speakerLabelState: write.transcript.speakerLabelState,
					updatedAt: write.transcript.updatedAt ?? null
				})
				.onConflictDoUpdate({
					target: [
						campaignRecordDraftTranscripts.campaignId,
						campaignRecordDraftTranscripts.sessionId
					],
					set: {
						content: write.transcript.content,
						language: write.transcript.language ?? null,
						sourceRawAudioReferenceId: write.transcript.sourceRawAudioReferenceId ?? null,
						speakerLabelState: write.transcript.speakerLabelState,
						updatedAt: write.transcript.updatedAt ?? null
					}
				});

			await tx
				.delete(campaignRecordDraftTranscriptSegments)
				.where(
					and(
						eq(campaignRecordDraftTranscriptSegments.campaignId, write.campaignId),
						eq(campaignRecordDraftTranscriptSegments.sessionId, write.sessionId)
					)
				);

			await tx.insert(campaignRecordDraftTranscriptSegments).values(
				write.transcript.segments.map((segment, index) => ({
					campaignId: write.campaignId,
					sessionId: write.sessionId,
					segmentIndex: index,
					text: segment.text,
					startOffsetMilliseconds: secondsToMilliseconds(segment.startOffsetSeconds),
					endOffsetMilliseconds: secondsToMilliseconds(segment.endOffsetSeconds),
					speakerLabelKind: segment.speakerLabel?.kind ?? null,
					speakerLabel: segment.speakerLabel?.label ?? null
				}))
			);
		});
	}

	private async getDraftTranscript(lookup: SessionMaterialsLookup) {
		const [record] = await this.db
			.select()
			.from(campaignRecordDraftTranscripts)
			.where(
				and(
					eq(campaignRecordDraftTranscripts.campaignId, lookup.campaignId),
					eq(campaignRecordDraftTranscripts.sessionId, lookup.sessionId)
				)
			)
			.limit(1);

		return record ?? null;
	}

	private async listDraftTranscriptSegments(lookup: SessionMaterialsLookup) {
		return this.db
			.select()
			.from(campaignRecordDraftTranscriptSegments)
			.where(
				and(
					eq(campaignRecordDraftTranscriptSegments.campaignId, lookup.campaignId),
					eq(campaignRecordDraftTranscriptSegments.sessionId, lookup.sessionId)
				)
			)
			.orderBy(asc(campaignRecordDraftTranscriptSegments.segmentIndex));
	}
}

function secondsToMilliseconds(value: number | undefined): number | null {
	return value === undefined ? null : Math.round(value * 1000);
}
