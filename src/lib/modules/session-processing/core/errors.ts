export class InvalidSessionProcessingValueError extends Error {
	constructor(fieldName: string) {
		super(`Invalid Session Processing value: ${fieldName}`);
		this.name = 'InvalidSessionProcessingValueError';
	}
}
