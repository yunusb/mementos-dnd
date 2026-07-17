# US022-T013 Common And Archive Ownership Evidence

## Outcome

US022-T013 is complete. Common route states and Campaign Record archive composition now follow explicit Atomic Design ownership: atoms and molecules provide stable product roles, organisms own interactive archive sections, templates own page composition, and SvelteKit routes retain query/orchestration responsibility.

The migration preserves the accepted Editorial Ledger direction:

- the archive stays a flat, indexed working record rather than a dashboard or card grid;
- campaign identity, membership context, and one next action lead each surface;
- loading, first-run, empty, and denied states use the same rules, typography, and responsive rhythm as the archive;
- private-safe denial copy exposes no campaign title, identifier, or material;
- desktop and mobile retain the same hierarchy instead of treating mobile as a compressed fallback.

## Atomic Ownership Contract

- `common/atoms`, `common/molecules`, `common/organisms`, and `common/templates` now identify shared presentation responsibility explicitly.
- `campaign-record/atoms`, `campaign-record/molecules`, `campaign-record/organisms`, and `campaign-record/templates` now separate reusable product roles from page composition.
- `CampaignArchiveShell` owns the complete Tailwind shell and frame styling. The legacy archive selectors and their dead pseudo-element rule are gone.
- `CampaignStart` composes the shared `CampaignLedgerRow` molecule instead of maintaining a second indexed-row shell.
- `RouteLoadingState` and `RouteMessageState` use flat ruled Editorial Ledger treatment. The generic route-state Card composition was removed because Card semantics did not fit the information hierarchy.
- `CampaignPageTemplate` and `CampaignOverviewTemplate` make template responsibility explicit while route files continue to own remote query branching and command refresh orchestration.
- Two affected Playwright helpers now locate the unique page `main` landmark rather than a presentation class.

## TDD Evidence

The common/archive presentation contract was driven through a focused browser component regression:

1. Red: the focused spec failed because the archive-composition evidence fixture did not exist.
2. Green: three light/dark and state-matrix tests passed for shell ownership, the visible campaign ledger, accessible record actions, first-run creation, loading status, empty-session creation, and denied-state recovery.
3. Broader green: the full component suite passed after the existing campaign-title link assertion was made exact, preserving both the title link and the newly explicit action label.

The directory responsibility moves and static Tailwind relocation were mechanical presentation changes rather than new domain behavior. They are covered by the focused component contract, dependency-boundary check, production build, and rendered review.

## Styling Debt Reduction

The guardrail decreased from 9 to 4 exactly owned findings:

| Category                                | Before | After |
| --------------------------------------- | -----: | ----: |
| Global product selectors                |      4 |     1 |
| Product-layer `!important` declarations |      0 |     0 |
| Dynamic class fragments                 |      0 |     0 |
| CSS-class browser locators              |      5 |     3 |

All three T013-owned archive selectors and both browser locators affected by their removal are gone. The remaining global selector belongs to T014A; the remaining presentation-class locators belong to T015.

## Rendered Product-Surface Evidence

The matrix uses sanitized static fixtures and contains no provider, database, authentication, campaign-session, or private-material activity:

| State     | Desktop light                                                 | Desktop dark                                                 | Mobile light                                                 | Mobile dark                                                 |
| --------- | ------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------ | ----------------------------------------------------------- |
| Archive   | [View](US022-T013-common-archive/archive-desktop-light.png)   | [View](US022-T013-common-archive/archive-desktop-dark.png)   | [View](US022-T013-common-archive/archive-mobile-light.png)   | [View](US022-T013-common-archive/archive-mobile-dark.png)   |
| First run | [View](US022-T013-common-archive/first-run-desktop-light.png) | [View](US022-T013-common-archive/first-run-desktop-dark.png) | [View](US022-T013-common-archive/first-run-mobile-light.png) | [View](US022-T013-common-archive/first-run-mobile-dark.png) |
| Loading   | [View](US022-T013-common-archive/loading-desktop-light.png)   | [View](US022-T013-common-archive/loading-desktop-dark.png)   | [View](US022-T013-common-archive/loading-mobile-light.png)   | [View](US022-T013-common-archive/loading-mobile-dark.png)   |
| Empty     | [View](US022-T013-common-archive/empty-desktop-light.png)     | [View](US022-T013-common-archive/empty-desktop-dark.png)     | [View](US022-T013-common-archive/empty-mobile-light.png)     | [View](US022-T013-common-archive/empty-mobile-dark.png)     |
| Denied    | [View](US022-T013-common-archive/denied-desktop-light.png)    | [View](US022-T013-common-archive/denied-desktop-dark.png)    | [View](US022-T013-common-archive/denied-mobile-light.png)    | [View](US022-T013-common-archive/denied-mobile-dark.png)    |

All 20 captures passed an automated horizontal-overflow check. The temporary evidence route and renderer were removed after capture; the sanitized fixture remains as a reusable component contract.

## Skeptical Product-Surface Review

**Verdict: Pass.** No Critical, High, Medium, or Low findings.

- Archive rows preserve a stable indexed gutter, clear record identity, member-safe context, and one contextual action.
- The first-run and empty-session forms place the promised next action in the first viewport without explanatory-panel bloat.
- Loading treatment resembles the archive ledger structure and communicates its state through an accessible status label.
- Denied treatment is private-safe, visually calm, and provides one clear route back without a generic floating card.
- Light and dark themes preserve the Newsreader/Public Sans role split and readable rule/content contrast.
- Mobile actions remain reachable, form controls use the available width, and no inspected surface clips or horizontally overflows.

## Fresh Validation

- `npm run validate` — passed.
  - typecheck: 0 errors and 0 warnings;
  - lint and formatting: passed;
  - UI-style contract: 9/9 tests and 4 exactly owned findings;
  - E2E runtime-harness contracts: 2/2;
  - dependency boundaries: 256 modules and 214 dependencies, no violations;
  - unit coverage: 25 files, 212/212 tests, 86.33% statements, 76.66% branches, 85.97% functions, 86.26% lines;
  - integration: 37 files passed, two provider-gated files skipped; 242 tests passed and two skipped;
  - production build: passed.
- `npm run test:component` — 13 files, 127/127 tests passed.
- Focused light/dark and state-matrix archive contract — 3/3 passed.
- Twenty desktop/mobile rendered captures — no horizontal overflow.
- `git diff --check` — passed.

No actual E2E journey was invoked for this presentation-ownership Task. The screenshot renderer was not an E2E test and did not use an AI provider; existing real-provider journey evidence remains the owner of the unchanged product behavior.
