# Tasks — M002 Transparent Processing Allowances And Complete Localization

## Source

- Milestone: [M002 — Tables Continue Processing Sessions Within Transparent Allowances](../../product/milestones/M002/M002.md)
- User Stories: [US-023](../../product/milestones/M002/user-stories/US-023-see-processing-availability-before-uploading.md), [US-024](../../product/milestones/M002/user-stories/US-024-process-retained-audio-within-rolling-allowance.md), [US-025](../../product/milestones/M002/user-stories/US-025-control-processing-spend-without-campaign-access.md), [US-026](../../product/milestones/M002/user-stories/US-026-migrate-allowance-data-and-clean-terminal-uploads.md), [US-027](../../product/milestones/M002/user-stories/US-027-prove-real-provider-allowance-accounting.md), [US-028](../../product/milestones/M002/user-stories/US-028-use-the-complete-app-in-french-or-english.md)
- Product direction: [Processing Allowance Direction](../../PRODUCT_DIRECTION.md#processing-allowance-direction), [Language And Localization Direction](../../PRODUCT_DIRECTION.md#language-and-localization-direction), [Design](../../DESIGN.md)
- Story design: [US-023 Design](../M002-US-023/DESIGN.md), [US-024 Design](../M002-US-024/DESIGN.md), [US-025 Design](../M002-US-025/DESIGN.md), [US-028 Design](../M002-US-028/DESIGN.md); design is not applicable to the backend-only US-026 and US-027 except for evidence that exercises the accepted member/operator surfaces.
- Architecture: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md), [ADR-021](../../decisions/ADR-021-replace-lifetime-upload-quota-with-rolling-processing-allowance.md), [ADR-022](../../decisions/ADR-022-adopt-paraglide-js-for-french-and-english-interface-localization.md)

## Planning Contract

- Session Processing owns rolling usage, reservations, reconciliation, processing-attempt idempotency, and the deployment monetary ceiling.
- Campaign Record owns advisory preflight composition, multipart/private-audio lifecycle, retained-audio recovery, and terminal cleanup.
- Membership and Access owns durable global Operator Grants. Better Auth establishes identity only; operator authority never grants campaign access.
- A one-attempt override may bypass user allowance only. The hard deployment ceiling requires a separate audited policy action.
- Default validation is fake/no-cost. Real Mistral execution is explicitly gated, authorized, cumulatively capped, metadata-only, and isolated.
- Paraglide resolves French/English interface locale at the SvelteKit request boundary with `cookie -> preferredLanguage -> baseLocale`, French base/fallback, stable unprefixed private URLs, and no database preference.
- App-owned copy and locale-sensitive formatting are localized at the presentation boundary; private/user-authored/generated content and core contracts remain locale-neutral and unchanged.
- The compiler/catalog and hardcoded-copy guard must be established before M002 adds new member/operator copy. No partially localized surface can satisfy M002.
- Each implementation Task ends with implementation review, handoff/state update, an intentional commit, and runtime/context cleanup before the next Task becomes active.

## Task Overview

| ID         | Task                                                               | Primary Skill / Focus                | Status   | Depends On                                                 | Main Validation                                         |
| ---------- | ------------------------------------------------------------------ | ------------------------------------ | -------- | ---------------------------------------------------------- | ------------------------------------------------------- |
| US024-T001 | Model rolling allowance, reservation, and reconciliation           | `tdd`                                | Complete | ADR-021                                                    | Core red-green-refactor and coverage                    |
| US024-T002 | Persist the allowance ledger and atomic reservation boundary       | Database implementation focus        | Complete | US024-T001                                                 | Postgres migration/concurrency integration              |
| US023-T001 | Compose advisory preflight and distinct request throttling         | `tdd`                                | Complete | US024-T001                                                 | Core/application and adapter contract tests             |
| US023-T002 | Deliver processing availability in the capture surface             | `sveltekit`                          | Complete | US023-T001, US024-T002, US028-T003                         | Remote integration and component tests                  |
| US023-T003 | Prove no-transfer preflight journeys and rendered states           | `playwright-e2e`                     | Complete | US023-T002                                                 | Terminal browser flow and desktop/mobile evidence       |
| US024-T003 | Orchestrate retained-audio reservation, recovery, and deletion     | `tdd`                                | Complete | US024-T002                                                 | Application/integration tests with fake adapters        |
| US024-T004 | Reconcile paid processing attempts through the worker path         | Backend integration focus            | Complete | US024-T002, US024-T003                                     | Worker/provider contract and idempotency integration    |
| US024-T005 | Deliver allowance recovery states in session Overview              | `svelte-5`                           | Complete | US024-T003, US024-T004, US028-T003                         | Component, accessibility, and style-contract tests      |
| US024-T006 | Prove retained-audio renewal and recovery journeys                 | `playwright-e2e`                     | Complete | US024-T005                                                 | Terminal browser flow and desktop/mobile evidence       |
| US025-T001 | Model Operator Grants and provider-independent authority           | `tdd`                                | Complete | ADR-021                                                    | Core authorization/audit red-green-refactor             |
| US025-T002 | Persist Operator Grants and provide explicit bootstrap             | Database implementation focus        | Complete | US025-T001                                                 | Postgres/auth integration and command smoke             |
| US025-T003 | Implement redacted safety queries, overrides, and ceiling policy   | `tdd`                                | Complete | US024-T002, US025-T002                                     | Application/security/integration tests                  |
| US025-T004 | Deliver the Processing Safety operational ledger                   | `sveltekit`                          | Complete | US025-T003, US028-T003                                     | Remote integration and component tests                  |
| US025-T005 | Prove operator authority, privacy, and product-surface behavior    | `playwright-e2e`                     | Complete | US025-T004                                                 | Better Auth browser/security and rendered evidence      |
| US026-T001 | Migrate reliable usage and remove lifetime-quota enforcement       | Database implementation focus        | Complete | US023-T002, US024-T003, US025-T002                         | Forward/rollback/backfill integration                   |
| US026-T002 | Reconcile and clean terminal multipart artifacts                   | Backend storage implementation focus | Complete | US024-T003                                                 | Private-storage cleanup integration                     |
| US026-T003 | Prove idempotent local migration and cleanup                       | Validation and operations focus      | Complete | US026-T001, US026-T002                                     | Existing-DB/local-storage rehearsal                     |
| US027-T001 | Prove real-provider usage mapping at adapter boundaries            | Backend provider integration focus   | Complete | US024-T004, US026-T001                                     | Gated Voxtral/Mistral adapter integration               |
| US027-T002 | Prove isolated worker-pipeline allowance accounting                | Backend runtime integration focus    | Complete | US026-T003, US027-T001                                     | Gated app/worker/Postgres/storage pipeline              |
| US027-T003 | Prove the gated real-provider primary flow and final M002 evidence | `playwright-e2e`                     | Complete | US023-T003, US024-T006, US025-T005, US027-T002, US028-T006 | Browser terminal flow, privacy, review, cleanup         |
| US028-T001 | Establish the Paraglide SvelteKit request-local runtime            | `sveltekit`                          | Complete | ADR-022                                                    | Build, middleware, SSR isolation integration            |
| US028-T002 | Establish complete catalogs, formatting, and copy guardrails       | `svelte-5`                           | Complete | US028-T001                                                 | Catalog compile, message contract, source guard         |
| US028-T003 | Deliver the shared language control and localized app foundation   | `shadcn-svelte`                      | Complete | US028-T002                                                 | Component, SSR, accessibility, persistence              |
| US028-T004 | Localize existing campaign and session workspace surfaces          | `svelte-5`                           | Complete | US028-T003                                                 | Component/route matrix and rendered fixtures            |
| US028-T005 | Protect active editors and private content during locale changes   | `svelte-5`                           | Complete | US028-T004                                                 | Editor interaction, formatting, unchanged-content tests |
| US028-T006 | Prove the complete dual-locale product surface and runtime         | `playwright-e2e`                     | Complete | US028-T005, US023-T003, US024-T006, US025-T005             | Terminal browser flows, privacy, rendered evidence      |

## Critical Path

```text
ADR-022 -> US028-T001 -> US028-T002 -> US028-T003 -> US028-T004 -> US028-T005
                                      |              |                 |
                                      |              |                 +---------------------> US028-T006
                                      |              +-> M002 UI Tasks -> same-story E2E ------/
US024-T001 -> US024-T002 -> US024-T003 -> US024-T004 -> US024-T005 -> US024-T006
                       \-> US023-T001 -> US023-T002 -> US023-T003
US025-T001 -> US025-T002 -> US025-T003 -> US025-T004 -> US025-T005
Replacement capture + authoritative reservation + operator persistence -> US026-T001 -> US026-T003
US024 retained audio ------------------------------------------------------> US026-T002 -/
US024 accounting + US026 -> US027-T001 -> US027-T002 ---------------------> US027-T003
US028-T006 ----------------------------------------------------------------/
```

`US028-T001` is the first localization Task and must precede new M002 presentation copy. `US024-T001` and `US025-T001` remain independent core starting Tasks. UI work begins only after its core/remote contracts and `US028-T003` are stable. No paid-provider Task runs before fake/default behavior, migration safety, cleanup, provider-adapter accounting, and dual-locale product behavior are proven.

## Acceptance-Criteria Coverage

Acceptance-criterion numbers refer to their order in each accepted User Story.

| Story  | Criteria | Owner Tasks                                    |
| ------ | -------- | ---------------------------------------------- |
| US-023 | AC1–AC7  | US023-T001, US023-T002, US023-T003, US026-T001 |
| US-024 | AC1–AC10 | US024-T001 through US024-T006, US026-T002      |
| US-025 | AC1–AC8  | US025-T001 through US025-T005                  |
| US-026 | AC1–AC7  | US026-T001 through US026-T003                  |
| US-027 | AC1–AC8  | US027-T001 through US027-T003                  |
| US-028 | AC1–AC10 | US028-T001 through US028-T006                  |

## Release Evidence Ledger

| Capability                     | Story Evidence                                     | Release Evidence                                                               | Planned Status                                   | Remaining Gap                                            | Owner Task                                     |
| ------------------------------ | -------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------ | -------------------------------------------------------- | ---------------------------------------------- |
| Rolling policy and concurrency | Fake-clock core and application behavior           | Transactional local Postgres ledger/reservation                                | Release-proven for accepted local scope          | None for accepted local scope                            | US024-T001/T002, US027-T003                    |
| Preflight and throttle         | Component and fake-stack no-transfer journeys      | Local Postgres-backed preflight/throttle through remote boundary               | Release-proven for accepted local scope          | None for accepted local scope                            | US023-T001–T003, US027-T003                    |
| Retained-audio recovery        | Fake-provider recovery and browser state           | Local Postgres/private-storage/queue recovery                                  | Release-proven for accepted local scope          | None for accepted local scope                            | US024-T003–T006, US027-T003                    |
| Operator authority and safety  | Core, component, and denied-flow behavior          | Better Auth identity plus durable Postgres grants/audit and remote UI          | Release-proven for accepted local scope          | None for accepted local scope                            | US025-T001–T005, US027-T003                    |
| Migration and cleanup          | Synthetic repeatability branches                   | Existing local Postgres/private-storage rehearsal including diagnosed orphan   | Release-proven for local migration/cleanup scope | None for US-026; cloud remains deferred                  | US026-T001–T003                                |
| Provider accounting            | Fake adapter contracts                             | Gated Voxtral/Mistral adapter, worker, and local container path                | Release-proven for accepted local scope          | Full-recording/cloud/production quality remains deferred | US027-T001–T003                                |
| Product surface                | Sanitized component fixtures                       | Durable light/dark desktop/mobile browser artifacts plus final review          | Release-proven for accepted local scope          | None for accepted local scope                            | US023-T003, US024-T006, US025-T005, US027-T003 |
| French/English interface       | Catalog, component, and sanitized surface fixtures | Request-local SvelteKit SSR/cookie/browser path with stable routes and privacy | Release-proven for accepted local scope          | Cross-device preference and additional locales deferred  | US028-T001–T006                                |

## Validation Substitution Ledger

| Substitution                                                            | Real Product Path                                                         | Owner Task / Gate                                               | Blocks Completion?                            |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------- | --------------------------------------------- |
| Fake clock and in-memory allowance/usage adapters                       | Real clock and transactional Postgres rolling ledger                      | US024-T002, US026-T003                                          | Yes                                           |
| Seeded allowance/reservation/operator states                            | Normal remote commands over persisted records and Better Auth identity    | US023-T003, US024-T006, US025-T005                              | Yes                                           |
| Fake processing providers for deterministic paid-failure/retry branches | Gated Voxtral/Mistral usage mapping and worker reconciliation             | US027-T001/T002                                                 | Yes                                           |
| Synthetic multipart directories                                         | Private local storage terminal uploads and diagnosed rejected orphan      | US026-T002/T003                                                 | Yes                                           |
| Sanitized campaign/operator UI fixtures                                 | Private production-shaped surfaces with content-safe evidence             | Same-story browser Tasks; final review in US027-T003            | Yes                                           |
| Seeded dual-locale workflow states                                      | Normal member/operator navigation through request-local Paraglide runtime | US028-T006; one supported locale is included in US027-T003      | Yes                                           |
| Bounded approved real-provider fixture                                  | Full multi-hour private recording                                         | Explicitly deferred; M002 does not claim full-recording quality | No for M002; yes for any full-recording claim |

## Tasks

### US024-T001 — Model Rolling Allowance, Reservation, And Reconciliation

- **Implementation Status:** Complete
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

**Validation Evidence:** Passed on 2026-07-18. Red/green/refactor evidence covers the missing allowance core, mismatched-person unknown transition, and non-audio reservation carrying audio units. Nineteen focused tests prove integer values, operational policy input, exact rolling boundary/renewal, cross-campaign user scope, active/unknown/released reservations, deployment-wide cost, one-attempt override scope, concurrent reservation serialization, duplicate/conflicting commands, paid failed attempts/retries, non-audio cost, idempotent release, unknown-outcome retention, derived attempt keys, and redacted inspection. The full framework-free suite passes 246 tests across 28 files; coverage passes at 86.31% statements, 76.60% branches, 87.13% functions, and 86.24% lines. `npm run check`, `npm run lint`, `npm run check:boundaries`, and `npm run build` pass. The [US024-T001 implementation review](../M002-US-024/evidence/US024-T001-implementation-review.md) found no unresolved Critical, High, or Medium issue and records the transactional Postgres/runtime gap owned by T002. No provider or UI path ran.

**Risks / Assumptions:** Reservation sizing tolerance is configuration; its exact value is not hardcoded into the domain model.

### US024-T002 — Persist The Allowance Ledger And Atomic Reservation Boundary

- **Implementation Status:** Complete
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
- **Substitution Used:** Metadata-only durable attempt authorization; queue/provider dispatch remains in US024-T003/T004.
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

**Validation Evidence:** Passed on 2026-07-18. The additive `0020` migration and Drizzle schema add policy, deployment/user lock scopes, reservation, durable attempt, and reconciled usage records with integer units, non-negative checks, unique idempotency constraints, and no private-content fields. Seven default PGlite tests cover migration/privacy shape, policy wiring, user/deployment races, restart-safe reserve/reconcile/release/unknown transitions, exact-once usage, and rollback when the durable attempt cannot commit. The explicitly gated suite passed all eight tests against isolated Postgres 16 using two independent connection pools; exactly one reservation/attempt won both the same-user audio race and the cross-user deployment-ceiling race. The full integration suite passes 253 tests across 39 files with three intentional skips. `npm run check`, `npm run lint`, `npm run check:boundaries`, the repository migration check, and `npm run build` pass. The [US024-T002 implementation review](../M002-US-024/evidence/US024-T002-implementation-review.md) records no unresolved Critical, High, or Medium issue and one Low caveat that the real-Postgres race remains an explicit environment-gated command. No UI or provider path ran.

**Risks / Assumptions:** The adapter's deployment-before-user lock order is part of the proven consistency contract and must remain stable when T003 adds queue composition. The real-Postgres race stays explicitly gated.

### US023-T001 — Compose Advisory Preflight And Distinct Request Throttling

- **Implementation Status:** Complete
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

**Validation Evidence:** Passed on 2026-07-18. Eight focused application cases prove authorized caller-only availability, cross-campaign composition, indeterminate duration, concealed non-member denial, no-transfer known insufficiency, throttle-before-allowance, content-safe outage mapping, distinct retry actions, and invalid-estimate rejection. The availability adapter passes two caller-only/cross-campaign cases. The additive `0025` migration and three default PGlite cases prove a content-free person/action throttle, exact expiry, and atomic per-action concurrency; the explicitly gated PostgreSQL 17 case passes across two independent pools with exactly one winner. Typed upload/retry remote mappings and runtime defaults/fail-closed configuration pass. Full unit coverage passes 304 tests at 85.89% statements, 76.20% branches, 87.75% functions, and 86.10% lines; full integration passes 294 tests with eight intentional skips. Check, lint, zero style/copy debt, 842-message i18n catalogs, migrations, boundaries, app/worker builds, CDLC, and diff hygiene pass. The [US023-T001 implementation review](../M002-US-023/evidence/US023-T001-implementation-review.md) records no unresolved Critical, High, or Medium issue. No UI evidence or provider path ran.

**Risks / Assumptions:** Postgres throttle behavior is for the accepted local/Hetzner posture, not a high-scale throughput claim.

### US023-T002 — Deliver Processing Availability In The Capture Surface

- **Implementation Status:** Complete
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

**Dependencies:** US023-T001, US024-T002, US028-T003, [US-023 Design](../M002-US-023/DESIGN.md), and [US-028 Design](../M002-US-028/DESIGN.md).

**Implementation Notes:** Preserve the existing Editorial Ledger session running head and global style guardrail; do not reintroduce product selectors in global CSS. Add French and English Paraglide messages for every new app-owned state and pass private filenames/metadata only as unchanged parameters.

**Validation:** Focused remote integration/component tests in French and English, keyboard/focus/status semantics, long filename/localized timing, unchanged private values, light/dark fixture render, catalog/copy guard, `npm run check`, lint/style contract, boundaries, and build.

**Definition of Done:** All designed states render through typed remote contracts and no known denial exposes upload initiation; review/handoff/commit/cleanup completes.

**Validation Evidence:** Passed on 2026-07-18. Thirteen focused upload-remote cases, one persisted cross-campaign allowance/throttle integration, and eight Task-owned component cases cover the accepted state matrix, advisory preflight refresh, no-start known insufficiency, preserved throttled/dependency selection, localized timing, focus, long filenames, mobile overflow, post-selection access concealment, and accepted-upload replacement. Full unit coverage passes 304 tests at 85.89% statements, 76.20% branches, 87.75% functions, and 86.10% lines; full integration passes 298 tests with eight intentional skips; all 187 default component tests pass with four intentional evidence gates. Check, lint, zero style/copy debt, the 868-message catalog, migrations, boundaries, E2E harness, app/worker builds, CDLC, and diff hygiene pass. The [implementation review](../M002-US-023/evidence/US023-T002-implementation-review.md) records no unresolved Critical, High, or Medium finding. Final full-resolution surface and terminal stored-byte proof remain `US023-T003`; no paid provider ran.

**Risks / Assumptions:** Browser media duration can be absent or inaccurate and must remain labeled approximate.

### US023-T003 — Prove No-Transfer Preflight Journeys And Rendered States

- **Implementation Status:** Complete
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

**Validation Evidence:** Passed on 2026-07-18. One focused isolated production-stack browser journey exercises allowed, cross-campaign known-insufficient, over-threshold accepted-history, throttled, dependency-unavailable, indeterminate, non-member, and unauthenticated paths through SvelteKit/PostgreSQL/private storage with a fake provider. Exact accepted bytes/hash, retained rows, one attempt, and multipart removal pass; every denied/recoverable target session has zero transfer rows and unchanged storage. The full default fake suite passes 58 tests with four intentional gates. Six full-resolution desktop/mobile, light/dark, English/French artifacts and the [final implementation/product-surface review](../M002-US-023/evidence/US023-T003-final-implementation-and-product-surface-review.md) close US-023 without a Critical or High finding. Check, lint, zero style/copy debt, 868-message catalogs, boundaries, E2E harness, app/worker builds, CDLC, and isolated cleanup pass. No paid provider ran.

**Risks / Assumptions:** Selecting a browser file alone must not be mistaken for byte transfer in assertions.

### US024-T003 — Orchestrate Retained-Audio Reservation, Recovery, And Deletion

- **Implementation Status:** Complete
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

**Validation Evidence:** Passed on 2026-07-18. Red/green/refactor evidence covers the missing retained-audio activation and recovery APIs, post-retention Session Processing outage, and replay of abandonment after a durable Campaign Record deletion. The full unit/coverage suite passes 262 tests across 30 files at 85.50% statements, 76.00% branches, 86.80% functions, and 85.42% lines. The full integration suite passes 260 tests across 41 files with four intentional/environment-gated skips; an explicit isolated PostgreSQL 16 run passes 14 ledger/activation tests, including the concurrent last-capacity race. A private-filesystem/Postgres flow proves validated retained bytes survive denial, multipart temporaries are removed, renewal retries without byte transfer, duplicate retries are safe, and queued deletion creates cleanup intent while releasing the reservation exactly once. Check, lint, boundaries, app/worker builds, Compose config, and fail-closed runtime configuration tests pass. No paid provider ran. The [US024-T003 implementation review](../M002-US-024/evidence/US024-T003-implementation-review.md) records no Critical or High implementation finding; one pre-existing Medium component-assertion localization drift remains owned by `US028-T006`. Product-surface evidence is not applicable.

### US024-T004 — Reconcile Paid Processing Attempts Through The Worker Path

- **Implementation Status:** Complete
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

**Validation Evidence:** Passed on 2026-07-18. Red/green/refactor evidence adds provider-attempt preparation/settlement, no automatic retry for unknown accounting, transcript and campaign-log restart markers, claimed-work abandonment, and atomic dispatch/abandonment arbitration. The full unit suite passes 266 tests across 30 files; coverage is 85.41% statements, 75.74% branches, 86.91% functions, and 85.34% lines. The full integration suite passes 274 tests across 42 files with five intentional/environment-gated skips; an explicit isolated PostgreSQL 16 run passes all nine focused accounting tests. The deterministic matrix covers successful audio/non-audio usage, paid failures and retries, pre-dispatch release, unknown retention and late reconciliation, lease-expiry recovery, stored-material restart, deletion, duplicate settlement, and the dispatch/release race. The built worker completes a fake-provider/private-storage smoke against isolated Postgres. Check, lint, boundaries, app/worker builds, Compose config, and privacy/no-content assertions pass. No paid provider ran. The [US024-T004 implementation review](../M002-US-024/evidence/US024-T004-implementation-review.md) records no unresolved Critical, High, or Medium finding; product-surface evidence is not applicable.

### US024-T005 — Deliver Allowance Recovery States In Session Overview

- **Implementation Status:** Complete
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

**Dependencies:** US024-T003, US024-T004, US028-T003, [US-024 Design](../M002-US-024/DESIGN.md), and [US-028 Design](../M002-US-028/DESIGN.md).

**Implementation Notes:** Do not duplicate status across banner/cards/pills/timeline. Preserve global Tailwind/style boundaries. Add French and English Paraglide messages for each member-safe state while leaving session names, uploaded-audio facts, and generated material unchanged.

**Validation:** Component and remote integration tests in French and English, keyboard/status/disclosure semantics, unchanged private/generated values, light/dark fixture render, long localized content, catalog/copy guard, `npm run check`, lint/style contract, boundaries, and build.

**Definition of Done:** Every designed state has one safe next action and hides operational internals; review/handoff/commit/cleanup completes.

**Risks / Assumptions:** Deployment-ceiling denial has no personal renewal time and needs distinct member copy.

**Validation Evidence:** Passed on 2026-07-18. Framework-free red/green tests add a safe persisted activation inspection API and authorized Campaign Record projection; raw failure classes become member-safe reconciliation attention and do not cross the remote boundary. The processing-status, session-ledger, workspace-retry, and light/dark rendered-fixture matrix passes 38 task-owned component cases in English and French. A real migrated local database/private-filesystem flow proves the persisted denial and renewed eligibility projection before retained-byte retry. The full unit coverage suite passes 269 tests across 30 files at 85.46% statements, 75.96% branches, 87.04% functions, and 85.39% lines; the full integration suite passes 275 tests across 42 files with five intentional/environment-gated skips. Check, lint, zero style/copy debt, the 733-message compatible catalog contract, boundaries, and build pass. Two sanitized task-local renders and the [implementation/product-surface review](../M002-US-024/evidence/US024-T005-implementation-and-surface-review.md) have no unresolved Critical, High, or Medium finding. `US024-T006` retains ownership of terminal browser/side-effect evidence and final screenshots. No paid provider ran.

### US024-T006 — Prove Retained-Audio Renewal And Recovery Journeys

- **Implementation Status:** Complete
- **Linked User Story:** US-024
- **Acceptance Criteria Covered:** AC1–AC10
- **Primary Skill / Focus:** `playwright-e2e`
- **Additional Concerns:** terminal side effects, concurrency, privacy, product-surface evidence, isolated runtime
- **Context / Area:** Feature-flow E2E and `docs/work/M002-US-024/evidence/`
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-advanced
- **Primary User Flow:** The member completes upload, loses a capacity race, sees retained recovery, waits through a compact real renewal boundary, retries without re-upload, and reaches active/ready state with durable reservation/job/usage facts.
- **Story Evidence:** Browser UI and side-effect assertions cover recovery, deletion, deterministic-provider retry, and denied access.
- **Release Evidence:** Isolated local SvelteKit/Postgres/private-storage/queue/worker path using fake providers.
- **Remaining Release Gap:** Gated paid providers in US027.
- **Release-risk Review:** Required if one spec starts app, DB, queue/worker, storage, browser, usage records, and privacy assertions; use reusable setup and keep scenario scopes bounded.
- **Real-path Evidence:** UI terminal states plus persisted audio/reservation/job/usage and multipart absence.
- **Fake/local-only Remainder:** Provider calls are deterministic and renewal uses an eight-second isolated policy window.
- **Substitution Used:** Fake transcription/campaign-log providers and compact isolated policy configuration.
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

**Validation Evidence:** Passed on 2026-07-18. One isolated browser journey exercises the normal multipart upload/finalization boundary while reliable competing usage arrives during transfer, then proves retained private bytes and hash, absent multipart temporaries, no denial-time queue job, wall-clock renewal, one retained-byte retry, one completed worker job, current provider-attempt usage, ready Chronicle reload, non-member/unauthenticated privacy, and active deletion with exact queue/reservation/reference/cleanup side effects. Four reviewed English/French, light/dark, desktop/mobile artifacts and the [final implementation/product-surface review](../M002-US-024/evidence/US024-T006-final-implementation-and-product-surface-review.md) record no unresolved Critical or High finding. The isolated journey passes in 34.1 seconds; the complete default fake Playwright suite passes 58 tests in 33.9 seconds with two intentional runtime/provider skips. Unit coverage passes 269 tests at 85.46% statements, 75.96% branches, 87.04% functions, and 85.39% lines; integration passes 275 tests with five intentional/environment-gated skips. Both Task-owned component regressions, check, lint, zero style/copy debt, the 733-message catalog contract, boundaries, CDLC validation, application build, and worker build pass. The aggregate component run retains the documented Low shared-Chromium duration caveat. No paid provider ran.

### US025-T001 — Model Operator Grants And Provider-Independent Authority

- **Implementation Status:** Complete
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

**Validation Evidence:** Passed on 2026-07-18. Thirteen focused Operator Grant tests prove attributed grant/revoke/regrant revisions, all operator-action decisions, duplicate and concurrent-duplicate idempotency, deny-after-revocation, revoke-during-write fail-closed behavior, domain validation, and the operator/member access matrix. The future persistence transaction is required by the core SPI to compare both target and administrative-actor grant revisions while saving the grant and audit fact atomically. Full unit coverage passes 282 tests across 31 files at 85.75% statements, 76.49% branches, 87.13% functions, and 85.69% lines. Check, lint, zero style/copy debt, the 733-message catalog contract, dependency boundaries, and `git diff --check` pass. The [implementation review](../M002-US-025/evidence/US025-T001-implementation-review.md) records no unresolved Critical, High, or Medium finding. Persistence, bootstrap/recovery, and Better Auth subject integration remain explicitly assigned to T002.

### US025-T002 — Persist Operator Grants And Provide Explicit Bootstrap

- **Implementation Status:** Complete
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

**Validation Evidence:** Passed on 2026-07-18. The additive grant/audit/global-lock schema, transactional Drizzle adapter, current runtime wiring, fixed administrative command, and [bootstrap/recovery runbook](../M002-US-025/OPERATOR_GRANT_RUNBOOK.md) are implemented. Eight default persistence cases and all nine explicitly gated isolated PostgreSQL 16 cases pass, including migration reapplication, globally serialized first bootstrap, existing Better Auth subject enforcement, restart/current authority, concurrent duplicate grant idempotency, durable revocation/recovery, campaign access denial, and executable metadata-only output with fully redacted identities. Full integration passes 283 tests with six intentional/environment-gated skips; full unit coverage passes 282 tests at 85.74% statements, 76.45% branches, 87.15% functions, and 85.67% lines. Check, lint, zero style/copy debt, the 733-message catalog contract, boundaries, app/worker builds, Compose config, CDLC validation, and diff hygiene pass. The [implementation review](../M002-US-025/evidence/US025-T002-implementation-review.md) records no unresolved Critical, High, or Medium finding. No paid provider ran.

### US025-T003 — Implement Redacted Safety Queries, Overrides, And Ceiling Policy

- **Implementation Status:** Complete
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

**Validation Evidence:** Passed on 2026-07-18. Session Processing now exposes current-authority-checked redacted safety queries, one-attempt override authorization/consumption, and a separate revisioned ceiling-policy command through authenticated remote handlers and additive PostgreSQL records. Stable HMAC person/job/attempt references reveal no campaign content. Deployment scope/policy locks recheck current headroom, running allowance services read durable policy in the reservation transaction, and startup defaults cannot overwrite operator changes. Six focused core cases, four default integration cases, and all five explicitly gated isolated PostgreSQL 17 cases pass. Full coverage passes 288 tests at 85.63% statements, 75.87% branches, 87.35% functions, and 85.85% lines; full integration passes 287 tests with seven intentional/environment-gated skips. Check, lint, zero style/copy debt, the 733-message catalog, boundaries, app/worker builds, CDLC validation, and diff hygiene pass. The [implementation review](../M002-US-025/evidence/US025-T003-implementation-review.md) records no unresolved Critical, High, or Medium finding. No paid provider ran.

### US025-T004 — Deliver The Processing Safety Operational Ledger

- **Implementation Status:** Complete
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

**Dependencies:** US025-T003, US028-T003, [US-025 Design](../M002-US-025/DESIGN.md), and [US-028 Design](../M002-US-028/DESIGN.md).

**Implementation Notes:** Use app-owned Tailwind/shadcn primitives; no product global CSS. Remove loaded operational data immediately when authority is revoked. Add complete French and English Paraglide messages; redacted identifiers and provider/usage facts remain untranslated parameters.

**Validation:** French/English remote and component tests, dialog/focus return/keyboard semantics, responsive structured relationships, unchanged redacted/provider facts, catalog/copy guard, contrast, style contract, typecheck, lint, boundaries, and build.

**Definition of Done:** Every designed state and action is accessible, content-free, and consistent with Editorial Ledger operations; review/handoff/commit/cleanup completes.

**Risks / Assumptions:** Redacted identifiers need sufficient uniqueness without becoming reversible person/campaign identifiers.

**Validation Evidence:** Passed on 2026-07-18. The localized Processing Safety route now composes an Editorial Ledger running head, deployment ceiling summary, flat usage/reservation rows, operator access and audit ledgers, required-reason one-attempt override confirmation, separately confirmed ceiling-policy action, and confirmed grant/revoke actions. Current authority is enforced by Membership and Access at every query/action boundary; access and safety references share stable HMAC redaction, dependency/action failures remain content-safe, and successful self-revocation immediately removes loaded facts from the visual and accessibility trees. Focused component validation passes 11 cases with two evidence captures gated by default and all 13 with evidence enabled. The full unit/coverage suite passes 290 tests at 85.69% statements, 75.94% branches, 87.59% functions, and 85.91% lines; the full integration suite passes 288 tests with seven intentional/environment-gated skips. Check, lint, zero style/copy debt, the 842-message catalog contract, boundaries, app/worker builds, and diff hygiene pass. The [implementation review](../M002-US-025/evidence/US025-T004-implementation-review.md) records no unresolved Critical, High, or Medium finding and preserves final production-stack screenshots/security proof for `US025-T005`. No paid provider ran.

### US025-T005 — Prove Operator Authority, Privacy, And Product-Surface Behavior

- **Implementation Status:** Complete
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

**Validation Evidence:** Passed on 2026-07-18. One isolated production-build Playwright journey uses real Better Auth sessions and PostgreSQL persistence to prove masked administrative bootstrap, redacted near-ceiling inspection, required one-attempt reason, durable authorized override, separate ceiling revision, hard-ceiling non-bypass, attributed UI/database audit facts, no operator campaign membership, listing/direct-link concealment, non-operator denial, confirmed self-revocation, immediate accessibility-tree fact removal, and denial on reload. The journey passes in 17.2 seconds with fake AI adapters and removes its container, volume, network, and private-storage runtime. It exposed and closed a stale remote-query projection defect plus an off-viewport terminal-focus defect. The full default fake E2E command exits successfully across 61 discovered cases with explicit real-runtime/provider cases gated. Focused component validation passes 11 cases with two evidence captures skipped; full coverage passes 290 tests at 85.69% statements, 75.94% branches, 87.59% functions, and 85.91% lines; full integration passes 288 tests with seven intentional/environment-gated skips. Typecheck, lint, zero style/copy debt, the 842-message catalog contract, boundaries, and app/worker builds pass. Five sanitized desktop/mobile, light/dark, English/French artifacts and the [final implementation/product-surface review](../M002-US-025/evidence/US025-T005-final-implementation-and-product-surface-review.md) close US-025 without a Critical, High, or Medium finding. No paid provider ran.

**Risks / Assumptions:** The test bootstrap command must remain non-public and masked.

### US026-T001 — Migrate Reliable Usage And Remove Lifetime-Quota Enforcement

- **Implementation Status:** Complete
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

**Validation Evidence:** Passed on 2026-07-18. Migration `0026` preserves accepted uploads as history and provides an always-empty, write-forwarding compatibility table so a rolled-back binary cannot reactivate the lifetime counter. The core/SPI/remote/UI/catalog enforcement path is removed while old rejected rows remain readable. Fourteen classifier cases and six default PGlite branches prove conservative reliable/ambiguous classification, one-time duration rounding, exact-once markers, replay, bounded resume, and already-accounted behavior. The explicitly gated PostgreSQL 17 suite passed four cases twice, including migration replay and independent-runner serialization. Full unit coverage passes 317 tests at 86.20% statements, 76.66% branches, 88.42% functions, and 86.37% lines; full integration passes 301 tests with nine intentional skips; component validation passes 187 tests with four evidence skips. All 32 session-workspace Playwright journeys pass, including isolated fourth-upload success and stale-source protection. Check, lint, zero style/copy debt, the 867-message catalog contract, boundaries, app/worker builds, migration/schema checks, and diff hygiene pass. The [implementation review](../M002-US-026/evidence/US026-T001-implementation-review.md) records no unresolved Critical, High, or Medium issue and one Low local-scale scan caveat. No paid provider or private content inspection ran.

**Risks / Assumptions:** Some old provider facts remain intentionally ambiguous. Batches cap mutations at 1,000 sources but materialize historical metadata for the accepted local prototype; cursor-based scanning is required before broader production scale.

### US026-T002 — Reconcile And Clean Terminal Multipart Artifacts

- **Implementation Status:** Complete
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

**Validation Evidence:** Passed on 2026-07-18. Eight core cases and three storage/database integration cases prove terminal/expiry classification, strict bounds, side-effect-free dry-run, same-source de-duplication, durable cursor progress, retry after failure, missing-artifact idempotency, and replay. The local private-storage adapter removes only canonical `.multipart/<upload-attempt-id>` directories; an accepted retained object outside that namespace remains byte-for-byte and hash-identical. Cleanup markers and the command output contain aggregate/source-safe metadata only. Full unit coverage passes 325 tests at 86.46% statements, 76.99% branches, 88.57% functions, and 86.61% lines; full integration passes 304 tests with nine intentional skips. Check, lint, zero style/copy debt, the 867-message catalog contract, boundaries, app/worker builds, migration checks, privacy scans, and the [implementation review](../M002-US-026/evidence/US026-T002-implementation-review.md) pass without an unresolved Critical, High, or Medium finding. No paid provider or private content inspection ran.

**Risks / Assumptions:** Concurrent operator runs are deletion-safe and marker-idempotent but can produce racing per-run aggregate counts; the accepted local path assumes one cleanup runner. The diagnosed artifact is not deleted until `US026-T003` records the reviewed dry-run and backup/forward-repair point.

### US026-T003 — Prove Idempotent Local Migration And Cleanup

- **Implementation Status:** Complete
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

**Validation Evidence:** Passed on 2026-07-18. An isolated PostgreSQL 17/private-storage clone rehearsal and the existing local stack each applied migrations `0020`–`0027` once and zero on replay. Backfill recorded two reliable sources exactly once, preserved eight `missing_cost` ambiguities without guessing, and processed zero on replay. Dry-run changed nothing; execute removed exactly one diagnosed terminal multipart artifact; replay removed zero. The compatibility lifetime-count table remains empty, three accepted-history records remain, and two retained files remain at 611,003,747 bytes with a matching combined fingerprint. A verified PostgreSQL dump and storage snapshot preceded live mutation; a transaction-scoped previous-binary insert proved forward compatibility and rollback. Full validation passes 325 unit/coverage tests, 304 integration tests with nine intentional skips, 187 component tests with four evidence gates, and the 58-pass/four-gate fake Playwright suite. App HTTP, PostgreSQL health, non-empty worker artifact/liveness, disabled provider flags, privacy checks, and replay pass. The focused read-only localization regression passes five journeys while preserving all eleven screenshot hashes. The [operational evidence](../M002-US-026/evidence/US026-T003-local-migration-and-cleanup-evidence.md), [release-risk review](../M002-US-026/evidence/US026-T003-release-risk-review.md), and [disk-pressure retrospective](../M002-US-026/evidence/US026-T003-disk-pressure-retrospective.md) record the result without private content. No paid provider ran.

**Risks / Assumptions:** The Docker data volume is capacity-sensitive, so measured headroom and filesystem I/O stop conditions are now mandatory. The accepted local path assumes one cleanup runner for precise aggregates. Ambiguous history remains explicit and must not be estimated from upload count, file size, or duration. Cloud storage and production backup operations remain deferred.

### US027-T001 — Prove Real-Provider Usage Mapping At Adapter Boundaries

- **Implementation Status:** Complete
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

**Implementation Readiness Evidence:** Deterministic preparation passed on 2026-07-18. Provider fields are mapped independently without fallback estimates; valid usage/correlation survives redacted paid-response failures; client request IDs are not provider correlation; audio overlap and request-local cumulative rounding are included; cached prompt pricing is explicit runtime configuration; migration `0028` persists total/cached token metadata. Full unit coverage passes 325 tests; full integration passes 311 tests with ten intentional skips; check, lint, zero style/copy debt, the 867-message catalog, migrations, boundaries, app/worker builds, CDLC, diff hygiene, the [readiness contract](../M002-US-027/evidence/US027-T001-deterministic-readiness.md), and the [implementation review](../M002-US-027/evidence/US027-T001-implementation-review.md) pass. At this checkpoint the default paid gate skipped and no private fixture/provider ran; the Task remained Planned pending the separately recorded authorized execution.

**Real-Provider Validation Evidence:** Passed on 2026-07-19 under authorization `user-2026-07-19-us027-t001-eur0.10`. A private 120-second M4A drove one Voxtral attempt; sanitized synthetic transcript segments drove one Mistral Small attempt. The first metadata-only run exposed that Voxtral omits response correlation while returning complete usage, and the gate was corrected to preserve explicit absence plus the deterministic internal attempt identity instead of inventing correlation. With the first €0.07 envelope conservatively counted, a retry capped at €0.017 passed in 6.42 seconds and remained within the €0.10 cumulative ceiling. Both provider families returned reconcilable duration/token/cost metadata; Mistral Small returned provider correlation; privacy and runtime cleanup passed. The [real-provider evidence](../M002-US-027/evidence/US027-T001-real-provider-evidence.md) and updated [implementation review](../M002-US-027/evidence/US027-T001-implementation-review.md) record the source limitation and no unresolved Critical, High, or Medium finding.

**Risks / Assumptions:** Provider usage fields may be partial; mapping must preserve source quality rather than invent values.

### US027-T002 — Prove Isolated Worker-Pipeline Allowance Accounting

- **Implementation Status:** Complete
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

**Deterministic Readiness Evidence:** The default-off T002 gate and isolated runtime preparation passed on 2026-07-19. A migrated deterministic regression proves a seeded Better Auth identity/member/session/private retained-audio object activates one reservation/job through the accepted allowance transaction, completes one queue attempt, reaches `ready_for_review`, reconciles exactly one usage row per processing step, preserves retained audio, and is idle on replay. The real gate uses separate ports and a per-process Compose project, verifies fixture duration twice, rounds provider caps to minor-unit exposure, permits absent Voxtral correlation without invention, requires complete Mistral Small usage/correlation, emits metadata only, and mandates container/volume/network/image cleanup. Typecheck, lint, focused tests, app/worker image build, ffmpeg, sanitized container smoke, and the default skip pass. See the [readiness contract](../M002-US-027/evidence/US027-T002-deterministic-readiness.md) and [implementation review](../M002-US-027/evidence/US027-T002-implementation-review.md). This preparation preceded the paid result recorded below.

**Real-Provider Validation Evidence:** Passed on 2026-07-19 under standing M002 authorization reference `m002-standing-2026-07-19` and a T002-specific €0.02 cumulative cap. One approved private 120-second M4A produced three real Voxtral chunks/attempts, one real Mistral Small generation, one completed queue attempt, `ready_for_review`, two reconciled reservations, and exactly one usage row per step. Overlap-inclusive audio usage was 129 seconds; summary usage was 4,257 input, zero cached, 2,844 output, and 7,101 total tokens. Persisted exposure was €0.01 per step and €0.02 total; retained bytes remained 1,469,262; replay was idle; evidence contained metadata only. Post-run review found and immediately removed two project-scoped image tags, then added a red→green `--rmi local` and image-absence regression plus a fake-only Docker proof. Final inventory has no T002 containers, volumes, networks, or images. The [paid evidence](../M002-US-027/evidence/US027-T002-real-worker-pipeline-evidence.md) and updated [implementation review](../M002-US-027/evidence/US027-T002-implementation-review.md) pass with no unresolved Critical, High, or Medium finding. Browser/auth/access and final M002 proof remain in T003.

### US027-T003 — Prove The Gated Real-Provider Primary Flow And Final M002 Evidence

- **Implementation Status:** Complete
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
- **Product Surface Evidence:** Reuse accepted US023/US024/US025 and US028 artifacts, then add only sanitized final-flow frames needed for final M002 review.

**Goal:** Close M002 with terminal real-path evidence rather than a reachable screen or fake-only accounting claim.

**Scope:** Authorized capped isolated run, Better Auth member upload, allowance/processing terminal flow, operator metadata, campaign denials, durable side effects, default-gate regression, privacy/redaction, final product-surface and release review, isolated cleanup.

**Non-goals:** Full-recording content-quality sign-off, paid failure injection outside cap, cloud deployment, billing, TLS/backups, or production sign-off.

**Dependencies:** US023-T003, US024-T006, US025-T005, US027-T002, US028-T006, and fresh explicit provider authorization/cumulative cap.

**Implementation Notes:** The final Task aggregates earlier evidence and runs the one remaining combined flow; any new foundational defect routes back to the owning Task instead of being hidden here.

**Validation:** Gated Playwright real-provider flow in one supported interface locale, DB/storage/queue/usage/audit assertions, member/non-member/unauthenticated/operator access checks, full fake/default and dual-locale suites, typecheck/lint/boundaries/build/CDLC/style/catalog gates, no-content scan, final mixed/product-surface review, resource cleanup inventory.

**Definition of Done:** All M002 success signals trace to fresh evidence; final review has no unresolved Critical/High finding; M002 local-only boundary and deferred gaps are explicit; handoff, commit, and runtime/context cleanup complete.

**Risks / Assumptions:** A fresh paid run always requires current user authorization and cap accounting even though this Task is accepted in the plan.

**Validation Evidence:** Passed on 2026-07-19 under standing authorization `m002-standing-2026-07-19` and a conservative €0.06 cumulative stop-accounting bound across three €0.02 envelopes. The corrected successful envelope used one approved 120-second private recording through Better Auth UI creation/upload, private storage, PostgreSQL queue/persistence, one worker attempt, three Voxtral chunks, and one Mistral Small generation. It reached `ready_for_review`, finalized two reservations and two usage rows, recorded 129 overlap-inclusive audio seconds and €0.02 observed cost, preserved 1,469,262 retained bytes and their digest, and kept member/non-member/unauthenticated/operator-only access boundaries intact. The earlier diagnosable failure exposed the accepted local fake media-validator's two-hour default; the gate now injects only an externally `ffprobe`-verified positive duration and asserts 120 seconds without raising provider limits or faking provider output. Default paid execution skips; deterministic terminal evidence passes; full validation passes 336 unit/coverage, 312 integration, 189 component, 58 default browser, 2 E2E-harness, and 6 migration-check tests plus typecheck, lint, zero style/copy debt, the 867-message catalog, boundaries, and app/worker builds. The [paid primary-flow evidence](../M002-US-027/evidence/US027-T003-real-provider-primary-flow-evidence.md), two sanitized [desktop](../M002-US-027/evidence/US027-T003-desktop-en-light-ready-for-review.png)/[mobile](../M002-US-027/evidence/US027-T003-mobile-en-dark-operator-metadata.png) artifacts, and [final M002 review](../M002-US-027/evidence/US027-T003-final-M002-product-surface-and-release-review.md) pass with no unresolved Critical, High, or Medium finding. Current isolated resources and one stale stopped June E2E project are absent; the normal stack remains running. M002 is complete only for its documented local target.

### US028-T001 — Establish The Paraglide SvelteKit Request-Local Runtime

- **Implementation Status:** Complete
- **Linked User Story:** US-028
- **Acceptance Criteria Covered:** AC1, AC2, AC7–AC9
- **Primary Skill / Focus:** `sveltekit`
- **Relevant Installed Skills:** `svelte-5`
- **Additional Concerns:** SSR isolation, middleware composition, Vite/build integration, stable routes, cookie security, Better Auth compatibility
- **Context / Area:** SvelteKit/Vite configuration, Paraglide project/catalog bootstrap, server hooks, root HTML transform, runtime integration tests
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-advanced
- **TDD Expectation:** Pragmatic integration-first. Configuration cannot use strict framework-free TDD, but first-visit, persistence, middleware composition, and concurrent-request expectations must fail in focused integration tests before the runtime is considered complete.
- **Primary User Flow:** A first-time visitor requests an existing private route; SSR resolves French/English from supported preference or French fallback, returns matching root language metadata, and a later explicit cookie is honored without changing the URL. Durable effect is the locale cookie only.
- **Story Evidence:** Focused tests prove resolution precedence, French fallback, stable unprefixed paths, root `lang`/direction, client/server agreement, and concurrent French/English isolation.
- **Release Evidence:** Actual local SvelteKit Node SSR/Vite/Paraglide middleware path composed with existing Better Auth request population.
- **Remaining Release Gap:** Catalog completeness, language control, surface migration, editor safety, and browser/product-surface proof in US028-T002–T006.
- **Real-path Evidence:** Local production build plus parallel HTTP requests with distinct language headers/cookies and assertions on HTML metadata, localized probe message, route shape, and auth-hook behavior.
- **Fake/local-only Remainder:** Synthetic requests exercise locale resolution; normal browser navigation is later.
- **Substitution Used:** Synthetic language headers/cookies and a minimal non-private message.
- **Real-path Owner:** US028-T003 and US028-T006.
- **Product Surface Evidence:** Not applicable; this Task establishes runtime behavior without claiming the finished UI.

**Goal:** Establish one request-isolated Paraglide runtime contract before any surface migration.

**Scope:**

- Add the official Paraglide compiler/runtime and SvelteKit Vite integration with French base locale and English support.
- Configure ordered `cookie -> preferredLanguage -> baseLocale` resolution and server-visible explicit preference.
- Compose Paraglide middleware outside existing Better Auth local request population without weakening authentication or access behavior.
- Transform the root HTML language/direction per request and expose generated message/runtime imports through intentional presentation boundaries.
- Add focused SSR, hydration/build, cookie, route-stability, and concurrency integration coverage.

**Non-goals:** Migrating application copy, building the language control, localized URLs, database preferences, experimental per-locale builds, or additional locales.

**Dependencies:** ADR-022 and [US-028 Design](../M002-US-028/DESIGN.md).

**Implementation Notes:** Use official Paraglide SvelteKit integration and generated artifacts; do not hand-edit generated output or place locale state in process-global mutable storage. Preserve the existing adapter/runtime boundary and private URL shapes.

**Validation:** Focused failing-then-passing runtime integration tests, concurrent SSR isolation, cookie/header precedence, unsupported/absent preference fallback, auth-hook regression, hydration consistency, `npm run check`, lint, boundaries, and production build.

**Definition of Done:** The built local app serves isolated French/English SSR responses through the composed middleware with stable URLs and no auth regression; implementation review, handoff/state update, intentional commit, and runtime/context cleanup complete.

**Validation Evidence:** Passed on 2026-07-18: four focused request-local runtime integration tests; seven Better Auth route/runtime integration tests; `npm run check`; `npm run lint`; `npm run check:boundaries`; `npm run build`; and live production-build HTTP checks for French/English `Accept-Language`, cookie precedence, stable query/path, and per-response `html[lang]`/`dir`. Implementation review passed with no Critical, High, or Medium finding. Strict framework-free TDD was not applicable to build/middleware configuration; behavior was covered with pragmatic integration tests. The preview process was stopped after validation.

**Risks / Assumptions:** Paraglide runtime APIs can change across package versions; implementation must pin/inspect the installed version and follow its official current SvelteKit contract.

### US028-T002 — Establish Complete Catalogs, Formatting, And Copy Guardrails

- **Implementation Status:** Complete
- **Linked User Story:** US-028
- **Acceptance Criteria Covered:** AC3–AC5, AC9
- **Primary Skill / Focus:** `svelte-5`
- **Relevant Installed Skills:** `sveltekit`
- **Additional Concerns:** message ownership, typed parameters, source scanning, locale formatting, error-code mapping, privacy
- **Context / Area:** Paraglide source catalogs, presentation message/formatting helpers, validation scripts/tests, CI/local quality gates
- **Release-readiness Impact:** Uses fake/local only
- **Evidence Status:** Story-proven
- **TDD Expectation:** Pragmatic. Drive formatter/error mapping and the hardcoded-copy guard from failing focused tests; catalog compiler behavior is validated through its build command.
- **Primary User Flow:** Not directly user-facing. It prevents a member/operator from later receiving raw keys, missing translations, mixed app-owned copy, or incorrectly translated private values.
- **Story Evidence:** Complete compatible French/English catalog scaffolding, typed parameters, locale-sensitive formatting tests, and an executable source guard fail on missing/invalid messages and prohibited hardcoded presentation copy.
- **Release Evidence:** No standalone runtime claim; the guard and catalog compilation become mandatory inputs to every later UI/build Task.
- **Remaining Release Gap:** Actual app surfaces remain to be migrated in US028-T003–T005 and proven in US028-T006.
- **Real-path Evidence:** Not applicable beyond the real compiler/build contract.
- **Fake/local-only Remainder:** Representative values and error codes are synthetic.
- **Substitution Used:** Synthetic dates, times, durations, counts, money, private names, and typed error/result codes.
- **Real-path Owner:** US028-T003–T006.
- **Product Surface Evidence:** Not applicable.

**Goal:** Make complete, privacy-safe localization mechanically enforceable before broad copy migration.

**Scope:**

- Define stable message-key/parameter conventions and French/English catalogs for shared vocabulary and state/error mappings.
- Add presentation-owned locale formatting for dates, times, durations, counts, numbers, and monetary values without changing stored values.
- Add an executable guard that inventories/prohibits app-owned hardcoded user-facing copy in covered Svelte/TypeScript presentation paths while allowing explicit private/provider value boundaries and documented technical exceptions.
- Make missing/invalid/incompatible catalog messages and raw-key rendering fail validation.
- Document generated-output, translator-comment, parameter, private-content, and test-fixture conventions close to the implementation.

**Non-goals:** Translating campaign content, provider payloads/prompts, core/domain errors, every UI surface, or introducing a TMS.

**Dependencies:** US028-T001.

**Implementation Notes:** Localize typed presentation mappings rather than persisting translated sentences. Private/user/generated values enter messages only as unchanged parameters and must never be copied into catalogs or committed evidence.

**Validation:** Red/green formatter and error-mapping tests in both locales, guard regression fixtures, catalog compile/typecheck, missing-message/raw-key negative tests, privacy scan, lint, boundaries, and build.

**Definition of Done:** The localization quality gate catches an intentionally missing/incompatible message and prohibited hardcoded app copy, formatting preserves underlying values, and review/handoff/commit/cleanup completes.

**Validation Evidence:** Passed on 2026-07-18. Red/green TDD: missing formatter/error modules failed before implementation; missing copy-guard and catalog-contract modules failed before implementation; a zero-decimal JPY test exposed and then closed a minor-unit scaling assumption. Eleven locale-formatting/error tests and six catalog/copy guard tests pass. `npm run check`, `npm run lint`, `npm run build`, `npm run check:i18n`, and `npm run check:ui-copy` pass. The guard records 737 existing migration-owned messages and rejects any per-file increase; `npm run check:ui-copy:zero` remains the mandatory T004/T006 completion gate. Implementation review passed with no Critical, High, or Medium finding.

**Risks / Assumptions:** A source guard can over-report test copy or technical strings; exemptions must be narrow, path/role-based, documented, and reviewable rather than a broad ignore list.

### US028-T003 — Deliver The Shared Language Control And Localized App Foundation

- **Implementation Status:** Complete
- **Linked User Story:** US-028
- **Acceptance Criteria Covered:** AC1–AC3, AC6–AC9
- **Primary Skill / Focus:** `shadcn-svelte`
- **Relevant Installed Skills:** `svelte-5`, `sveltekit`
- **Additional Concerns:** accessibility, cookie persistence, SSR/hydration, responsive shell, access privacy, Tailwind token/style contracts
- **Context / Area:** App-owned language-control molecule, shared shell/layout, start/auth orientation, campaign archive, generic denied/unavailable/validation surfaces
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-advanced
- **TDD Expectation:** Pragmatic component/integration test-first for selection, persistence, focus, and access states.
- **Primary User Flow:** A visitor or authenticated person finds `Français`/`English` in the shared shell, changes language, remains on the same route/context, reloads, and receives the selected locale. Durable effect is the explicit locale cookie only.
- **Story Evidence:** Component and route tests prove accessible selection, selected state, focus behavior, localized shared/app-foundation copy, stable context, and unchanged denial/privacy outcomes.
- **Release Evidence:** Real local SvelteKit SSR/browser cookie path for a safe locale switch across unauthenticated and authenticated shared surfaces.
- **Remaining Release Gap:** Session workspace, unsaved-editor safety, M002 feature surfaces, and comprehensive evidence remain US028-T004–T006 and the dependent feature Tasks.
- **Real-path Evidence:** Component plus local browser integration over the actual generated messages/runtime; no database or provider dependency.
- **Fake/local-only Remainder:** Campaign/archive/access states may use sanitized fixtures for exhaustive copy coverage.
- **Substitution Used:** Sanitized campaign and access-state fixtures.
- **Real-path Owner:** US028-T006.
- **Product Surface Evidence:** Task-local light/dark desktop/mobile renders for the shared control and app foundation; durable acceptance artifacts are owned by US028-T006.

**Goal:** Make interface language visible, persistent, accessible, and consistent across the shared product foundation.

**Scope:**

- Build the compact no-flags language control using app-owned shadcn/Tailwind primitives and the accepted header placement.
- Persist explicit selection through the runtime API/cookie while preserving pathname, query, campaign/session context, theme, and access state.
- Localize shared navigation, document metadata, auth/start guidance, campaign archive/ledger, confirmations, common validation, and generic denied/unavailable/loading/empty states.
- Expose a deliberate switch request contract that active editors can guard in US028-T005.
- Cover keyboard, touch, focus return, selected state, accessible name/current value, mobile fit, and long French copy.

**Non-goals:** Session-mode migration, final product screenshots, account-synchronized preference, flags, localized URLs, or silent editor replacement.

**Dependencies:** US028-T002 and [US-028 Design](../M002-US-028/DESIGN.md).

**Implementation Notes:** Keep one secondary language action beside theme/account controls. Do not add global product selectors/CSS, duplicate mobile/desktop controls, or a language onboarding screen.

**Validation:** Failing-then-passing component/route tests, first-visit and cookie persistence integration, same-path/query assertions, focus/keyboard/touch semantics, member/non-member/unauthenticated privacy regression, French/English metadata and copy guard, responsive light/dark render, style contract, typecheck, lint, boundaries, and build.

**Definition of Done:** Safe surfaces switch and persist locale through the real runtime with complete foundation copy, correct metadata, stable context, and unchanged access; review/handoff/commit/cleanup completes.

**Validation Evidence:** Passed on 2026-07-18. Red/green coverage began with missing locale-switch/control modules and then closed rejected-switch focus restoration. Three unit guard tests, three language-control component tests, seven existing auth/archive component regressions, and two isolated Playwright production-stack flows pass. The browser flow preserves `/?view=archive&session=preserved`, theme, authentication context, and the explicit locale cookie across French/English reloads, while the unauthenticated flow reveals no private campaign/runtime material. Four sanitized light/dark desktop/mobile renders are reviewed in [US028-T003 product-surface review](../M002-US-028/evidence/US028-T003-product-surface-review.md). `npm run check`, `npm run lint`, `npm run check:boundaries`, and `npm run build` pass. The review found no unresolved Critical, High, or Medium issue; 694 session/workspace messages remain intentionally owned by T004.

**Risks / Assumptions:** Shared shell variants must reuse one language-control behavior instead of drifting between archive, session, denied, and operator layouts.

### US028-T004 — Localize Existing Campaign And Session Workspace Surfaces

- **Implementation Status:** Complete
- **Linked User Story:** US-028
- **Acceptance Criteria Covered:** AC3–AC5, AC8–AC10
- **Primary Skill / Focus:** `svelte-5`
- **Relevant Installed Skills:** `sveltekit`, `shadcn-svelte`
- **Additional Concerns:** broad surface inventory, responsive French copy, accessibility, design tokens, private/generated content, regression coverage
- **Context / Area:** Existing M001 campaign/session ledger and Overview, Chronicle, Evidence, History presentation families and app-owned UI primitives
- **Release-readiness Impact:** Uses fake/local only
- **Evidence Status:** Story-proven
- **TDD Expectation:** Pragmatic component/route migration with failing inventory/guard and representative state tests before each bounded surface family is considered migrated.
- **Primary User Flow:** An invited member navigates the existing campaign/session workflow in French or English and sees complete localized chrome around unchanged campaign names, vocabulary hints, transcripts, campaign logs, drafts, official versions, evidence, and audit facts.
- **Story Evidence:** A route/state matrix proves both locales across capture, processing, retry, review, edit, stale conflict, publication, correction, deletion, unavailable, denied, empty, loading, and success families.
- **Release Evidence:** Presentation migration over existing local remote contracts; final browser terminal flow and product-surface review remain US028-T006.
- **Remaining Release Gap:** Deliberate active-editor switching in US028-T005, dependent M002 UI Tasks, and comprehensive browser/rendered evidence in US028-T006.
- **Real-path Evidence:** Local component/route integration over actual persisted-shape response contracts without paid providers.
- **Fake/local-only Remainder:** Rare states and private materials use sanitized fixtures.
- **Substitution Used:** Sanitized campaign/session/transcript/campaign-log/publication/history fixtures.
- **Real-path Owner:** US028-T006; US027-T003 exercises one supported locale with real providers.
- **Product Surface Evidence:** Task-local representative French/English desktop/mobile renders; final durable matrix is owned by US028-T006.

**Goal:** Remove the existing English-only UI debt from every M001 campaign/session surface without translating campaign material.

**Scope:**

- Inventory and migrate app-owned copy in campaign/session ledgers and all four session modes, including actions, labels, state guidance, validation, confirmations, announcements, accessible names, and metadata.
- Use typed message parameters and locale formatters for stored dates/times/durations/counts while preserving original values.
- Check long French headings/actions, responsive ledgers, Chronicle measure/spine, dialog action order, light/dark modes, and the Editorial Ledger hierarchy.
- Retire superseded local string maps or component-local hardcoded copy covered by the catalog contract.

**Non-goals:** Translating private/generated material, changing domain language fields, implementing M002 allowance/operator surfaces, or producing final acceptance evidence.

**Dependencies:** US028-T003 and [US-028 Design](../M002-US-028/DESIGN.md).

**Implementation Notes:** Migrate in bounded surface families and keep the build/guard green after each family. Do not redesign the established Editorial Ledger composition as part of translation.

**Validation:** French/English component and route-state matrix, catalog/copy guard, unchanged private/generated-value assertions, locale-formatting checks, screen-reader/status names, long-copy/no-overflow checks, representative light/dark desktop/mobile renders, style contract, typecheck, lint, boundaries, and build.

**Definition of Done:** Every existing M001 app-owned surface passes the dual-locale inventory with no raw keys/mixed operational copy and preserves private content/access behavior; review/handoff/commit/cleanup completes.

**Validation Evidence:** Passed on 2026-07-18. French and English catalogs compile with 689 compatible messages, the migration baseline is empty, and `npm run check:ui-copy:zero` reports zero hardcoded app-owned messages. A 90-test focused component matrix covers Chronicle draft, transcript Evidence, processing status, workspace orchestration, and unchanged private/generated content; six copy-guard tests and two catalog-contract tests pass. One isolated Playwright production-stack member journey switches both locales across Overview, Chronicle, Evidence, and History, asserts stable private route/context, enabled controls, root language, no overflow, and no private-runtime leakage, and records four sanitized light/dark desktop/mobile artifacts. `npm run check`, `npm run lint`, `npm run check:boundaries`, and `npm run build` pass. The [US028-T004 product-surface review](../M002-US-028/evidence/US028-T004-product-surface-review.md) found no unresolved Critical, High, or Medium issue.

**Risks / Assumptions:** Existing copy is distributed across routes/components/tests; the executable inventory must prevent silently missing rare states while keeping generated/private values out of catalogs.

### US028-T005 — Protect Active Editors And Private Content During Locale Changes

- **Implementation Status:** Complete
- **Linked User Story:** US-028
- **Acceptance Criteria Covered:** AC2, AC4–AC6, AC8, AC9
- **Primary Skill / Focus:** `svelte-5`
- **Relevant Installed Skills:** `sveltekit`, `shadcn-svelte`
- **Additional Concerns:** unsaved work, editor state, focus/dialog safety, uploads/processing durability, stale conflicts, privacy
- **Context / Area:** Chronicle review/editor and correction workflows, shared locale-switch coordinator, navigation guards, presentation formatting/content boundaries
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-advanced
- **TDD Expectation:** Pragmatic interaction test-first. Unsaved-work and destructive-confirmation behavior must begin with failing component/browser regression tests.
- **Primary User Flow:** A member edits an unpublished Chronicle draft or correction, requests a language change, and either saves then switches, keeps editing, or deliberately discards before switching; no silent loss occurs and persisted/private material remains unchanged.
- **Story Evidence:** Interaction tests prove all safe outcomes, focus behavior, duplicate-action prevention, stale/conflict handling, and unchanged user/generated values across locale changes.
- **Release Evidence:** Real local editor/navigation/runtime path with persisted draft/correction assertions; upload/processing work continues independently of UI locale.
- **Remaining Release Gap:** Comprehensive first-visit/persistence/access and rendered product-surface proof in US028-T006.
- **Real-path Evidence:** Browser/component interaction over actual editor state and local persistence/remote contracts, without provider calls.
- **Fake/local-only Remainder:** Processing progress may be deterministic; the durability boundary is real local state.
- **Substitution Used:** Sanitized draft/correction content and deterministic processing fixture.
- **Real-path Owner:** US028-T006 and US027-T003 for the real-provider terminal flow.
- **Product Surface Evidence:** Task-local desktop/mobile confirmation states; durable evidence is owned by US028-T006.

**Goal:** Make language switching safe during the app's highest-risk unsaved and long-running states.

**Scope:**

- Coordinate locale-switch requests with Chronicle draft/correction dirty state and existing save/conflict behavior.
- Provide localized save-and-continue, keep-editing, and explicit discard outcomes only when switching would replace active editor state.
- Preserve route/query/mode/theme/focus where safe and verify uploads, retained audio, processing jobs, saved drafts, and published records are not restarted or rewritten by locale changes.
- Assert that locale formatting changes presentation only and no content-language/domain record is mutated.

**Non-goals:** New autosave semantics, translating draft/correction content, changing publication/versioning rules, or blocking safe in-place language changes unnecessarily.

**Dependencies:** US028-T004.

**Implementation Notes:** Reuse existing confirmation/dialog primitives and stale-save contracts. The destructive option remains subordinate; when Paraglide can switch without replacing editor state, preserve work in place and omit the warning.

**Validation:** Red/green editor interaction tests, localized confirmation/focus semantics, save/cancel/discard and stale-conflict matrix, duplicate switch/action cases, persisted-record/private-content diff, upload/processing continuity, cookie/route assertions, catalog/copy/style gates, typecheck, lint, boundaries, and build.

**Definition of Done:** No locale path can silently discard dirty review/correction work or mutate persisted campaign/process content, and every deliberate outcome is localized/accessibly testable; review/handoff/commit/cleanup completes.

**Validation Evidence:** Passed on 2026-07-18. Red/green coverage proves guard rejection, successful application, duplicate-request suppression, complete French confirmation semantics, disabled duplicate actions while saving, keep/edit/discard/save outcomes, stale-save preservation, correction dirty-state guarding, and same-tab session-mode restoration. The active correction-draft pointer now advances with the saved revision in both fake and Drizzle repositories; seven adapter-contract tests prove the reload reads the saved correction without mutating the official record. The full unit suite passes 227 tests and the full integration suite passes 246 tests with two intentional skips. Two isolated Playwright production-stack journeys prove keep/save/discard over the local Postgres/SSR path plus safe retained-audio and active-processing continuity; three sanitized confirmation renders are reviewed in the [US028-T005 product-surface review](../M002-US-028/evidence/US028-T005-product-surface-review.md). The catalogs contain 696 compatible messages; zero-copy and zero-style-debt gates, `npm run check`, `npm run lint`, `npm run check:boundaries`, and `npm run build` pass. No paid provider ran. The review found no unresolved Critical, High, or Medium implementation or product-surface issue. The aggregate component command has a recorded Low shared-Chromium timeout caveat; every T005-owned component behavior passes in isolation.

**Risks / Assumptions:** Paraglide may update copy in place without reload; implementation should choose the least disruptive path and keep the guard at the shared switch contract rather than coupling editors to runtime internals.

### US028-T006 — Prove The Complete Dual-Locale Product Surface And Runtime

- **Implementation Status:** Planned
- **Linked User Story:** US-028
- **Acceptance Criteria Covered:** AC1–AC10
- **Primary Skill / Focus:** `playwright-e2e`
- **Relevant Installed Skills:** `review`
- **Additional Concerns:** terminal primary flows, SSR isolation, accessibility, privacy, rendered evidence, evidence minimization, final product-surface review
- **Context / Area:** Isolated Playwright runtime, localization/source guards, `docs/work/M002-US-028/evidence/`, final US-028/M002 review inputs
- **Release-readiness Impact:** Proves real path
- **Evidence Status:** Release-proven
- **TDD Expectation:** Not applicable as a final evidence Task; constituent runtime, catalog, UI, and editor behavior must already have test-first/pragmatic evidence in earlier Tasks. Any new defect returns to its owning Task.
- **Primary User Flow:** A first-time visitor receives French/English from browser preference or French fallback, explicitly switches and persists language on the same private route, then an invited member/operator completes representative campaign/session/allowance/safety work with complete localized chrome while private content and access rules remain unchanged.
- **Story Evidence:** Terminal browser flows, side-effect assertions, catalog/source guards, and a balanced durable surface matrix cover every US-028 criterion and surface family.
- **Release Evidence:** Actual local SvelteKit Node SSR/Paraglide/cookie/Better Auth/browser path across member, operator, non-member, and unauthenticated identities; US027-T003 separately adds the real-provider flow in one supported locale.
- **Remaining Release Gap:** None for M002 French/English interface scope. Cross-device locale preference, localized public URLs, more locales, RTL, and translated campaign content remain deferred.
- **Release-risk Review:** Required because the Task aggregates auth/browser access, SSR/runtime, privacy, and broad product-surface evidence. It may summarize only behavior implemented/proven in earlier Tasks and must route foundational defects back to owners.
- **Real-path Evidence:** Isolated app/browser command, first-visit headers, explicit cookie, reload/revisit, stable pathname/query/context, concurrent raw SSR requests, access matrix, editor/persisted-content assertions, catalog/guard output, screenshot inventory, and cleanup.
- **Fake/local-only Remainder:** Rare surface states use sanitized seeded data; real providers are intentionally not needed for locale correctness and are proven separately in US027-T003.
- **Substitution Used:** Sanitized seeded campaign, processing, publication, allowance, and operator states for broad visual coverage.
- **Real-path Owner:** Same Task for localization; US027-T003 for the independent paid-provider release axis.
- **Product Surface Evidence:** Required French/English light/dark desktop/mobile artifacts under `docs/work/M002-US-028/evidence/`, mapped to the story design and sanitized/redacted, followed by final product-surface review.

**Goal:** Close US-028 with terminal runtime, privacy, accessibility, and visual evidence rather than catalog compilation or isolated screenshots alone.

**Scope:**

- Prove first-visit French/English preference, unsupported/absent French fallback, explicit choice, reload/revisit persistence, stable routes/context, root metadata, and concurrent SSR isolation.
- Prove representative member/operator workflows, access denial, unchanged private/generated content, locale formatting, and unsaved editor safety through browser/UI plus durable-side-effect assertions.
- Run the complete catalog/hardcoded-copy guard and broad fake/default regression suite.
- Capture the balanced evidence matrix from [US-028 Design](../M002-US-028/DESIGN.md) without committing sensitive material or duplicating every rare state across every viewport.
- Perform final product-surface review against [Design](../../DESIGN.md) and the story design; unresolved Critical or High findings block completion.

**Non-goals:** Paid-provider execution, campaign-content translation, exhaustive screenshot multiplication, public SEO/localized routes, cloud/production deployment, or additional locales.

**Dependencies:** US028-T005, US023-T003, US024-T006, US025-T005, and completion of the M002 UI localization requirements in US023-T002, US024-T005, and US025-T004.

**Implementation Notes:** Use semantic locators and BDD/user-flow names. Keep screenshots sanitized and evidence representative. The final Task must not become the first proof of a missing message, editor guard, access path, or runtime-isolation behavior.

**Validation:** Focused and full isolated Playwright suites, parallel SSR probe, cookie/route/context assertions, persisted-content/side-effect diff, member/operator/non-member/unauthenticated matrix, catalog/copy/style/CDLC gates, typecheck, lint, boundaries, build, accessibility/no-overflow/privacy scans, durable screenshot inventory, final mixed/product-surface review, and isolated cleanup.

**Definition of Done:** All ten US-028 criteria trace to fresh terminal evidence, both catalogs/surfaces pass with no unintended mixed app copy, final review has no unresolved Critical/High finding, deferred scope is explicit, and review/handoff/commit/runtime cleanup complete.

**Validation Evidence:** Passed on 2026-07-18. A fresh isolated Node/Better Auth/PostgreSQL 17/fake-provider flow passes two terminal tests: French/English/unsupported/absent first-visit SSR, twelve alternating concurrent requests without bleed, explicit cookie/query/theme/reload persistence, normal member campaign/session creation, identical domain projection after locale switch, and French/English non-member/unauthenticated privacy. The fresh Processing Safety Better Auth journey passes override, hard-ceiling, audit, campaign isolation, non-operator denial, self-revocation, and reload denial. Four new T006 artifacts plus eleven US-028 and reused US-023/024/025 artifacts cover the balanced matrix without binary duplication. Full fake Playwright passes 58 tests with six intentional gates across 64 discovered cases; all repository evidence hashes remain unchanged. Component validation passes 187 tests with four evidence gates. The 867-message catalog, zero copy/style debt, typecheck, lint, boundaries, builds, CDLC, and [final runtime/product-surface review](../M002-US-028/evidence/US028-T006-final-runtime-and-product-surface-review.md) pass without an unresolved Critical, High, or Medium finding. Evidence capture is opt-in so normal E2E stays read-only. No paid provider ran.

**Risks / Assumptions:** Three unchanged Svelte teardown warnings remain a Low aggregate-component caveat. Native file-input text follows browser locale, while all app-owned upload copy follows interface locale. Cross-device preference, translated content, more locales, RTL, and public localized URLs remain deferred.

## Deferred Work

- Billing, purchases, plans, invoices, pricing UI, per-campaign budgets, and permanent allowance exemptions.
- Full-recording content-quality claims beyond the explicitly approved bounded fixture.
- Hetzner/Cloudflare deployment, Redis, R2/Queues, TLS, backups, and production operations before M003 or a later accepted decision.
- Public operator enrollment, campaign access through operator authority, and private-content support tooling.
- Cross-device database locale preference, locale-prefixed/translated public URLs, automated campaign-content translation, translator/TMS workflows, right-to-left acceptance, and interface locales beyond French/English.

## Open Questions / Assumptions

- Exact allowance, ceiling, tolerance, throttle, and reconciliation-timeout values are bounded configuration; implementation must validate/fail closed without making the Task plan depend on one numeric value.
- Paid failure/retry execution remains optional and separately authorized; deterministic fake coverage is mandatory.
- Existing provider history may be ambiguous and remains visible instead of being guessed.
- The current normal developer stack may remain intentionally running; every isolated Task must document and remove only its own resources.
- Interface locale remains separate from session/transcript/campaign-log language. French is the interface fallback; private URLs remain unprefixed.

## Readiness

The amended 26-Task plan passed planning review after actor/source traceability and final locale-evidence reuse were corrected; no unresolved Critical, High, or Medium finding remains. Begin with `US028-T001` so the compiler/request-local runtime and copy contract exist before new M002 presentation work. `US024-T001` and `US025-T001` remain independent core-only starting Tasks. Exact operational values remain non-blocking configuration, and every paid-provider execution still requires fresh explicit authorization and cumulative cap accounting.
