import type { MembershipAndAccessServiceApi } from '$lib/modules/membership-and-access/core/api';
import type { CampaignRecordServiceApi } from '$lib/modules/campaign-record/core/api';
import { createCampaignRecordServiceApi } from '$lib/modules/campaign-record/core/service';
import type { CampaignRecordObservabilityPort } from '$lib/modules/campaign-record/core/spi';
import { createFakeUs001MembershipAndAccessServiceApi } from '$lib/server/modules/membership-and-access/wiring';

import { FakeCampaignSessionMaterialRepository } from './infra/fake-session-material-repository';
import { MembershipAndAccessCampaignRecordAccessPort } from './infra/membership-access-port';

export interface FakeUs001CampaignRecordServiceOptions {
	membershipAndAccess?: MembershipAndAccessServiceApi;
	observability?: CampaignRecordObservabilityPort;
}

export function createFakeUs001CampaignRecordServiceApi(
	options: FakeUs001CampaignRecordServiceOptions = {}
): CampaignRecordServiceApi {
	const membershipAndAccess =
		options.membershipAndAccess ?? createFakeUs001MembershipAndAccessServiceApi();
	const materials = FakeCampaignSessionMaterialRepository.withSeededSession({
		campaignId: 'campaign-m001',
		sessionId: 'session-001',
		title: 'Session 1'
	});

	return createCampaignRecordServiceApi({
		access: new MembershipAndAccessCampaignRecordAccessPort(membershipAndAccess),
		sessionMaterials: materials,
		publishedRecords: materials,
		observability: options.observability
	});
}

export function getCampaignRecordServiceApi(): CampaignRecordServiceApi {
	return createFakeUs001CampaignRecordServiceApi();
}

export function createCampaignRecordWiring() {
	return {
		campaignRecord: getCampaignRecordServiceApi()
	};
}
