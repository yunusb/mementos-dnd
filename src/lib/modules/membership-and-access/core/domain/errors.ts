export class MembershipAndAccessDomainError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'MembershipAndAccessDomainError';
	}
}
