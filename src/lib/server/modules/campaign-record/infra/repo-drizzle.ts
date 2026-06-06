import { and, desc, eq } from 'drizzle-orm';

import type {
	CampaignSessionsLookup,
	LatestPublishedSessionRecordLookup,
	LatestPublishedSessionRecordReader,
	SessionMaterialReader,
	SessionMaterialsLookup
} from '$lib/modules/campaign-record/core/spi';
import type {
	CampaignSessionMaterials,
	CampaignSessionSummary,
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
	campaignRecordSessionMaterials,
	campaignRecordSessions
} from './schema';

export class DrizzleCampaignSessionMaterialRepository
	implements SessionMaterialReader, LatestPublishedSessionRecordReader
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

		return sessionRecordToMaterials({ session, materials, latestPublishedRecord });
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
}
