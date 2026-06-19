import {
	draftCampaignLogMaterial,
	draftTranscriptMaterial
} from '$lib/modules/campaign-record/core/domain/entities';
import {
	campaignId as recordCampaignId,
	campaignSessionId as recordCampaignSessionId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import type {
	DraftCampaignLogMaterialWriter,
	DraftTranscriptMaterialWriter
} from '$lib/modules/campaign-record/core/spi';
import type {
	CampaignLogGenerationProviderPort,
	CampaignLogGenerationProviderRequest,
	TranscriptionProviderPort,
	TranscriptionProviderRequest
} from '$lib/modules/session-processing/core/spi';
import type {
	DraftCampaignLogOutcome,
	DraftTranscriptOutcome
} from '$lib/modules/session-processing/core/domain/entities';

export interface DraftTranscriptMaterialStorageProviderOptions {
	delegate: TranscriptionProviderPort;
	draftTranscripts: DraftTranscriptMaterialWriter;
}

export class DraftTranscriptMaterialStorageProvider implements TranscriptionProviderPort {
	constructor(private readonly options: DraftTranscriptMaterialStorageProviderOptions) {}

	async startTranscription(request: TranscriptionProviderRequest): Promise<DraftTranscriptOutcome> {
		const outcome = await this.options.delegate.startTranscription(request);
		const material = draftTranscriptMaterial({
			language: outcome.language,
			sourceRawAudioReferenceId: outcome.sourceRawAudioReferenceId,
			updatedAt: outcome.producedAt,
			segments: outcome.segments.map((segment) => ({
				text: segment.text,
				startOffsetSeconds: segment.startOffsetSeconds,
				endOffsetSeconds: segment.endOffsetSeconds,
				speakerLabel:
					segment.speakerLabel === undefined
						? undefined
						: {
								kind: segment.speakerLabel.kind,
								label: segment.speakerLabel.label
							}
			}))
		});

		await this.options.draftTranscripts.saveDraftTranscriptMaterial({
			campaignId: recordCampaignId(String(outcome.campaignId)),
			sessionId: recordCampaignSessionId(String(outcome.sessionId)),
			transcript: material.transcript
		});

		return outcome;
	}
}

export interface DraftCampaignLogMaterialStorageProviderOptions {
	delegate: CampaignLogGenerationProviderPort;
	draftCampaignLogs: DraftCampaignLogMaterialWriter;
}

export class DraftCampaignLogMaterialStorageProvider implements CampaignLogGenerationProviderPort {
	constructor(private readonly options: DraftCampaignLogMaterialStorageProviderOptions) {}

	async generateCampaignLog(
		request: CampaignLogGenerationProviderRequest
	): Promise<DraftCampaignLogOutcome> {
		const outcome = await this.options.delegate.generateCampaignLog(request);
		const material = draftCampaignLogMaterial({
			schemaVersion: outcome.schemaVersion,
			language: outcome.language,
			updatedAt: outcome.producedAt,
			sourceTranscriptReferenceId: String(outcome.sourceTranscriptReferenceId),
			sections: outcome.sections,
			uncertainties: outcome.uncertainties
		});

		await this.options.draftCampaignLogs.saveDraftCampaignLogMaterial({
			campaignId: recordCampaignId(String(outcome.campaignId)),
			sessionId: recordCampaignSessionId(String(outcome.sessionId)),
			campaignLog: material.campaignLog
		});

		return outcome;
	}
}
