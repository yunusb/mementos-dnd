import type { CampaignVocabularyHint } from '$lib/modules/campaign-record/core/domain/entities';
import type {
	CampaignVocabularyHintLookup,
	CampaignVocabularyHintRepository,
	CampaignVocabularyHintsLookup
} from '$lib/modules/campaign-record/core/spi';

export class FakeCampaignVocabularyHintRepository implements CampaignVocabularyHintRepository {
	private readonly hints = new Map<string, CampaignVocabularyHint>();

	constructor(initialHints: readonly CampaignVocabularyHint[] = []) {
		for (const hint of initialHints) {
			this.hints.set(hintKey(hint), cloneHint(hint));
		}
	}

	async listCampaignVocabularyHints(
		lookup: CampaignVocabularyHintsLookup
	): Promise<CampaignVocabularyHint[]> {
		return [...this.hints.values()]
			.filter((hint) => hint.campaignId === lookup.campaignId)
			.toSorted(compareHints)
			.map(cloneHint);
	}

	async getCampaignVocabularyHint(
		lookup: CampaignVocabularyHintLookup
	): Promise<CampaignVocabularyHint | null> {
		const hint = this.hints.get(hintKey(lookup));

		return hint === undefined ? null : cloneHint(hint);
	}

	async saveCampaignVocabularyHint(hint: CampaignVocabularyHint): Promise<void> {
		this.hints.set(hintKey(hint), cloneHint(hint));
	}

	async deleteCampaignVocabularyHint(lookup: CampaignVocabularyHintLookup): Promise<void> {
		this.hints.delete(hintKey(lookup));
	}
}

function hintKey(input: CampaignVocabularyHint | CampaignVocabularyHintLookup): string {
	return `${String(input.campaignId)}:${String(input.hintId)}`;
}

function compareHints(left: CampaignVocabularyHint, right: CampaignVocabularyHint): number {
	const createdAtComparison = left.createdAt.localeCompare(right.createdAt);

	return createdAtComparison === 0
		? String(left.hintId).localeCompare(String(right.hintId))
		: createdAtComparison;
}

function cloneHint(hint: CampaignVocabularyHint): CampaignVocabularyHint {
	return { ...hint };
}
