# US022-T003 Entry, Capture, And Vocabulary UX

Date: 2026-06-21

Task: `US022-T003`

Verdict: Pass with follow-ups. This completes campaign entry, session ledger, capture/upload, and vocabulary-support hardening only; it does not claim final US-022 readiness.

## Scope

This task hardens the early M001 member journey after the DnD-native foundation from `US022-T002`: campaign entry, session creation, session ledger scanning, audio capture/upload states, upload validation, and vocabulary hints.

Primary user flow reviewed: an authenticated invited table member opens the campaign archive, creates or selects a campaign, creates a session, selects a recording, sees unsupported-format validation when applicable, uploads a supported recording, and lands on a clear accepted-upload or review-ready terminal state with vocabulary support kept secondary.

## Implementation Summary

- Reworked campaign entry from a generic campaign list into a campaign archive sequence with table-record steps and DnD-native ledger language.
- Added `SessionLedgerRow` as a reusable molecule for compact, scannable session rows with material state, official-record state, and next action.
- Moved session creation into a repeatable "Log the next session" panel so tables can add the next game night without losing the existing ledger.
- Rebalanced the campaign overview into a main ledger column plus supporting vocabulary aside on desktop, while preserving a single readable mobile stack.
- Reworked session audio upload into a capture panel with accepted formats, private-audio cue, selected-file summary, unsupported-format validation, and accepted-upload next-step copy.
- Prioritized the upload panel above lower-priority session controls only for awaiting-upload sessions; active or failed processing states remain led by the processing status.
- Reframed vocabulary hints as table vocabulary that supports processing rather than competing with session records.
- Lightly aligned the Better Auth panel with the campaign archive register without changing auth behavior.
- Extended the US-022 Playwright evidence flow to assert and capture unsupported audio format validation before the accepted upload path.

## Evidence Matrix

Light mode evidence: `docs/work/M001-US-022/evidence/US022-T003-entry-capture-ux-light/`

Dark mode evidence: `docs/work/M001-US-022/evidence/US022-T003-entry-capture-ux-dark/`

Representative T003 screenshots in each folder:

- `entry-first-run-desktop.png`
- `entry-first-run-mobile.png`
- `entry-created-campaign-desktop.png`
- `entry-created-campaign-mobile.png`
- `campaign-ledger-desktop.png`
- `campaign-ledger-mobile.png`
- `capture-upload-ready-desktop.png`
- `capture-upload-ready-mobile.png`
- `capture-upload-validation-desktop.png`
- `capture-upload-validation-mobile.png`
- `capture-upload-accepted-desktop.png`
- `capture-upload-accepted-mobile.png`
- `processing-retry-mobile.png`
- `non-member-denial-mobile.png`

## Validation

Passed:

```bash
npm run check
npm run lint
npm run check:boundaries
npm run test:component
npm run validate:cdlc
git diff --check
```

Passed light-mode rendered evidence:

```bash
PLAYWRIGHT_SKIP_STACK=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:56113 US022_WRITE_BASELINE_EVIDENCE=true US022_EVIDENCE_SUBDIR=US022-T003-entry-capture-ux-light US022_EVIDENCE_THEME=light E2E_PROVIDER=fake E2E_AUTH_MODE=fake_local npx playwright test e2e/tests/campaign-record/campaign-workspace-ux-baseline.spec.ts --reporter=line
```

Passed dark-mode rendered evidence:

```bash
PLAYWRIGHT_SKIP_STACK=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:56113 US022_WRITE_BASELINE_EVIDENCE=true US022_EVIDENCE_SUBDIR=US022-T003-entry-capture-ux-dark US022_EVIDENCE_THEME=dark E2E_PROVIDER=fake E2E_AUTH_MODE=fake_local npx playwright test e2e/tests/campaign-record/campaign-workspace-ux-baseline.spec.ts --reporter=line
```

TDD status: not applicable as strict TDD. This task changes Svelte presentation hierarchy and browser evidence coverage, not framework-free core behavior or domain policy. Existing component tests cover affected presentation contracts; focused Playwright assertions cover unsupported-format validation and accepted-upload terminal states.

Runtime substitution: evidence used host-only fake-local auth/provider data and sanitized seeded campaign materials. This is acceptable for T003 UI hardening; `US022-T007` still owns the final dynamic-port evidence matrix and any fake-auth substitution ledger.

## Product-Surface Review

**Review target:** US022-T003 uncommitted implementation, focused Playwright evidence, and rendered desktop/mobile screenshots.

**Review mode:** Product surface + implementation + validation.

**Source intent:** `docs/DESIGN.md`, `docs/work/M001-US-022/DESIGN.md`, US-022 acceptance criteria, and `docs/work/M001-US-022/TASKS.md`.

**Verdict:** Pass with follow-ups.

**Findings:**

- Medium: T003 does not close state-heavy processing, retry, deletion, stale, unavailable, non-member, and unauthenticated surface quality. The refreshed evidence confirms failed processing now leads with recovery state instead of upload, but detailed rare-state hardening remains owned by `US022-T004`.
- Medium: T003 does not close long review, publication, correction, version-history, or internal-looking revision/reference identifier issues. Those remain owned by `US022-T005` and `US022-T006`.
- Low: evidence remains host-only fake-local for speed. This is acceptable for T003, but Docker-backed dynamic-port final evidence remains owned by `US022-T007`.
- Low: campaign/session titles are still whatever the fixture or user provides; T003 removes repeated internal labels from the ledger row, but final review should still check that normal member surfaces do not rely on story-number-like fixture names.

**Traceability:**

| Acceptance criterion                                                             | T003 status                                                                                                                               |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| AC1: campaign/session identity, material state, primary action, terminal outcome | Advanced for entry, ledger, capture, validation, accepted upload, and vocabulary support. Review/publication surfaces remain later Tasks. |
| AC2: DnD-leaning product register                                                | Advanced through campaign archive, table record timeline, capture step, private raw-audio, field-note, and table vocabulary language.     |
| AC3: campaign-log primary, transcript supporting                                 | Not owned by T003 beyond accepted-upload next-step copy. Detailed review hierarchy remains `US022-T005`.                                  |
| AC4: mobile long-review ergonomics                                               | Advanced for entry/capture mobile ordering only. Long review remains `US022-T005`.                                                        |
| AC5: rare states clear and private                                               | Advanced for unsupported upload, accepted upload, vocabulary empty/loading, and non-member screenshot coverage. Rare matrix remains T004. |
| AC6: final evidence and review                                                   | Not owned by T003. Final matrix and readiness verdict remain `US022-T007` and `US022-T008`.                                               |

**Missing evidence:** final dynamic Docker-backed E2E, complete rare-state matrix, long mobile review progressive disclosure, publication/correction version-history hardening, stale save conflict, and final US-022 review.

**Risks / assumptions:** T003 keeps upload behavior unchanged and validates UI states through fake-local browser flows. Passing T003 does not imply M001 UI/UX is top notch overall; it proves the entry/capture slice is materially improved and safe to hand off to T004.

**Recommended next skill:** `svelte-5` and `shadcn-svelte` for `US022-T004`, followed by `review`.
