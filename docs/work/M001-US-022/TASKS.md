# Tasks - US-022 Harden M001 Campaign Workspace UX

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-022 - Harden M001 Campaign Workspace UX](../../product/milestones/M001/user-stories/US-022-harden-m001-campaign-workspace-ux.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md)
- Visual Design Context: [Design](../../DESIGN.md)
- Story Design: [M001-US-022 Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-017](../../decisions/ADR-017-adopt-shadcn-svelte-ui-foundation.md), [ADR-018](../../decisions/ADR-018-adopt-container-first-local-real-provider-path.md), [ADR-019](../../decisions/ADR-019-adopt-better-auth-for-m001-identity.md), [ADR-020](../../decisions/ADR-020-defer-cloud-deployment-until-after-local-mvp-readiness.md)

## Acceptance Criteria Map

- `AC1`: Journey-family surfaces make campaign/session identity, material state, primary action, and terminal outcome clear without user-story numbers, URLs, internal IDs, provider details, or seeded-data disclaimers.
- `AC2`: Visual language follows the DnD-leaning product register from `DESIGN.md`: campaign archive, tabletop operations, and field-note cues without decorative fantasy or AI-gradient styling.
- `AC3`: Campaign-log review is the primary artifact; transcript evidence remains supporting; AI output is framed as draft assistance; publish/correction actions stay deliberate and versioned.
- `AC4`: Mobile long-review screens preserve campaign/session context, material state, and reachable primary action while transcript, revision, vocabulary, and operational details use progressive disclosure.
- `AC5`: Upload, processing, retry, deletion, empty, loading, stale, failed, unavailable, non-member, and unauthenticated states name the product step, explain the state, offer the next safe action when available, and avoid private-content leakage.
- `AC6`: Final US-022 evidence includes desktop/mobile rendered evidence mapped to the journey taxonomy, a final product-surface review with no unresolved Critical/High findings, relevant Playwright feature-flow coverage, and a substitution ledger for seeded or sanitized states.

## Review Status

- Task breakdown drafted on 2026-06-21.
- Task breakdown review completed on 2026-06-21.
- Task breakdown review verdict: pass after adding explicit per-Task TDD expectations.
- US022-T001 baseline audit completed on 2026-06-21 with focused Playwright evidence, desktop/mobile screenshots, privacy leak checks, and owner-mapped product-surface findings recorded in [US022-T001 Baseline Audit](evidence/US022-T001-baseline-audit.md).
- US022-T002 visual foundation completed on 2026-06-21 with DnD-native light/dark theme tokens, atomic campaign-record presentation components, focused rendered evidence, and product-surface review recorded in [US022-T002 Visual Foundation](evidence/US022-T002-visual-foundation.md).
- US022-T003 entry/capture UX completed on 2026-06-21 with hardened campaign entry, session ledger, upload validation, accepted-upload, vocabulary support, light/dark desktop/mobile evidence, and product-surface review recorded in [US022-T003 Entry, Capture, And Vocabulary UX](evidence/US022-T003-entry-capture-ux.md).
- US022-T004 state/recovery UX completed on 2026-06-21 with hardened processing, retryable failure, retry-unavailable, deletion, deleted/unavailable, non-member, and unauthenticated states; light/dark rendered evidence and product-surface review are recorded in [US022-T004 State Recovery UX](evidence/US022-T004-state-recovery-ux.md).
- US022-T005 review UX completed on 2026-06-21 with hardened campaign-log-first review, supporting transcript disclosure, member-safe draft/source labels, save/unsaved/stale states, light/dark rendered evidence, and product-surface review recorded in [US022-T005 Review UX](evidence/US022-T005-review-ux.md).
- US022-T006 publication/correction/history UX completed on 2026-06-21 with grouped official workflow, member-safe corrected-publication confirmation, collapsed older history, success-state cleanup, duplicate-history hardening, light/dark rendered evidence, and review recorded in [US022-T006 Publication, Correction, And Version-History UX](evidence/US022-T006-publication-ux.md).
- US022-T006A inserted on 2026-06-22 after the user selected the `Adventurer's Dossier` mockup direction. This task applies the mockup-driven component-depth pass before final feature-flow E2E, so US022-T007 validates the intended product surface instead of absorbing redesign work.
- US022-T006A selective redo completed on 2026-06-22 after the first broad parchment pass was reverted. The completed pass keeps the cleaner review/publication workflow and applies `Adventurer's Dossier` accents to the shell, primary campaign-log document, status badges, section markers, source chips, field notes, and transcript evidence rows. Evidence and review are recorded in [US022-T006A Selective Adventurer's Dossier Component Depth](evidence/US022-T006A-selective-dossier.md).
- 2026-07-10 design-direction review verdict: blocked. The accepted story forbade parchment while later visual docs required it; rendered evidence also showed an all-in-one mobile session page, unused desktop width, weak DnD identity, and a dark-theme warning contrast failure. [Design](../../DESIGN.md), [US-022 Design](DESIGN.md), and [Historical Mockups](MOCKUPS.md) now replace the motif-led direction with `Living Campaign Chronicle` and explicit Overview/Chronicle/Evidence/History separation.
- US022-T006B was inserted before final feature-flow evidence so the product surface is rebuilt and validated against the revised direction. T007 returns to planned status until T006B passes implementation review and durable rendered evidence.
- 2026-07-10 Editorial Ledger checkpoint: user feedback rejected the completed T006B visual execution as too generic while preserving its behavior and information architecture as regression history. `Living Campaign Chronicle` remains the register and `Editorial Ledger` is the accepted concrete composition. T007 is planned, not active, until the reference gate is approved and task breakdown owns the replacement UI implementation before final evidence is generated.
- The Editorial Ledger reference package was accepted on 2026-07-10. US022-T006C and US022-T006D were inserted as sequential implementation Tasks: T006C owns production typography, shared visual foundations, and the campaign archive; T006D owns the full session workspace and rare-state propagation. T007 remains planned until both pass implementation review and rendered conformance evidence.
- Editorial Ledger task-plan review on 2026-07-10 passed with follow-ups resolved: T006C no longer claims mobile session-review AC4; T006D owns representative seeded visual-conformance evidence; T007 explicitly owns actor-driven reload/revisit, durable-side-effect, and denial proof without duplicating valid T006D screenshots.
- US022-T007 durable journey evidence completed on 2026-07-11 with actor-driven reload/revisit and durable-side-effect coverage, a private-safe loading boundary, full access-denial scans, project-scoped concurrent E2E build outputs, 12 sanitized artifacts, and an independent mixed-review pass recorded in [US022-T007 Durable Journey Evidence](evidence/US022-T007-durable-journeys.md).
- US022-T008 final product-surface review completed on 2026-07-11 with a Pass verdict and no unresolved Critical, High, Medium, or Low finding. AC1-AC6, current light/dark desktop/mobile evidence, durable terminal journeys, privacy, original-fantasy content, and owned substitutions are recorded in [US022-T008 Final Product-Surface Review](evidence/US022-T008-final-product-surface-review.md).
- A post-completion styling-foundation follow-up was accepted on 2026-07-17 after the shared status treatment exposed hidden global component overrides. US022-T009 through US022-T016 formalize Atomic Design responsibility boundaries, Tailwind v4 design-token ownership, component-local static variants, removal of global product selectors and product-layer `!important`, decoupled browser locators, automated guardrails, and a final rendered-surface review. This is a non-gating maintainability and regression-safety follow-up; it does not reopen or expand the completed local-only M001 claim.
- Styling-foundation planning review completed on 2026-07-17. The first pass found T014 too broad because it combined the session shell, material states, Chronicle workflow, Evidence, and History; task breakdown resolved it as T014A-T014C with independent validation and handoff boundaries. The second pass found no unresolved Critical, High, Medium, or Low planning issue and preserved the completed M001 release boundary.
- US022-T009 completed on 2026-07-17 with a repository-owned UI-style boundary checker, exact owner-mapped debt baseline, lint/default-validation integration, eight red/green behavior tests, and a second-pass mixed review with no unresolved finding. The baseline tracks 30 global selector rules representing 28 distinct product class names, 44 product-layer `!important` declarations, 26 deprecated aliases, two dynamic class fragments, and five presentation-class browser locators; raw colors and app-owned inline styles remain zero-budget rules.
- US022-T010-T016 completed on 2026-07-17 with canonical Tailwind tokens, explicit Atomic responsibility paths, component-owned static presentation, zero style debt, 141 component regressions, 92 Task-local rendered artifacts, and a 36-artifact final review matrix. The final architecture/validation/product-surface review passed with no unresolved Critical, High, Medium, or Low finding. Evidence: [US022-T016 Final UI Styling Foundation Review](evidence/US022-T016-ui-styling-foundation.md).

## Task Breakdown Review (2026-06-21)

**Verdict:** Pass.

**Scope reviewed:** US-022 acceptance criteria, story design, `docs/DESIGN.md`, architecture constraints, task sequencing, product-surface evidence plan, validation substitutions, release evidence fields, mobile/desktop evidence expectations, and final review gate.

**Findings:** No blocking findings after adding explicit per-Task TDD expectations.

**Skeptical UI/UX notes:**

- T001 must produce a baseline evidence ledger before visual implementation, otherwise US-022 risks becoming subjective restyling.
- T005 and T008 are the quality gates most likely to catch the original failure mode: the main review workflow technically works but remains too dense, generic, or internally exposed for real table use.
- T007 must prove terminal journey states and durable product-surface evidence; screenshots or no-overflow checks alone are not enough.

## Task Overview

| ID          | Task                                                                  | Primary Skill / Focus        | Status   | Depends On  | Validation                                            |
| ----------- | --------------------------------------------------------------------- | ---------------------------- | -------- | ----------- | ----------------------------------------------------- |
| US022-T001  | Audit current M001 UX surfaces against the US-022 journey matrix      | review / browser audit focus | Complete | US-022      | Baseline screenshots, finding ledger, no-leak scan    |
| US022-T002  | Establish DnD-leaning visual foundation and reusable surface patterns | svelte-5 / shadcn-svelte     | Complete | US022-T001  | Component tests, desktop/mobile screenshots           |
| US022-T003  | Harden campaign entry, session ledger, capture, and vocabulary UX     | svelte-5 / shadcn-svelte     | Complete | US022-T002  | Component + Playwright journey checks                 |
| US022-T004  | Harden processing, retry, deletion, and denied-state UX               | svelte-5 / shadcn-svelte     | Complete | US022-T002  | Component + Playwright rare-state checks              |
| US022-T005  | Harden transcript and campaign-log review UX                          | svelte-5 / shadcn-svelte     | Complete | US022-T002  | Component + mobile long-review evidence               |
| US022-T006  | Harden publication, correction, and version-history UX                | svelte-5 / shadcn-svelte     | Complete | US022-T005  | Component + Playwright publication checks             |
| US022-T006A | Apply Adventurer's Dossier component-depth UI refresh                 | svelte-5 / shadcn-svelte     | Complete | US022-T006  | Component tests, desktop/mobile screenshots           |
| US022-T006B | Rebuild the Living Campaign Chronicle workspace                       | svelte-5 / shadcn-svelte     | Complete | US022-T006A | Component tests, rendered design review, contrast     |
| US022-T006C | Establish Editorial Ledger foundations and campaign archive           | shadcn-svelte / svelte-5     | Complete | US022-T006B | Component tests, archive evidence, design review      |
| US022-T006D | Recompose the session workspace as an Editorial Ledger                | svelte-5 / shadcn-svelte     | Complete | US022-T006C | Component tests, session evidence, design review      |
| US022-T007  | Add US-022 feature-flow E2E and durable evidence matrix               | playwright-e2e               | Complete | US022-T006D | Feature-flow E2E, evidence ledger, privacy scan       |
| US022-T008  | Run final skeptical product-surface review and handoff                | review / handoff-writer      | Complete | US022-T007  | Final review verdict, validation summary, state       |
| US022-T009  | Establish the UI styling contract and debt guardrail                  | shadcn-svelte                | Complete | US022-T008  | Guardrail tests, baseline inventory, check/lint       |
| US022-T010  | Normalize Tailwind design tokens and semantic utilities               | shadcn-svelte                | Complete | US022-T009  | Token audit, component tests, light/dark rendering    |
| US022-T011  | Move product atoms and state variants to component ownership          | shadcn-svelte / svelte-5     | Complete | US022-T010  | Focused component tests and rendered atom evidence    |
| US022-T012  | Consolidate reusable product molecules                                | shadcn-svelte / svelte-5     | Complete | US022-T011  | Component contracts and accessibility checks          |
| US022-T013  | Migrate common and archive organisms/templates                        | svelte-5 / shadcn-svelte     | Complete | US022-T012  | Archive regressions and rendered surface evidence     |
| US022-T014A | Migrate the session shell and material-state organisms                | svelte-5 / shadcn-svelte     | Complete | US022-T013  | Session-shell/state regressions and rendered evidence |
| US022-T014B | Migrate the Chronicle editing and publication organisms               | svelte-5 / shadcn-svelte     | Complete | US022-T014A | Chronicle/action regressions and rendered evidence    |
| US022-T014C | Migrate the Evidence and History organisms                            | svelte-5 / shadcn-svelte     | Complete | US022-T014B | Evidence/history regressions and rendered evidence    |
| US022-T015  | Remove global product CSS and harden UI test contracts                | shadcn-svelte                | Complete | US022-T014C | Zero-debt guardrail, semantic locators, full build    |
| US022-T016  | Review the refactored product surface and hand off                    | review / handoff-writer      | Complete | US022-T015  | Desktop/mobile evidence and final review verdict      |

Unless explicitly marked not applicable, behavior implementation should follow TDD. For visual-only Svelte presentation changes, record why strict TDD is not applicable and cover state behavior with component tests or Playwright evidence.

Each implementation Task must finish with implementation review, state/work documentation updates, a commit, and cleanup or documentation of any required local runtime before advancing `docs/STATE.md` to the next Task.

## Release Evidence Ledger

| Capability                              | Story Evidence                                                                                                                                                                  | Release Evidence                                                                                            | Status         | Remaining Gap                                                              | Owner Task  |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | -------------- | -------------------------------------------------------------------------- | ----------- |
| Journey-level UX truth                  | Baseline audit maps current surfaces to US-022 journey taxonomy and known UX risks                                                                                              | Local fake-provider runtime screenshots prove current product-surface state without private leaks           | Release-proven | Closed by T008 Pass for the accepted local-only M001 target                | US022-T001  |
| DnD-leaning visual foundation           | Reusable product surface patterns align app styling with `DESIGN.md`                                                                                                            | Local rendered desktop/mobile surfaces show the accepted visual register                                    | Release-proven | Closed by T008 Pass for the accepted local-only M001 target                | US022-T002  |
| Campaign entry and capture UX           | Member can enter campaign workspace, create session, upload, and use vocabulary support                                                                                         | Local browser journey proves terminal accepted-upload/capture state and screenshots                         | Release-proven | Closed by T008 Pass for the accepted local-only M001 target                | US022-T003  |
| Processing, retry, deletion, denial     | State-heavy flows explain current product step and safe action without provider leakage                                                                                         | Local seeded/real-path browser evidence proves retry/deletion/denial states render safely                   | Release-proven | Closed by T008 Pass for the accepted local-only M001 target                | US022-T004  |
| Review workspace UX                     | Campaign-log review is primary and transcript/evidence supports it on desktop/mobile                                                                                            | Local browser/component evidence proves long mobile review and no member-facing internal IDs                | Release-proven | Closed by T008 Pass for the accepted local-only M001 target                | US022-T005  |
| Publication and correction UX           | Publish, correction, and history states are deliberate, stable, and version-oriented                                                                                            | Local browser/component evidence proves official/correction/version surfaces                                | Release-proven | Closed by T008 Pass for the accepted local-only M001 target                | US022-T006  |
| Adventurer's Dossier component depth    | Selective document, token, field-note, source-chip, and evidence-row treatments make the preferred DnD-native direction visible without repeating the reverted over-styled pass | Local rendered desktop/mobile surfaces prove the selected DnD-native direction without new product scope    | Release-proven | Historical direction is superseded; current surface closed by T008         | US022-T006A |
| Living Campaign Chronicle workspace     | Campaign archive and session workspace follow the revised editorial register and mode-separated mobile/desktop information architecture                                         | T006B remains behavior and information-architecture regression evidence; its visual execution is superseded | Release-proven | Historical visual evidence superseded; current surface closed by T008      | US022-T006B |
| Editorial Ledger foundation and archive | Shared typography, tokens, shell, first-run states, and campaign archive use the accepted authored ledger composition                                                           | Focused local light/dark desktop/mobile rendering proves archive and foundation conformance                 | Release-proven | Closed by T008 Pass for the accepted local-only M001 target                | US022-T006C |
| Editorial Ledger session workspace      | Overview, Chronicle, Evidence, History, and rare states use the accepted folio, operational-ledger, semantic-state, and responsive vocabulary                                   | Focused local light/dark desktop/mobile rendering proves session-surface conformance                        | Release-proven | Closed by T008 Pass for the accepted local-only M001 target                | US022-T006D |
| US-022 evidence matrix                  | Playwright feature flow covers journey families and writes durable rendered evidence                                                                                            | Local fake-provider browser runtime with seeded/sanitized states proves product-surface coverage            | Release-proven | Closed by T008 Pass; substitutions remain bounded and owned                | US022-T007  |
| Final US-022 product-surface readiness  | Review aggregates journey evidence, validation, substitutions, and unresolved findings                                                                                          | Final verdict proves the UI gate for local table evaluation                                                 | Release-proven | None inside US-022; cloud/production/full-recording claims remain deferred | US022-T008  |
| UI styling architecture                 | Product appearance is owned by Atomic Design layers using semantic Tailwind tokens and static component variants                                                                | No new release path is claimed; final rendered evidence protects the accepted Editorial Ledger surface      | Not applicable | Closed by the T016 Pass; future UI changes retain the zero-debt contract   | US022-T016  |

## Validation Substitution Ledger

| Substitution                                                             | Real Product Path                                                                                                           | Owner Task / Gate                                                                                            | Blocks Completion?                                                      |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| Seeded campaign/session/material states for rare processing/retry states | US-021 local stack path with Better Auth identity, campaign/session creation, upload, processing, retry, and material reads | US022-T004 for UI state treatment; US022-T007 evidence                                                       | No, when substitution is recorded and real local stack path stays owned |
| Seeded published/correction/version states                               | Normal member review -> save draft -> publish -> correction draft -> corrected publication path                             | US022-T006 and US022-T007                                                                                    | No, for UI hardening; real path remains proven by existing M001 stories |
| Sanitized screenshots and redacted content                               | Member-facing UI over private campaign material                                                                             | Every UI Task; final audit in US022-T008                                                                     | No, required for privacy-safe evidence                                  |
| Sanitized rendered component/surface fixtures for T010-T016              | The already-proven member journeys and real-provider local path represented without committing private campaign material    | US022-T016 for final surface evidence; US022-T007 and US-021 retain ownership of terminal/real-path evidence | No; the follow-up changes presentation ownership, not provider behavior |
| Fake-local auth in fast Playwright feature flows                         | Better Auth local identity path backed by app Postgres/Drizzle                                                              | US-021 evidence; US022-T007 must name any fake-auth use                                                      | No for US-022 UI hardening; remains a broader release gap if expanded   |
| Fake-provider local runtime for UI evidence                              | Local Mistral provider path already proven for bounded US-021 evidence                                                      | US-021 for real-provider path; US022-T007 for UI matrix                                                      | No for UI evidence; no new AI/provider readiness claim is made          |
| Bounded 120-second real-provider excerpt                                 | Full private multi-hour recording                                                                                           | US021-T005/T006 for bounded proof and deferral                                                               | No for local M001; blocks full-recording/beta/production-quality claims |
| Private local storage and Postgres queue                                 | Cloud storage, managed database, queues, backups, TLS, and production operations                                            | US-020/US-021 locally; M003 or later for cloud                                                               | No for local M001; blocks cloud/production readiness                    |

## Tasks

### US022-T001 - Audit Current M001 UX Surfaces Against The US-022 Journey Matrix

**Implementation Status:** Complete
**Linked User Story:** US-022
**Acceptance Criteria Covered:** AC1, AC2, AC5, AC6
**Primary Skill / Focus:** review / browser audit focus
**Relevant Installed Skills:** review, browser, playwright-e2e
**Additional Concerns:** product-surface evidence, privacy scan, mobile UX, state matrix, skeptical UX/PM review
**TDD Expectation:** Not applicable; this is an audit/evidence Task with no production behavior changes.
**Context / Area:** `src/lib/components/campaign-record/**`, `src/lib/components/common/**`, `src/routes/**`, `e2e/tests/campaign-record/**`, `docs/work/M001-US-022/evidence/`
**Release-readiness Impact:** Tracks US-022 product-surface readiness gap before implementation.
**Evidence Status:** Release-advanced
**Primary User Flow:** Invited table member starts from the local workspace, enters a campaign/session, inspects capture, processing, review, publish/history, deletion, and denied-state surfaces on desktop/mobile, and ends with a documented baseline showing what must change before the product surface is ready for broader use.
**Story Evidence:** Baseline finding ledger maps every US-022 journey family and acceptance criterion to current UI evidence or an explicit gap.
**Release Evidence:** Local fake-provider runtime screenshots and/or rendered evidence capture the current UI state without private-content leakage.
**Remaining Release Gap:** US-022 remains open until T002-T008 implement and review the hardening work.
**Release-risk Review:** Required because this audit influences browser-access, privacy/redaction, seeded state coverage, and product-surface readiness.
**Real-path Evidence:** Use the local stack through `npm run test:e2e:local` or an equivalent Playwright/browser run. Do not run paid real-provider validation for this visual audit.
**Fake/local-only Remainder:** Real Mistral provider quality and full-recording quality remain outside US-022; UI evidence may use fake provider and seeded states.
**Substitution Used:** Seeded/sanitized campaign/session states for rare state coverage.
**Real-path Owner:** Existing US-021 local readiness proof owns the real local stack path; T007 owns the final US-022 evidence matrix.
**Product Surface Evidence:** Store baseline screenshots and a finding ledger under `docs/work/M001-US-022/evidence/`, redacted or sanitized as needed.
**Completion Evidence:** [US022-T001 Baseline Audit](evidence/US022-T001-baseline-audit.md)
**Validation Status:** Passed. Focused Playwright baseline command passed with screenshot/no-overflow/private-leak checks. Docker-backed dynamic E2E was blocked by a local Docker CLI/daemon hang and remains owned by `US022-T007`.

**Goal:**
Create a hard, skeptical baseline of what the current M001 UI does and does not satisfy before changing surfaces.

**Scope:**

- Run or reuse the local fake-provider browser flow to capture desktop and mobile evidence for the US-022 journey taxonomy.
- Identify concrete UI/UX findings: hierarchy, DnD signal, mobile density, internal identifiers, state clarity, privacy, access denial, and rare states.
- Map findings to T002-T007 owners.

**Non-goals:**

- Production code changes.
- New product scope or acceptance criteria.
- Real-provider or full-recording quality validation.

**Dependencies:**

- Accepted US-022 story and design artifact.
- Local fake-provider E2E/runtime must be runnable.

**Implementation Notes:**

- Prefer Playwright/browser evidence over subjective text-only review.
- Treat US-021 evidence as historical baseline, not US-022 completion evidence.

**Validation:**

- `npm run test:e2e:local -- --reporter=line` or a narrower documented Playwright/browser run.
- Screenshot/no-overflow/private-leak checks for captured surfaces.
- Manual skeptical product-surface review recorded in the evidence ledger.

**Definition of Done:**

- Baseline evidence and findings exist under `docs/work/M001-US-022/evidence/`.
- Each finding has an owner Task or explicit non-blocking classification.
- No private material, secrets, provider payloads, or private URLs are committed.

**Risks / Assumptions:**

- Existing seeded fixtures may not cover every rare state; record missing states instead of silently dropping them.
- T001 found High product-surface findings for member-facing internal identifiers, weak DnD product signal, and mobile long-review ergonomics. These remain blockers for US-022 readiness until later Tasks address them.

### US022-T002 - Establish DnD-Leaning Visual Foundation And Reusable Surface Patterns

**Implementation Status:** Complete
**Linked User Story:** US-022
**Acceptance Criteria Covered:** AC1, AC2, AC4, AC5
**Primary Skill / Focus:** svelte-5 / shadcn-svelte
**Relevant Installed Skills:** svelte-5, shadcn-svelte
**Additional Concerns:** atomic design layering, CSS-variable theme tokens, light/dark modes, visual tokens, app shell, accessibility, no nested-card drift, mobile layout stability
**TDD Expectation:** Pragmatic; write or update component tests first when shared surface patterns add behavior, state, or accessibility contracts. Pure visual token changes may record TDD as not applicable with rendered evidence.
**Context / Area:** `src/routes/layout.css`, `src/lib/components/campaign-record/page-shell.svelte`, shared campaign-record presentation components
**Release-readiness Impact:** Advances US-022 product-surface readiness by providing reusable UI patterns for later surface Tasks.
**Evidence Status:** Release-advanced
**Primary User Flow:** Invited table member opens campaign and session surfaces after the visual foundation changes and still sees campaign/session identity, material state, and primary action without layout regressions on desktop/mobile.
**Story Evidence:** Component and rendered evidence show `Campaign Archivist`, `Tabletop Operations`, and `Arcane Field Notes` cues can be applied consistently without decorative fantasy chrome.
**Release Evidence:** Local rendered UI evidence proves the visual foundation on app surfaces; no deployment or provider path is changed.
**Remaining Release Gap:** Journey-specific hardening remains open until T003-T006 and final evidence T007-T008.
**Release-risk Review:** Required because foundation changes can affect every product surface, mobile readability, and privacy/access state presentation.
**Real-path Evidence:** Local browser/component rendering only; real-provider execution is not relevant.
**Fake/local-only Remainder:** Seeded/fake data may render surfaces; real local stack path remains owned by US-021 and T007.
**Substitution Used:** Sanitized fixture data for visual states.
**Real-path Owner:** T007 validates final journey surfaces over the local browser runtime.
**Product Surface Evidence:** Desktop/mobile screenshots or component-rendered artifacts showing updated shell, spacing, tokens, section headers, badges/status tokens, and no overflow.
**Completion Evidence:** [US022-T002 Visual Foundation](evidence/US022-T002-visual-foundation.md)
**Validation Status:** Passed. `npm run check`, `npm run lint`, `npm run test:component`, `git diff --check`, and focused Playwright rendered evidence for light and dark modes passed against a host-only fake-local Vite runtime.

**Goal:**
Create a restrained DnD-native visual foundation that later surface Tasks can reuse without ad hoc styling.

**Scope:**

- Adjust global visual tokens through Tailwind v4 CSS variables for light and dark modes: archive canvas, ink, brass review, green official, rune/processing, failure, private, and supporting roles.
- Introduce or refine atomic-design product components for campaign-record atoms/molecules/organisms when they make the stronger DnD foundation reusable instead of ad hoc.
- Apply a visibly DnD-native foundation to the app shell, campaign entry, session ledger, session overview, processing/status, upload, and denied surfaces.
- Preserve shadcn-svelte import boundaries and existing route/component ownership.

**Non-goals:**

- Replacing shadcn-svelte or Tailwind.
- Creating a public brand system, landing page, VTT, rules compendium, or character sheet.
- Changing domain behavior.

**Dependencies:**

- T001 findings must confirm the foundation changes needed.

**Implementation Notes:**

- Stronger DnD feel is expected; avoid timid generic SaaS styling. Use archive, field-note, map, ledger, and seal cues while keeping text readable and private.
- Keep cards at existing radius or less; avoid cards inside cards.
- Use lucide icons already present in the project when symbols are useful.
- Avoid one-note beige/parchment, dark fantasy panels, purple AI gradients, and novelty fonts.

**Validation:**

- Relevant component tests when shared components gain behavior.
- `npm run check`.
- Focused rendered desktop/mobile evidence for shell and shared patterns in light and dark mode.
- `git diff --check`.

**Definition of Done:**

- Shared visual patterns are available and used by at least one real campaign/session surface.
- Desktop/mobile rendered evidence shows no overlap, no horizontal overflow, and no privacy leakage.
- The visual foundation is documented in task evidence without changing product scope.

**Risks / Assumptions:**

- Too much global color churn could destabilize unrelated UI; keep changes scoped and evidence-backed.
- T002 closes the weak shared DnD foundation finding only at the foundation level. It does not close member-facing internal identifiers, mobile long-review progressive disclosure, rare-state matrix coverage, or Docker-backed dynamic E2E.

### US022-T003 - Harden Campaign Entry, Session Ledger, Capture, And Vocabulary UX

**Implementation Status:** Complete
**Linked User Story:** US-022
**Acceptance Criteria Covered:** AC1, AC2, AC4, AC5
**Primary Skill / Focus:** svelte-5 / shadcn-svelte
**Relevant Installed Skills:** svelte-5, shadcn-svelte, playwright-e2e
**Additional Concerns:** first-screen clarity, upload validation, vocabulary hierarchy, mobile primary action, Better Auth orientation
**TDD Expectation:** Pragmatic; component tests should drive changed interaction/state behavior, while visual hierarchy changes require Playwright/rendered evidence.
**Context / Area:** `src/lib/components/common/home-landing.svelte`, `src/lib/components/common/better-auth-panel.svelte`, `src/lib/components/campaign-record/campaign-start.svelte`, `campaign-overview.svelte`, `session-list.svelte`, `campaign-vocabulary-hints.svelte`, `session-audio-upload.svelte`
**Release-readiness Impact:** Advances US-022 product-surface readiness for campaign entry and capture journeys.
**Evidence Status:** Release-advanced
**Primary User Flow:** Authenticated invited table member signs in or uses local identity, creates/selects a campaign, creates a session, uploads a supported recording or sees validation failure, optionally reviews vocabulary hints, and reaches an accepted-upload or clear capture-state terminal UI with durable upload state.
**Story Evidence:** Component and Playwright checks prove campaign/session identity, access state, upload/capture state, validation copy, and vocabulary hierarchy are clear on desktop/mobile.
**Release Evidence:** Local fake-provider browser flow proves the terminal accepted-upload state and persisted/revisited upload state; no new provider path is claimed.
**Remaining Release Gap:** Processing, review, publication, and final evidence remain open until T004-T008.
**Release-risk Review:** Required because the task touches auth orientation, browser flow, upload state, privacy copy, and product-surface evidence.
**Real-path Evidence:** Playwright local runtime for create campaign -> create session -> upload accepted/rejected states.
**Fake/local-only Remainder:** Fast E2E may use fake-local auth; Better Auth remains covered by existing US-021 real/local evidence unless T001 finds a blocking Better Auth UI issue.
**Substitution Used:** Fake-local auth and fake local storage/provider may be used in fast validation.
**Real-path Owner:** Existing US-021 evidence owns Better Auth and local runtime path; T007 records any remaining fake-auth substitution.
**Product Surface Evidence:** Desktop/mobile screenshots for first-run campaign, campaign ledger, create session, upload-ready, upload accepted, upload validation failure, and vocabulary support.
**Completion Evidence:** [US022-T003 Entry, Capture, And Vocabulary UX](evidence/US022-T003-entry-capture-ux.md)
**Validation Status:** Passed. `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:component`, `npm run validate:cdlc`, `git diff --check`, and focused light/dark Playwright evidence runs passed against a host-only fake-local Vite runtime. Strict TDD was not applicable because the task changed presentation hierarchy and browser evidence coverage, not core/domain behavior.

**Goal:**
Make the entry and capture journeys feel like a DnD campaign workspace, not a generic CRUD dashboard.

**Scope:**

- Improve campaign/session first-screen hierarchy and session ledger scanability.
- Make upload and validation states explain the product step and next action.
- Keep vocabulary hints clearly supporting processing, not competing with session records.
- Preserve access denial and privacy behavior.

**Non-goals:**

- Invitation management.
- New upload formats or guardrail changes.
- Full glossary management.

**Dependencies:**

- T002 visual foundation.

**Implementation Notes:**

- Use compact ledgers and status tokens instead of broad card grids where possible.
- Mobile first screen must show campaign/session context and primary action before secondary panels.

**Validation:**

- Component tests for changed presentation state.
- Focused Playwright local journey for create/select campaign, create session, accepted upload, invalid upload, non-member listing.
- `npm run check`, relevant component/E2E commands, `git diff --check`.

**Definition of Done:**

- Entry/capture journeys have desktop/mobile evidence under `docs/work/M001-US-022/evidence/`.
- Terminal upload accepted and validation failure states are asserted through the UI.
- No private upload references, stable raw-audio URLs, secrets, or provider payloads appear.

**Risks / Assumptions:**

- Better Auth identity UX may need targeted polish, but full auth redesign is out of scope.
- T003 does not close state-heavy processing/retry/deletion/denial surfaces, long review, publication/version history, final dynamic E2E, or final US-022 product-surface readiness.

### US022-T004 - Harden Processing, Retry, Deletion, And Denied-State UX

**Implementation Status:** Complete
**Linked User Story:** US-022
**Acceptance Criteria Covered:** AC1, AC2, AC5, AC6
**Primary Skill / Focus:** svelte-5 / shadcn-svelte
**Relevant Installed Skills:** svelte-5, shadcn-svelte, playwright-e2e
**Additional Concerns:** durable state, retry clarity, abandoned/deleted state, privacy/access denial, rare-state evidence
**TDD Expectation:** Pragmatic; component tests should drive retry/deletion/denial state behavior before visual refinements, with Playwright evidence for rare browser states.
**Context / Area:** `session-processing-status.svelte`, `session-unpublished-deletion-panel.svelte`, `session-unavailable-state.svelte`, `session-materials.svelte`, related component specs and E2E fixtures
**Release-readiness Impact:** Advances US-022 product-surface readiness for state-heavy and security-sensitive flows.
**Evidence Status:** Release-advanced
**Primary User Flow:** Invited member opens a session after upload, sees waiting/transcribing/generating/failed/ready states, retries from a supported failed step when available, deletes unpublished material when appropriate, or sees denied/unavailable states as a non-member or unauthenticated user, ending with clear safe action or explicit unavailability.
**Story Evidence:** Component and Playwright checks prove state copy, retry availability/unavailability, deletion confirmation, abandoned/deleted state, and denied state clarity without provider jargon or private leakage.
**Release Evidence:** Local browser evidence over seeded/sanitized states proves rendering and access privacy; no new processing/provider path is claimed.
**Remaining Release Gap:** Review/publication surfaces and final evidence remain open until T005-T008.
**Release-risk Review:** Required because the task touches browser access-control display, privacy/redaction, retry, deletion, and rare-state evidence.
**Real-path Evidence:** Local fake-provider browser and component tests for state treatment; existing US-021 owns real retry/provider path evidence.
**Fake/local-only Remainder:** Rare processing states may be seeded; real worker/provider execution is not rerun for visual hardening.
**Substitution Used:** Seeded processing, failed, stale, abandoned, deleted, non-member, and unauthenticated states.
**Real-path Owner:** Existing US-008/US-019/US-020/US-021 evidence owns behavior; T007 owns final US-022 state evidence matrix.
**Product Surface Evidence:** Desktop/mobile screenshots for waiting, failed retryable, retry unavailable, ready for review, deleted/abandoned unavailable, non-member denial, and unauthenticated denial.
**Completion Evidence:** [US022-T004 State Recovery UX](evidence/US022-T004-state-recovery-ux.md)
**Validation Status:** Passed. `npm run check`, `npm run lint`, `npm run test:component`, `npm run check:boundaries`, `npm run validate:cdlc`, `git diff --check`, focused state component tests, and focused light/dark Playwright evidence runs passed against a host-only fake-local Vite runtime. Pragmatic test-first evidence is recorded in the completion evidence.

**Goal:**
Make state-heavy surfaces calm, actionable, and safe for table members.

**Scope:**

- Improve processing timeline/state hierarchy and next-action copy.
- Make retry states explicit without provider/internal jargon.
- Make deletion and unavailable states privacy-safe and visually consistent.
- Ensure rare states have first-class evidence.

**Non-goals:**

- Changing retry semantics or queue behavior.
- Provider-facing error handling or Mistral quality tuning.
- Published-record deletion controls.

**Dependencies:**

- T002 visual foundation.

**Implementation Notes:**

- Do not expose provider correlation IDs, queue internals, private storage keys, or raw failure payloads.
- Failed step remains visible when retry cannot start.

**Validation:**

- Component tests for processing status and deletion/unavailable variants.
- Focused Playwright rare-state coverage with sanitized fixtures.
- Privacy/no-content scan over screenshots and rendered text.
- `npm run check`, relevant tests, `git diff --check`.

**Definition of Done:**

- State matrix evidence covers the previously weak waiting/abandoned/stale/retry states.
- Denied/deleted states reveal no private campaign names, content, raw-audio refs, private URLs, provider payloads, or secrets.

**Risks / Assumptions:**

- Some rare states may require test fixture extension; keep fixture changes local to E2E/test support.
- T004 improves state-heavy and privacy-sensitive surfaces, but review/publication density lower on active-processing pages, long mobile review, stale save conflict, final dynamic E2E, and final US-022 product-surface readiness remain open for T005-T008.

### US022-T005 - Harden Transcript And Campaign-Log Review UX

**Implementation Status:** Complete
**Linked User Story:** US-022
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
**Primary Skill / Focus:** svelte-5 / shadcn-svelte
**Relevant Installed Skills:** svelte-5, shadcn-svelte, playwright-e2e
**Additional Concerns:** long mobile review, progressive disclosure, internal identifiers, accessibility, editor/save states, stale conflict
**TDD Expectation:** Pragmatic; component tests should drive changed edit/search/save/stale/progressive-disclosure behavior, while purely visual hierarchy changes require rendered evidence.
**Context / Area:** `session-draft-campaign-log.svelte`, `session-draft-transcript.svelte`, `session-materials.svelte`, related component specs and E2E flows
**Release-readiness Impact:** Advances US-022 product-surface readiness for the primary M001 review workflow.
**Evidence Status:** Release-advanced
**Primary User Flow:** Invited member opens a ready-for-review session, reviews the campaign log as the primary artifact, uses transcript search/correction/speaker labels as supporting evidence, saves draft changes, handles stale conflict when present, and ends with a clear saved/reviewable draft state on desktop/mobile.
**Story Evidence:** Component and browser checks prove campaign-log-first hierarchy, transcript support role, no normal member-facing internal IDs, mobile progressive disclosure, save/unsaved/stale states, and AI-draft framing.
**Release Evidence:** Local browser evidence proves review UI behavior over sanitized/seeded draft materials; existing story evidence owns underlying save/search/correction domain behavior.
**Remaining Release Gap:** Publication/correction and final evidence remain open until T006-T008.
**Release-risk Review:** Required because this task touches primary product value, browser UI, privacy/redaction, seeded material content, and stale-save state visibility.
**Real-path Evidence:** Component tests and local browser flow over seeded/sanitized review materials; no real-provider content is committed.
**Fake/local-only Remainder:** Draft materials may be seeded; real provider generation remains owned by US-020/US-021.
**Substitution Used:** Sanitized seeded transcript and campaign-log materials.
**Real-path Owner:** Existing US-006/US-007/US-009/US-014 and US-021 evidence own real behavior; T007 owns final US-022 review evidence.
**Product Surface Evidence:** Desktop/mobile screenshots for long review, log/evidence/history navigation, transcript search no results, saved draft, unsaved draft, and stale conflict state.
**Completion Evidence:** [US022-T005 Review UX](evidence/US022-T005-review-ux.md)
**Validation Status:** Passed. `npm run check`, `npm run lint`, `npm run test:component`, `npm run check:boundaries`, `npm run validate:cdlc`, `git diff --check`, focused component red/green validation, and light/dark Playwright evidence runs passed against a host-only fake-local Vite runtime.

**Goal:**
Make the review workspace feel like an editorial campaign archive where AI-generated material is useful draft evidence, not product authority.

**Scope:**

- Rework campaign-log section hierarchy, source/evidence treatment, uncertainty cues, and save feedback.
- Improve transcript support role and mobile progressive disclosure.
- Remove or hide internal-looking revision/reference identifiers from normal member surfaces.
- Preserve stale-save rejection visibility and unsaved text safety.

**Non-goals:**

- Changing campaign-log schema.
- AI prompt or provider output changes.
- Real-time collaborative editing or compare/merge UX.

**Dependencies:**

- T002 visual foundation.

**Implementation Notes:**

- Campaign log remains first in the session review order when present.
- Transcript and operational details should not dominate mobile first screens.

**Validation:**

- Component tests for campaign-log and transcript state behavior.
- Focused Playwright long mobile review with no horizontal overflow.
- Search/correction/save/stale UI assertions as relevant.
- `npm run check`, relevant component/E2E tests, `git diff --check`.

**Definition of Done:**

- Mobile long-review evidence shows campaign log first, supporting transcript/evidence behind progressive disclosure, and reachable safe actions.
- Normal member surfaces no longer expose internal revision/reference identifiers unless explicitly needed and product-labeled.

**Risks / Assumptions:**

- Hiding identifiers must not remove required debugging evidence from tests; move it to test/admin-only evidence if needed.
- T005 removes normal member-facing raw draft/source/snapshot identifiers from the review workflow and improves mobile long-review disclosure, but publication/correction/history hardening, final dynamic feature-flow evidence, and final product-surface readiness remain open for T006-T008.

### US022-T006 - Harden Publication, Correction, And Version-History UX

**Implementation Status:** Complete
**Linked User Story:** US-022
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
**Primary Skill / Focus:** svelte-5 / shadcn-svelte
**Relevant Installed Skills:** svelte-5, shadcn-svelte, playwright-e2e
**Additional Concerns:** deliberate publication, correction source version, version history scanability, mobile history density, privacy
**TDD Expectation:** Pragmatic; component tests should drive changed publication/correction/history states, with Playwright checks for the end-to-end official-record journey.
**Context / Area:** `session-publication-panel.svelte`, `session-correction-draft-panel.svelte`, `session-corrected-publication-panel.svelte`, `session-record-version-history.svelte`, `session-materials.svelte`
**Release-readiness Impact:** Advances US-022 product-surface readiness for official record and correction journeys.
**Evidence Status:** Release-advanced
**Primary User Flow:** Invited member reviews a saved draft, publishes an official version, views latest official record and version history, starts a correction draft from the latest version, publishes a corrected version, and ends with an obvious current official record plus stable prior history.
**Story Evidence:** Component and browser checks prove publish/correction actions are deliberate, source-version context is clear, latest official version is visible, history is scannable, and previous versions remain conceptually stable.
**Release Evidence:** Local browser/component evidence proves member-facing publication/correction surfaces; existing M001 stories own persistence and snapshot behavior.
**Remaining Release Gap:** Final US-022 feature-flow evidence and product-surface verdict remain open until T007-T008.
**Release-risk Review:** Required because this task touches official record trust, browser access, privacy, and version-history evidence.
**Real-path Evidence:** Local seeded/fake browser journey or component tests for publication/correction surfaces; no real-provider execution.
**Fake/local-only Remainder:** Seeded published/correction states may stand in for full edit->publish sequence in some UI tests.
**Substitution Used:** Seeded published records and correction drafts where needed.
**Real-path Owner:** Existing US-015/US-016/US-017 behavior evidence owns real publication/correction path; T007 owns US-022 journey evidence.
**Product Surface Evidence:** Desktop/mobile screenshots for publish readiness, publication success/current official, version history, correction draft, corrected publication, and source-conflict/unavailable state if present.
**Completion Evidence:** [US022-T006 Publication, Correction, And Version-History UX](evidence/US022-T006-publication-ux.md)
**Validation Status:** Passed. Focused component TDD red/green covered official workflow grouping, privacy-safe corrected-publication confirmation, success-action cleanup, collapsed older history, current-history compaction, and duplicate-history rendering. `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:cdlc`, `npm run test:component`, `git diff --check`, focused corrected-publication Playwright, and light/dark publication/correction/history evidence runs passed against a host-only fake-local Vite runtime.

**Goal:**
Make official record workflows trustworthy and easy to scan without making history/revision mechanics feel like internal system data.

**Scope:**

- Improve publish/correction panels, official record summary, and version-history layout.
- Make source-version context clear without exposing raw internal identifiers.
- Keep mobile history collapsed or progressively disclosed where dense.

**Non-goals:**

- Changing publication snapshot rules.
- Published-record deletion controls.
- Branch/merge/compare UX.

**Dependencies:**

- T005 review workspace hardening.

**Implementation Notes:**

- Correction action should appear after enough official context for the user to understand what they are correcting.
- Version history should use product labels such as latest official/corrected version rather than raw revision mechanics.

**Validation:**

- Component tests for publication/correction/history states.
- Focused Playwright checks for publish/correction/version-history visibility.
- `npm run check`, relevant component/E2E tests, `git diff --check`.

**Definition of Done:**

- Publication and correction surfaces have desktop/mobile evidence.
- Version history is scannable and avoids normal member-facing internal IDs.
- Prior official versions remain visually stable and distinct from editable drafts.

**Risks / Assumptions:**

- Seeded correction states must be clearly recorded so story evidence is not mistaken for new release-path proof.
- T006 closes the publication/correction/history UI slice only. The full US-022 feature-flow evidence matrix, Docker-backed dynamic harness revisit, and final product-surface readiness verdict remain open for T007-T008.

### US022-T006A - Apply Adventurer's Dossier Component-Depth UI Refresh

**Implementation Status:** Complete
**Linked User Story:** US-022
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5, AC6
**Primary Skill / Focus:** svelte-5 / shadcn-svelte
**Relevant Installed Skills:** svelte-5, shadcn-svelte, browser
**Additional Concerns:** atomic design consistency, accessibility, mobile density, privacy redaction, product-surface evidence, no product-scope drift
**TDD Expectation:** Not applicable for purely visual token and presentation refinements. Use component-first tests for stateful behavior, accessibility, responsive visibility, or regressions introduced while applying the component-depth refresh.
**Context / Area:** `src/lib/components/campaign-record/**`, `src/lib/components/common/**`, `src/routes/**`, `docs/work/M001-US-022/evidence/`
**Release-readiness Impact:** Advances US-022 product-surface readiness by applying the selected mockup direction before final E2E.
**Evidence Status:** Release-advanced
**Primary User Flow:** Invited table member starts from the local campaign workspace, moves through campaign entry, session capture, processing/retry, review, publication/history, and denied/unavailable states, and ends with coherent `Adventurer's Dossier` surfaces that preserve the same terminal product states and durable side effects already owned by T003-T006.
**Story Evidence:** Component tests and rendered desktop/mobile evidence show the selected mockup vocabulary applied consistently: app shell, campaign context header, parchment record sheet, session ledger row, dice/status tokens, processing timeline, transcript evidence row, publication/history panels, and rare state panels.
**Release Evidence:** Local rendered browser evidence proves the intended product surface against `docs/DESIGN.md`, `DESIGN.md`, and `MOCKUPS.md`. This task does not prove provider, persistence, auth, queue, or deployment paths.
**Remaining Release Gap:** Final feature-flow E2E, Docker-backed dynamic harness revisit, privacy/no-leak scan, and final product-surface verdict remain open until T007-T008.
**Release-risk Review:** Required because this task changes member-facing browser surfaces, privacy-sensitive evidence presentation, and product-surface readiness evidence.
**Real-path Evidence:** Local fake-provider browser runtime and component tests over sanitized/seeded states. No paid real-provider execution is required.
**Fake/local-only Remainder:** Fast rendered evidence may use seeded states and fake provider/auth; US-021 remains owner for the accepted local Better Auth/Mistral path.
**Substitution Used:** Sanitized screenshots plus seeded/fake-local UI states for rare state coverage.
**Real-path Owner:** Existing US-021 evidence owns real local technical paths; US022-T007 owns terminal feature-flow evidence after this component refresh.
**Product Surface Evidence:** Desktop/mobile screenshots are stored under `docs/work/M001-US-022/evidence/US022-T006A-selective-dossier-light/` and `docs/work/M001-US-022/evidence/US022-T006A-selective-dossier-dark/`, with private content sanitized.
**Completion Evidence:** [US022-T006A Selective Adventurer's Dossier Component Depth](evidence/US022-T006A-selective-dossier.md)
**Validation Status:** Passed. `npm run check`, `npm run test:component`, and full light/dark rendered evidence runs passed against a host-only fake-local Vite runtime. Final validation after lifecycle doc updates also passed with `npm run check`, `npm run lint`, `npm run test:component`, `npm run check:boundaries`, `npm run validate:cdlc`, and `git diff --check`. Strict TDD was not applicable because the final implementation changed visual tokens and presentation classes, not core/domain/application behavior.

**Goal:**
Translate the preferred `Adventurer's Dossier` mockups into the real M001 UI component vocabulary without adding new features or weakening the clean SaaS workflow.

**Scope:**

- Apply the mockup component-depth order from [US-022 Adventurer's Dossier Mockups](MOCKUPS.md): app shell/header, parchment record sheets, session ledger rows, dice/status tokens, processing/retry panels, transcript evidence rows, publication/history panels, and rare states.
- Keep the campaign log as the primary document artifact and transcript evidence as supporting material.
- Improve mobile hierarchy using the existing Log/Evidence/History and progressive-disclosure patterns.
- Keep light and dark modes aligned through CSS variable roles and existing Tailwind/shadcn-svelte patterns.
- Remove or soften any remaining generic SaaS styling that conflicts with the selected DnD-native direction.

**Non-goals:**

- New product features, routes, bounded contexts, data models, provider behavior, persistence changes, auth changes, or queue/worker changes.
- Public sharing, invitation management, maps pages, NPC/location/item management, exports, handouts, live recording, rules surfaces, or public links.
- Pixel-perfect copying of generated images, Etsy sheets, Homebrewery templates, official Dungeons & Dragons trade dress, logos, or sourcebook layouts.
- Final feature-flow E2E or final product-surface verdict; those remain T007-T008.

**Dependencies:**

- T006 publication/correction/history UX complete.
- Accepted `Adventurer's Dossier` visual direction in `docs/DESIGN.md`, `DESIGN.md`, and `MOCKUPS.md`.

**Implementation Notes:**

- Treat generated mockups as hierarchy and materiality references, not canonical copy, exact layout, or new scope.
- Preserve US-022 privacy constraints: no raw audio URLs, transcript/campaign-log private content, provider payloads, internal IDs, private URLs, prompts, or secrets in normal member surfaces or evidence.
- Keep cards shallow and purposeful; use document sheets, ledgers, tabs, status tokens, and field-note rails instead of nested decorative panels.
- Use existing app-owned atoms/molecules/organisms where possible before adding new primitives.

**Validation:**

- Component tests for any changed stateful presentation, responsive visibility, tabs/disclosures, actions, or accessibility behavior.
- Focused desktop/mobile rendered evidence for campaign capture, processing/recovery, review, publication/privacy, and component vocabulary surfaces.
- `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:component`, `npm run validate:cdlc`, and `git diff --check`.

**Definition of Done:**

- The real app surfaces visibly follow the selected `Adventurer's Dossier` direction while preserving M001 scope and terminal workflow states.
- Desktop and mobile evidence is recorded, sanitized, and mapped to `docs/DESIGN.md`, `DESIGN.md`, and `MOCKUPS.md`.
- AC1-AC6 remain covered or explicitly deferred to T007/T008 where final flow evidence/review is required.
- Any new or changed component behavior has component or Playwright evidence.
- Implementation review, state/work documentation updates, commit, and runtime cleanup are complete before advancing to T007.

**Risks / Assumptions:**

- The main risk is visual drift into decorative fantasy or out-of-scope feature suggestions; mockup interpretation rules are binding.
- This task can expose issues in existing component factoring. Refactor only where required to apply the accepted component vocabulary safely.

### US022-T006B - Rebuild The Living Campaign Chronicle Workspace

**Implementation Status:** Complete
**Linked User Story:** US-022
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5, AC6
**Primary Skill / Focus:** svelte-5 / shadcn-svelte
**Relevant Installed Skills:** svelte-5, shadcn-svelte, tdd, browser, playwright-e2e
**Additional Concerns:** information architecture, accessible mode navigation, mobile progressive disclosure, dark-theme contrast, privacy redaction, product-surface evidence
**TDD Expectation:** Pragmatic. Add failing component coverage for session-mode defaults, mode separation, and accessible navigation before implementing those behaviors. Pure visual token/layout changes may use rendered regression evidence with an explicit strict-TDD-not-applicable note.
**Context / Area:** `src/routes/layout.css`, `src/lib/components/campaign-record/**`, `src/lib/components/common/**`, session/campaign route composition, focused component and browser evidence
**Release-readiness Impact:** Advances US-022 product-surface readiness by replacing the superseded Dossier presentation with the accepted mode-separated workspace.
**Evidence Status:** Release-advanced
**Primary User Flow:** An invited table member enters the campaign archive, opens a session, uses Overview for capture/processing/recovery, Chronicle for the campaign log and publication, Evidence for transcript support, and History for stable versions/correction; the terminal UI exposes one selected mode, clear campaign/session/state context, and the correct durable product result on desktop/mobile.
**Story Evidence:** Component behavior and rendered evidence prove compact campaign-ledger hierarchy, state-driven default mode, Overview/Chronicle/Evidence/History separation, campaign-log primacy, supporting evidence, accessible mode switching, responsive progressive disclosure, and readable theme/state contrast.
**Release Evidence:** Local fake-provider browser runtime over seeded/sanitized states proves the revised product surface only. Existing US-021 evidence owns the local Better Auth/Mistral/persistence/queue/private-storage path.
**Remaining Release Gap:** T007 must prove feature-flow terminal states and privacy/no-leak evidence; T008 must record the final product-surface verdict with no unresolved Critical/High findings.
**Release-risk Review:** Required because the Task affects the member-facing browser surface, mobile primary flow, privacy-sensitive state presentation, sanitized evidence, and readiness wording.
**Real-path Evidence:** Focused component tests and local browser rendering in light/dark desktop/mobile. No paid provider execution is required.
**Fake/local-only Remainder:** Seeded rare states and fake-local auth/provider remain valid visual substitutions; real local technical paths remain owned by US-021.
**Substitution Used:** Sanitized campaign/session content plus seeded processing, conflict, publication, deletion, and denial states.
**Real-path Owner:** US-021 owns the accepted local technical path; T007 owns terminal feature-flow evidence and T008 owns the final substitution ledger/verdict.
**Product Surface Evidence:** Store fresh light/dark desktop/mobile artifacts and the design-conformance review under `docs/work/M001-US-022/evidence/`, explicitly superseding T006A screenshots for current visual conformance.

**Goal:**
Make the real M001 workspace conform to the revised `Living Campaign Chronicle` visual and interaction direction before final E2E evidence is captured.

**Scope:**

- Remove the persistent `Adventurer's Dossier` subtitle, global graph-paper canvas, and motif classes that no longer carry accepted identity or state.
- Introduce the revised archive/chronicle/evidence visual roles, readable editorial title treatment, semantic palette, compact rhythm, and safe light/dark contrast.
- Rework the campaign archive toward a compact session ledger with stable campaign/access context and supporting vocabulary context.
- Add accessible session mode navigation for Overview, Chronicle, Evidence, and History with state-driven defaults.
- Keep capture, retained audio, processing/retry, and eligible deletion controls in Overview; campaign log/save/publication in Chronicle; transcript/source support in Evidence; official versions/correction in History.
- On mobile, render one mode at a time and keep relevant save/publish actions reachable without showing unrelated workflows below the selected mode.
- Preserve all existing domain behavior, remote functions, authorization, durable side effects, and privacy constraints.

**Non-goals:**

- New routes, domain behavior, data models, providers, auth behavior, persistence, queues, workers, deployment, public sharing, invitations, maps, characters, inventory, rules, or exports.
- Copying generated mockups, official Dungeons & Dragons trade dress, sourcebook layouts, Etsy sheets, or Homebrewery templates.
- Real-provider quality validation or cloud/production readiness.
- Final full journey evidence or final readiness verdict; those remain T007-T008.

**Dependencies:**

- Revised [Design](../../DESIGN.md), [US-022 Design](DESIGN.md), and historical-only [Mockups](MOCKUPS.md).
- Existing T003-T006 behavior and T006A component/evidence history remain regression context, not current visual acceptance.

**Implementation Notes:**

- Prefer shallow app-owned composition over adding more nested cards.
- Mode state may remain local to the session workspace as long as semantics, keyboard behavior, default selection, and unsaved-work safety are explicit.
- Preserve current behavior while relocating it; do not silently change publication, correction, retry, upload, or deletion contracts.
- Use the existing Svelte 5 and shadcn-svelte boundaries; no core/domain module may import UI code.
- Treat dark-theme warning contrast and the all-in-one mobile page as blocking regressions, not polish.

**Validation:**

- Red: focused component tests fail for the missing state-driven default mode, accessible mode selection, and non-rendering of unrelated modes.
- Green/refactor: focused component tests pass after the minimal mode-separated implementation and composition cleanup.
- `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:component`, and `git diff --check`.
- Focused Playwright/browser rendering for campaign archive plus Overview, Chronicle, Evidence, and History in desktop/mobile and light/dark modes.
- Contrast-focused visual inspection of warning, muted, disabled, processing, official, failure, and denied surfaces.
- Product-surface review against `docs/DESIGN.md` and `docs/work/M001-US-022/DESIGN.md`; unresolved Critical/High findings block completion.

**Definition of Done:**

- Campaign archive and session workspace visibly follow `Living Campaign Chronicle` without the Dossier subtitle, global grid, prop simulation, or generic all-in-one card stack.
- Mobile proves one selected session mode at a time with context, state, and relevant primary action reachable.
- Desktop uses available width for chronicle plus related context without a permanent empty column.
- Component behavior, privacy posture, and durable product behavior remain covered.
- Fresh sanitized light/dark desktop/mobile evidence and a design-conformance verdict are recorded.
- Implementation review, handoff/state update, commit, and runtime cleanup are complete before T007 becomes active.

**Implementation Result (2026-07-10):** Complete in commit `b1fb5dd`. The campaign archive is compact; session work is separated into state-driven Overview, Chronicle, Evidence, and History modes; Chronicle is reading-first with focused editing; Evidence leads with timestamped search context; History owns correction start and member-formatted publication dates; retained-audio replacement is secondary; and semantic light/dark state roles replace the superseded Dossier treatment.

**TDD Evidence:** Red/green component coverage proved session-mode defaults/separation, reading-first Chronicle editing, History correction/date ownership, and timestamped Evidence rows. Pure visual density/token work used rendered review evidence rather than claiming strict TDD.

**Validation Status:** Passed. `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:unit` (195/195), `npm run test:integration` (242 passed, 2 gated skips), `npm run test:component` (109/109), `npm run validate:cdlc`, `git diff --check`, and light/dark focused dynamic Playwright runs (3/3 each) passed. Both Docker-backed E2E stacks cleaned up containers, networks, and volumes.

**Product-Surface Review:** Pass with follow-ups. The final 24-screenshot light/dark desktop/mobile review found no Critical or High findings. The non-blocking follow-ups are a more compact published-deletion `Session controls` disclosure (Medium) and clearer slate-blue processing-surface separation (Low). Evidence: [US022-T006B Living Campaign Chronicle](evidence/US022-T006B-living-chronicle.md).

**Remaining Release Gap:** T007 still owns terminal feature-flow, privacy/no-leak, denial, retry/failure, conflict, deletion, and durable-side-effect evidence. T008 still owns the final story-level skeptical verdict and substitution ledger.

**Risks / Assumptions:**

- The monolithic session composition may need extraction into view-level groups; refactor only enough to express the accepted mode boundaries safely.
- Existing component tests may assume every workflow is simultaneously present. Update tests to assert user-reachable mode behavior rather than restoring the all-in-one layout.
- Browser history/deep-linkable modes are not required by the accepted story; local accessible mode state is sufficient for M001.

**Visual Acceptance Supersession (2026-07-10):** T006B remains the completed behavior and information-architecture regression baseline. User feedback superseded its visual acceptance after the rendered surface still felt like a generic card-based administration interface. T006C and T006D own conformance to the accepted Editorial Ledger references before T007 generates final evidence.

### US022-T006C - Establish Editorial Ledger Foundations And Campaign Archive

**Implementation Status:** Complete
**Linked User Story:** US-022
**Acceptance Criteria Covered:** AC1, AC2, AC4, AC5, AC6
**Primary Skill / Focus:** shadcn-svelte / svelte-5
**Relevant Installed Skills:** shadcn-svelte, svelte-5, playwright-e2e, review
**Additional Concerns:** production font loading, global theme safety, authored visual hierarchy, first-run clarity, responsive composition, accessibility, privacy redaction, product-surface evidence
**TDD Expectation:** Pragmatic. Strict TDD is not applicable to font loading, tokens, spacing, and visual composition. Add a failing component test first for any changed interaction, focus, disclosure, or state behavior; preserve existing component regression coverage for unchanged behavior.
**Context / Area:** `package.json`, lockfile, `src/routes/layout.css`, `src/lib/components/common/**`, campaign-record atoms/molecules/organisms, campaign start/overview/session-list/vocabulary presentation, focused component and browser evidence
**Release-readiness Impact:** Advances US-022 product-surface readiness by establishing the accepted Editorial Ledger foundation and campaign archive before the session workspace is recomposed.
**Evidence Status:** Release-advanced
**Primary User Flow:** An invited table member enters the authenticated workspace, understands identity and privacy posture, scans the continuous campaign/session ledger, creates or opens the relevant campaign/session, and reaches the unchanged selected or upload-ready terminal state. Existing campaign/session records and creation side effects remain unchanged while the visible archive follows Editorial Ledger on desktop and mobile.
**Story Evidence:** Component regression coverage and rendered evidence prove real font loading, the accepted semantic palette, compact running head, unboxed campaign identity, continuous ruled ledger, one primary action, responsive archive rows, and intentional first-run/loading/access orientation.
**Release Evidence:** A local fake-provider dynamic browser stack over sanitized campaign data proves foundation and archive product-surface conformance only. Existing US-021 evidence owns Better Auth, persistence, provider, queue, and private-storage readiness.
**Remaining Release Gap:** T006D must propagate Editorial Ledger through the session workspace; T007 must prove terminal browser journeys and durable side effects; T008 must record the final skeptical verdict.
**Release-risk Review:** Required because the Task changes authenticated campaign surfaces, local auth substitutions, privacy-sensitive orientation, and readiness evidence.
**Real-path Evidence:** Focused component tests and local dynamic browser rendering in light/dark desktop/mobile. Paid-provider execution is not required.
**Fake/local-only Remainder:** Fake-local identity and sanitized campaigns remain visual substitutions; real local identity and technical paths remain owned by US-021.
**Substitution Used:** Sanitized campaign/session content and fake-local identity for fast rendered evidence.
**Real-path Owner:** US-021 owns the accepted local technical paths; T006D owns session visual propagation; T007 owns terminal US-022 evidence; T008 owns the final verdict.
**Product Surface Evidence:** Store a conformance report and sanitized light/dark desktop/mobile archive artifacts under `docs/work/M001-US-022/evidence/US022-T006C-editorial-ledger-foundation*/`.

**Goal:**
Establish the production Editorial Ledger typography, semantic visual system, shared shell, and campaign archive without changing product behavior or scope.

**Scope:**

- Load Newsreader and Public Sans, or explicitly accepted metric-compatible equivalents, through the application build without third-party runtime font requests; verify actual rendered use and avoid fallback-only acceptance.
- Implement the accepted canvas, surface, record, ink, forest, brass, moss, slate-blue, and oxblood roles in light and dark themes.
- Replace generic global radius, card, badge, and icon-tile assumptions at app-owned presentation boundaries with modest corners, hairline rules, unboxed marks, non-pill routine state treatment, and visible focus.
- Recompose the shared shell, authenticated identity orientation, first-run campaign start, campaign context, campaign archive, session rows, and vocabulary support around the canonical archive reference.
- Keep summary counts compact, the primary action singular, and the ledger usable at representative desktop and `390 × 844` mobile viewports.
- Preserve current routes, campaign/session creation behavior, authorization, durable side effects, privacy rules, and core/UI import boundaries.
- Render a session-workspace regression smoke after global CSS and font changes so T006C cannot silently destabilize T006D's starting point.

**Non-goals:**

- Recomposition of Chronicle, Overview, Evidence, History, publication, processing, deletion, or rare session states beyond regression safety; T006D owns them.
- New product capabilities, routes, domain behavior, data models, providers, authentication, persistence, queues, workers, or deployment work.
- Parchment, leather, dice, maps, wax seals, sourcebook simulation, official Dungeons & Dragons trade dress, or generated-image deviations from the canonical SVGs.
- Terminal feature-flow evidence or the final readiness verdict; those remain T007 and T008.

**Dependencies:**

- Completed T006B behavior and information-architecture baseline.
- Accepted [Design](../../DESIGN.md), [US-022 Design](DESIGN.md), and canonical Editorial Ledger SVG references.
- Existing campaign-entry, session-list, auth-orientation, and component regression coverage.

**Implementation Notes:**

- Use the canonical archive SVG for hierarchy and proportions; the generated PNG is secondary atmosphere only.
- Keep app-owned presentation primitives shallow. Do not globally restyle library primitives in a way that creates unrelated regressions.
- Verify computed font families and loaded font faces rather than accepting a CSS declaration whose file failed to load.
- Status must remain understandable without color; focus must remain visible in both themes.

**Validation:**

- Focused component regression for campaign start, archive/session ledger behavior, identity orientation, theme control, and any changed accessible interaction.
- Verify Newsreader/Public Sans loading with `document.fonts` and computed role-family checks; verify no third-party runtime font request is required.
- Focused dynamic-stack browser rendering for first-run, populated campaign archive, loading/access orientation, and a session smoke on desktop/mobile in light/dark themes.
- Check keyboard focus, contrast, layout shift, horizontal overflow, one-primary-action hierarchy, and absence of private runtime leakage.
- `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:component`, `npm run build`, `npm run validate:cdlc`, and `git diff --check`.
- Product-surface review against both design documents and the canonical archive SVG; unresolved Critical or High findings block completion.

**Definition of Done:**

- Real loaded typography, semantic tokens, shell, first-run states, and campaign archive exhibit the Editorial Ledger signature rather than interchangeable shadcn card composition.
- Archive desktop/mobile and representative light/dark evidence are sanitized, durable, and mapped to the accepted references.
- Existing campaign/session behavior, privacy, and boundaries remain covered; a session smoke confirms global styles did not destabilize later work.
- Implementation review, handoff/state update, commit, and runtime cleanup finish before T006D becomes active.

**Implementation Result (2026-07-11):** Complete. The application build now owns and loads Public Sans and Newsreader variable fonts; the accepted light/dark semantic roles, modest enclosure vocabulary, visible focus treatment, compact running head, first-run campaign orientation, continuous campaign/session ledgers, and flat vocabulary support are implemented. Campaign and session creation behavior remains unchanged.

**TDD Evidence:** Pragmatic red-green component coverage proved selected auth-mode semantics, the populated-archive creation disclosure, and predictable campaign/session input focus. Strict TDD was not applicable to font files, semantic tokens, typography, spacing, or visual composition; computed font checks and rendered evidence cover those concerns. A later one-state-row assertion update was regression validation after visual refinement and is not claimed as test-first work.

**Validation Status:** Passed. `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:unit` (195), `npm run test:integration` (242 passed, 2 gated skips), `npm run test:component` (111), `npm run build`, `npm run validate:cdlc`, and `git diff --check` passed. Focused light and dark Docker-backed Playwright runs passed 3/3 each and cleaned up their isolated resources.

**Product-Surface Review:** Pass with follow-up. The final 12-artifact light/dark desktop/mobile matrix has no unresolved Critical, High, or Medium finding. The low follow-up is that T006C did not add a dedicated rendered loading/unauthenticated artifact; existing identity/access regressions remain covered and T007 owns terminal denial/privacy evidence. Evidence: [US022-T006C Editorial Ledger Foundation](evidence/US022-T006C-editorial-ledger-foundation.md).

**Remaining Release Gap:** T006D still owns full session-workspace conformance; T007 owns actor-driven terminal flow, denial, privacy, reload/revisit, and durable-side-effect proof; T008 owns the final story-level skeptical verdict. This Task does not claim final US-022 or broader production readiness.

**Risks / Assumptions:**

- Font metrics and global CSS can cause broad responsive regressions; verify loaded metrics and session smoke before completion.
- Existing shared primitives may encode generic radius, padding, or badge assumptions; refactor only the app-owned boundaries needed for coherent conformance.

### US022-T006D - Recompose The Session Workspace As An Editorial Ledger

**Implementation Status:** Complete
**Linked User Story:** US-022
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5, AC6
**Primary Skill / Focus:** svelte-5 / shadcn-svelte
**Relevant Installed Skills:** svelte-5, shadcn-svelte, tdd, playwright-e2e, review
**Additional Concerns:** large-component containment, mode accessibility, mobile safe actions, dark-theme contrast, privacy redaction, rare states, product-surface evidence
**TDD Expectation:** Pragmatic. T006B component tests remain the behavior regression baseline. Add a failing test first for any changed navigation, disclosure, safe-action, focus, or state behavior. Strict TDD is not applicable to typography, tokens, spacing, and visual composition; validate those through component checks and rendered evidence.
**Context / Area:** `src/lib/components/campaign-record/session-materials.svelte`, session Chronicle/transcript/processing/publication/correction/history/deletion/unavailable components and specs, session route composition, focused component and browser evidence
**Release-readiness Impact:** Advances US-022 product-surface readiness by applying the accepted Editorial Ledger composition to the complete session workspace before terminal feature-flow evidence.
**Evidence Status:** Release-advanced
**Primary User Flow:** An invited table member opens a session and uses Overview for capture/processing/recovery, Chronicle for reading/editing/saving/publication, Evidence for transcript support, and History for stable versions/correction. The terminal UI exposes one selected mode, one current state, one relevant primary action, and the correct unchanged durable outcome on desktop and mobile.
**Story Evidence:** Component regression coverage and rendered evidence prove the compact running head, continuous numbered Chronicle folio, operational Evidence/History ledgers, Overview state rail, semantic rare states, mobile disclosure/safe-action behavior, and accessible light/dark presentation.
**Release Evidence:** A local fake-provider dynamic browser stack over seeded and sanitized states proves session product-surface conformance only. Existing US-021 evidence owns Better Auth, Mistral, persistence, queue, and private-storage readiness.
**Remaining Release Gap:** T007 must prove terminal journey states, durable side effects, denial, and privacy/no-leak behavior; T008 must record the final skeptical verdict.
**Release-risk Review:** Required because the Task changes member-facing private campaign surfaces, state-heavy workflows, auth substitutions, privacy evidence, and readiness wording.
**Real-path Evidence:** Focused component tests plus local dynamic browser rendering in light/dark desktop/mobile. Paid-provider execution is not required.
**Fake/local-only Remainder:** Seeded rare states and fake-local auth/provider remain visual substitutions; T007 owns terminal browser-flow evidence.
**Substitution Used:** Sanitized campaign content and seeded capture, processing, failure, conflict, official, correction, deletion, unavailable, and denial states.
**Real-path Owner:** US-021 owns accepted local technical paths; T007 owns terminal US-022 evidence and T008 owns the final substitution ledger/verdict.
**Product Surface Evidence:** Store a representative seeded conformance matrix and sanitized light/dark desktop/mobile artifacts under `docs/work/M001-US-022/evidence/US022-T006D-editorial-ledger-session*/`. T006D proves visual treatment and interaction regression; T007 owns actor-driven reload/revisit and durable-side-effect evidence and may reuse valid T006D screenshots instead of duplicating them.

**Goal:**
Make the complete production session workspace visibly conform to the accepted Editorial Ledger references while preserving T006B interaction, privacy, and durable behavior.

**Scope:**

- Apply the compact running head and preserved accessible Overview/Chronicle/Evidence/History navigation without repeating campaign/session/state summaries.
- Recompose Chronicle as one continuous warm folio with a visible `01–09` spine, comfortable reading measure, reading-first state, focused editing, source context, and non-obscuring mobile safe actions.
- Recompose Evidence as a search-led flat timestamp ledger and History as a current-first flat version ledger; keep correction and transcript utilities subordinate and task-specific.
- Recompose Overview upload, retained material, processing/retry, and eligible deletion controls around compact product states and progressive disclosure.
- Apply the semantic vocabulary to saved/unsaved/stale conflict, official/corrected official, processing, retryable failure, retry unavailable, deletion, unavailable, non-member, unauthenticated, empty, loading, and validation states.
- Match the canonical desktop/mobile, light/dark references while preserving one selected mode and ensuring the primary work begins in the first representative mobile viewport.
- Preserve state defaults, workflow contracts, remote functions, authorization, durable side effects, privacy constraints, and core/UI import boundaries.
- Extract view-level presentation groups only where needed to keep the existing large Svelte components reviewable; do not perform an unrelated architecture rewrite.

**Non-goals:**

- Changes to upload, processing, retry, save, publish, correction, deletion, access, or versioning behavior.
- New product capabilities, route/deep-link contracts, domain models, providers, persistence, queues, workers, auth behavior, or deployment work.
- Parchment, leather, dice, maps, wax seals, sourcebook simulation, official Dungeons & Dragons trade dress, or generated-image deviations from the canonical SVGs.
- Final terminal feature-flow evidence or final story readiness; those remain T007 and T008.
- Exhaustive actor-driven persistence/revisit proof for every seeded visual state; T007 owns that terminal evidence.

**Dependencies:**

- Completed and reviewed T006C production typography, semantic foundation, and shared shell.
- Completed T006B behavior and mode-separated information-architecture baseline.
- Accepted design documents, canonical Chronicle/operations SVGs, and existing component/browser regression coverage.

**Implementation Notes:**

- Hairline rules, index gutters, alignment, and whitespace are the default grouping devices; ordinary workflow content has at most one enclosure level.
- Keep one current state and one visually primary action. Routine metadata is not pill-shaped and icons remain unboxed.
- Preserve accessible tab semantics, unsaved-work safety, direct state language, and private denied-state concealment.
- Verify the actual loaded typography inherited from T006C throughout Chronicle and operational modes.

**Validation:**

- Focused red-green component coverage for any changed interaction plus the existing session-materials, Chronicle, transcript, processing, publication/correction/history, deletion, and unavailable-state regression suites.
- `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:unit`, `npm run test:integration`, `npm run test:component`, `npm run build`, `npm run validate:cdlc`, and `git diff --check`.
- Focused dynamic-stack Playwright rendering for Overview, Chronicle, Evidence, and History on desktop/mobile in light/dark themes.
- Render capture/accepted upload, processing, retryable failure, retry unavailable, saved draft, one-section editing, stale conflict, official/corrected official, deletion/unavailable, non-member, and unauthenticated states without duplicating every viewport/theme combination.
- Verify arrow-key mode navigation, disclosure `aria-expanded`, predictable focus, non-obscuring mobile actions, reduced-motion context, status clarity without color, contrast, no horizontal overflow, loaded font roles, and absence of private runtime leakage.
- Review evidence against both design documents and the canonical Chronicle/operations SVGs; unresolved Critical or High findings block completion.

**Definition of Done:**

- Overview, Chronicle, Evidence, History, operational states, responsive composition, and dark mode exhibit the accepted Editorial Ledger signature.
- T006B interaction behavior, privacy constraints, durable actions, and architecture boundaries remain regression-covered.
- Sanitized desktop/mobile light/dark evidence and an implementation review verdict are durable and traceable to AC1-AC6.
- Review, handoff/state update, commit, and runtime cleanup finish before T007 becomes active.

**Risks / Assumptions:**

- `session-materials.svelte`, the campaign log, and transcript components are large; constrain extraction to presentation boundaries and preserve behavior with focused regression tests.
- Existing fixture/setup helpers may encode the rejected visual layout. Reuse state setup, not stale all-in-one assertions.

**Implementation Result:** The complete session workspace now uses the accepted Editorial Ledger running head, continuous `01–09` draft/official/corrected folio, flat Evidence and History ledgers, compact Overview state rail, closed destructive controls, safe mobile edit actions, semantic rare states, and member-safe raw-audio fallback while preserving the established workflow and privacy contracts.

**TDD Evidence:** Changed behavior was driven through focused failing component/browser assertions for repeated summary and raw-reference removal, closed destructive disclosure, official-current routing, corrected-publication success copy, and the stable `01–09` official folio. The mobile action stack and delayed freshness regression were added as post-review regression coverage; strict TDD was not applicable to typography, color, spacing, and flat visual composition.

**Validation Evidence:** `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:unit` (195), `npm run test:integration` (242 passed, 2 gated skips), `npm run test:component` (114), `npm run build`, `npm run validate:cdlc`, `git diff --check`, and focused isolated light/dark Playwright matrices (8/8 each) passed. Evidence: [US022-T006D Editorial Ledger Session](evidence/US022-T006D-editorial-ledger-session.md).

**Product-Surface Review:** Pass with follow-ups. Independent mixed review of 29 sanitized artifacts per theme found no unresolved Critical, High, or Medium finding. The handoff resolves its only Low finding, a stale milestone workflow pointer. Legacy unstructured official bodies retain a safe nine-section fallback.

**Remaining Release Gap:** T007 owns actor-driven terminal flow, reload/revisit, durable-side-effect, and complete access-denial/privacy evidence. T008 owns the final story-level skeptical verdict and substitution ledger; T006D does not claim final US-022 or broader production readiness.

### US022-T007 - Add US-022 Feature-Flow E2E And Durable Evidence Matrix

**Implementation Status:** Complete
**Linked User Story:** US-022
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5, AC6
**Primary Skill / Focus:** playwright-e2e
**Relevant Installed Skills:** playwright-e2e, browser
**Additional Concerns:** dynamic ports, screenshot artifacts, privacy redaction, journey naming, feature-flow coverage, no port clashes
**TDD Expectation:** Pragmatic; add or update failing Playwright assertions/evidence expectations before relying on the E2E matrix as proof.
**Context / Area:** `e2e/tests/campaign-record/**`, `scripts/run-playwright-e2e.mjs`, `docs/work/M001-US-022/evidence/`
**Release-readiness Impact:** Advances US-022 product-surface readiness by proving the feature-flow evidence matrix.
**Evidence Status:** Release-advanced
**Primary User Flow:** Invited member and denied callers exercise the US-022 journey families through browser flows on desktop/mobile after the Editorial Ledger implementation and end with asserted terminal states: accepted upload, processing/retry state, reviewable draft, published/corrected official record, deletion/unavailable state, and denied access without private leakage.
**Story Evidence:** Feature-flow Playwright specs assert terminal UI states, durable side effects where relevant, no horizontal overflow, no private runtime leakage, and screenshot evidence under the US-022 folder.
**Release Evidence:** Local fake-provider browser runtime proves UI journey coverage with seeded/sanitized state substitutions recorded.
**Remaining Release Gap:** Final product-surface review remains open until T008; no cloud/production/full-recording claim is made.
**Release-risk Review:** Required because this task touches browser-access, auth substitution, privacy/redaction, product-surface evidence, and seeded state coverage.
**Real-path Evidence:** `npm run test:e2e:local` or a US-022 focused command through the dynamic-port Playwright runner. Real-provider E2E is not required for visual hardening.
**Fake/local-only Remainder:** Fake auth/provider may remain in fast E2E; real Better Auth/Mistral local paths remain covered by US-021 and deferred production/cloud gates.
**Substitution Used:** Fake-local auth, fake provider, seeded/sanitized states for rare UI coverage.
**Real-path Owner:** US-021 owns local Better Auth/Mistral readiness; T008 records remaining substitutions and release gaps.
**Product Surface Evidence:** Durable desktop/mobile screenshots or equivalent rendered artifacts for every US-022 journey family, stored under `docs/work/M001-US-022/evidence/`.

**Goal:**
Make US-022 evidence repeatable, feature-flow named, port-isolated, and mapped to journeys rather than story numbers.

**Scope:**

- Add or update Playwright feature-flow specs for US-022 journey families.
- Write evidence under `docs/work/M001-US-022/evidence/`.
- Add an evidence ledger that maps screenshots and assertions to AC1-AC6.
- Add an executable flow-to-side-effect assertion map: accepted upload survives revisit; saved draft survives reload; official and corrected snapshots appear in History after reload; deleted material remains unavailable on direct revisit; non-member and unauthenticated callers cannot list or read private context.
- Preserve dynamic-port startup behavior and no-port-clash E2E strategy.
- Reuse valid T006D product-surface screenshots where they already prove representative visual treatment; generate new screenshots only where the terminal flow or state differs.

**Non-goals:**

- Real-provider quality tests.
- Broad Playwright framework rewrite.
- Cloud deployment validation.

**Dependencies:**

- T006D Editorial Ledger session-workspace implementation and design-conformance review.

**Implementation Notes:**

- Prefer filenames and spec titles based on real feature flows: campaign entry, capture, processing recovery, review, publication, privacy denial.
- Do not resurrect user-story-number-based E2E naming.

**Validation:**

- Focused US-022 E2E command.
- `npm run test:e2e:local -- --reporter=line`.
- Evidence ledger review and no-private-content scan.
- `git diff --check`.

**Definition of Done:**

- US-022 evidence matrix is durable, sanitized, and traceable to AC1-AC6.
- E2E can run without port clashes through existing dynamic runtime.
- Browser flows perform the actor action sequence and assert terminal UI plus durable outcomes after reload or direct revisit for accepted upload, saved draft, official/corrected history, deletion/unavailable, and private access denial.
- No `--pass-with-no-tests` style readiness shortcut is introduced.

**Risks / Assumptions:**

- Screenshot volume can become noisy; keep the matrix complete but not duplicative.

**Implementation Result:** Added a seven-journey actor-driven Playwright matrix for accepted upload revisit, private-safe loading, saved Chronicle reload, official/corrected History reload, retry recovery, missing-audio recovery, deletion/unavailable, and member/unauthenticated denial. Broader Editorial Ledger specs now use explicit modes and actor-owned mutations, obsolete all-in-one screenshot coverage was removed, and app/worker/SvelteKit E2E outputs are isolated per dynamic project.

**TDD Evidence:** Browser and component regressions were driven through failing assertions for Editorial Ledger mode navigation, durable terminal outcomes, reason-aware retry-unavailable copy, stale recovery-state clearing, private-safe loading, access concealment, and concurrent build collisions. Visual-only screenshot cropping and formatting were validated through rendered inspection rather than strict TDD.

**Validation Evidence:** Passed `npm run check`, `npm run lint`, `npm run check:boundaries` (239 modules / 186 dependencies), `npm run test:unit` (195), isolated `npm run test:integration` (242 passed, 2 gated skips), `npm run test:component` (117), `npm run build`, `npm run validate:cdlc`, and `git diff --check`. The durable spec passed 7/7; the complete default fake-local suite passed 53 tests with one explicitly gated real-provider skip; two independently launched stacks also passed with isolated outputs and cleanup.

**Product-Surface Review:** Pass. Independent mixed review found no unresolved Critical, High, Medium, or Low findings. The final ledger maps 12 T007 artifacts plus exact T006C/T006D light/dark evidence to executable spec owners. Evidence: [US022-T007 Durable Journey Evidence](evidence/US022-T007-durable-journeys.md).

**Remaining Release Gap:** T008 owns the final story-level skeptical review, accepted substitution summary, lifecycle closeout, and local-only readiness wording. T007 does not claim cloud, production, or full-recording quality readiness.

### US022-T008 - Run Final Skeptical Product-Surface Review And Handoff

**Implementation Status:** Complete
**Linked User Story:** US-022
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5, AC6
**Primary Skill / Focus:** review / handoff-writer
**Relevant Installed Skills:** review, handoff-writer
**Additional Concerns:** final product-surface verdict, validation summary, release gaps, runtime cleanup, commit readiness
**TDD Expectation:** Not applicable; this is final review and handoff, not behavior implementation.
**Context / Area:** `docs/work/M001-US-022/evidence/**`, `docs/work/M001-US-022/TASKS.md`, `docs/STATE.md`, `docs/product/milestones/M001/M001.md`
**Release-readiness Impact:** Summarizes and records US-022 product-surface readiness evidence.
**Evidence Status:** Release-proven
**Primary User Flow:** Product team inspects all US-022 evidence after implementation and verifies the actor flows end in clear, private, DnD-leaning, mobile-readable terminal states before marking US-022 complete.
**Story Evidence:** Final review records whether every US-022 acceptance criterion has passing evidence or a named non-blocking follow-up.
**Release Evidence:** Final verdict states whether M001 UI/UX is ready for broader use under the local-only M001 claim; no cloud/production/full-recording quality claim is made.
**Remaining Release Gap:** None inside US-022. Full-recording, beta, cloud, and production readiness remain explicitly outside this local-only UI gate.
**Release-risk Review:** Required because this task aggregates browser-access, privacy/redaction, auth substitution, product-surface evidence, and release-gap wording.
**Real-path Evidence:** Summarizes T001-T007 commands, screenshots, and review artifacts; does not create first proof for any journey.
**Fake/local-only Remainder:** Any fake/local/seeded/sanitized evidence is listed with owner or deferral.
**Substitution Used:** Aggregates substitutions from T001-T007.
**Real-path Owner:** Same Task owns final substitution ledger; US-021 remains owner for local technical readiness paths outside UI hardening.
**Product Surface Evidence:** Final product-surface review record under `docs/work/M001-US-022/evidence/`, mapped to `docs/DESIGN.md` and `docs/work/M001-US-022/DESIGN.md`.

**Goal:**
Prevent another "tests passed but the main workflow still feels wrong" failure by making product-surface review a blocking gate.

**Scope:**

- Review final desktop/mobile evidence against global and story design direction.
- Audit AC1-AC6 traceability, privacy, mobile density, DnD register, internal identifiers, rare states, and evidence substitutions.
- Record final review verdict and update lifecycle state.
- Ensure local servers/processes are stopped or documented and commit status is clear.

**Non-goals:**

- Fixing new UI findings inside the review Task.
- Expanding M001 into deployment, production operations, or AI quality tuning.

**Dependencies:**

- T007 evidence matrix complete.

**Implementation Notes:**

- Be skeptical: if screenshots show generic SaaS, cramped mobile review, missing rare states, or internal IDs in normal member UI, do not pass the story.

**Validation:**

- `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:cdlc`.
- Relevant component/E2E commands from T003-T007.
- Final product-surface review verdict.
- `git diff --check`.

**Definition of Done:**

- Final review verdict is recorded.
- No unresolved Critical or High findings remain.
- `docs/STATE.md`, `TASKS.md`, and milestone task index reflect the outcome.
- Commit is created or explicitly pending with reason.
- Runtime cleanup is done or documented.

**Risks / Assumptions:**

- If the final review finds broad IA or product-scope issues, route back to `product-direction` instead of patching around them.

**Implementation Result:** Complete. Final review inspected current T006C/T006D light/dark desktop/mobile evidence, T007 terminal/reload artifacts, implementation and validation evidence, privacy/IP scans, AC1-AC6 traceability, and substitution ownership. Review findings were resolved through compact accepted-upload replacement UX, member-safe operational/publication copy, original sanitized fantasy fixtures, and regenerated canonical evidence.

**Validation Evidence:** Passed `npm run check`, `npm run lint`, `npm run check:boundaries` (240 modules / 187 dependencies), `npm run test:unit` (195), `npm run test:integration` (242 passed, 2 gated skips), `npm run test:component` (118), `npm run build`, `npm run validate:cdlc`, and `git diff --check`. Focused accepted-upload regressions passed 42/42; T006C light/dark passed 3/3 each; T006D light/dark passed 8/8 each; T007 passed 7/7; the complete default browser suite passed 53 with one explicitly gated real-provider skip.

**Product-Surface Review:** Pass. Independent mixed review found no unresolved Critical, High, Medium, or Low finding. AC1-AC6 pass for the accepted local-only M001 target. Evidence: [US022-T008 Final Product-Surface Review](evidence/US022-T008-final-product-surface-review.md).

**Substitution Result:** Fast browser validation retains owned fake-auth/provider and seeded/sanitized rare-state substitutions. US-020/US-021 own the accepted local real path. Full multi-hour quality and cloud/production operations remain unproven or deferred and are not part of this completion claim.

**Completion Result:** US-022 is complete for local table evaluation. This does not claim full-recording quality, beta readiness, Hetzner/Cloudflare readiness, backups, TLS, or production operations.

### US022-T009 - Establish The UI Styling Contract And Debt Guardrail

**Implementation Status:** Complete
**Linked User Story:** US-022 post-completion technical follow-up
**Acceptance Criteria Covered:** AC2, AC6
**Primary Skill / Focus:** shadcn-svelte
**Relevant Installed Skills:** shadcn-svelte, svelte-5
**Additional Concerns:** static analysis, debt budgets, Tailwind source detection, maintainable validation
**TDD Expectation:** Required for guardrail behavior; add failing fixtures for each prohibited pattern before implementing the checker, then refactor after green.
**Context / Area:** `scripts/`, `package.json`, `src/routes/layout.css`, `src/lib/components/**`, UI test support
**Release-readiness Impact:** None; this protects presentation architecture without changing the accepted runtime path.
**Evidence Status:** Not applicable
**Primary User Flow:** Not applicable; this Task creates an engineering guardrail and changes no user-visible behavior.
**Story Evidence:** A repeatable inventory and executable check make the accepted Tailwind/shadcn/Atomic ownership boundary observable.
**Release Evidence:** Not applicable; provider, auth, queue, storage, worker, and deployment paths are unchanged.
**Remaining Release Gap:** None introduced; existing full-recording and cloud/production gaps remain unchanged.
**Release-risk Review:** Not required; no release axis changes.
**Real-path Evidence:** Not applicable.
**Fake/local-only Remainder:** None introduced.
**Substitution Used:** None.
**Real-path Owner:** Not applicable.
**Product Surface Evidence:** Not applicable; the Task adds validation infrastructure only.

**Goal:**
Make UI styling debt measurable and prevent new hidden global component overrides while the migration proceeds.

**Scope:**

- Add a checked-in UI-style boundary validator and package command.
- Detect product component selectors in global CSS, product-layer `!important`, raw colors outside the token source, inline styles, dynamically interpolated Tailwind fragments, deprecated token aliases, and CSS-class browser locators.
- Record the verified starting inventory and a temporary, explicit non-growth budget for existing debt.
- Give every baseline exception a removal owner in T010-T015; do not silently allow new violations.

**Non-goals:**

- Migrating tokens or components.
- Changing rendered UI.
- Adding a new lint/design-system dependency when a small repository-owned check is sufficient.

**Dependencies:**

- Accepted UI styling direction in `docs/ARCHITECTURE_DIRECTION.md`.
- Existing ADR-017 shadcn-svelte ownership boundary.

**Implementation Notes:**

- The verified baseline contains 30 global selector rules representing 28 distinct `campaign-*` class names, 44 component-layer `!important` declarations, 26 compatibility aliases, two dynamic class fragments, and five CSS-class browser locators.
- The temporary debt budget must shrink as later Tasks complete and reach zero for prohibited product-layer patterns in T015.
- Keep generated shadcn primitive internals out of product-specific restrictions unless the rule is intentionally architecture-wide.

**Validation:**

- Red/green tests for every checker rule and for allowed token/base/accessibility cases.
- Run the checker against the repository and an intentional violation fixture.
- `npm run check`, `npm run lint`, `npm run validate:cdlc`, `git diff --check`.

**Definition of Done:**

- The UI-style check passes with a reviewed baseline budget and fails on newly introduced violations.
- Every tolerated baseline violation names T010-T015 as its removal owner.
- No product behavior, product direction, runtime path, or release-readiness claim changes.
- Implementation review, handoff, commit, and context cleanup complete before T010 begins.

**Risks / Assumptions:**

- Over-broad regex rules can create noise; fixtures must distinguish generated shadcn patterns, legitimate global accessibility rules, and prohibited product styles.

**Completion Evidence (2026-07-17):**

- TDD red: `node --test scripts/ui-style-boundary.spec.mjs` first failed because the checker module did not exist; expanded review-driven tests then failed for UI helper files, component-test locators, markerless deprecated aliases, and non-UI raw-color filtering.
- TDD green/refactor: eight focused tests pass for prohibited and allowed patterns; `npm run check:ui-styles` passes with 107 exactly matched, owner-mapped debt findings and fails on intentional new or stale debt fixtures.
- Full validation passed through `npm run validate`: typecheck, formatting/ESLint, UI-style checker and tests, import boundaries, skill/CDLC validation, 197 unit tests with coverage thresholds, 242 integration tests with two gated skips, and production build. No E2E or provider execution was required or run.
- Implementation/validation review first found four guardrail bypass/integration gaps; all were closed test-first, and the second pass found no unresolved Critical, High, Medium, or Low finding. Product behavior and rendered UI did not change, so new product-surface evidence was not applicable.
- Commit: `038e8aa` (`chore(ui): guard styling architecture debt`).

### US022-T010 - Normalize Tailwind Design Tokens And Semantic Utilities

**Implementation Status:** Complete
**Linked User Story:** US-022 post-completion technical follow-up
**Acceptance Criteria Covered:** AC2, AC4, AC5
**Primary Skill / Focus:** shadcn-svelte
**Relevant Installed Skills:** shadcn-svelte, svelte-5
**Additional Concerns:** light/dark semantics, contrast, typography rhythm, compatibility migration
**TDD Expectation:** Pragmatic; strict TDD is not applicable to value-preserving token consolidation, but semantic state/component behavior and the token contract require automated regression checks before broad replacement.
**Context / Area:** `src/routes/layout.css`, Tailwind theme mappings, UI primitives and product token consumers
**Release-readiness Impact:** None; this preserves the accepted product surface while reducing token indirection.
**Evidence Status:** Story-proven
**Primary User Flow:** Invited table member views the existing Archive, Chronicle, Evidence, History, and state surfaces in light or dark mode and observes the same semantic hierarchy and readable contrast after token normalization.
**Story Evidence:** Focused rendered and component evidence proves canonical semantic roles still render correctly across themes.
**Release Evidence:** Not applicable; no real provider or operational path changes.
**Remaining Release Gap:** None introduced.
**Release-risk Review:** Not required; only the UI presentation layer changes.
**Real-path Evidence:** Not applicable.
**Fake/local-only Remainder:** None introduced.
**Substitution Used:** Sanitized rendered component/surface fixtures.
**Real-path Owner:** US022-T007 and US-021 retain ownership of actor-driven terminal and real-provider paths; T016 owns final presentation evidence.
**Product Surface Evidence:** Focused sanitized light/dark rendered evidence for the archive foundation, Chronicle folio, semantic statuses, warning/failure contrast, and focus treatment.

**Goal:**
Create one comprehensible Tailwind v4 token API for the Editorial Ledger without compatibility-name drift or repeated magic values.

**Scope:**

- Separate reference values, semantic product roles, and Tailwind `@theme` mappings.
- Preserve required shadcn aliases while removing unused and duplicate compatibility aliases.
- Migrate active `field`, `rune`, `paper`, archive, and state-role consumers to canonical semantic utilities.
- Promote repeated record measure, record leading, kicker/metadata tracking, focus-ring width, and other repeated design decisions into theme tokens or owning component variants.
- Mark any alias that cannot yet be removed as deprecated with an explicit T011-T015 consumer/removal owner.

**Non-goals:**

- Introducing DTCG JSON, Style Dictionary, Figma synchronization, or another token dependency.
- Changing the accepted color direction, typography pairing, responsive behavior, or product state meanings.
- Rewriting component behavior.

**Dependencies:**

- T009 guardrail and verified inventory.
- `docs/DESIGN.md` semantic color, typography, spacing, and shape direction.

**Implementation Notes:**

- Use `@theme` only for values that should generate Tailwind utilities; keep non-utility runtime variables in `:root`/`.dark`.
- Components consume semantic utilities rather than direct `var(...)` expressions or raw colors.
- Genuine one-off grid templates may remain arbitrary values; repeated design values may not.

**Validation:**

- UI-style guardrail and token-contract tests.
- Focused component tests for theme/state variants.
- Sanitized light/dark rendered inspection for semantic state and contrast regressions.
- `npm run check`, `npm run lint`, `npm run test:component`, `npm run build`, `git diff --check`.

**Definition of Done:**

- Canonical tokens are named by role and exposed as Tailwind utilities where appropriate.
- Raw colors remain confined to the token source.
- Every remaining compatibility alias has a named removal owner; unused aliases are gone.
- Accepted light/dark hierarchy, contrast, and typography remain visually equivalent or improved without changing design direction.
- Implementation review, handoff, commit, and context cleanup complete before T011 begins.

**Risks / Assumptions:**

- Token alias removal has wide visual blast radius; migrate by role and inspect both themes before deleting aliases.

**Completion Evidence (2026-07-17):**

- Reference colors, semantic Campaign Record roles, required shadcn aliases, and Tailwind `@theme inline` utilities now have separate responsibilities; all 26 deprecated compatibility aliases were removed.
- Active consumers use canonical semantic utilities, while repeated record measure, leading, text size, editorial tracking, document radius, and focus-ring width no longer use arbitrary literals.
- Token-contract red/green coverage prevents raw colors outside `--reference-color-*` declarations. The UI-style guardrail passes with 81 exactly owned findings, reduced from 107.
- `npm run validate`, `npm run test:component` (120/120), focused real-provider-mode first-run E2E (1/1), and `git diff --check` passed. The real-provider-mode E2E configured Voxtral and Mistral Small 4 but did not need to submit audio or incur a provider request.
- Sanitized light/dark desktop/mobile artifacts and the clean implementation/product-surface review are recorded in [US022-T010 Tailwind Token Normalization Evidence](evidence/US022-T010-token-normalization.md).
- The real-provider Playwright startup race found during validation was fixed with schema-readiness tests in `8f92cbe`; the token implementation is committed as `dc9418f`.

### US022-T011 - Move Product Atoms And State Variants To Component Ownership

**Implementation Status:** Complete
**Linked User Story:** US-022 post-completion technical follow-up
**Acceptance Criteria Covered:** AC1, AC2, AC5
**Primary Skill / Focus:** shadcn-svelte / svelte-5
**Relevant Installed Skills:** shadcn-svelte, svelte-5
**Additional Concerns:** static Tailwind detection, accessible semantics, reusable typography, non-color state communication
**TDD Expectation:** Pragmatic; component behavior and semantic variant contracts should be test-first, while utility-only visual relocation may record TDD as not applicable and requires rendered inspection.
**Context / Area:** `src/lib/components/campaign-record/atoms/**`, shared editorial typography/state atoms, related component specs
**Release-readiness Impact:** None.
**Evidence Status:** Complete — [US022-T011 Product Atom Ownership Evidence](evidence/US022-T011-product-atoms.md)
**Primary User Flow:** Invited table member scans campaign/session identity and draft, official, processing, supporting, or blocked state labels without a change in meaning, accessibility, or hierarchy.
**Story Evidence:** Product-atom component tests and rendered variants prove each stable tone/size/typography contract.
**Release Evidence:** Not applicable.
**Remaining Release Gap:** None introduced.
**Release-risk Review:** Not required.
**Real-path Evidence:** Not applicable.
**Fake/local-only Remainder:** None introduced.
**Substitution Used:** Sanitized atom/component fixtures.
**Real-path Owner:** Existing US-022 journey evidence owns user flows; T016 owns final visual regression evidence.
**Product Surface Evidence:** Compact light/dark atom matrix covering status, icon, editorial title, kicker/metadata, and section-title variants.

**Goal:**
Make the smallest reusable product elements own their complete Tailwind presentation and static variant contracts.

**Scope:**

- Migrate `CampaignStatusBadge`, `CampaignIconToken`, editorial title/copy, kicker/metadata label, and document-section title responsibilities from global selectors into app-owned components or variants.
- Replace `campaign-tone-${tone}` construction with complete statically detectable class maps or `tailwind-variants` definitions.
- Preserve non-pill routine state treatment, inline unboxed icons, Newsreader/Public Sans role separation, and text-based state meaning.
- Remove migrated atom selectors and their product-layer `!important` declarations from global CSS as consumers close.

**Non-goals:**

- Using the shadcn Badge pill treatment where it conflicts with `DESIGN.md`.
- Changing state copy or domain state names.
- Reorganizing every component merely to satisfy folder terminology.

**Dependencies:**

- T010 canonical semantic token utilities.

**Implementation Notes:**

- shadcn primitives remain under `$lib/components/ui/**`; product atoms remain outside that directory.
- Expose explicit props for supported variants instead of accepting conflicting presentation from callers.
- Tests should assert accessible/semantic outcomes and representative rendered variants, not generated primitive internals.

**Validation:**

- Focused atom component tests for every tone/size/typography variant.
- Tailwind production build proves every conditional class is statically generated.
- UI-style guardrail, `npm run check`, `npm run lint`, `npm run test:component`, `npm run build`, `git diff --check`.

**Definition of Done:**

- Product atoms contain no dependency on global product selectors.
- Conditional Tailwind variants are complete static strings.
- Atom semantics remain understandable without color and remain accessible in light/dark themes.
- T009 debt budget is reduced for every migrated selector/declaration.
- Implementation review, handoff, commit, and context cleanup complete before T012 begins.

**Risks / Assumptions:**

- Caller-provided classes can reintroduce conflicts; constrain or merge class overrides intentionally with `cn`/`tailwind-merge` behavior.

**Completion Evidence (2026-07-17):**

- App-owned static variants now own Campaign Record status, icon, state-surface, editorial title/copy, kicker, metadata, and document-section title presentation. `CampaignStatusBadge` and `CampaignIconToken` no longer construct runtime Tailwind fragments or depend on global product selectors.
- All 13 T011-owned global selectors, 20 product-layer `!important` declarations, and two dynamic class fragments were removed. The exact styling-debt budget fell from 81 to 46 findings, with zero dynamic fragments.
- Test-first contracts passed for all five tones, three icon sizes, typography roles, state surfaces, and caller-class conflict merging. Browser component contracts confirm text-led unboxed status/icon treatment and the Newsreader/Public Sans role split in light and dark themes.
- `npm run validate`, `npm run test:component` (122/122), focused atom unit tests (15/15), focused atom component tests (2/2), and `git diff --check` passed. No product behavior or provider path changed, so no actual E2E journey was invoked.
- Sanitized light/dark desktop/mobile artifacts and the clean product-surface review are recorded in [US022-T011 Product Atom Ownership Evidence](evidence/US022-T011-product-atoms.md). Review verdict: Pass with no finding. Implementation commit: `0d253ec`.

### US022-T012 - Consolidate Reusable Product Molecules

**Implementation Status:** Complete
**Linked User Story:** US-022 post-completion technical follow-up
**Acceptance Criteria Covered:** AC1, AC2, AC5
**Primary Skill / Focus:** shadcn-svelte / svelte-5
**Relevant Installed Skills:** shadcn-svelte, svelte-5
**Additional Concerns:** alert semantics, ledger rhythm, field-note accessibility, composition boundaries
**TDD Expectation:** Pragmatic; drive molecule behavior and accessible roles through component tests, with rendered evidence for purely presentational consolidation.
**Context / Area:** `src/lib/components/campaign-record/molecules/**`, app-owned shadcn wrappers, repeated state/ledger/surface compositions
**Release-readiness Impact:** None.
**Evidence Status:** [US022-T012 Product Molecule Ownership Evidence](evidence/US022-T012-product-molecules.md)
**Primary User Flow:** Invited table member encounters status/action messages, ledger rows, field notes, and record surfaces that preserve the accepted hierarchy and safe next action across workspace modes.
**Story Evidence:** Molecule-level tests prove explicit tone, role, action, and layout contracts without relying on global CSS classes.
**Release Evidence:** Not applicable.
**Remaining Release Gap:** None introduced.
**Release-risk Review:** Not required.
**Real-path Evidence:** Not applicable.
**Fake/local-only Remainder:** None introduced.
**Substitution Used:** Sanitized component fixtures.
**Real-path Owner:** Existing story evidence owns behavior; T016 owns final visual regression evidence.
**Product Surface Evidence:** Focused molecule matrix for status alerts, ledger rows, field notes, record surfaces, and action-adjacent summaries.

**Goal:**
Replace repeated global presentation classes with stable product molecules that compose shadcn primitives and product atoms.

**Scope:**

- Add or consolidate product-owned `CampaignAlert`, ledger-row, field-note, record-surface, and status/action-summary patterns where repeated use justifies a component.
- Move shared `campaign-tone-*` Alert overrides into explicit product variants.
- Reuse shadcn Alert, Button, Input, Tabs, and other primitives where their semantics fit; wrap rather than mutate them with Campaign Record meaning.
- Remove migrated molecule selectors and caller-side duplicate utility combinations.

**Non-goals:**

- Creating components for single-use markup without a stable responsibility.
- Changing product copy, state behavior, forms, commands, or persistence.
- Nesting new cards or reintroducing pill-based routine status.

**Dependencies:**

- T011 product atom variants.

**Implementation Notes:**

- Atomic Design is a composition model: extract only interfaces that remain meaningful outside one call site.
- Prefer component props and slots/snippets over caller class overrides for structural variants.

**Validation:**

- Focused molecule component tests for role, label, action, and state behavior.
- Keyboard/focus/label checks for interactive compositions.
- UI-style guardrail, `npm run check`, `npm run lint`, `npm run test:component`, `npm run build`, `git diff --check`.

**Definition of Done:**

- Shared state, ledger, note, and record-surface patterns have one app-owned implementation each.
- Product molecules consume canonical semantic utilities and atoms without global selector dependencies.
- Existing accessibility and product-state behavior remain intact.
- T009 debt budget shrinks for all migrated selectors and compatibility names.
- Implementation review, handoff, commit, and context cleanup complete before T013 begins.

**Risks / Assumptions:**

- Over-abstraction would obscure page-specific hierarchy; keep single-use compositions local unless a stable pattern is proven.

**Completion Evidence (2026-07-17):**

- App-owned `CampaignAlert`, `CampaignRecordSurface`, `CampaignFieldNote`, `CampaignStatusActionSummary`, and `CampaignLedgerRow` molecules now own the stable product roles while preserving existing copy, actions, and behavior.
- All 13 T012-owned selectors and all 24 remaining product-layer `!important` declarations were removed. The exact styling-debt budget fell from 46 to 9 findings, with zero dynamic class fragments.
- Focused red/green browser component contracts cover alert tone/role, record and note surfaces, publication-summary semantics, and indexed ledger-row labeling. `npm run test:component` passed 124/124.
- `npm run validate` passed typecheck, lint, the exact style guard, runtime-harness tests, dependency boundaries, unit coverage, integration tests, CDLC validation, and the production build. `git diff --check` passed.
- Sanitized light/dark desktop/mobile artifacts and the clean product-surface review are recorded in [US022-T012 Product Molecule Ownership Evidence](evidence/US022-T012-product-molecules.md). Review verdict: Pass with no finding. Implementation commit: `463f05d`.

### US022-T013 - Migrate Common And Archive Organisms And Templates

**Implementation Status:** Complete
**Linked User Story:** US-022 post-completion technical follow-up
**Acceptance Criteria Covered:** AC1, AC2, AC4, AC5
**Primary Skill / Focus:** svelte-5 / shadcn-svelte
**Relevant Installed Skills:** svelte-5, shadcn-svelte
**Additional Concerns:** route composition, first-screen hierarchy, archive ledger, auth/denied presentation regression
**TDD Expectation:** Pragmatic; preserve state and interaction behavior with focused component regressions, while style ownership movement requires rendered evidence rather than strict TDD.
**Context / Area:** common shell/landing/auth/loading components, campaign start/overview/session list/vocabulary components, archive shell, campaign page template and route composition
**Release-readiness Impact:** None.
**Evidence Status:** [US022-T013 Common And Archive Ownership Evidence](evidence/US022-T013-common-archive.md)
**Primary User Flow:** Invited table member enters the authenticated workspace, creates/selects a campaign, scans the session ledger, and reaches the next campaign action with unchanged terminal behavior and a visually stable Editorial Ledger hierarchy.
**Story Evidence:** Component and sanitized rendered evidence prove common/archive composition, mobile reflow, loading/empty/denied states, and route boundaries remain intact.
**Release Evidence:** Not applicable; auth policy and persistence paths are unchanged.
**Remaining Release Gap:** None introduced.
**Release-risk Review:** Not required; browser access-control behavior is not changed, only its presentation ownership.
**Real-path Evidence:** Not applicable.
**Fake/local-only Remainder:** None introduced.
**Substitution Used:** Sanitized archive/identity fixtures for rendered evidence.
**Real-path Owner:** US022-T007 and US-021 retain actor-driven auth/campaign/session path ownership; T016 owns final presentation review.
**Product Surface Evidence:** Sanitized light/dark desktop/mobile archive, first-run, loading, empty, and denied surfaces under the T016 evidence folder or a Task-local precursor folder.

**Goal:**
Make common and archive-level product composition own its Tailwind styling through atoms, molecules, organisms, and templates.

**Scope:**

- Migrate common landing, Better Auth orientation, route loading/message, campaign start, campaign overview, session ledger, vocabulary, archive shell, and campaign page composition away from global product selectors.
- Introduce or clarify archive/page templates only where they own stable layout structure.
- Keep SvelteKit routes responsible for data/query orchestration and template composition rather than reusable presentation markup.
- Preserve compact running head, archive ledger rhythm, first-screen action, responsive reflow, and private-safe denied states.

**Non-goals:**

- Changing Better Auth behavior, membership policy, campaign/session commands, or vocabulary behavior.
- Redesigning the accepted Editorial Ledger surface.
- Migrating session-workspace organisms owned by T014.

**Dependencies:**

- T012 reusable product molecules.

**Implementation Notes:**

- Avoid a mechanical directory-only rename; move code only when responsibility becomes clearer.
- Product organisms may compose `ui/**` primitives but must keep product semantics outside generated primitive source.

**Validation:**

- Focused common/archive component regressions.
- Sanitized light/dark desktop/mobile rendered evidence with no horizontal overflow and preserved first-screen hierarchy.
- UI-style guardrail, `npm run check`, `npm run lint`, `npm run test:component`, `npm run check:boundaries`, `npm run build`, `git diff --check`.

**Definition of Done:**

- Common/archive components and routes have no dependency on migrated global product selectors.
- Routes remain composition-only and product structure follows the accepted Atomic responsibility model.
- Archive/entry/loading/denied rendered evidence shows no Critical or High regression.
- T009 debt budget is reduced for common/archive selectors and aliases.
- Implementation review, handoff, commit, and context cleanup complete before T014A begins.

**Risks / Assumptions:**

- Archive and identity components share tokens with session surfaces; T010 canonical tokens must stay stable while T014A-T014C proceed.

**Completion Evidence (2026-07-17):**

- Common and Campaign Record atoms, molecules, organisms, and templates now have explicit ownership paths. `CampaignPageTemplate` and `CampaignOverviewTemplate` own page composition while SvelteKit routes retain remote query branching and command-refresh orchestration.
- `CampaignArchiveShell` owns its complete static Tailwind presentation, `CampaignStart` composes `CampaignLedgerRow`, and flat ruled route loading/message states replace generic Card treatment.
- All three T013-owned global selectors and two affected presentation-class Playwright locators were removed. The exact styling-debt budget fell from 9 to 4 findings.
- The focused archive component contract passed 3/3 and the full component suite passed 127/127. `npm run validate`, integration tests, the production build, and `git diff --check` passed.
- Twenty sanitized archive, first-run, loading, empty, and denied desktop/mobile light/dark artifacts passed no-overflow checks and a skeptical review with no finding. Evidence: [US022-T013 Common And Archive Ownership](evidence/US022-T013-common-archive.md). Implementation commit: `9514de4`.

### US022-T014A - Migrate The Session Shell And Material-State Organisms

**Implementation Status:** Complete
**Linked User Story:** US-022 post-completion technical follow-up
**Acceptance Criteria Covered:** AC1, AC2, AC4, AC5
**Primary Skill / Focus:** svelte-5 / shadcn-svelte
**Relevant Installed Skills:** svelte-5, shadcn-svelte
**Additional Concerns:** mode separation, rare states, safe destructive controls, mobile action reachability
**TDD Expectation:** Pragmatic; important navigation, state, retry, deletion, denial, and accessibility behavior remains protected by component tests, while ownership-only style relocation requires rendered evidence.
**Context / Area:** session workspace shell/template, session header/material summary, Overview, upload, processing/retry, deletion/unavailable, and denied-state components
**Release-readiness Impact:** None.
**Evidence Status:** Complete — [US022-T014A Session-State Organism Evidence](evidence/US022-T014A-session-state-organisms.md)
**Primary User Flow:** Invited table member opens a session, reads its current material/processing state in Overview, and reaches the same safe upload, retry, deletion, unavailable, or denied action without behavioral change.
**Story Evidence:** Component and sanitized rendered evidence prove the session shell, mode navigation, material summary, state/action proximity, responsive behavior, and rare states survive the styling-ownership migration.
**Release Evidence:** Not applicable; AI, queue, storage, deletion persistence, and access-policy paths are unchanged.
**Remaining Release Gap:** None introduced.
**Release-risk Review:** Not required because release axes are not modified; privacy and access presentation remain validation concerns.
**Real-path Evidence:** Not applicable.
**Fake/local-only Remainder:** None introduced.
**Substitution Used:** Sanitized session/material/state fixtures for presentation evidence.
**Real-path Owner:** US022-T007 owns terminal/reload/denial journeys and US-021 owns the local real-provider path; T016 owns final presentation review.
**Product Surface Evidence:** Sanitized light/dark desktop/mobile session shell, Overview, upload, processing, failure, unavailable, and denied representative surfaces.

**Goal:**
Make the session shell and material-state regions own their visual composition through product components and templates without changing product behavior.

**Scope:**

- Migrate the session header/material summary, workspace shell/template, Overview, upload, processing/retry, deletion, unavailable, and denial presentation away from global product selectors.
- Extract stable shell and material-state organisms where doing so reduces repeated layout and preserves one-mode-at-a-time mobile composition.
- Keep mode navigation, state/action proximity, safe destructive controls, and semantic rare-state treatment.
- Remove caller-side utility conflicts as product component APIs become explicit.

**Non-goals:**

- Changing remote functions, domain/application behavior, processing providers, deletion rules, or access policy.
- Rewriting large stateful components solely to satisfy Atomic folder naming.
- Migrating Chronicle, Evidence, or History content owned by T014B/T014C.
- Adding new visual direction or product scope.

**Dependencies:**

- T013 common/archive ownership and stable shared templates.

**Implementation Notes:**

- Split large components only at stable shell/material-state boundaries; do not combine behavioral refactors with style migration.
- Preserve existing data-slot/ARIA semantics and add deliberate component contracts before removing caller overrides.

**Validation:**

- Focused session component regressions for mode navigation, upload, processing/retry, deletion, unavailable, and denied states.
- Sanitized rendered surface matrix for representative light/dark desktop/mobile shell and material states.
- Privacy-safe text scan and no-overflow checks as supporting evidence.
- UI-style guardrail, `npm run check`, `npm run lint`, `npm run test:component`, `npm run check:boundaries`, `npm run build`, `git diff --check`.

**Definition of Done:**

- Session shell and material-state components have no dependency on migrated global product selectors.
- Existing state behavior and accessible interactions pass focused regressions.
- Representative shell/state rendered evidence has no unresolved Critical or High finding.
- T009 debt budget is reduced for every migrated shell/state selector and token alias.
- Implementation review, handoff, commit, and context cleanup complete before T014B begins.

**Risks / Assumptions:**

- Session shell/state components are large and stateful; stop if style relocation begins changing behavior contracts.

**Completion Evidence:**

- `SessionRecordHeader` and `SessionWorkspaceShell` now own the compact running head, one-mode-at-a-time navigation, and responsive content composition; `SessionWorkspaceTemplate` remains the behavior-preserving controller/template.
- Upload, processing/retry, unavailable/denied, and unpublished-deletion states now live at organism ownership boundaries. The final global product selector was removed, leaving zero global product selectors and an exact three-finding budget consisting only of CSS-class browser locators.
- Focused red/green component contracts passed 3/3 and the full component suite passed 130/130. `npm run validate`, integration tests (242 passed, 2 gated skips), the production build, and `git diff --check` passed without actual E2E or provider execution.
- Twenty sanitized light/dark desktop/mobile artifacts covering upload, processing, retryable failure, deletion, and denied states passed no-overflow/privacy scans and product-surface review with no finding. Evidence: [US022-T014A Session-State Organisms](evidence/US022-T014A-session-state-organisms.md). Implementation commit: `ae9db67`.

### US022-T014B - Migrate The Chronicle Editing And Publication Organisms

**Implementation Status:** Complete
**Linked User Story:** US-022 post-completion technical follow-up
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
**Primary Skill / Focus:** svelte-5 / shadcn-svelte
**Relevant Installed Skills:** svelte-5, shadcn-svelte
**Additional Concerns:** Chronicle readability, editing states, publication trust, mobile action reachability
**TDD Expectation:** Pragmatic; editing, stale-save, publication, correction, disclosure, and accessibility behavior remain protected by component tests, while ownership-only style relocation requires rendered evidence.
**Context / Area:** Chronicle document, campaign-log editor, save/stale states, publication/correction actions, and related session template composition
**Release-readiness Impact:** None.
**Evidence Status:** Complete — [US022-T014B Chronicle Organism Evidence](evidence/US022-T014B-chronicle-organisms.md)
**Primary User Flow:** Invited table member opens Chronicle, reviews and edits the draft, then encounters the same saved, stale, official, or corrected-publication state with actions and durable behavior unchanged.
**Story Evidence:** Component and sanitized rendered evidence prove Chronicle hierarchy, editing feedback, official actions, action placement, and mobile reachability survive the styling-ownership migration.
**Release Evidence:** Not applicable; campaign-log generation, save/publication persistence, and version rules are unchanged.
**Remaining Release Gap:** None introduced.
**Release-risk Review:** Not required; release axes are not modified.
**Real-path Evidence:** Not applicable.
**Fake/local-only Remainder:** None introduced.
**Substitution Used:** Sanitized Chronicle/editing/publication fixtures for presentation evidence.
**Real-path Owner:** US022-T007 owns terminal/reload publication journeys and US-021 owns the real-provider path; T016 owns final presentation review.
**Product Surface Evidence:** Sanitized light/dark desktop/mobile Chronicle draft, editing, stale, official, and corrected-publication representative surfaces.

**Goal:**
Make Chronicle editing and publication regions own their visual composition without changing campaign-log or version behavior.

**Scope:**

- Migrate Chronicle document typography/structure, campaign-log editing, save feedback, stale state, publication, and correction presentation away from global product selectors.
- Extract stable Chronicle/action organisms where their interfaces clarify document and workflow ownership.
- Preserve the continuous numbered folio, comfortable reading measure, deliberate official actions, and safe mobile action placement.
- Remove caller-side utility conflicts as Chronicle component contracts become explicit.

**Non-goals:**

- Changing remote functions, campaign-log schema/generation, edit commands, optimistic concurrency, publication snapshots, or correction rules.
- Migrating transcript Evidence or version History presentation owned by T014C.
- Redesigning the accepted Chronicle or rewriting stateful behavior for folder purity.

**Dependencies:**

- T014A session shell and material-state ownership.

**Implementation Notes:**

- Keep document typography and workflow actions distinct even when they share the Chronicle organism.
- Preserve existing ARIA, form, and save-status semantics before removing global selectors.

**Validation:**

- Focused Chronicle component regressions for editing, save/unsaved/stale, publication, correction, and mobile action behavior.
- Sanitized light/dark desktop/mobile Chronicle rendered evidence.
- Privacy-safe text scan and no-overflow checks as supporting evidence.
- UI-style guardrail, `npm run check`, `npm run lint`, `npm run test:component`, `npm run check:boundaries`, `npm run build`, `git diff --check`.

**Definition of Done:**

- Chronicle/editing/publication components have no dependency on migrated global product selectors.
- Existing editing, stale-save, publication, correction, and accessible interaction behavior passes focused regressions.
- Chronicle rendered evidence has no unresolved Critical or High finding.
- T009 debt budget is reduced for every migrated Chronicle/action selector and token alias.
- Implementation review, handoff, commit, and context cleanup complete before T014C begins.

**Risks / Assumptions:**

- Document layout and workflow state are tightly coupled in current components; extract only stable boundaries and stop if behavior changes.

**Completion Evidence:**

- Draft editing/stale recovery, standard publication, correction drafting, and corrected publication now live at organism ownership boundaries; `SessionWorkspaceTemplate` remains the controller for remote commands, optimistic refreshes, and mode/state orchestration.
- `SessionOfficialChronicle` owns the complete numbered official folio and legacy-body fallback. The exact style budget remains three CSS-class browser locators, with zero global product selectors, product-layer `!important`, or dynamic Tailwind fragments.
- The official Chronicle boundary was test-driven from a missing-component failure to 2/2 green. Focused moved-workspace regressions passed 63/63, focused organism/composition contracts passed 6/6, and the full component suite passed 136/136.
- `npm run validate`, integration tests (242 passed, 2 gated skips), the production build, and `git diff --check` passed. Twenty sanitized light/dark desktop/mobile draft, editing, stale, official, and corrected-publication artifacts passed no-overflow/privacy scans and product-surface review with no finding. Evidence: [US022-T014B Chronicle Organisms](evidence/US022-T014B-chronicle-organisms.md). Implementation commit: `78efbad`.

### US022-T014C - Migrate The Evidence And History Organisms

**Implementation Status:** Complete
**Linked User Story:** US-022 post-completion technical follow-up
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
**Primary Skill / Focus:** svelte-5 / shadcn-svelte
**Relevant Installed Skills:** svelte-5, shadcn-svelte
**Additional Concerns:** supporting-evidence hierarchy, disclosure, version trust, privacy, mobile density
**TDD Expectation:** Pragmatic; transcript disclosure and history interaction behavior remain protected by component tests, while ownership-only style relocation requires rendered evidence.
**Context / Area:** transcript Evidence, source/reference rows, publication/version History, collapsed older versions, and related session template composition
**Release-readiness Impact:** None.
**Evidence Status:** Complete — [US022-T014C Evidence And History Organism Evidence](evidence/US022-T014C-evidence-history-organisms.md)
**Primary User Flow:** Invited table member opens Evidence or History, inspects supporting transcript material or official versions, and receives the same private, progressively disclosed, trustworthy result on desktop and mobile.
**Story Evidence:** Component and sanitized rendered evidence prove supporting hierarchy, disclosure, history grouping, privacy-safe labels, and mobile density survive the styling-ownership migration.
**Release Evidence:** Not applicable; transcript storage, publication snapshots, version persistence, and access policy are unchanged.
**Remaining Release Gap:** None introduced.
**Release-risk Review:** Not required; release axes are not modified.
**Real-path Evidence:** Not applicable.
**Fake/local-only Remainder:** None introduced.
**Substitution Used:** Sanitized transcript/history fixtures for presentation evidence.
**Real-path Owner:** US022-T007 owns Evidence/History reload and denial journeys; US-021 owns the real-provider path; T016 owns final presentation review.
**Product Surface Evidence:** Sanitized light/dark desktop/mobile Evidence disclosure, source rows, current History, and collapsed older-version surfaces.

**Goal:**
Make Evidence and History regions own their visual composition without changing transcript, publication, version, or access behavior.

**Scope:**

- Migrate transcript disclosure, evidence/source rows, History ledger, current-version emphasis, and older-version disclosure away from global product selectors.
- Extract stable Evidence and History organisms where their interfaces clarify supporting-material and version-ledger ownership.
- Preserve Chronicle-first hierarchy, privacy-safe labels, progressive disclosure, flat ledger rhythm, and mobile scanability.
- Remove caller-side utility conflicts as Evidence/History component contracts become explicit.

**Non-goals:**

- Changing transcript content/storage, publication snapshots, version persistence, correction rules, or access policy.
- Reworking Chronicle editing/publication behavior owned by T014B.
- Introducing new disclosure patterns or visual direction.

**Dependencies:**

- T014B Chronicle editing/publication ownership.

**Implementation Notes:**

- Keep Evidence supporting rather than visually promoting it above Chronicle.
- Preserve semantic disclosure controls and accessible version labels before removing global selectors.

**Validation:**

- Focused component regressions for transcript disclosure, source rows, current/older History, and denied/private-safe states.
- Sanitized light/dark desktop/mobile Evidence/History rendered evidence.
- Privacy-safe text scan and no-overflow checks as supporting evidence.
- UI-style guardrail, `npm run check`, `npm run lint`, `npm run test:component`, `npm run check:boundaries`, `npm run build`, `git diff --check`.

**Definition of Done:**

- Evidence/History components have no dependency on migrated global product selectors.
- Existing disclosure, version grouping, privacy, and accessible interaction behavior passes focused regressions.
- Evidence/History rendered evidence has no unresolved Critical or High finding.
- T009 debt budget is reduced for every migrated Evidence/History selector and token alias.
- Implementation review, handoff, commit, and context cleanup complete before T015 begins.

**Risks / Assumptions:**

- Evidence and History are dense and privacy-sensitive; keep fixtures sanitized and stop if presentation relocation exposes internal identifiers or content.

**Completion Evidence:**

- Transcript disclosure/search/correction and official-record version grouping now live at organism ownership boundaries; `SessionWorkspaceTemplate` retains mode, optimistic History, correction entry, and remote-function orchestration.
- The History boundary was test-driven from a missing-organism failure to 2/2 green. Focused moved-component/template regressions passed 68/68, focused History/composition contracts passed 5/5, and the full component suite passed 141/141.
- The exact style budget remains three CSS-class browser locators, with zero global product selectors, product-layer `!important`, deprecated aliases, raw colors, inline styles, or dynamic Tailwind fragments.
- `npm run validate`, integration tests (242 passed, 2 gated skips), the production build, and `git diff --check` passed. Twenty sanitized light/dark desktop/mobile folded/open/search Evidence and current/expanded History artifacts passed no-overflow/privacy scans and product-surface review with no finding. Evidence: [US022-T014C Evidence And History Organisms](evidence/US022-T014C-evidence-history-organisms.md). Implementation commit: `b0c3875`.

### US022-T015 - Remove Global Product CSS And Harden UI Test Contracts

**Implementation Status:** Complete
**Linked User Story:** US-022 post-completion technical follow-up
**Acceptance Criteria Covered:** AC1, AC2, AC4, AC5, AC6
**Primary Skill / Focus:** shadcn-svelte
**Relevant Installed Skills:** shadcn-svelte, svelte-5, playwright-e2e
**Additional Concerns:** zero-debt enforcement, semantic locators, production CSS, regression suite reliability
**TDD Expectation:** Required for final guardrail rules and locator/test-support behavior; CSS deletion itself is a mechanical cleanup after consumers are proven migrated.
**Context / Area:** `src/routes/layout.css`, UI-style guardrail/baseline, component consumers, component/browser test locators, production build output
**Release-readiness Impact:** None; this closes the follow-up's architecture debt without adding a release claim.
**Evidence Status:** Complete — [US022-T015 Zero-Debt UI Contract Evidence](evidence/US022-T015-zero-debt-ui-contract.md)
**Primary User Flow:** Invited table member completes the already-supported archive/session actions through the refactored presentation and reaches the same accepted upload, saved draft, published record, processing/failure, unavailable, or denied terminal state; persisted records and provider/runtime side effects remain unchanged.
**Story Evidence:** The zero-debt checker, component regressions, production CSS inspection, and semantic locator contracts prove the migration is complete.
**Release Evidence:** Not applicable; no provider or runtime capability is changed.
**Remaining Release Gap:** None introduced.
**Release-risk Review:** Not required; the Task touches presentation and test contracts only.
**Real-path Evidence:** Not applicable. If an actual E2E run is required, it must use the explicit gated real-provider lane with cumulative cost accounting; no fake-provider E2E is authorized for this follow-up.
**Fake/local-only Remainder:** None introduced.
**Substitution Used:** Sanitized rendered component/surface harness for product-surface regression without provider execution.
**Real-path Owner:** US-021 and the accepted 2026-07-16 real-provider rerun retain provider/runtime ownership; T016 owns final UI evidence.
**Product Surface Evidence:** Supporting final sanitized surface captures are retained for T016; no private real-provider content is committed.

**Goal:**
Leave global CSS as a token/base/accessibility foundation and make UI tests independent of implementation class names.

**Scope:**

- Delete the global product `@layer components` selectors after all consumers are migrated.
- Delete obsolete compatibility aliases and reduce product-layer `!important` to zero; retain only explicit browser-wide accessibility exceptions.
- Replace browser/test locators that depend on presentation classes with roles, accessible names, `data-slot`, or deliberate test IDs.
- Tighten the T009 guardrail from a migration budget to the final zero-debt contract.
- Inspect emitted production CSS to confirm deleted selectors and aliases are absent.

**Non-goals:**

- Removing the global Tailwind/shadcn/font imports, theme variables, `@theme` mappings, document defaults, or justified accessibility rules.
- Changing rendered design or application behavior.
- Running a fake-provider E2E suite.

**Dependencies:**

- T010-T014C consumers migrated and independently reviewed.

**Implementation Notes:**

- Target outcomes: zero global product-component selectors, zero product-layer `!important`, zero deprecated compatibility aliases, zero raw colors outside tokens, zero CSS-class browser contracts, and zero dynamically interpolated Tailwind fragments.
- Line count is diagnostic, not the architecture rule; the expected deletion is the current roughly 231-line global component block.

**Validation:**

- Red/green guardrail tests for the final zero-debt policy.
- Focused component and test-support regressions for semantic locators.
- Production build and emitted-CSS inspection.
- `npm run check`, `npm run lint`, `npm run test:component`, `npm run check:boundaries`, `npm run build`, `npm run validate:cdlc`, `git diff --check`.
- Any E2E execution requires the gated real-provider lane, explicit caps, metadata-only evidence, and current cumulative spend accounting.

**Definition of Done:**

- The final UI-style guardrail passes with no migration budget.
- `layout.css` contains only the accepted global foundation responsibilities and justified exceptions.
- Browser/test contracts no longer locate product elements by presentation class.
- Production CSS contains no deleted product selectors or deprecated aliases.
- Implementation review, handoff, commit, and context cleanup complete before T016 begins.

**Risks / Assumptions:**

- A selector may be consumed dynamically; production build, static source inspection, component coverage, and rendered evidence must agree before deletion.

**Completion Evidence:**

- The final three presentation-class browser contracts were removed: one obsolete absence assertion was deleted and both editorial font checks now inspect the semantic primary heading.
- The migration baseline was deleted and the guardrail now rejects every analyzer finding directly. Its red/green contract passes 9/9 and `npm run check:ui-styles` reports zero findings.
- `layout.css` has no global product component layer or product-layer `!important`; its only remaining `!important` is the browser-wide reduced-motion override. Fresh client/server production CSS contains none of the retired selectors or compatibility aliases inspected.
- `npm run validate`, 141/141 component tests, production CSS inspection, implementation review, and `git diff --check` passed. No actual E2E or provider request ran. Evidence: [US022-T015 Zero-Debt UI Contract Evidence](evidence/US022-T015-zero-debt-ui-contract.md). Implementation commit: `7bbb387`.

### US022-T016 - Review The Refactored Product Surface And Hand Off

**Implementation Status:** Complete
**Linked User Story:** US-022 post-completion technical follow-up
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5, AC6
**Primary Skill / Focus:** review / handoff-writer
**Relevant Installed Skills:** review, handoff-writer
**Additional Concerns:** final product-surface verdict, Atomic/token conformance, validation summary, release-boundary preservation
**TDD Expectation:** Not applicable; this is a review and handoff Task and must not implement fixes inside the review.
**Context / Area:** T009-T015 diffs/evidence, `docs/DESIGN.md`, `docs/work/M001-US-022/DESIGN.md`, architecture direction, task/state docs
**Release-readiness Impact:** Summarizes the post-completion UI-foundation evidence without changing the accepted local-only M001 boundary.
**Evidence Status:** Complete — [US022-T016 Final UI Styling Foundation Review](evidence/US022-T016-ui-styling-foundation.md)
**Primary User Flow:** Product team inspects the refactored Archive, Overview, Chronicle, Evidence, History, and representative state surfaces and verifies that invited table members receive the same clear, private, responsive terminal UI after styling ownership changes.
**Story Evidence:** Final review maps the accepted Atomic/Tailwind/token constraints and US-022 AC1-AC6 regressions to component validation and durable rendered artifacts.
**Release Evidence:** Existing US022-T007/T008 and US-021 evidence remains the release path; this Task proves no provider/runtime claim and records that boundary explicitly.
**Remaining Release Gap:** No new gap. Full-recording and cloud/production gaps remain exactly as recorded in `docs/STATE.md`.
**Release-risk Review:** Passed with no finding; the review aggregates existing browser presentation, privacy-safe evidence, and release-boundary proof without creating first proof of a product flow.
**Real-path Evidence:** Summarizes existing actor-driven and real-provider evidence; no paid provider call is required unless an actual E2E rerun is separately authorized and cost-accounted.
**Fake/local-only Remainder:** None added by the styling refactor; sanitized presentation fixtures remain privacy-safe evidence, not a release substitute.
**Substitution Used:** Sanitized rendered component/surface fixtures.
**Real-path Owner:** US022-T007/T008 and US-021 remain owners of terminal and real-provider evidence.
**Product Surface Evidence:** Durable sanitized light/dark desktop/mobile artifacts under `docs/work/M001-US-022/evidence/US022-T016-ui-styling-foundation/`, covering Archive, Overview, Chronicle, Evidence, History, and representative success/warning/failure/denied states.

**Goal:**
Prove that the architecture cleanup preserved the accepted Editorial Ledger product surface and record the repository as ready for the next scoped outcome.

**Scope:**

- Review T009-T015 implementation and validation evidence against architecture direction, ADR-017, `docs/DESIGN.md`, and the US-022 story design.
- Audit Atomic responsibility boundaries, token semantics, product component ownership, global CSS responsibilities, semantic test locators, accessibility, responsive behavior, and privacy-safe evidence.
- Record the final product-surface verdict and every unresolved finding by severity and owner.
- Update task, milestone, and canonical state/handoff records; document runtime and commit status.

**Non-goals:**

- Fixing review findings inside this Task.
- Re-running AI processing merely to prove CSS ownership.
- Expanding M001, reopening the accepted local-only claim, or asserting beta/cloud/production readiness.

**Dependencies:**

- T015 zero-debt guardrail and validation complete.

**Implementation Notes:**

- Unresolved Critical or High product-surface or architecture findings block completion.
- A styling metric pass does not replace rendered comparison; rendered evidence does not replace the review verdict.

**Validation:**

- `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:component`, `npm run build`, `npm run validate:cdlc`, UI-style guardrail, `git diff --check`.
- Review durable light/dark desktop/mobile artifacts against global/story design.
- Confirm no private audio, transcript, campaign-log content, private URL, provider payload, prompt, or secret appears in evidence.
- Do not run fake-provider E2E. Any actual E2E execution uses the gated real-provider lane with explicit caps and metadata-only evidence.

**Definition of Done:**

- Final implementation/validation/product-surface review verdict is recorded with no unresolved Critical or High finding.
- Global CSS and component ownership targets are traceable to executable validation.
- Task/milestone/state docs record completion, remaining release gaps, commit status, and runtime cleanup.
- M001 remains complete for the same local-only boundary; the follow-up creates no broader readiness claim.

**Risks / Assumptions:**

- If rendered output changes materially, route to `product-direction` rather than accepting architecture cleanup as visual redesign authority.

**Completion Evidence:**

- The final review mapped T009-T015 against ADR-017, architecture direction, global/story design, AC1-AC6, and the retained actor-driven/release evidence. Atomic responsibilities, token layers, global CSS, static variants, semantic locators, accessibility, responsiveness, and privacy all passed with no finding.
- Thirty-six unchanged, sanitized light/dark desktop/mobile artifacts index Archive, Overview processing, Chronicle draft, Evidence, History, official success, stale conflict, processing failure, and denied/unavailable states under the T016 evidence folder. Evidence commit: `114aa69`.
- Fresh validation remained green: `npm run validate`, 141/141 component tests, the 9/9 zero-debt guardrail, emitted client/server CSS inspection, final CDLC validation, and `git diff --check`. No actual E2E or provider request ran for T015/T016.
- Runtime handoff verified HTTP 200 at `http://100.96.7.111:56003`; app and worker containers are running and Postgres is healthy. T016 did not restart or mutate the stack.
- Final verdict: Pass with no unresolved Critical, High, Medium, or Low finding. The local-only M001 boundary and its full-recording/cloud/production gaps remain unchanged. Evidence: [US022-T016 Final UI Styling Foundation Review](evidence/US022-T016-ui-styling-foundation.md).
