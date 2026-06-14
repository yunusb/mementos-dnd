# Tasks - US-012 Review Draft Campaign Log Sections

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-012 - Review Draft Campaign Log Sections](../../product/milestones/M001/user-stories/US-012-review-draft-campaign-log-sections.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design: [US-012 Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-004](../../decisions/ADR-004-split-session-processing-from-campaign-record.md), [ADR-007](../../decisions/ADR-007-snapshot-published-session-records.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-017](../../decisions/ADR-017-adopt-shadcn-svelte-ui-foundation.md)

## Acceptance Criteria Map

- `AC1`: Given a draft campaign log exists, when an invited table member opens it, then the draft campaign log is visible as non-canonical draft content.
- `AC2`: Given a draft campaign log exists, when an invited table member opens it, then it contains the accepted MVP sections from M001: recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- `AC3`: Given generated output is wrong or incomplete, when an invited table member reviews the draft, then the draft remains editable through later campaign-log editing behavior and is not treated as the official record.

## Review Status

- Task breakdown drafted on 2026-06-14.
- Task breakdown reviewed on 2026-06-14.
- Verdict: pass.
- Recommended next step: implement `US012-T001` with `svelte-5`.

## Task Overview

| ID         | Task                                                     | Primary Skill / Focus            | Status    | Depends On        | Validation                                                                         |
| ---------- | -------------------------------------------------------- | -------------------------------- | --------- | ----------------- | ---------------------------------------------------------------------------------- |
| US012-T001 | Refine member-facing campaign-log section review surface | svelte-5                         | Completed | US-007, DESIGN.md | Component and browser validation                                                   |
| US012-T002 | Add US-012 acceptance, security, and validation evidence | Validation and security evidence | Completed | US012-T001        | Focused acceptance, boundary, coverage, integration, browser, and build validation |

Unless explicitly marked not applicable, implementation task validation should include `npm run test:coverage` through the default `npm run validate` path when framework-free core/application code changes.

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

## Task Breakdown Review (2026-06-14)

**Verdict:** Pass.

**Scope reviewed:** US-012 story design readiness, acceptance-criteria traceability, bounded-context ownership, task sequencing, validation expectations, privacy/redaction posture, UI scope boundaries, and release-readiness separation.

**Findings:** No blocking findings.

**Traceability:**

- `AC1` is covered by the campaign-log review surface task and final acceptance validation proving draft/non-official framing.
- `AC2` is covered by section-order component/browser validation and final acceptance evidence for the accepted MVP sections.
- `AC3` is covered by review framing that keeps generated output draft/non-canonical, excludes edit/save/publish controls from US-012, and leaves later editing behavior to US-013.

**Boundary review:**

- Campaign Record owns product-accessible draft campaign-log materials and the session workspace surface.
- Membership and Access remains the authorization source for campaign materials before campaign-log content is exposed.
- Session Processing is not changed by US-012; the story reviews already-produced or seeded Campaign Record draft campaign-log material.
- ADR-007 remains binding: reviewing a draft does not mutate official published versions.
- US-013 editing/revision history, US-014 stale-save conflict behavior, US-015 publication, provider diagnostics, comments, suggestions, approval workflows, and real-time collaboration remain out of scope.

**Validation review:**

- UI/component-first validation is appropriate for `US012-T001` because no new core, persistence, or remote contracts are planned.
- Existing US-007 campaign-log contracts and read behavior can be reused, but US-012 must add fresh evidence for review framing, no edit/publish control leakage, mobile behavior, and denied-state concealment.
- Acceptance, no-real-provider, redaction, coverage, integration, browser, build, review, handoff, and lifecycle evidence is represented in `US012-T002`.

**Release-readiness review:**

- US-012 remains independently valid with seeded draft campaign logs and fake/local adapters.
- The M001 real Voxtral/Mistral provider-readiness gap remains tracked in `docs/STATE.md` and is not closed by this task set.

**Residual risks / assumptions:**

- The existing US-007 campaign-log surface may already satisfy much of US-012. Implementation should avoid adding review controls that imply saved review state, approvals, editing, or publication.

## Tasks

### US012-T001 - Refine Member-Facing Campaign-Log Section Review Surface

**Status:** Completed
**Linked User Story:** US-012
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** sveltekit, shadcn-svelte
**Additional Concerns:** accessibility, mobile behavior, section-review hierarchy, privacy, no edit/publish controls
**Context / Area:** `src/lib/components/campaign-record/session-draft-campaign-log.svelte`, session workspace composition, route/browser tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; UI validation uses seeded/fake draft campaign-log data and existing local read wiring.
**Fake/local-only Remainder:** M001 real provider processing path remains unproven and tracked as a release-readiness gap.

**Goal:**
Make the existing draft campaign-log surface explicitly support section-by-section review while preserving draft/non-official framing and campaign-log-first hierarchy.

**Scope:**

- Keep the draft campaign log visible as non-canonical draft content.
- Preserve all accepted MVP sections in stable order.
- Add or refine lightweight section-review orientation, such as a section overview or equivalent review framing, without creating a saved checklist.
- Keep empty sections visible with explicit empty copy.
- Keep uncertainty/source-reference context as review support only when already present.
- Preserve transcript support below the campaign log for fact checking.
- Ensure no edit, save-revision, approval, compare/restore, or publish controls are introduced by US-012.
- Keep latest official record content visually separate and stable.
- Keep pending, failed, missing, and non-member states free of speculative/private campaign-log content.
- Validate mobile layout with no horizontal overflow, readable sections, usable review orientation, and no overlapping text.

**Non-goals:**

- Campaign-log editing, saving revisions, stale-save conflict handling, comments, suggestions, approvals, publication, compare/restore, correction drafts, deletion, provider diagnostics, benchmark scores, admin controls, or real provider calls.

**Dependencies:**

- Completed US-007 structured draft campaign-log read surface.
- Completed US-009/US-010/US-011 transcript support tools, which remain secondary.
- US-012 story design.

**Implementation Notes:**

- Prefer extending the app-owned draft campaign-log component rather than adding review markup directly in a route file.
- Use Svelte 5 runes only where local presentation state is needed; this story should not add saved review state.
- Use existing app-owned UI primitives and visual language.
- Preserve typed presentation props and route files as composition surfaces.
- Avoid logging campaign-log content, transcript text, or private section details in diagnostics.

**Validation:**

- Component tests for:
  - draft/non-official campaign-log framing;
  - all accepted MVP sections in stable order;
  - section-review orientation, if added;
  - explicit empty-section copy;
  - uncertainty/source-reference context as review support without official-record language;
  - no edit/save/publish/approval controls in US-012;
  - pending and failed campaign-log states hiding speculative or stale generated content.
- Browser/E2E validation proving:
  - invited member sees draft campaign-log sections as primary review material;
  - transcript support remains secondary and reachable;
  - latest official record content remains separate and unchanged;
  - non-member direct paths hide campaign-log content, transcript content, and review affordances;
  - mobile viewport has no horizontal overflow and readable campaign-log sections.
- Run focused component/browser checks plus `npm run validate:browser` when browser behavior is implemented.

**Definition of Done:**

- Invited members can review the draft campaign log section by section from the session workspace.
- The surface remains draft/non-official and does not imply editing, saving, approval, or publication.
- All accepted MVP sections remain visible in stable order, including empty sections.
- The UI remains accessible, mobile-safe, and aligned with `docs/work/M001-US-012/DESIGN.md`.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- Much of US-012 may already be covered by US-007. If implementation confirms the existing surface satisfies most review needs, keep changes focused on review orientation, missing validation, and documentation rather than adding new product scope.

**Implementation Notes (2026-06-14):**

- Updated the app-owned draft campaign-log component to frame existing structured campaign-log material as section review with the copy `Review generated sections before editing or publication.`
- Added a lightweight `Campaign log section overview` navigation surface with links for all accepted MVP sections in stable order.
- Rendered existing campaign-log source references as review support only: timestamp ranges such as `Source: 00:00-00:04` or generic `Source: transcript segment`, without raw transcript text, provider IDs, prompts, or provider payloads.
- Preserved draft/non-official badges, empty-section copy, uncertainty review notes, transcript support below the campaign log, and latest official record separation.
- Did not add edit, save-revision, approval, compare/restore, publish, provider diagnostic, or real-provider controls.

**TDD / Component-First Evidence (2026-06-14):**

- Red: `npm run test:component -- src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts` failed 2 new tests for missing section-review orientation and source-reference rendering.
- Green: the same focused component spec passed after implementation: 1 file, 8 tests.
- Regression fix: full `npm run validate:browser` initially found a fixture-variant locator issue in the new route test after earlier E2E flows mutated fake campaign-log content. The test was corrected to scope the recap assertion to the `Recap` region, then focused and full browser validation passed.

**Validation Evidence (2026-06-14):**

- Passed: `npm run test:component -- src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts` (1 file, 8 tests).
- Passed: `npm run test:e2e -- --grep "US-012"` (2 tests).
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run validate:browser` (5 component files / 52 tests, 20 E2E tests).
- Not applicable: core/application coverage, import-boundary, integration, migration, and real-provider validation for this Task because only app-owned presentation and browser tests changed.

**Implementation Review (2026-06-14):**

- Verdict: pass.
- Findings: no blocking findings.
- Scope review: changes are limited to the draft campaign-log presentation component, component tests, and member/non-member route E2E coverage.
- Boundary review: no core, persistence, remote, server-only, provider, or logging code changed; UI-safe remote data remains the input boundary.
- Product-surface review: campaign-log-first hierarchy is preserved, section overview wraps for mobile, denied paths hide review affordances, and no edit/save/publish/approval controls are introduced.
- Release-readiness review: this Task uses seeded/fake draft campaign-log material and does not close the M001 real Voxtral/Mistral provider-readiness gap.

### US012-T002 - Add US-012 Acceptance, Security, And Validation Evidence

**Status:** Completed
**Linked User Story:** US-012
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Validation and security evidence
**Relevant Installed Skills:** review, handoff-writer
**Additional Concerns:** acceptance evidence, privacy/redaction, product-surface review, lifecycle state, release-readiness tracking
**Context / Area:** `docs/work/M001-US-012/TASKS.md`, `docs/STATE.md`, focused validation artifacts
**Release-readiness Impact:** Tracks gap for later gate
**Real-path Evidence:** Not applicable to US-012 final validation unless a later accepted task explicitly adds real-provider testing. This task must keep the M001 real-provider readiness gap visible.
**Fake/local-only Remainder:** Real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and gated/cost-capped real-provider validation remain unproven until planned by a later release-readiness workflow.

**Goal:**
Record final US-012 acceptance, security/privacy, product-surface, validation, review, and lifecycle evidence.

**Scope:**

- Prove `AC1`: invited members see draft campaign-log content as draft/non-canonical material.
- Prove `AC2`: the draft campaign log contains all accepted MVP sections in stable order.
- Prove `AC3`: wrong or incomplete generated output remains draft material for later editing behavior and is not treated as the official record.
- Prove non-member/unauthenticated paths do not expose campaign-log content, transcript content, section details, review affordances, or official-record content.
- Prove US-012 does not add edit/save-revision/approval/publish controls.
- Prove reviewing sections does not mutate transcript text, draft campaign-log content, latest official record content, or published versions.
- Run focused component and browser validation added by `US012-T001`.
- Run import-boundary, coverage, integration, browser, and build validation expected by changed surfaces.
- Perform implementation and product-surface review.
- Update lifecycle docs and commit after review/validation pass.

**Non-goals:**

- New product scope.
- New architecture decisions.
- Real-provider tests.
- Campaign-log editing or publication validation.
- Revision history, stale-save conflict validation, or provider-quality benchmarking.

**Dependencies:**

- `US012-T001`.
- All relevant existing US-007 validation evidence for draft campaign-log read behavior.

**Implementation Notes:**

- Include no-real-provider evidence for touched lines if Session Processing/provider modules are nearby or if validation could be ambiguous.
- Keep validation notes concise and evidence-based.
- Do not advance to `US-013` until review, handoff/state update, commit, and runtime/context cleanup are complete.

**Validation:**

- Focused tests from `US012-T001`.
- Existing US-007 campaign-log component/route validation where still relevant.
- `npm run check`.
- `npm run lint`.
- `npm run check:boundaries`.
- `npm run test:coverage`.
- `npm run test:integration`.
- `npm run validate:browser`.
- `npm run validate`.
- Product-surface review of desktop/mobile section review, denied states, empty sections, uncertainty/source support, no-overlap/no-horizontal-overflow evidence, and no edit/publish control leakage.
- Redaction review that transcript text, campaign-log content, prompts, raw provider responses, and private storage details are not written to operational logs.

**Definition of Done:**

- US-012 acceptance criteria have fresh validation evidence.
- Security/privacy and redaction expectations are recorded.
- Product-surface review has passed or has accepted follow-ups.
- Lifecycle state points to the next User Story or release-readiness gate without hiding the M001 real-provider gap.
- Review and handoff evidence are recorded.
- Commit exists for the completed task set.

**Risks / Assumptions:**

- Since US-012 uses seeded/fake draft campaign-log material for independent validation, the task set must not claim deployable MVP processing readiness.

**Final Acceptance Evidence (2026-06-14):**

- `AC1` passed: invited members see the draft campaign log with `Draft, not official`, `Generated draft material`, and the review framing `Review generated sections before editing or publication.`
- `AC2` passed: component and route validation cover all accepted MVP sections in stable order: recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- `AC3` passed: the surface keeps generated output as draft/non-canonical material, adds no edit/save-revision/approval/publish controls in US-012, and leaves campaign-log editing to US-013.
- Latest official record separation passed: the US-012 route test captures the official record text before review navigation and proves it remains unchanged.
- Transcript support hierarchy passed: E2E verifies the draft campaign log appears above the draft transcript and transcript support remains reachable below.
- Mobile product-surface evidence passed: E2E verifies the campaign-log section overview is visible on a 390px mobile viewport, sections remain readable, and the document has no horizontal overflow.

**Security / Privacy / Redaction Evidence (2026-06-14):**

- Non-member denial passed: direct session E2E hides campaign-log content, transcript content, official-record content, section overview, and section-review affordances.
- Source-reference rendering is UI-safe: component tests prove only timestamp ranges or generic `Source: transcript segment` labels appear; raw transcript text and provider details are not rendered.
- No new logs, storage URLs, browser storage, provider calls, server handlers, core contracts, persistence adapters, migrations, or remote functions were added.
- Changed-code real-provider scan passed with no matches for Mistral/Voxtral calls, `fetch(`, API keys, authorization headers, private raw-audio URLs, storage keys, download URLs, prompts, or raw provider payload patterns.
- Real-provider evidence remains not applicable for US-012 final validation; this User Story reviews already-produced or seeded draft campaign-log material.

**Validation Evidence (2026-06-14):**

- Passed: `npm run test:component -- src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts` (1 file, 8 tests).
- Passed: `npm run test:e2e -- --grep "US-012"` (2 tests).
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run validate`:
  - `npm run check`
  - `npm run lint`
  - `npm run check:boundaries` (162 modules, 132 dependencies, no violations)
  - `npm run validate:skills` (12 skills and 33 referenced skill resources)
  - `npm run test:coverage` (15 unit files, 114 tests, coverage thresholds passed)
  - `npm run test:integration` (19 files, 119 tests)
  - `npm run build`
- Passed: `npm run validate:browser` (5 component files / 52 tests, 20 E2E tests).
- Not applicable: migrations and real-provider tests; no schema, persistence, or provider-path code changed.

**Final Review (2026-06-14):**

- Verdict: pass.
- Findings: no blocking findings.
- Traceability review: US-012 design, acceptance criteria, implementation, component tests, route E2E, and final validation evidence align.
- Boundary review: Campaign Record presentation reads UI-safe draft material only; Membership and Access denial remains enforced by existing reads; Session Processing and provider paths are unchanged.
- Product-surface review: the section overview supports review without saved checklist state, edit controls, approvals, publication, provider diagnostics, or real-time collaboration.
- Lifecycle review: US-012 can be marked implemented after this task set; next lifecycle step is US-013 story-level product/design direction before task breakdown. The M001 real Voxtral/Mistral provider-readiness gap remains open and release-blocking.

**Handoff Notes (2026-06-14):**

- US-012 is implemented with seeded/fake draft campaign-log validation only.
- The next User Story is `US-013 - Save Campaign Log Draft Revisions`; because it is UI-facing and introduces editing/revision behavior, create `docs/work/M001-US-013/DESIGN.md` with `product-direction` before task breakdown or implementation.
- Do not claim M001 release readiness until the real Voxtral/Mistral processing path, usage/cost records, and gated real-provider validation are planned and completed or explicitly deferred by an accepted release decision.
