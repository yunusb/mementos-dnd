import type { CampaignRecordServiceApi } from '$lib/modules/campaign-record/core/api';
import type { CampaignRecordAccessDeniedResult } from '$lib/modules/campaign-record/core/results';
import type { CampaignVocabularyHintView } from '$lib/modules/campaign-record/core/views';
import { InvalidCampaignRecordValueError } from '$lib/modules/campaign-record/core/domain/errors';
import { authenticatedPerson } from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignVocabularyHintId
} from '$lib/modules/campaign-record/core/domain/value-objects';

export interface AuthenticatedVocabularyHintCaller {
	personId: string;
}

export type VocabularyHintRemoteFailureCode = 'ACCESS_DENIED' | 'INVALID_INPUT' | 'HINT_NOT_FOUND';

export interface VocabularyHintRemoteAccessDenied {
	ok: false;
	code: 'ACCESS_DENIED';
	accessReason: CampaignRecordAccessDeniedResult['accessReason'];
	denialBehavior: CampaignRecordAccessDeniedResult['denialBehavior'];
}

export interface VocabularyHintRemoteFailure {
	ok: false;
	code: Exclude<VocabularyHintRemoteFailureCode, 'ACCESS_DENIED'>;
}

export type VocabularyHintRemoteFailureResult =
	| VocabularyHintRemoteAccessDenied
	| VocabularyHintRemoteFailure;

export interface RemoteCampaignVocabularyHint {
	hintId: string;
	campaignId: string;
	text: string;
	createdBy: string;
	createdAt: string;
	updatedBy: string;
	updatedAt: string;
}

export type ListCampaignVocabularyHintsRemoteResult =
	| {
			ok: true;
			hints: RemoteCampaignVocabularyHint[];
	  }
	| VocabularyHintRemoteAccessDenied
	| VocabularyHintRemoteFailure;

export type CampaignVocabularyHintMutationRemoteResult =
	| {
			ok: true;
			hint: RemoteCampaignVocabularyHint;
	  }
	| VocabularyHintRemoteFailureResult;

export type RemoveCampaignVocabularyHintRemoteResult =
	| {
			ok: true;
			hintId: string;
	  }
	| VocabularyHintRemoteFailureResult;

export interface CampaignVocabularyHintRemoteHandlers {
	listCampaignVocabularyHints(input: unknown): Promise<ListCampaignVocabularyHintsRemoteResult>;
	addCampaignVocabularyHint(input: unknown): Promise<CampaignVocabularyHintMutationRemoteResult>;
	editCampaignVocabularyHint(input: unknown): Promise<CampaignVocabularyHintMutationRemoteResult>;
	removeCampaignVocabularyHint(input: unknown): Promise<RemoveCampaignVocabularyHintRemoteResult>;
}

export interface CampaignVocabularyHintRemoteHandlerDependencies {
	campaignRecord: CampaignRecordServiceApi;
	getCaller():
		| Promise<AuthenticatedVocabularyHintCaller | null>
		| AuthenticatedVocabularyHintCaller
		| null;
}

export function createCampaignVocabularyHintRemoteHandlers(
	dependencies: CampaignVocabularyHintRemoteHandlerDependencies
): CampaignVocabularyHintRemoteHandlers {
	return {
		listCampaignVocabularyHints: async (input) => {
			const parsed = parseCampaignInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await tryMapInvalidInput(() =>
				dependencies.campaignRecord.listCampaignVocabularyHints({
					person,
					campaignId: campaignId(parsed.campaignId)
				})
			);
			if (result === null) {
				return invalidInput();
			}

			if (!result.ok) {
				return accessDenied(result);
			}

			return {
				ok: true,
				hints: result.hints.map(mapVocabularyHint)
			};
		},
		addCampaignVocabularyHint: async (input) => {
			const parsed = parseTextMutationInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await tryMapInvalidInput(() =>
				dependencies.campaignRecord.addCampaignVocabularyHint({
					person,
					campaignId: campaignId(parsed.campaignId),
					text: parsed.text
				})
			);
			if (result === null) {
				return invalidInput();
			}

			if (!result.ok) {
				return result.reason === 'invalid_hint_text' ? invalidInput() : accessDenied(result);
			}

			return {
				ok: true,
				hint: mapVocabularyHint(result.hint)
			};
		},
		editCampaignVocabularyHint: async (input) => {
			const parsed = parseHintTextMutationInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await tryMapInvalidInput(() =>
				dependencies.campaignRecord.editCampaignVocabularyHint({
					person,
					campaignId: campaignId(parsed.campaignId),
					hintId: campaignVocabularyHintId(parsed.hintId),
					text: parsed.text
				})
			);
			if (result === null) {
				return invalidInput();
			}

			if (!result.ok) {
				return mapMutationFailure(result);
			}

			return {
				ok: true,
				hint: mapVocabularyHint(result.hint)
			};
		},
		removeCampaignVocabularyHint: async (input) => {
			const parsed = parseHintInput(input);
			if (parsed === null) {
				return invalidInput();
			}

			const person = callerToPerson(await dependencies.getCaller());
			const result = await tryMapInvalidInput(() =>
				dependencies.campaignRecord.removeCampaignVocabularyHint({
					person,
					campaignId: campaignId(parsed.campaignId),
					hintId: campaignVocabularyHintId(parsed.hintId)
				})
			);
			if (result === null) {
				return invalidInput();
			}

			if (!result.ok) {
				return mapMutationFailure(result);
			}

			return {
				ok: true,
				hintId: String(result.hintId)
			};
		}
	};
}

async function tryMapInvalidInput<T>(operation: () => Promise<T>): Promise<T | null> {
	try {
		return await operation();
	} catch (error) {
		if (error instanceof InvalidCampaignRecordValueError) {
			return null;
		}

		throw error;
	}
}

function mapMutationFailure(result: {
	reason: 'access_denied' | 'invalid_hint_text' | 'not_found';
	accessReason?: CampaignRecordAccessDeniedResult['accessReason'];
	denialBehavior?: CampaignRecordAccessDeniedResult['denialBehavior'];
}): VocabularyHintRemoteFailureResult {
	switch (result.reason) {
		case 'access_denied':
			return accessDenied(result as CampaignRecordAccessDeniedResult);
		case 'invalid_hint_text':
			return invalidInput();
		case 'not_found':
			return {
				ok: false,
				code: 'HINT_NOT_FOUND'
			};
	}
}

function mapVocabularyHint(hint: CampaignVocabularyHintView): RemoteCampaignVocabularyHint {
	return {
		hintId: String(hint.hintId),
		campaignId: String(hint.campaignId),
		text: hint.text,
		createdBy: String(hint.createdBy),
		createdAt: hint.createdAt,
		updatedBy: String(hint.updatedBy),
		updatedAt: hint.updatedAt
	};
}

function accessDenied(result: CampaignRecordAccessDeniedResult): VocabularyHintRemoteAccessDenied {
	return {
		ok: false,
		code: 'ACCESS_DENIED',
		accessReason: result.accessReason,
		denialBehavior: result.denialBehavior
	};
}

function invalidInput(): VocabularyHintRemoteFailure {
	return {
		ok: false,
		code: 'INVALID_INPUT'
	};
}

function callerToPerson(caller: AuthenticatedVocabularyHintCaller | null) {
	if (caller === null) {
		return null;
	}

	try {
		return authenticatedPerson(authenticatedPersonId(caller.personId));
	} catch (error) {
		if (error instanceof InvalidCampaignRecordValueError) {
			return null;
		}

		throw error;
	}
}

function parseCampaignInput(input: unknown): { campaignId: string } | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const campaignIdValue = nonEmptyString(input.campaignId);
	return campaignIdValue === null ? null : { campaignId: campaignIdValue };
}

function parseHintInput(input: unknown): { campaignId: string; hintId: string } | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const campaign = parseCampaignInput(input);
	const hintIdValue = nonEmptyString(input.hintId);

	return campaign === null || hintIdValue === null ? null : { ...campaign, hintId: hintIdValue };
}

function parseTextMutationInput(input: unknown): { campaignId: string; text: string } | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const campaign = parseCampaignInput(input);
	const text = typeof input.text === 'string' ? input.text : null;

	return campaign === null || text === null ? null : { ...campaign, text };
}

function parseHintTextMutationInput(input: unknown): {
	campaignId: string;
	hintId: string;
	text: string;
} | null {
	if (!isPlainRecord(input)) {
		return null;
	}

	const hint = parseHintInput(input);
	const text = typeof input.text === 'string' ? input.text : null;

	return hint === null || text === null ? null : { ...hint, text };
}

function isPlainRecord(input: unknown): input is Record<string, unknown> {
	return input !== null && typeof input === 'object' && !Array.isArray(input);
}

function nonEmptyString(input: unknown): string | null {
	if (typeof input !== 'string') {
		return null;
	}

	const normalized = input.trim();
	return normalized.length === 0 ? null : normalized;
}
