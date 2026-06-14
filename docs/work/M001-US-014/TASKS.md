# Tasks - US-014 Prevent Silent Draft Overwrites

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-014 - Prevent Silent Draft Overwrites](../../product/milestones/M001/user-stories/US-014-prevent-silent-draft-overwrites.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design: [US-014 Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-006](../../decisions/ADR-006-use-optimistic-concurrency-for-campaign-log-draft-saves.md), [ADR-007](../../decisions/ADR-007-snapshot-campaign-log-and-transcript-on-publication.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-017](../../decisions/ADR-017-adopt-shadcn-svelte-ui-foundation.md)

## Acceptance Criteria Map

- `AC1`: Given an invited table member opened a draft campaign log, and another member saved a newer draft revision after that, when the first member tries to save, then the product prevents silent overwrite.
- `AC2`: Given a stale save is prevented, when the editor sees the result, then it is clear that a newer saved draft revision exists.
- `AC3`: Given a stale save is prevented, when the campaign log is later opened normally, then the newer saved draft revision remains the latest saved draft.

## Review Status

- Task breakdown drafted on 2026-06-14.
- Task breakdown reviewed on 2026-06-14.
- Verdict: pass.
- Recommended next step: implement `US014-T001` with TDD and integration focus over stale-save contracts.

## Task Overview

| ID         | Task                                                        | Primary Skill / Focus            | Status  | Depends On      | Validation                                                                |
| ---------- | ----------------------------------------------------------- | -------------------------------- | ------- | --------------- | ------------------------------------------------------------------------- |
| US014-T001 | Harden stale-save contract evidence across Campaign Record  | tdd                              | Done    | US-013          | Core, persistence, and remote stale-save tests                            |
| US014-T002 | Build member-facing stale-save conflict resolution surface  | svelte-5                         | Done    | US014-T001      | Component and browser validation                                          |
| US014-T003 | Add US-014 acceptance, security, and validation evidence    | Validation and security evidence | Done    | US014-T002      | Focused acceptance, boundary, coverage, integration, browser, and build validation |

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

Each implementation Task should finish with implementation review, task/state documentation updates, a commit, and cleanup of any required local runtime before advancing `docs/STATE.md` to the next Task.

## Task Breakdown Review (2026-06-14)

**Verdict:** Pass.

**Scope reviewed:** US-014 acceptance-criteria traceability, ADR-006 stale-save invariant, ADR-007 publication stability, US-014 design readiness, Campaign Record ownership, Membership and Access authorization, UI conflict state, validation expectations, privacy/redaction posture, and release-readiness separation.

**Findings:** No blocking findings.

**Traceability:**

- `AC1` is covered by contract hardening across core, persistence, and remote stale-save paths in `US014-T001`, then final story validation in `US014-T003`.
- `AC2` is covered by the member-facing stale conflict state in `US014-T002`, including local text preservation, newer revision metadata, and no last-write-wins language.
- `AC3` is covered by persistence/latest-pointer validation in `US014-T001` and browser validation in `US014-T002`/`US014-T003`.

**Boundary review:**

- Campaign Record owns draft revision save semantics, latest draft state, and stale-save conflict result shape.
- Membership and Access remains the authorization source before exposing campaign-log content, editor payload, revision metadata, transcript content, or official-record content.
- Session Processing is not changed by US-014.
- ADR-006 is binding: stale saves must be rejected without advancing latest, and local unsaved editor text must be preserved at the UI boundary.
- ADR-007 remains binding: stale draft saves must not mutate official published versions or supporting transcript snapshots.
- Compare/restore, merge, branching, comments, suggestions, approvals, publication, real-time collaboration, provider diagnostics, and real-provider calls remain out of scope.

**Validation review:**

- TDD is required for `US014-T001` because it reinforces concurrency, authorization, and redaction behavior across framework-free and adapter surfaces.
- UI/component and browser validation are required for `US014-T002` because the story changes the visible conflict state and mobile behavior.
- Final validation in `US014-T003` must include focused stale-save tests, full validation, browser validation, import-boundary checks, and no-real-provider/redaction scans.

**Release-readiness review:**

- US-014 remains independently valid with seeded draft revisions, stale editor states, and fake/local adapters.
- The M001 real Voxtral/Mistral provider-readiness gap remains tracked in `docs/STATE.md` and is not closed by this task set.

**Residual risks / assumptions:**

- US-013 already implements the lower-level stale-save rejection path. US-014 should not rewrite that architecture unless focused tests expose a product-visible gap.
- "Keep local text visible" may be represented as an explicit action, a persistent conflict mode, or a dismiss control; implementation should choose the smallest surface that satisfies the reviewed design without adding merge/compare behavior.

## Tasks

### US014-T001 - Harden Stale-Save Contract Evidence Across Campaign Record

**Status:** Done
**Linked User Story:** US-014
**Acceptance Criteria Covered:** AC1, AC3
**Primary Skill / Focus:** tdd
**Additional Concerns:** optimistic concurrency, authorization, redaction, latest-pointer stability, publication stability
**Context / Area:** `src/lib/modules/campaign-record/core/**`, `src/lib/server/modules/campaign-record/**`, `src/lib/modules/campaign-record/adapters/drivers/remote/**`
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; US-014 protects Campaign Record draft revision saves and does not call real providers.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral processing path remains unproven and tracked as a release-readiness gap.

**Goal:**
Ensure Campaign Record stale-save behavior is explicitly validated across core, persistence, and remote boundaries for US-014 acceptance before UI work deepens the conflict surface.

**Scope:**

- Add or tighten focused tests proving stale campaign-log draft saves require a base revision and reject when a newer latest saved draft exists.
- Prove stale saves do not append a revision, advance the latest pointer, mutate current draft compatibility rows, mutate official published records, or affect transcript/raw-audio references.
- Prove stale conflict results expose only safe latest revision metadata needed for the UI and do not echo submitted local campaign-log text or latest campaign-log content.
- Prove non-member stale-save attempts do not load or save private campaign-log content and do not reveal revision metadata.
- Prove current latest-base saves still succeed after the stricter stale-save coverage.
- Prefer adding tests around existing US-013 behavior before changing production code.

**Non-goals:**

- New schema or migration unless tests reveal a real persistence gap.
- New remote functions.
- UI conflict controls.
- Publication, compare/restore, merge, branch, comments, suggestions, approvals, live collaboration, provider diagnostics, or real provider calls.

**Dependencies:**

- Completed US-013 core, persistence, remote, and editor behavior.
- US-014 design.
- ADR-006 optimistic concurrency.
- ADR-007 publication snapshot boundaries.

**Implementation Notes:**

- Use existing Campaign Record service API and draft revision repository SPI shapes where possible.
- If a production gap is found, keep fixes scoped to Campaign Record concurrency/result/redaction behavior.
- Do not widen stale conflict results with campaign-log content.

**Validation:**

- TDD core tests for stale save rejection, current-base success, metadata-only conflict, local submitted content not echoed, and publication stability.
- Focused persistence integration tests for atomic stale rejection and latest-pointer stability.
- Focused remote integration tests for stale conflict mapping, denied-path concealment, invalid input, and no submitted-content echoing.
- Run focused commands for changed test areas plus `npm run check`, `npm run lint`, and `npm run check:boundaries`.

**Definition of Done:**

- US-014 stale-save invariant is explicitly covered across core, persistence, and remote boundaries.
- Stale saves cannot silently overwrite the newer latest saved draft.
- Conflict results remain UI-safe and redacted.
- Current latest-base saves still work.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- This Task may be mostly test hardening if US-013 behavior already satisfies the invariant. That is acceptable if fresh tests prove the acceptance path.

**Completion Evidence (2026-06-14):**

- Added remote-driver validation that blank campaign-log draft base revision input is rejected before caller extraction.
- Hardened persistence integration coverage for stale campaign-log draft saves across Drizzle/PGlite and fake repositories:
  - stale save returns `stale_draft_revision` with safe latest-revision metadata only;
  - submitted stale campaign-log text is not echoed;
  - latest revision history remains the member-saved revision plus the generated base revision, proving no appended stale revision;
  - raw-audio material, draft transcript material, latest visible draft campaign log, and published session record material remain stable after stale rejection;
  - latest official record reader still returns the unchanged official record.
- Existing core stale-save tests remained green; no production code changes were required.
- TDD / test-first note: new persistence assertions initially failed before fixture support for transcript and published material parity was added, then passed. The final work is test/evidence hardening around existing US-013 production behavior, not a production behavior change.
- Validation passed:
  - `npm run test:unit -- src/lib/modules/campaign-record/core/campaign-log-draft-revision.service.spec.ts` - 1 file / 7 tests passed.
  - `npm run test:integration -- src/lib/server/modules/us013-campaign-log-draft-revision-persistence.integration.spec.ts` - 1 file / 7 tests passed.
  - `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` - 1 file / 25 tests passed.
  - `npm run check` - passed with 0 Svelte diagnostics.
  - `npm run lint` - passed.
  - `npm run check:boundaries` - passed, 164 modules / 136 dependencies cruised.
  - `git diff --check` - passed.
  - Changed-line provider/redaction scan for provider calls, API keys, auth headers, prompts, raw-audio storage keys, and console logging - no matches.
- Implementation review: pass; scope is test-only, core/adapters boundaries are preserved, conflict payloads remain metadata-only, and the M001 real-provider release-readiness gap remains unclosed.

### US014-T002 - Build Member-Facing Stale-Save Conflict Resolution Surface

**Status:** Done
**Linked User Story:** US-014
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** sveltekit, shadcn-svelte
**Additional Concerns:** accessibility, mobile behavior, local unsaved state, stale-conflict clarity, privacy, no compare/merge scope
**Context / Area:** `src/lib/components/campaign-record/**`, session workspace route composition, route/browser tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; UI validation uses seeded/fake draft revision data and existing local read/save wiring.
**Fake/local-only Remainder:** M001 real provider processing path remains unproven and tracked as a release-readiness gap.

**Goal:**
Turn the minimal US-013 stale-save alert into a clear member-facing conflict state that preserves local text, identifies that a newer saved draft exists, and helps the member safely return to the latest saved draft without adding compare/merge workflows.

**Scope:**

- Show a prominent stale-save conflict state near the draft campaign-log save controls.
- State that the save did not happen, a newer saved draft exists, and local text was not saved or discarded.
- Show safe latest revision metadata when available.
- Keep local editor text visible after conflict.
- Provide conflict actions aligned with the design, such as loading the latest saved draft, keeping local text visible, and discarding local edits.
- Ensure loading or reopening after conflict shows the newer saved draft as latest.
- Keep official record, transcript support, and raw-audio references unchanged.
- Keep mobile layout single-column with conflict actions reachable and no horizontal overflow.
- Ensure no publish, approval, compare, restore, branch, merge, comment, suggestion, provider diagnostic, or real-time collaboration controls are introduced.

**Non-goals:**

- Rich rebase, compare, restore, merge, branch, comments, suggestions, approvals, publication, live cursors, provider diagnostics, admin controls, or real-provider calls.
- Transcript correction or speaker-label mapping changes except coexistence validation.

**Dependencies:**

- `US014-T001`.
- US-014 story design.
- Existing US-013 campaign-log draft editor and remote read/save operations.

**Implementation Notes:**

- Keep route/page components as composition surfaces; conflict behavior should remain in app-owned Campaign Record presentation components.
- Use Svelte 5 state patterns for local conflict state and preserved editor text.
- Avoid autosave and avoid retry loops that repeatedly submit a stale base without clear user intent.
- Do not log edited campaign-log content from client or server error handling.

**Validation:**

- Component tests for:
  - stale conflict state copy and latest revision metadata;
  - local editor text preserved after stale save;
  - conflict action for loading/reopening latest saved draft;
  - discard/local clear behavior affects only local unsaved text;
  - current-base save still succeeds after conflict handling changes;
  - no overwrite, merge, compare, restore, publication, approval, provider diagnostic, or real-time collaboration language/controls;
  - mobile-relevant layout/state assertions where component tests can cover them.
- Browser/E2E validation proving:
  - one member opens an older base, another member saves, and the first member's stale save is prevented;
  - the first member sees clear conflict copy while local text remains visible;
  - normal reload/open shows the newer saved draft as latest;
  - latest official record content and transcript content remain unchanged;
  - non-member direct paths hide private campaign-log/editor/revision/transcript/official content;
  - mobile viewport has no horizontal overflow and reachable conflict actions.
- Run focused component/browser checks plus `npm run validate:browser` when browser behavior is implemented.

**Definition of Done:**

- Stale-save conflicts are visible, specific, and safe for invited members.
- Local unsaved text remains visible after conflict.
- The newer saved draft remains the latest saved draft on normal reopen/reload.
- Published/official record content remains separate and stable.
- The UI remains accessible, mobile-safe, and aligned with `docs/work/M001-US-014/DESIGN.md`.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- The smallest acceptable conflict action model should avoid implying compare/merge. If implementation discovers the conflict cannot be made clear without a richer product choice, pause and route back to `product-direction`.

**Completion Evidence (2026-06-14):**

- Added a member-facing stale-save conflict state inside the existing campaign-log draft editor:
  - focus moves to the inline alert after a stale save result;
  - the member sees that a newer saved draft exists and that local text was not saved or discarded;
  - safe latest-revision metadata is shown without campaign-log content;
  - normal save/discard controls are disabled while the editor is on a stale base;
  - conflict actions can load the latest saved draft, keep local text visible, or discard local stale edits by loading the protected latest saved draft.
- Preserved the accepted product scope:
  - local stale editor text remains visible until the member explicitly loads/discards it;
  - loading or reopening shows the newer latest saved draft;
  - no publish, approval, compare, restore, branch, merge, comment, suggestion, provider diagnostic, real-time collaboration, or real-provider controls were introduced.
- Added component coverage for stale conflict copy, latest revision metadata, local text preservation, conflict actions, disabled stale save retry, and no overwrite/merge/compare/restore/publish/approve controls.
- Added browser coverage for two invited members editing from different bases, stale save prevention, protected newer latest draft loading, official-record stability, normal reload behavior, and mobile no-horizontal-overflow behavior.
- TDD / test-first evidence:
  - `npm run test:component -- src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts` initially failed the new conflict-surface expectations before implementation: 4 failed tests, 15 passed.
  - After implementation, the focused component suite passed with 1 file / 19 tests.
- Validation passed:
  - `npm run test:component -- src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts` - 1 file / 19 tests passed.
  - `npm run test:e2e -- src/routes/campaign-session.e2e.ts` - 22 tests passed.
  - `npm run validate:browser` - 5 component files / 63 tests passed plus 22 Playwright tests passed.
  - `npm run check` - passed with 0 Svelte diagnostics after changing the new stale-conflict alert `tabindex` to numeric binding form.
  - `npm run lint` - passed.
  - `npm run check:boundaries` - passed, 164 modules / 136 dependencies cruised.
  - `git diff --check` - passed.
  - Changed-line provider/redaction scan for provider calls, API keys, auth headers, prompts, raw-audio storage keys, private raw-audio paths, and console logging - no matches.
- Implementation review: pass; changed code stays in the app-owned Campaign Record presentation component and route E2E tests, reuses existing remote read/save operations, preserves ADR-006/ADR-007 behavior, keeps sensitive content out of conflict metadata, and leaves the M001 real-provider release-readiness gap visible and unclosed.

### US014-T003 - Add US-014 Acceptance, Security, And Validation Evidence

**Status:** Done
**Linked User Story:** US-014
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Validation and security evidence
**Relevant Installed Skills:** review, handoff-writer
**Additional Concerns:** acceptance evidence, privacy/redaction, product-surface review, lifecycle state, release-readiness tracking
**Context / Area:** `docs/work/M001-US-014/TASKS.md`, `docs/STATE.md`, focused validation artifacts
**Release-readiness Impact:** Tracks gap for later gate
**Real-path Evidence:** Not applicable to US-014 final validation unless a later accepted task explicitly adds real-provider testing. This task must keep the M001 real-provider readiness gap visible.
**Fake/local-only Remainder:** Real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and gated/cost-capped real-provider validation remain unproven until planned by a later release-readiness workflow.

**Goal:**
Record final US-014 acceptance, security/privacy, product-surface, validation, review, and lifecycle evidence.

**Scope:**

- Prove `AC1`: stale save attempts are prevented and cannot silently overwrite a newer saved draft revision.
- Prove `AC2`: the editor clearly tells the member that a newer saved draft exists.
- Prove `AC3`: normal reopen/reload shows the newer saved draft as latest.
- Prove local unsaved text remains visible after stale save rejection.
- Prove stale saves do not mutate transcript text, latest official record content, existing published versions, or raw-audio references.
- Prove non-member/unauthenticated paths do not expose campaign-log content, submitted local text, revision metadata, transcript content, section details, source references, or official-record content.
- Prove US-014 does not add publish, approval, compare, restore, branch, merge, comment, suggestion, provider diagnostic, or real-time collaboration controls.
- Run focused core, persistence, remote, component, and browser validation added by `US014-T001` and `US014-T002`.
- Run import-boundary, coverage, integration, browser, and build validation expected by changed surfaces.
- Perform implementation and product-surface review.
- Update lifecycle docs and commit after review/validation pass.

**Non-goals:**

- New product scope.
- New architecture decisions.
- Real-provider tests.
- Publication validation beyond proving stale draft saves do not mutate official records.
- Rich merge/compare/restore workflows beyond the accepted stale-save clarity behavior.

**Dependencies:**

- `US014-T002`.
- All relevant validation evidence from `US014-T001` and `US014-T002`.

**Implementation Notes:**

- Include no-real-provider evidence for touched lines and changed modules because this story sits near provider-produced campaign-log material.
- Keep validation notes concise and evidence-based.
- Do not advance to `US-015` until review, handoff/state update, commit, and runtime/context cleanup are complete.

**Validation:**

- Focused tests from `US014-T001` and `US014-T002`.
- `npm run check`.
- `npm run lint`.
- `npm run check:boundaries`.
- `npm run test:coverage`.
- `npm run test:integration`.
- `npm run validate:browser`.
- `npm run validate`.
- Changed-code no-real-provider and redaction scans for provider calls, API keys, auth headers, prompts, raw provider payloads, raw-audio URLs, storage keys, transcript content, and campaign-log content in logs/diagnostics.

**Definition of Done:**

- US-014 acceptance criteria are backed by fresh automated validation evidence.
- Security/privacy evidence proves denied and failure paths do not leak private campaign materials.
- Product-surface review confirms the conflict state matches US-014 design and preserves campaign-log primacy, local text, mobile safety, and no-merge/no-publication scope.
- Lifecycle state, task evidence, milestone/story status as appropriate, and handoff notes are updated.
- M001 real-provider release-readiness gap remains visible and unclosed unless a separate accepted real-provider readiness task has actually provided gated provider evidence.

**Risks / Assumptions:**

- Full `npm run validate` and `npm run validate:browser` may be slower after new E2E coverage. Do not replace them with only focused checks for final story evidence unless a blocking infrastructure issue is documented.

**Completion Evidence (2026-06-14):**

- Acceptance evidence:
  - `AC1` passed: stale campaign-log draft saves are rejected across core, persistence, remote, component, and route browser coverage; repeated stale saves are disabled in the editor while the stale conflict is active.
  - `AC2` passed: the editor renders a focused inline conflict state saying a newer saved draft exists, confirms local text was not saved or discarded, and shows safe latest-revision metadata.
  - `AC3` passed: persistence tests prove the latest pointer remains on the newer saved draft, and Playwright proves load/reload shows the newer protected draft as latest.
- Security/privacy evidence:
  - Stale conflict results remain metadata-only and do not echo submitted local campaign-log content or latest campaign-log content.
  - Persistence evidence proves stale saves do not append revisions or mutate raw-audio material, draft transcript material, latest visible draft campaign-log material, or published/official record material.
  - Remote and browser validation cover denied/non-member paths without exposing private campaign material, revision content, transcript detail, retry/processing details, or official-record content.
  - Added UI controls do not introduce publish, approval, compare, restore, branch, merge, comment, suggestion, provider diagnostic, real-time collaboration, or provider-call scope.
- Product-surface review: pass. The stale conflict is an inline collaboration safety state inside the existing campaign-log editor, moves focus to the alert, preserves local text, keeps campaign-log primacy, provides clear actions, remains mobile-safe through Playwright no-horizontal-overflow coverage, and avoids merge/compare/publication language.
- Validation review: pass. Fresh validation matches the Task Definition of Done and uses fake/local or seeded data appropriately for independent US-014 validation. The real Voxtral/Mistral provider path is not applicable to this story and remains an M001 release-readiness gap.
- Focused validation passed:
  - `npm run test:unit -- src/lib/modules/campaign-record/core/campaign-log-draft-revision.service.spec.ts` - 1 file / 7 tests passed.
  - `npm run test:integration -- src/lib/server/modules/us013-campaign-log-draft-revision-persistence.integration.spec.ts` - 1 file / 7 tests passed.
  - `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` - 1 file / 25 tests passed.
  - `npm run test:component -- src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts` - 1 file / 19 tests passed.
  - `npm run test:e2e -- src/routes/campaign-session.e2e.ts` - 22 tests passed.
- Full validation passed:
  - `npm run validate:browser` - 5 component files / 63 tests passed plus 22 Playwright tests passed.
  - `npm run validate` - passed: `svelte-check` found 0 errors / 0 warnings; Prettier and ESLint passed; import boundaries passed with 164 modules / 136 dependencies cruised; 12 skills and 33 referenced skill resources validated; unit coverage passed with 16 files / 121 tests and 88.17% statement coverage; integration passed with 20 files / 131 tests; production build passed.
- Redaction/no-real-provider evidence:
  - `git diff -U0 HEAD~2..HEAD -- src | rg -n "MISTRAL|VOXTRAL|GOOGLE|OPENAI|api[_-]?key|authorization|bearer|process\\.env|fetch\\(|provider|prompt|storageKey|private/raw-audio|console\\."` - no matches.
  - Broader sensitive-term scan over US-014 changed source lines only matched expected UI labels and test fixtures for campaign-log, transcript, and raw-audio stability; it found no logging, private URLs, storage keys, auth headers, provider payloads, or real-provider calls.
- Lifecycle evidence: US-014 is implemented. M001 release readiness still has the explicit real Voxtral/Mistral Session Processing gap; US-014 did not close or claim that gap.
