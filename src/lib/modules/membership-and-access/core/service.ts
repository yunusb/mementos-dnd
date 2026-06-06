import type { MembershipAndAccessServiceApi } from './api';
import type {
	AuthorizeCampaignMaterialAccessQuery,
	FilterVisibleCampaignSessionsQuery
} from './queries';
import type { AccessDecisionResult, VisibleCampaignSessionsResult } from './results';
import type { MembershipAndAccessSpi } from './spi';
import { canAccessCampaign, decideCampaignMaterialAccess } from './domain/policies';
import { denyAllMembershipAndAccessSpi } from './spi';

export function createMembershipAndAccessServiceApi(
	spi: MembershipAndAccessSpi = denyAllMembershipAndAccessSpi
): MembershipAndAccessServiceApi {
	return {
		authorizeCampaignMaterialAccess: async (query) => authorizeCampaignMaterialAccess(spi, query),
		filterVisibleCampaignSessions: async (query) => filterVisibleCampaignSessions(spi, query)
	};
}

async function authorizeCampaignMaterialAccess(
	spi: MembershipAndAccessSpi,
	query: AuthorizeCampaignMaterialAccessQuery
): Promise<AccessDecisionResult> {
	const membership =
		query.person === null
			? null
			: await spi.campaignMemberships.findCampaignMembership({
					personId: query.person.personId,
					campaignId: query.material.campaignId
				});

	return decideCampaignMaterialAccess({
		person: query.person,
		membership,
		material: query.material,
		action: query.action
	});
}

async function filterVisibleCampaignSessions(
	spi: MembershipAndAccessSpi,
	query: FilterVisibleCampaignSessionsQuery
): Promise<VisibleCampaignSessionsResult> {
	if (query.person === null) {
		return { visibleSessions: [] };
	}

	const membership = await spi.campaignMemberships.findCampaignMembership({
		personId: query.person.personId,
		campaignId: query.campaignId
	});

	const canSeeCampaign = canAccessCampaign({
		person: query.person,
		campaignId: query.campaignId,
		membership
	});

	if (!canSeeCampaign) {
		return { visibleSessions: [] };
	}

	return {
		visibleSessions: query.sessions.filter((session) => session.campaignId === query.campaignId)
	};
}
