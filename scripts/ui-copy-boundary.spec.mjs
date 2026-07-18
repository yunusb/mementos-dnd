import assert from 'node:assert/strict';
import test from 'node:test';

import {
	analyzeUiCopyFiles,
	enforceUiCopyBaseline,
	normalizeUiCopyBaseline
} from './ui-copy-boundary.mjs';

test('reports visible text and user-facing string properties', () => {
	const issues = analyzeUiCopyFiles([
		{
			path: 'src/lib/components/common/example.svelte',
			content: `<script lang="ts">
const feedback = { message: 'Saving campaign record.' };
</script>
<button aria-label="Open settings">Create session</button>`
		}
	]);

	assert.deepEqual(
		issues.map(({ kind, copy }) => ({ kind, copy })),
		[
			{ kind: 'script-copy', copy: 'Saving campaign record.' },
			{ kind: 'attribute-copy', copy: 'Open settings' },
			{ kind: 'visible-copy', copy: 'Create session' }
		]
	);
});

test('ignores generated primitives, tests, and Paraglide message calls', () => {
	const issues = analyzeUiCopyFiles([
		{
			path: 'src/lib/components/ui/button/button.svelte',
			content: '<button>Primitive fallback</button>'
		},
		{
			path: 'src/lib/components/common/example.svelte.spec.ts',
			content: "expect(page.getByRole('button', { name: 'Create session' })).toBeTruthy();"
		},
		{
			path: 'src/lib/components/common/localized.svelte',
			content: '<button>{m.create_session()}</button>'
		}
	]);

	assert.deepEqual(issues, []);
});

test('ignores technical switch codes and inline document scripts', () => {
	const issues = analyzeUiCopyFiles([
		{
			path: 'src/lib/components/common/example.svelte',
			content: `<script lang="ts">
function failureMessage(code: string) {
  switch (code) {
    case 'ACCESS_DENIED': return m.error_access_denied();
  }
}
</script>
<svelte:head><script>document.documentElement.dataset.theme = 'light';</script></svelte:head>`
		}
	]);

	assert.deepEqual(issues, []);
});

test('ignores technical type keys and style-returning class helpers', () => {
	const issues = analyzeUiCopyFiles([
		{
			path: 'src/lib/components/common/example.svelte',
			content: `<script lang="ts">
type FailureCode = Failure['code'];
function feedbackMessageClass() { return 'border-border text-foreground'; }
function statusLabel(status: string) { return status === 'ready_for_review' ? m.ready() : m.wait(); }
function startSpeakerLabelMapping() { speakerLabelMappingState = 'editing'; }
</script>`
		}
	]);

	assert.deepEqual(issues, []);
});

test('rejects copy above a checked-in per-file baseline', () => {
	const issues = analyzeUiCopyFiles([
		{
			path: 'src/lib/components/common/example.svelte',
			content: '<button>Create session</button>'
		}
	]);

	assert.throws(
		() => enforceUiCopyBaseline(issues, normalizeUiCopyBaseline({ files: {} })),
		/Hardcoded app-owned copy exceeds the accepted migration baseline/
	);
	assert.doesNotThrow(() =>
		enforceUiCopyBaseline(
			issues,
			normalizeUiCopyBaseline({ files: { 'src/lib/components/common/example.svelte': 1 } })
		)
	);
});

test('zero-debt mode rejects every remaining hardcoded app-owned message', () => {
	const issues = analyzeUiCopyFiles([
		{
			path: 'src/routes/+page.svelte',
			content: '<p>Campaign records</p>'
		}
	]);

	assert.throws(
		() => enforceUiCopyBaseline(issues, normalizeUiCopyBaseline({ files: {} }), true),
		/zero hardcoded app-owned messages/
	);
});
