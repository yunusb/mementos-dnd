import type { ProcessingSafetyReferenceRedactorPort } from '$lib/modules/session-processing/core/processing-safety.spi';
import { HmacOperationalReferenceRedactor } from '$lib/server/security/hmac-operational-reference';

export class HmacProcessingSafetyReferenceRedactor implements ProcessingSafetyReferenceRedactorPort {
	private readonly redactor: HmacOperationalReferenceRedactor;

	constructor(secret: string) {
		this.redactor = new HmacOperationalReferenceRedactor(secret);
	}

	redact(kind: 'person' | 'job' | 'attempt', value: string): string {
		return this.redactor.redact(
			kind,
			value,
			kind === 'person' ? 'usr' : kind === 'job' ? 'job' : 'att'
		);
	}
}
