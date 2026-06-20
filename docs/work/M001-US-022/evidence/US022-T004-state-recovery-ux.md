# US022-T004 State Recovery UX

Date: 2026-06-21

Task: `US022-T004`

Verdict: Pass with follow-ups. This completes processing, retry, deletion, and denied/unavailable state UX hardening only; it does not claim final US-022 readiness.

## Scope

This task hardens the state-heavy M001 member journey after the DnD-native foundation from `US022-T002`: active processing, failed retryable processing, retry-unavailable failures, ready-for-review state, unpublished deletion, deleted/unavailable sessions, non-member denial, and unauthenticated denial.

Primary user flow reviewed: an invited table member opens a session after upload, sees the current processing or recovery step, retries only when the product can safely retry, deletes unpublished material only when allowed, and reaches privacy-safe unavailable or denied states when the record cannot be shown.

## Implementation Summary

- Added table-facing processing guardrails that name the current product state without provider jargon: saved processing step, retry in progress, recovery guardrail, review gate, and deleted-draft guardrail.
- Reworded failed processing guidance so normal member UI hides technical/provider details while keeping the failed step visible.
- Prioritized active and failed processing in the session overview and primary action when a draft material also exists, so processing/recovery states lead the first screen until the session reaches `ready_for_review`.
- Added a seeded fake-local retry-unavailable session for rare-state UI evidence without changing production retry semantics.
- Reworked deleted/unavailable state presentation into a table access boundary with explicit no-private-material copy and a safe campaign return action.
- Reworked unpublished deletion copy with deletion guardrail badges for unpublished-only and active-processing cases.
- Extended the US-022 Playwright evidence flow to capture transcribing, generating, retryable failed, retry-unavailable failed, ready-for-review, unpublished deletion, deleted unavailable, non-member denial, and unauthenticated denial states in light and dark modes.

## Evidence Matrix

Light mode evidence: `docs/work/M001-US-022/evidence/US022-T004-state-recovery-ux-light/`

Dark mode evidence: `docs/work/M001-US-022/evidence/US022-T004-state-recovery-ux-dark/`

Representative T004 screenshots in each folder:

- `processing-transcribing-mobile.png`
- `processing-generating-mobile.png`
- `processing-retry-mobile.png`
- `processing-retry-unavailable-mobile.png`
- `processing-ready-review-mobile.png`
- `unpublished-deletion-mobile.png`
- `deleted-unavailable-mobile.png`
- `non-member-denial-mobile.png`
- `unauthenticated-denial-mobile.png`

The evidence folders also include the broader US-022 baseline screenshots for entry, capture, review, publication/history, and ledger surfaces so state-heavy screens can be reviewed in journey context.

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
npx vitest --project component --run src/lib/components/campaign-record/session-processing-status.svelte.spec.ts src/lib/components/campaign-record/session-materials.svelte.spec.ts src/lib/components/campaign-record/session-unavailable-state.svelte.spec.ts
```

Passed light-mode rendered evidence:

```bash
PLAYWRIGHT_SKIP_STACK=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:56114 US022_WRITE_BASELINE_EVIDENCE=true US022_EVIDENCE_SUBDIR=US022-T004-state-recovery-ux-light US022_EVIDENCE_THEME=light E2E_PROVIDER=fake E2E_AUTH_MODE=fake_local npx playwright test e2e/tests/campaign-record/campaign-workspace-ux-baseline.spec.ts --reporter=line
```

Passed dark-mode rendered evidence:

```bash
PLAYWRIGHT_SKIP_STACK=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:56114 US022_WRITE_BASELINE_EVIDENCE=true US022_EVIDENCE_SUBDIR=US022-T004-state-recovery-ux-dark US022_EVIDENCE_THEME=dark E2E_PROVIDER=fake E2E_AUTH_MODE=fake_local npx playwright test e2e/tests/campaign-record/campaign-workspace-ux-baseline.spec.ts --reporter=line
```

TDD status: pragmatic test-first. Component tests were added first for processing guardrails, retry-unavailable behavior, private unavailable state copy, and active-processing overview/action priority. The first focused component run failed on the expected assertions, then passed after implementation and refinement.

Runtime substitution: evidence used host-only fake-local auth/provider data and sanitized seeded campaign materials. The retry-unavailable state uses the seeded fake-local session `session-retry-unavailable` to prove rare-state UI treatment. This is acceptable for T004; real retry/provider behavior remains owned by existing US-008/US-019/US-020/US-021 evidence, and `US022-T007` still owns the final dynamic evidence matrix and substitution ledger.

## Product-Surface Review

**Review target:** US022-T004 uncommitted implementation, focused Playwright evidence, and rendered light/dark mobile screenshots.

**Review mode:** Product surface + implementation + validation.

**Source intent:** `docs/DESIGN.md`, `docs/work/M001-US-022/DESIGN.md`, US-022 acceptance criteria, and `docs/work/M001-US-022/TASKS.md`.

**Verdict:** Pass with follow-ups.

**Findings:**

- Medium: active-processing sessions with pre-existing draft materials now lead with processing state and primary action, but review/publication panels still appear lower in the same page. This is acceptable for T004 and remains owned by `US022-T005` and `US022-T006` for full progressive-disclosure hardening.
- Medium: retry-unavailable evidence uses a seeded fake-local no-retained-audio state. This is acceptable for rare-state UI proof, but final dynamic feature-flow evidence and the substitution ledger remain owned by `US022-T007`.
- Low: deleted/unavailable state safely avoids private session material and content, but the broad unavailable route still depends on route context for the return action. Keep this under final review in `US022-T008`.

**Traceability:**

| Acceptance criterion                                                             | T004 status                                                                                                                                          |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC1: campaign/session identity, material state, primary action, terminal outcome | Advanced for processing, recovery, deletion, and unavailable/denied states. Review/publication surfaces remain later Tasks.                          |
| AC2: DnD-leaning product register                                                | Advanced through field-note guardrails, archive language, status seals, and deletion/recovery table language.                                        |
| AC3: campaign-log primary, transcript supporting                                 | Not owned by T004. Detailed review hierarchy remains `US022-T005`.                                                                                   |
| AC4: mobile long-review ergonomics                                               | Not owned by T004 beyond keeping state pages mobile readable. Long review remains `US022-T005`.                                                      |
| AC5: rare states clear and private                                               | Advanced for active processing, retryable failure, retry-unavailable failure, ready-review, deletion, deleted unavailable, and access-denied states. |
| AC6: final evidence and review                                                   | Advanced with T004 evidence and review only. Final matrix and readiness verdict remain `US022-T007` and `US022-T008`.                                |

**Missing evidence:** final Docker/dynamic-port E2E matrix, long mobile review progressive disclosure, campaign-log/transcript editing states, publication/correction version-history hardening, stale save conflict, and final US-022 review.

**Risks / assumptions:** T004 keeps retry, deletion, and processing semantics unchanged. Passing T004 does not imply M001 UI/UX is top notch overall; it proves state-heavy and privacy-sensitive surfaces are safer, clearer, and ready to hand off to T005.

**Recommended next skill:** `svelte-5` and `shadcn-svelte` for `US022-T005`, followed by `review`.
