# US022-T005 Review UX

Date: 2026-06-21

Task: `US022-T005`

Verdict: Pass with follow-ups. This completes transcript and campaign-log review UX hardening only; it does not claim final US-022 readiness.

## Scope

This task hardens the primary M001 review workspace after the DnD-native foundation from `US022-T002`: draft campaign-log review, transcript evidence, draft timeline, save/unsaved state, stale-save conflict, and long mobile review ergonomics.

Primary user flow reviewed: an invited table member opens a ready-for-review session, reviews the campaign log as the primary artifact, uses the transcript as supporting evidence, saves a draft revision, sees stale-save conflict recovery when another member saved first, and reaches a clear saved or recoverable draft state on desktop/mobile.

## Implementation Summary

- Reworded draft campaign-log review surfaces so normal members see product labels such as `Latest saved draft`, `Saved draft timeline`, and `Evidence` instead of raw source/revision language.
- Kept raw revision ids available to commands and tests, but removed normal member-facing `draft-campaign-log-revision-*`, transcript snapshot, and raw actor-id exposure from review, publication, correction, and history surfaces touched by the review workflow.
- Added progressive disclosure to the read-only transcript inside the session review workspace: the transcript is explicitly supporting evidence, only the first segments are visible by default, and the rest sit behind `Show full transcript evidence`.
- Preserved full transcript visibility while correcting transcript text or mapping speaker labels, so editing controls do not hide editable segments.
- Extended fake-local review materials to include a longer sanitized transcript, which makes long-review folding visible in rendered evidence without committing private recording content.
- Extended the US-022 Playwright evidence flow to capture folded/expanded transcript evidence, transcript no-result search, unsaved draft, saved draft, and stale-save conflict states in light and dark modes.

## Evidence Matrix

Light mode evidence: `docs/work/M001-US-022/evidence/US022-T005-review-ux-light/`

Dark mode evidence: `docs/work/M001-US-022/evidence/US022-T005-review-ux-dark/`

Representative T005 screenshots in each folder:

- `session-review-desktop.png`
- `session-review-mobile.png`
- `review-transcript-expanded-mobile.png`
- `review-transcript-search-empty-mobile.png`
- `review-unsaved-draft-mobile.png`
- `review-saved-draft-mobile.png`
- `review-stale-conflict-mobile.png`

The evidence folders also include the broader US-022 baseline screenshots for entry, capture, processing, deletion, denied access, publication/history, and ledger surfaces so the review workspace can be inspected in journey context.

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

Passed focused red/green component validation after implementation:

```bash
npx vitest --project component --run src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts src/lib/components/campaign-record/session-draft-transcript.svelte.spec.ts src/lib/components/campaign-record/session-materials.svelte.spec.ts
```

Passed light-mode rendered evidence:

```bash
PLAYWRIGHT_SKIP_STACK=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:56115 US022_WRITE_BASELINE_EVIDENCE=true US022_EVIDENCE_SUBDIR=US022-T005-review-ux-light US022_EVIDENCE_THEME=light E2E_PROVIDER=fake E2E_AUTH_MODE=fake_local npx playwright test e2e/tests/campaign-record/campaign-workspace-ux-baseline.spec.ts --reporter=line
```

Passed dark-mode rendered evidence:

```bash
PLAYWRIGHT_SKIP_STACK=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:56115 US022_WRITE_BASELINE_EVIDENCE=true US022_EVIDENCE_SUBDIR=US022-T005-review-ux-dark US022_EVIDENCE_THEME=dark E2E_PROVIDER=fake E2E_AUTH_MODE=fake_local npx playwright test e2e/tests/campaign-record/campaign-workspace-ux-baseline.spec.ts --reporter=line
```

TDD status: pragmatic test-first. Component tests were updated or added first for campaign-log evidence labels, member-safe draft labels, hidden raw revision/actor ids, progressive transcript disclosure, folded long transcript behavior, publication/correction member-safe source labels, and stale-publication conflict labels. Focused red runs failed on the expected assertions before the Svelte implementation changed, then passed after implementation.

Runtime substitution: evidence used host-only fake-local auth/provider data and sanitized seeded campaign materials. The long transcript is seeded specifically for product-surface evidence and does not stand in for real provider quality. Real transcript, campaign-log generation, save/search/correction behavior, publication behavior, and local stack paths remain owned by existing US-006/US-007/US-009/US-014/US-015/US-016/US-017/US-021 evidence, with final US-022 feature-flow coverage still owned by `US022-T007`.

## Product-Surface Review

**Review target:** US022-T005 uncommitted implementation, focused Playwright evidence, and rendered light/dark desktop/mobile screenshots.

**Review mode:** Product surface + implementation + validation.

**Source intent:** `docs/DESIGN.md`, `docs/work/M001-US-022/DESIGN.md`, US-022 acceptance criteria, and `docs/work/M001-US-022/TASKS.md`.

**Verdict:** Pass with follow-ups.

**Findings:**

- Medium: publication, correction, and version-history surfaces benefited from removing raw source/snapshot identifiers, but their full deliberate official-record journey and mobile history scanability remain owned by `US022-T006`.
- Medium: progressive transcript disclosure now reduces long mobile review density, but very long real transcript content can still create a large expanded section. Final feature-flow and product-surface review must keep this under `US022-T007` and `US022-T008`.
- Low: the rendered review workspace still shows technical-adjacent locale shorthand such as `fr` in the transcript header. It is not an internal id or privacy leak, but T006/T008 should decide whether this should become a friendlier product label.
- Low: evidence uses sanitized seeded review content. This is appropriate for privacy-safe T005 UI evidence, but it does not prove full-recording content quality.

**Traceability:**

| Acceptance criterion                                                             | T005 status                                                                                                                                         |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC1: campaign/session identity, material state, primary action, terminal outcome | Advanced for draft campaign-log review, transcript support, saved draft, unsaved draft, and stale conflict states.                                  |
| AC2: DnD-leaning product register                                                | Advanced through campaign archive language, field-note/evidence framing, saved-draft timeline, and official/draft status tokens.                    |
| AC3: campaign-log primary, transcript supporting                                 | Advanced: campaign-log review leads, transcript is labeled supporting evidence, and transcript expansion is progressive in the review workspace.    |
| AC4: mobile long-review ergonomics                                               | Advanced with folded transcript evidence, viewport screenshots for review states, no-overflow checks, and campaign-log-before-transcript assertion. |
| AC5: rare states clear and private                                               | Advanced for stale-save conflict, no-result search, unsaved/saved feedback, and removal of normal member-facing raw revision/reference ids.         |
| AC6: final evidence and review                                                   | Advanced with T005 evidence and review only. Final matrix and readiness verdict remain `US022-T007` and `US022-T008`.                               |

**Missing evidence:** final Docker/dynamic-port E2E matrix, complete official publication/correction/version-history hardening, full US-022 feature-flow ledger, final product-surface verdict, and full-recording content-quality review.

**Risks / assumptions:** T005 keeps save, search, correction, publication, and snapshot semantics unchanged. Passing T005 does not imply the full M001 UI/UX is ready for broader use; it proves the primary review workspace is materially clearer, safer, and ready to hand off to T006.

**Recommended next skill:** `svelte-5` and `shadcn-svelte` for `US022-T006`, followed by `review`.
