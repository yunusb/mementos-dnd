import type { MembershipAndAccessServiceApi } from './api';
import type { GrantCampaignCreatorMembershipCommand } from './commands';
import type {
	AuthorizeCampaignMaterialAccessQuery,
	AuthorizeCampaignScopedMaterialAccessQuery,
	FilterVisibleCampaignsQuery,
	FilterVisibleCampaignSessionsQuery
} from './queries';
import type {
	AccessDecisionResult,
	GrantCampaignCreatorMembershipResult,
	VisibleCampaignsResult,
	VisibleCampaignSessionsResult
} from './results';
import type { MembershipAndAccessSpi } from './spi';
import {
	canAccessCampaign,
	decideCampaignMaterialAccess,
	decideCampaignScopedMaterialAccess
} from './domain/policies';
import { activeCampaignMembership } from './domain/entities';
import { denyAllMembershipAndAccessSpi } from './spi';

export function createMembershipAndAccessServiceApi(
	spi: MembershipAndAccessSpi = denyAllMembershipAndAccessSpi
): MembershipAndAccessServiceApi {
	return {
		authorizeCampaignMaterialAccess: async (query) => authorizeCampaignMaterialAccess(spi, query),
		authorizeCampaignScopedMaterialAccess: async (query) =>
			authorizeCampaignScopedMaterialAccess(spi, query),
		filterVisibleCampaignSessions: async (query) => filterVisibleCampaignSessions(spi, query),
		filterVisibleCampaigns: async (query) => filterVisibleCampaigns(spi, query),
		grantCampaignCreatorMembership: async (command) => grantCampaignCreatorMembership(spi, command)
	};
}

async function grantCampaignCreatorMembership(
	spi: MembershipAndAccessSpi,
	command: GrantCampaignCreatorMembershipCommand
): Promise<GrantCampaignCreatorMembershipResult> {
	if (command.person === null) {
		return {
			ok: false,
			reason: 'access_denied',
			accessReason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		};
	}

	const membership = activeCampaignMembership({
		personId: command.person.personId,
		campaignId: command.campaignId
	});
	const writer = spi.campaignMembershipWrites;
	if (writer === undefined) {
		return {
			ok: false,
			reason: 'membership_write_unavailable'
		};
	}

	await writer.saveCampaignMembership(membership);

	return {
		ok: true,
		membership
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

async function authorizeCampaignScopedMaterialAccess(
	spi: MembershipAndAccessSpi,
	query: AuthorizeCampaignScopedMaterialAccessQuery
): Promise<AccessDecisionResult> {
	const membership =
		query.person === null
			? null
			: await spi.campaignMemberships.findCampaignMembership({
					personId: query.person.personId,
					campaignId: query.material.campaignId
				});

	return decideCampaignScopedMaterialAccess({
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

async function filterVisibleCampaigns(
	spi: MembershipAndAccessSpi,
	query: FilterVisibleCampaignsQuery
): Promise<VisibleCampaignsResult> {
	if (query.person === null) {
		return { visibleCampaigns: [] };
	}

	const visibleCampaigns = [];
	for (const campaign of query.campaigns) {
		const membership = await spi.campaignMemberships.findCampaignMembership({
			personId: query.person.personId,
			campaignId: campaign.campaignId
		});

		if (
			canAccessCampaign({
				person: query.person,
				campaignId: campaign.campaignId,
				membership
			})
		) {
			visibleCampaigns.push(campaign);
		}
	}

	return { visibleCampaigns };
}
