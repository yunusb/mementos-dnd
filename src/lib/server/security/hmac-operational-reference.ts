import { createHmac } from 'node:crypto';

export class HmacOperationalReferenceRedactor {
	constructor(private readonly secret: string) {
		if (secret.trim().length < 32) {
			throw new Error('Operational reference secret must contain at least 32 characters.');
		}
	}

	redact(namespace: string, value: string, prefix: string): string {
		const digest = createHmac('sha256', this.secret)
			.update('mementos.operational-reference.v1')
			.update('\0')
			.update(namespace)
			.update('\0')
			.update(value)
			.digest('base64url')
			.slice(0, 16);
		return `${prefix}_${digest}`;
	}
}
