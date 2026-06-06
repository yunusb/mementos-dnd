export class MembershipAndAccessApplicationError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'MembershipAndAccessApplicationError';
	}
}
