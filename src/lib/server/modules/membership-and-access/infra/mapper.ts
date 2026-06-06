import {
	activeCampaignMembership,
	type CampaignMembership
} from '$lib/modules/membership-and-access/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId
} from '$lib/modules/membership-and-access/core/domain/value-objects';

import type { MembershipCampaignMembershipRecord } from './schema';

export function membershipRecordToDomain(
	record: MembershipCampaignMembershipRecord
): CampaignMembership {
	return activeCampaignMembership({
		personId: authenticatedPersonId(record.personId),
		campaignId: campaignId(record.campaignId)
	});
}
