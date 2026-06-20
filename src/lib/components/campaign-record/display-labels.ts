export function campaignDisplayName(campaignId: string): string {
	const cleaned = campaignId
		.trim()
		.replace(/^campaign[-_]?/i, '')
		.replace(/[-_]+/g, ' ')
		.trim();

	if (cleaned.length === 0) {
		return 'Campaign';
	}

	return `Campaign ${cleaned
		.split(/\s+/)
		.map((part) => (/^m\d+$/i.test(part) ? part.toUpperCase() : toTitleCase(part)))
		.join(' ')}`;
}

function toTitleCase(value: string): string {
	return value.length === 0 ? value : `${value[0].toUpperCase()}${value.slice(1)}`;
}
