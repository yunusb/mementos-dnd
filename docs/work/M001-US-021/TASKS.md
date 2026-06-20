# Tasks - US-021 Prove Local MVP Product Readiness

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-021 - Prove Local MVP Product Readiness](../../product/milestones/M001/user-stories/US-021-prove-local-mvp-product-readiness.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design: [US-021 Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-018](../../decisions/ADR-018-adopt-container-first-local-real-provider-path.md), [ADR-019](../../decisions/ADR-019-adopt-better-auth-for-m001-identity.md), [ADR-020](../../decisions/ADR-020-defer-cloud-deployment-until-after-local-mvp-readiness.md)

## Acceptance Criteria Map

- `AC1`: Critical local browser journey works through the accepted local stack, including a fresh-stack create/select campaign and create-session path, without static/demo UI readiness claims or URL editing.
- `AC2`: Every fake, seeded, mocked, sanitized, or local-only substitution used in readiness evidence has a named real product path and owner.
- `AC3`: Durable desktop/mobile rendered evidence proves product-surface hierarchy, access state, material state, primary action, state coverage, readability, and no private-content leakage; final product-surface review must compare that evidence against `docs/DESIGN.md` and this story design before M001 completion.
- `AC4`: A longer approved real-provider fixture or accepted representative substitute validates transcript, diarization, reconstruction, and `campaign_log.v1` usefulness beyond the 30-second US-020 smoke path.
- `AC5`: Non-member and unauthenticated browser paths deny or hide private materials without leakage.
- `AC6`: Final M001 completion evidence includes default validation, critical Playwright journeys, durable screenshots, a final product-surface review verdict, redacted real-provider/local-stack evidence, remaining gaps, and explicit cloud deferral.

## Review Status

- Task breakdown drafted on 2026-06-20.
- Original task breakdown reviewed on 2026-06-20.
- Original task breakdown verdict: pass.
- Task breakdown revised on 2026-06-20 after local stack inspection found no empty-stack campaign/session start path.
- US021-T004 implementation evidence recorded on 2026-06-20.
- Runtime/E2E simplification accepted and implemented on 2026-06-20 as `US021-T004B`: two local stack lanes (`dev`, `compose`) with fake/Mistral provider options, dynamic-port Playwright startup, feature-flow E2E spec organization, and a repo Playwright E2E skill.
- US021-T005A final product-surface review completed on 2026-06-20 with a pass-with-follow-ups verdict and no Critical/High blockers.
- US021-T006 final evidence completed on 2026-06-20. M001 local MVP readiness is recorded as complete for the accepted local target, with full-recording, cloud, and production readiness explicitly unclaimed/deferred.

## Task Overview

| ID          | Task                                                        | Primary Skill / Focus                       | Implementation Status | Depends On                          | Validation                                                                          |
| ----------- | ----------------------------------------------------------- | ------------------------------------------- | --------------------- | ----------------------------------- | ----------------------------------------------------------------------------------- |
| US021-T001  | Define the local MVP readiness contract and fixture gate    | Validation and privacy focus                | Complete              | US-021, DESIGN, ADR-020             | Contract review, no-content scan, cost/redaction gate                               |
| US021-T002  | Run local product-surface and browser-flow audit            | browser / review focus                      | Complete              | US021-T001                          | Local app run, Playwright/browser screenshots, blocker list                         |
| US021-T003  | Repair critical product-surface blockers found by the audit | svelte-5 / shadcn-svelte                    | Complete              | US021-T002                          | Component/browser validation and desktop/mobile evidence                            |
| US021-T004A | Implement local campaign and session start flow             | tdd / sveltekit / svelte-5                  | Complete              | US021-T003                          | Empty-stack campaign/session creation, upload reachability, desktop/mobile evidence |
| US021-T004  | Harden critical Playwright journeys and screenshot evidence | sveltekit / browser validation focus        | Complete              | US021-T002, US021-T003, US021-T004A | Critical journeys, access paths, durable artifacts                                  |
| US021-T004B | Simplify local stack and E2E runtime modes                  | architecture / Playwright E2E harness focus | Complete              | US021-T004                          | Stack commands, dynamic-port E2E harness, feature-flow spec organization            |
| US021-T005  | Execute longer-fixture local real-provider quality gate     | Backend integration validation focus        | Complete              | US021-T001, US021-T004              | Gated real-provider run, redacted quality/cost evidence                             |
| US021-T005A | Run final product-surface review against design direction   | review / product-surface gate               | Complete              | US021-T004, US021-T005              | DESIGN.md review, screenshot matrix, blocker verdict                                |
| US021-T006  | Record final M001 MVP readiness evidence and remaining gaps | review / handoff-writer                     | Complete              | US021-T004, US021-T005, US021-T005A | Full validation summary, substitution ledger, cloud deferral                        |

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

Each implementation Task should finish with implementation review, task/state documentation updates, a commit, and cleanup of any required local runtime before advancing `docs/STATE.md` to the next Task.

US-021 must not add Hetzner, Cloudflare, TLS, production backups, cloud object storage, cloud queues, or production operations. Cloud deployment remains deferred until M003 or later.

## Task Breakdown Review (2026-06-20)

**Verdict:** Pass.

**Revision note:** This review covered the original US-021 task set before `US021-T004A` was added. The 2026-06-20 revision preserves the original gates but inserts the missing local campaign/session start-flow task before Playwright hardening.

**Scope reviewed:** US-021 acceptance-criteria traceability, story design, ADR-020 cloud deferral, release-evidence contract coverage, product-surface evidence requirements, fixture/privacy/cost gating, Playwright/browser validation, substitution ownership, and final M001 completion boundaries.

**Findings:** No blocking findings.

**Traceability:**

- `AC1` is covered by local audit in `US021-T002`, targeted repair in `US021-T003`, empty-stack start-flow implementation in `US021-T004A`, repeatable browser journeys in `US021-T004`, and final evidence in `US021-T006`.
- `AC2` is covered by substitution rules in `US021-T001`, start-flow substitution closure in `US021-T004A`, seeded/sanitized data ownership in `US021-T004`, provider-substitute handling in `US021-T005`, and final ledger aggregation in `US021-T006`.
- `AC3` is covered by design constraints in `DESIGN.md`, baseline evidence in `US021-T002`, repaired surface evidence in `US021-T003`, first-run surface evidence in `US021-T004A`, screenshot artifacts in `US021-T004`, final product-surface review in `US021-T005A`, and final evidence in `US021-T006`.
- `AC4` is covered by fixture/cost/redaction gating in `US021-T001`, provider-quality execution in `US021-T005`, and final claim wording in `US021-T006`.
- `AC5` is covered by browser audit in `US021-T002`, access-state repairs in `US021-T003`, start-flow membership/access checks in `US021-T004A`, repeatable Playwright paths in `US021-T004`, and final privacy evidence in `US021-T006`.
- `AC6` is covered by every Task, explicitly gated by `US021-T005A` for product-surface quality, and summarized in `US021-T006`.

**Release-readiness review:**

- The Task set keeps M001 open and treats US-020 as bounded real-provider evidence, not final MVP completion.
- Product-surface evidence is explicit and durable under `docs/work/M001-US-021/evidence/`.
- The longer-fixture/provider-quality gate is not hidden in final evidence; it has a dedicated Task and must be cost-capped and redacted.
- Cloud deployment, TLS, production backups, cloud storage, and cloud queues remain deferred until M003 or later.

**Residual risks / assumptions:**

- `US021-T003` is intentionally bounded by the audit. If `US021-T002` finds broad domain, persistence, provider, architecture, or more than three independent implementation tracks, pause and re-break down instead of using T003 as a catch-all.
- `US021-T005` cannot run until `US021-T001` accepts the fixture scope, handling rules, and cost cap.
- Passing this Task breakdown review does not prove M001 readiness; it only makes the plan safe to start.

## Release Evidence Ledger

| Capability                          | Story Evidence                                                                                               | Release Evidence                                                                                                                                      | Status         | Remaining Gap                                                                                              | Owner Task  |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------- | ----------- |
| Local MVP readiness contract        | US-021 acceptance criteria mapped to concrete gates                                                          | Fixture, cost, redaction, substitution, screenshot, and validation contract for local MVP completion                                                  | Release-proven | Closed for accepted local MVP readiness; broader production/cloud quality remains outside this claim       | US021-T001  |
| Product-surface truth               | Browser audit shows current app behavior and blockers                                                        | Durable baseline screenshots and blocker list over the local app, using sanitized/redacted materials                                                  | Release-proven | Critical blockers were repaired by US021-T003; Medium follow-ups remain non-blocking                       | US021-T002  |
| Product-surface repair              | Critical user-facing blockers are fixed or explicitly split                                                  | Desktop/mobile rendered evidence for repaired surfaces under `docs/work/M001-US-021/evidence/`                                                        | Release-proven | No Critical/High blocker remains after US021-T005A                                                         | US021-T003  |
| Local start flow                    | Fresh local stack can create/select a campaign, create a session, and reach upload through normal navigation | Persisted local Campaign Record and Membership path creates creator membership/session without seeded campaign/session prerequisites                  | Release-proven | Closed for accepted local MVP readiness                                                                    | US021-T004A |
| Critical browser journeys           | Playwright proves local member, non-member, unauthenticated, and direct-link journeys                        | Repeatable browser validation plus durable screenshot/rendered-screen artifacts and evidence matrix                                                   | Release-proven | Fast default E2E still uses fake-local auth; real Better Auth is proven in gated/local real-provider paths | US021-T004  |
| Local stack and E2E harness clarity | Developers can choose local dev or local build lanes with fake/Mistral provider options                      | Dynamic-port Playwright startup prevents routine local E2E port clashes and feature-flow specs make coverage easier to review                         | Release-proven | Further Better Auth E2E helper ergonomics remain optional follow-up work                                   | US021-T004B |
| Longer-fixture provider quality     | Approved longer fixture or representative substitute produces useful transcript/log evidence                 | Local real-provider path exercises Mistral/Voxtral, chunking/reconstruction, `campaign_log.v1`, usage/cost records, and redaction beyond 30 seconds   | Release-proven | Full-recording quality remains explicitly unclaimed                                                        | US021-T005  |
| Final product-surface review        | Rendered M001 surfaces are judged against `docs/DESIGN.md` and US-021 design                                 | Review verdict passes with follow-ups and no Critical/High blockers                                                                                   | Release-proven | Medium product-surface follow-ups remain non-blocking                                                      | US021-T005A |
| Final M001 completion evidence      | AC1-AC6 are mapped to recorded evidence                                                                      | Final readiness record aggregates earlier proof, default validation, substitutions, final product-surface verdict, remaining gaps, and cloud deferral | Release-proven | Local MVP complete; full-recording, cloud, and production readiness remain unclaimed/deferred              | US021-T006  |

## Tasks

### US021-T001 - Define The Local MVP Readiness Contract And Fixture Gate

**Implementation Status:** Complete
**Linked User Story:** US-021
**Acceptance Criteria Covered:** AC2, AC4, AC6
**Primary Skill / Focus:** Validation and privacy focus
**Relevant Installed Skills:** review, handoff-writer
**Additional Concerns:** private fixture handling, cost cap, redaction, validation substitution ledger, no-content evidence
**Context / Area:** `docs/work/M001-US-021/**`, `docs/STATE.md`, existing validation scripts if needed
**Release-readiness Impact:** Tracks and defines the remaining local MVP readiness gap.
**Evidence Status:** Release-advanced
**Story Evidence:** Defines pass/fail gates for US-021 before execution.
**Release Evidence:** Establishes the local MVP readiness contract, including fixture scope, cost cap, redaction policy, accepted substitutions, screenshot artifact paths, and final evidence requirements.
**Remaining Release Gap:** Local MVP readiness remains unproven until US021-T002 through US021-T006 pass.
**Real-path Evidence:** Names the intended real path: local app/worker/Postgres/private-storage stack, Better Auth path where applicable, Mistral Voxtral/Mistral Small 4 gates, Playwright browser journeys, and durable redacted screenshots.
**Fake/local-only Remainder:** No local MVP readiness execution happens in this Task.
**Substitution Used:** Contract may allow sanitized/seeded state fixtures and an approved representative audio substitute.
**Real-path Owner:** US021-T004A owns the empty-stack start flow; US021-T004 owns repeatable browser journey proof; US021-T005 owns longer-fixture or representative real-provider proof; US021-T006 owns final evidence aggregation.
**Product Surface Evidence:** Defines the required evidence matrix and artifact paths; actual screenshots are owned by US021-T002 through US021-T004A and US021-T004.
**Release-risk Review:** Required in implementation review because the Task defines provider, auth, storage, browser-access, cost, privacy, and product-surface evidence gates.

**Goal:**
Create the concrete US-021 readiness contract before running private fixtures, paid providers, or broad screenshot capture.

**Scope:**

- Define the critical local MVP browser journeys that must pass before M001 completion.
- Define the exact longer fixture or approved representative substitute for the provider-quality gate.
- Define cost caps, duration limits, retry limits, provider gates, and cleanup rules.
- Define redaction and no-content rules for screenshots, logs, provider outputs, and committed evidence.
- Define which seeded/sanitized state fixtures are allowed and the real path each stands in for.
- Define final M001 completion wording: local MVP only, cloud deferred.

**Non-goals:**

- Running provider calls.
- Fixing UI.
- Adding cloud deployment or cloud adapters.

**Validation:**

- Manual review of the readiness contract against US-021 AC1-AC6.
- No-content scan against committed evidence files for raw transcript, campaign-log content, provider payloads, prompts, private URLs, and secrets.
- `git diff --check`.

**Definition of Done:**

- US-021 readiness contract exists and is linked from this task doc.
- Fixture/cost/redaction gates are clear enough for US021-T005 to execute without improvising.
- Evidence matrix is clear enough for US021-T002 through US021-T004.
- No private campaign content or secrets are committed.

**Implementation Evidence (2026-06-20):**

- Added [LOCAL_MVP_READINESS_CONTRACT.md](LOCAL_MVP_READINESS_CONTRACT.md).
- Defined the M001 local MVP claim boundary and repeated that cloud deployment, production operations, and full six-hour quality remain out of scope unless separately proven.
- Defined a no-dead-artifacts rule: no committed tests, scripts, fixtures, or helper files unless they are directly used by an existing validation command, focused task command, browser evidence path, gated real-provider check, or final evidence aggregation.
- Defined critical browser journeys, expected evidence paths, browser/product-surface fixture rules, real-provider fixture rules, cost cap, duration cap, retry limit, redaction rules, stop conditions, and final completion wording.
- Selected the default US021-T005 real-provider gate as the first 120 seconds of the user-provided private recording, selected by timestamp rather than content, stored only in an ignored local runtime path, capped at 3 cumulative processed minutes and EUR 2.00 unless the user explicitly raises the cap.
- Recorded that an owned/generated representative substitute may be proposed only if the private fixture is unavailable or unsafe; it cannot silently replace the private fixture or support a full-recording claim.
- No production code, tests, validation scripts, provider calls, private fixture downloads, screenshot capture, or local runtime execution were added or run in this Task.
- TDD not applicable: this Task creates a validation/privacy contract only and does not change executable behavior.
- Implementation review: pass. The contract is specific enough for US021-T002 through US021-T005 and keeps dead artifacts, private content, paid providers, and cloud work out of scope.
- Validation:
  - No private URL / credential scan on `docs/work/M001-US-021/**`: passed.
  - `npm run validate:cdlc`: passed.
  - `npm run validate:skills`: passed.
  - `git diff --check`: passed.

### US021-T002 - Run Local Product-Surface And Browser-Flow Audit

**Implementation Status:** Complete
**Linked User Story:** US-021
**Acceptance Criteria Covered:** AC1, AC3, AC5
**Primary Skill / Focus:** browser / review focus
**Relevant Installed Skills:** browser, review
**Additional Concerns:** local app run, product-surface audit, desktop/mobile screenshots, access states, no private leakage
**Context / Area:** `src/routes/**`, `docs/work/M001-US-021/evidence/**`, current local validation commands
**Release-readiness Impact:** Advances local MVP product-surface evidence and identifies blockers.
**Evidence Status:** Release-advanced
**Story Evidence:** Browser audit demonstrates which critical M001 flows currently work or fail from the user's perspective.
**Release Evidence:** Produces a durable baseline over the local app with desktop/mobile screenshots or rendered artifacts, plus a blocker list mapped to US-021 AC1, AC3, and AC5.
**Remaining Release Gap:** Product-surface readiness remains blocked until critical findings are fixed or explicitly split/deferred.
**Real-path Evidence:** Local app/browser navigation over the accepted local target or closest available local mode, with any fake/seeded setup named.
**Fake/local-only Remainder:** Provider output and private full-recording quality are not proven by this Task.
**Substitution Used:** Sanitized or seeded campaign/session data may be used to cover private-material states safely.
**Real-path Owner:** US021-T004A owns the start-flow proof; US021-T004 owns repeatable critical browser journey validation; US021-T005 owns provider-quality proof.
**Product Surface Evidence:** Stores baseline desktop/mobile screenshots or rendered-screen artifacts under `docs/work/M001-US-021/evidence/`.
**Release-risk Review:** Required because this Task touches browser-access, privacy, product-surface evidence, fake/seeded data, and local runtime readiness.

**Goal:**
Run the current app and inspect the critical M001 surfaces before deciding which fixes are required.

**Scope:**

- Start the appropriate local app/runtime without cloud providers.
- Exercise campaign workspace, upload, processing, draft transcript, draft campaign log, save, publish, version history, correction, retry/failure, deletion, and denied paths where available.
- Capture desktop and mobile evidence using sanitized/redacted materials.
- Record blockers by acceptance criterion and severity.
- Stop and route back to task breakdown if the audit finds broad missing product behavior, unresolved architecture decisions, or more than three independent implementation tracks.

**Non-goals:**

- Fixing the UI during the audit.
- Running paid provider calls.
- Cloud deployment.

**Validation:**

- Browser screenshots or rendered artifacts exist for inspected critical states.
- Blocker list maps to US-021 acceptance criteria.
- Evidence contains no private content, secrets, prompts, provider payloads, or private URLs.

**Definition of Done:**

- Current product-surface state is known from actual local app inspection.
- Critical blockers are recorded clearly enough for US021-T003 or a revised task breakdown.
- Local servers or preview processes are stopped or documented.

**Implementation Evidence (2026-06-20):**

- Added [US021-T002-product-surface-audit.md](evidence/US021-T002-product-surface-audit.md).
- Captured durable desktop/mobile evidence under `docs/work/M001-US-021/evidence/` for campaign workspace, session workspace, non-member denial, unauthenticated denial, non-member campaign listing, invalid upload, unpublished deletion, and active-processing deletion states.
- Used one-off Playwright automation from the shell because the Browser plugin control surface was unavailable in this session. No reusable audit script, test file, fixture file, private audio, or provider helper was committed.
- Used seeded/sanitized local data and local test personas. These substitutions prove product-surface and access-state behavior only; they do not prove provider quality.
- Playwright checks reported no horizontal overflow for the captured states.
- Privacy/access observation: non-member and unauthenticated direct-link states did not expose private transcript or campaign-log content in the captured screenshots.
- Product-surface review verdict: pass with follow-ups. The audit is sufficient to continue, but M001 remains open because the current UI is not product-ready.
- Blockers owned by US021-T003:
  - session workspace is too operational and form-heavy to present the campaign record as the primary product object;
  - mobile session view is non-overflowing but too long and lacks progressive disclosure;
  - campaign identity and access-state clarity are too generic/sparse.
- TDD not applicable: this Task produced review/evidence only and did not change executable behavior.
- Review finding: no more than three independent implementation tracks were found, so the existing US021-T003 repair Task remains the correct next implementation path.

### US021-T003 - Repair Critical Product-Surface Blockers Found By The Audit

**Implementation Status:** Complete
**Linked User Story:** US-021
**Acceptance Criteria Covered:** AC1, AC3, AC5
**Primary Skill / Focus:** svelte-5 / shadcn-svelte
**Relevant Installed Skills:** svelte-5, sveltekit, shadcn-svelte, tdd
**Additional Concerns:** responsive layout, accessibility, state clarity, privacy-safe UI, no nested cards, screenshot evidence
**Context / Area:** `src/routes/**`, `src/lib/components/**`, product presentation modules identified by US021-T002
**Release-readiness Impact:** Advances local MVP product-surface readiness by fixing critical blockers only.
**Evidence Status:** Release-advanced
**Story Evidence:** Critical UI/state blockers from US021-T002 are fixed or split into narrower follow-up Tasks before M001 completion.
**Release Evidence:** Repaired surfaces are validated in local browser/component checks with durable desktop/mobile evidence mapped to `DESIGN.md` and US-021 design.
**Remaining Release Gap:** Local MVP readiness remains incomplete until browser journeys and final evidence pass.
**Real-path Evidence:** Local app browser validation over repaired routes/states.
**Fake/local-only Remainder:** Longer-fixture real-provider quality remains owned by US021-T005.
**Substitution Used:** Sanitized/seeded state data may be used for UI states that would otherwise expose private content.
**Real-path Owner:** US021-T004A proves the start flow; US021-T004 proves repeatable browser journeys; US021-T006 records final substitution ownership.
**Product Surface Evidence:** Must update or add desktop/mobile evidence under `docs/work/M001-US-021/evidence/` for every repaired critical surface.
**Release-risk Review:** Required if implementation touches more than presentation/state rendering or exposes new access-control behavior.

**Goal:**
Fix only the critical product-surface blockers that prevent M001 from being credible as a local MVP.

**Scope:**

- Improve hierarchy, state labels, primary actions, long-text readability, responsive behavior, and access/denied states identified by US021-T002.
- Preserve the accepted visual register from `docs/DESIGN.md`.
- Keep campaign log primary and transcript/raw audio/processing details supporting.
- Add focused component or browser tests for important state/access behavior when practical.
- Stop and re-breakdown if findings require broad domain, persistence, provider, or architecture changes.

**Non-goals:**

- Cosmetic restyling outside critical MVP readiness.
- New product scope such as public sharing, private DM notes, fine permissions, or published-record deletion.
- Cloud deployment work.

**Validation:**

- Focused component/browser tests for fixed behavior where applicable.
- `npm run check`, `npm run lint`, relevant Playwright/browser validation.
- Updated durable screenshot evidence for repaired surfaces.

**Definition of Done:**

- Critical product-surface blockers from US021-T002 are closed or explicitly split.
- Desktop/mobile evidence shows no incoherent overlap and acceptable state hierarchy.
- No private campaign material leaks through UI or committed artifacts.

**Implementation Evidence (2026-06-20):**

- Added [US021-T003-product-surface-repair.md](evidence/US021-T003-product-surface-repair.md).
- Changed presentation-layer files only:
  - `src/lib/components/campaign-record/display-labels.ts`;
  - `src/lib/components/campaign-record/session-list.svelte`;
  - `src/lib/components/campaign-record/session-materials.svelte`;
  - `src/lib/components/campaign-record/session-unavailable-state.svelte`;
  - focused component specs for session list and session materials.
- Improved campaign workspace first-screen identity by showing concrete campaign identity and state counts for visible sessions, official records, and active processing.
- Improved session workspace first-screen hierarchy by showing campaign identity, member context, current record state, supporting material state, and primary action before processing/upload/publication/transcript controls.
- Improved denied direct-link state copy while keeping private materials concealed.
- Captured repaired desktop/mobile evidence under `docs/work/M001-US-021/evidence/` for campaign workspace, session workspace, and non-member direct-link denial.
- Screenshot capture used one-off Playwright automation from the shell. No reusable screenshot script, private fixture, provider helper, or dead test harness was committed.
- TDD not applicable as strict red-green-refactor: this was a presentation hierarchy repair, not framework-free domain/application behavior. Existing component tests were updated to protect the new visible behavior.
- Product-surface review verdict: pass with follow-ups. The worst T002 blockers are repaired enough to proceed, but the lower session workspace remains a long editor/control surface and is not a final product-excellence claim.
- Validation:
  - `npx vitest --project component --run src/lib/components/campaign-record/session-list.svelte.spec.ts src/lib/components/campaign-record/session-materials.svelte.spec.ts`: passed.
  - `npm run check`: passed.
  - `npm run lint`: passed.
  - `npm run test:component`: passed.
  - `npm run test:e2e:local`: passed with the real-provider E2E skipped by its default gate.
  - `npm run check:boundaries`: passed.
  - T003 screenshot overflow check: passed for repaired desktop/mobile campaign workspace, desktop/mobile session workspace, and desktop non-member denial.

### US021-T004A - Implement Local Campaign And Session Start Flow

**Implementation Status:** Complete
**Linked User Story:** US-021
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC5, AC6
**Primary Skill / Focus:** tdd / sveltekit / svelte-5
**Relevant Installed Skills:** tdd, sveltekit, svelte-5, shadcn-svelte, browser
**Additional Concerns:** local persisted start path, creator membership, access control, migration checks if schema changes, responsive first-run UI, privacy-safe screenshots
**Context / Area:** `Campaign Record`, `Membership and Access`, `src/lib/modules/**/core`, `src/lib/modules/**/adapters/drivers/remote`, `src/lib/server/modules/**`, `src/routes/**`, `docs/work/M001-US-021/evidence/**`
**Release-readiness Impact:** Proves the local start path needed before seeded state fixtures can support the remaining browser evidence.
**Evidence Status:** Release-advanced
**Story Evidence:** An authenticated local table member can create or select a campaign, create a session, and reach audio upload through normal navigation from a fresh local stack.
**Release Evidence:** Local SvelteKit/Node runtime plus Postgres-backed persistence and membership access path create durable campaign/session records without seeded campaign/session prerequisites.
**Remaining Release Gap:** Repeatable end-to-end browser journey evidence remains owned by US021-T004; provider quality remains owned by US021-T005; final readiness remains owned by US021-T006.
**Real-path Evidence:** Local app and Postgres path using normal browser navigation, remote drivers, server wiring, and persisted Campaign Record/Membership data; no paid providers required.
**Fake/local-only Remainder:** Default processing providers remain fake/local until the gated real-provider task; cloud deployment remains deferred.
**Substitution Used:** None for the start-flow happy path. Seeded/sanitized data may still be used for non-happy-path state coverage only.
**Real-path Owner:** US021-T004A owns the local start flow; US021-T004 owns repeatable Playwright evidence using that flow; US021-T006 owns final claim wording.
**Product Surface Evidence:** Add desktop and mobile rendered evidence for first-run campaign creation/selection, empty campaign/session states, created session state, and upload-ready state under `docs/work/M001-US-021/evidence/`.
**Release-risk Review:** Required because this Task touches auth/membership, durable persistence, remote drivers, browser-access behavior, and product-surface evidence. Split before implementation if schema/access scope expands beyond the minimal start flow.

**Goal:**
Make the local MVP usable from an empty local database state instead of requiring seeded campaign/session IDs.

**Scope:**

- Add the minimum product path for authenticated local table members to create a campaign or select an existing campaign.
- Grant local creator membership for newly created campaigns through the accepted Membership and Access model.
- Add the minimum product path to create a campaign session inside a selected campaign.
- Ensure the created session reaches the existing audio upload path through normal UI navigation.
- Preserve campaign/session identity, primary action clarity, empty states, validation errors, denied states, and mobile behavior from `DESIGN.md`.
- Add or adjust remote drivers and server wiring only as needed for the start flow.
- Add persistence and migration changes only if the existing schema cannot support the start flow safely.

**Non-goals:**

- Full invitation management, billing/admin controls, public sharing, private DM notes, fine-grained permissions, or published-record deletion.
- Provider processing, longer-fixture validation, or paid-provider calls.
- Cloud deployment, production backups, TLS, cloud storage, or cloud queues.
- Replacing US021-T004 repeatable Playwright coverage; this Task creates the path and focused evidence.

**Dependencies:**

- US021-T003 repaired the first-screen hierarchy and access-state presentation enough to add the start flow.
- Existing Campaign Record, Membership and Access, upload, and local persistence architecture.
- Story design in [DESIGN.md](DESIGN.md), including the first-screen contract.

**Implementation Notes:**

- Keep the flow narrow: campaign name/title, session title/date only if already supported or product-essential, and a direct handoff to upload.
- Use core-owned request/result types; do not let SvelteKit events, Drizzle rows, or provider payloads enter core APIs.
- Keep denied and unavailable states private; do not reveal campaign/session labels to non-members through direct links.
- If implementing this safely requires broader product decisions, route back to `product-direction` or `milestone-planner` instead of expanding scope silently.

**Validation:**

- TDD required for framework-free core/application policy and access behavior, including creator membership and denied creation/session access cases.
- Repository/integration tests for persisted campaign/session creation and membership visibility, with migration verification if schema changes.
- Remote-driver/server-wiring tests for create/select campaign and create-session commands.
- Component tests for first-run empty states, validation errors, campaign/session identity, and upload-ready state.
- Focused Playwright/browser check from fresh local state to created session upload reachability, with desktop/mobile screenshots under `docs/work/M001-US-021/evidence/`.
- `npm run check`, `npm run lint`, relevant unit/integration/component tests, `npm run check:boundaries`, and `git diff --check`.

**Definition of Done:**

- A fresh local stack no longer dead-ends at an empty/no-session surface.
- Authenticated local members can create/select a campaign, create a session, and reach upload through normal navigation.
- Seeded campaign/session prerequisites are no longer used to prove the start-flow happy path.
- Private campaign material remains hidden from denied/unauthenticated paths.
- Desktop/mobile rendered evidence is durable, sanitized, and mapped to US-021 design.
- Remaining release-readiness gaps are still tracked in US021-T004 through US021-T006.

**Risks / Assumptions:**

- Assumption: automatic creator membership is acceptable for local MVP readiness and does not imply full invitation management.
- Risk: if the existing data model lacks a clean persisted campaign/session creation path, implementation may need a narrower backend Task before UI work continues.

**Implementation Evidence (2026-06-20):**

- Added [US021-T004A-local-start-flow.md](evidence/US021-T004A-local-start-flow.md).
- Implemented core campaign/session start use cases in Campaign Record and creator-membership visibility in Membership and Access.
- Added remote commands/queries for `createCampaign`, `createCampaignSession`, and `listVisibleCampaigns`.
- Added fake/local and Drizzle-backed repository/writer paths for campaign creation, session creation, and creator membership persistence.
- Replaced the static home landing with an authenticated campaign workspace that can create or select campaigns.
- Added empty-campaign session creation and upload-ready handoff from the campaign workspace.
- Preserved non-member listing privacy by showing the no-visible-sessions state without session creation controls.
- Threaded visible campaign titles into campaign/session surfaces so created campaigns keep user-facing identity during the upload-ready handoff.
- Captured durable desktop/mobile screenshots under `docs/work/M001-US-021/evidence/` for first-run campaign start, campaign selection after creation, create-session state, upload-ready state, and non-member empty listing.
- Screenshot capture used one-off Playwright automation from the shell. No reusable screenshot script, private fixture, provider helper, or dead test harness was committed.
- TDD evidence:
  - Red: focused unit tests failed before core start-flow APIs and creator-membership SPI existed.
  - Red: focused remote integration tests failed before create/list campaign and create-session remote handlers existed.
  - Red: focused component tests failed before the campaign start component and empty-session creation UI existed.
  - Green: focused unit, integration, component, and E2E checks passed after implementation.
- Implementation/product-surface review verdict: pass. No blocking findings; safe to hand off and commit.
- Validation:
  - `npx vitest --project unit --run src/lib/modules/membership-and-access/core/service.spec.ts src/lib/modules/campaign-record/core/service.spec.ts`: passed, 38 tests.
  - `npx vitest --project integration --run src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts src/lib/server/modules/us001-persistence.integration.spec.ts`: passed, 51 tests.
  - `npm run test:coverage`: passed, 191 unit tests and configured thresholds.
  - `npm run test:integration`: passed, 229 tests with 2 skipped.
  - `npm run test:component`: passed, 94 tests.
  - `npm run test:e2e:local`: passed, 33 tests with 1 real-provider E2E skipped by the default gate.
  - `npm run check`: passed.
  - `npm run lint`: passed.
  - `npm run check:boundaries`: passed.
  - `git diff --check`: passed.
- Substitutions:
  - No seeded campaign/session prerequisite remains for the start-flow happy path.
  - Fake-local auth and fake/local processing providers remain validation substitutions; real-provider quality remains owned by US021-T005.
  - Local browser evidence proves the SvelteKit Node preview path; focused persistence tests prove the Postgres/Drizzle repository path. Repeatable browser evidence remains owned by US021-T004.

### US021-T004 - Harden Critical Playwright Journeys And Screenshot Evidence

**Implementation Status:** Complete
**Linked User Story:** US-021
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC5, AC6
**Primary Skill / Focus:** sveltekit / browser validation focus
**Relevant Installed Skills:** sveltekit, browser
**Additional Concerns:** Playwright E2E, local stack mode, access control, screenshot artifacts, validation substitutions, final-review-ready surface matrix
**Context / Area:** `e2e/tests/**/*.spec.ts`, Playwright configuration, `docs/work/M001-US-021/evidence/**`
**Release-readiness Impact:** Proves repeatable critical browser journeys for local MVP readiness.
**Evidence Status:** Release-advanced
**Story Evidence:** Critical member, non-member, unauthenticated, direct-link, success, failed, denied, and unavailable journeys are automated or explicitly recorded when automation is impractical, including the start flow created by US021-T004A.
**Release Evidence:** `npm run validate:mvp` or a named validation command includes critical Playwright journeys and durable screenshot/rendered-screen evidence without paid providers by default.
**Remaining Release Gap:** Longer-fixture provider quality remains owned by US021-T005; final M001 completion remains owned by US021-T006.
**Real-path Evidence:** Local SvelteKit app/Node runtime using normal browser navigation and direct links; the happy path starts from the US021-T004A local campaign/session creation flow, not seeded campaign/session IDs.
**Fake/local-only Remainder:** Default browser validation does not call paid providers or process private full recordings.
**Substitution Used:** Seeded/sanitized data for stable browser states; fake/local providers by default. Seeded campaign/session prerequisites are not allowed for the start-flow happy path.
**Real-path Owner:** US021-T004A owns the local start flow; US020 proved bounded real-provider processing; US021-T005 proves longer-fixture quality; US021-T006 records final readiness scope.
**Product Surface Evidence:** Stores durable desktop/mobile screenshots or rendered artifacts for the critical happy path and highest-risk access/failure states, organized clearly enough for US021-T005A to review against `docs/DESIGN.md` and [US-021 Design](DESIGN.md).
**Release-risk Review:** Required because this Task touches browser-access, auth/access states, privacy, seeded data, product-surface evidence, and validation gates.

**Goal:**
Make the critical browser journeys repeatable and evidence-producing so M001 completion is not based on ad hoc manual inspection.

**Scope:**

- Extend or add Playwright coverage for the critical M001 local MVP journeys, including the US021-T004A start flow.
- Include member, non-member, unauthenticated, listing, direct-link, and denied states.
- Include desktop and mobile screenshot or rendered-screen evidence.
- Produce or update an evidence matrix that maps each screenshot/rendered artifact to the design requirement it proves: campaign/session context, access state, material state, primary action, mobile readability, denied/unavailable/privacy behavior, and campaign-log/transcript hierarchy.
- Keep default validation fake/local and no-paid-provider.
- Name every seeded/sanitized data substitution and the owner of the real path it represents.
- Use seeded campaign/session data only for state matrix coverage after the unseeded start-flow happy path is covered.

**Non-goals:**

- Paid provider calls in default validation.
- Cloud browser tests.
- Full visual regression infrastructure unless already practical.
- Implementing campaign/session creation; that is owned by US021-T004A.

**Validation:**

- Focused Playwright command for US-021 journeys.
- `npm run validate:mvp` once the journeys are wired into the MVP validation path.
- Evidence artifact review for redaction and design traceability.

**Definition of Done:**

- Critical browser journeys are automated or explicitly justified where manual evidence remains necessary.
- Durable screenshots are committed only when sanitized/redacted.
- Evidence is complete enough for a reviewer to inspect the product surface without rerunning exploratory browser steps.
- Default validation remains no-real-provider unless explicit gated flags are set.
- Seeded campaign/session fixtures do not substitute for the first-run happy path.

**Implementation Evidence (2026-06-20):**

- Added [US021-T004-playwright-evidence.md](evidence/US021-T004-playwright-evidence.md).
- Added `src/routes/us021-critical-journeys.e2e.ts`, later moved by `US021-T004B` to `e2e/tests/campaign-record/local-mvp-critical-journeys.spec.ts`, a focused local Playwright spec that:
  - proves first-run campaign creation, first-session creation, and accepted upload on desktop and mobile without seeded campaign/session prerequisites;
  - proves seeded member campaign/session review surfaces keep campaign/session context, campaign-log priority over transcript, status cues, and no horizontal overflow;
  - proves non-member listing, non-member direct-link, and unauthenticated direct-link paths hide private session/material content;
  - runs private runtime leak assertions before durable screenshots.
- Added `npm run test:e2e:us021`, later renamed by `US021-T004B` to `npm run test:e2e:local-mvp`, a no-real-provider evidence command that writes the US021-T004 screenshot matrix only when `US021_WRITE_PLAYWRIGHT_EVIDENCE=true`.
- Captured durable screenshots under `docs/work/M001-US-021/evidence/`:
  - `US021-T004-desktop-first-run-campaign-start.png`;
  - `US021-T004-mobile-first-run-campaign-start.png`;
  - `US021-T004-desktop-created-campaign-session-start.png`;
  - `US021-T004-mobile-created-campaign-session-start.png`;
  - `US021-T004-desktop-created-session-accepted-upload.png`;
  - `US021-T004-mobile-created-session-accepted-upload.png`;
  - `US021-T004-desktop-campaign-workspace.png`;
  - `US021-T004-mobile-campaign-workspace.png`;
  - `US021-T004-desktop-session-review-workspace.png`;
  - `US021-T004-mobile-session-review-workspace.png`;
  - `US021-T004-desktop-non-member-listing.png`;
  - `US021-T004-mobile-non-member-listing.png`;
  - `US021-T004-desktop-non-member-direct-denial.png`;
  - `US021-T004-mobile-non-member-direct-denial.png`;
  - `US021-T004-desktop-unauthenticated-direct-denial.png`;
  - `US021-T004-mobile-unauthenticated-direct-denial.png`.
- Repaired a privacy-surface issue exposed by the new evidence: non-member listing and direct-link unavailable states no longer render the route-derived `Campaign M001` fallback label. They now use generic private-campaign access language while still hiding private materials.
- Updated focused component coverage for the non-member campaign listing privacy state.
- TDD not strictly applicable for the evidence-harness portion of this Task. A UI privacy regression was found during evidence capture and covered with component/Playwright assertions after repair; this was not red-green TDD.
- Implementation review verdict: pass with follow-ups after self-review. No blocking findings for US021-T004. The self-review found and this Task closed the non-member listing access-label mismatch and missing mobile direct-denial evidence. Final product-surface review must still judge the long mobile session-review surface and whether additional waiting/abandoned screenshots are needed before M001 readiness is claimed.
- Validation:
  - `npx playwright test src/routes/us021-critical-journeys.e2e.ts --pass-with-no-tests`: passed before the `US021-T004B` feature-flow move.
  - `npx vitest --project component --run src/lib/components/campaign-record/session-list.svelte.spec.ts`: passed, 5 tests.
  - `npm run test:e2e:us021`: passed and regenerated the screenshot matrix before the command was renamed to `npm run test:e2e:local-mvp`.
  - `npm run check`: passed.
  - `npm run lint`: passed.
  - `npm run check:boundaries`: passed.
  - `npm run test:component`: passed, 94 tests.
  - `npm run test:e2e:local`: passed, 36 tests and 1 gated real-provider E2E skipped by default.
  - `npm run validate:cdlc`: passed.
  - Text no-content scan for private URL/secret/storage assignment patterns in the touched US021-T004 text evidence and code: passed.
  - `git diff --check`: passed.
- Substitutions:
  - Fake-local auth cookies stand in for the Better Auth-backed local identity path; final ledger owner is US021-T006, with US-020 holding accepted Better Auth connector evidence.
  - Seeded `campaign-m001` materials are used for stable review/publication/correction/deletion/access-state surfaces only; the first-run happy path creates campaign/session records through normal UI navigation.
  - Fake/local providers remain default for browser validation; real-provider quality remains owned by US021-T005.
  - SvelteKit Node preview evidence supports local rendered-browser behavior; local Docker/OCI final scope remains owned by US021-T006.

### US021-T004B - Simplify Local Stack And E2E Runtime Modes

**Implementation Status:** Complete
**Linked User Story:** US-021
**Acceptance Criteria Covered:** AC1, AC2, AC4, AC6
**Primary Skill / Focus:** architecture / Playwright E2E harness focus
**Relevant Installed Skills:** architecture-direction, task-breakdown, skill-creator, playwright-e2e, review, handoff-writer
**Additional Concerns:** local stack ergonomics, provider gates, Better Auth runtime, dynamic ports, E2E taxonomy, secret redaction
**Context / Area:** `package.json`, `scripts/**`, `compose.local.yml`, `playwright.config.ts`, `e2e/**`, `.agents/skills/playwright-e2e/**`, `README.md`, architecture/work/state docs
**Release-readiness Impact:** Clarifies how developers and validation run the local stack without confusing hot-reload development, built Docker/OCI validation, fake providers, and real Mistral provider gates.
**Evidence Status:** Release-advanced
**Story Evidence:** Local stack commands now expose exactly two lanes, `dev` and `compose`, each with fake or Mistral provider mode. Playwright local E2E starts an isolated local runtime with allocated ports; current default browser flows keep fake-local app/auth compatibility while real local-provider E2E is explicit.
**Release Evidence:** Built-runtime Compose remains available for local release-readiness; dynamic-port Playwright harness reduces port-clash risk for repeated validation.
**Remaining Release Gap:** This does not execute the longer private-fixture quality gate; `US021-T005` still owns that evidence. Current fast E2E keeps fake-local auth for compatibility until real Better Auth E2E setup helpers are implemented.
**Real-path Evidence:** `provider=mistral` is defined as real Voxtral plus real Mistral Small 4, with explicit gates and caps. Local storage remains private filesystem storage; MinIO/S3-compatible storage remains unimplemented.
**Fake/local-only Remainder:** Default E2E and fake-provider stack modes do not call paid providers. Existing browser-flow tests still use fake-local auth personas by default.
**Substitution Used:** Fake provider mode substitutes for Mistral in default dev/E2E. Fake-local auth substitutes for Better Auth only in existing fast E2E flows.
**Real-path Owner:** `US021-T005` owns real-provider quality; a later task must own real Better Auth E2E setup if it becomes required for default browser validation.
**Product Surface Evidence:** No new durable screenshots were required; existing evidence command was preserved under a feature-flow spec path.
**Release-risk Review:** Required because this Task touches local runtime modes, provider gates, auth mode semantics, Playwright startup, and secret-handling behavior.

**Goal:**
Replace the ambiguous stack startup surface with two clear execution lanes and make local Playwright E2E isolated enough for repeated runs without port clashes.

**Scope:**

- Add local dev commands with host app/worker hot reload and Docker Postgres.
- Add local build commands with Docker Compose app/worker/Postgres.
- Provide fake-provider and Mistral-provider options for both lanes.
- Define `provider=mistral` as the full real M001 AI path: Voxtral plus Mistral Small 4.
- Keep storage on the current private filesystem adapter; do not add MinIO without an S3 adapter task.
- Move E2E specs to feature-flow paths under `e2e/tests/`.
- Replace fixed-port Playwright startup with a runner/global setup that allocates ports per run and tears down app, worker, and Compose resources.
- Add a `playwright-e2e` repo skill with progressive references for runtime harnesses, flow taxonomy, selectors/assertions, and evidence/privacy.

**Non-goals:**

- Rewriting all existing E2E authentication to real Better Auth.
- Running private fixture/provider validation.
- Adding MinIO, S3-compatible storage implementation, cloud deployment, or production operations.

**Implementation Evidence (2026-06-20):**

- Added `npm run dev:fake`, `npm run dev:mistral`, `npm run compose:fake`, `npm run compose:mistral`, `npm run stack:dev`, `npm run stack:compose`, and `npm run stack:down`.
- Added `scripts/stack.mjs`, `scripts/run-playwright-e2e.mjs`, and `scripts/runtime-env.mjs`.
- Updated `compose.local.yml` to pass Mistral provider gates and cost caps to app/worker containers.
- Updated routine `container:local:config` to mask `MISTRAL_API_KEY` and `BETTER_AUTH_SECRET` during config rendering.
- Updated `playwright.config.ts` to use `e2e/tests/**/*.spec.ts`, `PLAYWRIGHT_BASE_URL`, and global setup/teardown.
- Added `e2e/global-setup.mjs` and `e2e/global-teardown.mjs`, which start an isolated Postgres Compose project, build app/worker bundles, start the app process, start the worker process when `E2E_RUNTIME_MODE=local_real_provider`, wait for app readiness, and tear down runtime state.
- Moved E2E specs:
  - `src/routes/campaign-session.e2e.ts` -> `e2e/tests/campaign-record/session-workspace.spec.ts`;
  - `src/routes/us021-critical-journeys.e2e.ts` -> `e2e/tests/campaign-record/local-mvp-critical-journeys.spec.ts`;
  - `src/routes/mvp-real-provider.e2e.ts` -> `e2e/tests/campaign-record/real-provider-materials.spec.ts`.
- Renamed E2E `describe` suites to product-flow names rather than User Story IDs.
- Added `.agents/skills/playwright-e2e/**`.
- Updated `README.md` and `docs/ARCHITECTURE_DIRECTION.md` with the accepted runtime/E2E direction.
- Adjusted the worker entrypoint so fake-provider polling does not require host `ffmpeg`; Mistral, `--smoke`, `--smoke-runtime`, and real-fixture paths still preflight `ffmpeg`.
- Implementation review found E2E harness cleanup/env risks; fixes were applied so setup failure cleanup has process handles immediately, fake E2E scrubs real-provider/auth env, `PLAYWRIGHT_BASE_URL` and `E2E_APP_PORT` must agree, app/Postgres allocated ports are kept distinct, PID fallback cleanup is available, and SIGKILL fallback no longer depends on Node's `killed` flag.

**Validation:**

- `node --check` on `scripts/runtime-env.mjs`, `scripts/stack.mjs`, `scripts/run-playwright-e2e.mjs`, `e2e/global-setup.mjs`, and `e2e/global-teardown.mjs`: passed.
- `npm run container:local:config | rg -n 'MISTRAL_API_KEY|BETTER_AUTH_SECRET|ENABLE_REAL_MISTRAL|ENABLE_REAL_BETTER_AUTH'`: passed with provider/auth secrets masked.
- Hermetic fake-mode check with stale real-provider env, `US020_RUN_REAL_PROVIDER_E2E=true ENABLE_REAL_MISTRAL_VOXTRAL=true ENABLE_REAL_MISTRAL_SUMMARY=true MISTRAL_API_KEY=<redacted> npm run test:e2e:local -- e2e/tests/campaign-record/real-provider-materials.spec.ts --reporter=line`: passed, 1 gated real-provider test skipped.
- `npm run test:e2e:local -- --reporter=line`: passed, 36 tests and 1 gated real-provider test skipped; isolated E2E Compose project and volume were removed.
- `npm run validate`: passed, including typecheck, lint, dependency-boundary check, skill validation, CDLC validation, unit coverage, integration tests, and production build.
- `npm run test:component`: passed, 94 tests.
- `npm run compose:fake`: passed, rebuilt app/worker images and started the local Compose fake lane at `http://localhost:56003`; `curl -I --max-time 10 http://127.0.0.1:56003` returned HTTP 200.
- `python3 /Users/yun/.codex/skills/.system/skill-creator/scripts/quick_validate.py .agents/skills/playwright-e2e` with a temporary local PyYAML path: passed.
- `git diff --check`: passed.
- Follow-up fix on 2026-06-20 after running `npm run dev:mistral`: real Better Auth campaign creation initially failed with `membership_write_unavailable` because Drizzle campaign-record wiring provided Membership and Access reads but not membership writes. Fixed `createDrizzleCampaignRecordServiceApi` to wire `DrizzleCampaignMembershipReader` as both reader and writer when no explicit membership service is provided.
- TDD follow-up evidence:
  - Red: `npm run test:integration -- src/lib/server/modules/us001-persistence.integration.spec.ts` failed on `wires Drizzle campaign creation with creator membership writes` with `Campaign creator membership grant failed: membership_write_unavailable`.
  - Green: same command passed, 6 tests.
  - Live check: a fresh Better Auth sign-up against `http://127.0.0.1:56000` created a campaign and redirected to `/campaigns/<id>`.
  - `npm run check`: passed.
  - Prettier check on touched files: passed.
- Follow-up fix on 2026-06-20 for manual network-host dev use: browser sign-up from `http://100.96.7.111:56000` was rejected by Better Auth as an invalid origin while the app was configured with `BETTER_AUTH_URL=http://127.0.0.1:56000`. Added a Better Auth identity panel on the home route, `BETTER_AUTH_TRUSTED_ORIGINS` support, and automatic local trusted origins for localhost, `127.0.0.1`, and detected non-internal IPv4 addresses on the app port.
- Additional validation:
  - Live network-host check: from a fresh browser context at `http://100.96.7.111:56000`, the page sign-up returned HTTP 200, `createCampaign` returned `{ ok: true }`, and the browser redirected to `/campaigns/<id>`.
  - `npx vitest --project component --run src/lib/components/common/better-auth-panel.svelte.spec.ts`: passed, 3 tests.
  - `npm run test:integration -- src/lib/server/auth/us020-better-auth-route.integration.spec.ts src/lib/server/modules/us001-persistence.integration.spec.ts`: passed, 8 tests.
  - `npm run check`: passed.
  - Prettier check on touched auth/UI/runtime files: passed.
- Follow-up fix on 2026-06-20 for manual network-host upload use: the session upload panel left users at a two-step `Start upload` / `Complete upload` handoff and the existing local part upload path stored size-only placeholder parts rather than browser-selected bytes. Added an authenticated browser part-upload route, passed real part bytes through the upload adapter into private local storage, changed `Start upload` to initiate/upload/complete in one flow, and refreshed the session after acceptance.
- TDD follow-up evidence:
  - Red: `npm run test:integration -- src/lib/server/modules/us020-private-local-storage.integration.spec.ts` failed because handler-uploaded private-local parts produced zero-filled retained files instead of the supplied bytes.
  - Green: same command passed, 3 tests.
- Additional upload validation:
  - Live network-host smoke: from a fresh browser context at `http://100.96.7.111:56000`, a generated non-private `.webm` payload sent `initiateSessionAudioUpload`, `POST /api/campaign-record/session-audio-upload/part`, and `completeSessionAudioUpload`; the UI showed `Upload accepted` and no longer rendered a `Complete upload` button. The generated invalid processing retry was marked failed afterward so the live worker would not keep retrying non-private smoke data.
  - `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-upload.integration.spec.ts src/lib/server/modules/us020-private-local-storage.integration.spec.ts`: passed, 12 tests.
  - `npm run check`: passed.
  - Prettier check on touched upload files: passed.
- CDLC/test-harness hardening follow-up on 2026-06-20: removed `--pass-with-no-tests` from readiness E2E scripts, changed local MVP browser evidence to assert accepted upload after `Start upload`, refreshed the accepted-upload screenshot names, and `npm run validate:skills`, `npm run validate:cdlc`, `npm run test:e2e:local-mvp -- --reporter=line`, Prettier checks on touched docs/scripts/specs, and `git diff --check` passed. The E2E run used an isolated Compose/Postgres project and cleaned it up.

**Definition of Done:**

- Daily and built local stack commands are discoverable and mode names are unambiguous.
- Default E2E starts and cleans an isolated runtime without hard-coded app/Postgres ports.
- E2E specs are organized by feature/user flow rather than User Story number.
- Routine config validation does not print provider/auth secrets.
- The Playwright skill validates and contains only directly useful progressive references.

### US021-T005 - Execute Longer-Fixture Local Real-Provider Quality Gate

**Implementation Status:** Complete
**Linked User Story:** US-021
**Acceptance Criteria Covered:** AC2, AC4, AC6
**Primary Skill / Focus:** Backend integration validation focus
**Relevant Installed Skills:** tdd
**Additional Concerns:** provider gate, fixture privacy, cost cap, transcript usefulness, diarization usefulness, chunk reconstruction, structured output, redaction
**Context / Area:** local real-provider validation scripts/config, `docs/work/M001-US-021/evidence/**`, private uncommitted runtime artifacts
**Release-readiness Impact:** Proves real provider/local stack quality beyond the 30-second US-020 smoke path.
**Evidence Status:** Release-proven
**Primary User Flow:** A table member uses the local real-provider path to upload an approved representative session recording, the upload is accepted and stored privately, processing is enqueued and completed or failed with a recorded provider/cost failure class, and reviewable redacted metadata exists for transcript/log quality without exposing private content.
**Story Evidence:** Approved longer fixture or representative substitute produces reviewable draft transcript and `campaign_log.v1` materials with acceptable quality metadata.
**Release Evidence:** Gated local real-provider run exercises local app/worker/Postgres/private-storage path, `ffmpeg`, Mistral Voxtral, Mistral Small 4, chunk reconstruction, usage/cost records, and redacted operational evidence beyond the accepted 30-second smoke path.
**Remaining Release Gap:** Full six-hour quality remains unclaimed unless the accepted fixture is the full recording and passes.
**Real-path Evidence:** Exact command, target mode, fixture class, provider models, processed duration, chunk counts, status, cost metadata, failure class if any, and redacted artifact references.
**Fake/local-only Remainder:** Cloud deployment, cloud storage, cloud queues, production backups, TLS, and production operations remain deferred.
**Substitution Used:** An approved representative substitute may stand in for the full private recording if explicitly accepted by the readiness contract.
**Real-path Owner:** US021-T005 owns this provider-quality path; US021-T006 owns final claim wording and remaining gaps.
**Product Surface Evidence:** If generated materials are opened in the UI, screenshots must be redacted/sanitized and stored under `docs/work/M001-US-021/evidence/`; otherwise evidence remains metadata-only.
**Release-risk Review:** Required because this Task touches provider, auth/local target mode, database, queue, worker-runtime, storage, browser-access if inspected, cost-ops, chunking, deployment target mode, and privacy.

**Goal:**
Prove or explicitly bound the real-provider quality claim needed for M001 local MVP readiness.

**Scope:**

- Use only the fixture, cost, duration, retry, and redaction envelope accepted in US021-T001.
- Run the local real-provider path with explicit gates and no committed private content.
- Validate transcript structure, diarization usefulness, deterministic reconstruction, `campaign_log.v1` schema validity, campaign-log usefulness, usage/cost records, and redacted operational facts.
- Record only metadata, aggregate quality findings, and redacted evidence allowed by the contract.
- If the gate fails, record the failure as a blocker or narrow the M001 completion claim explicitly; do not hide it behind final evidence.

**Non-goals:**

- Processing private audio outside the accepted envelope.
- Provider fallback selection beyond existing Mistral baseline.
- Cloud execution.

**Validation:**

- Gated real-provider command with explicit environment flags and cost caps.
- Redaction/no-content scan on committed evidence.
- Focused adapter or validation tests when implementation changes are needed.
- Default validation after any code/config changes.

**Definition of Done:**

- Longer-fixture/representative quality result is recorded as passed, failed, or explicitly narrowed.
- No raw audio, transcript text, campaign-log content, prompts, provider payloads, private URLs, or secrets are committed.
- Any remaining full-recording gap is explicit and not confused with local MVP readiness.

**Blocker Evidence (2026-06-20):**

- Initial preflight blocked because the approved local fixture path and explicit fixture handling gates were not configured. After user approval and the prior Drive link were supplied, the recording was downloaded to ignored local private storage and bounded to a 120-second excerpt.
- Added runtime support for explicit real-provider chunk policy so the bounded fixture can exercise multiple Voxtral chunk requests.
- TDD evidence for chunk-policy runtime configuration:
  - Red: `npm run test:unit -- src/lib/server/runtime-target-config.spec.ts -t "explicit Mistral chunk policy"` failed because parsed Mistral transcription config did not include `chunkPolicy`.
  - Green: same command passed after adding chunk policy/provider-capability parsing and wiring.
  - Broader focused validation: `npm run test:unit -- src/lib/server/runtime-target-config.spec.ts` passed, 10 tests; `npm run check` passed.
- Gated command executed with explicit fixture consent, handling gates, isolated app/Postgres ports, 120-second private excerpt, Mistral provider gates, and 60-second request windows. The isolated Compose project built successfully, ran the worker gate, and cleaned app/Postgres/private-storage resources afterward.
- Result: failed before campaign-log generation. Redacted worker evidence recorded `outcome: failed`, failed step `transcription`, failure class `provider_failure`, `audioChunkCount: 3`, completed audio chunk attempts for chunk indexes `0`, `1`, and `2`, and no campaign-log attempts. No transcript text, campaign-log content, prompts, provider payloads, private URLs, secrets, or raw audio were committed.
- No automatic retry was run. The accepted 3-minute cumulative processed-audio cap would be exceeded by rerunning the whole 120-second chunked gate, so further provider execution needs an explicit updated envelope or a narrower accepted diagnostic.
- Evidence artifact: [US021-T005 Real-Provider Quality](evidence/US021-T005-real-provider-quality.md).

**Implementation Evidence (2026-06-20):**

- Fixed two provider-facing issues exposed by the failed 120-second gate:
  - Mistral Voxtral chunk uploads now use the chunk artifact filename and MIME type, so generated `.wav` chunks are submitted as `audio/wav` rather than the original upload's `audio/mp4`.
  - The ffmpeg chunker can apply a configured provider-facing audio filter; the gated runner defaults to `loudnorm=I=-18:LRA=11:TP=-1.5` for the real fixture gate, avoiding the low-volume empty-transcript path while keeping private content out of logs.
- Added explicit real-provider chunk-policy runtime configuration and runner defaults for provider max request seconds, target chunk duration, overlap, safety margin, and concurrency.
- Updated the normal `dev:mistral` and `compose:mistral` runtime helpers to inherit the same 60-second chunking and loudness-normalization defaults as the gated runner unless explicit environment overrides are provided.
- Successful gated run:
  - Target: local Docker/OCI app + worker + Postgres queue + private local storage.
  - Fixture: approved private Drive recording bounded to a 120-second ignored local excerpt.
  - Chunk policy: 60-second request windows with 5-second overlap.
  - Result: completed.
  - Draft transcript segments stored: 44.
  - Draft campaign-log sections stored: 9.
  - Audio chunks: 3.
  - Completed audio chunk attempts: 3.
  - Processed audio minutes reported by runtime evidence: 2.15.
  - Transcription estimated cost minor units: 3.
  - Campaign-log attempts: 2, with completed attempt present.
  - Summary tokens: 2382 input, 3752 output.
  - Summary estimated cost minor units: 1.
  - Queue attempts: 1.
  - Operational records: 3.
  - Browser E2E: `e2e/tests/campaign-record/real-provider-materials.spec.ts` passed, 1 test.
  - Cleanup: isolated Compose app/Postgres/private-storage resources removed.
- No full-recording quality claim is made. The source recording is about 5 hours; only the accepted 120-second bounded excerpt is release-proven.

**Validation:**

- Red: `npm run test:unit -- src/lib/server/runtime-target-config.spec.ts -t "explicit Mistral chunk policy"` failed before implementation because runtime config ignored explicit chunk policy.
- Green: same command passed after adding runtime chunk policy/provider-capability parsing and wiring.
- Red: `npm run test:integration -- src/lib/server/modules/us020-mistral-voxtral-transcription.integration.spec.ts -t "chunks long audio"` failed because chunk artifact uploads used the original filename and `audio/mp4` MIME type.
- Green: same command passed after chunk artifact filename/MIME mapping.
- Red: `npm run test:integration -- src/lib/server/modules/us020-ffmpeg-audio-chunker.integration.spec.ts -t "configured audio filter"` failed because configured filtering still used stream copy.
- Green: same command passed after filtered chunks forced re-encoding.
- Red: `npm run test:unit -- src/lib/server/runtime-env-script.spec.js` failed because the normal Mistral local stack helper did not set provider-safe chunking/normalization defaults.
- Green: same command passed after the helper defaulted Mistral local stack startup to the same provider-safe defaults as the gated runner.
- `npm run test:integration -- src/lib/server/modules/us020-mistral-voxtral-transcription.integration.spec.ts src/lib/server/modules/us020-ffmpeg-audio-chunker.integration.spec.ts`: passed, 6 tests.
- `npm run test:unit -- src/lib/server/runtime-target-config.spec.ts`: passed, 10 tests.
- `npm run test:unit -- src/lib/server/runtime-env-script.spec.js`: passed, 1 test.
- `npm run check`: passed.
- `npm run lint`: passed.
- `npm run check:boundaries`: passed.
- `npm run validate:cdlc`: passed.
- `node --check scripts/us020-real-provider-e2e.mjs && node --check scripts/runtime-env.mjs`: passed.
- `npm run test:e2e:local -- --reporter=line`: passed, 35 tests and 1 gated real-provider test skipped; isolated E2E Compose project and volume were removed.
- `npm run test:e2e:real-provider` with the approved 120-second private excerpt and isolated ports: passed, including provider worker evidence and browser access E2E.
- Redaction scan on committed evidence: passed; no raw audio, transcript text, campaign-log content, prompts, provider payloads, private URLs, Drive URLs, secrets, cookies, or auth tokens were recorded.

**Implementation Review (2026-06-20):**

- Verdict: Pass.
- Scope: runtime config, worker wiring, ffmpeg chunking, Mistral chunk upload adaptation, local stack helper defaults, gated runner defaults, focused tests, and metadata-only evidence match the US021-T005 provider-quality task.
- Boundaries: core chunk policy remains framework-free; provider and ffmpeg behavior stay in driven adapters/wiring; no UI or route code was needed for this fix.
- Privacy: evidence remains metadata-only; private fixture files stay under ignored local paths.
- Runtime cleanup: the isolated real-provider Compose project and the later E2E Compose project were removed. The separate local dev stack/watchers remain intentionally running for ongoing work.
- Residual risks: full-recording quality remains unclaimed; final M001 product-surface readiness remains owned by `US021-T005A`; commit is still pending.

### US021-T005A - Run Final Product-Surface Review Against Design Direction

**Implementation Status:** Complete
**Linked User Story:** US-021
**Acceptance Criteria Covered:** AC3, AC5, AC6
**Primary Skill / Focus:** review / product-surface gate
**Relevant Installed Skills:** review, browser, handoff-writer
**Additional Concerns:** visual design direction, product register, accessibility basics, mobile usability, state hierarchy, privacy-safe evidence, blocker routing
**Context / Area:** `docs/DESIGN.md`, [US-021 Design](DESIGN.md), `docs/work/M001-US-021/evidence/**`, critical rendered local app surfaces
**Release-readiness Impact:** Blocks final M001 readiness unless the product surface follows the accepted design direction and look/feel well enough for local MVP use.
**Evidence Status:** Release-advanced
**Primary User Flow:** Review the already evidenced primary local MVP flow from campaign creation through session creation, accepted audio upload, processing/material states, and member/non-member access outcomes; this Task validates product-surface quality and must not create first proof of those terminal states.
**Story Evidence:** A final review report verifies whether the captured local MVP surfaces satisfy product-surface hierarchy, access state, material state, primary action, state coverage, readability, mobile usability, and no private-content leakage.
**Release Evidence:** Review uses durable browser evidence from US021-T004 and any safe UI evidence from US021-T005; it does not create first proof of provider, storage, auth, or queue paths.
**Remaining Release Gap:** Final readiness remains blocked if this review finds Critical or High product-surface findings; any blocker must be routed to product-direction, task-breakdown, or implementation before US021-T006 can complete M001.
**Real-path Evidence:** Local SvelteKit app/Node runtime screenshots and rendered-screen artifacts produced by earlier Tasks, plus optional targeted browser spot-checks when the evidence is ambiguous.
**Fake/local-only Remainder:** Review may use seeded/sanitized data for private-material states; the real first-run path remains owned by US021-T004A/US021-T004 and provider quality remains owned by US021-T005.
**Substitution Used:** Sanitized screenshots, fake-local auth personas, fake/local providers by default, and seeded state fixtures for state-matrix coverage.
**Real-path Owner:** US021-T004 owns repeatable browser evidence; US021-T005 owns provider-quality evidence; US021-T006 owns final readiness recording and any remaining gap wording.
**Product Surface Evidence:** Produce a durable review artifact under `docs/work/M001-US-021/evidence/`, such as `US021-T005A-final-product-surface-review.md`, with references to the screenshots/rendered artifacts reviewed and a pass/blocker verdict.
**Release-risk Review:** This Task is itself the final product-surface review gate and must not be replaced by automated assertions alone.

**Goal:**
Confirm the local MVP product surface follows the accepted design direction and achieves the desired quiet campaign-memory workspace look and feel before M001 readiness is recorded.

**Scope:**

- Review all US-021 desktop/mobile screenshot evidence and any safe rendered evidence from the real-provider quality gate.
- Compare the product surface against `docs/DESIGN.md` and [US-021 Design](DESIGN.md), including product register, mood, color roles, typography posture, layout/density, component vocabulary, and non-goals.
- Check that the app does not read as a generic landing page, fantasy ornament UI, purple-gradient AI UI, one-note card grid, or operational dashboard instead of a calm repeated-use campaign record workspace.
- Check critical state surfaces: first-run start, campaign selection, campaign workspace, session upload, processing/retry/failure, generated material review, draft save/stale/publish, correction/version history, deletion, unavailable, denied, unauthenticated, and non-member listing.
- Check mobile usability beyond no-overflow: context remains visible, long reading surfaces stay readable, controls do not dominate review material, and progressive disclosure is acceptable.
- Check accessibility basics visible from rendered evidence and browser spot-checks: headings, form labels, status text, focus-visible controls, non-color-only status, and specific validation/error copy.
- Record blockers with severity and owner workflow. Critical or High findings block US021-T006.

**Non-goals:**

- Fixing UI issues during the review.
- Creating new product direction, story design, or brand decisions.
- Running paid provider calls.
- Replacing default validation or provider-quality checks.

**Dependencies:**

- US021-T004 must produce the complete critical browser journey and screenshot matrix.
- US021-T005 must either pass provider-quality evidence or record why no additional safe UI product-surface evidence is available.
- `docs/DESIGN.md` and [US-021 Design](DESIGN.md) remain the design source of truth.

**Implementation Notes:**

- Use the `review` skill with product-surface and validation rubrics.
- If the review uncovers missing design direction rather than implementation drift, route to `product-direction`.
- If the review uncovers implementation blockers within accepted direction, route to `task-breakdown` or implementation skills before final readiness.
- Do not mark a surface ready based only on no-overflow checks, text assertions, or passing E2E tests.

**Validation:**

- Product-surface review artifact exists and references every reviewed evidence file or explicitly names missing evidence.
- Review verdict is `pass`, `pass with follow-ups`, or `blocked`, with Critical/High findings treated as blockers for US021-T006.
- No-content scan for committed review artifacts: no raw audio, transcript text, private campaign-log content, provider payloads, prompts, private URLs, or secrets.
- `git diff --check`.

**Review Evidence (2026-06-20):**

- Artifact: [US021-T005A Final Product-Surface Review](evidence/US021-T005A-final-product-surface-review.md).
- Verdict: Pass with follow-ups.
- Blocking findings: none. No Critical or High product-surface findings block `US021-T006`.
- Medium follow-ups:
  - internal-looking revision/reference identifiers remain visible in member review surfaces;
  - mobile session review is usable and non-overflowing but still very long;
  - some rare state screenshots remain supporting evidence rather than first-class final-matrix evidence.
- Remaining release gaps are not widened by this review: full-recording quality remains unclaimed, and Hetzner/Cloudflare/production operations remain deferred.

**Definition of Done:**

- A reviewer can tell which surfaces were reviewed, which design requirements were checked, and whether M001 product-surface readiness is passable.
- Critical and High product-surface findings are resolved or routed before US021-T006.
- Any Medium/Low follow-ups are recorded with owner and do not silently weaken the local MVP claim.
- Final readiness evidence cannot omit this review verdict.

**Risks / Assumptions:**

- Assumption: the final review can use sanitized/seeded evidence for private-material states, provided substitutions and real-path owners remain explicit.
- Risk: if the review finds the desired look and feel is under-specified, implementation should pause and route to `product-direction` rather than guessing.

### US021-T006 - Record Final M001 MVP Readiness Evidence And Remaining Gaps

**Implementation Status:** Complete
**Linked User Story:** US-021
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5, AC6
**Primary Skill / Focus:** review / handoff-writer
**Relevant Installed Skills:** review, handoff-writer
**Additional Concerns:** final evidence, validation summary, substitution ledger, final product-surface review verdict, cloud deferral, state update, commit readiness
**Context / Area:** `docs/work/M001-US-021/**`, `docs/product/milestones/M001/M001.md`, `docs/STATE.md`
**Release-readiness Impact:** Aggregates and records local MVP readiness evidence; does not create first proof of any real path.
**Evidence Status:** Release-proven
**Primary User Flow:** Aggregate terminal evidence for the primary local MVP flow: authenticated member creates/selects campaign, creates session, uploads audio, upload completes with durable storage and queued processing, generated or failed material state is visible, review/publish evidence is mapped, and unauthorized users are denied. If any terminal state is missing, record the blocker instead of marking M001 complete.
**Story Evidence:** US-021 AC1-AC6 are mapped to passed validation or explicit blockers.
**Release Evidence:** Summarizes evidence produced by US021-T001 through US021-T005A, records blockers if any, updates the M001 completion claim, and repeats that cloud deployment remains deferred.
**Remaining Release Gap:** No blocker remains for accepted local MVP readiness. Full-recording quality, cloud deployment, and production readiness remain explicitly unclaimed/deferred.
**Real-path Evidence:** Aggregates exact local validation commands, Playwright journeys, screenshot artifacts, final product-surface review verdict, provider-quality metadata, substitution ledger, and cloud deferral statement from earlier Tasks.
**Fake/local-only Remainder:** Cloud deployment, cloud storage, cloud queues, production backups, TLS, and production operations remain deferred until M003 or later.
**Substitution Used:** Aggregates all substitutions used by earlier Tasks.
**Real-path Owner:** Earlier Tasks own first proof; US021-T006 owns final recording and handoff only.
**Product Surface Evidence:** References durable desktop/mobile evidence under `docs/work/M001-US-021/evidence/`, includes the US021-T005A final product-surface review verdict, and records any missing or blocked design evidence as a blocker.
**Release-risk Review:** Required because final readiness touches all release axes through aggregation and must not overstate the claim.

**Goal:**
Record whether M001 is complete as a local MVP, based on fresh evidence rather than optimistic interpretation.

**Scope:**

- Map US-021 acceptance criteria to evidence.
- Run or summarize final validation commands.
- Include the final product-surface review verdict and do not mark M001 complete if US021-T005A has unresolved Critical or High findings.
- Update state/milestone/work docs with passed evidence or blockers.
- Record validation substitutions and owners.
- Record remaining gaps, especially cloud deployment and any full-recording limitation.
- Prepare the handoff and commit boundary after review.

**Non-goals:**

- Creating first real-provider proof.
- Fixing new blockers discovered during final review.
- Cloud deployment planning.

**Validation:**

- `npm run validate:mvp`.
- `npm run validate:cdlc`.
- `npm run validate:skills`.
- `git diff --check`.
- Review pass before M001 completion is recorded.

**Definition of Done:**

- M001 is marked complete only if evidence supports it.
- If evidence fails or remains incomplete, `docs/STATE.md` records the exact blocker and next Task/workflow.
- Handoff records the local MVP claim boundaries and cloud deferral.

**Implementation Evidence (2026-06-20):**

- Added [US021-T006 Final M001 Local MVP Readiness](evidence/US021-T006-final-readiness.md).
- Final verdict: M001 local MVP readiness is complete for the accepted local target only.
- `npm run validate:mvp` passed after two final-gate fixes:
  - fake-local E2E auth cookies now use the configured `appUrl`, so isolated `localhost` browser runs no longer lose member identity;
  - the Mistral Small campaign-log adapter now includes explicit schema guidance in the system prompt and local Mistral summary defaults use a 12000-token output cap for dev, compose, and gated real-provider runs.
- Final validation included typecheck, lint, import-boundary checks, skill/CDLC validation, unit coverage, integration tests, build, fake/local browser E2E, and gated real-provider E2E.
- Final real-provider evidence used the approved ignored 120-second excerpt and completed through local Docker/OCI app + worker, Postgres queue, private local storage, Voxtral, Mistral Small 4, usage/cost records, and browser member/non-member access checks.
- Final real-provider metadata: 44 draft transcript segments, 9 campaign-log sections, 3 completed audio chunk attempts, 2.15 processed audio minutes, 1 completed campaign-log attempt, 4160 input tokens, 4837 output tokens, and redacted provider correlation evidence.
- US021-T005A verdict included: pass with follow-ups, with no Critical or High product-surface blockers.
- Remaining gaps are explicitly non-blocking for local MVP readiness: full-recording quality, Medium product-surface follow-ups, optional Better Auth helper ergonomics in fast E2E, cloud deployment, production operations, and residual accepted audit risk.
- TDD/validation note: strict TDD applied to the adapter prompt-contract hardening; the E2E host-auth issue was covered by a pre-existing failing full validation and a focused green regression after the fix. The output-cap default was validated by the runtime-env helper test.

**Implementation Review (2026-06-20):**

- Verdict: Pass.
- No Critical or High blocker remains for the accepted local MVP claim.
- The final record aggregates earlier proof and does not create first proof of any provider, auth, storage, queue, browser, or product-surface path.
- Privacy posture passed: committed evidence remains metadata-only and redacted; private audio, transcript text, campaign-log content, prompts, provider payloads, private URLs, Drive URLs, secrets, cookies, and auth tokens are not recorded.
