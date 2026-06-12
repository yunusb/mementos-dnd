import { createSessionProcessingServiceApi } from '$lib/modules/session-processing/core/service';

import {
	FakeLocalCampaignLogGenerationProviderAdapter,
	FakeLocalSessionProcessingStartPort,
	FakeLocalTranscriptionProviderAdapter,
	type FakeLocalSessionProcessingDiagnosticRecord
} from './infra/fake-local-processing';

export interface FakeLocalSessionProcessingRuntime {
	startPort: FakeLocalSessionProcessingStartPort;
	transcription: FakeLocalTranscriptionProviderAdapter;
	campaignLogGeneration: FakeLocalCampaignLogGenerationProviderAdapter;
	diagnosticRecords: FakeLocalSessionProcessingDiagnosticRecord[];
}

export function createFakeLocalSessionProcessingRuntime(): FakeLocalSessionProcessingRuntime {
	const diagnosticRecords: FakeLocalSessionProcessingDiagnosticRecord[] = [];
	const transcription = new FakeLocalTranscriptionProviderAdapter(diagnosticRecords);
	const campaignLogGeneration = new FakeLocalCampaignLogGenerationProviderAdapter(
		diagnosticRecords
	);
	const service = createSessionProcessingServiceApi({
		transcription,
		campaignLogGeneration
	});

	return {
		startPort: new FakeLocalSessionProcessingStartPort(service),
		transcription,
		campaignLogGeneration,
		diagnosticRecords
	};
}

export type {
	FakeLocalSessionProcessingDiagnosticRecord,
	FakeLocalSessionProcessingDiagnosticStep
} from './infra/fake-local-processing';
