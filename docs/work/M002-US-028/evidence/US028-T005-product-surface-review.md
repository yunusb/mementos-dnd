# US028-T005 Product-Surface Review

## Scope

`US028-T005` protects dirty Chronicle and correction work when the reload-based locale switch would replace the active editor. It adds localized save-and-continue, keep-editing, and explicit discard decisions; preserves the selected session mode through a same-tab reload; and keeps retained audio, processing state, published records, and private/generated content outside the locale preference boundary.

The task also repairs the active correction-draft revision pointer after a successful save. Without that persistence update, a locale reload could reopen the correction at its original revision even though the save command had succeeded.

## Primary User Flow Evidence

An invited table member opened the real local session workspace in English, started a correction from the latest official record, edited private Chronicle text, and requested French. `Keep editing` returned focus to the language control and retained the unsaved text. The member requested French again in mobile dark mode, chose `Save and continue`, and arrived on the same private route, theme, and Chronicle mode with the saved correction visible. A second reload proved that the new correction revision was durable. The member then made another private edit and used the French destructive decision to return to English; only that explicitly discarded edit disappeared, while the saved correction and unchanged official record remained visible.

A separate member journey changed an actively transcribing session from English to French without showing a warning, restarting work, changing the private retained-audio filename, or leaving the processing state.

Locale changes wrote only the Paraglide locale cookie unless the member explicitly chose the ordinary Chronicle save action. They did not translate or rewrite Chronicle prose, official publication content, transcript content, raw-audio facts, processing records, or private storage references.

## Rendered Evidence

| Locale / viewport / theme | Decision state    | Artifact                                                                          |
| ------------------------- | ----------------- | --------------------------------------------------------------------------------- |
| English, 1280×900, light  | Keep editing      | [desktop English confirmation](US028-T005-desktop-en-light-keep-editing.png)      |
| English, 390×844, dark    | Save and continue | [mobile English confirmation](US028-T005-mobile-en-dark-save-before-switch.png)   |
| French, 390×844, dark     | Explicit discard  | [mobile French confirmation](US028-T005-mobile-fr-dark-discard-before-switch.png) |

The screenshots use sanitized seeded material, disable transition animations, hide the caret, and assert no horizontal document overflow before capture.

## Validation Evidence

- Red/green locale coordinator tests: 4 passing, including guard rejection, successful application, and duplicate-request suppression.
- Confirmation molecule tests: 2 passing, covering complete French accessible copy, absence of flags/private content, and all actions disabled during save.
- Chronicle editor tests: 24 passing, including keep, explicit discard, save-and-continue, stale-save preservation, validation, conflict, and private-value serialization.
- Workspace interaction tests: 2 focused tests passing with 41 unrelated cases skipped, covering same-tab mode restoration and active-correction dirty-state guarding.
- Correction persistence adapter contract: 7 passing across fake and Drizzle implementations, including the saved active-revision pointer and unchanged official record.
- Full unit suite: 227 passing.
- Full integration suite: 246 passing with 2 intentional skips.
- Isolated Playwright production-stack flow: 2 passing terminal journeys over local Postgres, normal remote commands, Better Auth test identity, SSR reload, cookie persistence, retained audio, and processing state.
- Localization/style guards: 696 compatible messages, zero hardcoded app-owned messages, zero UI-style debt findings, 2 catalog tests, 6 copy-boundary tests, and 9 style-boundary tests passing.
- `npm run check`, `npm run lint`, `npm run check:boundaries`, and `npm run build` pass.

The aggregate `npm run test:component` command was also attempted. Its shared Chromium run timed out six unchanged `session-processing-status` cases at 15 seconds each before reaching a stable aggregate result, so it is not reported as passing. Every T005-owned component behavior passes in an isolated browser-component run, and both production-stack browser journeys pass. This is a Low, non-product validation-infrastructure caveat rather than evidence of a T005 behavior failure.

## Review Verdict

Reviewed against `docs/DESIGN.md`, `docs/work/M002-US-028/DESIGN.md`, the implementation and product-surface rubrics, the implementation diff, and all three rendered artifacts.

- The interruption is a compact app-owned molecule built from the standard alert-dialog and button primitives; it does not introduce product selectors, raw colors, inline styles, flags, or a second design language.
- The serif title, sans-led body/actions, hairline separation, semantic destructive tone, and restrained surface remain within the `Editorial Ledger` direction.
- Save and keep actions share the primary decision row on desktop. The explicit destructive option stays visually subordinate and moves into a safe stacked order on mobile.
- French copy wraps without truncating essential controls, leaving the viewport, or obscuring the underlying private editor context.
- Visible labels and accessible names use the active locale. The alert-dialog owns focus while open; `Keep editing` restores focus to the language control; save prevents duplicate decisions.
- Stale or failed saves keep the dialog and private local text present. No locale application occurs until the member resolves the save issue or makes another explicit decision.
- Route, theme, selected session mode, locale cookie, saved correction revision, official record, retained audio, and processing state are asserted at their real local boundaries.

Verdict: **Pass for US028-T005**. No unresolved Critical, High, or Medium implementation or product-surface finding. The aggregate component-runner caveat is Low and does not replace or weaken the clean isolated component and terminal browser evidence. `US028-T006` remains dependent on the outstanding M002 allowance and operator UI tasks before the complete French/English product claim can be reviewed.
