# US022-T014A Session Shell And State Organism Evidence

## Outcome

US022-T014A is complete. The session running head, four-mode navigation, Overview shell, upload, processing/retry, deletion, and unavailable/denied presentation now have explicit organism/template ownership without changing remote functions, state transitions, persistence, or access policy.

The migration preserves the accepted Editorial Ledger direction:

- the running head presents campaign/session identity, current state, and one route back exactly once;
- Overview, Chronicle, Evidence, and History remain mutually exclusive workspace modes;
- upload, active processing, failed recovery, and destructive controls keep state and next action adjacent;
- deletion remains collapsed by default and requires explicit disclosure before its confirmation flow;
- unavailable and denied requests intentionally share one private-safe terminal surface.

## Atomic Ownership Contract

- `SessionRecordHeader` owns campaign/session identity, member context, current record summary, and archive return action.
- `SessionWorkspaceShell` owns the Tabs primitive composition, responsive four-mode navigation, and one-mode-at-a-time content slots.
- `SessionWorkspaceTemplate` retains stateful query/command orchestration and supplies Overview, Chronicle, Evidence, and History content to the shell.
- `SessionAudioUpload`, `SessionProcessingStatus`, `SessionUnpublishedDeletionPanel`, and `SessionUnavailableState` now live as product organisms.
- Chronicle editing/publication and Evidence/History content remain in their current files for T014B and T014C; T014A did not pull those behavior-heavy components into this migration.
- The last global product selector, `.campaign-mode-list`, was removed. The navigation now owns its complete static Tailwind class list.

## TDD Evidence

The stable session-shell and state contract was driven through a focused browser component regression:

1. Red: the focused spec failed because the session-shell evidence fixture did not exist.
2. Green: light and dark contracts passed for the running-head region, campaign/session identity, semantic tab list, default Overview selection, mode switching, and removal of the legacy class dependency.
3. Green expansion: upload labeling, failed-transcription retry, expanded deletion guardrail, and private-safe unavailable/denied behavior passed in the focused state matrix.
4. Broader green: the full existing workspace suite continued to pass after the stateful component became `SessionWorkspaceTemplate` and its shell was extracted.

The file responsibility moves and static Tailwind relocation were mechanical presentation changes rather than new domain behavior. They are covered by focused and full component regressions, dependency-boundary checks, the production build, and rendered review.

## Styling Debt Reduction

The guardrail decreased from 4 to 3 exactly owned findings:

| Category                                | Before | After |
| --------------------------------------- | -----: | ----: |
| Global product selectors                |      1 |     0 |
| Product-layer `!important` declarations |      0 |     0 |
| Dynamic class fragments                 |      0 |     0 |
| CSS-class browser locators              |      3 |     3 |

There is now no product component selector in global CSS, no product-layer `!important`, and no runtime Tailwind fragment. T015 owns the three remaining presentation-class browser locators.

## Rendered Product-Surface Evidence

The matrix uses sanitized component fixtures and contains no provider, database, authentication, campaign-session, or private-material activity:

| State                     | Desktop light                                                            | Desktop dark                                                            | Mobile light                                                            | Mobile dark                                                            |
| ------------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Upload                    | [View](US022-T014A-session-state-organisms/upload-desktop-light.png)     | [View](US022-T014A-session-state-organisms/upload-desktop-dark.png)     | [View](US022-T014A-session-state-organisms/upload-mobile-light.png)     | [View](US022-T014A-session-state-organisms/upload-mobile-dark.png)     |
| Active processing         | [View](US022-T014A-session-state-organisms/processing-desktop-light.png) | [View](US022-T014A-session-state-organisms/processing-desktop-dark.png) | [View](US022-T014A-session-state-organisms/processing-mobile-light.png) | [View](US022-T014A-session-state-organisms/processing-mobile-dark.png) |
| Failed retry              | [View](US022-T014A-session-state-organisms/failed-desktop-light.png)     | [View](US022-T014A-session-state-organisms/failed-desktop-dark.png)     | [View](US022-T014A-session-state-organisms/failed-mobile-light.png)     | [View](US022-T014A-session-state-organisms/failed-mobile-dark.png)     |
| Deletion guardrail (open) | [View](US022-T014A-session-state-organisms/deletion-desktop-light.png)   | [View](US022-T014A-session-state-organisms/deletion-desktop-dark.png)   | [View](US022-T014A-session-state-organisms/deletion-mobile-light.png)   | [View](US022-T014A-session-state-organisms/deletion-mobile-dark.png)   |
| Unavailable / denied      | [View](US022-T014A-session-state-organisms/denied-desktop-light.png)     | [View](US022-T014A-session-state-organisms/denied-desktop-dark.png)     | [View](US022-T014A-session-state-organisms/denied-mobile-light.png)     | [View](US022-T014A-session-state-organisms/denied-mobile-dark.png)     |

All 20 captures passed automated horizontal-overflow and private-token scans. The deletion disclosure was opened only for evidence so its guardrail and safe action could be reviewed; production behavior remains collapsed by default. The temporary evidence route and renderer were removed after capture.

## Skeptical Product-Surface Review

**Verdict: Pass.** No Critical, High, Medium, or Low findings.

- The running head remains compact and places the current state before the workspace modes.
- Desktop and mobile preserve the same four-mode hierarchy; only one mode's content is mounted visibly at a time.
- Upload constraints and privacy guidance stay adjacent to the file control, and the disabled action is visually subordinate.
- Processing and failure rails remain distinguishable without color alone through labels, step state, and next-action copy.
- Retry remains reachable on mobile without exposing provider or technical failure details.
- The expanded deletion state makes scope, official-record protection, and the destructive action explicit; actions stack safely on mobile.
- The unavailable/denied surface reveals no campaign/session identity or private material and offers one safe route back.

## Fresh Validation

- `npm run validate` — passed.
  - typecheck: 0 errors and 0 warnings;
  - lint and formatting: passed;
  - UI-style contract: 9/9 tests and 3 exactly owned findings;
  - E2E runtime-harness contracts: 2/2;
  - dependency boundaries: 260 modules and 216 dependencies, no violations;
  - unit coverage: 25 files, 212/212 tests, 86.33% statements, 76.66% branches, 85.97% functions, 86.26% lines;
  - integration: 37 files passed, two provider-gated files skipped; 242 tests passed and two skipped;
  - production build: passed.
- `npm run test:component` — 14 files, 130/130 tests passed.
- Focused light/dark shell and state-matrix contract — 3/3 passed.
- Twenty desktop/mobile rendered captures — no horizontal overflow or private-token exposure.
- `git diff --check` — passed.

No actual E2E journey was invoked for this presentation-ownership Task. The screenshot renderer was not an E2E test and did not use an AI provider; existing real-provider journey evidence remains the owner of the unchanged processing path.
