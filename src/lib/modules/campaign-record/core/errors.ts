export class CampaignRecordApplicationError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'CampaignRecordApplicationError';
	}
}
