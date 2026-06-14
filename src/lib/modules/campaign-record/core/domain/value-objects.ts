import { InvalidCampaignRecordValueError } from './errors';

type Brand<TName extends string, TValue extends string | number = string> = TValue & {
	readonly __brand: TName;
};

export type AuthenticatedPersonId = Brand<'AuthenticatedPersonId'>;
export type CampaignId = Brand<'CampaignId'>;
export type CampaignSessionId = Brand<'CampaignSessionId'>;
export type SessionAudioUploadAttemptId = Brand<'SessionAudioUploadAttemptId'>;
export type CampaignVocabularyHintId = Brand<'CampaignVocabularyHintId'>;
export type CampaignLogDraftRevisionId = Brand<'CampaignLogDraftRevisionId'>;
export type PublishedSessionRecordId = Brand<'PublishedSessionRecordId'>;
export type CampaignRecordVersionNumber = Brand<'CampaignRecordVersionNumber', number>;

function nonEmptyIdentifier<TName extends string>(fieldName: string, value: string): Brand<TName> {
	const normalized = value.trim();

	if (normalized.length === 0) {
		throw new InvalidCampaignRecordValueError(fieldName);
	}

	return normalized as Brand<TName>;
}

export function authenticatedPersonId(value: string): AuthenticatedPersonId {
	return nonEmptyIdentifier('authenticatedPersonId', value);
}

export function campaignId(value: string): CampaignId {
	return nonEmptyIdentifier('campaignId', value);
}

export function campaignSessionId(value: string): CampaignSessionId {
	return nonEmptyIdentifier('campaignSessionId', value);
}

export function sessionAudioUploadAttemptId(value: string): SessionAudioUploadAttemptId {
	return nonEmptyIdentifier('sessionAudioUploadAttemptId', value);
}

export function campaignVocabularyHintId(value: string): CampaignVocabularyHintId {
	return nonEmptyIdentifier('campaignVocabularyHintId', value);
}

export function campaignLogDraftRevisionId(value: string): CampaignLogDraftRevisionId {
	return nonEmptyIdentifier('campaignLogDraftRevisionId', value);
}

export function publishedSessionRecordId(value: string): PublishedSessionRecordId {
	return nonEmptyIdentifier('publishedSessionRecordId', value);
}

export function campaignRecordVersionNumber(value: number): CampaignRecordVersionNumber {
	if (!Number.isInteger(value) || value < 1) {
		throw new InvalidCampaignRecordValueError('campaignRecordVersionNumber');
	}

	return value as CampaignRecordVersionNumber;
}

export type CampaignRecordValueObject =
	| AuthenticatedPersonId
	| CampaignId
	| CampaignSessionId
	| SessionAudioUploadAttemptId
	| CampaignVocabularyHintId
	| CampaignLogDraftRevisionId
	| PublishedSessionRecordId
	| CampaignRecordVersionNumber;
