# Tasks - US-001 Share Session Materials With the Table

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-001 - Share Session Materials With the Table](../../product/milestones/M001/user-stories/US-001-share-session-materials-with-the-table.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-001](../../decisions/ADR-001-split-membership-and-access-from-campaign-record.md), [ADR-002](../../decisions/ADR-002-implement-contexts-as-modules-in-one-deployable-application.md), [ADR-008](../../decisions/ADR-008-adopt-cloudflare-first-sveltekit-stack-for-m001.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-012](../../decisions/ADR-012-adopt-local-first-development-with-fake-provider-adapters.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-017](../../decisions/ADR-017-adopt-shadcn-svelte-ui-foundation.md)

## Acceptance Criteria Map

- `AC1`: An invited table member can access raw audio, draft transcript, draft campaign log, and published session record for their campaign.
- `AC2`: A non-member cannot access campaign session materials through normal navigation, direct session links, or discovery/listing paths.
- `AC3`: When a session record is published, any invited table member opening the campaign sees the latest published version as the official session record.

## Review Status

- Reviewed for product, architecture, validation, and lifecycle consistency on 2026-06-05.
- Verdict: ready for implementation.
- Latest completed task: `US001-T007`.
- Next implementation task: none for US-001.

## Task Overview

| ID         | Task                                                          | Primary Skill / Focus              | Status    | Depends On             | Validation                                                                                                                     |
| ---------- | ------------------------------------------------------------- | ---------------------------------- | --------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| US001-T001 | Bootstrap SvelteKit hexagonal workspace for M001              | sveltekit                          | Completed | -                      | typecheck, lint, unit/application test command, integration test command, Playwright E2E command, build, import-boundary smoke |
| US001-T002 | Define Membership and Access authorization core               | Hexagonal core implementation      | Completed | US001-T001             | unit tests                                                                                                                     |
| US001-T003 | Define access-gated Campaign Record query contracts           | Hexagonal application queries      | Completed | US001-T002             | application tests                                                                                                              |
| US001-T004 | Add membership and session-material persistence adapters      | Persistence adapter implementation | Completed | US001-T002, US001-T003 | migration check, repository integration tests                                                                                  |
| US001-T005 | Expose US-001 remote functions and server wiring              | sveltekit                          | Completed | US001-T003, US001-T004 | remote-function adapter integration tests                                                                                      |
| US001-T006 | Build minimal member-facing campaign/session views            | shadcn-svelte                      | Completed | US001-T005             | component command, accessibility-oriented UI, and Playwright UI smoke checks                                                   |
| US001-T007 | Add US-001 acceptance, security, and observability validation | Validation and security evidence   | Completed | US001-T005, US001-T006 | Playwright acceptance tests, redaction checks, import-boundary checks                                                          |

Unless explicitly marked not applicable, implementation task validation should include `npm run test:coverage` through the default `npm run validate` path when framework-free core/application code changes.

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

## Tasks

### US001-T001 - Bootstrap SvelteKit Hexagonal Workspace for M001

**Status:** Completed
**Linked User Story:** US-001
**Acceptance Criteria Covered:** Prerequisite for AC1, AC2, AC3
**Primary Skill / Focus:** sveltekit
**Relevant Installed Skills:** svelte-5, shadcn-svelte
**Additional Concerns:** validation tooling, import boundaries, local fake adapters
**Context / Area:** Project foundation, `src/lib/modules/**`, `src/lib/server/**`, validation tooling

**Goal:**
Create the minimal Svelte 5 and SvelteKit full-stack TypeScript workspace needed to implement US-001 inside the accepted hexagonal module layout, with Tailwind v4 and shadcn-svelte as the UI foundation.

**Scope:**

- Scaffold the Svelte 5 and SvelteKit application using the Cloudflare-first baseline from ADR-008.
- Add Tailwind v4 and initialize shadcn-svelte using the current official SvelteKit setup path.
- Add the accepted module layout for `Campaign Record` and `Membership and Access`.
- Add `$lib/components/ui/**` for shadcn-svelte primitives and `$lib/components/**` for product presentation components.
- Add placeholder composition roots under `$lib/server/modules/**`.
- Add local validation commands for typecheck, lint, unit/application tests, integration tests, Playwright E2E tests, build, and import-boundary checks.
- Add fake/local adapter conventions so US-001 tests do not require WorkOS, Cloudflare, or managed Postgres secrets.

**Non-goals:**

- Production deployment.
- Real WorkOS, R2, Queues, Voxtral, Mistral, or PostHog integration.
- Upload, processing, transcript, campaign-log generation, or publication workflows beyond seeded materials needed by US-001.

**Dependencies:**

- None.

**Implementation Notes:**

- Follow the module layout and remote-function placement from `ARCHITECTURE_DIRECTION.md`.
- Follow ADR-017: shadcn-svelte imports belong only in UI/presentation code, pages, and layouts.
- Use import-boundary tooling from ADR-011 early, even if the first rule set is minimal.
- Keep core modules framework-free from the first commit to avoid later cleanup.

**Validation:**

- `typecheck`
- `lint`
- unit/application test command with fake SPIs
- integration test command for adapters/local Postgres scenarios
- Playwright E2E command using fake/local auth and seeded data
- `build`
- import-boundary smoke check proving core does not import `$lib/server/**`, SvelteKit modules, Svelte components, shadcn-svelte UI code, or Tailwind UI helpers.

**Definition of Done:**

- A developer can run local validation without external provider secrets.
- The repo has clear locations for context core code, remote drivers, server wiring, and driven adapters.
- The repo has Tailwind v4 and shadcn-svelte initialized with UI primitives isolated under `$lib/components/ui/**`.
- Future US-001 tasks can add code without changing the accepted architecture layout.

**Implementation Result (2026-06-05):**

- Scaffolded the Svelte 5/SvelteKit TypeScript app on the Cloudflare adapter baseline.
- Enabled SvelteKit remote functions in config and kept remote-driver folders outside `$lib/server`.
- Initialized Tailwind v4 and shadcn-svelte with UI primitives under `$lib/components/ui/**`.
- Added initial hexagonal module skeletons for `Campaign Record` and `Membership and Access`.
- Added server-only wiring/infra placeholders and fake/local adapter convention files.
- Added validation scripts for typecheck, lint, unit, integration, component, Playwright E2E, build, and import-boundary checks.
- Added dependency-cruiser and ESLint boundary guards for core-to-framework/infrastructure/UI leakage.

**Validation Evidence (2026-06-05):**

- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:unit`, `test:integration`, `build`).
- Passed: `npm run test:component` (no component specs yet; command exits cleanly with `--passWithNoTests`).
- Passed: `npm run test:e2e` with localhost binding approval (no E2E specs yet; command path starts the configured web server and exits cleanly with `--pass-with-no-tests`).
- Passed: local HTTP smoke check against the running dev server at `http://127.0.0.1:5173/`.

**Implementation Review (2026-06-05):**

- Verdict: Pass.
- Scope: the diff stays within `US001-T001` foundation work plus lifecycle state updates; it does not implement `US001-T002` authorization behavior.
- Boundaries: no context core imports SvelteKit, `$lib/server/**`, shadcn-svelte UI code, provider SDKs, or infrastructure adapters.
- Validation: fresh validation evidence is recorded above; browser command paths are present and currently have no specs.
- Cleanup: the local dev server used for smoke testing was stopped before commit.

**Risks / Assumptions:**

- Exact package manager and script names should follow the generated SvelteKit project conventions.
- SvelteKit remote functions are still documented as experimental, so scaffolding should verify the current opt-in/configuration before enabling them.

**Follow-up Dev Environment Adjustment (2026-06-06):**

Superseded by the local-container-first cleanup recorded in [US-020 task evidence](../M001-US-020/TASKS.md): current preview uses the SvelteKit Node adapter on `56001`, and Cloudflare/Wrangler preview plumbing is intentionally absent until a later deployment-target task.

- Vite/SvelteKit dev now binds to `0.0.0.0:56000` with dev host validation and CORS open for local-network/Tailscale access.
- Historical note: the original Cloudflare preview adjustment used `0.0.0.0:56001`, with Wrangler inspector moved to `56002`.
- Historical note: Playwright used that Cloudflare preview server on `56001` at the time.

**Follow-up Validation Evidence (2026-06-06):**

- Passed: `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:unit`, `npm run build`, and `npm run test:e2e`.
- Passed: `curl -sSf http://127.0.0.1:56000/`.
- Passed: `curl -sSf -H 'Host: 100.96.7.111:56000' http://127.0.0.1:56000/`.

**Follow-up Implementation Review (2026-06-06):**

- Verdict: Pass.
- Scope: the diff only changes local development server ports, host binding, preview port wiring, Playwright web-server wiring, README dev-port documentation, and this work note.
- Risk: `allowedHosts: true` and `cors: true` are intentionally broad for local development and trusted Tailscale/LAN access; production exposure should use explicit allowed hosts/origins.
- Cleanup: the local dev server used for smoke testing was stopped before commit.

**Follow-up Validation Gate Adjustment (2026-06-06):**

- Added `npm run test:coverage` using Vitest V8 coverage for framework-free context core modules.
- Added `test:coverage` to `npm run validate` so implementation completion evidence includes numeric coverage thresholds.
- Initial thresholds are statements 80%, lines 80%, functions 80%, and branches 75%.
- Validation evidence: `npm run validate` passed, including coverage summary statements 85.71%, branches 94.44%, functions 88%, and lines 85.71%.

**Follow-up TDD Workflow Adjustment (2026-06-06):**

- Added a local `tdd` skill for red-green-refactor implementation.
- Updated workflow skills so task planning, implementation review, and handoff preserve TDD expectations and evidence.
- Future behavior tasks should use TDD by default, especially framework-free core/domain/application work.
- TDD not applicable to this adjustment because it changes workflow docs/skills only; validation evidence: `npm run validate` passed.

### US001-T002 - Define Membership and Access Authorization Core

**Status:** Completed
**Linked User Story:** US-001
**Acceptance Criteria Covered:** AC1, AC2
**Primary Skill / Focus:** Hexagonal core implementation
**Additional Concerns:** authorization security, unit testing, import boundaries
**Context / Area:** `src/lib/modules/membership-and-access/core/**`

**Goal:**
Implement the framework-free Membership and Access core service API that decides whether an authenticated person is an invited table member and may access campaign materials.

**Scope:**

- Define core-owned request/result types for authenticated person, campaign, campaign material, action, and access decision.
- Define SPIs for campaign membership lookup.
- Implement default-deny authorization policy.
- Support access checks for raw audio, draft transcript, draft campaign log, and published session record.
- Support visible campaign/session filtering contracts needed by discovery/listing paths.

**Non-goals:**

- Invitation management.
- Public links, guest access, private DM notes, spoiler visibility, fine-grained roles, billing seats, or organization permissions.
- WorkOS SDK integration.

**Dependencies:**

- US001-T001.

**Implementation Notes:**

- Core must not import SvelteKit, WorkOS, Drizzle, database rows, or `$lib/server/**`.
- `Access Decision` should be explicit enough for adapters to map denial safely without exposing whether private materials exist when that matters.

**Validation:**

- Unit tests with fake membership repositories:
  - member is allowed for M001 campaign materials;
  - non-member is denied;
  - unknown campaign membership is denied;
  - unauthenticated or missing subject cannot be treated as a member.

**Definition of Done:**

- Membership and Access owns the authorization policy for campaign materials.
- Tests prove default deny and member allow behavior without infrastructure.

**Risks / Assumptions:**

- Authentication identity shape may later change when WorkOS is wired, so the core should consume a stable app-owned authenticated-person identifier.

**Implementation Result (2026-06-06):**

- Added core-owned value objects for authenticated person IDs, campaign IDs, and campaign session IDs.
- Added core-owned types for authenticated people, campaign memberships, campaign session references, campaign material references, material types, read actions, and access decisions.
- Added a `CampaignMembershipReader` SPI and deny-all default SPI implementation.
- Added a framework-free service API for campaign material authorization and visible campaign-session filtering.
- Implemented default-deny authorization policy for raw audio, draft transcript, draft campaign log, and published session record access.

**Validation Evidence (2026-06-06):**

- Passed: `npm run test:unit` (2 files, 12 tests).
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries`.
- Passed: `npm run build`.

**Implementation Review (2026-06-06):**

- Verdict: Pass.
- Scope: the diff stays within `Membership and Access` core, unit tests, lifecycle state, and task-index documentation; it does not start `US001-T003` Campaign Record query implementation.
- Boundaries: `core/**` imports only framework-free core-owned types and policies; no SvelteKit, WorkOS, Drizzle, `$lib/server/**`, UI, or provider imports were introduced.
- Validation: required fake-SPI unit tests cover member allow, non-member deny, unknown membership deny, unauthenticated deny, missing subject rejection, deny-all default behavior, and visible session filtering.
- Cleanup: no dev server, preview server, or watch process is running for this task.

### US001-T003 - Define Access-Gated Campaign Record Query Contracts

**Status:** Completed
**Linked User Story:** US-001
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Hexagonal application queries
**Additional Concerns:** authorization enforcement, application testing, UI-safe result contracts
**Context / Area:** `src/lib/modules/campaign-record/core/**`

**Goal:**
Define Campaign Record service API queries that expose session materials only after asking Membership and Access for an allow/deny decision.

**Scope:**

- Define core-owned query/result types for opening a session, listing visible session records, and reading latest published session record metadata.
- Define a driven port from Campaign Record to Membership and Access authorization.
- Define Campaign Record SPIs for session material lookup and latest published version lookup.
- Ensure denied access returns a typed application result/error that adapters can map safely.
- Ensure latest published version is represented as the official session record for member-facing campaign views.

**Non-goals:**

- Upload creation.
- Processing status.
- Transcript correction.
- Draft campaign log editing.
- Publishing commands.

**Dependencies:**

- US001-T002.

**Implementation Notes:**

- Campaign Record must not query membership tables or repositories directly.
- Raw audio access should return a private reference/descriptor, not a stable unauthenticated object URL.
- Query result DTOs should be UI-safe and should not leak provider payloads or database rows.

**Validation:**

- Application tests with fake access and material repositories:
  - member can receive each US-001 material type when present;
  - non-member gets denial for direct session open;
  - non-member session discovery/listing excludes private sessions;
  - member sees latest published version marked as official.

**Definition of Done:**

- Campaign Record read use cases enforce Membership and Access decisions for every US-001 material path.
- Query contracts are stable enough for remote functions and UI work.

**Implementation Result (2026-06-06):**

- Added Campaign Record core-owned value objects for authenticated person IDs, campaign IDs, session IDs, published session record IDs, and version numbers.
- Added core-owned domain/material shapes for raw audio private descriptors, draft transcripts, draft campaign logs, published session records, session materials, and session summaries.
- Added a framework-free Campaign Record service API with `openCampaignSession`, `listVisibleCampaignSessions`, and `readLatestPublishedSessionRecord`.
- Added access-driven SPIs for session read authorization, material read authorization, and visible-session filtering, plus SPIs for session material lookup and latest published record lookup.
- Added default-deny and empty-reader adapters for safe unwired behavior.
- Ensured raw audio query results expose only a private reference descriptor, not a stable URL.
- Ensured latest published metadata is mapped as the official session record for member-facing views.

**TDD Evidence (2026-06-06):**

- Red: Added `src/lib/modules/campaign-record/core/service.spec.ts` first and ran `npm run test:unit -- src/lib/modules/campaign-record/core/service.spec.ts`; it failed with missing Campaign Record value-object/service behavior (`authenticatedPersonId is not a function`).
- Green: Implemented Campaign Record core contracts and reran `npm run test:unit -- src/lib/modules/campaign-record/core/service.spec.ts`; it passed.
- Refactor/coverage loop: Added focused contract scenarios for default-deny behavior, authorized not-found, material-level denial, visible member listing, null latest publication, and invalid value objects after `npm run validate` showed coverage below threshold.

**Validation Evidence (2026-06-06):**

- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/service.spec.ts` (10 tests).
- Passed: `npm run test:coverage` (3 files, 22 tests; statements 95.61%, branches 97.43%, functions 96.15%, lines 95.61%).
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, `build`).

**Implementation Review (2026-06-06):**

- Verdict: Pass.
- Scope: the diff stays within `Campaign Record` core contracts/application tests and the existing module layout smoke spec; it does not implement persistence adapters, remote functions, UI, migrations, or server wiring for `US001-T004` and later tasks.
- Boundaries: `Campaign Record` core imports only framework-free same-context core/domain types; no SvelteKit, Drizzle, `$lib/server/**`, WorkOS, Cloudflare, provider SDK, shadcn-svelte, or UI imports were introduced.
- TDD: strict TDD was applied for the initial behavior contract; later coverage-focused tests expanded already-green contract coverage after the coverage gate failed.
- Validation: fresh validation evidence is recorded above, including coverage and import-boundary checks.
- Cleanup: no dev server, preview server, watch process, or generated coverage artifact is required for this task.

**Risks / Assumptions:**

- Some material records can be seeded for validation before upload/processing stories exist.

### US001-T004 - Add Membership and Session-Material Persistence Adapters

**Status:** Completed
**Linked User Story:** US-001
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Persistence adapter implementation
**Additional Concerns:** local Postgres integration testing, migration correctness, table ownership
**Context / Area:** `src/lib/server/modules/membership-and-access/infra/**`, `src/lib/server/modules/campaign-record/infra/**`, Drizzle migrations

**Goal:**
Persist the minimum records needed to prove membership-controlled access to seeded campaign session materials.

**Scope:**

- Add Drizzle schema and migrations for campaigns, campaign memberships, sessions, material references, draft material metadata, and published version metadata needed by US-001.
- Implement server-only repository adapters for Membership and Access membership lookup.
- Implement server-only repository adapters for Campaign Record material and latest published version lookup.
- Add fake/in-memory adapters for deterministic tests.
- Add seed or fixture helpers for member, non-member, draft materials, and published version scenarios.

**Non-goals:**

- Complete schemas for all later M001 stories.
- Raw audio upload object lifecycle.
- Processing job persistence.
- Campaign-log draft revision concurrency.

**Dependencies:**

- US001-T002.
- US001-T003.

**Implementation Notes:**

- Table ownership must stay explicit even if the physical database is shared.
- Cross-context writes must go through the owning module.
- Do not introduce self-hosted Postgres, Cloudflare D1, or provider-specific row shapes into core.

**Validation:**

- Migration validation against local Postgres when schema changes.
- Repository integration tests for member allow, non-member deny, visible session filtering, and latest published lookup.
- Test that repository records map to core/domain types rather than leaking database rows.

**Definition of Done:**

- US-001 can be validated against persisted records and against fake adapters.
- Persistence adapters remain server-only and satisfy the core SPI contracts.

**Implementation Result (2026-06-06):**

- Added Drizzle schema definitions and a reviewed SQL migration for explicit context-owned tables:
  `membership_campaign_memberships`, `campaign_record_campaigns`, `campaign_record_sessions`,
  `campaign_record_session_materials`, and `campaign_record_published_session_records`.
- Added server-only Drizzle repository adapters for Membership and Access membership lookup and Campaign Record material/latest published record lookup.
- Added fake Membership and Access and Campaign Record adapters for deterministic local and core-contract tests.
- Added a server-side cross-context adapter that lets Campaign Record ask the Membership and Access service API for material access and visible session filtering without reading membership persistence directly.
- Added Drizzle/PGlite tooling for local migration validation and repository integration tests.
- Added package scripts for `db:generate` and `db:migrate:check`.

**TDD Evidence (2026-06-06):**

- Red: Added `src/lib/server/modules/us001-persistence.integration.spec.ts` first and ran `npm run test:integration -- src/lib/server/modules/us001-persistence.integration.spec.ts`; it failed because `$lib/server/db/schema` did not exist yet.
- Green: Implemented the migration, schema, Drizzle adapters, fake adapters, and cross-context adapter, then reran `npm run test:integration -- src/lib/server/modules/us001-persistence.integration.spec.ts`; it passed 3 tests.
- Refactor: Formatted the new persistence files, added focused migration tooling, and ran the full validation path.

**Validation Evidence (2026-06-06):**

- Passed: `npm run test:integration -- src/lib/server/modules/us001-persistence.integration.spec.ts` (3 tests).
- Passed: `npm run db:migrate:check` (3 tests).
- Passed: `npm run test:unit` (3 files, 22 tests).
- Passed: `npm run test:coverage` (statements 95.61%, branches 97.43%, functions 96.15%, lines 95.61%).
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, `build`).
- Passed: `npm audit --omit=dev --audit-level=moderate` with 0 production vulnerabilities.
- Passed: `git diff --check`.
- Blocked for real local Postgres: no local `DATABASE_URL`/Postgres service was available in the current environment, so migration validation used in-memory PGlite for deterministic Postgres-dialect coverage.

**Implementation Review (2026-06-06):**

- Verdict: Pass.
- Scope: the diff stays within `US001-T004` persistence tooling, server-only infrastructure adapters, fake adapters, integration tests, and lifecycle docs; it does not implement remote functions, UI, or later upload/processing workflows.
- Boundaries: context cores remain framework-free and do not import Drizzle, PGlite, SvelteKit, `$lib/server/**`, provider SDKs, or UI modules. Drizzle and fake infrastructure live under `$lib/server/**`.
- TDD: adapter behavior was driven from a failing integration spec first; later refactoring preserved the same contract and added tooling.
- Validation: fresh migration, repository, coverage, import-boundary, lint, typecheck, build, and production audit evidence is recorded above.
- Cleanup: no dev server, preview server, watch process, or generated coverage artifact remains active or required for this task.

**Risks / Assumptions:**

- Backup/restore expectations can remain task-breakdown constraints for later persistence hardening; US-001 only needs migration correctness and table ownership.
- Real local Postgres/Neon validation remains a follow-up when an environment is available; PGlite covers the current migration/repository contract locally.

### US001-T005 - Expose US-001 Remote Functions and Server Wiring

**Status:** Completed
**Linked User Story:** US-001
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** sveltekit
**Additional Concerns:** remote-function adapter security, typed error mapping, integration testing
**Context / Area:** `src/lib/modules/**/adapters/drivers/remote/**`, `src/lib/server/modules/**/wiring.ts`

**Goal:**
Expose internal app reads for US-001 through SvelteKit remote functions that translate caller context into core queries.

**Scope:**

- Add remote `query` functions for opening a session and listing visible campaign/session records.
- Extract authenticated caller context from the server-side auth adapter or fake local auth.
- Wire Campaign Record queries to Membership and Access authorization through server-only composition roots.
- Map typed core denials and not-found results to UI-safe responses.
- Ensure direct session links and discovery/listing paths use the same authorization behavior.

**Non-goals:**

- Public HTTP API.
- Third-party webhooks.
- Mutation commands.
- Real WorkOS production configuration beyond the adapter seam needed for fake/local auth.

**Dependencies:**

- US001-T003.
- US001-T004.

**Implementation Notes:**

- Remote functions are driver adapters; they must not implement business rules or call Drizzle directly.
- Do not expose raw audio through stable unauthenticated URLs.
- Error mapping belongs in the adapter layer, not in core.

**Validation:**

- Remote-function adapter integration tests for input validation, caller extraction, member access, non-member denial, direct-link denial, listing filtering, latest published mapping, and typed error mapping.
- Import-boundary checks proving remote drivers can import server wiring but core cannot import server-only code.

**Definition of Done:**

- UI code has stable internal reads for US-001.
- Authorization behavior is enforced through core use cases, not duplicated in remote functions.

**Implementation Result (2026-06-06):**

- Added Campaign Record SvelteKit remote `query` exports for opening a campaign session, listing visible campaign sessions, and reading latest published session record metadata.
- Added a testable remote-driver adapter that validates transport input, maps fake/local caller context into core-owned authenticated person values, calls the Campaign Record service API, and returns UI-safe DTOs.
- Added fake/local authenticated caller extraction from `event.locals.authenticatedPersonId`, `mementos_person_id` cookie, or `x-mementos-person-id` header.
- Added server-only composition roots that wire fake US-001 Membership and Access and Campaign Record services through the accepted cross-context service API and access port.
- Preserved the SvelteKit rule that `.remote.ts` files export only remote functions by keeping the handler factory in a sibling adapter module.

**TDD Evidence (2026-06-06):**

- Red: Added `src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` first and ran `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts`; it failed because `$lib/server/auth/fake-local` did not exist.
- Green: Implemented fake auth, server wiring, remote-driver handlers, and SvelteKit remote query exports, then reran the focused integration command; it passed 6 tests.
- Refactor: SvelteKit rejected non-remote exports from `.remote.ts`, so the handler factory was moved to `session-materials.adapter.ts` and `.remote.ts` was reduced to remote function exports only; the focused integration command still passed.

**Validation Evidence (2026-06-06):**

- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` (6 tests).
- Passed: `npm run check`.
- Passed: `npm run check:boundaries`.
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, `build`).
- Coverage through `npm run validate`: statements 95.61%, branches 97.43%, functions 96.15%, lines 95.61%.

**Implementation Review (2026-06-06):**

- Verdict: Pass.
- Scope: the diff stays within `US001-T005` fake/local auth extraction, server-only composition roots, Campaign Record remote driver adapters, integration tests, and lifecycle docs; it does not build UI routes/components or add public HTTP APIs.
- Boundaries: context cores remain framework-free. Remote drivers call core service APIs through server-only wiring and do not import concrete infra repositories. Server wiring composes fake adapters and the cross-context access port.
- TDD: remote driver behavior was driven from a failing integration spec first; a SvelteKit `.remote.ts` export-rule failure was handled during the refactor loop.
- Validation: fresh focused integration and full validation evidence is recorded above.
- Cleanup: no dev server, preview server, watch process, or generated coverage artifact remains active or required for this task.

**Risks / Assumptions:**

- If SvelteKit remote-function testing support is immature in the chosen version, use adapter-level tests around the exported handlers and keep E2E coverage in US001-T007.
- This task verifies remote exports and adapter behavior, not browser invocation through a route; route/component usage belongs to `US001-T006`, and full Playwright acceptance/security coverage remains in `US001-T007`.

### US001-T006 - Build Minimal Member-Facing Campaign and Session Views

**Status:** Completed
**Linked User Story:** US-001
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** shadcn-svelte
**Relevant Installed Skills:** svelte-5, sveltekit
**Additional Concerns:** accessibility, responsive behavior, component testing, UI smoke validation
**Context / Area:** `src/routes/**`, Svelte components, remote function callers

**Goal:**
Provide the smallest usable UI that lets an invited table member reach campaign session materials and see the latest published version as official.

**Scope:**

- Add campaign/session navigation that lists only visible sessions for the authenticated member.
- Add a session view that shows available raw audio reference, draft transcript, draft campaign log, and latest published session record sections when seeded data exists.
- Show the latest published version as the official session record.
- Add safe denied/not-found UI states for non-members and direct links.
- Keep UI decisions minimal and consistent with later M001 expansion.

**Non-goals:**

- Full upload UI.
- Transcript editor.
- Campaign-log editor.
- Publication command UI.
- Rich visual polish beyond clear, accessible product flow.

**Dependencies:**

- US001-T005.

**Implementation Notes:**

- UI may hide affordances, but core/remote functions must still enforce access.
- Do not place private campaign material content in client logs or unauthenticated URLs.

**Validation:**

- Component checks for product UI states and accessibility:
  - member sees seeded session materials;
  - direct session link denial does not show material content;
  - latest published version is labeled as official.
- UI smoke check, preferably Playwright if route wiring exists, for navigation between visible campaign/session views.
- Accessibility smoke check for navigation, headings, and denial states.

**Definition of Done:**

- US-001 has a user-facing path that exercises the remote functions and authorization behavior.
- The UI can serve as the baseline shell for later M001 stories.

**Implementation Result (2026-06-06):**

- Added campaign and session routes under `src/routes/campaigns/[campaignId]` and `src/routes/campaigns/[campaignId]/sessions/[sessionId]`.
- Added `SessionList` and `SessionMaterials` product presentation components using the existing shadcn-svelte `Button` primitive, lucide icons, and Tailwind v4 tokens.
- The campaign page calls the US-001 remote visible-session read and renders member, empty, and unavailable states.
- The session page calls the US-001 remote session read and renders raw audio, draft transcript, draft campaign log, and latest official session record sections from UI-safe DTOs.
- The root page now links to the seeded `campaign-m001` campaign path.
- Enabled Svelte compiler `experimental.async` so SvelteKit remote query resources can be consumed safely in component markup.
- Dynamic internal links use `$app/paths` `resolve(...)` for route-safe navigation.

**TDD Evidence (2026-06-06):**

- Red: Added `src/routes/campaign-session.e2e.ts` first and ran `npm run test:e2e -- src/routes/campaign-session.e2e.ts`; it failed because `/campaigns/campaign-m001` and `/campaigns/campaign-m001/sessions/session-001` returned 404.
- Green: Implemented the route pages and presentation components that consume the remote reads, then reran the focused Playwright command; it passed 2 tests.
- Refactor: Fixed Svelte snippet usage, switched remote query rendering to query-resource state, enabled the async compiler option required by remote query resources, replaced raw dynamic hrefs with `resolve(...)`, and reran focused E2E plus full validation.

**Validation Evidence (2026-06-06):**

- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts` (2 tests).
- Passed: `npm run test:component` (no component specs yet; command exits cleanly with `--passWithNoTests`).
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, `build`).
- Coverage through `npm run validate`: statements 95.61%, branches 97.43%, functions 96.15%, lines 95.61%.
- Passed: `git diff --check`.

**Implementation Review (2026-06-06):**

- Verdict: Pass.
- Scope: the diff stays within `US001-T006` member-facing pages, presentation components, Svelte compiler configuration needed by remote query resources, E2E smoke coverage, and lifecycle docs; it does not start upload, editor, publication command, observability, or full acceptance/security work from `US001-T007`.
- Boundaries: context cores remain unchanged and framework-free. Svelte pages/components call remote query exports and import UI-safe DTO types only; no Drizzle, `$lib/server/**`, Cloudflare, provider SDK, core business rule, or concrete infrastructure import was introduced into UI code. shadcn-svelte stays in the UI layer.
- TDD: route behavior was driven from a failing Playwright E2E spec first; the refactor loop kept the focused E2E and full validation green.
- Validation: fresh focused E2E, component command, coverage, integration, import-boundary, lint, typecheck, and build evidence is recorded above.
- Cleanup: no dev server, preview server, watch process, generated coverage artifact, or Playwright `test-results` artifact remains active or required for this task.

**Risks / Assumptions:**

- The UI is intentionally minimal until upload/processing/review stories add richer workflows.
- Full US-001 acceptance/security/observability evidence remains in `US001-T007`; this task only adds smoke coverage for member navigation and direct-link denial.

### US001-T007 - Add US-001 Acceptance, Security, and Observability Validation

**Status:** Completed
**Linked User Story:** US-001
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Validation and security evidence
**Relevant Installed Skills:** review-and-retrospective
**Additional Concerns:** Playwright E2E, authorization leakage, redaction, observability, import boundaries
**Context / Area:** Tests, import-boundary checks, redacted operational events

**Goal:**
Prove US-001 end to end and preserve security evidence before moving to later M001 stories.

**Scope:**

- Add Playwright acceptance tests covering member access to all US-001 material types.
- Add Playwright acceptance tests covering non-member denial through normal navigation, direct session links, and discovery/listing.
- Add Playwright acceptance tests covering latest published version visibility for invited table members.
- Add redacted access-denial observability without logging raw audio, transcript content, or campaign-log content.
- Run import-boundary checks, typecheck, lint, unit/application tests, integration tests, component/UI checks, Playwright E2E tests, build, and migration checks where schema changed.
- Produce a short review note or route to `review-and-retrospective` before implementation is treated as complete.

**Non-goals:**

- Provider integration tests.
- Real WorkOS, Cloudflare, Mistral, or PostHog calls.
- Performance/load testing.

**Dependencies:**

- US001-T005.
- US001-T006.

**Implementation Notes:**

- Denial telemetry should include IDs, requested action/material, decision, and failure class only; never include private material content.
- Use fake/local adapters by default.

**Validation:**

- Full local validation gates from ADR-014:
  - unit/application tests;
  - integration tests;
  - component/UI checks where relevant;
  - Playwright E2E acceptance tests;
  - typecheck, lint, import-boundary checks, build, and migration checks where schema changed.
- Security-focused checks for direct-link and discovery leakage.
- Redaction checks for access-denial logs/events.

**Definition of Done:**

- All US-001 acceptance criteria have automated evidence.
- No campaign material is exposed to non-members in tested paths.
- Validation output is fresh enough to support a completion claim for US-001 implementation.

**Implementation Result (2026-06-07):**

- Expanded Playwright acceptance coverage so US-001 now covers invited-member access to raw audio, draft transcript, draft campaign log, latest official session record visibility, non-member direct-link denial, and non-member campaign-listing exclusion.
- Added a Campaign Record core observability SPI for redacted access-denial events.
- Campaign Record read use cases now record denied session and material reads with person/campaign/session IDs, target type, material type when applicable, action, denial reason, denial behavior, and failure class only.
- Added a no-op core observability sink for safe default/fake-local behavior.
- Added a Postgres-backed `DrizzleCampaignRecordObservabilitySink` for access-denial operational records.
- Added migration `0002_campaign_record_access_denial_events.sql` and schema support for `campaign_record_access_denial_events`.
- Updated fake Campaign Record server wiring so tests and future local wiring can inject an observability sink.

**TDD Evidence (2026-06-07):**

- Red: Added Campaign Record core observability tests first and ran `npm run test:unit -- src/lib/modules/campaign-record/core/service.spec.ts`; it failed because denied access returned an access-denied result but recorded no access-denial event.
- Green: Added the Campaign Record observability SPI, no-op default, and service hooks for denied session/material reads; reran the focused unit command and it passed 11 tests.
- Red: Added the Postgres access-denial operational-record integration test before the adapter and ran `npm run test:integration -- src/lib/server/modules/us001-persistence.integration.spec.ts`; it failed because `observability-drizzle` did not exist.
- Green: Added the Drizzle observability sink, `campaign_record_access_denial_events` schema, and `0002` migration; reran the focused integration command and it passed 4 tests.
- Acceptance validation: Added non-member listing exclusion to `src/routes/campaign-session.e2e.ts`; the scenario passed immediately because `US001-T006` already filtered the listing correctly, so it is validation evidence rather than TDD evidence.

**Validation Evidence (2026-06-07):**

- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/service.spec.ts` (11 tests).
- Passed: `npm run test:integration -- src/lib/server/modules/us001-persistence.integration.spec.ts` (4 tests).
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, `build`).
- Coverage through `npm run validate`: statements 95.83%, branches 91.48%, functions 96.36%, lines 95.83%.
- Passed: `npm run validate:browser` with approved local preview-server binding (`test:component`, `test:e2e`).
- Browser validation evidence: component command passed with no component specs; Playwright E2E passed 3 tests for member material access, non-member direct-link denial, and non-member listing exclusion.
- Migration validation evidence: `npm run validate` included `test:integration`; the focused persistence integration test applied `0001` and `0002` through PGlite and verified the access-denial operational table.
- Passed: `git diff --check`.

**Implementation Review (2026-06-07):**

- Verdict: Pass.
- Scope: the diff stays within `US001-T007` acceptance/security/observability validation plus the minimal core SPI, migration, and driven adapter needed for redacted access-denial operational records. It does not implement upload, processing, editing, publication commands, real WorkOS, Cloudflare, Mistral, or PostHog calls.
- Boundaries: Campaign Record core owns the observability SPI and redacted event shape; Drizzle persistence stays under `$lib/server/**`; UI/E2E tests do not import server-only modules; import-boundary validation passed.
- Security/privacy: denial events contain identifiers, requested target/action/material type, denial reason, denial behavior, and failure class only. Tests assert transcript text, campaign-log text, latest official body text, and raw-audio reference IDs are not written to denial telemetry.
- TDD: core behavior and Postgres adapter behavior were both introduced from failing tests before implementation.
- Validation: fresh unit, integration, coverage, import-boundary, lint, typecheck, build, component, and Playwright evidence is recorded above.
- Cleanup: no dev server, preview server, watch process, generated coverage artifact, or Playwright `test-results` artifact remains active or required for this task.

**Risks / Assumptions:**

- Later stories will add richer materials; US-001 fixtures should be easy to extend without weakening access checks.
- Real hosted PostHog and production Postgres wiring remain outside US-001; this task adds the app-owned Postgres operational record adapter and keeps default local/CI paths fake/local.

## Critical Path

1. US001-T001 creates the SvelteKit and validation foundation.
2. US001-T002 and US001-T003 establish the core authorization and access-gated query contracts.
3. US001-T004 persists/fakes the minimum data needed to validate the story.
4. US001-T005 exposes the internal app reads through remote functions.
5. US001-T006 gives users the visible access/denial/latest-published flows.
6. US001-T007 proves US-001 with acceptance, security, observability, and boundary validation.

## Deferred Work

- Upload, processing, transcript generation, campaign-log generation, editing, publication commands, and deletion flows remain in later M001 User Stories.
- Public links, guest access, private DM notes, spoiler controls, fine-grained roles, and invitation management remain out of M001 scope unless future planning changes them.
- Real-provider and hosted-service integration remains opt-in and outside US-001's default validation path.

## Risks / Assumptions / Open Questions

- M001 remains marked `proposed`; US-001 is implemented and validated as the access prerequisite for later M001 stories.
- Seeded/fake materials are acceptable for US-001 validation because upload and processing stories are not required dependencies for independent story validation.
- The first implementation task may expose small tooling choices from SvelteKit scaffolding; those should stay within the accepted Cloudflare-first/hexagonal baseline.

## Recommended Next Step

Commit the completed `US001-T007` implementation if not already committed, then use `workflow-router` to select the next M001 User Story and route it through `task-breakdown` before more implementation.
