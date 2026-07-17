# US022-T010 Tailwind Token Normalization Evidence

**Date:** 2026-07-17
**Status:** Validated and reviewed
**User Story:** US-022 post-completion technical follow-up
**Task:** US022-T010

## Outcome

The Editorial Ledger now has one canonical Tailwind v4 token API:

- raw colors exist only as `--reference-color-*` values;
- semantic Campaign Record roles own canvas, surface, content, border, record, action, accent, and state meanings;
- required shadcn-svelte aliases reference those semantic roles;
- `@theme inline` exposes only canonical color, typography, measure, tracking, leading, weight, and document-radius utilities;
- all active legacy `archive`, `field`, `rune`, `paper`, palette, and state aliases were migrated and removed;
- repeated `72ch`, record leading, editorial tracking, record text size, document radius, and 3px focus-ring literals now use named theme or standard Tailwind utilities.

The accepted light/dark colors, typography pairing, responsive behavior, and state meanings did not change. The shared status treatment also retains the user-requested removal of the vertical rule beside “Draft ready for review.”

## Guardrail And TDD Evidence

Strict TDD was not applicable to the value-preserving utility rename. The executable token contract was developed test-first:

1. The token-layer test failed while semantic tokens still contained raw colors, then passed after raw values moved into the reference layer.
2. Skeptical review added a failing fixture for a raw color in an ordinary CSS declaration inside the token source; the analyzer was tightened so only `--reference-color-*` declarations may contain raw colors.
3. The exact owner-mapped style budget now passes with 81 findings, down from 107 after all 26 deprecated token aliases were removed.

Real-provider-mode rendering also exposed an E2E startup race: the app accepted requests before the worker completed migrations. Two focused red/green harness tests now require the schema before app startup and stop safely if the migration worker exits. The repair is committed separately as `8f92cbe`.

## Validation

| Check                            | Result                                                                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run validate`               | Passed: check, lint, 9 UI-style tests, 2 E2E-harness tests, boundaries, skill/CDLC validation, coverage, integration, and production build |
| Unit coverage                    | 197/197; 86.33% statements, 76.66% branches, 85.97% functions, 86.26% lines                                                                |
| Integration                      | 242 passed, 2 explicitly gated skips                                                                                                       |
| Import boundaries                | Passed; 242 modules / 190 dependencies                                                                                                     |
| `npm run test:component`         | Passed; 120/120 across 10 files                                                                                                            |
| `npm run check:ui-styles`        | Passed with 81 exactly owned findings and no deprecated-token debt                                                                         |
| Real-provider-mode first-run E2E | Passed 1/1 on desktop and mobile with real Voxtral and Mistral Small 4 adapters configured; no audio/provider request was needed           |
| `git diff --check`               | Passed                                                                                                                                     |

The seeded archive/session visual suites were not claimed as real-provider evidence: the real runtime correctly disables their fake presentation repository and starts with an empty Postgres database. T010 instead uses the accepted sanitized component-rendered substitution below. Existing T007 and US-021 evidence retain ownership of actor-driven and paid-provider terminal paths.

## Product-Surface Evidence

The focused fixture renders production token CSS and the real campaign-status atom with sanitized content. It covers the archive/surface foundation, Chronicle folio, official/draft/processing/blocked labels, warning and failure contrast, record typography/measure, responsive stacking, and visible keyboard focus.

| Theme | Desktop                                                                               | Mobile                                                                              |
| ----- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Light | [Light desktop](US022-T010-token-normalization/token-normalization-light-desktop.png) | [Light mobile](US022-T010-token-normalization/token-normalization-light-mobile.png) |
| Dark  | [Dark desktop](US022-T010-token-normalization/token-normalization-dark-desktop.png)   | [Dark mobile](US022-T010-token-normalization/token-normalization-dark-mobile.png)   |

No raw audio, transcript content, campaign-log content, provider payload, secret, private identifier, or stable private URL appears in the artifacts.

## Review Verdict

Mixed implementation, validation, and rendered product-surface review against `docs/DESIGN.md`, the US-022 story design, the T010 contract, the implementation diff, and all four artifacts: **Pass**.

- Critical findings: none.
- High findings: none.
- Medium findings: none.
- Low findings: none.

Implementation commit: `dc9418f` (`refactor(ui): normalize semantic design tokens`). US022-T011 is next and owns moving product atoms and state variants out of global component selectors into static component-local contracts.
