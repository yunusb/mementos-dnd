# Tasks - US-008A Align Visual Experience With Product Direction

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-008A - Align Visual Experience With Product Direction](../../product/milestones/M001/user-stories/US-008A-align-visual-experience-with-product-direction.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design: [US-008A Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-017](../../decisions/ADR-017-use-svelte-tailwind-shadcn-ui-foundation.md)

## Acceptance Criteria Map

- `AC1`: Desktop campaign/session surfaces follow Product Direction and Design: context visible, campaign log primary when present, transcript/raw audio supporting, repeated-review hierarchy clear.
- `AC2`: Mobile campaign/session surfaces preserve context, reachable primary actions, readable long-form material, no horizontal overflow, and no overlapping state text.
- `AC3`: Empty, denied, loading, unavailable, failed, retryable, draft, ready-for-review, and success states are consistent, specific, accessible, and private.
- `AC4`: Product-surface review uses the generated visual example for mood, density, hierarchy, and restrained tabletop cues without requiring pixel parity or adding behavior.
- `AC5`: Generic visual patterns that conflict with direction are captured as findings or follow-ups before product readiness.

## Review Status

- Story design drafted and reviewed on 2026-06-13.
- Task breakdown drafted on 2026-06-13.
- Task breakdown reviewed on 2026-06-13.
- Verdict: pass.
- `US008A-T001` completed on 2026-06-13.
- `US008A-T002` completed on 2026-06-13.
- `US008A-T002` implementation and product-surface review passed on 2026-06-13.
- `US008A-T003` completed on 2026-06-13.
- `US008A-T003` implementation and product-surface review passed with routed follow-ups on 2026-06-13.
- `US008A-T004` completed on 2026-06-13.
- `US008A-T004` implementation and product-surface review passed on 2026-06-13.
- `US008A-T005` completed on 2026-06-13.
- US-008A final acceptance, validation, and product-surface review passed on 2026-06-13.
- Recommended next step: start `product-direction` for `US-009 - Search the Draft Transcript` story-level design.

## Task Overview

| ID | Task | Primary Skill / Focus | Status | Depends On | Validation |
|---|---|---|---|---|---|
| US008A-T001 | Audit implemented M001 product surfaces against design direction | Product-surface audit | Completed | DESIGN.md | Browser screenshots/checks and prioritized findings |
| US008A-T002 | Align campaign workspace hierarchy and supporting context | svelte-5 | Completed | US008A-T001 | Component/browser validation for campaign desktop/mobile states |
| US008A-T003 | Align session workspace document hierarchy and material density | svelte-5 | Completed | US008A-T001 | Component/browser validation for session desktop/mobile states |
| US008A-T004 | Align state treatments, accessibility, and privacy-safe responsive behavior | svelte-5 | Completed | US008A-T002, US008A-T003 | Component/Playwright accessibility, denial, and no-overflow checks |
| US008A-T005 | Add US-008A acceptance, visual, security, and validation evidence | Validation and lifecycle evidence | Completed | US008A-T004 | Full browser, validation, review, and lifecycle evidence |

Unless explicitly marked not applicable, implementation task validation should include `npm run validate:browser` for visual-surface changes and `npm run validate` before story completion.

Strict TDD is not expected for purely visual alignment tasks unless behavior or state logic changes. Use component/browser tests before or alongside changes when they can express the intended state, and record why TDD is not applicable for visual-only work.

## Task Breakdown Review

**Verdict:** Pass.

**Scope reviewed:** US-008A acceptance criteria, reviewed story design, product/design direction, architecture/UI boundaries, task sequencing, validation expectations, and privacy posture.

**Findings:** No blocking findings.

**Traceability:**
- `AC1` is covered by the product-surface audit, campaign workspace alignment, session workspace alignment, and final desktop visual validation.
- `AC2` is covered by the product-surface audit, campaign/session responsive implementation tasks, state treatment task, and final mobile no-overflow validation.
- `AC3` is covered by the audit, state treatment/accessibility/privacy task, and final validation over empty, denied, loading, unavailable, failed, retryable, draft, ready-for-review, and success states.
- `AC4` is covered by the audit and implementation tasks using the generated image as mood, density, and hierarchy reference without requiring pixel parity.
- `AC5` is covered by the audit's explicit anti-pattern finding requirement and final evidence requiring findings to be resolved, accepted, or routed.

**Boundary review:**
- The plan stays product-surface focused and does not add new domain behavior, provider behavior, persistence, publication, editing, search, deletion, admin, billing, or marketing scope.
- UI work remains in app-owned presentation surfaces and route composition, preserving shadcn-svelte and SvelteKit boundaries.
- Security-sensitive denial and non-member states remain part of validation, not visual afterthoughts.

**Validation review:**
- The task set includes browser evidence before implementation, focused component/browser validation during implementation, mobile no-horizontal-overflow checks, privacy checks, `npm run validate:browser`, `npm run validate`, and final product-surface review.
- TDD is correctly marked not expected for visual-only changes, with test-first or component/browser coverage expected when state behavior changes.

**Residual risks / assumptions:**
- The audit may find no material visual changes; in that case later implementation tasks should be skipped or marked not needed rather than creating churn.
- If a privacy issue is found in remote data instead of rendering, route back to the owning implementation area before treating it as visual alignment.

## Tasks

### US008A-T001 - Audit Implemented M001 Product Surfaces Against Design Direction

**Status:** Completed
**Linked User Story:** US-008A
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
**Primary Skill / Focus:** Product-surface audit
**Relevant Installed Skills:** review, browser:browser
**Additional Concerns:** visual hierarchy, mobile behavior, accessibility, privacy, anti-pattern detection
**Context / Area:** `docs/work/M001-US-008A/**`, implemented campaign/session routes and product components

**Goal:**
Create a concrete visual-alignment audit of implemented US-001 through US-008 campaign/session surfaces before changing UI.

**Scope:**
- Inspect campaign and session routes on desktop and mobile using local fake data.
- Capture or record evidence for primary member paths, draft campaign log, transcript support, upload, processing, retry, empty/unavailable, and denied states.
- Compare actual surfaces against Product Direction, Design, US-008A Design, and the generated visual reference.
- Identify specific mismatches: hierarchy, density, mobile overflow, overlapping text, generic cards, vague state copy, privacy leakage risk, inaccessible labels/statuses, and one-note palette risk.
- Record prioritized findings and recommended implementation routing in `docs/work/M001-US-008A/AUDIT.md` or in the task evidence section.

**Non-goals:**
- Production code changes.
- New product behavior.
- Pixel-perfect matching against the generated image.
- Brand/marketing page direction.

**Dependencies:**
- Reviewed [US-008A Design](DESIGN.md).
- Implemented US-001 through US-008 surfaces.

**Implementation Notes:**
- Prefer Browser evidence for realistic desktop/mobile inspection.
- Treat findings as concrete product-surface mismatches, not subjective polish.
- If no material mismatch is found, route directly to final validation rather than inventing visual churn.

**Validation:**
- Browser desktop and mobile inspection of campaign/session surfaces.
- Mobile no-horizontal-overflow checks for representative member and denied states.
- Findings mapped to AC1 through AC5.

**Definition of Done:**
- The repo has a concise audit record with concrete findings or an explicit no-change verdict.
- Each finding has affected surface, evidence, acceptance criterion, and recommended owner task.
- No code has been changed in this audit task.

**Risks / Assumptions:**
- Visual alignment may uncover only small refinements; implementation tasks should stay proportional to audit findings.

**Implementation Result (2026-06-13):**
- Completed a local Playwright product-surface audit over representative member, non-member, desktop, mobile, normal session, and retry-failed campaign-log surfaces.
- Recorded findings in [AUDIT.md](AUDIT.md).
- Found no sampled horizontal overflow and no visible private-token leaks in audited body text.
- Found two state-coherence issues:
  - `F1`: seeded session surfaces can show `No processing yet` while draft campaign log, draft transcript, official record, and raw audio are visible.
  - `F2`: failed campaign-log retry state can show stale draft campaign log/official material and mismatched upload/raw-audio context.

**Validation Evidence (2026-06-13):**
- Passed: local Playwright audit script against `http://127.0.0.1:56001`.
- Passed: audited desktop/mobile overflow checks for campaign member, session member, non-member, and retry-failed campaign-log states.
- Passed: visible body-text scan for `private/raw-audio`, `storageKey`, `downloadUrl`, `upload-token`, and `private/campaign-m001` in audited pages.
- Manual only: screenshot review of temporary files under `/tmp/mementos-us008a-audit/`; screenshots were not committed.

**Review / Handoff (2026-06-13):**
- Verdict: pass with follow-up implementation findings.
- `F1` is routed to `US008A-T002`, `US008A-T003`, and `US008A-T004`.
- `F2` is routed to `US008A-T003` and `US008A-T004`.
- No production code changed in this task.

### US008A-T002 - Align Campaign Workspace Hierarchy And Supporting Context

**Status:** Completed
**Linked User Story:** US-008A
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** svelte-5, sveltekit, shadcn-svelte
**Additional Concerns:** product-surface quality, responsive behavior, accessibility, privacy
**Context / Area:** campaign route and app-owned Campaign Record presentation components

**Goal:**
Apply audit findings for the campaign workspace so campaign identity, member context, session list status, vocabulary hints, and empty/denied states match the visual direction.

**Scope:**
- Improve campaign first-screen hierarchy and repeated-use density if the audit finds mismatches.
- Keep session list cues readable and aligned with processing/retry/review state hierarchy.
- Keep vocabulary hints as supporting processing context, not a primary knowledge-base surface.
- Align empty and denied campaign states with specific, privacy-safe product copy.
- Preserve route composition boundaries and app-owned component patterns.

**Non-goals:**
- New campaign behavior, vocabulary behavior, permissions, invitation management, or public sharing.
- Replacing the UI foundation or adding a marketing surface.
- Session workspace material layout changes, except shared shell primitives if unavoidable.

**Dependencies:**
- `US008A-T001`.

**Implementation Notes:**
- Use existing product components and UI primitives; do not prescribe new domain contracts.
- Keep shadcn-svelte primitives under the existing UI boundary.
- Avoid nested cards, decorative fantasy styling, and generic hero treatment.

**Validation:**
- Component tests when component behavior/state copy changes.
- Browser desktop/mobile check for campaign member path.
- Browser or Playwright check for campaign denied/non-member state if touched.
- `npm run check`, `npm run lint`, and `npm run validate:browser` for meaningful UI changes.

**Definition of Done:**
- Campaign workspace surfaces match the US-008A first-screen contract.
- Mobile campaign layout has no horizontal overflow or overlapping state text.
- Empty/denied states stay specific and private.
- No new product behavior is introduced.

**Risks / Assumptions:**
- If campaign and session shell styles are tightly coupled, shared style changes must be validated against session routes before the task is complete.

**Implementation Result (2026-06-13):**
- Addressed audit finding `F1` on the campaign workspace by suppressing the compact `No processing yet` cue when a visible session already has an official published record.
- Kept `No processing yet` visible for sessions with no processing status and no official record.
- Added `SessionList` component coverage for both states.
- Added route-level Playwright coverage so the member campaign list shows `Official v2` without the contradictory `No processing yet` cue.

**Pragmatic Test-First Evidence (2026-06-13):**
- Red: `npm run test:component -- src/lib/components/campaign-record/session-list.svelte.spec.ts` failed because `No processing yet` still appeared beside `Official v2`.
- Green: the same focused component command passed with 1 file and 2 tests after the presentation change.
- Typecheck initially failed because the new test fixture omitted required `RemoteOfficialPublishedSessionRecordSummary` fields; completing the fixture restored the validation path.

**Validation Evidence (2026-06-13):**
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-list.svelte.spec.ts` with 1 file and 2 tests.
- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts` with 16 tests, including the new campaign-list assertion.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries` with no dependency violations across 156 modules and 123 dependencies.
- Passed: `npm run validate:browser`, including 5 component files with 27 tests and 16 Playwright tests.

**Implementation Review (2026-06-13):**
- Verdict: pass.
- Scope stayed inside campaign workspace presentation and browser/component validation.
- No domain, remote, persistence, provider, authorization, or route-composition behavior changed.
- Campaign list state is now less contradictory for sessions with official records, while sessions with no processing or official record still show the no-processing cue.
- At `US008A-T002` completion, audit finding `F1` remained open for the session workspace and `F2` remained open for later session/state treatment. `US008A-T003` resolved the session-workspace `F1` path; remaining `F2` state-treatment work is routed to `US008A-T004`.

### US008A-T003 - Align Session Workspace Document Hierarchy And Material Density

**Status:** Completed
**Linked User Story:** US-008A
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** svelte-5, sveltekit, shadcn-svelte
**Additional Concerns:** product-surface quality, long-form reading, responsive behavior, accessibility, privacy
**Context / Area:** session route and app-owned Campaign Record presentation components for processing, campaign log, transcript, raw audio, upload, latest official record, and retry

**Goal:**
Apply audit findings for the session workspace so the draft campaign log reads as the primary memory artifact when present and transcript/raw audio/processing surfaces remain supporting.

**Scope:**
- Improve session first-screen context, status summary, and primary artifact hierarchy if the audit finds mismatches.
- Align campaign-log document surface density, section hierarchy, empty-section treatment, and review cues.
- Keep transcript readable as supporting material with dense but clear speaker/segment treatment.
- Keep upload/raw-audio and processing/retry surfaces clear without dominating generated material.
- Preserve mobile single-column reading and reachable upload/retry primary actions.

**Non-goals:**
- New search, transcript correction, speaker mapping, campaign-log editing, save/revision, publication, deletion, provider, or billing behavior.
- Backend/core contract changes unless a surfaced privacy bug requires routing back to the owning story.

**Dependencies:**
- `US008A-T001`.

**Implementation Notes:**
- The generated visual concept informs hierarchy, density, and mood only; do not chase pixel parity.
- Prefer product-specific components and stable responsive constraints over broad global CSS churn.
- Preserve existing denial and material authorization behavior.

**Validation:**
- Component tests when state copy, ordering, or visible material behavior changes.
- Browser desktop/mobile checks for draft campaign-log, transcript-support, processing/retry, and upload states.
- Mobile no-horizontal-overflow checks on long campaign-log and transcript content.
- `npm run validate:browser` after implementation.

**Definition of Done:**
- Session workspace hierarchy follows Product Direction and Design.
- Campaign log is primary when present; transcript/raw audio/status remain supporting.
- Mobile session workspace remains readable and overflow-free.
- No provider/debug/private details are exposed in member or denied surfaces.

**Risks / Assumptions:**
- Some visual changes may affect broad shared components; keep edits scoped and validate adjacent US-001 through US-008 browser paths.

**Implementation Result (2026-06-13):**
- Added an explicit idle presentation mode to the processing status panel so sessions with reviewable stored materials render `No active processing` instead of the contradictory `No processing yet` / `Upload is the next step` copy.
- Session materials now choose that idle mode when a draft transcript, draft campaign log, or official session record is present.
- Draft campaign-log rendering now suppresses stale generated campaign-log content while campaign-log generation is current or has failed, keeping the failed state specific and avoiding outdated generated material in the primary document area.
- Added component coverage for the direct status component, the composed session materials surface, and stale draft campaign-log suppression.
- Added route-level Playwright coverage proving the member session detail shows `No active processing` with existing materials and does not show `Upload is the next step`.

**Pragmatic Test-First Evidence (2026-06-13):**
- Red: `npm run test:component -- src/lib/components/campaign-record/session-processing-status.svelte.spec.ts src/lib/components/campaign-record/session-materials.svelte.spec.ts src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts` failed with 3 expected failures: missing `No active processing` status copy, missing composed session-materials idle copy, and stale campaign-log content still visible during failed campaign-log generation.
- Green: the same focused component command passed with 3 files and 22 tests after the scoped presentation changes.
- Refactor/format: Prettier formatting was applied to touched Svelte/spec files; the same focused component command still passed with 3 files and 22 tests.

**Validation Evidence (2026-06-13):**
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-processing-status.svelte.spec.ts src/lib/components/campaign-record/session-materials.svelte.spec.ts src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts` with 3 files and 22 tests.
- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts` with 16 tests, including desktop member session material hierarchy, mobile no-horizontal-overflow/order checks, retry failed-state checks, and the new `No active processing` assertion.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries` with no dependency violations across 156 modules and 123 dependencies.
- Passed: `npm run validate:browser`, including 5 component files with 30 tests and 16 Playwright tests.
- Not run: full `npm run validate`; US-008A task guidance requires `validate:browser` for visual-surface implementation tasks and reserves full `validate` for story completion in `US008A-T005`.

**Implementation / Product-Surface Review (2026-06-13):**
- Verdict: pass with follow-ups already routed to `US008A-T004`.
- Scope stayed in app-owned Campaign Record presentation components and Playwright/component tests; no domain, remote, persistence, provider, authorization, or route-composition behavior changed.
- T003 now addresses audit finding `F1` on the session workspace and the stale draft campaign-log part of `F2`.
- Remaining `F2` state-treatment follow-up for upload/raw-audio context and official-material handling in failed/retry states remains routed to `US008A-T004`.
- No required dev server, preview server, or watch process remains running.

### US008A-T004 - Align State Treatments, Accessibility, And Privacy-Safe Responsive Behavior

**Status:** Completed
**Linked User Story:** US-008A
**Acceptance Criteria Covered:** AC2, AC3, AC5
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** svelte-5, sveltekit, shadcn-svelte
**Additional Concerns:** accessibility, security/privacy, state clarity, component and browser validation
**Context / Area:** app-owned Campaign Record state components and route compositions

**Goal:**
Unify state treatment across implemented M001 surfaces so empty, denied, loading, unavailable, failed, retryable, draft, ready-for-review, and success states are specific, accessible, responsive, and privacy-safe.

**Scope:**
- Address audit findings for inconsistent state copy, ambiguous unavailable states, inaccessible status text, cramped controls, overlapping labels, or mobile overflow.
- Ensure denied/non-member states do not reveal failed step, retryability, transcript text, campaign-log content, raw-audio details, storage keys, provider details, prompts, or private URLs.
- Tighten accessible names, headings, focus behavior, validation messages, and status-region copy where the audit identifies gaps.
- Add or adjust component/Playwright coverage for state treatment changes.

**Non-goals:**
- New authorization rules or membership behavior.
- New observability, admin, billing, provider, or persistence behavior.
- Full visual regression infrastructure.

**Dependencies:**
- `US008A-T002`.
- `US008A-T003`.

**Implementation Notes:**
- Prefer app-owned component changes over route-level duplication.
- Keep sensitive material protected through existing access-gated reads and UI denial patterns.
- Do not hide useful state specificity for members just to simplify visuals.

**Validation:**
- Component tests for changed state components.
- Playwright/browser checks for non-member concealment and mobile no-overflow states.
- `npm run check`, `npm run lint`, `npm run check:boundaries`, and `npm run validate:browser`.

**Definition of Done:**
- State treatments are consistent across implemented M001 surfaces.
- Accessibility basics are credible for changed controls and status surfaces.
- Denied and non-member states remain privacy-safe.
- Mobile state text and controls do not overlap or overflow.

**Risks / Assumptions:**
- If a privacy leak is found in remote data rather than rendering, route back to the owning implementation area before treating it as visual-only work.

**Implementation Result (2026-06-13):**
- Added visible supporting-state labels that clarify provenance without exposing private storage/provider details:
  - accepted upload alerts now identify the shown file as the `Latest accepted upload attempt`;
  - raw-audio support cards identify retained material as `Retained private recording`;
  - official record support cards identify published material as a `Stable published version`.
- The failed campaign-log retry surface now distinguishes the current upload attempt, retained raw audio, and stable official record instead of visually implying one current successful material flow.
- Added component coverage for retained/private and stable/published supporting-state labels.
- Added Playwright coverage to the failed campaign-log retry path for the latest accepted upload attempt, retained raw audio, stable official version, mobile no-overflow, and non-member concealment coverage through the existing route suite.

**Pragmatic Test-First Evidence (2026-06-13):**
- Red: `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` failed because `Retained private recording` and `Stable published version` were not rendered.
- Red: `npm run test:e2e -- src/routes/campaign-session.e2e.ts -g "an invited table member can retry failed campaign-log generation from the transcript"` failed because `Latest accepted upload attempt` was not rendered.
- Green: the focused component command passed with 1 file and 3 tests after the supporting-state labels were added.
- Green: the focused Playwright command passed with 1 test after the accepted-upload label was added.

**Validation Evidence (2026-06-13):**
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` with 1 file and 3 tests.
- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts -g "an invited table member can retry failed campaign-log generation from the transcript"` with 1 test.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries` with no dependency violations across 156 modules and 123 dependencies.
- Passed: `npm run validate:browser`, including 5 component files with 30 tests and 16 Playwright tests.
- Not run: full `npm run validate`; US-008A task guidance reserves full `validate` for story completion in `US008A-T005`.

**Implementation / Product-Surface Review (2026-06-13):**
- Verdict: pass.
- Scope stayed inside app-owned Campaign Record presentation components and route E2E assertions; no authorization, remote, persistence, provider, or core behavior changed.
- Accessibility/state clarity improved through explicit visible text labels rather than color-only distinctions.
- Denied and non-member privacy expectations remained covered by existing Playwright tests; no new private URLs, storage keys, provider details, prompts, transcript text, or campaign-log content are exposed to denied surfaces.
- Audit finding `F2` is addressed for the failed campaign-log retry surface; final acceptance/product-surface evidence remains for `US008A-T005`.
- No required dev server, preview server, or watch process remains running.

### US008A-T005 - Add US-008A Acceptance, Visual, Security, And Validation Evidence

**Status:** Completed
**Linked User Story:** US-008A
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
**Primary Skill / Focus:** Validation and lifecycle evidence
**Additional Concerns:** product-surface review, browser evidence, accessibility, privacy, handoff
**Context / Area:** `docs/work/M001-US-008A/**`, `docs/product/milestones/M001/**`, validation scripts and evidence

**Goal:**
Complete US-008A with fresh visual-alignment, browser, security/privacy, accessibility, regression, review, and lifecycle evidence.

**Scope:**
- Validate desktop campaign/session hierarchy against Product Direction, Design, and the generated visual reference.
- Validate mobile campaign/session surfaces for context, reachable actions, readable long-form material, no horizontal overflow, and no overlapping state text.
- Validate empty, denied, loading, unavailable, failed, retryable, draft, ready-for-review, and success states where reachable through implemented flows or seeded local states.
- Validate privacy/security expectations for denied and non-member states.
- Run relevant component, Playwright, `npm run validate:browser`, `npm run validate`, and no-real-provider/privacy scans if touched surfaces require them.
- Run implementation/product-surface review and update lifecycle docs.

**Non-goals:**
- New production behavior.
- Pixel-perfect generated-image matching.
- Marketing/brand-facing surfaces.
- Visual polish for stories not yet implemented.

**Dependencies:**
- `US008A-T004`.

**Implementation Notes:**
- This is evidence and lifecycle completion work; TDD is not applicable unless a defect requires behavior changes.
- If acceptance validation finds a product/design gap, route back to the relevant implementation task rather than marking US-008A complete.

**Validation:**
- Focused component/browser/Playwright checks from prior US-008A tasks.
- `npm run validate:browser`.
- `npm run validate`.
- Product-surface review evidence for desktop and mobile.
- Security/privacy evidence for denied and non-member states.

**Definition of Done:**
- All US-008A acceptance criteria have fresh evidence.
- Visual anti-pattern findings are resolved, accepted as follow-ups, or routed to later work.
- Implementation and product-surface review passes or records accepted follow-ups.
- `docs/STATE.md`, `docs/product/milestones/M001/M001.md`, the US-008A User Story, and this task doc identify the next workflow.
- Runtime servers, preview processes, screenshots, and temporary artifacts are stopped, cleaned, or documented.

**Risks / Assumptions:**
- US-008A may intentionally leave future unimplemented story surfaces alone; findings should distinguish current M001 implemented surfaces from later product scope.

**Implementation Result (2026-06-13):**
- Completed final US-008A evidence and product-surface review over the implemented US-001 through US-008 campaign/session surfaces.
- Confirmed the US-008A corrections from `US008A-T002` through `US008A-T004` are represented in component tests, Playwright route tests, full validation, browser validation, and a focused surface audit.
- No production code changed in this task.

**TDD / Implementation Notes (2026-06-13):**
- TDD not applicable: `US008A-T005` is an evidence, validation, review, and lifecycle task with no production behavior changes.

**Validation Evidence (2026-06-13):**
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, 12 unit coverage files with 95 tests, 16 integration files with 86 tests, and production build.
- Passed: unit coverage thresholds during `npm run validate`; coverage summary was 88.42% statements, 79.03% branches, 86.8% functions, and 88.37% lines.
- Passed: `npm run validate:browser`, including 5 component files with 30 tests and 16 Playwright tests.
- Passed: focused Playwright surface audit against built preview for member campaign desktop/mobile, member session desktop/mobile, failed campaign-log retry mobile, and non-member session desktop.
- Passed: focused surface audit checked campaign/session context, `No active processing`, campaign log before transcript on mobile, retained/private and stable/published labels, failed campaign-log no stale generated material, no horizontal overflow, denied-state concealment, no visible `private/raw-audio`, `storageKey`, `downloadUrl`, `upload-token`, or `private/campaign-m001`, and no raw-audio/upload-token links.
- Failed then rerun: the first ad hoc surface audit command failed before app navigation because Node could not infer module format with `require` plus top-level `await`; the same audit wrapped in an async function passed.

**Final Product-Surface Review (2026-06-13):**
- Verdict: pass.
- `AC1` passed: desktop campaign/session surfaces keep campaign/session context visible, suppress contradictory `No processing yet` success-state cues, keep the draft campaign log as the primary artifact when present, and keep transcript/raw audio/official material supporting.
- `AC2` passed: mobile campaign/session and retry-failed surfaces had no horizontal overflow in Playwright checks; mobile session order keeps campaign log before transcript and primary retry/upload actions remain reachable in tested flows.
- `AC3` passed: empty/denied/unavailable/failed/retryable/draft/ready/success states covered by existing component and Playwright suites remain specific and privacy-safe for implemented M001 flows.
- `AC4` passed: implemented changes use the generated visual reference for mood, density, hierarchy, and restrained tabletop cues without pixel parity work or new domain behavior.
- `AC5` passed: prior audit findings `F1` and `F2` are resolved for current implemented surfaces; no new generic hero, decorative fantasy styling, provider/debug surface, private token leak, or mobile overflow finding remains open for US-008A.
- No required dev server, preview server, watch process, screenshots, or temporary artifacts remain running or committed.

**Lifecycle Handoff (2026-06-13):**
- US-008A is implemented.
- Next workflow should start `product-direction` for `US-009 - Search the Draft Transcript` because the User Story exists but `docs/work/M001-US-009/DESIGN.md` and concrete Tasks do not exist yet.
