# US022-T006A Selective Adventurer's Dossier Component Depth

Date: 2026-06-22

Task: `US022-T006A`

Verdict: Pass with follow-ups. This completes the selected component-depth refresh only; it does not claim final US-022 readiness.

## Context

The first broad `Adventurer's Dossier` implementation pass over-applied parchment, sheet, and decorative treatments across too many workflow surfaces. The user reported that the UI felt worse, so that broad pass was reverted in commit `2c4a538`.

This follow-up keeps the cleaner `US022-T005` and `US022-T006` workflow structure and applies the DnD-native direction selectively where it improves hierarchy: the app-shell dossier label, the primary campaign-log document, section anchors, status badges, icon tokens, draft notes, and transcript evidence rows.

## Scope

Changed areas:

- `src/routes/layout.css` adds restrained paper, dossier label, document surface, section-title, source-chip, evidence-row, icon-token, and status-badge styles from existing CSS variables.
- `campaign-archive-shell.svelte` changes the shell subtitle to `Adventurer's Dossier` as a small binder label rather than a large decorative tab.
- `session-draft-campaign-log.svelte` applies the document-sheet surface, compact section markers, source chips, and draft field-note treatment to the primary campaign-log workflow.
- `session-draft-transcript.svelte` applies evidence-row treatment to transcript search and segment rows while keeping transcript content supporting and dense.
- `campaign-status-badge.svelte` gives app-owned status badges a consistent compact dossier token shape.

Non-goals held:

- No product scope changes, routes, data models, provider behavior, auth behavior, queues, persistence, or worker changes.
- No copied external assets, official Dungeons & Dragons trade dress, Etsy/Homebrewery templates, or bundled fantasy fonts.
- No final feature-flow readiness claim; `US022-T007` remains owner for dynamic E2E and the full evidence matrix.

## Evidence Matrix

Light mode evidence: `docs/work/M001-US-022/evidence/US022-T006A-selective-dossier-light/`

Dark mode evidence: `docs/work/M001-US-022/evidence/US022-T006A-selective-dossier-dark/`

Each evidence folder contains 36 sanitized desktop/mobile screenshots covering:

- campaign entry and campaign ledger;
- upload-ready, validation, and accepted upload states;
- processing, retryable failure, retry-unavailable, and ready-review states;
- session review, saved/unsaved/stale draft states, transcript expansion, and transcript search empty state;
- publication, correction, corrected publication, and version-history states;
- unpublished deletion, deleted/unavailable, non-member, and unauthenticated denial states.

Representative screenshots:

- `session-review-desktop.png`
- `session-review-mobile.png`
- `publication-history-mobile.png`
- `campaign-ledger-desktop.png`
- `processing-retry-mobile.png`
- `non-member-denial-mobile.png`

## Validation

Passed before documentation update:

```bash
npm run check
npm run test:component
```

Passed after lifecycle documentation updates:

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
PLAYWRIGHT_SKIP_STACK=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:56115 US022_WRITE_BASELINE_EVIDENCE=true US022_EVIDENCE_SUBDIR=US022-T006A-selective-dossier-light US022_BASELINE_RUN_ID=t006a-selective-light US022_EVIDENCE_THEME=light E2E_PROVIDER=fake E2E_AUTH_MODE=fake_local npx playwright test e2e/tests/campaign-record/campaign-workspace-ux-baseline.spec.ts --reporter=line
```

Passed dark-mode rendered evidence:

```bash
PLAYWRIGHT_SKIP_STACK=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:56115 US022_WRITE_BASELINE_EVIDENCE=true US022_EVIDENCE_SUBDIR=US022-T006A-selective-dossier-dark US022_BASELINE_RUN_ID=t006a-selective-dark US022_EVIDENCE_THEME=dark E2E_PROVIDER=fake E2E_AUTH_MODE=fake_local npx playwright test e2e/tests/campaign-record/campaign-workspace-ux-baseline.spec.ts --reporter=line
```

TDD status: not applicable for the final implementation shape. The task changed visual tokens and presentation classes, not core/domain/application behavior or stateful component behavior. Existing component coverage was run as a regression guard.

Runtime substitution: evidence used host-only fake-local auth/provider data and sanitized seeded campaign materials. Existing US-021 evidence owns the accepted local Better Auth/Mistral technical path; `US022-T007` owns final feature-flow evidence and must keep substitutions explicit.

Runtime cleanup: the temporary fake-local evidence Vite server was stopped. The separate user-requested real-provider hot-reload dev stack remains intentionally running.

## Review Report

**Review target:** `US022-T006A` selective implementation diff, light/dark rendered evidence, and representative desktop/mobile screenshots.
**Review mode:** Mixed implementation, validation, and product surface.
**Source intent:** `docs/DESIGN.md`, `docs/work/M001-US-022/DESIGN.md`, `docs/work/M001-US-022/MOCKUPS.md`, US-022 AC1-AC6, and `docs/work/M001-US-022/TASKS.md`.
**Verdict:** Pass with follow-ups.

**Findings:**

- Medium - The selective pass is intentionally conservative after the reverted broad pass. Evidence: DnD identity is now visible mainly in the shell label, campaign-log document surface, section markers, badges, and evidence rows. Impact: the UI is cleaner and usable, but it is not yet a fully rich DnD product system. Recommendation: treat richer typography, licensed assets, and deeper component vocabulary as a separate product/design decision instead of forcing it into this task. Owner: `product-direction` if desired after US-022.
- Medium - Mobile review remains vertically long. Evidence: `session-review-mobile.png` still contains the full review, publication, transcript, upload, and audio panels in one scroll. Impact: acceptable for T006A because progressive disclosure and hierarchy are preserved, but final readiness must inspect this in the full journey matrix. Recommendation: keep this under `US022-T007` and `US022-T008`. Owner: `playwright-e2e`, then `review`.
- Low - The DnD source-chip language is concentrated in the campaign-log overview and evidence rows rather than every repeated panel. Impact: this avoids the previous over-styling regression, but final review may still ask for a deeper component vocabulary. Recommendation: only expand if T007/T008 evidence shows the product still reads as generic. Owner: `review`.
- Low - Evidence uses host-only fake-local auth/provider and seeded sanitized states. Impact: appropriate for product-surface evidence, but it does not prove auth/provider/deployment readiness. Recommendation: keep real-path ownership with US-021 and final substitution wording with T007/T008. Owner: `playwright-e2e`, `handoff-writer`.

**Traceability:**

| Acceptance criterion | T006A status                                                                                                                                                |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC1                  | Advanced: campaign/session identity, material state, primary action, and terminal states remain visible in the evidence set.                                |
| AC2                  | Advanced: the selected `Adventurer's Dossier` direction is applied selectively through document, token, field-note, and evidence treatments.                |
| AC3                  | Advanced: campaign-log review remains the primary document; transcript evidence stays supporting.                                                           |
| AC4                  | Advanced: mobile screenshots show no obvious horizontal overflow and preserve the review hierarchy, with vertical density carried forward for final review. |
| AC5                  | Advanced: denied, unavailable, retry, deletion, and validation states remain private and product-labeled in the evidence matrix.                            |
| AC6                  | Advanced only for T006A rendered evidence. Final US-022 feature-flow E2E and final product-surface verdict remain open for T007-T008.                       |

**Missing evidence:** No T006A-specific blocker. Docker-backed dynamic E2E, full US-022 feature-flow evidence, privacy/no-leak scan, and final product-surface verdict remain intentionally owned by `US022-T007` and `US022-T008`.

**Risks / assumptions:**

- This task assumes the user preference after the revert is to recover DnD feeling without repeating the broad parchment treatment.
- The final US-022 readiness claim remains blocked until T007/T008 pass with no unresolved Critical or High findings.

**Recommended next skill:** `playwright-e2e` for `US022-T007`.
