import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

import { parse } from 'svelte/compiler';
import ts from 'typescript';

const analyzedRoots = ['src/lib/components', 'src/routes'];
const analyzedExtensions = new Set(['.svelte', '.ts']);
const userFacingAttributes = new Set([
	'alt',
	'aria-description',
	'aria-label',
	'placeholder',
	'title'
]);
const userFacingNames =
	/(?:copy|description|display|error|feedback|heading|label|message|placeholder|summary|title)/i;

function isAnalyzedFile(filePath) {
	if (!analyzedExtensions.has(path.extname(filePath))) return false;
	if (/\.(?:spec|test)\.ts$/.test(filePath)) return false;
	if (filePath.includes('/__fixtures__/')) return false;
	if (filePath.startsWith('src/lib/components/ui/')) return false;
	if (filePath.startsWith('src/lib/paraglide/')) return false;
	return analyzedRoots.some((root) => filePath === root || filePath.startsWith(`${root}/`));
}

function normalizedCopy(value) {
	return value.replaceAll(/\s+/g, ' ').trim();
}

function looksLikeCopy(value) {
	const copy = normalizedCopy(value);
	return (
		copy.length > 0 &&
		/\p{L}/u.test(copy) &&
		!/^(?:idle|editing|submitting|loading|ready|unavailable|load|discard)$/i.test(copy)
	);
}

function lineNumberAt(content, offset) {
	return content.slice(0, offset).split('\n').length;
}

function issue({ file, content, node, kind, value }) {
	return {
		path: file,
		line: lineNumberAt(content, node.start ?? 0),
		kind,
		copy: normalizedCopy(value)
	};
}

function propertyName(node) {
	if (node?.type === 'Identifier') return node.name;
	if (node?.type === 'Literal' && typeof node.value === 'string') return node.value;
	return undefined;
}

function literalValue(node) {
	if (node?.type === 'Literal' && typeof node.value === 'string') return node.value;
	if (node?.type === 'TemplateLiteral' && node.expressions?.length === 0) {
		return node.quasis?.[0]?.value?.cooked ?? '';
	}
	return undefined;
}

function estreeCopyContext(node, parent, ancestors) {
	if (parent?.type === 'SwitchCase' && parent.test === node) {
		return false;
	}
	if (parent?.type === 'BinaryExpression' && ['===', '!==', '==', '!='].includes(parent.operator)) {
		return false;
	}
	if (ancestors.some((ancestor) => /^TS/.test(ancestor?.type ?? ''))) {
		return false;
	}
	if (parent?.type === 'Property' && parent.value === node) {
		return userFacingNames.test(propertyName(parent.key) ?? '');
	}
	if (parent?.type === 'VariableDeclarator' && parent.init === node) {
		return userFacingNames.test(propertyName(parent.id) ?? '');
	}
	if (parent?.type === 'AssignmentExpression' && parent.right === node) {
		return userFacingNames.test(propertyName(parent.left) ?? '');
	}
	if (parent?.type === 'CallExpression' && parent.arguments?.includes(node)) {
		const called = propertyName(parent.callee) ?? propertyName(parent.callee?.property) ?? '';
		return /^(?:setError|setFeedback|setMessage)$/.test(called);
	}

	return ancestors.some((ancestor) => {
		if (!/Function/.test(ancestor?.type ?? '')) return false;
		const name = propertyName(ancestor.id) ?? propertyName(ancestor.key) ?? '';
		return !/class/i.test(name) && userFacingNames.test(name);
	});
}

function walkEstree(node, visit, parent, ancestors = []) {
	if (node === null || typeof node !== 'object') return;
	visit(node, parent, ancestors);
	const nextAncestors = [...ancestors, node];
	for (const [key, value] of Object.entries(node)) {
		if (key === 'loc' || key === 'parent') continue;
		if (Array.isArray(value)) {
			for (const child of value) walkEstree(child, visit, node, nextAncestors);
		} else {
			walkEstree(value, visit, node, nextAncestors);
		}
	}
}

function analyzeEstree(program, file, content, issues) {
	walkEstree(program, (node, parent, ancestors) => {
		const value = literalValue(node);
		if (
			value === undefined ||
			!looksLikeCopy(value) ||
			!estreeCopyContext(node, parent, ancestors)
		) {
			return;
		}
		issues.push(issue({ file, content, node, kind: 'script-copy', value }));
	});
}

function analyzeSvelte(file, content, issues) {
	const ast = parse(content, { modern: true });
	if (ast.instance?.content) analyzeEstree(ast.instance.content, file, content, issues);
	if (ast.module?.content) analyzeEstree(ast.module.content, file, content, issues);

	walkEstree(ast.fragment, (node, parent, ancestors) => {
		const isTechnicalElementContent = ancestors.some(
			(ancestor) =>
				ancestor?.type === 'RegularElement' &&
				(ancestor.name === 'script' || ancestor.name === 'style')
		);
		if (isTechnicalElementContent) return;

		if (node.type === 'Attribute' && userFacingAttributes.has(node.name)) {
			for (const valueNode of Array.isArray(node.value) ? node.value : []) {
				if (valueNode.type === 'Text' && looksLikeCopy(valueNode.data)) {
					issues.push(
						issue({ file, content, node: valueNode, kind: 'attribute-copy', value: valueNode.data })
					);
				}
			}
		}
		if (node.type === 'Text' && parent?.type !== 'Attribute' && looksLikeCopy(node.data)) {
			issues.push(issue({ file, content, node, kind: 'visible-copy', value: node.data }));
		}
	});
}

function tsNodeName(node) {
	if (!node) return undefined;
	if (ts.isIdentifier(node)) return node.text;
	if (ts.isStringLiteral(node)) return node.text;
	if (ts.isPropertyAccessExpression(node)) return node.name.text;
	return undefined;
}

function analyzeTypeScript(file, content, issues) {
	const source = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
	const ancestors = [];

	function visit(node) {
		const value =
			ts.isStringLiteralLike(node) || ts.isNoSubstitutionTemplateLiteral(node)
				? node.text
				: undefined;
		const parent = node.parent;
		let isCopy = false;

		if (value !== undefined) {
			if (ts.isPropertyAssignment(parent) && parent.initializer === node) {
				isCopy = userFacingNames.test(tsNodeName(parent.name) ?? '');
			} else if (ts.isVariableDeclaration(parent) && parent.initializer === node) {
				isCopy = userFacingNames.test(tsNodeName(parent.name) ?? '');
			} else if (ts.isBinaryExpression(parent) && parent.right === node) {
				isCopy = userFacingNames.test(tsNodeName(parent.left) ?? '');
			} else if (ts.isCallExpression(parent) && parent.arguments.includes(node)) {
				isCopy = /^(?:setError|setFeedback|setMessage)$/.test(tsNodeName(parent.expression) ?? '');
			}
			isCopy ||= ancestors.some(
				(ancestor) =>
					ts.isFunctionLike(ancestor) && userFacingNames.test(tsNodeName(ancestor.name) ?? '')
			);
		}

		if (value !== undefined && looksLikeCopy(value) && isCopy) {
			issues.push(
				issue({ file, content, node: { start: node.getStart(source) }, kind: 'script-copy', value })
			);
		}

		ancestors.push(node);
		ts.forEachChild(node, visit);
		ancestors.pop();
	}

	visit(source);
}

export function analyzeUiCopyFiles(files) {
	const issues = [];
	for (const file of files) {
		if (!isAnalyzedFile(file.path)) continue;
		if (file.path.endsWith('.svelte')) analyzeSvelte(file.path, file.content, issues);
		else analyzeTypeScript(file.path, file.content, issues);
	}
	return issues.sort(
		(left, right) =>
			left.path.localeCompare(right.path) ||
			left.line - right.line ||
			left.kind.localeCompare(right.kind)
	);
}

export function normalizeUiCopyBaseline(value) {
	const files = {};
	for (const [file, count] of Object.entries(value?.files ?? {})) {
		if (Number.isInteger(count) && count >= 0) files[file] = count;
	}
	return { version: 1, files };
}

export function enforceUiCopyBaseline(issues, baseline, requireZero = false) {
	if (requireZero && issues.length > 0) {
		throw new Error(`US-028 requires zero hardcoded app-owned messages; found ${issues.length}.`);
	}

	const counts = countByFile(issues);
	const exceeded = Object.entries(counts).filter(
		([file, count]) => count > (baseline.files[file] ?? 0)
	);
	if (exceeded.length > 0) {
		throw new Error(
			`Hardcoded app-owned copy exceeds the accepted migration baseline:\n${exceeded
				.map(([file, count]) => `- ${file}: ${count} > ${baseline.files[file] ?? 0}`)
				.join('\n')}`
		);
	}
}

function countByFile(issues) {
	return issues.reduce((counts, current) => {
		counts[current.path] = (counts[current.path] ?? 0) + 1;
		return counts;
	}, {});
}

async function collectFiles(root) {
	const files = [];
	async function visit(directory) {
		for (const entry of await readdir(directory, { withFileTypes: true })) {
			const absolute = path.join(directory, entry.name);
			if (entry.isDirectory()) await visit(absolute);
			else {
				const relative = path.relative(root, absolute).split(path.sep).join('/');
				if (isAnalyzedFile(relative))
					files.push({ path: relative, content: await readFile(absolute, 'utf8') });
			}
		}
	}
	for (const analyzedRoot of analyzedRoots) await visit(path.join(root, analyzedRoot));
	return files;
}

async function run() {
	const root = process.cwd();
	const issues = analyzeUiCopyFiles(await collectFiles(root));
	if (process.argv.includes('--print-issues')) {
		console.log(JSON.stringify(issues, null, 2));
		return;
	}
	if (process.argv.includes('--print-baseline')) {
		console.log(JSON.stringify({ version: 1, files: countByFile(issues) }, null, 2));
		return;
	}

	const baseline = normalizeUiCopyBaseline(
		JSON.parse(await readFile(path.join(root, 'scripts/ui-copy-baseline.json'), 'utf8'))
	);
	const requireZero = process.argv.includes('--require-zero');
	enforceUiCopyBaseline(issues, baseline, requireZero);
	console.log(
		requireZero
			? 'UI copy boundary passed with zero hardcoded app-owned messages.'
			: `UI copy boundary passed; ${issues.length} migration-owned messages remain within baseline.`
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
