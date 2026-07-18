import { describe, expect, it } from 'vitest';

import {
	activeCampaignMembership,
	activeOperatorGrant,
	authenticatedPerson,
	campaignMaterial,
	operatorActions,
	revokeOperatorGrant
} from './domain/entities';
import { authenticatedPersonId, campaignId, campaignSessionId } from './domain/value-objects';
import { createMembershipAndAccessServiceApi } from './service';
import type {
	CampaignMembershipLookup,
	MembershipAndAccessSpi,
	OperatorGrantChange,
	OperatorGrantChangeSaveResult,
	OperatorGrantLookup,
	OperatorGrantReader,
	OperatorGrantWriter
} from './spi';
import type { OperatorGrant } from './domain/entities';
import type { OperatorAuthorityAuditFact } from './domain/events';
import { InvalidOperatorGrantValueError } from './domain/errors';

const grantedAt = '2026-07-18T12:00:00.000Z';
const changedAt = '2026-07-18T12:05:00.000Z';

class FakeOperatorGrantRepository implements OperatorGrantReader, OperatorGrantWriter {
	readonly auditFacts: OperatorAuthorityAuditFact[] = [];
	readonly savedChanges: OperatorGrantChange[] = [];
	private readonly grants = new Map<string, OperatorGrant>();
	beforeNextSave: (() => void) | null = null;

	constructor(grants: readonly OperatorGrant[] = []) {
		for (const grant of grants) this.grants.set(grant.personId, grant);
	}

	async findOperatorGrant(query: OperatorGrantLookup): Promise<OperatorGrant | null> {
		return this.grants.get(query.personId) ?? null;
	}

	async saveOperatorGrantChange(
		change: OperatorGrantChange
	): Promise<OperatorGrantChangeSaveResult> {
		this.beforeNextSave?.();
		this.beforeNextSave = null;
		const actorGrant = this.grants.get(change.authority.actorPersonId) ?? null;
		if (
			actorGrant?.status !== 'active' ||
			actorGrant.revision !== change.authority.expectedGrantRevision
		) {
			return { saved: false, reason: 'actor_authority_changed' };
		}
		const current = this.grants.get(change.grant.personId) ?? null;
		const currentRevision = current?.revision ?? null;
		if (currentRevision !== change.expectedRevision) {
			return { saved: false, reason: 'grant_conflict', current };
		}

		this.grants.set(change.grant.personId, change.grant);
		this.auditFacts.push(change.auditFact);
		this.savedChanges.push(change);
		return { saved: true };
	}

	replaceGrant(grant: OperatorGrant): void {
		this.grants.set(grant.personId, grant);
	}
}

describe('Membership and Access operator authority core', () => {
	it('rejects invalid grant revisions and audit timestamps at the domain boundary', () => {
		expect.hasAssertions();

		const ids = testIds();
		expect(() =>
			activeOperatorGrant({
				personId: ids.operatorId,
				grantedBy: ids.administratorId,
				grantedAt,
				revision: 0
			})
		).toThrow(InvalidOperatorGrantValueError);
		expect(() =>
			activeOperatorGrant({
				personId: ids.operatorId,
				grantedBy: ids.administratorId,
				grantedAt: 'not-a-timestamp',
				revision: 1
			})
		).toThrow(InvalidOperatorGrantValueError);
	});

	it('grants current operator authority with attributable audit facts and no campaign role', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const grants = new FakeOperatorGrantRepository([
			activeOperatorGrant({
				personId: ids.administratorId,
				grantedBy: ids.administratorId,
				grantedAt,
				revision: 1
			})
		]);
		const service = createMembershipAndAccessServiceApi(spiWithOperatorGrants(grants, changedAt));

		const result = await service.grantOperatorAuthority({
			actor: authenticatedPerson(ids.administratorId),
			personId: ids.operatorId
		});

		expect(result).toStrictEqual({
			ok: true,
			outcome: 'granted',
			grant: activeOperatorGrant({
				personId: ids.operatorId,
				grantedBy: ids.administratorId,
				grantedAt: changedAt,
				revision: 1
			}),
			auditFact: {
				eventType: 'operator_authority_granted',
				personId: ids.operatorId,
				actorPersonId: ids.administratorId,
				occurredAt: changedAt,
				revision: 1
			}
		});
		if (!result.ok || result.outcome !== 'granted') {
			throw new Error('Expected a newly granted Operator Grant.');
		}
		expect(grants.auditFacts).toStrictEqual([result.auditFact]);

		const campaignDecision = await service.authorizeCampaignMaterialAccess({
			person: authenticatedPerson(ids.operatorId),
			material: campaignMaterial({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				materialType: 'draft_campaign_log'
			}),
			action: 'read'
		});
		expect(campaignDecision).toMatchObject({
			allowed: false,
			reason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
	});

	it.each(operatorActions)(
		'resolves current grant state for %s without Better Auth roles',
		async (action) => {
			expect.hasAssertions();

			const ids = testIds();
			const grant = activeOperatorGrant({
				personId: ids.operatorId,
				grantedBy: ids.administratorId,
				grantedAt,
				revision: 3
			});
			const grants = new FakeOperatorGrantRepository([grant]);
			const service = createMembershipAndAccessServiceApi(spiWithOperatorGrants(grants, changedAt));

			await expect(
				service.resolveOperatorAuthority({
					person: authenticatedPerson(ids.operatorId),
					action
				})
			).resolves.toStrictEqual({
				allowed: true,
				reason: 'current_operator_grant',
				action,
				authority: {
					personId: ids.operatorId,
					grantRevision: 3,
					grantedAt
				}
			});
		}
	);

	it('does not append audit facts for duplicate grant or revoke commands', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const grants = new FakeOperatorGrantRepository([
			activeOperatorGrant({
				personId: ids.administratorId,
				grantedBy: ids.administratorId,
				grantedAt,
				revision: 1
			}),
			activeOperatorGrant({
				personId: ids.operatorId,
				grantedBy: ids.administratorId,
				grantedAt,
				revision: 4
			})
		]);
		const service = createMembershipAndAccessServiceApi(spiWithOperatorGrants(grants, changedAt));

		const duplicateGrant = await service.grantOperatorAuthority({
			actor: authenticatedPerson(ids.administratorId),
			personId: ids.operatorId
		});
		expect(duplicateGrant).toMatchObject({ ok: true, outcome: 'already_granted' });
		expect(grants.savedChanges).toHaveLength(0);

		const firstRevocation = await service.revokeOperatorAuthority({
			actor: authenticatedPerson(ids.administratorId),
			personId: ids.operatorId
		});
		expect(firstRevocation).toMatchObject({
			ok: true,
			outcome: 'revoked',
			grant: {
				personId: ids.operatorId,
				status: 'revoked',
				revision: 5,
				revokedBy: ids.administratorId,
				revokedAt: changedAt
			},
			auditFact: {
				eventType: 'operator_authority_revoked',
				personId: ids.operatorId,
				actorPersonId: ids.administratorId,
				occurredAt: changedAt,
				revision: 5
			}
		});
		expect(grants.savedChanges).toHaveLength(1);
		expect(grants.auditFacts).toHaveLength(1);

		const duplicateRevocation = await service.revokeOperatorAuthority({
			actor: authenticatedPerson(ids.administratorId),
			personId: ids.operatorId
		});
		expect(duplicateRevocation).toMatchObject({ ok: true, outcome: 'already_revoked' });
		expect(grants.savedChanges).toHaveLength(1);
		expect(grants.auditFacts).toHaveLength(1);
	});

	it('denies the revoked person on their next authority check', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const grants = new FakeOperatorGrantRepository([
			activeOperatorGrant({
				personId: ids.administratorId,
				grantedBy: ids.administratorId,
				grantedAt,
				revision: 1
			}),
			activeOperatorGrant({
				personId: ids.operatorId,
				grantedBy: ids.administratorId,
				grantedAt,
				revision: 1
			})
		]);
		const service = createMembershipAndAccessServiceApi(spiWithOperatorGrants(grants, changedAt));

		await service.revokeOperatorAuthority({
			actor: authenticatedPerson(ids.administratorId),
			personId: ids.operatorId
		});

		await expect(
			service.resolveOperatorAuthority({
				person: authenticatedPerson(ids.operatorId),
				action: 'override_user_allowance'
			})
		).resolves.toStrictEqual({
			allowed: false,
			reason: 'operator_authority_required',
			denialBehavior: 'conceal_operational_facts',
			action: 'override_user_allowance'
		});
	});

	it('fails closed when the administrative actor is revoked during a grant change', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const administratorGrant = activeOperatorGrant({
			personId: ids.administratorId,
			grantedBy: ids.administratorId,
			grantedAt,
			revision: 1
		});
		const grants = new FakeOperatorGrantRepository([administratorGrant]);
		grants.beforeNextSave = () =>
			grants.replaceGrant({
				...administratorGrant,
				status: 'revoked',
				revokedBy: ids.administratorId,
				revokedAt: changedAt,
				revision: 2
			});
		const service = createMembershipAndAccessServiceApi(spiWithOperatorGrants(grants, changedAt));

		await expect(
			service.grantOperatorAuthority({
				actor: authenticatedPerson(ids.administratorId),
				personId: ids.operatorId
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'operator_authority_required',
			denialBehavior: 'conceal_operational_facts'
		});
		expect(grants.savedChanges).toStrictEqual([]);
		expect(grants.auditFacts).toStrictEqual([]);
	});

	it('converges concurrent duplicate grants without a duplicate audit fact', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const grants = new FakeOperatorGrantRepository([
			activeOperatorGrant({
				personId: ids.administratorId,
				grantedBy: ids.administratorId,
				grantedAt,
				revision: 1
			})
		]);
		const concurrentGrant = activeOperatorGrant({
			personId: ids.operatorId,
			grantedBy: ids.administratorId,
			grantedAt,
			revision: 1
		});
		grants.beforeNextSave = () => grants.replaceGrant(concurrentGrant);
		const service = createMembershipAndAccessServiceApi(spiWithOperatorGrants(grants, changedAt));

		await expect(
			service.grantOperatorAuthority({
				actor: authenticatedPerson(ids.administratorId),
				personId: ids.operatorId
			})
		).resolves.toStrictEqual({
			ok: true,
			outcome: 'already_granted',
			grant: concurrentGrant
		});
		expect(grants.savedChanges).toStrictEqual([]);
		expect(grants.auditFacts).toStrictEqual([]);
	});

	it('regrants revoked authority as a new attributed revision', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const previous = revokeOperatorGrant({
			grant: activeOperatorGrant({
				personId: ids.operatorId,
				grantedBy: ids.administratorId,
				grantedAt,
				revision: 4
			}),
			revokedBy: ids.administratorId,
			revokedAt: '2026-07-18T12:02:00.000Z'
		});
		const grants = new FakeOperatorGrantRepository([
			activeOperatorGrant({
				personId: ids.administratorId,
				grantedBy: ids.administratorId,
				grantedAt,
				revision: 1
			}),
			previous
		]);
		const service = createMembershipAndAccessServiceApi(spiWithOperatorGrants(grants, changedAt));

		const result = await service.grantOperatorAuthority({
			actor: authenticatedPerson(ids.administratorId),
			personId: ids.operatorId
		});

		expect(result).toMatchObject({
			ok: true,
			outcome: 'granted',
			grant: {
				status: 'active',
				personId: ids.operatorId,
				grantedBy: ids.administratorId,
				grantedAt: changedAt,
				revision: 6,
				revokedBy: null,
				revokedAt: null
			},
			auditFact: { eventType: 'operator_authority_granted', revision: 6 }
		});
		expect(grants.auditFacts).toHaveLength(1);
	});

	it('denies unauthenticated and non-operator grant management without writing', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const grants = new FakeOperatorGrantRepository();
		const service = createMembershipAndAccessServiceApi(spiWithOperatorGrants(grants, changedAt));

		for (const actor of [null, authenticatedPerson(ids.memberId)]) {
			const result = await service.grantOperatorAuthority({
				actor,
				personId: ids.operatorId
			});
			expect(result).toStrictEqual({
				ok: false,
				reason: 'operator_authority_required',
				denialBehavior: 'conceal_operational_facts'
			});
		}
		expect(grants.savedChanges).toStrictEqual([]);
		expect(grants.auditFacts).toStrictEqual([]);
	});

	it('keeps campaign membership and operator authority orthogonal in both directions', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const grants = new FakeOperatorGrantRepository([
			activeOperatorGrant({
				personId: ids.operatorId,
				grantedBy: ids.administratorId,
				grantedAt,
				revision: 1
			})
		]);
		const service = createMembershipAndAccessServiceApi({
			...spiWithOperatorGrants(grants, changedAt),
			campaignMemberships: {
				findCampaignMembership: async (query: CampaignMembershipLookup) =>
					query.personId === ids.memberId
						? activeCampaignMembership({
								personId: ids.memberId,
								campaignId: ids.campaignId
							})
						: null
			}
		});

		await expect(
			service.resolveOperatorAuthority({
				person: authenticatedPerson(ids.memberId),
				action: 'inspect_processing_safety'
			})
		).resolves.toMatchObject({ allowed: false, reason: 'operator_authority_required' });
		await expect(
			service.authorizeCampaignMaterialAccess({
				person: authenticatedPerson(ids.memberId),
				material: campaignMaterial({
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					materialType: 'draft_transcript'
				}),
				action: 'read'
			})
		).resolves.toMatchObject({ allowed: true, reason: 'campaign_member' });

		await expect(
			service.resolveOperatorAuthority({
				person: authenticatedPerson(ids.operatorId),
				action: 'inspect_processing_safety'
			})
		).resolves.toMatchObject({ allowed: true, reason: 'current_operator_grant' });
		await expect(
			service.authorizeCampaignMaterialAccess({
				person: authenticatedPerson(ids.operatorId),
				material: campaignMaterial({
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					materialType: 'draft_transcript'
				}),
				action: 'read'
			})
		).resolves.toMatchObject({ allowed: false, reason: 'not_campaign_member' });
	});
});

function spiWithOperatorGrants(
	grants: FakeOperatorGrantRepository,
	now: string
): MembershipAndAccessSpi {
	return {
		campaignMemberships: { findCampaignMembership: async () => null },
		operatorGrants: grants,
		operatorGrantChanges: grants,
		clock: { now: () => now }
	};
}

function testIds() {
	return {
		administratorId: authenticatedPersonId('person-administrator'),
		operatorId: authenticatedPersonId('person-operator'),
		memberId: authenticatedPersonId('person-member'),
		campaignId: campaignId('campaign-m002'),
		sessionId: campaignSessionId('session-operator-isolation')
	};
}
