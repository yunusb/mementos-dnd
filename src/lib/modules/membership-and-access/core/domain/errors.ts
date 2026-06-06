export class MembershipAndAccessDomainError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'MembershipAndAccessDomainError';
	}
}

export class InvalidMembershipAndAccessValueError extends MembershipAndAccessDomainError {
	constructor(fieldName: string) {
		super(`${fieldName} must be a non-empty string`);
		this.name = 'InvalidMembershipAndAccessValueError';
	}
}
