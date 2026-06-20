import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const errors = [];
const warnings = [];
const stateMaxLines = 120;
let checkedWorkDocs = 0;

function readText(file) {
	return readFileSync(file, 'utf8');
}

function rel(file) {
	return path.relative(root, file);
}

function parseFrontmatterValue(text, key) {
	const match = new RegExp(`^${key}:\\s*(.+)$`, 'm').exec(text);
	return match?.[1]?.trim() ?? null;
}

function parseTasks(text) {
	const headingPattern = /^###\s+([A-Za-z0-9-]+)\s+[-—]\s+(.+)$/gm;
	const headings = [...text.matchAll(headingPattern)];

	return headings.map((heading, index) => {
		const start = heading.index ?? 0;
		const next = headings[index + 1]?.index ?? text.length;
		return {
			id: heading[1],
			title: heading[2].trim(),
			block: text.slice(start, next)
		};
	});
}

function field(block, name) {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	const match = new RegExp(`^\\*\\*${escaped}:\\*\\*\\s*(.*)$`, 'mi').exec(block);
	return match?.[1]?.trim() ?? null;
}

function taskStatus(task) {
	return field(task.block, 'Implementation Status') ?? field(task.block, 'Status');
}

function isKnownTaskStatus(value) {
	return /^(planned|active|in progress|blocked|done|complete|completed|deferred)$/i.test(
		value ?? ''
	);
}

function hasMeaningfulValue(value) {
	return Boolean(value && !/^<.*>$/.test(value) && !/^tbd$/i.test(value));
}

function isNoneOrNotApplicable(value) {
	return /^(none|not applicable|n\/a)$/i.test(value ?? '');
}

function primaryFlowLooksSurfaceOnly(value) {
	const text = value ?? '';
	return (
		/\b(hand-?off|reach(?:es|ed)?|surface|screenshot|screen)\b/i.test(text) &&
		!/\b(accept(?:ed|s)?|block(?:ed|s)?|complete(?:d|s|ion)?|den(?:ied|ies|y)|durable|enqueue(?:d|s)?|fail(?:ed|s|ure)?|generated?|persist(?:ed|s)?|processing|publish(?:ed|es)?|side effects?|stored|terminal)\b/i.test(
			text
		)
	);
}

function taskLooksUiRelevant(task) {
	const text = [
		task.title,
		field(task.block, 'Primary Skill / Focus'),
		field(task.block, 'Relevant Installed Skills'),
		field(task.block, 'Additional Concerns'),
		field(task.block, 'Context / Area'),
		field(task.block, 'Story Evidence')
	]
		.filter(Boolean)
		.join('\n');
	return /\b(UI|frontend|component|shadcn|presentation|product-surface|screenshot|rendered-screen|visual|member-facing)\b/i.test(
		text
	);
}

function releaseAxes(task) {
	const text = [
		task.title,
		field(task.block, 'Additional Concerns'),
		field(task.block, 'Context / Area'),
		field(task.block, 'Release-readiness Impact'),
		field(task.block, 'Release Evidence'),
		field(task.block, 'Real-path Evidence'),
		field(task.block, 'Remaining Release Gap')
	]
		.filter(Boolean)
		.join('\n');
	const axes = [
		['provider', /\b(voxtral|mistral|provider|real-provider|real provider)\b/i],
		['auth', /\b(better auth|auth|member-gated|member gated|non-member|unauthenticated)\b/i],
		['database', /\b(postgres|database|drizzle|migration|durable)\b/i],
		['queue', /\b(queue|enqueue|poll|retry)\b/i],
		['worker-runtime', /\b(worker|container|docker|oci|runtime)\b/i],
		[
			'storage',
			/\b(storage|raw-audio|raw audio|material storage|draft storage|private storage)\b/i
		],
		[
			'browser-access',
			/\b(browser|route|navigation|direct links?|listing|access-control|access control)\b/i
		],
		['cost-ops', /\b(cost|usage|operational records?|correlation|audit)\b/i],
		['chunking', /\b(ffmpeg|chunk|remux|reconstruct|reconstruction)\b/i],
		['deployment', /\b(deploy|deployment|hetzner|cloudflare|production)\b/i],
		['privacy', /\b(privacy|redaction|private content|content leakage|secret)\b/i]
	];

	return axes.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
}

function validateActiveWorkDoc(workDoc) {
	if (!existsSync(workDoc)) {
		errors.push(`Active work doc not found: ${rel(workDoc)}`);
		return;
	}

	const text = readText(workDoc);
	const tasks = parseTasks(text);
	for (const task of tasks) {
		const status = taskStatus(task);
		if (hasMeaningfulValue(status) && !isKnownTaskStatus(status)) {
			warnings.push(`${rel(workDoc)} ${task.id} has unknown status "${status}"`);
		}
	}

	const currentTasks = tasks.filter((task) =>
		/^(planned|active|in progress|blocked)$/i.test(taskStatus(task) ?? '')
	);
	const releaseRelevant = currentTasks.filter((task) => {
		const impact = field(task.block, 'Release-readiness Impact') ?? '';
		return !/^none$/i.test(impact) && !/^not applicable$/i.test(impact);
	});

	if (releaseRelevant.length > 0 && !/^## Release Evidence Ledger$/m.test(text)) {
		errors.push(
			`${rel(workDoc)} has release-relevant active/planned Tasks but no Release Evidence Ledger`
		);
	}

	for (const task of currentTasks) {
		for (const required of [
			'Implementation Status',
			'Evidence Status',
			'Primary User Flow',
			'Story Evidence',
			'Release Evidence',
			'Remaining Release Gap',
			'Release-readiness Impact',
			'Real-path Evidence',
			'Fake/local-only Remainder',
			'Substitution Used',
			'Real-path Owner',
			'Product Surface Evidence'
		]) {
			if (!hasMeaningfulValue(field(task.block, required))) {
				errors.push(`${rel(workDoc)} ${task.id} is missing "${required}"`);
			}
		}

		const impact = field(task.block, 'Release-readiness Impact') ?? '';
		const evidenceStatus = field(task.block, 'Evidence Status') ?? '';
		const primaryUserFlow = field(task.block, 'Primary User Flow') ?? '';
		const releaseEvidence = field(task.block, 'Release Evidence') ?? '';
		const realPathEvidence = field(task.block, 'Real-path Evidence') ?? '';
		const substitutionUsed = field(task.block, 'Substitution Used') ?? '';
		const realPathOwner = field(task.block, 'Real-path Owner') ?? '';
		const productSurfaceEvidence = field(task.block, 'Product Surface Evidence') ?? '';
		const axes = releaseAxes(task);
		const isReleaseRelevant = !/^none$/i.test(impact) && !/^not applicable$/i.test(impact);

		if (
			(isReleaseRelevant || taskLooksUiRelevant(task)) &&
			isNoneOrNotApplicable(primaryUserFlow)
		) {
			errors.push(`${rel(workDoc)} ${task.id} is release/UI relevant but has no Primary User Flow`);
		}

		if (
			(isReleaseRelevant || taskLooksUiRelevant(task)) &&
			primaryFlowLooksSurfaceOnly(primaryUserFlow)
		) {
			errors.push(
				`${rel(workDoc)} ${task.id} Primary User Flow stops at a surface/handoff without terminal outcome or side-effect evidence`
			);
		}

		if (/proves real path/i.test(impact) || /release-proven/i.test(evidenceStatus)) {
			if (!hasMeaningfulValue(releaseEvidence) || !hasMeaningfulValue(realPathEvidence)) {
				errors.push(
					`${rel(workDoc)} ${task.id} claims real-path proof without concrete evidence fields`
				);
			}
		}

		if (axes.length > 3 && !hasMeaningfulValue(field(task.block, 'Release-risk Review'))) {
			errors.push(
				`${rel(workDoc)} ${task.id} touches ${axes.length} release axes (${axes.join(
					', '
				)}) but has no Release-risk Review`
			);
		}

		if (/final|acceptance|evidence/i.test(task.title) && /proves real path/i.test(impact)) {
			if (!/summari[sz]es|records blocker|aggregates/i.test(releaseEvidence)) {
				errors.push(
					`${rel(workDoc)} ${task.id} is a final/evidence Task that appears to claim first real-path proof`
				);
			}
		}

		if (!isNoneOrNotApplicable(substitutionUsed) && isNoneOrNotApplicable(realPathOwner)) {
			errors.push(
				`${rel(workDoc)} ${task.id} uses a validation substitution without a real-path owner`
			);
		}

		if (taskLooksUiRelevant(task) && isNoneOrNotApplicable(productSurfaceEvidence)) {
			errors.push(
				`${rel(workDoc)} ${task.id} appears UI-facing but has no product-surface evidence plan`
			);
		}
	}

	return { currentTasks: currentTasks.length, releaseRelevant: releaseRelevant.length };
}

const contract = path.join(
	root,
	'.agents',
	'skills',
	'task-breakdown',
	'references',
	'release-evidence-contract.md'
);
if (!existsSync(contract)) {
	errors.push(`Missing release evidence contract: ${rel(contract)}`);
}

for (const legacyPointer of ['docs/HANDOFF.md', 'docs/WORKFLOW_STATE.md']) {
	const legacyFile = path.join(root, legacyPointer);
	if (existsSync(legacyFile)) {
		errors.push(`${legacyPointer} is deprecated; keep lifecycle state in docs/STATE.md`);
	}
}

const stateFile = path.join(root, 'docs', 'STATE.md');
if (!existsSync(stateFile)) {
	errors.push(`Missing canonical state file: ${rel(stateFile)}`);
} else {
	const stateText = readText(stateFile);
	if (stateText.split('\n').length > stateMaxLines) {
		errors.push(
			`${rel(stateFile)} has ${stateText.split('\n').length} lines; keep canonical state under ${stateMaxLines} lines and move history to durable docs`
		);
	}

	for (const requiredSection of [
		'## Current Focus',
		'## Stable Facts',
		'## Validation Status',
		'## Release-Readiness Gaps',
		'## Next Action'
	]) {
		if (!stateText.includes(requiredSection)) {
			errors.push(`${rel(stateFile)} is missing "${requiredSection}"`);
		}
	}

	const activeMilestone = parseFrontmatterValue(stateText, 'active_milestone');
	const activeUserStory = parseFrontmatterValue(stateText, 'active_user_story');

	if (!activeMilestone || activeMilestone === 'null') {
		warnings.push('No active_milestone in docs/STATE.md; skipped active work doc validation');
	} else if (!activeUserStory || activeUserStory === 'null') {
		warnings.push('No active_user_story in docs/STATE.md; skipped active work doc validation');
	} else {
		const activeWorkDoc = path.join(
			root,
			'docs',
			'work',
			`${activeMilestone}-${activeUserStory}`,
			'TASKS.md'
		);
		const result = validateActiveWorkDoc(activeWorkDoc);
		if (result) {
			checkedWorkDocs += 1;
			console.log(
				`Checked ${result.currentTasks} active/planned Tasks and ${result.releaseRelevant} release-relevant Tasks in ${rel(
					activeWorkDoc
				)}.`
			);
		}
	}
}

for (const warning of warnings) {
	console.warn(`Warning: ${warning}`);
}

if (errors.length > 0) {
	for (const error of errors) {
		console.error(`Error: ${error}`);
	}
	process.exit(1);
}

if (checkedWorkDocs === 0) {
	console.log('Validated CDLC state and release-evidence contracts; no active work doc checked.');
} else {
	console.log('Validated CDLC state, release-evidence contracts, and active work docs.');
}
