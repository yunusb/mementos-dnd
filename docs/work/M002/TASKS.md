# Tasks — M002 Transparent Processing Allowances

## Source

- Milestone: [M002 — Tables Continue Processing Sessions Within Transparent Allowances](../../product/milestones/M002/M002.md)
- User Stories: [US-023](../../product/milestones/M002/user-stories/US-023-see-processing-availability-before-uploading.md), [US-024](../../product/milestones/M002/user-stories/US-024-process-retained-audio-within-rolling-allowance.md), [US-025](../../product/milestones/M002/user-stories/US-025-control-processing-spend-without-campaign-access.md), [US-026](../../product/milestones/M002/user-stories/US-026-migrate-allowance-data-and-clean-terminal-uploads.md), [US-027](../../product/milestones/M002/user-stories/US-027-prove-real-provider-allowance-accounting.md)
- Product direction: [Product Direction](../../PRODUCT_DIRECTION.md#processing-allowance-direction), [Design](../../DESIGN.md)
- Story design: [US-023 Design](../M002-US-023/DESIGN.md), [US-024 Design](../M002-US-024/DESIGN.md), [US-025 Design](../M002-US-025/DESIGN.md); design is not applicable to the backend-only US-026 and US-027 except for evidence that exercises the accepted member/operator surfaces.
- Architecture: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md), [ADR-021](../../decisions/ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md)

## Planning Contract

- Session Processing owns rolling usage, reservations, reconciliation, processing-attempt idempotency, and the deployment monetary ceiling.
- Campaign Record owns advisory preflight composition, multipart/private-audio lifecycle, retained-audio recovery, and terminal cleanup.
- Membership and Access owns durable global Operator Grants. Better Auth establishes identity only; operator authority never grants campaign access.
- A one-attempt override may bypass user allowance only. The hard deployment ceiling requires a separate audited policy action.
- Default validation is fake/no-cost. Real Mistral execution is explicitly gated, authorized, cumulatively capped, metadata-only, and isolated.
- Each implementation Task ends with implementation review, handoff/state update, an intentional commit, and runtime/context cleanup before the next Task becomes active.

## Task Overview

| ID         | Task                                                               | Primary Skill / Focus                | Status  | Depends On                                     | Main Validation                                      |
| ---------- | ------------------------------------------------------------------ | ------------------------------------ | ------- | ---------------------------------------------- | ---------------------------------------------------- |
| US024-T001 | Model rolling allowance, reservation, and reconciliation           | `tdd`                                | Planned | ADR-021                                        | Core red-green-refactor and coverage                 |
| US024-T002 | Persist the allowance ledger and atomic reservation boundary       | Database implementation focus        | Planned | US024-T001                                     | Postgres migration/concurrency integration           |
| US023-T001 | Compose advisory preflight and distinct request throttling         | `tdd`                                | Planned | US024-T001                                     | Core/application and adapter contract tests          |
| US023-T002 | Deliver processing availability in the capture surface             | `sveltekit`                          | Planned | US023-T001, US024-T002                         | Remote integration and component tests               |
| US023-T003 | Prove no-transfer preflight journeys and rendered states           | `playwright-e2e`                     | Planned | US023-T002                                     | Terminal browser flow and desktop/mobile evidence    |
| US024-T003 | Orchestrate retained-audio reservation, recovery, and deletion     | `tdd`                                | Planned | US024-T002                                     | Application/integration tests with fake adapters     |
| US024-T004 | Reconcile paid processing attempts through the worker path         | Backend integration focus            | Planned | US024-T002, US024-T003                         | Worker/provider contract and idempotency integration |
| US024-T005 | Deliver allowance recovery states in session Overview              | `svelte-5`                           | Planned | US024-T003, US024-T004                         | Component, accessibility, and style-contract tests   |
| US024-T006 | Prove retained-audio renewal and recovery journeys                 | `playwright-e2e`                     | Planned | US024-T005                                     | Terminal browser flow and desktop/mobile evidence    |
| US025-T001 | Model Operator Grants and provider-independent authority           | `tdd`                                | Planned | ADR-021                                        | Core authorization/audit red-green-refactor          |
| US025-T002 | Persist Operator Grants and provide explicit bootstrap             | Database implementation focus        | Planned | US025-T001                                     | Postgres/auth integration and command smoke          |
| US025-T003 | Implement redacted safety queries, overrides, and ceiling policy   | `tdd`                                | Planned | US024-T002, US025-T002                         | Application/security/integration tests               |
| US025-T004 | Deliver the Processing Safety operational ledger                   | `sveltekit`                          | Planned | US025-T003                                     | Remote integration and component tests               |
| US025-T005 | Prove operator authority, privacy, and product-surface behavior    | `playwright-e2e`                     | Planned | US025-T004                                     | Better Auth browser/security and rendered evidence   |
| US026-T001 | Migrate reliable usage and remove lifetime-quota enforcement       | Database implementation focus        | Planned | US023-T002, US024-T003, US025-T002             | Forward/rollback/backfill integration                |
| US026-T002 | Reconcile and clean terminal multipart artifacts                   | Backend storage implementation focus | Planned | US024-T003                                     | Private-storage cleanup integration                  |
| US026-T003 | Prove idempotent local migration and cleanup                       | Validation and operations focus      | Planned | US026-T001, US026-T002                         | Existing-DB/local-storage rehearsal                  |
| US027-T001 | Prove real-provider usage mapping at adapter boundaries            | Backend provider integration focus   | Planned | US024-T004, US026-T001                         | Gated Voxtral/Mistral adapter integration            |
| US027-T002 | Prove isolated worker-pipeline allowance accounting                | Backend runtime integration focus    | Planned | US026-T003, US027-T001                         | Gated app/worker/Postgres/storage pipeline           |
| US027-T003 | Prove the gated real-provider primary flow and final M002 evidence | `playwright-e2e`                     | Planned | US023-T003, US024-T006, US025-T005, US027-T002 | Browser terminal flow, privacy, review, cleanup      |

## Critical Path

```text
US024-T001 -> US024-T002 -> US024-T003 -> US024-T004 -> US024-T005 -> US024-T006
                       \-> US023-T001 -> US023-T002 -> US023-T003
US025-T001 -> US025-T002 -> US025-T003 -> US025-T004 -> US025-T005
Replacement capture + authoritative reservation + operator persistence -> US026-T001 -> US026-T003
US024 retained audio ------------------------------------------------------> US026-T002 -/
US024 accounting + US026 -> US027-T001 -> US027-T002 -> US027-T003
```

US025-T001 may proceed independently of US024-T001. UI work begins only after its core and remote contracts are stable. No paid-provider Task runs before fake/default behavior, migration safety, cleanup, and provider-adapter accounting are proven.

## Acceptance-Criteria Coverage

Acceptance-criterion numbers refer to their order in each accepted User Story.

| Story  | Criteria | Owner Tasks                                    |
| ------ | -------- | ---------------------------------------------- |
| US-023 | AC1–AC7  | US023-T001, US023-T002, US023-T003, US026-T001 |
| US-024 | AC1–AC10 | US024-T001 through US024-T006, US026-T002      |
| US-025 | AC1–AC8  | US025-T001 through US025-T005                  |
| US-026 | AC1–AC7  | US026-T001 through US026-T003                  |
| US-027 | AC1–AC8  | US027-T001 through US027-T003                  |

## Release Evidence Ledger

| Capability                     | Story Evidence                                | Release Evidence                                                             | Planned Status                                   | Remaining Gap                                            | Owner Task                                     |
| ------------------------------ | --------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------------------- | ---------------------------------------------- |
| Rolling policy and concurrency | Fake-clock core and application behavior      | Transactional local Postgres ledger/reservation                              | Release-advanced                                 | Real provider reconciliation                             | US024-T001/T002                                |
| Preflight and throttle         | Component and fake-stack no-transfer journeys | Local Postgres-backed preflight/throttle through remote boundary             | Release-advanced                                 | Included in final authenticated provider flow            | US023-T001–T003                                |
| Retained-audio recovery        | Fake-provider recovery and browser state      | Local Postgres/private-storage/queue recovery                                | Release-advanced                                 | Real worker/provider reconciliation                      | US024-T003–T006                                |
| Operator authority and safety  | Core, component, and denied-flow behavior     | Better Auth identity plus durable Postgres grants/audit and remote UI        | Release-advanced                                 | Provider-derived usage in final operator evidence        | US025-T001–T005                                |
| Migration and cleanup          | Synthetic repeatability branches              | Existing local Postgres/private-storage rehearsal including diagnosed orphan | Release-proven for local migration/cleanup scope | None for US-026; cloud remains deferred                  | US026-T001–T003                                |
| Provider accounting            | Fake adapter contracts                        | Gated Voxtral/Mistral adapter, worker, and local container path              | Release-proven when final gate passes            | Full-recording/cloud/production quality remains deferred | US027-T001–T003                                |
| Product surface                | Sanitized component fixtures                  | Durable light/dark desktop/mobile browser artifacts plus final review        | Story-proven; supports release claim             | Rendered evidence absent until UI Tasks execute          | US023-T003, US024-T006, US025-T005, US027-T003 |

## Validation Substitution Ledger

| Substitution                                                            | Real Product Path                                                      | Owner Task / Gate                                               | Blocks Completion?                            |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------- | --------------------------------------------- |
| Fake clock and in-memory allowance/usage adapters                       | Real clock and transactional Postgres rolling ledger                   | US024-T002, US026-T003                                          | Yes                                           |
| Seeded allowance/reservation/operator states                            | Normal remote commands over persisted records and Better Auth identity | US023-T003, US024-T006, US025-T005                              | Yes                                           |
| Fake processing providers for deterministic paid-failure/retry branches | Gated Voxtral/Mistral usage mapping and worker reconciliation          | US027-T001/T002                                                 | Yes                                           |
| Synthetic multipart directories                                         | Private local storage terminal uploads and diagnosed rejected orphan   | US026-T002/T003                                                 | Yes                                           |
| Sanitized campaign/operator UI fixtures                                 | Private production-shaped surfaces with content-safe evidence          | Same-story browser Tasks; final review in US027-T003            | Yes                                           |
| Bounded approved real-provider fixture                                  | Full multi-hour private recording                                      | Explicitly deferred; M002 does not claim full-recording quality | No for M002; yes for any full-recording claim |

## Tasks

### US024-T001 — Model Rolling Allowance, Reservation, And Reconciliation

- **Implementation Status:** Planned
- **Linked User Story:** US-024
- **Acceptance Criteria Covered:** AC1, AC2, AC4–AC10
- **Primary Skill / Focus:** `tdd`
- **Additional Concerns:** hexagonal boundaries, integer units, concurrency semantics, idempotency, operator-override boundary
- **Context / Area:** `Session Processing` core API/SPI, domain values, policies, services, and tests
- **Release-readiness Impact:** Uses fake/local only
- **Evidence Status:** Story-proven
- **Primary User Flow:** An invited member with retained audio starts or retries processing; the core reserves allowed work or returns a renewable/ceiling decision, then reconciles or releases the attempt exactly once. Durable effects are represented through core-owned reservation/usage commands against fake SPIs.
- **Story Evidence:** Fake-clock tests prove rolling inclusion/exclusion, cross-campaign user scope, active reservations, user/deployment bounds, paid attempts, release, unknown outcomes, override scope, and boundary timestamps.
- **Release Evidence:** Core contract only; no persistence, queue, worker, or provider claim.
- **Remaining Release Gap:** Transactional Postgres behavior in US024-T002 and provider path in US027.
- **Real-path Evidence:** Not applicable.
- **Fake/local-only Remainder:** Clock, ledger, reservation, and usage adapters.
- **Substitution Used:** Fake clock and in-memory SPI fixtures.
- **Real-path Owner:** US024-T002 and US027-T001/T002.
- **Product Surface Evidence:** Not applicable.

**Goal:** Establish one core-owned, provider-independent allowance lifecycle before persistence or UI work.

**Scope:**

- Define core-owned integer duration/money values, rolling window, decision, reservation, reconciliation, release, override, and redacted-view contracts.
- Drive behavior from failing tests through minimal implementation and refactor.
- Include finalized audio usage plus active reservations; count every paid attempt toward deployment money and audio-bearing attempts toward user time.
- Hold unknown outcomes; release only before provider dispatch/known non-execution.

**Non-goals:** Database schema, remote functions, UI, queue wiring, provider calls, or operational default values.

**Dependencies:** ADR-021 and accepted US-024 rules.

**Implementation Notes:** Core must not import SvelteKit, Drizzle, Better Auth, provider SDKs, or server infrastructure. Accepted-upload history is absent from the policy contract.

**Validation:** Focused red-green-refactor unit tests, boundary timestamp/property cases, duplicate command/attempt cases, `npm run test:coverage`, `npm run check:boundaries`, typecheck, and lint.

**Definition of Done:** All named invariants are executable through core APIs; coverage thresholds pass; review records real-path gaps; handoff/commit/cleanup completes before US024-T002.

**Risks / Assumptions:** Reservation sizing tolerance is configuration; its exact value is not hardcoded into the domain model.

### US024-T002 — Persist The Allowance Ledger And Atomic Reservation Boundary

- **Implementation Status:** Planned
- **Linked User Story:** US-024
- **Acceptance Criteria Covered:** AC1, AC2, AC5–AC8
- **Primary Skill / Focus:** Database implementation focus
- **Relevant Installed Skills:** `tdd`
- **Additional Concerns:** migrations, transactions, serialization, indexes, compatibility, redaction
- **Context / Area:** `Session Processing` server infrastructure, Drizzle schema/migrations, repositories, wiring, integration tests
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-advanced
- **Primary User Flow:** Two retained-audio starts compete for limited capacity; Postgres atomically creates at most one reservation with durable processing work, preserves bounds, and makes the other decision recoverable.
- **Story Evidence:** Integration tests prove persistence, concurrency, idempotent reconcile/release, and operator-visible unknown outcomes.
- **Release Evidence:** Local Postgres schema and transaction path for allowance/reservation/job consistency.
- **Remaining Release Gap:** Campaign Record composition, worker reconciliation, and real provider execution in later Tasks.
- **Real-path Evidence:** Migration applied to isolated Postgres; concurrent transactions and restart/retry behavior inspected from persisted metadata.
- **Fake/local-only Remainder:** Provider dispatch and browser flow.
- **Substitution Used:** Fake processing attempt dispatch after durable job creation.
- **Real-path Owner:** US024-T003/T004 and US027-T002/T003.
- **Product Surface Evidence:** Not applicable.

**Goal:** Make reservation and durable processing work one concurrency-safe Postgres consistency boundary.

**Scope:**

- Add Session Processing-owned policy/configuration, usage, reservation, reconciliation, and deployment-ceiling tables/records.
- Implement transactional repositories and service wiring with integer units and idempotency constraints.
- Serialize at user allowance and deployment-ceiling scopes without creating cross-context table writes.

**Non-goals:** Historical backfill, lifetime-quota removal, UI, multipart cleanup, or provider execution.

**Dependencies:** US024-T001.

**Implementation Notes:** Migration is additive. Processing job/attempt creation must share the reservation transaction; do not infer usage from Campaign Record data.

**Validation:** Migration check, focused Postgres repository tests, concurrent reservation race, duplicate delivery, reconcile/release/unknown outcome, restart recovery, privacy scan, broader integration tests, boundaries, typecheck, and lint.

**Definition of Done:** Postgres cannot oversubscribe either scope under tested concurrency; durable records remain idempotent and content-free; review/handoff/commit/cleanup completes.

**Risks / Assumptions:** Lock ordering must be explicit to avoid user/deployment-scope deadlocks.

### US023-T001 — Compose Advisory Preflight And Distinct Request Throttling

- **Implementation Status:** Planned
- **Linked User Story:** US-023
- **Acceptance Criteria Covered:** AC2–AC6
- **Primary Skill / Focus:** `tdd`
- **Additional Concerns:** cross-context API composition, abuse control, privacy, fake clock
- **Context / Area:** Campaign Record upload application service, Session Processing availability query, application-edge throttle SPI/adapter
- **Release-readiness Impact:** Uses fake/local only
- **Evidence Status:** Story-proven
- **Primary User Flow:** An authenticated invited member checks availability before initiating upload and receives available, known-insufficient, indeterminate, or throttled output without transferring bytes.
- **Story Evidence:** Core/application tests prove cross-campaign usage, renewal boundary, no accepted-count input, distinct throttle result, and caller-only visibility.
- **Release Evidence:** Contracts only; Postgres throttle adapter is included but browser/private-transfer proof is later.
- **Remaining Release Gap:** Remote/UI boundary in US023-T002/T003 and final authenticated real path in US027-T003.
- **Real-path Evidence:** Postgres-backed throttle integration with no Redis; no provider call.
- **Fake/local-only Remainder:** Seeded usage and browser file metadata.
- **Substitution Used:** Fake clock and seeded usage state.
- **Real-path Owner:** US024-T002, US023-T003, US027-T003.
- **Product Surface Evidence:** Not applicable.

**Goal:** Stop known waste before transfer while keeping advisory allowance and request throttling separate.

**Scope:**

- Add core-owned availability input/output and member-safe renewal view.
- Compose Campaign Record authorization/upload eligibility with Session Processing availability.
- Add a Postgres-backed edge-throttle adapter for upload-initiation and retry commands with retry timing.

**Non-goals:** Authoritative media duration, allowance reservation, retained-audio race, or UI.

**Dependencies:** US024-T001.

**Implementation Notes:** Preflight cannot return `guaranteed`; missing duration remains indeterminate. Throttle failure never consumes allowance.

**Validation:** Red-green-refactor application tests, Postgres throttle expiry/concurrency integration, cross-campaign privacy cases, accepted-upload regression, boundaries, typecheck, lint, and coverage.

**Definition of Done:** Known denial/throttle decisions are safe and distinguishable before bytes; no quota counter remains in the preflight contract; review/handoff/commit/cleanup completes.

**Risks / Assumptions:** Postgres throttle behavior is for the accepted local/Hetzner posture, not a high-scale throughput claim.

### US023-T002 — Deliver Processing Availability In The Capture Surface

- **Implementation Status:** Planned
- **Linked User Story:** US-023
- **Acceptance Criteria Covered:** AC1, AC2, AC5–AC7
- **Primary Skill / Focus:** `sveltekit`
- **Relevant Installed Skills:** `svelte-5`, `shadcn-svelte`
- **Additional Concerns:** accessibility, mobile, localization, upload boundary, style contract
- **Context / Area:** Campaign Record remote drivers, session-audio upload organism/template, app-owned UI primitives
- **Release-readiness Impact:** Uses fake/local only
- **Evidence Status:** Story-proven
- **Primary User Flow:** The invited member selects a recording, sees estimated time against remaining allowance, and either starts upload or stays in a no-transfer recovery state.
- **Story Evidence:** Remote integration and component tests cover loading, fit, known denial, indeterminate estimate, throttle, dependency unavailable, and denied access.
- **Release Evidence:** SvelteKit remote boundary over persisted local allowance/throttle state; terminal bytes proof remains US023-T003.
- **Remaining Release Gap:** Browser terminal flow and real provider path.
- **Real-path Evidence:** Local SvelteKit/remote function integration without provider calls.
- **Fake/local-only Remainder:** Seeded allowance states and browser duration fixtures.
- **Substitution Used:** Sanitized fixtures/fake clock.
- **Real-path Owner:** US023-T003 and US027-T003.
- **Product Surface Evidence:** Task-local component/render fixtures; durable final evidence is owned by US023-T003.

**Goal:** Implement the accepted capture-state hierarchy without adding a dashboard, quota meter, or billing UI.

**Scope:**

- Map member-safe remote results to the US-023 state matrix.
- Keep selected-file state, localized durations/renewal, status announcements, and one primary action.
- Use only app-owned Tailwind/shadcn presentation and semantic locators.

**Non-goals:** Operator values, pricing/provider detail, final screenshots, or authoritative reservation.

**Dependencies:** US023-T001, US024-T002, [US-023 Design](../M002-US-023/DESIGN.md).

**Implementation Notes:** Preserve the existing Editorial Ledger session running head and global style guardrail; do not reintroduce product selectors in global CSS.

**Validation:** Focused remote integration/component tests, keyboard/focus/status semantics, long filename/localized timing, light/dark fixture render, `npm run check`, lint/style contract, boundaries, and build.

**Definition of Done:** All designed states render through typed remote contracts and no known denial exposes upload initiation; review/handoff/commit/cleanup completes.

**Risks / Assumptions:** Browser media duration can be absent or inaccurate and must remain labeled approximate.

### US023-T003 — Prove No-Transfer Preflight Journeys And Rendered States

- **Implementation Status:** Planned
- **Linked User Story:** US-023
- **Acceptance Criteria Covered:** AC1–AC7
- **Primary Skill / Focus:** `playwright-e2e`
- **Additional Concerns:** durable side effects, privacy, screenshots, mobile usability, runtime isolation
- **Context / Area:** Feature-flow Playwright specs and `docs/work/M002-US-023/evidence/`
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-advanced
- **Primary User Flow:** The member selects a supported recording and reaches either an allowed private-upload start or a known-denied/throttled terminal UI state with zero multipart attempt and zero stored bytes.
- **Story Evidence:** Browser assertions and rendered light/dark desktop/mobile evidence cover every first-screen state.
- **Release Evidence:** Isolated local SvelteKit/Postgres/private-storage remote path with fake provider and deterministic clock.
- **Remaining Release Gap:** Real Better Auth/provider accounting is US027-T003.
- **Real-path Evidence:** Dynamic-stack browser journey plus database/storage assertions and no-content scan.
- **Fake/local-only Remainder:** Provider work is not started; allowance fixtures are deterministic.
- **Substitution Used:** Fake provider and sanitized campaign fixture.
- **Real-path Owner:** US027-T003.
- **Product Surface Evidence:** Required light/dark desktop/mobile artifacts under `docs/work/M002-US-023/evidence/`, followed by product-surface review.

**Goal:** Prove the UI promise that predictable denial happens before transfer.

**Scope:** Available, cross-campaign-reduced, known-insufficient, indeterminate, throttled, unavailable, non-member, and unauthenticated journeys; multipart/storage side-effect inspection.

**Non-goals:** Paid-provider execution or M002 completion claim.

**Dependencies:** US023-T002.

**Implementation Notes:** Use user-flow/BDD names and semantic locators; generated evidence must contain only sanitized content.

**Validation:** Focused isolated Playwright runs in both themes and desktop/mobile sizes, DB/storage assertions, no-overflow/accessibility checks, privacy scan, full fake E2E regression, CDLC/style checks.

**Definition of Done:** Terminal states and side effects pass; durable evidence receives a design/story product-surface verdict with no Critical/High finding; review/handoff/commit/cleanup completes.

**Risks / Assumptions:** Selecting a browser file alone must not be mistaken for byte transfer in assertions.

### US024-T003 — Orchestrate Retained-Audio Reservation, Recovery, And Deletion

- **Implementation Status:** Planned
- **Linked User Story:** US-024
- **Acceptance Criteria Covered:** AC1–AC4, AC8–AC10
- **Primary Skill / Focus:** `tdd`
- **Additional Concerns:** cross-context boundary, private storage, queue idempotency, deletion/abandonment
- **Context / Area:** Campaign Record upload/retry services and Session Processing start/retry APIs/adapters
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-advanced
- **Primary User Flow:** After validated upload, Campaign Record retains private audio and requests one atomic Session Processing reservation/job; denial becomes recoverable, renewal retries from retained audio, and deletion releases unused work.
- **Story Evidence:** Application and integration tests prove post-validation race, no re-upload recovery, duplicate retry safety, and deletion release.
- **Release Evidence:** Local private-storage/Postgres queue composition with fake provider dispatch.
- **Remaining Release Gap:** Worker usage reconciliation and real providers.
- **Real-path Evidence:** Stored-byte, multipart-temporary, reservation, queue, session-state, and deletion assertions.
- **Fake/local-only Remainder:** Provider outcomes.
- **Substitution Used:** Fake provider/worker completion.
- **Real-path Owner:** US024-T004 and US027-T002.
- **Product Surface Evidence:** Not applicable; UI is US024-T005/T006.

**Goal:** Make a lost allowance race recoverable without violating context ownership or private-audio lifecycle.

**Scope:** Trusted-upload completion, retained-audio reference, atomic start/retry command, allowance-unavailable session view, multipart cleanup handoff, renewal retry, deletion/abandonment release.

**Non-goals:** Provider usage mapping, operator UI, historical cleanup, or rendered evidence.

**Dependencies:** US024-T002.

**Implementation Notes:** Campaign Record calls Session Processing core APIs and never reads its tables. Retained accepted audio is distinct from multipart temporaries.

**Validation:** Red-green-refactor core/application tests, remote/integration tests over local storage/Postgres queue, duplicate delivery/retry, deletion race, boundaries, coverage, typecheck, lint.

**Definition of Done:** Accepted audio survives capacity denial and later retry without re-upload; unused reservation and deletion outcomes are idempotent; review/handoff/commit/cleanup completes.

**Risks / Assumptions:** Crash points between object retention and Session Processing call need explicit recoverable state evidence.

### US024-T004 — Reconcile Paid Processing Attempts Through The Worker Path

- **Implementation Status:** Planned
- **Linked User Story:** US-024
- **Acceptance Criteria Covered:** AC5–AC8
- **Primary Skill / Focus:** Backend integration focus
- **Relevant Installed Skills:** `tdd`
- **Additional Concerns:** worker lifecycle, provider metadata, cost/usage, observability, crash recovery, privacy
- **Context / Area:** Session Processing worker runtime, provider adapters, repositories, observability
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-advanced
- **Primary User Flow:** A reserved job dispatches audio and non-audio paid attempts; the worker reconciles each attempt exactly once on success/failure, releases before dispatch when appropriate, and holds unknown outcomes.
- **Story Evidence:** Deterministic provider outcomes prove paid retry/failure semantics and deployment/user accounting.
- **Release Evidence:** Local worker/Postgres/provider-adapter path with fake providers and real attempt repositories.
- **Remaining Release Gap:** Paid provider calls in US027-T001/T002.
- **Release-risk Review:** Required: the Task touches durable database, queue/worker runtime, provider adapters, cost/usage, observability, and privacy. Keep scope to accounting hooks and split if implementation expands into unrelated processing behavior.
- **Real-path Evidence:** Worker attempts, idempotency keys, usage rows, reservation state, failure class, and metadata-only logs.
- **Fake/local-only Remainder:** Provider responses are controlled fakes.
- **Substitution Used:** Fake Voxtral/Mistral outcomes including paid failure and unknown result.
- **Real-path Owner:** US027-T001/T002.
- **Product Surface Evidence:** Not applicable.

**Goal:** Ensure every cost-bearing attempt has one durable, privacy-safe accounting outcome.

**Scope:** Audio and campaign-log attempt hooks; success, paid failure, retry, pre-dispatch abandonment, duplicate delivery, unknown outcome, eventual reconciliation; metadata-only observability.

**Non-goals:** Provider pricing changes, full-recording quality, member/operator UI, or real paid calls.

**Dependencies:** US024-T002 and US024-T003.

**Implementation Notes:** Do not infer finalized usage from reservation estimates when provider usage is available. Preserve unknown rather than optimistic release.

**Validation:** TDD where adapters/contracts permit, worker integration matrix, crash/restart and duplicate delivery, privacy/no-content scan, broader integration regression, coverage, boundaries, typecheck, lint, worker build/smoke.

**Definition of Done:** Audio/non-audio accounting and reservation states are exact-once across all deterministic outcomes; required release-risk review passes; handoff/commit/cleanup completes.

**Risks / Assumptions:** Provider correlation can be absent on network failure; unknown state must still remain traceable by internal attempt ID.

### US024-T005 — Deliver Allowance Recovery States In Session Overview

- **Implementation Status:** Planned
- **Linked User Story:** US-024
- **Acceptance Criteria Covered:** AC1, AC3, AC4, AC9, AC10
- **Primary Skill / Focus:** `svelte-5`
- **Relevant Installed Skills:** `sveltekit`, `shadcn-svelte`
- **Additional Concerns:** accessibility, state vocabulary, mobile, privacy, style contract
- **Context / Area:** Campaign Record session view/remote mapping, processing-status organism, workspace template, session ledger row
- **Release-readiness Impact:** Uses fake/local only
- **Evidence Status:** Story-proven
- **Primary User Flow:** A member sees retained, reserving, active, allowance-unavailable, renewed, unknown, or ready states and retries from retained audio without a re-upload prompt.
- **Story Evidence:** Typed remote/component tests cover the full US-024 state matrix and consistent session-ledger vocabulary.
- **Release Evidence:** UI over local persisted state; terminal browser/side-effect evidence remains US024-T006.
- **Remaining Release Gap:** Browser recovery and real provider path.
- **Real-path Evidence:** Local remote-function integration without paid provider.
- **Fake/local-only Remainder:** Seeded rare states and fake worker transitions.
- **Substitution Used:** Sanitized state fixtures.
- **Real-path Owner:** US024-T006 and US027-T003.
- **Product Surface Evidence:** Task-local rendered fixtures; durable evidence in US024-T006.

**Goal:** Make retained-audio recovery obvious, calm, and action-focused in the existing Overview.

**Scope:** Member-safe state mapping, retry pending, renewal timing, deployment pause, unknown outcome, missing audio, ready-for-review, deletion/denial; accessible state rail and one primary action.

**Non-goals:** Monetary values, provider/queue detail, operator controls, or final screenshots.

**Dependencies:** US024-T003, US024-T004, [US-024 Design](../M002-US-024/DESIGN.md).

**Implementation Notes:** Do not duplicate status across banner/cards/pills/timeline. Preserve global Tailwind/style boundaries.

**Validation:** Component and remote integration tests, keyboard/status/disclosure semantics, light/dark fixture render, long/localized content, `npm run check`, lint/style contract, boundaries, build.

**Definition of Done:** Every designed state has one safe next action and hides operational internals; review/handoff/commit/cleanup completes.

**Risks / Assumptions:** Deployment-ceiling denial has no personal renewal time and needs distinct member copy.

### US024-T006 — Prove Retained-Audio Renewal And Recovery Journeys

- **Implementation Status:** Planned
- **Linked User Story:** US-024
- **Acceptance Criteria Covered:** AC1–AC10
- **Primary Skill / Focus:** `playwright-e2e`
- **Additional Concerns:** terminal side effects, concurrency, privacy, product-surface evidence, isolated runtime
- **Context / Area:** Feature-flow E2E and `docs/work/M002-US-024/evidence/`
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-advanced
- **Primary User Flow:** The member completes upload, loses a capacity race, sees retained recovery, advances the fake clock/availability, retries without re-upload, and reaches active/ready state with durable reservation/job/usage facts.
- **Story Evidence:** Browser UI and side-effect assertions cover recovery, deletion, paid fake retry, and denied access.
- **Release Evidence:** Isolated local SvelteKit/Postgres/private-storage/queue/worker path using fake providers.
- **Remaining Release Gap:** Gated paid providers in US027.
- **Release-risk Review:** Required if one spec starts app, DB, queue/worker, storage, browser, usage records, and privacy assertions; use reusable setup and keep scenario scopes bounded.
- **Real-path Evidence:** UI terminal states plus persisted audio/reservation/job/usage and multipart absence.
- **Fake/local-only Remainder:** Provider calls and clock renewal are deterministic.
- **Substitution Used:** Fake providers and controllable clock.
- **Real-path Owner:** US027-T002/T003.
- **Product Surface Evidence:** Sanitized light/dark desktop/mobile artifacts under `docs/work/M002-US-024/evidence/`, followed by final story review.

**Goal:** Prove recovery is a durable product flow, not a seeded screen.

**Scope:** Concurrency race, retained-audio state, renewal/retry without bytes, active/ready terminal state, deletion/release, member/non-member/unauthenticated privacy, full designed surface matrix.

**Non-goals:** Paid provider execution or full-recording quality.

**Dependencies:** US024-T005.

**Implementation Notes:** Assert transfer counts/storage keys, not only UI copy. Keep scenarios BDD/user-flow named.

**Validation:** Focused and full fake Playwright suites, Postgres/storage assertions, desktop/mobile both themes, accessibility/no-overflow/privacy checks, CDLC/style checks.

**Definition of Done:** Recovery reaches promised terminal state and side effects; product-surface review has no Critical/High finding; review/handoff/commit/cleanup completes.

**Risks / Assumptions:** Deterministic concurrency fixtures must still exercise the real transaction boundary, not bypass it with seeded outcomes.

### US025-T001 — Model Operator Grants And Provider-Independent Authority

- **Implementation Status:** Planned
- **Linked User Story:** US-025
- **Acceptance Criteria Covered:** AC1, AC2, AC4, AC7
- **Primary Skill / Focus:** `tdd`
- **Additional Concerns:** authorization, audit, revocation, campaign isolation
- **Context / Area:** `Membership and Access` core API/SPI, domain entities/events/policies/services/tests
- **Release-readiness Impact:** Uses fake/local only
- **Evidence Status:** Story-proven
- **Primary User Flow:** An authenticated person is granted or revoked global operator authority; operator-only commands resolve current authority while campaign-material access continues to require separate membership.
- **Story Evidence:** Core tests prove grant/revoke attribution, current-state resolution, idempotency, denial, and no campaign-role implication.
- **Release Evidence:** Core contract only.
- **Remaining Release Gap:** Durable Postgres/Better Auth integration in US025-T002.
- **Real-path Evidence:** Not applicable.
- **Fake/local-only Remainder:** Identity, grant repository, audit store.
- **Substitution Used:** Fake authenticated subject and repositories.
- **Real-path Owner:** US025-T002/T005.
- **Product Surface Evidence:** Not applicable.

**Goal:** Establish one auditable, revocable authority model independent from Better Auth roles and campaign membership.

**Scope:** Operator Grant value/entity, grant/revoke/resolve commands/queries, audit facts, authorization policy, stale/revoked behavior.

**Non-goals:** Persistence, bootstrap driver, operator UI, allowance override behavior, or campaign membership changes.

**Dependencies:** ADR-021.

**Implementation Notes:** Core consumes core-owned authenticated subject IDs; no Better Auth DTOs/imports.

**Validation:** Red-green-refactor authorization tests, duplicate grant/revoke, revoked next check, operator-vs-member matrix, coverage, boundaries, typecheck, lint.

**Definition of Done:** Authority and campaign access remain demonstrably orthogonal; review/handoff/commit/cleanup completes.

**Risks / Assumptions:** The initial operator cannot bootstrap through public self-service.

### US025-T002 — Persist Operator Grants And Provide Explicit Bootstrap

- **Implementation Status:** Planned
- **Linked User Story:** US-025
- **Acceptance Criteria Covered:** AC1, AC2, AC7
- **Primary Skill / Focus:** Database implementation focus
- **Relevant Installed Skills:** `tdd`
- **Additional Concerns:** secure command driver, Better Auth identity, audit, recovery procedure
- **Context / Area:** Membership and Access Drizzle schema/repository/wiring, administrative driver, integration tests
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-advanced
- **Primary User Flow:** An authorized local administrator grants an existing authenticated subject operator authority through an explicit command; the grant persists, resolves on the next request, and can be revoked/audited.
- **Story Evidence:** Integration tests prove durable grant/revoke/current authority and denial after revocation.
- **Release Evidence:** Better Auth subject identity mapped to Membership and Access Postgres records; explicit local bootstrap/recovery command.
- **Remaining Release Gap:** Operator remote/UI and browser privacy path.
- **Real-path Evidence:** Isolated Postgres migration plus masked command smoke using synthetic identity.
- **Fake/local-only Remainder:** Operator usage data and UI.
- **Substitution Used:** Synthetic authenticated subject; no fake authority repository.
- **Real-path Owner:** US025-T003/T005.
- **Product Surface Evidence:** Not applicable.

**Goal:** Make operator authority reachable, durable, revocable, audited, and safe to bootstrap.

**Scope:** Additive schema/repository, current-authority wiring, explicit non-public grant/revoke/bootstrap command, audit metadata, documented recovery path.

**Non-goals:** Public self-registration, Better Auth role customization, campaign grants, or allowance override UI.

**Dependencies:** US025-T001.

**Implementation Notes:** Administrative output must be metadata-only and must not echo secrets/session tokens.

**Validation:** Migration/integration tests, command smoke with masked output, restart/current-authority/revocation, campaign-access denial regression, privacy scan, boundaries, typecheck, lint.

**Definition of Done:** A synthetic Better Auth subject gains/loses only operator authority durably; audit is attributable; review/handoff/commit/cleanup completes.

**Risks / Assumptions:** Bootstrap authorization mechanism must use the accepted local operational posture and fail closed.

### US025-T003 — Implement Redacted Safety Queries, Overrides, And Ceiling Policy

- **Implementation Status:** Planned
- **Linked User Story:** US-025
- **Acceptance Criteria Covered:** AC1, AC3–AC7
- **Primary Skill / Focus:** `tdd`
- **Additional Concerns:** authorization, redaction, audit, concurrent ceiling state, separate policy action
- **Context / Area:** Session Processing operator APIs/application services plus Membership and Access authority port and remote driver contracts
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-advanced
- **Primary User Flow:** A current operator reads redacted usage/reservations, applies a reasoned one-attempt user override, and either starts within deployment headroom or remains hard-blocked; ceiling change is separate and audited.
- **Story Evidence:** Core/application tests prove redacted fields, authorization, one-attempt scope, required reason, ceiling non-bypass, revocation, and audit.
- **Release Evidence:** Local Postgres allowance/grant records through authenticated server driver APIs.
- **Remaining Release Gap:** Operator UI and real provider-derived usage.
- **Real-path Evidence:** Remote integration assertions over persisted grants, allowance, reservations, and audit facts.
- **Fake/local-only Remainder:** Seeded provider usage and no browser.
- **Substitution Used:** Seeded redacted usage/reservations.
- **Real-path Owner:** US025-T005 and US027-T003.
- **Product Surface Evidence:** Not applicable.

**Goal:** Expose only the operational facts and actions needed for safe spend control.

**Scope:** Operator authorization port, redacted query models, one-attempt override command, separate ceiling-policy command, reason/actor/audit, concurrent headroom recheck.

**Non-goals:** Campaign content/support tools, billing, permanent user exemption, or UI.

**Dependencies:** US023-T002, US024-T003, and US025-T002. Replacement capture and authoritative rolling enforcement must be executable before legacy quota removal.

**Implementation Notes:** Redacted references must support incident correlation without exposing private names/content. Re-check authority and ceiling at action time.

**Validation:** Red-green-refactor application tests, remote/Postgres integration, revoked/stale session denial, concurrent ceiling change, redaction/privacy scan, campaign access regression, coverage, boundaries, typecheck, lint.

**Definition of Done:** Operator actions are current-authority checked, scoped, durable, audited, and content-free; hard ceiling cannot be bypassed; review/handoff/commit/cleanup completes.

**Risks / Assumptions:** Currency/unit display is a driver concern; core stores integer minor units and currency metadata.

### US025-T004 — Deliver The Processing Safety Operational Ledger

- **Implementation Status:** Planned
- **Linked User Story:** US-025
- **Acceptance Criteria Covered:** AC1, AC3–AC8
- **Primary Skill / Focus:** `sveltekit`
- **Relevant Installed Skills:** `svelte-5`, `shadcn-svelte`
- **Additional Concerns:** security, accessibility, responsive ledger, privacy, stale authority
- **Context / Area:** Operator SvelteKit driver/surface, app-owned operational components, typed remote contracts
- **Release-readiness Impact:** Uses fake/local only
- **Evidence Status:** Story-proven
- **Primary User Flow:** The operator sees deployment safety and exceptions, confirms one-attempt override with reason, receives success/ceiling denial, and can inspect access/audit without campaign content.
- **Story Evidence:** Remote/component tests cover healthy, near/hard ceiling, override validation/result, revoked/non-operator, dependency failure, grant/revoke, and responsive structure.
- **Release Evidence:** UI over persisted local operator APIs; browser/security proof remains US025-T005.
- **Remaining Release Gap:** Better Auth browser authority/privacy and provider-derived usage.
- **Real-path Evidence:** Local SvelteKit remote integration; no provider.
- **Fake/local-only Remainder:** Seeded usage/reservation states.
- **Substitution Used:** Sanitized operational fixtures.
- **Real-path Owner:** US025-T005 and US027-T003.
- **Product Surface Evidence:** Task-local component fixtures; durable evidence in US025-T005.

**Goal:** Implement a flat, privacy-safe operational ledger rather than a generic admin dashboard.

**Scope:** Running head, ceiling summary, usage/reservation ledger, override confirmation, access/audit ledgers, non-operator/revoked/unavailable states, mobile row reflow.

**Non-goals:** Campaign navigation/content, pricing/billing, charts/KPI cards, public operator registration, or final screenshots.

**Dependencies:** US025-T003 and [US-025 Design](../M002-US-025/DESIGN.md).

**Implementation Notes:** Use app-owned Tailwind/shadcn primitives; no product global CSS. Remove loaded operational data immediately when authority is revoked.

**Validation:** Remote/component tests, dialog/focus return/keyboard semantics, responsive structured relationships, localization/contrast, style contract, typecheck, lint, boundaries, build.

**Definition of Done:** Every designed state and action is accessible, content-free, and consistent with Editorial Ledger operations; review/handoff/commit/cleanup completes.

**Risks / Assumptions:** Redacted identifiers need sufficient uniqueness without becoming reversible person/campaign identifiers.

### US025-T005 — Prove Operator Authority, Privacy, And Product-Surface Behavior

- **Implementation Status:** Planned
- **Linked User Story:** US-025
- **Acceptance Criteria Covered:** AC1–AC8
- **Primary Skill / Focus:** `playwright-e2e`
- **Additional Concerns:** Better Auth, security, durable audit, privacy, screenshots, runtime isolation
- **Context / Area:** Operator/campaign access feature-flow E2E and `docs/work/M002-US-025/evidence/`
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-advanced
- **Primary User Flow:** A real authenticated granted operator inspects redacted safety, confirms an override, sees durable audit, remains denied from campaign content, then loses operator access immediately after revocation.
- **Story Evidence:** Browser and database assertions prove the full authority/override/privacy flow and state matrix.
- **Release Evidence:** Local Better Auth/Postgres/operator remote/UI/audit and campaign-access denial path, using seeded usage but no paid provider.
- **Remaining Release Gap:** Provider-derived usage and final combined real path in US027-T003.
- **Release-risk Review:** Required: auth, database, browser authorization, audit/observability, privacy, and product-surface evidence are all in scope; scenarios must remain bounded.
- **Real-path Evidence:** Better Auth session, durable grant/override/revoke/audit rows, direct campaign denial, and metadata-only output.
- **Fake/local-only Remainder:** Usage/reservations are seeded.
- **Substitution Used:** Sanitized provider-usage facts.
- **Real-path Owner:** US027-T003.
- **Product Surface Evidence:** Sanitized light/dark desktop/mobile artifacts under `docs/work/M002-US-025/evidence/`, followed by story product-surface review.

**Goal:** Prove operational authority never becomes campaign authority.

**Scope:** Grant/bootstrap fixture, operator overview, override confirmation/result, hard-ceiling denial, audit, non-operator, revocation, campaign listing/direct-link denial, full rendered state matrix.

**Non-goals:** Real provider calls, billing, or production operator administration.

**Dependencies:** US025-T004.

**Implementation Notes:** Test current authority after revocation without relying on stale client state. Avoid stable private IDs in screenshots.

**Validation:** Isolated Better Auth Playwright flows, DB audit assertions, campaign material privacy assertions, both themes/desktop/mobile, accessibility/no-overflow/privacy scans, full fake E2E regression, CDLC/style checks.

**Definition of Done:** Authority/audit/denial side effects pass; product-surface review has no Critical/High finding; required release-risk review, handoff, commit, and cleanup complete.

**Risks / Assumptions:** The test bootstrap command must remain non-public and masked.

### US026-T001 — Migrate Reliable Usage And Remove Lifetime-Quota Enforcement

- **Implementation Status:** Planned
- **Linked User Story:** US-026
- **Acceptance Criteria Covered:** AC1, AC2, AC4–AC7
- **Primary Skill / Focus:** Database implementation focus
- **Relevant Installed Skills:** `tdd`
- **Additional Concerns:** rollout compatibility, idempotent backfill, rollback, observability
- **Context / Area:** Postgres migrations/backfill, Session Processing repositories, Campaign Record legacy upload enforcement/copy/tests
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-advanced
- **Primary User Flow:** An operator upgrades an existing local database; reliable usage is source-marked once, accepted-upload history remains but no longer denies processing, and ambiguous history is visible rather than guessed.
- **Story Evidence:** Migration/backfill tests prove exact-once reliable records, ambiguity handling, concurrency, and legacy quota non-enforcement.
- **Release Evidence:** Additive local Postgres migration and backward-compatible rollout/forward-repair path.
- **Remaining Release Gap:** Existing-environment rehearsal in US026-T003 and provider path in US027.
- **Real-path Evidence:** Migration applied/reapplied to old and current fixtures; application rollback/forward repair documented and checked.
- **Fake/local-only Remainder:** Synthetic historical rows represent production-shaped metadata.
- **Substitution Used:** Synthetic reliable/ambiguous provider history.
- **Real-path Owner:** US026-T003; future real records continue through US027.
- **Product Surface Evidence:** Not applicable.

**Goal:** Activate rolling enforcement without deleting history, guessing usage, or resurrecting the lifetime quota on rollback.

**Scope:** Source-marked backfill, ambiguous exception records, old quota service/SPI/result/UI-copy removal, compatibility ordering, rollback/forward-repair guide, migration tests.

**Non-goals:** Multipart cleanup, provider calls, full-recording backfill, or cloud migration.

**Dependencies:** US024-T002 and US025-T002.

**Implementation Notes:** Preserve accepted-upload rows as history. Do not derive minutes/cost from row count or recording size.

**Validation:** Red test proving fourth upload no longer denied, migration/backfill repeat/interruption/concurrency, rollback/forward repair, schema consistency, privacy scan, full unit/integration/component regressions, boundaries, typecheck, lint, build.

**Definition of Done:** No executable lifetime-quota check/copy remains; reliable history is exactly-once and ambiguity visible; review/handoff/commit/cleanup completes.

**Risks / Assumptions:** Some old provider facts will remain intentionally unbackfilled.

### US026-T002 — Reconcile And Clean Terminal Multipart Artifacts

- **Implementation Status:** Planned
- **Linked User Story:** US-026
- **Acceptance Criteria Covered:** AC3, AC5, AC7
- **Primary Skill / Focus:** Backend storage implementation focus
- **Relevant Installed Skills:** `tdd`
- **Additional Concerns:** private storage, idempotency, bounded cleanup, audit, data safety
- **Context / Area:** Campaign Record upload repository/object-storage SPI and local private-storage cleanup driver
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-advanced
- **Primary User Flow:** The operator runs bounded cleanup; rejected/aborted/expired multipart parts, including the diagnosed orphan, are removed and recorded while retained accepted audio remains.
- **Story Evidence:** Storage contract/integration tests prove classification, repetition, interruption, and accepted-audio preservation.
- **Release Evidence:** Local private-storage adapter and persisted upload-state cleanup path.
- **Remaining Release Gap:** Existing-environment rehearsal in US026-T003.
- **Real-path Evidence:** Synthetic terminal/accepted artifacts plus metadata-only cleanup report; diagnosed artifact handled only during authorized execution.
- **Fake/local-only Remainder:** Synthetic branches supplement the one diagnosed real artifact.
- **Substitution Used:** Temporary private-storage fixture tree.
- **Real-path Owner:** Same Task and US026-T003.
- **Product Surface Evidence:** Not applicable.

**Goal:** Remove terminal multipart waste without touching accepted private recordings.

**Scope:** Terminal/expiry classification, bounded scan, idempotent abort/delete, cleanup record, dry-run/summary behavior, interruption recovery, local adapter integration.

**Non-goals:** Retention-policy deletion of accepted audio, cloud object storage, or unrestricted filesystem cleanup.

**Dependencies:** US024-T003.

**Implementation Notes:** Operate only through Campaign Record-owned upload/storage contracts and canonical storage naming; never log paths that become private URLs.

**Validation:** Red-green storage contracts, integration matrix, repeated/interrupted cleanup, accepted-audio checksum/existence assertions, privacy scan, typecheck, lint, boundaries.

**Definition of Done:** Only terminal multipart artifacts are removed; cleanup is bounded/idempotent/audited; review/handoff/commit/cleanup completes before real existing-data execution.

**Risks / Assumptions:** The diagnosed artifact is not deleted until the implementation and dry-run evidence are reviewed.

### US026-T003 — Prove Idempotent Local Migration And Cleanup

- **Implementation Status:** Planned
- **Linked User Story:** US-026
- **Acceptance Criteria Covered:** AC1–AC7
- **Primary Skill / Focus:** Validation and operations focus
- **Additional Concerns:** existing data, rollback, backup, private storage, audit, runtime cleanup
- **Context / Area:** Local Postgres/private storage rehearsal and `docs/work/M002-US-026/evidence/`
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-proven
- **Primary User Flow:** The operator backs up/inspects metadata, applies migration/backfill, dry-runs then executes bounded cleanup, repeats both safely, verifies retained audio and diagnosed-orphan removal, and records content-safe results.
- **Story Evidence:** Repeatable operational evidence proves every US-026 criterion.
- **Release Evidence:** Accepted local Postgres/private-storage migration and cleanup path against existing-shaped data.
- **Remaining Release Gap:** None for US-026; paid provider accounting remains US027.
- **Release-risk Review:** Required: migration, database, private storage, operations/recovery, audit, and privacy are in scope.
- **Real-path Evidence:** Commands, counts, source markers, cleanup IDs, retained-audio integrity, rollback/forward-repair result, and no-content scan.
- **Fake/local-only Remainder:** Cloud object storage/migrations are out of scope.
- **Substitution Used:** Synthetic ambiguity cases supplement local existing data.
- **Real-path Owner:** Same Task.
- **Product Surface Evidence:** Not applicable.

**Goal:** Close the real local data/storage transition safely and visibly.

**Scope:** Backup/readiness check, existing-DB migration, backfill report, dry run, diagnosed orphan cleanup, repeat run, retained-audio integrity, rollback/forward repair, metadata-only evidence.

**Non-goals:** Paid providers, cloud storage, production backup policy, or deleting accepted audio.

**Dependencies:** US026-T001 and US026-T002.

**Implementation Notes:** Existing-data mutation requires an implementation-reviewed dry run and bounded command; do not inspect private content.

**Validation:** Isolated rehearsal first, then authorized local existing-data execution; migration/cleanup repeatability; backup/restore or forward-repair check; full regression; privacy scan; diff/CDLC checks.

**Definition of Done:** Reliable backfill and terminal cleanup are idempotent; diagnosed orphan is removed; accepted audio/history remains; required review/handoff/commit/runtime cleanup completes.

**Risks / Assumptions:** A backup/forward-repair point must exist before touching the developer's current database/storage.

### US027-T001 — Prove Real-Provider Usage Mapping At Adapter Boundaries

- **Implementation Status:** Planned
- **Linked User Story:** US-027
- **Acceptance Criteria Covered:** AC1–AC4, AC7
- **Primary Skill / Focus:** Backend provider integration focus
- **Additional Concerns:** explicit authorization/cost cap, usage fidelity, privacy, paid failure optionality
- **Context / Area:** Voxtral and Mistral Small provider adapters, gated integration specs, usage/reconciliation ports
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-advanced
- **Primary User Flow:** A bounded authorized provider request returns metadata-only usage that maps to exactly one audio or non-audio reconciliation fact without exposing generated content.
- **Story Evidence:** Adapter contract tests prove mapping, missing/partial usage, duplicate response, and controlled failure handling.
- **Release Evidence:** Explicitly gated/capped Voxtral and Mistral Small API calls at their adapter boundaries.
- **Remaining Release Gap:** Worker pipeline and authenticated browser terminal flow.
- **Real-path Evidence:** Provider/model, attempt IDs, processed duration/tokens/cost minor units, correlation/failure class, cap accounting, no-content logs.
- **Fake/local-only Remainder:** Queue, worker, storage, browser, and auth are outside this Task.
- **Substitution Used:** Bounded approved private fixture; paid failure injection optional under cap.
- **Real-path Owner:** US027-T002/T003.
- **Product Surface Evidence:** Not applicable.

**Goal:** Prove the accounting boundary before it is embedded in the full worker/browser path.

**Scope:** Separate gated Voxtral audio usage and Mistral token/cost mapping, success/available safe failure cases, exact-once reconciliation handoff, cumulative cap/stop conditions, metadata-only evidence.

**Non-goals:** Full pipeline, content-quality review, repeated paid failure when not authorized, or UI.

**Dependencies:** US024-T004 and US026-T001; fresh explicit execution authorization and cumulative cap at run time.

**Implementation Notes:** Ordinary validation must skip these specs. Never record transcript/Chronicle/prompt/provider payload content.

**Validation:** Default-gate skip test, focused fake contract tests, authorized gated provider specs, cap/attempt accounting, privacy scan, typecheck, lint.

**Definition of Done:** Both provider families produce reconcilable metadata through the accepted adapters; costs stay within cap; isolated artifacts are removed; review/handoff/commit completes.

**Risks / Assumptions:** Provider usage fields may be partial; mapping must preserve source quality rather than invent values.

### US027-T002 — Prove Isolated Worker-Pipeline Allowance Accounting

- **Implementation Status:** Planned
- **Linked User Story:** US-027
- **Acceptance Criteria Covered:** AC1–AC5, AC7, AC8
- **Primary Skill / Focus:** Backend runtime integration focus
- **Additional Concerns:** provider, Postgres, queue, worker/ffmpeg, private storage, cost, privacy, cleanup
- **Context / Area:** Isolated local Docker/OCI app-worker-Postgres-private-storage pipeline and evidence
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-advanced
- **Primary User Flow:** A seeded authenticated member/session with private retained audio creates one allowed reservation/job; the worker uses ffmpeg, Voxtral, and Mistral Small, reaches ready for review, and reconciles actual metadata once.
- **Story Evidence:** Pipeline assertions prove allowance/ceiling totals, job/attempt states, ready-for-review, and content-safe records.
- **Release Evidence:** Accepted local worker pipeline with real providers, private storage, Postgres queue/persistence, and container runtime.
- **Remaining Release Gap:** Normal browser upload/auth/access journey and final surface/privacy evidence in US027-T003.
- **Release-risk Review:** Required: provider, database, queue, worker, private storage, container runtime, cost/usage, observability, and privacy are in scope. This Task is allowed as a coherent pipeline gate only because US027-T001 separately proved provider mapping and prior Tasks proved each local behavior.
- **Real-path Evidence:** Container mode, fixture duration, job/attempt IDs, chunk/step counts, usage/cost, reservation/reconciliation states, ready terminal state, cleanup inventory.
- **Fake/local-only Remainder:** Browser/auth start may use seeded setup; no final user-flow claim.
- **Substitution Used:** Seeded member/session/retained audio; bounded approved fixture.
- **Real-path Owner:** US027-T003.
- **Product Surface Evidence:** Not applicable; no final UI claim.

**Goal:** Prove the paid worker path before combining it with browser/auth evidence.

**Scope:** Isolated stack, reservation/job, real chunking/transcription/generation, usage reconciliation, ready state, unknown/failure only when authorized, metadata evidence, resource cleanup.

**Non-goals:** Final member/operator browser claim, full-recording quality, cloud/production readiness.

**Dependencies:** US026-T003, US027-T001, fresh explicit authorization/cumulative cap.

**Implementation Notes:** Reuse the accepted gated harness; do not alter or stop the normal developer stack. Final evidence must not be the first proof of any release axis.

**Validation:** Container config/build/smoke, gated pipeline, DB/storage/queue/usage assertions, privacy scan, default fake regression, isolated resource inventory/cleanup, required mixed review.

**Definition of Done:** Worker pipeline reaches ready/reconciled exactly once within cap; content-safe evidence and cleanup pass; review/handoff/commit completes.

**Risks / Assumptions:** Paid failure/retry remains optional if the approved envelope does not cover it; deterministic fake coverage remains mandatory.

### US027-T003 — Prove The Gated Real-Provider Primary Flow And Final M002 Evidence

- **Implementation Status:** Planned
- **Linked User Story:** US-027
- **Acceptance Criteria Covered:** AC1–AC8; aggregates M002 success signals
- **Primary Skill / Focus:** `playwright-e2e`
- **Additional Concerns:** Better Auth, private upload, provider, database, queue/worker, operator privacy, product surface, cost cap, cleanup
- **Context / Area:** Gated real-provider Playwright flow, final M002 evidence/review, isolated runtime
- **Release-readiness Impact:** Summarizes evidence
- **Evidence Status:** Release-proven
- **Primary User Flow:** A real Better Auth invited member selects and uploads the approved bounded recording, sees allowance reservation/processing, reaches ready for review, and an operator sees only reconciled metadata while non-member/unauthenticated/operator-only callers remain denied from campaign content.
- **Story Evidence:** Browser flow proves terminal UI state, durable upload/job/material/usage/audit side effects, access denials, and normal fake-gate behavior.
- **Release Evidence:** Exact accepted local Docker/OCI app-worker-Postgres-private-storage-Better Auth-Voxtral-Mistral Small path with actual reconciliation and isolated cleanup.
- **Remaining Release Gap:** None for M002's accepted local claim; full-recording, cloud, TLS, backups, and production operations remain explicitly deferred.
- **Release-risk Review:** Required: this final gate spans all major release axes. It may aggregate only after US027-T001/T002 and same-story browser Tasks have already proven the constituent paths; it must not become the first implementation/proof of any axis.
- **Real-path Evidence:** Exact command/mode, authorized fixture/cap, identity/access path, stored bytes, queue/job/attempt/usage facts, generated-material structure metadata, terminal UI, privacy scan, resource cleanup.
- **Fake/local-only Remainder:** Paid failure injection may remain fake if not separately authorized; cloud/full-recording claims remain out of scope.
- **Substitution Used:** Bounded approved fixture and sanitized screenshots; private content is not committed.
- **Real-path Owner:** Same Task for accepted local M002 scope; explicit future gate for deferred claims.
- **Product Surface Evidence:** Reuse accepted US023/US024/US025 artifacts and add only sanitized final-flow frames needed for final review.

**Goal:** Close M002 with terminal real-path evidence rather than a reachable screen or fake-only accounting claim.

**Scope:** Authorized capped isolated run, Better Auth member upload, allowance/processing terminal flow, operator metadata, campaign denials, durable side effects, default-gate regression, privacy/redaction, final product-surface and release review, isolated cleanup.

**Non-goals:** Full-recording content-quality sign-off, paid failure injection outside cap, cloud deployment, billing, TLS/backups, or production sign-off.

**Dependencies:** US023-T003, US024-T006, US025-T005, US027-T002, fresh explicit provider authorization/cumulative cap.

**Implementation Notes:** The final Task aggregates earlier evidence and runs the one remaining combined flow; any new foundational defect routes back to the owning Task instead of being hidden here.

**Validation:** Gated Playwright real-provider flow, DB/storage/queue/usage/audit assertions, member/non-member/unauthenticated/operator access checks, full fake/default suite, typecheck/lint/boundaries/build/CDLC/style gates, no-content scan, final mixed/product-surface review, resource cleanup inventory.

**Definition of Done:** All M002 success signals trace to fresh evidence; final review has no unresolved Critical/High finding; M002 local-only boundary and deferred gaps are explicit; handoff, commit, and runtime/context cleanup complete.

**Risks / Assumptions:** A fresh paid run always requires current user authorization and cap accounting even though this Task is accepted in the plan.

## Deferred Work

- Billing, purchases, plans, invoices, pricing UI, per-campaign budgets, and permanent allowance exemptions.
- Full-recording content-quality claims beyond the explicitly approved bounded fixture.
- Hetzner/Cloudflare deployment, Redis, R2/Queues, TLS, backups, and production operations before M003 or a later accepted decision.
- Public operator enrollment, campaign access through operator authority, and private-content support tooling.

## Open Questions / Assumptions

- Exact allowance, ceiling, tolerance, throttle, and reconciliation-timeout values are bounded configuration; implementation must validate/fail closed without making the Task plan depend on one numeric value.
- Paid failure/retry execution remains optional and separately authorized; deterministic fake coverage is mandatory.
- Existing provider history may be ambiguous and remains visible instead of being guessed.
- The current normal developer stack may remain intentionally running; every isolated Task must document and remove only its own resources.

## Readiness

Planning review passed with no unresolved Critical, High, or Medium finding. The Task set is ready for implementation. Begin with `US024-T001`; `US025-T001` is the only intentionally parallel-safe starting Task. Exact operational values remain non-blocking configuration, and every paid-provider execution still requires fresh explicit authorization and cumulative cap accounting.
