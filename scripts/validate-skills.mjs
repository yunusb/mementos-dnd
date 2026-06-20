import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const skillsRoot = path.join(root, '.agents', 'skills');
const errors = [];
const warnings = [];
const skillMaxLines = 220;
const descriptionMaxChars = 400;

function readText(file) {
	return readFileSync(file, 'utf8');
}

function rel(file) {
	return path.relative(root, file);
}

function listMarkdownFiles(dir) {
	if (!existsSync(dir)) return [];
	const entries = readdirSync(dir, { withFileTypes: true });
	const files = [];

	for (const entry of entries) {
		const fullPath = path.join(dir, entry.name);

		if (entry.isDirectory()) {
			files.push(...listMarkdownFiles(fullPath));
		} else if (entry.isFile() && entry.name.endsWith('.md')) {
			files.push(fullPath);
		}
	}

	return files;
}

function requireText(file, label) {
	if (!existsSync(file)) {
		errors.push(`Missing ${label}: ${rel(file)}`);
		return '';
	}

	return readText(file);
}

function parseFrontmatter(file, text) {
	if (!text.startsWith('---\n')) {
		errors.push(`${rel(file)} must start with YAML frontmatter`);
		return null;
	}

	const end = text.indexOf('\n---', 4);

	if (end === -1) {
		errors.push(`${rel(file)} has unterminated YAML frontmatter`);
		return null;
	}

	const raw = text.slice(4, end).trim();
	const fields = new Map();

	for (const line of raw.split('\n')) {
		if (!line.trim()) continue;

		const match = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);

		if (!match) {
			errors.push(`${rel(file)} has unsupported frontmatter line: ${line}`);
			continue;
		}

		fields.set(match[1], match[2].trim());
	}

	for (const key of fields.keys()) {
		if (key !== 'name' && key !== 'description') {
			errors.push(
				`${rel(file)} frontmatter key "${key}" is not allowed; use only name and description`
			);
		}
	}

	return fields;
}

function lineCount(text) {
	return text.split('\n').length;
}

function hasContentsNearTop(text) {
	return text
		.split('\n')
		.slice(0, 35)
		.some((line) => /^## Contents\s*$/.test(line.trim()));
}

if (!existsSync(skillsRoot)) {
	errors.push(`Missing skills root: ${rel(skillsRoot)}`);
} else {
	const skillDirs = readdirSync(skillsRoot)
		.map((name) => path.join(skillsRoot, name))
		.filter((entry) => statSync(entry).isDirectory());

	let skillCount = 0;
	let referenceCount = 0;

	for (const skillDir of skillDirs) {
		const skillFile = path.join(skillDir, 'SKILL.md');

		if (!existsSync(skillFile)) {
			if (listMarkdownFiles(skillDir).length > 0) {
				warnings.push(`${rel(skillDir)} has markdown resources but no SKILL.md and is ignored`);
			} else {
				warnings.push(
					`${rel(skillDir)} has no SKILL.md and is empty; remove stale skill directory`
				);
			}
			continue;
		}

		skillCount += 1;
		const skillText = readText(skillFile);
		const fields = parseFrontmatter(skillFile, skillText);
		const folderName = path.basename(skillDir);

		if (lineCount(skillText) > skillMaxLines) {
			errors.push(
				`${rel(skillFile)} has ${lineCount(
					skillText
				)} lines; keep SKILL.md under ${skillMaxLines} lines and move detail to references`
			);
		}

		if (fields) {
			const name = fields.get('name');
			const description = fields.get('description');

			if (!name) {
				errors.push(`${rel(skillFile)} frontmatter is missing name`);
			} else if (!/^[a-z0-9-]{1,63}$/.test(name)) {
				errors.push(
					`${rel(skillFile)} name "${name}" must be lowercase hyphen-case under 64 characters`
				);
			} else if (name !== folderName) {
				errors.push(`${rel(skillFile)} name "${name}" must match folder "${folderName}"`);
			}

			if (!description) {
				errors.push(`${rel(skillFile)} frontmatter is missing description`);
			} else if (description.length > descriptionMaxChars) {
				errors.push(
					`${rel(skillFile)} description is ${description.length} characters; keep it under ${descriptionMaxChars} and front-load trigger terms`
				);
			}
		}

		const referencesDir = path.join(skillDir, 'references');
		const references = listMarkdownFiles(referencesDir);
		referenceCount += references.length;

		for (const reference of references) {
			const relativeReference = path.relative(referencesDir, reference);
			const normalizedRelativeReference = relativeReference.split(path.sep).join('/');
			const referenceText = readText(reference);

			if (relativeReference.includes(path.sep)) {
				errors.push(
					`${rel(reference)} is nested below references/; keep skill references one level deep`
				);
			}

			if (!skillText.includes(`references/${normalizedRelativeReference}`)) {
				errors.push(
					`${rel(reference)} must be directly referenced as references/${normalizedRelativeReference} from ${rel(
						skillFile
					)}`
				);
			}

			if (lineCount(referenceText) > 100 && !hasContentsNearTop(referenceText)) {
				errors.push(
					`${rel(reference)} is longer than 100 lines and needs a top-level "## Contents" section`
				);
			}
		}
	}

	const allSkillMarkdown = listMarkdownFiles(skillsRoot);

	const forbiddenCurrentStatePatterns = [
		/docs\/HANDOFF\.md/i,
		/docs\/WORKFLOW_STATE\.md/i,
		/Purpose:\s+current active work state/i,
		/Purpose:\s+machine-readable-ish lifecycle state/i
	];

	for (const file of allSkillMarkdown) {
		const text = readText(file);

		for (const pattern of forbiddenCurrentStatePatterns) {
			if (pattern.test(text)) {
				errors.push(`${rel(file)} contains stale current-state wording matching ${pattern}`);
			}
		}
	}

	const taskContract = requireText(
		path.join(skillsRoot, 'task-breakdown', 'references', 'task-doc-contracts.md'),
		'required task documentation contract'
	);
	for (const required of [
		'Release-readiness Impact',
		'Evidence Status',
		'Primary User Flow',
		'Story Evidence',
		'Release Evidence',
		'Remaining Release Gap',
		'Real-path Evidence',
		'Fake/local-only Remainder',
		'Substitution Used',
		'Real-path Owner',
		'Product Surface Evidence'
	]) {
		if (taskContract && !taskContract.includes(required)) {
			errors.push(`task-doc-contracts.md must include "${required}"`);
		}
	}

	const storyDesignContract = requireText(
		path.join(skillsRoot, 'product-direction', 'references', 'story-design-doc-contract.md'),
		'required story design contract'
	);
	if (storyDesignContract && !storyDesignContract.includes('Primary User Flow')) {
		errors.push('story-design-doc-contract.md must include "Primary User Flow"');
	}

	const userStoryTemplate = requireText(
		path.join(skillsRoot, 'milestone-planner', 'references', 'user-story-template.md'),
		'required user story template'
	);
	if (userStoryTemplate && !userStoryTemplate.includes('Primary User Flow')) {
		errors.push('user-story-template.md must include "Primary User Flow"');
	}

	const releaseEvidenceContract = path.join(
		skillsRoot,
		'task-breakdown',
		'references',
		'release-evidence-contract.md'
	);
	if (!existsSync(releaseEvidenceContract)) {
		errors.push(`Missing release evidence contract: ${rel(releaseEvidenceContract)}`);
	} else {
		const releaseEvidenceText = readText(releaseEvidenceContract);
		for (const required of [
			'Story Evidence',
			'Release Evidence',
			'Release-readiness Gap',
			'Release-risk Review',
			'Primary User Flow',
			'Final acceptance or evidence Tasks summarize evidence',
			'Validation Substitution',
			'Product Surface Evidence'
		]) {
			if (!releaseEvidenceText.includes(required)) {
				errors.push(`release-evidence-contract.md must include "${required}"`);
			}
		}
	}

	for (const [file, phrase] of [
		[path.join(skillsRoot, 'tdd', 'SKILL.md'), 'release readiness'],
		[path.join(skillsRoot, 'sveltekit', 'SKILL.md'), 'release-readiness gap']
	]) {
		const text = requireText(file, 'required skill file');
		if (text && !text.toLowerCase().includes(phrase.toLowerCase())) {
			errors.push(`${rel(file)} must mention "${phrase}"`);
		}
	}

	if (errors.length > 0) {
		for (const warning of warnings) {
			console.warn(`Warning: ${warning}`);
		}

		for (const error of errors) {
			console.error(`Error: ${error}`);
		}

		process.exit(1);
	}

	for (const warning of warnings) {
		console.warn(`Warning: ${warning}`);
	}

	console.log(`Validated ${skillCount} skills and ${referenceCount} referenced skill resources.`);
}
