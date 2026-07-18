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

export class InvalidOperatorGrantValueError extends MembershipAndAccessDomainError {
	constructor(fieldName: 'revision' | 'grantedAt' | 'revokedAt') {
		super(`Operator Grant ${fieldName} is invalid`);
		this.name = 'InvalidOperatorGrantValueError';
	}
}
