export class CampaignRecordDomainError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'CampaignRecordDomainError';
	}
}

export class InvalidCampaignRecordValueError extends CampaignRecordDomainError {
	constructor(readonly fieldName: string) {
		super(`Invalid Campaign Record value: ${fieldName}`);
		this.name = 'InvalidCampaignRecordValueError';
	}
}
