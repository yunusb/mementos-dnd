import { describe, expect, it } from 'vitest';

import {
	authenticatedPerson,
	type CampaignSessionSummary,
	type CampaignVocabularyHint
} from './domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignVocabularyHintId,
	type CampaignId
} from './domain/value-objects';
import { createCampaignRecordServiceApi } from './service';
import { emptyLatestPublishedSessionRecordReader, emptySessionMaterialReader } from './spi';
import type {
	CampaignRecordAccessDecision,
	CampaignRecordAccessPort,
	CampaignVocabularyHintsAuthorization,
	CampaignVocabularyHintLookup,
	CampaignVocabularyHintRepository,
	ClockPort,
	VisibleCampaignSessionsAuthorization
} from './spi';

class FakeCampaignRecordVocabularyAccessPort implements CampaignRecordAccessPort {
	readonly hintChecks: CampaignVocabularyHintsAuthorization[] = [];

	constructor(
		private readonly decision: CampaignRecordAccessDecision = {
			allowed: true,
			reason: 'campaign_member'
		}
	) {}

	async authorizeSessionRead(): Promise<CampaignRecordAccessDecision> {
		return this.decision;
	}

	async authorizeMaterialRead(): Promise<CampaignRecordAccessDecision> {
		return this.decision;
	}

	async authorizeCampaignVocabularyHints(
		query: CampaignVocabularyHintsAuthorization
	): Promise<CampaignRecordAccessDecision> {
		this.hintChecks.push(query);
		return this.decision;
	}

	async filterVisibleSessions(
		query: VisibleCampaignSessionsAuthorization
	): Promise<{ visibleSessions: CampaignSessionSummary[] }> {
		return this.decision.allowed
			? { visibleSessions: [...query.sessions] }
			: { visibleSessions: [] };
	}
}

class FakeCampaignVocabularyHintRepository implements CampaignVocabularyHintRepository {
	readonly hints = new Map<string, CampaignVocabularyHint>();
	readonly deletedLookups: CampaignVocabularyHintLookup[] = [];

	constructor(initialHints: readonly CampaignVocabularyHint[] = []) {
		for (const hint of initialHints) {
			this.hints.set(String(hint.hintId), hint);
		}
	}

	async listCampaignVocabularyHints(input: { campaignId: CampaignId }) {
		return [...this.hints.values()].filter((hint) => hint.campaignId === input.campaignId);
	}

	async getCampaignVocabularyHint(
		lookup: CampaignVocabularyHintLookup
	): Promise<CampaignVocabularyHint | null> {
		const hint = this.hints.get(String(lookup.hintId));
		return hint?.campaignId === lookup.campaignId ? hint : null;
	}

	async saveCampaignVocabularyHint(hint: CampaignVocabularyHint): Promise<void> {
		this.hints.set(String(hint.hintId), hint);
	}

	async deleteCampaignVocabularyHint(lookup: CampaignVocabularyHintLookup): Promise<void> {
		this.deletedLookups.push(lookup);
		this.hints.delete(String(lookup.hintId));
	}
}

const fixedClock: ClockPort = {
	now: () => '2026-06-08T10:30:00.000Z'
};

describe('Campaign Record vocabulary-hints core', () => {
	it('defaults to deny campaign vocabulary hints when no adapters are wired', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const service = createCampaignRecordServiceApi();

		await expect(
			service.listCampaignVocabularyHints({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	});

	it('returns an empty vocabulary-hints list for an invited table member', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const service = vocabularyHintService({
			ids,
			hints: new FakeCampaignVocabularyHintRepository()
		});

		await expect(
			service.listCampaignVocabularyHints({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId
			})
		).resolves.toStrictEqual({
			ok: true,
			hints: []
		});
	});

	it('lets an invited table member add, edit, and remove a campaign vocabulary hint', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const hints = new FakeCampaignVocabularyHintRepository();
		const access = new FakeCampaignRecordVocabularyAccessPort();
		const service = vocabularyHintService({ ids, hints, access });

		const added = await service.addCampaignVocabularyHint({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			text: 'Strahd von Zarovich'
		});

		expect(added.ok).toBe(true);
		if (!added.ok) {
			return;
		}
		expect(added.hint).toStrictEqual({
			hintId: ids.firstHintId,
			campaignId: ids.campaignId,
			text: 'Strahd von Zarovich',
			createdBy: ids.memberId,
			createdAt: fixedClock.now(),
			updatedBy: ids.memberId,
			updatedAt: fixedClock.now()
		});

		const edited = await service.editCampaignVocabularyHint({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			hintId: ids.firstHintId,
			text: 'Comte Strahd von Zarovich'
		});

		expect(edited.ok).toBe(true);
		if (!edited.ok) {
			return;
		}
		expect(edited.hint).toStrictEqual({
			...added.hint,
			text: 'Comte Strahd von Zarovich',
			updatedBy: ids.memberId,
			updatedAt: fixedClock.now()
		});

		const removed = await service.removeCampaignVocabularyHint({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			hintId: ids.firstHintId
		});

		expect(removed).toStrictEqual({
			ok: true,
			hintId: ids.firstHintId
		});
		await expect(
			service.listCampaignVocabularyHints({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId
			})
		).resolves.toStrictEqual({
			ok: true,
			hints: []
		});
		expect(access.hintChecks.map((check) => check.action)).toStrictEqual([
			'maintain',
			'maintain',
			'maintain',
			'read'
		]);
	});

	it('denies non-members without reading or mutating vocabulary hints', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const hints = new FakeCampaignVocabularyHintRepository([existingHint(ids)]);
		const service = vocabularyHintService({
			ids,
			hints,
			access: new FakeCampaignRecordVocabularyAccessPort({
				allowed: false,
				reason: 'not_campaign_member',
				denialBehavior: 'conceal_resource'
			})
		});

		const result = await service.addCampaignVocabularyHint({
			person: authenticatedPerson(ids.nonMemberId),
			campaignId: ids.campaignId,
			text: 'Barovie'
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		expect([...hints.hints.values()]).toStrictEqual([existingHint(ids)]);
	});

	it('rejects blank vocabulary hints without saving them', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const hints = new FakeCampaignVocabularyHintRepository();
		const service = vocabularyHintService({ ids, hints });

		const result = await service.addCampaignVocabularyHint({
			person: authenticatedPerson(ids.memberId),
			campaignId: ids.campaignId,
			text: '   '
		});

		expect(result).toStrictEqual({
			ok: false,
			reason: 'invalid_hint_text'
		});
		expect(hints.hints.size).toBe(0);
	});

	it('returns not found when editing or removing an unknown vocabulary hint', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const service = vocabularyHintService({
			ids,
			hints: new FakeCampaignVocabularyHintRepository()
		});

		await expect(
			service.editCampaignVocabularyHint({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				hintId: ids.firstHintId,
				text: 'Barovie'
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'not_found'
		});
		await expect(
			service.removeCampaignVocabularyHint({
				person: authenticatedPerson(ids.memberId),
				campaignId: ids.campaignId,
				hintId: ids.firstHintId
			})
		).resolves.toStrictEqual({
			ok: false,
			reason: 'not_found'
		});
	});
});

function vocabularyHintService(input: {
	ids: ReturnType<typeof testIds>;
	hints: FakeCampaignVocabularyHintRepository;
	access?: FakeCampaignRecordVocabularyAccessPort;
}) {
	return createCampaignRecordServiceApi({
		access: input.access ?? new FakeCampaignRecordVocabularyAccessPort(),
		sessionMaterials: emptySessionMaterialReader,
		publishedRecords: emptyLatestPublishedSessionRecordReader,
		vocabularyHints: input.hints,
		clock: fixedClock,
		ids: {
			nextSessionAudioUploadAttemptId: () => {
				throw new Error('Upload IDs are not used by vocabulary-hints core tests');
			},
			nextCampaignVocabularyHintId: () => input.ids.firstHintId
		}
	});
}

function existingHint(ids: ReturnType<typeof testIds>): CampaignVocabularyHint {
	return {
		hintId: ids.firstHintId,
		campaignId: ids.campaignId,
		text: 'Strahd von Zarovich',
		createdBy: ids.memberId,
		createdAt: '2026-06-08T10:00:00.000Z',
		updatedBy: ids.memberId,
		updatedAt: '2026-06-08T10:00:00.000Z'
	};
}

function testIds() {
	return {
		memberId: authenticatedPersonId('person-member'),
		nonMemberId: authenticatedPersonId('person-non-member'),
		campaignId: campaignId('campaign-m001'),
		firstHintId: campaignVocabularyHintId('vocabulary-hint-001')
	};
}
