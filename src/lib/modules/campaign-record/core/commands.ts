import type { CampaignRecordUploadActor, SessionAudioFileCandidate } from './domain/entities';
import type {
	CampaignId,
	CampaignSessionId,
	SessionAudioUploadAttemptId
} from './domain/value-objects';
import type { CompletedUploadPart } from './spi';

export interface InitiateSessionAudioUploadCommand {
	actor: CampaignRecordUploadActor;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	file: SessionAudioFileCandidate;
}

export interface CompleteSessionAudioUploadCommand {
	actor: CampaignRecordUploadActor;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	uploadAttemptId: SessionAudioUploadAttemptId;
	completedParts: readonly CompletedUploadPart[];
}

export interface AbortSessionAudioUploadCommand {
	actor: CampaignRecordUploadActor;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	uploadAttemptId: SessionAudioUploadAttemptId;
}

export type CampaignRecordCommand =
	| InitiateSessionAudioUploadCommand
	| CompleteSessionAudioUploadCommand
	| AbortSessionAudioUploadCommand;
