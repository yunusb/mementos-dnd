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
import {
	sessionProcessingContextName,
	type SessionProcessingServiceApi
} from './session-processing/core/api';
import { createSessionProcessingServiceApi } from './session-processing/core/service';

describe('hexagonal module layout', () => {
	it('exposes framework-free service APIs for current contexts', () => {
		const campaignRecordApi: CampaignRecordServiceApi = createCampaignRecordServiceApi();
		const membershipAndAccessApi: MembershipAndAccessServiceApi =
			createMembershipAndAccessServiceApi();
		const sessionProcessingApi: SessionProcessingServiceApi = createSessionProcessingServiceApi();

		expect(campaignRecordContextName).toBe('campaign-record');
		expect(membershipAndAccessContextName).toBe('membership-and-access');
		expect(sessionProcessingContextName).toBe('session-processing');
		expect(campaignRecordApi.openCampaignSession).toBeTypeOf('function');
		expect(campaignRecordApi.listVisibleCampaignSessions).toBeTypeOf('function');
		expect(campaignRecordApi.readLatestPublishedSessionRecord).toBeTypeOf('function');
		expect(membershipAndAccessApi.authorizeCampaignMaterialAccess).toBeTypeOf('function');
		expect(membershipAndAccessApi.filterVisibleCampaignSessions).toBeTypeOf('function');
		expect(sessionProcessingApi.runTranscriptionStep).toBeTypeOf('function');
		expect(sessionProcessingApi.runCampaignLogGenerationStep).toBeTypeOf('function');
		expect(sessionProcessingApi.retryProcessingStep).toBeTypeOf('function');
	});
});
