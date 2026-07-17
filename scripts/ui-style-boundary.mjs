import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const analyzedExtensions = new Set(['.css', '.js', '.svelte', '.ts']);
const deprecatedTokenAliases = new Set([
	'--campaign-archive-canvas',
	'--campaign-archive-surface',
	'--campaign-archive-line',
	'--campaign-archive-ink',
	'--campaign-field',
	'--campaign-field-soft',
	'--campaign-rune',
	'--campaign-rune-soft',
	'--campaign-paper',
	'--campaign-paper-line',
	'--campaign-danger-soft',
	'--campaign-official-border',
	'--campaign-official-bg',
	'--campaign-official-fg',
	'--campaign-draft-border',
	'--campaign-draft-bg',
	'--campaign-draft-fg',
	'--campaign-processing-border',
	'--campaign-processing-bg',
	'--campaign-processing-fg',
	'--campaign-supporting-border',
	'--campaign-supporting-bg',
	'--campaign-supporting-fg',
	'--campaign-blocked-border',
	'--campaign-blocked-bg',
	'--campaign-blocked-fg'
]);

function isUiImplementationFile(filePath) {
	if (/\.(?:spec|test)\.[jt]s$/.test(filePath)) {
		return false;
	}
	if (filePath.endsWith('.svelte') || filePath.endsWith('.css')) {
		return true;
	}
	return (
		/\.[jt]s$/.test(filePath) &&
		(filePath.startsWith('src/lib/components/') || filePath.startsWith('src/routes/'))
	);
}

function lineNumberAt(content, offset) {
	return content.slice(0, offset).split('\n').length;
}

function extractBalancedBlock(content, openingBraceIndex) {
	let depth = 0;
	for (let index = openingBraceIndex; index < content.length; index += 1) {
		if (content[index] === '{') {
			depth += 1;
		} else if (content[index] === '}') {
			depth -= 1;
			if (depth === 0) {
				return {
					content: content.slice(openingBraceIndex + 1, index),
					offset: openingBraceIndex + 1
				};
			}
		}
	}

	return undefined;
}

function componentLayerBlocks(content) {
	const blocks = [];
	const layerPattern = /@layer\s+components\s*\{/g;

	for (const match of content.matchAll(layerPattern)) {
		const openingBraceIndex = (match.index ?? 0) + match[0].lastIndexOf('{');
		const block = extractBalancedBlock(content, openingBraceIndex);
		if (block !== undefined) {
			blocks.push(block);
		}
	}

	return blocks;
}

function componentRules(block) {
	const rules = [];
	const rulePattern = /([^{}]+)\{([^{}]*)\}/g;

	for (const match of block.content.matchAll(rulePattern)) {
		const selector = match[1].replaceAll(/\/\*[\s\S]*?\*\//g, '').trim();
		if (selector.length === 0 || selector.startsWith('@')) {
			continue;
		}

		rules.push({
			selector,
			declarations: match[2],
			offset: block.offset + (match.index ?? 0)
		});
	}

	return rules;
}

function normalizeSelector(selector) {
	return selector
		.replaceAll(/\/\*[\s\S]*?\*\//g, '')
		.replaceAll(/\s+/g, ' ')
		.trim();
}

function issue(input) {
	return {
		rule: input.rule,
		fingerprint: input.fingerprint,
		path: input.path,
		line: lineNumberAt(input.content, input.offset),
		message: input.message
	};
}

function analyzeGlobalCss(file, issues) {
	const allRules = componentRules({ content: file.content, offset: 0 });
	for (const rule of allRules) {
		for (const selector of rule.selector.split(',').map(normalizeSelector)) {
			if (!/\.campaign-[a-z0-9-]+/i.test(selector)) {
				continue;
			}

			issues.push(
				issue({
					rule: 'global-product-selector',
					fingerprint: selector,
					path: file.path,
					content: file.content,
					offset: rule.offset,
					message: 'Product component styling must be owned by a Svelte component.'
				})
			);
		}
	}

	for (const block of componentLayerBlocks(file.content)) {
		for (const rule of componentRules(block)) {
			const selector = normalizeSelector(rule.selector);
			for (const match of rule.declarations.matchAll(/!important\b/g)) {
				issues.push(
					issue({
						rule: 'product-important',
						fingerprint: selector,
						path: file.path,
						content: file.content,
						offset: rule.offset + rule.selector.length + (match.index ?? 0),
						message: '`!important` is not allowed in the global product component layer.'
					})
				);
			}
		}
	}
}

function analyzeCompatibilityAliases(file, issues) {
	if (file.path !== 'src/routes/layout.css') {
		return;
	}

	for (const match of file.content.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gim)) {
		if (!deprecatedTokenAliases.has(match[1])) {
			continue;
		}
		issues.push(
			issue({
				rule: 'deprecated-token-alias',
				fingerprint: match[1],
				path: file.path,
				content: file.content,
				offset: match.index ?? 0,
				message: 'Compatibility token aliases must be removed or replaced by canonical roles.'
			})
		);
	}
}

function analyzeRawColors(file, issues) {
	if (file.path === 'src/routes/layout.css' || !isUiImplementationFile(file.path)) {
		return;
	}

	const colorPattern =
		/#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})\b|\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\([^\n;}]*/gi;
	for (const match of file.content.matchAll(colorPattern)) {
		issues.push(
			issue({
				rule: 'raw-color',
				fingerprint: `${file.path}|${match[0].trim()}`,
				path: file.path,
				content: file.content,
				offset: match.index ?? 0,
				message: 'Raw colors must be declared in the global token source.'
			})
		);
	}
}

function analyzeTokenLayers(file, issues) {
	if (file.path !== 'src/routes/layout.css') {
		return;
	}

	const declarationPattern = /^\s*(--[a-z0-9-]+|[a-z-]+)\s*:\s*([^;]+);/gim;
	const rawColorPattern =
		/#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})\b|\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\([^\n;}]*/i;
	for (const match of file.content.matchAll(declarationPattern)) {
		const propertyName = match[1];
		const rawColor = rawColorPattern.exec(match[2])?.[0];
		if (rawColor === undefined || propertyName.startsWith('--reference-color-')) {
			continue;
		}

		issues.push(
			issue({
				rule: 'token-layer-violation',
				fingerprint: `${propertyName}|${rawColor.trim()}`,
				path: file.path,
				content: file.content,
				offset: match.index ?? 0,
				message: 'Raw token-source colors must be declared as reference values.'
			})
		);
	}
}

function analyzeInlineStyles(file, issues) {
	if (!file.path.endsWith('.svelte') || file.path.startsWith('src/lib/components/ui/')) {
		return;
	}

	const matches = [
		...file.content.matchAll(/\bstyle\s*=/g),
		...file.content.matchAll(/\bstyle:([a-z-]+)\s*=/gi)
	].sort((left, right) => (left.index ?? 0) - (right.index ?? 0));

	for (const match of matches) {
		const name = match[1] === undefined ? 'style=' : `style:${match[1]}=`;
		issues.push(
			issue({
				rule: 'inline-style',
				fingerprint: `${file.path}|${name}`,
				path: file.path,
				content: file.content,
				offset: match.index ?? 0,
				message: 'App-owned presentation must use tokens, utilities, or component variants.'
			})
		);
	}
}

function analyzeDynamicClassFragments(file, issues) {
	if (!isUiImplementationFile(file.path) || !/\.(?:svelte|[jt]s)$/.test(file.path)) {
		return;
	}

	const partialClassPattern = /[a-z0-9_:[\]/.-]+-\$\{[^}]+\}/gi;
	for (const template of file.content.matchAll(/`(?:\\.|[^`])*`/gs)) {
		const context = file.content.slice(
			Math.max(0, (template.index ?? 0) - 120),
			template.index ?? 0
		);
		const isClassContext =
			/(?:\bclass(?:Name|es)?|\b[a-z][a-z0-9]*Class)\s*=\s*(?:\$derived\()?\s*$/i.test(context) ||
			/\b(?:cn|clsx)\(\s*$/i.test(context);
		if (!isClassContext) {
			continue;
		}

		for (const match of template[0].matchAll(partialClassPattern)) {
			issues.push(
				issue({
					rule: 'dynamic-class-fragment',
					fingerprint: `${file.path}|${match[0]}`,
					path: file.path,
					content: file.content,
					offset: (template.index ?? 0) + (match.index ?? 0),
					message: 'Map variants to complete, statically detectable class strings.'
				})
			);
		}
	}
}

function analyzeBrowserLocators(file, issues) {
	const isBrowserTest =
		(file.path.startsWith('e2e/') && /\.[jt]s$/.test(file.path)) ||
		(file.path.startsWith('src/') && /\.(?:spec|test)\.[jt]s$/.test(file.path));
	if (!isBrowserTest) {
		return;
	}

	const locatorPattern = /(?:locator|querySelector(?:All)?)(?:<[^>]+>)?\s*\(\s*(['"])([\s\S]*?)\1/g;
	for (const match of file.content.matchAll(locatorPattern)) {
		const selector = match[2];
		if (!/(^|[\s>+~,(])\.[a-z_][\w-]*/i.test(selector)) {
			continue;
		}

		issues.push(
			issue({
				rule: 'css-class-browser-locator',
				fingerprint: `${file.path}|${selector}`,
				path: file.path,
				content: file.content,
				offset: match.index ?? 0,
				message: 'Browser tests must use semantic locators instead of presentation classes.'
			})
		);
	}
}

export function analyzeUiStyleFiles(files) {
	const issues = [];

	for (const file of files) {
		if (file.path.endsWith('.css')) {
			analyzeGlobalCss(file, issues);
			analyzeCompatibilityAliases(file, issues);
			analyzeTokenLayers(file, issues);
		}

		analyzeRawColors(file, issues);
		analyzeInlineStyles(file, issues);
		analyzeDynamicClassFragments(file, issues);
		analyzeBrowserLocators(file, issues);
	}

	return issues;
}

function groupedIssueCounts(issues) {
	const counts = new Map();
	for (const currentIssue of issues) {
		const key = `${currentIssue.rule}\u0000${currentIssue.fingerprint}`;
		counts.set(key, (counts.get(key) ?? 0) + 1);
	}
	return counts;
}

export function compareUiStyleDebt(issues, baseline) {
	const problems = [];
	const actualCounts = groupedIssueCounts(issues);
	const baselineCounts = new Map();

	for (const [rule, entries] of Object.entries(baseline.allowedDebt ?? {})) {
		for (const entry of entries) {
			const key = `${rule}\u0000${entry.fingerprint}`;
			baselineCounts.set(key, entry.count);
			if (!/^US022-T(?:010|011|012|013|014A|014B|014C|015)$/.test(entry.owner)) {
				problems.push({
					kind: 'invalid-baseline-owner',
					rule,
					fingerprint: entry.fingerprint,
					message: `Baseline debt must name a T010-T015 removal owner, received ${entry.owner}.`
				});
			}
		}
	}

	for (const [key, actualCount] of actualCounts) {
		const [rule, fingerprint] = key.split('\u0000');
		const allowedCount = baselineCounts.get(key) ?? 0;
		if (actualCount > allowedCount) {
			const example = issues.find(
				(currentIssue) => currentIssue.rule === rule && currentIssue.fingerprint === fingerprint
			);
			problems.push({
				kind: 'new-debt',
				rule,
				fingerprint,
				path: example?.path,
				line: example?.line,
				message: `Found ${actualCount}, baseline allows ${allowedCount}.`
			});
		}
	}

	for (const [key, allowedCount] of baselineCounts) {
		const actualCount = actualCounts.get(key) ?? 0;
		if (actualCount < allowedCount) {
			const [rule, fingerprint] = key.split('\u0000');
			problems.push({
				kind: 'stale-baseline',
				rule,
				fingerprint,
				message: `Found ${actualCount}, baseline still allows ${allowedCount}; shrink the debt budget.`
			});
		}
	}

	return problems;
}

async function collectFilesInDirectory(root, directory) {
	const absoluteDirectory = path.join(root, directory);
	let entries;
	try {
		entries = await readdir(absoluteDirectory, { withFileTypes: true });
	} catch (error) {
		if (error?.code === 'ENOENT') {
			return [];
		}
		throw error;
	}

	const files = [];
	for (const entry of entries) {
		const relativePath = path.join(directory, entry.name);
		if (entry.isDirectory()) {
			files.push(...(await collectFilesInDirectory(root, relativePath)));
		} else if (entry.isFile() && analyzedExtensions.has(path.extname(entry.name))) {
			files.push(relativePath);
		}
	}

	return files;
}

export async function collectUiStyleFiles(root = process.cwd()) {
	const paths = [
		...(await collectFilesInDirectory(root, 'src')),
		...(await collectFilesInDirectory(root, 'e2e'))
	].sort();

	return Promise.all(
		paths.map(async (filePath) => ({
			path: filePath.split(path.sep).join('/'),
			content: await readFile(path.join(root, filePath), 'utf8')
		}))
	);
}

function summarizeIssues(issues) {
	const counts = new Map();
	for (const currentIssue of issues) {
		counts.set(currentIssue.rule, (counts.get(currentIssue.rule) ?? 0) + 1);
	}
	return [...counts.entries()]
		.sort(([left], [right]) => left.localeCompare(right))
		.map(([rule, count]) => `${rule}=${count}`)
		.join(', ');
}

export async function runUiStyleBoundary(root = process.cwd()) {
	const baselinePath = path.join(root, 'scripts/ui-style-debt-baseline.json');
	const [files, baselineContent] = await Promise.all([
		collectUiStyleFiles(root),
		readFile(baselinePath, 'utf8')
	]);
	const baseline = JSON.parse(baselineContent);
	const issues = analyzeUiStyleFiles(files);
	const problems = compareUiStyleDebt(issues, baseline);

	if (problems.length > 0) {
		console.error('UI style boundary failed:');
		for (const problem of problems) {
			const location =
				problem.path === undefined
					? ''
					: ` ${problem.path}${problem.line === undefined ? '' : `:${problem.line}`}`;
			console.error(
				`- [${problem.rule}] ${problem.kind}${location}: ${problem.fingerprint} (${problem.message})`
			);
		}
		return 1;
	}

	console.log(
		`UI style boundary passed with ${issues.length} explicitly owned debt findings (${summarizeIssues(issues)}).`
	);
	return 0;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
	process.exitCode = await runUiStyleBoundary();
}
