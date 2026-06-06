import { InvalidMembershipAndAccessValueError } from './errors';

type Brand<TName extends string> = string & { readonly __brand: TName };

export type AuthenticatedPersonId = Brand<'AuthenticatedPersonId'>;
export type CampaignId = Brand<'CampaignId'>;
export type CampaignSessionId = Brand<'CampaignSessionId'>;

function nonEmptyIdentifier<TName extends string>(fieldName: string, value: string): Brand<TName> {
	const normalized = value.trim();

	if (normalized.length === 0) {
		throw new InvalidMembershipAndAccessValueError(fieldName);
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

export type MembershipAndAccessValueObject = AuthenticatedPersonId | CampaignId | CampaignSessionId;
