# US022-T006 Publication, Correction, And Version-History UX

## Scope

US022-T006 hardened the official record workflow for publication, correction, and version history in the campaign session workspace.

Changed areas:

- `session-materials.svelte` groups publication, official record, history, correction draft, and corrected publication under `Official record workflow` before transcript evidence.
- `session-publication-panel.svelte` and `session-corrected-publication-panel.svelte` hide primary publish actions after success and keep only refresh actions.
- `session-corrected-publication-panel.svelte` removes raw correction draft revision IDs from member-facing confirmation copy.
- `session-record-version-history.svelte` makes current history compact, folds older official records behind disclosure, and deduplicates repeated history records before rendering.
- Component and Playwright coverage was updated for publication/correction privacy, collapsed history, success states, and duplicate history entries.

## Evidence

Rendered evidence:

- `evidence/US022-T006-publication-ux-light/`
- `evidence/US022-T006-publication-ux-dark/`

Key screenshots in both light and dark sets:

- `publication-history-desktop.png`
- `publication-history-mobile.png`
- `correction-start-confirmation-mobile.png`
- `correction-draft-mobile.png`
- `corrected-publication-ready-mobile.png`
- `corrected-publication-confirmation-mobile.png`
- `version-history-collapsed-mobile.png`
- `version-history-expanded-mobile.png`

## Validation

Passed:

- Red component run before implementation failed on missing `Official record workflow` and raw correction draft ID exposure.
- Red component follow-up failed while success-state publish buttons remained visible.
- `npx vitest --project component --run src/lib/components/campaign-record/session-materials.svelte.spec.ts` - 35 tests passed.
- `npm run check`
- `npm run lint`
- `npm run check:boundaries`
- `npm run validate:cdlc`
- `npm run test:component` - 8 files, 106 tests passed.
- `git diff --check`
- `PLAYWRIGHT_SKIP_STACK=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:56116 E2E_PROVIDER=fake E2E_AUTH_MODE=fake_local npx playwright test e2e/tests/campaign-record/session-workspace.spec.ts -g "publishes a saved correction draft" --reporter=line`
- Light evidence run: `US022_WRITE_BASELINE_EVIDENCE=true US022_EVIDENCE_SUBDIR=US022-T006-publication-ux-light US022_EVIDENCE_THEME=light ... npx playwright test e2e/tests/campaign-record/campaign-workspace-ux-baseline.spec.ts -g "official record, correction, and history" --reporter=line`
- Dark evidence run: `US022_WRITE_BASELINE_EVIDENCE=true US022_EVIDENCE_SUBDIR=US022-T006-publication-ux-dark US022_EVIDENCE_THEME=dark ... npx playwright test e2e/tests/campaign-record/campaign-workspace-ux-baseline.spec.ts -g "official record, correction, and history" --reporter=line`

Runtime cleanup:

- The fake-local Vite dev server used for evidence generation was stopped.
- `pgrep -fl 'vite dev|npm run dev|playwright'` returned no running processes.

## Review Report

**Review target:** US022-T006 implementation diff, focused validation, and rendered light/dark evidence.
**Review mode:** Mixed implementation, validation, and product surface.
**Source intent:** `docs/DESIGN.md`, `docs/work/M001-US-022/DESIGN.md`, `docs/work/M001-US-022/TASKS.md`, US-022 AC1-AC6, and the release evidence contract.
**Verdict:** Pass with follow-ups.

**Findings:**

- Medium - The session workspace is still long on mobile once draft transcript, raw audio, upload, and supporting controls are present. Impact: T006 improves official workflow scanability, but final journey evidence can still show a large vertical stack. Recommendation: keep this visible for US022-T007/T008 rather than closing US-022 early. Owner: `playwright-e2e` then `review`.
- Medium - Current official record body quality still depends on generated campaign-log content and formatting. T006 avoids duplicating that body inside history, but it does not solve provider-output structure or full-recording content quality. Recommendation: keep this outside US-022 UI hardening and do not claim full-recording quality. Owner: future product/AI-quality planning.
- Low - Corrected-publication confirmation remains text-heavy on mobile. Impact: acceptable because it is a destructive/trust-sensitive action, but final review should check whether the text can be trimmed after the full evidence matrix is available. Owner: `review`.

**Traceability:**

- AC1: Official workflow label, current official state, success states, and source-version context are product-labeled.
- AC2: Evidence shows the shared DnD-native visual foundation applied to publication/correction/history surfaces in light and dark modes.
- AC3: Campaign log remains the primary draft record; publication and correction are deliberate, versioned actions.
- AC4: Older history is progressively disclosed on mobile; current history no longer repeats the current official body.
- AC5: Confirmation and success states avoid raw draft revision IDs and private runtime details.
- AC6: T006 evidence is durable and sanitized, but final journey matrix and final product-surface verdict remain open for T007-T008.

**Missing evidence:** No T006-specific blocker. Dynamic full US-022 feature-flow evidence remains intentionally owned by US022-T007.

**Risks / assumptions:**

- Fast evidence uses fake-local auth/provider and seeded/sanitized publication states where needed. Existing M001 stories own the publication/correction persistence path; T007/T008 must keep substitutions explicit.
- T006 does not prove US-022 or M001 product-surface readiness by itself.

**Recommended next skill:** `playwright-e2e` for US022-T007.
