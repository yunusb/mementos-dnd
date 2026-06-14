import type { SessionProcessingServiceApi } from '$lib/modules/session-processing/core/api';
import {
	campaignId as processingCampaignId,
	campaignSessionId as processingCampaignSessionId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import type {
	SessionProcessingAbandonmentPort,
	SessionProcessingAbandonmentRequest
} from '$lib/modules/campaign-record/core/spi';

interface SessionProcessingAbandonmentDiagnosticRecord {
	event: 'processing_abandonment';
	campaignId: string;
	sessionId: string;
	jobId: string;
	activeStep: 'transcription' | 'campaign_log_generation';
	abandonedAt: string;
	abandonedBy: string;
	cancellationAttempted: false;
	cancellationResult: 'not_supported';
}

interface SessionProcessingAbandonmentDiagnosticSink {
	push(record: SessionProcessingAbandonmentDiagnosticRecord): unknown;
}

export class SessionProcessingServiceAbandonmentPort implements SessionProcessingAbandonmentPort {
	constructor(
		private readonly sessionProcessing: SessionProcessingServiceApi,
		private readonly diagnostics?: SessionProcessingAbandonmentDiagnosticSink
	) {}

	async abandonActiveSessionProcessing(
		request: SessionProcessingAbandonmentRequest
	): Promise<void> {
		this.diagnostics?.push({
			event: 'processing_abandonment',
			campaignId: String(request.campaignId),
			sessionId: String(request.sessionId),
			jobId: request.jobId,
			activeStep: request.activeStep,
			abandonedAt: request.abandonedAt,
			abandonedBy: String(request.abandonedBy),
			cancellationAttempted: false,
			cancellationResult: 'not_supported'
		});

		await this.sessionProcessing.abandonProcessingJob({
			jobId: processingJobId(request.jobId),
			campaignId: processingCampaignId(String(request.campaignId)),
			sessionId: processingCampaignSessionId(String(request.sessionId)),
			activeStep: request.activeStep,
			abandonedBy: String(request.abandonedBy)
		});
	}
}
