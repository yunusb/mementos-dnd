import assert from 'node:assert/strict';
import test from 'node:test';

import { analyzeUiStyleFiles, compareUiStyleDebt } from './ui-style-boundary.mjs';

test('reports product component selectors from the global component layer', () => {
	const issues = analyzeUiStyleFiles([
		{
			path: 'src/routes/layout.css',
			content: `
@layer components {
	.campaign-document-surface {
		background: var(--campaign-record);
	}
}
`
		}
	]);

	assert.deepEqual(
		issues.map(({ rule, fingerprint }) => ({ rule, fingerprint })),
		[
			{
				rule: 'global-product-selector',
				fingerprint: '.campaign-document-surface'
			}
		]
	);
});

test('reports product important declarations but permits global accessibility overrides', () => {
	const issues = analyzeUiStyleFiles([
		{
			path: 'src/routes/layout.css',
			content: `
@layer components {
	.campaign-surface {
		border: 0 !important;
		background: transparent !important;
	}
}

@media (prefers-reduced-motion: reduce) {
	* { scroll-behavior: auto !important; }
}
`
		}
	]);

	assert.deepEqual(
		issues.filter(({ rule }) => rule === 'product-important').map(({ fingerprint }) => fingerprint),
		['.campaign-surface', '.campaign-surface']
	);
});

test('reports raw colors outside the token source', () => {
	const issues = analyzeUiStyleFiles([
		{
			path: 'src/routes/layout.css',
			content: ':root { --campaign-ink: #1d211c; }'
		},
		{
			path: 'src/lib/components/campaign-record/example.svelte',
			content: '<div class="text-[#1d211c]">Example</div>'
		},
		{
			path: 'src/lib/modules/campaign-record/core/example.ts',
			content: "const literalCampaignText = '#1d211c';"
		}
	]);

	assert.deepEqual(
		issues.filter(({ rule }) => rule === 'raw-color').map(({ fingerprint }) => fingerprint),
		['src/lib/components/campaign-record/example.svelte|#1d211c']
	);
});

test('requires raw token-source colors to be reference values', () => {
	const issues = analyzeUiStyleFiles([
		{
			path: 'src/routes/layout.css',
			content: `
:root {
	--reference-color-ink-900: #1d211c;
	--campaign-content: #1d211c;
	--campaign-surface: var(--reference-color-ink-900);
}

.demo {
	color: #fff;
}
`
		}
	]);

	assert.deepEqual(
		issues
			.filter(({ rule }) => rule === 'token-layer-violation')
			.map(({ fingerprint }) => fingerprint),
		['--campaign-content|#1d211c', 'color|#fff']
	);
});

test('reports app-owned inline styles but ignores generated primitive internals', () => {
	const issues = analyzeUiStyleFiles([
		{
			path: 'src/lib/components/campaign-record/example.svelte',
			content: '<div style="color: red" style:opacity={visible ? 1 : 0}>Example</div>'
		},
		{
			path: 'src/lib/components/ui/generated.svelte',
			content: '<div style="position: absolute">Generated primitive</div>'
		}
	]);

	assert.deepEqual(
		issues.filter(({ rule }) => rule === 'inline-style').map(({ fingerprint }) => fingerprint),
		[
			'src/lib/components/campaign-record/example.svelte|style=',
			'src/lib/components/campaign-record/example.svelte|style:opacity='
		]
	);
});

test('reports partial class interpolation in Svelte and UI helpers and permits static maps', () => {
	const issues = analyzeUiStyleFiles([
		{
			path: 'src/lib/components/campaign-record/example.svelte',
			content: `
const toneClass = \`campaign-tone-\${tone}\`;
const toneClasses = { official: 'bg-campaign-official-bg', draft: 'bg-campaign-draft-bg' };
`
		},
		{
			path: 'src/lib/components/campaign-record/example-variants.ts',
			content: 'const stateClass = `border-${tone}-500`;'
		}
	]);

	assert.deepEqual(
		issues
			.filter(({ rule }) => rule === 'dynamic-class-fragment')
			.map(({ fingerprint }) => fingerprint),
		[
			'src/lib/components/campaign-record/example.svelte|campaign-tone-${tone}',
			'src/lib/components/campaign-record/example-variants.ts|border-${tone}'
		]
	);
});

test('reports known compatibility alias declarations even when their marker is removed', () => {
	const issues = analyzeUiStyleFiles([
		{
			path: 'src/routes/layout.css',
			content: `
:root {
	--campaign-record: #fff;
	--campaign-paper: var(--campaign-record);
	--campaign-draft-bg: var(--campaign-record);
	--card: var(--campaign-record);
	--sidebar: var(--campaign-record);
}
`
		}
	]);

	assert.deepEqual(
		issues
			.filter(({ rule }) => rule === 'deprecated-token-alias')
			.map(({ fingerprint }) => fingerprint),
		['--campaign-paper', '--campaign-draft-bg']
	);
});

test('reports presentation-class browser locators but permits semantic selectors', () => {
	const issues = analyzeUiStyleFiles([
		{
			path: 'e2e/tests/campaign-record/example.spec.ts',
			content: `
page.locator('.campaign-archive-shell');
document.querySelector('.campaign-editorial-title');
page.locator('[data-slot="campaign-archive"]');
page.getByRole('heading', { name: 'Campaign records' });
`
		},
		{
			path: 'src/lib/components/campaign-record/example.svelte.spec.ts',
			content: "document.querySelector('.campaign-status-badge');"
		}
	]);

	assert.deepEqual(
		issues
			.filter(({ rule }) => rule === 'css-class-browser-locator')
			.map(({ fingerprint }) => fingerprint),
		[
			'e2e/tests/campaign-record/example.spec.ts|.campaign-archive-shell',
			'e2e/tests/campaign-record/example.spec.ts|.campaign-editorial-title',
			'src/lib/components/campaign-record/example.svelte.spec.ts|.campaign-status-badge'
		]
	);
});

test('requires exact owner-mapped debt and rejects new or stale baseline entries', () => {
	const baseline = {
		version: 1,
		allowedDebt: {
			'global-product-selector': [
				{
					fingerprint: '.campaign-surface',
					count: 1,
					owner: 'US022-T012'
				},
				{
					fingerprint: '.campaign-resolved',
					count: 1,
					owner: 'US022-T013'
				}
			]
		}
	};
	const issues = [
		{
			rule: 'global-product-selector',
			fingerprint: '.campaign-surface',
			path: 'src/routes/layout.css',
			line: 1,
			message: 'Existing debt.'
		},
		{
			rule: 'global-product-selector',
			fingerprint: '.campaign-new',
			path: 'src/routes/layout.css',
			line: 2,
			message: 'New debt.'
		}
	];

	assert.deepEqual(
		compareUiStyleDebt(issues, baseline).map(({ kind, rule, fingerprint }) => ({
			kind,
			rule,
			fingerprint
		})),
		[
			{
				kind: 'new-debt',
				rule: 'global-product-selector',
				fingerprint: '.campaign-new'
			},
			{
				kind: 'stale-baseline',
				rule: 'global-product-selector',
				fingerprint: '.campaign-resolved'
			}
		]
	);
});
