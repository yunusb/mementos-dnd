import { InvalidSessionProcessingValueError } from '../errors';

type Brand<TName extends string> = string & {
	readonly __brand: TName;
};

export type CampaignId = Brand<'CampaignId'>;
export type CampaignSessionId = Brand<'CampaignSessionId'>;
export type ProcessingJobId = Brand<'ProcessingJobId'>;
export type ProcessingAttemptId = Brand<'ProcessingAttemptId'>;
export type TranscriptDraftReferenceId = Brand<'TranscriptDraftReferenceId'>;
export type CampaignLogDraftReferenceId = Brand<'CampaignLogDraftReferenceId'>;

function nonEmptyIdentifier<TName extends string>(fieldName: string, value: string): Brand<TName> {
	const normalized = value.trim();

	if (normalized.length === 0) {
		throw new InvalidSessionProcessingValueError(fieldName);
	}

	return normalized as Brand<TName>;
}

export function campaignId(value: string): CampaignId {
	return nonEmptyIdentifier('campaignId', value);
}

export function campaignSessionId(value: string): CampaignSessionId {
	return nonEmptyIdentifier('campaignSessionId', value);
}

export function processingJobId(value: string): ProcessingJobId {
	return nonEmptyIdentifier('processingJobId', value);
}

export function processingAttemptId(value: string): ProcessingAttemptId {
	return nonEmptyIdentifier('processingAttemptId', value);
}

export function transcriptDraftReferenceId(value: string): TranscriptDraftReferenceId {
	return nonEmptyIdentifier('transcriptDraftReferenceId', value);
}

export function campaignLogDraftReferenceId(value: string): CampaignLogDraftReferenceId {
	return nonEmptyIdentifier('campaignLogDraftReferenceId', value);
}

export type SessionProcessingValueObject =
	| CampaignId
	| CampaignSessionId
	| ProcessingJobId
	| ProcessingAttemptId
	| TranscriptDraftReferenceId
	| CampaignLogDraftReferenceId;
