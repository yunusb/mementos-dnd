import type { MembershipAndAccessServiceApi } from '$lib/modules/membership-and-access/core/api';
import { createMembershipAndAccessServiceApi } from '$lib/modules/membership-and-access/core/service';
import {
	authenticatedPersonId,
	campaignId
} from '$lib/modules/membership-and-access/core/domain/value-objects';

import { FakeCampaignMembershipReader } from './infra/fake-membership-reader';

export function createFakeUs001MembershipAndAccessServiceApi(): MembershipAndAccessServiceApi {
	const campaignMemberships = new FakeCampaignMembershipReader([
		{
			personId: authenticatedPersonId('person-member'),
			campaignId: campaignId('campaign-m001'),
			status: 'active'
		},
		{
			personId: authenticatedPersonId('person-guardrail'),
			campaignId: campaignId('campaign-m001'),
			status: 'active'
		},
		{
			personId: authenticatedPersonId('person-cancel'),
			campaignId: campaignId('campaign-m001'),
			status: 'active'
		},
		{
			personId: authenticatedPersonId('person-mvp-e2e'),
			campaignId: campaignId('campaign-m001'),
			status: 'active'
		},
		{
			personId: authenticatedPersonId('person-retry-transcription'),
			campaignId: campaignId('campaign-m001'),
			status: 'active'
		},
		{
			personId: authenticatedPersonId('person-retry-campaign-log'),
			campaignId: campaignId('campaign-m001'),
			status: 'active'
		}
	]);

	return createMembershipAndAccessServiceApi({
		campaignMemberships,
		campaignMembershipWrites: campaignMemberships
	});
}

export function getMembershipAndAccessServiceApi(): MembershipAndAccessServiceApi {
	return createFakeUs001MembershipAndAccessServiceApi();
}

export function createMembershipAndAccessWiring() {
	return {
		membershipAndAccess: getMembershipAndAccessServiceApi()
	};
}
