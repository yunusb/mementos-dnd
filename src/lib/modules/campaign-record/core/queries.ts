import type { AuthenticatedPerson } from './domain/entities';
import type {
	CampaignId,
	CampaignSessionId,
	SessionAudioUploadAttemptId
} from './domain/value-objects';

export interface OpenCampaignSessionQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface ListVisibleCampaignsQuery {
	person: AuthenticatedPerson | null;
}

export interface ListVisibleCampaignSessionsQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
}

export interface ReadLatestPublishedSessionRecordQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface ReadSessionAudioUploadStateQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	uploadAttemptId: SessionAudioUploadAttemptId;
}

export interface InspectSessionAudioUploadAvailabilityQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	estimatedAudioSeconds: number | null;
}

export interface SearchDraftTranscriptQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
	term: string;
}

export interface ReadLatestCampaignLogDraftRevisionQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface ReadSessionPublicationReadinessQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface ReadSessionCorrectedPublicationReadinessQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface ReadSessionRecordVersionHistoryQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface ReadSessionCorrectionDraftReadinessQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface ReadUnpublishedSessionDeletionReadinessQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
	sessionId: CampaignSessionId;
}

export interface ListCampaignVocabularyHintsQuery {
	person: AuthenticatedPerson | null;
	campaignId: CampaignId;
}

export type CampaignRecordQuery =
	| OpenCampaignSessionQuery
	| ListVisibleCampaignsQuery
	| ListVisibleCampaignSessionsQuery
	| ReadLatestPublishedSessionRecordQuery
	| ReadSessionAudioUploadStateQuery
	| InspectSessionAudioUploadAvailabilityQuery
	| SearchDraftTranscriptQuery
	| ReadLatestCampaignLogDraftRevisionQuery
	| ReadSessionPublicationReadinessQuery
	| ReadSessionCorrectedPublicationReadinessQuery
	| ReadSessionRecordVersionHistoryQuery
	| ReadSessionCorrectionDraftReadinessQuery
	| ReadUnpublishedSessionDeletionReadinessQuery
	| ListCampaignVocabularyHintsQuery;
