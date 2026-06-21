# US022-T006A Adventurer's Dossier Component Depth

Date: 2026-06-22

Task: `US022-T006A`

Verdict: Pass with follow-ups. This completes the mockup-driven component-depth UI refresh only; final US-022 feature-flow evidence and final product-surface readiness remain `US022-T007` and `US022-T008`.

## Scope

Primary user flow reviewed: an invited table member opens the campaign workspace, moves through campaign entry, session capture, processing/retry, review, official publication/history, correction, deletion, and denied/unavailable states, and sees a coherent `Adventurer's Dossier` product surface without changed M001 behavior or new product scope.

## Implementation Summary

- Added semantic campaign sheet variables for parchment, sheet lines, ink, seal, and seal-soft roles in `src/routes/layout.css`.
- Added reusable presentation vocabulary: `campaign-record-sheet`, `campaign-binder-tab`, `campaign-source-chip`, `campaign-evidence-row`, and stronger `campaign-status-badge`/`campaign-icon-token` treatments.
- Applied the record-sheet treatment across campaign entry, session ledger/upload, vocabulary, processing, review, publication, correction, history, deletion, and unavailable/denied surfaces.
- Reframed the app shell label from `Campaign Archive` to `Adventurer's Dossier` while preserving the existing product IA and route behavior.
- Kept the campaign log as the primary document artifact and transcript rows as supporting evidence.

## Evidence Matrix

Light mode evidence: `docs/work/M001-US-022/evidence/US022-T006A-adventurers-dossier-component-depth-light/`

Dark mode evidence: `docs/work/M001-US-022/evidence/US022-T006A-adventurers-dossier-component-depth-dark/`

Representative screenshots in each folder:

- `entry-first-run-desktop.png`
- `capture-upload-ready-mobile.png`
- `processing-retry-mobile.png`
- `session-review-desktop.png`
- `session-review-mobile.png`
- `publication-history-mobile.png`
- `version-history-expanded-mobile.png`
- `non-member-denial-mobile.png`

The evidence folders also include the broader US-022 journey screenshots for capture validation, accepted upload, processing stages, retry unavailable, deletion/unavailable, unauthenticated denial, correction draft, corrected publication, stale-save conflict, transcript disclosure, and saved/unsaved review states.

## Validation

Passed:

```bash
npm run check
npm run lint
npm run test:component
npm run check:boundaries
npm run validate:cdlc
git diff --check
```

Passed light-mode rendered evidence:

```bash
PLAYWRIGHT_SKIP_STACK=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:56115 US022_WRITE_BASELINE_EVIDENCE=true US022_EVIDENCE_SUBDIR=US022-T006A-adventurers-dossier-component-depth-light US022_BASELINE_RUN_ID=t006a-light US022_EVIDENCE_THEME=light E2E_PROVIDER=fake E2E_AUTH_MODE=fake_local npx playwright test e2e/tests/campaign-record/campaign-workspace-ux-baseline.spec.ts --reporter=line
```

Passed dark-mode rendered evidence after restarting the temporary fake-local Vite server to reset in-memory seeded state:

```bash
PLAYWRIGHT_SKIP_STACK=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:56115 US022_WRITE_BASELINE_EVIDENCE=true US022_EVIDENCE_SUBDIR=US022-T006A-adventurers-dossier-component-depth-dark US022_BASELINE_RUN_ID=t006a-dark US022_EVIDENCE_THEME=dark E2E_PROVIDER=fake E2E_AUTH_MODE=fake_local npx playwright test e2e/tests/campaign-record/campaign-workspace-ux-baseline.spec.ts --reporter=line
```

Blocked dynamic-stack attempt:

```bash
US022_WRITE_BASELINE_EVIDENCE=true US022_EVIDENCE_SUBDIR=US022-T006A-adventurers-dossier-component-depth US022_BASELINE_RUN_ID=t006a-light US022_EVIDENCE_THEME=light npm run test:e2e:local -- e2e/tests/campaign-record/campaign-workspace-ux-baseline.spec.ts --reporter=line
```

The dynamic-stack run hung while `docker compose` started Postgres, matching the known local Docker CLI/daemon issue from `US022-T001`. Host-only fake-local rendered evidence is sufficient for this visual component-depth task; dynamic port-isolated E2E remains a required `US022-T007` follow-up.

TDD status: strict TDD not applicable. The implementation changes visual tokens and presentation classes without new domain/application behavior. Existing component coverage and Playwright rendered evidence guard the stateful surfaces touched by the refresh.

## Product-Surface Review

**Review target:** US022-T006A component-depth UI implementation, selected `Adventurer's Dossier` mockup direction, and light/dark desktop/mobile evidence.

**Review mode:** Skeptical UI/UX + implementation + validation.

**Source intent:** `docs/DESIGN.md`, `docs/work/M001-US-022/DESIGN.md`, `docs/work/M001-US-022/MOCKUPS.md`, and US-022 acceptance criteria.

**Verdict:** Pass with follow-ups.

**Findings:**

- Medium: the visual language is now recognizably DnD-native, but it intentionally avoids novelty fantasy fonts. If stronger sourcebook typography is desired later, choose a licensed readable font and validate dense mobile forms before adding it globally.
- Medium: the host-only rendered evidence proves the visual surface, but final readiness still needs `US022-T007` to repair or work around the Docker-backed dynamic E2E path and produce the final feature-flow matrix.
- Low: long mobile review remains inherently tall because M001 exposes many materials on one session page. Progressive disclosure helps, but `US022-T008` should still inspect whether this is acceptable for broader use.
- Low: the parchment rail/sheet treatment is consistent and readable in screenshots, but final review should keep checking dense dark-mode contrast on the longest real generated content.

## Traceability

| Acceptance criterion                                                             | T006A status                                                                                                                                                                            |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC1: campaign/session identity, material state, primary action, terminal outcome | Advanced: all real surfaces retain current workflow labels and terminal states while receiving consistent record-sheet hierarchy.                                                       |
| AC2: DnD-leaning product register                                                | Advanced: app shell, sheets, source chips, status tokens, rails, and field-note treatments now align with the selected `Adventurer's Dossier` direction.                                |
| AC3: campaign-log primary, transcript supporting                                 | Preserved: campaign-log panels remain primary; transcript rows and search remain supporting evidence.                                                                                   |
| AC4: mobile long-review ergonomics                                               | Advanced: mobile screenshots pass no-overflow checks and keep the primary review sequence readable, with remaining tall-page review deferred to T008.                                   |
| AC5: rare states clear and private                                               | Advanced: processing, retry, deletion, unavailable, non-member, unauthenticated, correction, and history states receive the same productized treatment without private runtime leakage. |
| AC6: final evidence and review                                                   | Advanced for component-depth evidence only. Final feature-flow ledger and readiness verdict remain T007-T008.                                                                           |

## Substitutions

Rendered evidence used host-only fake-local auth/provider behavior and sanitized seeded states. This is acceptable for visual UI hardening and does not claim new Better Auth, Mistral, queue, persistence, deployment, or full-recording quality readiness. US-021 remains the accepted local technical readiness owner; `US022-T007` owns the final feature-flow evidence matrix and dynamic harness revisit.

## Next

Proceed to `US022-T007` with the `playwright-e2e` skill: make the US-022 feature-flow evidence repeatable through the dynamic no-port-clash runner or document a deliberate, reviewed fallback if the local Docker CLI/daemon remains the blocker.
