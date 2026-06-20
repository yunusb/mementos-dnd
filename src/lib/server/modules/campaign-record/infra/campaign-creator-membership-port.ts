import type { CampaignRecordCreatorMembershipPort } from '$lib/modules/campaign-record/core/spi';
import type { MembershipAndAccessServiceApi } from '$lib/modules/membership-and-access/core/api';
import { authenticatedPerson } from '$lib/modules/membership-and-access/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId
} from '$lib/modules/membership-and-access/core/domain/value-objects';

export class MembershipAndAccessCampaignCreatorMembershipPort implements CampaignRecordCreatorMembershipPort {
	constructor(private readonly membershipAndAccess: MembershipAndAccessServiceApi) {}

	async grantCreatorMembership(
		input: Parameters<CampaignRecordCreatorMembershipPort['grantCreatorMembership']>[0]
	): Promise<void> {
		const result = await this.membershipAndAccess.grantCampaignCreatorMembership({
			person: authenticatedPerson(authenticatedPersonId(String(input.personId))),
			campaignId: campaignId(String(input.campaignId))
		});

		if (!result.ok) {
			throw new Error(`Campaign creator membership grant failed: ${result.reason}`);
		}
	}
}
