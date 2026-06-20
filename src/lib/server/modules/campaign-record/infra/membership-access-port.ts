import type {
	AuthenticatedPerson as CampaignRecordPerson,
	CampaignRecordMaterialType,
	CampaignSessionSummary
} from '$lib/modules/campaign-record/core/domain/entities';
import type {
	CampaignMaterialReadAuthorization,
	CampaignRecordAccessDecision,
	CampaignRecordAccessPort,
	CampaignSessionsMaintainAuthorization,
	CampaignSessionReadAuthorization,
	CampaignSessionUploadAuthorization,
	CampaignVocabularyHintsAuthorization,
	VisibleCampaignsAuthorization,
	VisibleCampaignSessionsAuthorization
} from '$lib/modules/campaign-record/core/spi';
import type { CampaignSummary } from '$lib/modules/campaign-record/core/domain/entities';
import type { MembershipAndAccessServiceApi } from '$lib/modules/membership-and-access/core/api';
import {
	authenticatedPerson as membershipPerson,
	campaignMaterial,
	campaignScopedMaterial,
	campaignSession,
	type CampaignMaterialType
} from '$lib/modules/membership-and-access/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignSessionId
} from '$lib/modules/membership-and-access/core/domain/value-objects';

export class MembershipAndAccessCampaignRecordAccessPort implements CampaignRecordAccessPort {
	constructor(private readonly membershipAndAccess: MembershipAndAccessServiceApi) {}

	async authorizeSessionRead(
		query: CampaignSessionReadAuthorization
	): Promise<CampaignRecordAccessDecision> {
		return this.authorizeMaterialRead({
			person: query.person,
			material: {
				campaignId: query.campaignId,
				sessionId: query.sessionId,
				materialType: 'published_session_record'
			},
			action: query.action
		});
	}

	async authorizeMaterialRead(
		query: CampaignMaterialReadAuthorization
	): Promise<CampaignRecordAccessDecision> {
		const decision = await this.membershipAndAccess.authorizeCampaignMaterialAccess({
			person: toMembershipPerson(query.person),
			material: campaignMaterial({
				campaignId: campaignId(String(query.material.campaignId)),
				sessionId: campaignSessionId(String(query.material.sessionId)),
				materialType: toMembershipMaterialType(query.material.materialType)
			}),
			action: query.action
		});

		if (decision.allowed) {
			return {
				allowed: true,
				reason: 'campaign_member'
			};
		}

		return {
			allowed: false,
			reason: decision.reason,
			denialBehavior: decision.denialBehavior
		};
	}

	async authorizeCampaignVocabularyHints(
		query: CampaignVocabularyHintsAuthorization
	): Promise<CampaignRecordAccessDecision> {
		const decision = await this.membershipAndAccess.authorizeCampaignScopedMaterialAccess({
			person: toMembershipPerson(query.person),
			material: campaignScopedMaterial({
				campaignId: campaignId(String(query.campaignId)),
				materialType: 'vocabulary_hints'
			}),
			action: query.action
		});

		if (decision.allowed) {
			return {
				allowed: true,
				reason: 'campaign_member'
			};
		}

		return {
			allowed: false,
			reason: decision.reason,
			denialBehavior: decision.denialBehavior
		};
	}

	async authorizeCampaignSessions(
		query: CampaignSessionsMaintainAuthorization
	): Promise<CampaignRecordAccessDecision> {
		const decision = await this.membershipAndAccess.authorizeCampaignScopedMaterialAccess({
			person: toMembershipPerson(query.person),
			material: campaignScopedMaterial({
				campaignId: campaignId(String(query.campaignId)),
				materialType: 'campaign_sessions'
			}),
			action: query.action
		});

		if (decision.allowed) {
			return {
				allowed: true,
				reason: 'campaign_member'
			};
		}

		return {
			allowed: false,
			reason: decision.reason,
			denialBehavior: decision.denialBehavior
		};
	}

	async authorizeSessionUpload(
		query: CampaignSessionUploadAuthorization
	): Promise<CampaignRecordAccessDecision> {
		return this.authorizeMaterialRead({
			person: query.person,
			material: {
				campaignId: query.campaignId,
				sessionId: query.sessionId,
				materialType: 'raw_audio'
			},
			action: 'read'
		});
	}

	async filterVisibleSessions(
		query: VisibleCampaignSessionsAuthorization
	): Promise<{ visibleSessions: CampaignSessionSummary[] }> {
		const visible = await this.membershipAndAccess.filterVisibleCampaignSessions({
			person: toMembershipPerson(query.person),
			campaignId: campaignId(String(query.campaignId)),
			sessions: query.sessions.map((session) =>
				campaignSession({
					campaignId: campaignId(String(session.campaignId)),
					sessionId: campaignSessionId(String(session.sessionId))
				})
			)
		});
		const visibleKeys = new Set(
			visible.visibleSessions.map(
				(session) => `${String(session.campaignId)}:${String(session.sessionId)}`
			)
		);

		return {
			visibleSessions: query.sessions.filter((session) =>
				visibleKeys.has(`${String(session.campaignId)}:${String(session.sessionId)}`)
			)
		};
	}

	async filterVisibleCampaigns(
		query: VisibleCampaignsAuthorization
	): Promise<{ visibleCampaigns: CampaignSummary[] }> {
		const visible = await this.membershipAndAccess.filterVisibleCampaigns({
			person: toMembershipPerson(query.person),
			campaigns: query.campaigns.map((campaign) => ({
				campaignId: campaignId(String(campaign.campaignId))
			}))
		});
		const visibleIds = new Set(
			visible.visibleCampaigns.map((campaign) => String(campaign.campaignId))
		);

		return {
			visibleCampaigns: query.campaigns.filter((campaign) =>
				visibleIds.has(String(campaign.campaignId))
			)
		};
	}
}

function toMembershipPerson(person: CampaignRecordPerson | null) {
	return person === null ? null : membershipPerson(authenticatedPersonId(String(person.personId)));
}

function toMembershipMaterialType(materialType: CampaignRecordMaterialType): CampaignMaterialType {
	return materialType;
}
