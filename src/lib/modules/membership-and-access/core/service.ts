import type { MembershipAndAccessServiceApi } from './api';
import type {
	GrantCampaignCreatorMembershipCommand,
	GrantOperatorAuthorityCommand,
	RevokeOperatorAuthorityCommand
} from './commands';
import type {
	AuthorizeCampaignMaterialAccessQuery,
	AuthorizeCampaignScopedMaterialAccessQuery,
	FilterVisibleCampaignsQuery,
	FilterVisibleCampaignSessionsQuery,
	InspectOperatorAccessLedgerQuery,
	ResolveOperatorAuthorityQuery
} from './queries';
import type {
	AccessDecisionResult,
	GrantCampaignCreatorMembershipResult,
	InspectOperatorAccessLedgerResult,
	OperatorAuthorityChangeResult,
	OperatorAuthorityRequiredResult,
	VisibleCampaignsResult,
	VisibleCampaignSessionsResult
} from './results';
import type { MembershipAndAccessSpi } from './spi';
import {
	canAccessCampaign,
	decideCampaignMaterialAccess,
	decideCampaignScopedMaterialAccess,
	decideOperatorAuthority,
	type OperatorAuthorityAllowed,
	type OperatorAuthorityDecision
} from './domain/policies';
import {
	activeCampaignMembership,
	activeOperatorGrant,
	regrantOperatorAuthority,
	revokeOperatorGrant,
	type OperatorGrant
} from './domain/entities';
import { denyAllMembershipAndAccessSpi, denyAllOperatorGrantReader } from './spi';

const systemClock = { now: () => new Date().toISOString() };

export function createMembershipAndAccessServiceApi(
	spi: MembershipAndAccessSpi = denyAllMembershipAndAccessSpi
): MembershipAndAccessServiceApi {
	return {
		authorizeCampaignMaterialAccess: async (query) => authorizeCampaignMaterialAccess(spi, query),
		authorizeCampaignScopedMaterialAccess: async (query) =>
			authorizeCampaignScopedMaterialAccess(spi, query),
		filterVisibleCampaignSessions: async (query) => filterVisibleCampaignSessions(spi, query),
		filterVisibleCampaigns: async (query) => filterVisibleCampaigns(spi, query),
		grantCampaignCreatorMembership: async (command) => grantCampaignCreatorMembership(spi, command),
		resolveOperatorAuthority: async (query) => resolveOperatorAuthority(spi, query),
		grantOperatorAuthority: async (command) => grantOperatorAuthority(spi, command),
		revokeOperatorAuthority: async (command) => revokeOperatorAuthority(spi, command),
		inspectOperatorAccessLedger: async (query) => inspectOperatorAccessLedger(spi, query)
	};
}

async function inspectOperatorAccessLedger(
	spi: MembershipAndAccessSpi,
	query: InspectOperatorAccessLedgerQuery
): Promise<InspectOperatorAccessLedgerResult> {
	const authority = await resolveOperatorAuthority(spi, {
		person: query.person,
		action: 'manage_operator_grants'
	});
	if (!authority.allowed) return operatorAuthorityRequired();
	if (spi.operatorGrantLedger === undefined) {
		return { ok: false, reason: 'operator_access_ledger_unavailable' };
	}
	const ledger = await spi.operatorGrantLedger.readOperatorGrantLedger();
	return { ok: true, grants: ledger.grants, auditFacts: ledger.auditFacts };
}

async function resolveOperatorAuthority(
	spi: MembershipAndAccessSpi,
	query: ResolveOperatorAuthorityQuery
): Promise<OperatorAuthorityDecision> {
	const grant =
		query.person === null
			? null
			: await (spi.operatorGrants ?? denyAllOperatorGrantReader).findOperatorGrant({
					personId: query.person.personId
				});

	return decideOperatorAuthority({ person: query.person, grant, action: query.action });
}

async function grantOperatorAuthority(
	spi: MembershipAndAccessSpi,
	command: GrantOperatorAuthorityCommand
): Promise<OperatorAuthorityChangeResult> {
	return changeOperatorAuthority(spi, command, 'grant');
}

async function revokeOperatorAuthority(
	spi: MembershipAndAccessSpi,
	command: RevokeOperatorAuthorityCommand
): Promise<OperatorAuthorityChangeResult> {
	return changeOperatorAuthority(spi, command, 'revoke');
}

async function changeOperatorAuthority(
	spi: MembershipAndAccessSpi,
	command: GrantOperatorAuthorityCommand | RevokeOperatorAuthorityCommand,
	change: 'grant' | 'revoke'
): Promise<OperatorAuthorityChangeResult> {
	const actorDecision = await resolveOperatorAuthority(spi, {
		person: command.actor,
		action: 'manage_operator_grants'
	});
	if (!actorDecision.allowed) return operatorAuthorityRequired();

	const writer = spi.operatorGrantChanges;
	if (writer === undefined) return { ok: false, reason: 'operator_authority_change_unavailable' };

	const reader = spi.operatorGrants ?? denyAllOperatorGrantReader;
	let current = await reader.findOperatorGrant({ personId: command.personId });

	for (let attempt = 0; attempt < 3; attempt += 1) {
		const unchanged = unchangedOperatorAuthorityResult(change, current);
		if (unchanged !== null) return unchanged;

		const now = (spi.clock ?? systemClock).now();
		const grant = nextOperatorGrant({
			change,
			current,
			personId: command.personId,
			actorPersonId: actorDecision.authority.personId,
			now
		});
		const auditFact = {
			eventType:
				change === 'grant'
					? ('operator_authority_granted' as const)
					: ('operator_authority_revoked' as const),
			personId: command.personId,
			actorPersonId: actorDecision.authority.personId,
			occurredAt: now,
			revision: grant.revision
		};
		const saved = await writer.saveOperatorGrantChange({
			authority: {
				actorPersonId: actorDecision.authority.personId,
				expectedGrantRevision: actorDecision.authority.grantRevision
			},
			expectedRevision: current?.revision ?? null,
			grant,
			auditFact
		});

		if (saved.saved) {
			return {
				ok: true,
				outcome: change === 'grant' ? 'granted' : 'revoked',
				grant,
				auditFact
			};
		}
		if (saved.reason === 'actor_authority_changed') return operatorAuthorityRequired();
		if (saved.reason === 'operator_subject_not_found') {
			return { ok: false, reason: 'operator_subject_not_found' };
		}
		current = saved.current;
	}

	return { ok: false, reason: 'operator_authority_change_unavailable' };
}

function unchangedOperatorAuthorityResult(
	change: 'grant' | 'revoke',
	current: OperatorGrant | null
): OperatorAuthorityChangeResult | null {
	if (change === 'grant' && current?.status === 'active') {
		return { ok: true, outcome: 'already_granted', grant: current };
	}
	if (change === 'revoke' && current?.status !== 'active') {
		return { ok: true, outcome: 'already_revoked', grant: current };
	}
	return null;
}

function nextOperatorGrant(input: {
	change: 'grant' | 'revoke';
	current: OperatorGrant | null;
	personId: GrantOperatorAuthorityCommand['personId'];
	actorPersonId: OperatorAuthorityAllowed['authority']['personId'];
	now: string;
}): OperatorGrant {
	if (input.change === 'grant') {
		return input.current?.status === 'revoked'
			? regrantOperatorAuthority({
					grant: input.current,
					grantedBy: input.actorPersonId,
					grantedAt: input.now
				})
			: activeOperatorGrant({
					personId: input.personId,
					grantedBy: input.actorPersonId,
					grantedAt: input.now,
					revision: 1
				});
	}

	if (input.current?.status !== 'active') {
		throw new Error('Cannot revoke operator authority without an active grant.');
	}
	return revokeOperatorGrant({
		grant: input.current,
		revokedBy: input.actorPersonId,
		revokedAt: input.now
	});
}

function operatorAuthorityRequired(): OperatorAuthorityRequiredResult {
	return {
		ok: false,
		reason: 'operator_authority_required',
		denialBehavior: 'conceal_operational_facts'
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
