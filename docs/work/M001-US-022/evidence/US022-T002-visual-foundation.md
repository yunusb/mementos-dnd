# US022-T002 Visual Foundation - DnD Campaign Archive

Date: 2026-06-21

Task: `US022-T002`

Verdict: Pass with follow-ups. This completes the shared visual foundation only; it does not claim final US-022 readiness.

## Scope

This task establishes a reusable DnD-native product foundation for M001 campaign surfaces while preserving the clean, mobile-readable workspace model from [Design](../../../DESIGN.md) and [M001-US-022 Design](../DESIGN.md).

Primary user flow reviewed: an invited table member opens the campaign archive, creates or enters a campaign, scans the session ledger, opens a session, reads material state, sees upload/processing/review/publication/denied surfaces, and keeps access to primary actions on desktop and mobile.

## Implementation Summary

- Reworked global Tailwind v4 CSS-variable roles in `src/routes/layout.css` for campaign archive canvas, ink, brass review, green official, rune/processing, failure, private/supporting, and light/dark mode themes.
- Added a persistent campaign archive shell with a stable `Mementos DnD` app marker, `Campaign Archive` context label, archive icon token, and theme switch.
- Added atomic design layers for campaign-record presentation:
  - atoms: `CampaignIconToken`, `CampaignStatusBadge`, `ThemeModeToggle`;
  - molecule: `CampaignContextHeader`;
  - organism: `CampaignArchiveShell`.
- Applied the foundation to entry, ledger, overview, status, upload, denied, and review surfaces without changing domain behavior.
- Reduced shared card radius to the accepted 8px-or-less rule.
- Extended the US-022 Playwright evidence spec so the same journey matrix can write light and dark evidence folders.
- Hardened the processing-retry evidence setup to create a run-scoped campaign/session instead of consuming the shared seeded member's upload quota, so light and dark evidence can run back-to-back against the same fake-local runtime.

## Evidence Matrix

Light mode evidence: `docs/work/M001-US-022/evidence/US022-T002-visual-foundation-light/`

Dark mode evidence: `docs/work/M001-US-022/evidence/US022-T002-visual-foundation-dark/`

Each folder contains:

- `entry-first-run-desktop.png`
- `entry-first-run-mobile.png`
- `entry-created-campaign-desktop.png`
- `entry-created-campaign-mobile.png`
- `campaign-ledger-desktop.png`
- `campaign-ledger-mobile.png`
- `capture-upload-ready-desktop.png`
- `capture-upload-ready-mobile.png`
- `capture-upload-accepted-desktop.png`
- `capture-upload-accepted-mobile.png`
- `processing-retry-mobile.png`
- `session-review-desktop.png`
- `session-review-mobile.png`
- `publication-history-desktop.png`
- `publication-history-mobile.png`
- `unpublished-deletion-mobile.png`
- `non-member-denial-mobile.png`

## Validation

Passed:

```bash
npm run check
npm run lint
npm run test:component
git diff --check
```

Passed light-mode rendered evidence:

```bash
PLAYWRIGHT_SKIP_STACK=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:56112 US022_WRITE_BASELINE_EVIDENCE=true US022_EVIDENCE_SUBDIR=US022-T002-visual-foundation-light US022_EVIDENCE_THEME=light E2E_PROVIDER=fake E2E_AUTH_MODE=fake_local npx playwright test e2e/tests/campaign-record/campaign-workspace-ux-baseline.spec.ts --reporter=line
```

Passed dark-mode rendered evidence:

```bash
PLAYWRIGHT_SKIP_STACK=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:56112 US022_WRITE_BASELINE_EVIDENCE=true US022_EVIDENCE_SUBDIR=US022-T002-visual-foundation-dark US022_EVIDENCE_THEME=dark E2E_PROVIDER=fake E2E_AUTH_MODE=fake_local npx playwright test e2e/tests/campaign-record/campaign-workspace-ux-baseline.spec.ts --reporter=line
```

TDD status: not applicable as strict TDD. This task is a visual foundation and product-surface refactor with no core behavior or domain policy change. State behavior is covered by existing component tests and rendered Playwright evidence.

Runtime substitution: evidence used fake-local auth/provider data and sanitized seeded campaign materials. This is acceptable for visual foundation validation; `US022-T007` still owns the final US-022 journey matrix and any fake-auth substitution ledger.

## Product-Surface Review

**Review target:** US022-T002 uncommitted implementation, CSS variables, atomic presentation components, and light/dark screenshots.

**Review mode:** Product surface + implementation.

**Source intent:** `docs/DESIGN.md`, `docs/work/M001-US-022/DESIGN.md`, US-022 acceptance criteria, and `docs/work/M001-US-022/TASKS.md`.

**Verdict:** Pass with follow-ups.

**Findings:**

- Medium: member-facing internal labels such as `Campaign M001`, generated revision IDs, snapshot references, and transcript references remain visible on review/publication surfaces. This is a known T001 High finding and remains owned by `US022-T005` and `US022-T006`; T002 must not claim it closed.
- Medium: mobile session review remains very long and still needs progressive disclosure around log, evidence, history, and operational details. This remains owned by `US022-T005`, `US022-T006`, and final evidence in `US022-T007`.
- Low: the DnD signal is stronger through archive chrome, map-grid canvas, field-note/status tokens, ledger rails, and theme roles, but entry/capture and ledger-specific hierarchy still need journey-specific polishing in `US022-T003`.
- Low: dark mode is usable and readable in representative screenshots, but final US-022 review should re-check contrast and focus states after T003-T006 change specific surfaces.

**Traceability:**

| Acceptance criterion                                                             | T002 status                                                                                                                                  |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| AC1: campaign/session identity, material state, primary action, terminal outcome | Advanced. Shared headers, status tokens, ledger surfaces, and archive shell improve orientation, but internal labels remain for later tasks. |
| AC2: DnD-leaning product register                                                | Advanced. Light/dark archive themes and reusable atoms/molecules/organisms make the Campaign Archivist direction visible.                    |
| AC3: campaign-log primary, transcript supporting                                 | Not owned by T002. The foundation preserves existing review layout; detailed review hierarchy remains `US022-T005`.                          |
| AC4: mobile long-review ergonomics                                               | Not closed. Mobile remains non-overflowing but still too long for final readiness.                                                           |
| AC5: rare states clear and private                                               | Advanced only at shared surface level. Specific rare-state language/evidence remains `US022-T004` and `US022-T007`.                          |
| AC6: final evidence and review                                                   | Not owned by T002. Final matrix and readiness verdict remain `US022-T007` and `US022-T008`.                                                  |

**Missing evidence:** final feature-flow E2E over dynamic Docker-backed stack, upload validation failure, waiting/queued processing, stale save conflict, deleted/unavailable after delete, unauthenticated direct-link denial, and final long-review progressive disclosure evidence.

**Risks / assumptions:** T002 changes global CSS variables and shared components, so future surface tasks must keep evidence in both light and dark mode. Passing screenshots are supporting product-surface evidence, not final US-022 readiness.

**Recommended next skill:** `svelte-5` and `shadcn-svelte` for `US022-T003`, followed by `review`.
