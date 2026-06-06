import type {
	CampaignRecordAccessDeniedEvent,
	CampaignRecordObservabilityPort
} from '$lib/modules/campaign-record/core/spi';
import type { Us001DrizzleDatabase } from '$lib/server/db/types';

import { campaignRecordAccessDenialEvents } from './schema';

export interface DrizzleCampaignRecordObservabilitySinkOptions {
	createEventId?: () => string;
	now?: () => string;
}

export class DrizzleCampaignRecordObservabilitySink implements CampaignRecordObservabilityPort {
	private readonly createEventId: () => string;
	private readonly now: () => string;

	constructor(
		private readonly db: Us001DrizzleDatabase,
		options: DrizzleCampaignRecordObservabilitySinkOptions = {}
	) {
		this.createEventId = options.createEventId ?? (() => crypto.randomUUID());
		this.now = options.now ?? (() => new Date().toISOString());
	}

	async recordAccessDenied(event: CampaignRecordAccessDeniedEvent): Promise<void> {
		await this.db.insert(campaignRecordAccessDenialEvents).values({
			id: this.createEventId(),
			personId: event.personId === null ? null : String(event.personId),
			campaignId: String(event.campaignId),
			sessionId: String(event.sessionId),
			targetType: event.targetType,
			materialType: event.targetType === 'campaign_material' ? event.materialType : null,
			action: event.action,
			accessReason: event.accessReason,
			denialBehavior: event.denialBehavior,
			failureClass: event.failureClass,
			createdAt: this.now()
		});
	}
}
