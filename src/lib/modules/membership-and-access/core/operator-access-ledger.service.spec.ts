import { describe, expect, it } from 'vitest';

import {
	activeOperatorGrant,
	authenticatedPerson,
	revokeOperatorGrant,
	type OperatorGrant
} from './domain/entities';
import { authenticatedPersonId } from './domain/value-objects';
import { createMembershipAndAccessServiceApi } from './service';
import { denyAllCampaignMembershipReader, type OperatorGrantLedgerReader } from './spi';

const operatorId = authenticatedPersonId('person-operator');
const otherId = authenticatedPersonId('person-other');
const grantedAt = '2026-07-18T16:00:00.000Z';

describe('operator access ledger', () => {
	it('conceals the ledger from callers without current grant-management authority', async () => {
		const ledger = new FakeOperatorGrantLedger();
		const service = createMembershipAndAccessServiceApi({
			campaignMemberships: denyAllCampaignMembershipReader,
			operatorGrantLedger: ledger
		});

		await expect(
			service.inspectOperatorAccessLedger({ person: authenticatedPerson(otherId) })
		).resolves.toStrictEqual({
			ok: false,
			reason: 'operator_authority_required',
			denialBehavior: 'conceal_operational_facts'
		});
		expect(ledger.reads).toBe(0);
	});

	it('returns current grants and attributed history to a current operator', async () => {
		const operatorGrant = activeOperatorGrant({
			personId: operatorId,
			grantedBy: operatorId,
			grantedAt,
			revision: 1
		});
		const otherGrant = revokeOperatorGrant({
			grant: activeOperatorGrant({
				personId: otherId,
				grantedBy: operatorId,
				grantedAt,
				revision: 1
			}),
			revokedBy: operatorId,
			revokedAt: '2026-07-18T16:05:00.000Z'
		});
		const ledger = new FakeOperatorGrantLedger([operatorGrant, otherGrant]);
		const service = createMembershipAndAccessServiceApi({
			campaignMemberships: denyAllCampaignMembershipReader,
			operatorGrants: {
				findOperatorGrant: async ({ personId }) => (personId === operatorId ? operatorGrant : null)
			},
			operatorGrantLedger: ledger
		});

		await expect(
			service.inspectOperatorAccessLedger({ person: authenticatedPerson(operatorId) })
		).resolves.toStrictEqual({
			ok: true,
			grants: [operatorGrant, otherGrant],
			auditFacts: [
				{
					eventType: 'operator_authority_granted',
					personId: otherId,
					actorPersonId: operatorId,
					occurredAt: grantedAt,
					revision: 1
				}
			]
		});
	});
});

class FakeOperatorGrantLedger implements OperatorGrantLedgerReader {
	reads = 0;

	constructor(private readonly grants: readonly OperatorGrant[] = []) {}

	async readOperatorGrantLedger() {
		this.reads += 1;
		return {
			grants: this.grants,
			auditFacts: [
				{
					eventType: 'operator_authority_granted' as const,
					personId: otherId,
					actorPersonId: operatorId,
					occurredAt: grantedAt,
					revision: 1
				}
			]
		};
	}
}
