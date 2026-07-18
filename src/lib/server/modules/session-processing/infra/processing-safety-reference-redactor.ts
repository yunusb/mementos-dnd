import { createHmac } from 'node:crypto';

import type { ProcessingSafetyReferenceRedactorPort } from '$lib/modules/session-processing/core/processing-safety.spi';

export class HmacProcessingSafetyReferenceRedactor implements ProcessingSafetyReferenceRedactorPort {
	constructor(private readonly secret: string) {
		if (secret.trim().length < 32) {
			throw new Error('Processing safety reference secret must contain at least 32 characters.');
		}
	}

	redact(kind: 'person' | 'job' | 'attempt', value: string): string {
		const digest = createHmac('sha256', this.secret)
			.update('mementos.processing-safety.v1')
			.update('\0')
			.update(kind)
			.update('\0')
			.update(value)
			.digest('base64url')
			.slice(0, 16);
		return `${kind === 'person' ? 'usr' : kind === 'job' ? 'job' : 'att'}_${digest}`;
	}
}
