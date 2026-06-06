export class CampaignRecordDomainError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'CampaignRecordDomainError';
	}
}
