# US022-T011 Product Atom Ownership Evidence

## Outcome

US022-T011 is complete. Campaign Record status, icon, editorial typography, kicker/metadata, document-section title, and semantic state presentation now belong to app-owned static Tailwind variants rather than global product selectors.

The migration preserves the accepted Editorial Ledger direction:

- routine state labels remain compact text, not shadcn pill badges;
- the `Draft ready for review` label has no vertical rule, border, or tinted background;
- icon tokens remain inline and unboxed;
- Newsreader continues to identify record titles and prose while Public Sans identifies product state and metadata;
- official, draft, processing, supporting, and blocked meaning remains explicit in text instead of depending on color alone.

## Implementation Contract

- `campaign-atom-variants.ts` owns complete static tone, size, typography, and state-surface maps.
- The configured `tailwind-variants` merger understands the project-owned font-weight, text-size, leading, and tracking tokens, preventing custom token utilities from being merged as the wrong Tailwind class group.
- `CampaignStatusBadge` and `CampaignIconToken` consume explicit `tone` and `size` variants; neither constructs a runtime Tailwind fragment.
- Editorial title/copy, kicker, metadata, and document-section call sites consume the shared variant functions with intentionally merged local refinements.
- Shared state surfaces consume an explicit tone map. T012 may wrap recurring Alert composition without reintroducing global selectors.
- Dead `.campaign-binder-label` and `.campaign-source-chip` compatibility selectors were removed.

## TDD Evidence

Strict TDD was used for the stable variant contracts:

1. Red: the focused unit spec failed because `campaign-atom-variants` did not exist.
2. Green: 15 tests passed for all five tones, all three icon sizes, each typography role, complete state-surface roles, static class detection, and caller-class conflict merging.
3. Red: the browser component spec failed because the rendered atom fixture did not exist.
4. Green: two light/dark browser component tests passed, asserting text-based tone semantics, unboxed/transparent status and icon treatment, exact icon sizes, and the Newsreader/Public Sans role split.

The mechanical relocation of already accepted visual utilities was not a new behavior suitable for stricter test-first implementation. It is covered by the focused component suite, production build, and rendered inspection.

## Styling Debt Reduction

The guardrail decreased from 81 to 46 exactly owned findings:

| Category                                | Before | After |
| --------------------------------------- | -----: | ----: |
| Global product selectors                |     30 |    17 |
| Product-layer `!important` declarations |     44 |    24 |
| Dynamic class fragments                 |      2 |     0 |
| CSS-class browser locators              |      5 |     5 |

All 13 T011-owned global selectors, all 20 associated `!important` declarations, and both runtime tone fragments are gone.

## Rendered Product-Surface Evidence

Sanitized static fixtures were rendered without provider, database, authentication, or campaign-session activity:

- [Desktop light](US022-T011-product-atoms/desktop-light.png)
- [Desktop dark](US022-T011-product-atoms/desktop-dark.png)
- [Mobile light](US022-T011-product-atoms/mobile-light.png)
- [Mobile dark](US022-T011-product-atoms/mobile-dark.png)

The temporary evidence route was removed after capture. The fixture and its browser component contract remain reusable.

## Skeptical Product-Surface Review

**Verdict: Pass.** No Critical, High, Medium, or Low findings.

- Status meaning remains present in label text and does not depend on hue.
- No status uses a pill, vertical accent rule, enclosing tile, or decorative background.
- Icon tones and sizes are visibly distinct while every icon remains unboxed.
- Light and dark specimens preserve readable semantic separation.
- Desktop and `390 × 844` mobile evidence share the same hierarchy and typography rather than presenting mobile as a compressed fallback.
- The evidence uses sanitized fictional campaign material and exposes no private content, provider data, or credentials.

## Fresh Validation

- `npm run validate` — passed.
  - typecheck: 0 errors and 0 warnings;
  - UI-style contract: 9/9 tests and 46 exactly owned findings;
  - E2E runtime-harness contracts: 2/2;
  - dependency boundaries: 246 modules and 199 dependencies, no violations;
  - unit coverage: 25 files, 212/212 tests, 86.33% statements, 76.66% branches, 85.97% functions, 86.26% lines;
  - integration: 37 files passed, two provider-gated files skipped; 242 tests passed and two skipped;
  - production build: passed.
- `npm run test:component` — 11 files, 122/122 tests passed.
- Focused atom unit contract — 15/15 passed.
- Focused light/dark atom component contract — 2/2 passed.
- `git diff --check` — passed.

No actual E2E journey was invoked for this presentation-only Task. The screenshot renderer was not an E2E test and did not use an AI provider; existing real-provider journey evidence remains the owner of the unchanged product flow.
