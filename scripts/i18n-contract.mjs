import { readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

function hasMessageContent(value) {
	if (typeof value === 'string') return value.trim().length > 0;
	if (Array.isArray(value)) return value.length > 0 && value.every(hasMessageContent);
	if (value && typeof value === 'object') {
		const entries = Object.values(value);
		return entries.length > 0 && entries.every(hasMessageContent);
	}
	return false;
}

function messageInputs(value, inputs = new Set()) {
	if (typeof value === 'string') {
		for (const match of value.matchAll(/\{([A-Za-z_][A-Za-z0-9_]*)\b/g)) inputs.add(match[1]);
		for (const match of value.matchAll(/\binput\s+([A-Za-z_][A-Za-z0-9_]*)\b/g))
			inputs.add(match[1]);
	} else if (Array.isArray(value)) {
		for (const item of value) messageInputs(item, inputs);
	} else if (value && typeof value === 'object') {
		for (const item of Object.values(value)) messageInputs(item, inputs);
	}
	return [...inputs].sort();
}

export function validateCatalogContract(catalogs) {
	const french = catalogs?.fr ?? {};
	const english = catalogs?.en ?? {};
	const frenchKeys = new Set(Object.keys(french));
	const englishKeys = new Set(Object.keys(english));
	const allKeys = [...new Set([...frenchKeys, ...englishKeys])].sort();
	const issues = [];

	for (const key of allKeys) {
		if (
			(frenchKeys.has(key) && !hasMessageContent(french[key])) ||
			(englishKeys.has(key) && !hasMessageContent(english[key]))
		) {
			issues.push({ rule: 'empty-message', key });
		}
	}

	for (const key of allKeys) {
		if (!frenchKeys.has(key) || !englishKeys.has(key)) {
			issues.push({ rule: 'missing-message', key });
		}
	}

	for (const key of allKeys) {
		if (!frenchKeys.has(key) || !englishKeys.has(key)) continue;
		const frenchInputs = messageInputs(french[key]);
		const englishInputs = messageInputs(english[key]);
		if (JSON.stringify(frenchInputs) !== JSON.stringify(englishInputs)) {
			issues.push({
				rule: 'incompatible-inputs',
				key,
				detail: `fr=[${frenchInputs.join(', ')}], en=[${englishInputs.join(', ')}]`
			});
		}
	}

	for (const key of allKeys) {
		if (!/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/.test(key)) {
			issues.push({ rule: 'invalid-key', key });
		}
	}

	return issues;
}

export function enforceCatalogContract(issues) {
	if (issues.length === 0) return;
	throw new Error(
		`Interface catalog contract failed:\n${issues
			.map(({ rule, key, detail }) => `- ${rule}: ${key}${detail ? ` (${detail})` : ''}`)
			.join('\n')}`
	);
}

async function run() {
	const root = process.cwd();
	const [fr, en] = await Promise.all(
		['fr', 'en'].map(async (locale) =>
			JSON.parse(await readFile(path.join(root, 'messages', `${locale}.json`), 'utf8'))
		)
	);
	const issues = validateCatalogContract({ fr, en });
	enforceCatalogContract(issues);
	console.log(
		`Interface catalog contract passed with ${Object.keys(fr).length} compatible messages.`
	);
}

const isDirectRun =
	process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isDirectRun) {
	run().catch((error) => {
		console.error(error);
		process.exitCode = 1;
	});
}
