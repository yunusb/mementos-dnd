import { describe, expect, it } from 'vitest';

import {
	campaignRecordContextName,
	type CampaignRecordServiceApi
} from './campaign-record/core/api';
import { createCampaignRecordServiceApi } from './campaign-record/core/service';
import {
	membershipAndAccessContextName,
	type MembershipAndAccessServiceApi
} from './membership-and-access/core/api';
import { createMembershipAndAccessServiceApi } from './membership-and-access/core/service';

describe('hexagonal module layout', () => {
	it('exposes framework-free service API placeholders for US-001 contexts', () => {
		const campaignRecordApi: CampaignRecordServiceApi = createCampaignRecordServiceApi();
		const membershipAndAccessApi: MembershipAndAccessServiceApi =
			createMembershipAndAccessServiceApi();

		expect(campaignRecordContextName).toBe('campaign-record');
		expect(membershipAndAccessContextName).toBe('membership-and-access');
		expect(campaignRecordApi.openCampaignSession).toBeTypeOf('function');
		expect(campaignRecordApi.listVisibleCampaignSessions).toBeTypeOf('function');
		expect(campaignRecordApi.readLatestPublishedSessionRecord).toBeTypeOf('function');
		expect(membershipAndAccessApi.authorizeCampaignMaterialAccess).toBeTypeOf('function');
		expect(membershipAndAccessApi.filterVisibleCampaignSessions).toBeTypeOf('function');
	});
});
