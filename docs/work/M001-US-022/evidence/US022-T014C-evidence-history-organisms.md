# US022-T014C Evidence And History Organism Evidence

## Outcome

US022-T014C is complete. Transcript Evidence and official-record History now have explicit organism ownership without changing transcript search/correction, speaker mapping, publication snapshots, version loading, correction rules, or access behavior.

The migration preserves the accepted Editorial Ledger direction:

- Evidence remains supporting material under its own workspace mode and never outranks Chronicle;
- long transcripts remain progressively disclosed, while search and correction utilities stay adjacent to transcript context;
- History presents the current table-visible version first and keeps older official records unchanged and collapsed by default;
- corrected-version origin is explained in table language without exposing record, revision, or snapshot identifiers;
- desktop and mobile keep the same content order with a flat, scan-friendly ledger rhythm.

## Atomic Ownership Contract

- `SessionDraftTranscript` owns transcript state, progressive disclosure, time/speaker rows, search, text correction, speaker-label mapping, and private-safe failure feedback as a product organism.
- `SessionRecordVersionHistory` owns history loading, current/corrected version emphasis, duplicate protection, older-version disclosure, origin labels, and denied/unavailable feedback as a product organism.
- `SessionWorkspaceTemplate` retains the Evidence/History mode orchestration, optimistic history inputs, correction entry composition, and all remote-function wiring.
- Chronicle organisms remain unchanged from T014B; no transcript or version behavior was pulled into the session controller.

## TDD And Regression Evidence

The History organism boundary was test-driven:

1. Red: the focused History spec failed because the organism path did not exist.
2. Green: current corrected version ordering, collapsed older official versions, expanded bodies, private identifier concealment, and denied feedback passed in 2/2 tests.
3. Broader green: the moved transcript and workspace template suites passed together with the new History contract, 68/68.

The component moves were mechanical ownership changes, so strict TDD was not applicable to the file relocation itself. A three-state composition regression was added after migration for progressive transcript disclosure, in-Evidence search, and current/older History grouping. The focused History/composition contract passes 5/5.

## Styling Contract

The exact guardrail remains at three intentionally owned findings, all CSS-class browser locators assigned to T015:

| Category                                | Before | After |
| --------------------------------------- | -----: | ----: |
| Global product selectors                |      0 |     0 |
| Product-layer `!important` declarations |      0 |     0 |
| Dynamic class fragments                 |      0 |     0 |
| CSS-class browser locators              |      3 |     3 |

Evidence and History organisms use static Tailwind utilities, semantic theme tokens, app-owned atoms/molecules, and shadcn-svelte primitives. No global product selector or caller-side stylesheet override was introduced.

## Rendered Product-Surface Evidence

The sanitized component fixture exercises Evidence/History presentation only. It performs no authentication, database, campaign-session, remote-provider, or persistence activity.

| State                    | Desktop light                                                                     | Desktop dark                                                                     | Mobile light                                                                     | Mobile dark                                                                     |
| ------------------------ | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Evidence folded          | [View](US022-T014C-evidence-history-organisms/evidence-folded-desktop-light.png)  | [View](US022-T014C-evidence-history-organisms/evidence-folded-desktop-dark.png)  | [View](US022-T014C-evidence-history-organisms/evidence-folded-mobile-light.png)  | [View](US022-T014C-evidence-history-organisms/evidence-folded-mobile-dark.png)  |
| Evidence fully disclosed | [View](US022-T014C-evidence-history-organisms/evidence-open-desktop-light.png)    | [View](US022-T014C-evidence-history-organisms/evidence-open-desktop-dark.png)    | [View](US022-T014C-evidence-history-organisms/evidence-open-mobile-light.png)    | [View](US022-T014C-evidence-history-organisms/evidence-open-mobile-dark.png)    |
| Evidence search results  | [View](US022-T014C-evidence-history-organisms/evidence-search-desktop-light.png)  | [View](US022-T014C-evidence-history-organisms/evidence-search-desktop-dark.png)  | [View](US022-T014C-evidence-history-organisms/evidence-search-mobile-light.png)  | [View](US022-T014C-evidence-history-organisms/evidence-search-mobile-dark.png)  |
| Current History          | [View](US022-T014C-evidence-history-organisms/history-current-desktop-light.png)  | [View](US022-T014C-evidence-history-organisms/history-current-desktop-dark.png)  | [View](US022-T014C-evidence-history-organisms/history-current-mobile-light.png)  | [View](US022-T014C-evidence-history-organisms/history-current-mobile-dark.png)  |
| Older History disclosed  | [View](US022-T014C-evidence-history-organisms/history-expanded-desktop-light.png) | [View](US022-T014C-evidence-history-organisms/history-expanded-desktop-dark.png) | [View](US022-T014C-evidence-history-organisms/history-expanded-mobile-light.png) | [View](US022-T014C-evidence-history-organisms/history-expanded-mobile-dark.png) |

All 20 captures passed automated horizontal-overflow and private-token scans. Disclosure and search states were reached through their real component controls. The temporary evidence route and renderer were removed after capture.

## Skeptical Product-Surface Review

**Verdict: Pass.** No Critical, High, Medium, or Low findings.

- The running head and active Evidence/History mode retain session orientation without repeating private identifiers.
- Transcript copy explicitly states that Evidence is supporting and non-official; draft status is not communicated by color alone.
- Folded transcript evidence shows enough context to judge relevance and exposes one clear disclosure control.
- Search results stay inside the transcript surface, preserve time/speaker context, and remain usable on mobile without horizontal overflow.
- Speaker mapping and text correction are visually secondary utilities with full-width mobile actions.
- History uses a current-first ledger, clear corrected-origin language, and one disclosure for older immutable versions.
- Expanded History stays compact and readable on mobile while preserving version, title, publication date, body, and origin hierarchy.
- Light and dark themes retain readable contrast and restrained semantic color.

## Fresh Validation

- `npm run validate` — passed.
  - typecheck: 0 errors and 0 warnings;
  - lint and formatting: passed;
  - UI-style contract: 9/9 tests and 3 exactly owned findings;
  - E2E runtime-harness contracts: 2/2;
  - dependency boundaries: 267 modules and 229 dependencies, no violations;
  - unit coverage: 25 files, 212/212 tests, 86.33% statements, 76.66% branches, 85.97% functions, 86.26% lines;
  - integration: 37 files passed, two provider-gated files skipped; 242 tests passed and two skipped;
  - production build: passed.
- `npm run test:component` — 18 files, 141/141 tests passed.
- Focused History/composition contract — 5/5 passed.
- Twenty desktop/mobile rendered captures — no horizontal overflow or private-token exposure.
- `git diff --check` — passed.

No actual E2E journey was invoked for this presentation-ownership Task. The screenshot renderer was not an E2E test and did not use an AI provider; existing real-provider and durable reload evidence remain the owners of the unchanged transcript and version paths.
