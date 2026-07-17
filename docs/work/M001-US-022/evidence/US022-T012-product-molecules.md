# US022-T012 Product Molecule Ownership Evidence

## Outcome

US022-T012 is complete. Repeated Campaign Record alerts, record surfaces, field notes, status/action summaries, and indexed ledger rows now belong to app-owned molecules with explicit roles and static Tailwind variants.

The migration preserves the accepted Editorial Ledger direction:

- alerts remain reserved for meaningful state and use text to communicate tone;
- record content keeps its warm editorial surface without becoming a generic nested card;
- field notes use a restrained inset treatment owned by the component;
- publication actions retain their existing copy, hierarchy, and behavior;
- indexed ledger rows keep their compact archival rhythm on desktop and mobile.

## Implementation Contract

- `CampaignAlert` wraps the shadcn Alert primitive and requires an explicit product tone while preserving an explicit accessible role.
- `CampaignRecordSurface` owns the recurring record and plain surface variants without a global product selector.
- `CampaignFieldNote` owns the field-note border, surface, typography, and spacing contract.
- `CampaignStatusActionSummary` owns the repeated publication state, summary, body, and action composition while callers retain their behavior and copy.
- `CampaignLedgerRow` owns the indexed gutter/content layout; `SessionLedgerRow` composes it rather than duplicating its shell.
- `campaign-molecule-variants.ts` contains only complete, statically discoverable Tailwind class maps.
- The Campaign Record feature no longer imports the shadcn Alert primitive directly outside the app-owned `CampaignAlert` molecule.

## TDD Evidence

The stable molecule contracts were driven through focused browser component tests:

1. Red: the focused spec failed because the molecule evidence fixture did not exist.
2. Green: the light and dark contracts passed for alert roles and tones, record-surface treatment, field-note treatment, and publication summary semantics.
3. Red: the expanded contract failed because the indexed ledger row was not rendered.
4. Green: the new `CampaignLedgerRow` and migrated `SessionLedgerRow` passed the semantic list-item and accessible-label contract.

The mechanical relocation of already accepted layout utilities and existing publication behavior was not suitable for strict behavior-first TDD. Existing component regressions, the production build, and rendered inspection cover that work.

## Styling Debt Reduction

The guardrail decreased from 46 to 9 exactly owned findings:

| Category                                | Before | After |
| --------------------------------------- | -----: | ----: |
| Global product selectors                |     17 |     4 |
| Product-layer `!important` declarations |     24 |     0 |
| Dynamic class fragments                 |      0 |     0 |
| CSS-class browser locators              |      5 |     5 |

All 13 T012-owned global selectors and all 24 remaining product-layer `!important` declarations are gone. The four remaining selectors belong to the later archive/session organism tasks; the five CSS-class locators belong to T015.

## Rendered Product-Surface Evidence

Sanitized static fixtures were rendered without provider, database, authentication, or campaign-session activity:

- [Desktop light](US022-T012-product-molecules/desktop-light.png)
- [Desktop dark](US022-T012-product-molecules/desktop-dark.png)
- [Mobile light](US022-T012-product-molecules/mobile-light.png)
- [Mobile dark](US022-T012-product-molecules/mobile-dark.png)

The temporary evidence route was removed after capture. The fixture and its browser component contract remain reusable.

## Skeptical Product-Surface Review

**Verdict: Pass.** No Critical, High, Medium, or Low findings.

- Alert meaning is explicit in visible text and programmatic role, not dependent on color.
- The record surface and field note maintain the editorial hierarchy without nested-card noise.
- The publication summary keeps status, explanation, and action visually distinct in both themes.
- The indexed ledger row retains a stable gutter/content relationship and reflows cleanly at a `390 × 844` mobile viewport.
- Light and dark specimens retain readable contrast, focusable actions, and the accepted Newsreader/Public Sans role split.
- The evidence uses sanitized fictional campaign material and exposes no private content, provider data, or credentials.

## Fresh Validation

- `npm run validate` — passed.
  - typecheck: 0 errors and 0 warnings;
  - UI-style contract: 9/9 tests and 9 exactly owned findings;
  - E2E runtime-harness contracts: 2/2;
  - dependency boundaries: 254 modules and 212 dependencies, no violations;
  - unit coverage: 25 files, 212/212 tests, 86.33% statements, 76.66% branches, 85.97% functions, 86.26% lines;
  - integration: 37 files passed, two provider-gated files skipped; 242 tests passed and two skipped;
  - production build: passed.
- `npm run test:component` — 12 files, 124/124 tests passed.
- Focused light/dark molecule component contract — 2/2 passed.
- `git diff --check` — passed.

No actual E2E journey was invoked for this presentation-only Task. The screenshot renderer was not an E2E test and did not use an AI provider; the real-provider journey remains unchanged and provider-gated.
