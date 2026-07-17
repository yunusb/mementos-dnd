# US022-T014B Chronicle Organism Evidence

## Outcome

US022-T014B is complete. Draft review/editing, saved and stale feedback, standard publication, correction drafting, corrected publication, and official Chronicle rendering now have explicit organism ownership. The session template remains the stateful controller and continues to own remote-function orchestration, optimistic refreshes, mode changes, and publication/correction state transitions.

The migration preserves the accepted Editorial Ledger direction:

- Chronicle remains one continuous numbered `01–09` folio with a comfortable reading measure;
- editing opens deliberately, one section at a time, while unsaved text stays visibly non-official;
- stale-save recovery keeps local text present and places all recovery actions next to the conflict;
- publication and corrected publication remain visually distinct from draft work and state exactly what becomes official;
- official records are reading-only, complete, and table-visible without exposing revision or snapshot identifiers.

## Atomic Ownership Contract

- `SessionDraftCampaignLog` owns draft Chronicle reading, section editing, save feedback, stale recovery, and mobile edit actions as a product organism.
- `SessionPublicationPanel`, `SessionCorrectionDraftPanel`, and `SessionCorrectedPublicationPanel` own the standard and corrected official-record workflows as product organisms.
- `SessionOfficialChronicle` owns official-record identity, stable-version status, legacy-body fallback, and the complete numbered Chronicle folio.
- `SessionWorkspaceTemplate` retains behavior orchestration and composes these organisms into Chronicle and History without duplicating their document rendering.
- The raw-audio summary remains a local template snippet; transcript Evidence and version History remain unchanged for T014C.

## TDD And Regression Evidence

The new official Chronicle boundary was test-driven:

1. Red: the focused component spec failed because `SessionOfficialChronicle` did not exist.
2. Green: the organism rendered all nine ordered sections, official identity, legacy-body fallback, and private-safe output in 2/2 tests.
3. Broader green: the moved draft editor and workspace template suites passed 63/63, preserving edit, save, discard, validation, stale conflict, publication, correction, and mobile behavior.

The file moves and controller-to-organism markup relocation were value-preserving presentation changes, so strict TDD was not applicable to those mechanical steps. A four-state composition regression was added after the migration to verify draft publication adjacency, stale focus/recovery, official read-only rendering, and corrected-publication adjacency. The focused organism/composition contract passes 6/6.

## Styling Contract

The exact guardrail remains at three intentionally owned findings, all CSS-class browser locators assigned to T015:

| Category                                | Before | After |
| --------------------------------------- | -----: | ----: |
| Global product selectors                |      0 |     0 |
| Product-layer `!important` declarations |      0 |     0 |
| Dynamic class fragments                 |      0 |     0 |
| CSS-class browser locators              |      3 |     3 |

Chronicle, publication, and correction organisms use static Tailwind utilities, semantic theme tokens, app-owned atoms/molecules, and shadcn-svelte primitives. No global product selector or caller-side stylesheet override was introduced.

## Rendered Product-Surface Evidence

The sanitized component fixture exercises Chronicle presentation only. It performs no authentication, database, campaign-session, remote-provider, or persistence activity.

| State                  | Desktop light                                                       | Desktop dark                                                       | Mobile light                                                       | Mobile dark                                                       |
| ---------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ | ----------------------------------------------------------------- |
| Draft review           | [View](US022-T014B-chronicle-organisms/draft-desktop-light.png)     | [View](US022-T014B-chronicle-organisms/draft-desktop-dark.png)     | [View](US022-T014B-chronicle-organisms/draft-mobile-light.png)     | [View](US022-T014B-chronicle-organisms/draft-mobile-dark.png)     |
| Section editing        | [View](US022-T014B-chronicle-organisms/editing-desktop-light.png)   | [View](US022-T014B-chronicle-organisms/editing-desktop-dark.png)   | [View](US022-T014B-chronicle-organisms/editing-mobile-light.png)   | [View](US022-T014B-chronicle-organisms/editing-mobile-dark.png)   |
| Stale-save recovery    | [View](US022-T014B-chronicle-organisms/stale-desktop-light.png)     | [View](US022-T014B-chronicle-organisms/stale-desktop-dark.png)     | [View](US022-T014B-chronicle-organisms/stale-mobile-light.png)     | [View](US022-T014B-chronicle-organisms/stale-mobile-dark.png)     |
| Official Chronicle     | [View](US022-T014B-chronicle-organisms/official-desktop-light.png)  | [View](US022-T014B-chronicle-organisms/official-desktop-dark.png)  | [View](US022-T014B-chronicle-organisms/official-mobile-light.png)  | [View](US022-T014B-chronicle-organisms/official-mobile-dark.png)  |
| Correction/publication | [View](US022-T014B-chronicle-organisms/corrected-desktop-light.png) | [View](US022-T014B-chronicle-organisms/corrected-desktop-dark.png) | [View](US022-T014B-chronicle-organisms/corrected-mobile-light.png) | [View](US022-T014B-chronicle-organisms/corrected-mobile-dark.png) |

All 20 captures passed automated horizontal-overflow and private-token scans. The stale state was reached through the real component interaction sequence—enter edit mode, change the recap, submit the save action, and receive a fixture-level stale result. The temporary evidence route and renderer were removed after capture.

## Skeptical Product-Surface Review

**Verdict: Pass.** No Critical, High, Medium, or Low findings.

- Draft and official states remain immediately distinguishable through wording, iconography, action availability, and hierarchy rather than color alone.
- The nine-section index is scannable on desktop and becomes a legible ruled folio on mobile without horizontal overflow.
- Editing preserves reading context, exposes only one section editor, and keeps save/discard/return actions reachable on mobile.
- The stale conflict is focused, text-led, and adjacent to three explicit recovery choices; local text stays visible below it.
- Standard and corrected publication panels state version intent, exclusions, saved-draft requirements, and History preservation before the action.
- The official surface removes editing/publication controls and presents one stable table record with no internal identifiers.
- Light and dark themes retain the accepted restrained green/ochre semantics, parchment document surface, and readable contrast.

## Fresh Validation

- `npm run validate` — passed.
  - typecheck: 0 errors and 0 warnings;
  - lint and formatting: passed;
  - UI-style contract: 9/9 tests and 3 exactly owned findings;
  - E2E runtime-harness contracts: 2/2;
  - dependency boundaries: 264 modules and 224 dependencies, no violations;
  - unit coverage: 25 files, 212/212 tests, 86.33% statements, 76.66% branches, 85.97% functions, 86.26% lines;
  - integration: 37 files passed, two provider-gated files skipped; 242 tests passed and two skipped;
  - production build: passed.
- `npm run test:component` — 16 files, 136/136 tests passed.
- Focused official/composition contract — 6/6 passed.
- Twenty desktop/mobile rendered captures — no horizontal overflow or private-token exposure.
- `git diff --check` — passed.

No actual E2E journey was invoked for this presentation-ownership Task. The screenshot renderer was not an E2E test and did not use an AI provider; existing real-provider journey evidence remains the owner of the unchanged campaign-log and publication paths.
