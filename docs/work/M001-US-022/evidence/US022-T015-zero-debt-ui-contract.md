# US022-T015 Zero-Debt UI Contract Evidence

## Outcome

US022-T015 is complete. The temporary style-debt budget has been removed, the final three presentation-class browser contracts have been eliminated, and the UI-style boundary now rejects every finding directly.

The global stylesheet remains the single source for imports, reference and semantic tokens, Tailwind theme mappings, document defaults, and browser-wide accessibility behavior. Product composition and presentation remain owned by app Svelte components through static Tailwind utilities and app-owned variants.

## Zero-Debt Contract

The final executable policy reports zero findings across all guarded categories:

| Guarded category                        | Final count |
| --------------------------------------- | ----------: |
| Global product selectors                |           0 |
| Product-layer `!important` declarations |           0 |
| Deprecated compatibility token aliases  |           0 |
| Raw colors outside the token source     |           0 |
| App-owned inline presentation styles    |           0 |
| Dynamic Tailwind class fragments        |           0 |
| Presentation-class browser locators     |           0 |

`scripts/ui-style-debt-baseline.json` was deleted. A future violation now fails `npm run check:ui-styles` without an allowance or owner budget.

## Semantic Test Contracts

- The obsolete `.campaign-stat` absence assertion was removed; the archive test already proves the visible heading, primary action, and accessible campaign list.
- Editorial font checks now inspect the semantic primary `h1` instead of `.campaign-editorial-title` or a `.campaign-document-surface` descendant.
- The test continues to prove that body copy uses Public Sans, the primary record heading uses Newsreader, and no Google-hosted font resource is requested.

No actual E2E journey ran for this presentation-only Task. Per the accepted constraint, any future actual E2E execution must use the explicit real-provider lane with cost caps and cumulative accounting.

## TDD Evidence

1. Red: the revised guardrail test imported the not-yet-implemented `enforceZeroUiStyleDebt` export and failed before test execution.
2. Green: the new zero-debt enforcement returned a direct `prohibited-debt` problem for every analyzer issue and returned no problems for an empty analysis.
3. Refactor: owner/count baseline comparison and stale-baseline reporting were removed together with the migration baseline file; the command now reports one unambiguous zero-debt success state.

The focused guardrail suite passes 9/9, including product selectors, product-layer `!important`, raw colors, token layers, inline styles, dynamic class fragments, deprecated aliases, browser locator semantics, and zero-debt enforcement.

## Production CSS Inspection

The fresh production build emitted client and server CSS successfully. Exact scans found none of the retired `.campaign-stat`, `.campaign-editorial-title`, or `.campaign-document-surface` selectors and none of the 26 deprecated compatibility alias declarations.

Source inspection found no global `@layer components` block. The only remaining `!important` in `layout.css` is the justified browser-wide `prefers-reduced-motion` scroll-behavior override; it is outside any product component layer.

## Fresh Validation

- `npm run validate` — passed.
  - typecheck: 0 errors and 0 warnings;
  - lint and formatting: passed;
  - UI-style contract: 9/9 tests and zero findings;
  - E2E runtime-harness contracts: 2/2;
  - dependency boundaries: 267 modules and 229 dependencies, no violations;
  - unit coverage: 25 files, 212/212 tests, 86.33% statements, 76.66% branches, 85.97% functions, 86.26% lines;
  - integration: 37 files passed, two provider-gated files skipped; 242 tests passed and two skipped;
  - production build: passed with the existing optional OpenTelemetry and third-party circular-dependency warnings.
- `npm run test:component` — 18 files, 141/141 tests passed.
- Emitted client/server CSS exact-selector and alias scan — no matches.
- `git diff --check` — passed.

## Review Verdict

**Pass.** No Critical, High, Medium, or Low finding.

The change removes implementation-detail test coupling and the temporary migration mechanism without changing application behavior or rendered design. Existing T011-T014C sanitized light/dark desktop/mobile artifacts remain valid inputs to the final T016 product-surface review.

Implementation commit: `7bbb387`.
