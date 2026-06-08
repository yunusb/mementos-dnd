import { describe, expect, it } from 'vitest';

import {
	activeCampaignMembership,
	authenticatedPerson,
	campaignMaterial,
	campaignMaterialTypes,
	campaignScopedMaterial,
	campaignScopedMaterialTypes,
	campaignSession,
	type CampaignMembership
} from './domain/entities';
import { authenticatedPersonId, campaignId, campaignSessionId } from './domain/value-objects';
import { InvalidMembershipAndAccessValueError } from './domain/errors';
import { createMembershipAndAccessServiceApi } from './service';
import type { CampaignMembershipLookup, CampaignMembershipReader } from './spi';

class FakeCampaignMembershipReader implements CampaignMembershipReader {
	constructor(private readonly memberships: readonly CampaignMembership[] = []) {}

	async findCampaignMembership(
		query: CampaignMembershipLookup
	): Promise<CampaignMembership | null> {
		return (
			this.memberships.find(
				(membership) =>
					membership.personId === query.personId && membership.campaignId === query.campaignId
			) ?? null
		);
	}
}

describe('Membership and Access authorization core', () => {
	it.each(campaignScopedMaterialTypes)(
		'allows an invited table member to maintain campaign-scoped %s',
		async (materialType) => {
			expect.hasAssertions();

			const ids = testIds();
			const person = authenticatedPerson(ids.memberId);
			const service = createMembershipAndAccessServiceApi({
				campaignMemberships: new FakeCampaignMembershipReader([
					activeCampaignMembership({ personId: ids.memberId, campaignId: ids.campaignId })
				])
			});

			const decision = await service.authorizeCampaignScopedMaterialAccess({
				person,
				material: campaignScopedMaterial({
					campaignId: ids.campaignId,
					materialType
				}),
				action: 'maintain'
			});

			expect(decision).toMatchObject({
				allowed: true,
				reason: 'campaign_member',
				action: 'maintain',
				material: { campaignId: ids.campaignId, materialType }
			});
		}
	);

	it('denies non-member campaign-scoped material access', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const service = createMembershipAndAccessServiceApi({
			campaignMemberships: new FakeCampaignMembershipReader([
				activeCampaignMembership({ personId: ids.memberId, campaignId: ids.campaignId })
			])
		});

		const decision = await service.authorizeCampaignScopedMaterialAccess({
			person: authenticatedPerson(ids.nonMemberId),
			material: campaignScopedMaterial({
				campaignId: ids.campaignId,
				materialType: 'vocabulary_hints'
			}),
			action: 'read'
		});

		expect(decision).toMatchObject({
			allowed: false,
			reason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
	});

	it.each(campaignMaterialTypes)(
		'allows an invited table member to read %s',
		async (materialType) => {
			expect.hasAssertions();

			const ids = testIds();
			const person = authenticatedPerson(ids.memberId);
			const service = createMembershipAndAccessServiceApi({
				campaignMemberships: new FakeCampaignMembershipReader([
					activeCampaignMembership({ personId: ids.memberId, campaignId: ids.campaignId })
				])
			});

			const decision = await service.authorizeCampaignMaterialAccess({
				person,
				material: campaignMaterial({
					campaignId: ids.campaignId,
					sessionId: ids.sessionId,
					materialType
				}),
				action: 'read'
			});

			expect(decision).toMatchObject({
				allowed: true,
				reason: 'campaign_member',
				action: 'read',
				material: { campaignId: ids.campaignId, sessionId: ids.sessionId, materialType }
			});
		}
	);

	it('denies a non-member without exposing the requested material', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const service = createMembershipAndAccessServiceApi({
			campaignMemberships: new FakeCampaignMembershipReader([
				activeCampaignMembership({ personId: ids.memberId, campaignId: ids.campaignId })
			])
		});

		const decision = await service.authorizeCampaignMaterialAccess({
			person: authenticatedPerson(ids.nonMemberId),
			material: campaignMaterial({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				materialType: 'draft_campaign_log'
			}),
			action: 'read'
		});

		expect(decision).toMatchObject({
			allowed: false,
			reason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
	});

	it('denies access when no campaign membership is known', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const service = createMembershipAndAccessServiceApi({
			campaignMemberships: new FakeCampaignMembershipReader()
		});

		const decision = await service.authorizeCampaignMaterialAccess({
			person: authenticatedPerson(ids.memberId),
			material: campaignMaterial({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				materialType: 'published_session_record'
			}),
			action: 'read'
		});

		expect(decision).toMatchObject({
			allowed: false,
			reason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
	});

	it('defaults to deny-all when no membership SPI is provided', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const service = createMembershipAndAccessServiceApi();

		const decision = await service.authorizeCampaignMaterialAccess({
			person: authenticatedPerson(ids.memberId),
			material: campaignMaterial({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				materialType: 'raw_audio'
			}),
			action: 'read'
		});

		expect(decision).toMatchObject({
			allowed: false,
			reason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
	});

	it('denies unauthenticated access without calling the membership reader', async () => {
		expect.hasAssertions();

		const ids = testIds();
		let lookupCount = 0;
		const service = createMembershipAndAccessServiceApi({
			campaignMemberships: {
				findCampaignMembership: async () => {
					lookupCount += 1;
					return activeCampaignMembership({ personId: ids.memberId, campaignId: ids.campaignId });
				}
			}
		});

		const decision = await service.authorizeCampaignMaterialAccess({
			person: null,
			material: campaignMaterial({
				campaignId: ids.campaignId,
				sessionId: ids.sessionId,
				materialType: 'raw_audio'
			}),
			action: 'read'
		});

		expect(decision).toMatchObject({
			allowed: false,
			reason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
		expect(lookupCount).toBe(0);
	});

	it('rejects missing identity subjects before they can become authenticated people', () => {
		expect.hasAssertions();

		expect(() => authenticatedPersonId('   ')).toThrow(InvalidMembershipAndAccessValueError);
	});

	it('filters visible campaign sessions through campaign membership', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const otherCampaignId = campaignId('campaign-other');
		const visibleSession = campaignSession({
			campaignId: ids.campaignId,
			sessionId: campaignSessionId('session-visible')
		});
		const hiddenSession = campaignSession({
			campaignId: otherCampaignId,
			sessionId: campaignSessionId('session-hidden')
		});
		const service = createMembershipAndAccessServiceApi({
			campaignMemberships: new FakeCampaignMembershipReader([
				activeCampaignMembership({ personId: ids.memberId, campaignId: ids.campaignId })
			])
		});

		const result = await service.filterVisibleCampaignSessions({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			sessions: [visibleSession, hiddenSession]
		});

		expect(result.visibleSessions).toStrictEqual([visibleSession]);
	});

	it('returns no visible sessions for non-members', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const service = createMembershipAndAccessServiceApi({
			campaignMemberships: new FakeCampaignMembershipReader()
		});

		const result = await service.filterVisibleCampaignSessions({
			person: authenticatedPerson(ids.nonMemberId),
			campaignId: ids.campaignId,
			sessions: [
				campaignSession({
					campaignId: ids.campaignId,
					sessionId: ids.sessionId
				})
			]
		});

		expect(result.visibleSessions).toStrictEqual([]);
	});
});

function testIds() {
	return {
		memberId: authenticatedPersonId('person-member'),
		nonMemberId: authenticatedPersonId('person-non-member'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001')
	};
}
