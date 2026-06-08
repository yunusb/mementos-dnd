# Tasks - US-002 Upload a Long Session Recording

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-002 - Upload a Long Session Recording](../../product/milestones/M001/user-stories/US-002-upload-a-long-session-recording.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-001](../../decisions/ADR-001-split-membership-and-access-from-campaign-record.md), [ADR-003](../../decisions/ADR-003-constrain-long-session-audio-uploads.md), [ADR-004](../../decisions/ADR-004-split-session-processing-from-campaign-record.md), [ADR-008](../../decisions/ADR-008-adopt-cloudflare-first-sveltekit-stack-for-m001.md), [ADR-009](../../decisions/ADR-009-use-mistral-processing-and-mvp-cost-guardrails.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-012](../../decisions/ADR-012-adopt-local-first-development-with-fake-provider-adapters.md), [ADR-013](../../decisions/ADR-013-use-postgres-operational-records-and-posthog-telemetry.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md)

## Acceptance Criteria Map

- `AC1`: Invited table member accepted upload creates an `Uploaded` session and durably retained raw audio.
- `AC2`: Invalid, unsupported, oversized, over-duration, incomplete, or over-limit uploads show a clear failure and create no usable session record.
- `AC3`: Around-6-hour accepted audio upload can continue through asynchronous processing after the user leaves and later returns.

## Review Status

- Reviewed for product, architecture, validation, and lifecycle consistency on 2026-06-07.
- Verdict: ready for implementation.
- Latest completed task: `US002-T006`.
- Next implementation task: none for US-002; this User Story task set is complete.

## Task Overview

| ID | Task | Primary Skill / Focus | Status | Depends On | Validation |
|---|---|---|---|---|---|
| US002-T001 | Define Campaign Record upload core contracts and policy | tdd | Completed | US-001 | core/application tests |
| US002-T002 | Add upload persistence, guardrail, and operational records | Persistence adapter implementation | Completed | US002-T001 | migration and repository integration tests |
| US002-T003 | Add private multipart object-storage and media-validation adapters | Storage adapter implementation | Completed | US002-T001 | fake adapter contract and integration tests |
| US002-T004 | Expose US-002 remote functions and server wiring | sveltekit | Completed | US002-T001, US002-T002, US002-T003 | remote-function adapter integration tests |
| US002-T005 | Build minimal member-facing upload UI | sveltekit | Completed | US002-T004 | component/UI and Playwright smoke checks |
| US002-T006 | Add US-002 acceptance, security, observability, and cleanup validation | Validation and security evidence | Completed | US002-T002, US002-T003, US002-T004, US002-T005 | Playwright acceptance, redaction, guardrail, cleanup, boundary checks |

Unless explicitly marked not applicable, implementation task validation should include `npm run test:coverage` through the default `npm run validate` path when framework-free core/application code changes.

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

## Task Breakdown Review (2026-06-07)

**Verdict:** Pass.

**Scope reviewed:** US-002 task sequencing, acceptance-criteria traceability, context ownership, hexagonal boundaries, validation expectations, lifecycle consistency, and handoff readiness.

**Findings:** No blocking findings.

**Traceability:**
- `AC1` is covered by core acceptance policy, retained raw-audio references, durable persistence, private object storage, remote functions, upload UI, and final acceptance validation.
- `AC2` is covered by core rejection policy, persisted rejected/non-counting attempts, fake media validation/storage failure paths, UI-safe remote error mapping, upload UI failure states, and final no-usable-session validation.
- `AC3` is covered by durable `Uploaded` state, retained raw-audio metadata, processing-start SPI, remote upload state reads, leave/reopen UI checks, and final Playwright acceptance evidence.

**Boundary review:**
- Campaign Record owns upload acceptance, session state, retained raw-audio references, and the `Uploaded` transition.
- Membership and Access remains the authorization source through service/API or SPI boundaries, not direct persistence access from Campaign Record.
- Session Processing remains a driven boundary through a start-processing SPI; jobs, queues, providers, retries, and progress are deferred to later User Stories.
- Remote functions are planned as SvelteKit driver adapters, and Drizzle/R2/media probing stay behind server-side driven adapters.

**Validation review:**
- TDD is required for `US002-T001` core policy and service behavior.
- Persistence, storage, remote-function, UI, Playwright, redaction, cleanup, coverage, migration, and import-boundary checks are represented across `US002-T002` through `US002-T006`.
- Real provider/R2 checks remain opt-in and are not required for the default local validation path.

**Residual risks / assumptions:**
- Real R2 multipart signing mechanics and real media probing technology remain adapter-owned implementation details and should not leak into core contracts.
- Admin/billing-exempt guardrail input must stay app-owned and must not introduce WorkOS-specific types into the core.

**Historical recommended next step:** Start `US002-T001` with TDD, then review, hand off, commit, and clean runtime/artifacts before advancing to `US002-T002`.
`US002-T001` is now complete; the current next step is recorded in the final Recommended Next Step section.

## Tasks

### US002-T001 - Define Campaign Record Upload Core Contracts and Policy

**Status:** Completed
**Linked User Story:** US-002
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** tdd
**Additional Concerns:** authorization, cost guardrail, raw-audio privacy, framework-free core
**Context / Area:** `src/lib/modules/campaign-record/core/**`

**Goal:**
Define the Campaign Record service API, commands/results, value objects, policy, and SPIs needed to accept or reject a long session upload without depending on SvelteKit, Drizzle, R2, browser APIs, or provider SDKs.

**Scope:**
- Add core-owned commands/results for creating an upload attempt, completing multipart upload, aborting multipart upload, and reading upload/session upload state.
- Model upload attempt lifecycle states needed by US-002, including pending multipart upload, accepted `Uploaded`, rejected, aborted, and failed validation.
- Enforce upload constraints in core policy: one compressed file, `mp3`, `m4a/mp4 audio`, `webm`, or `ogg/opus`; no `wav`; max 6 hours; max 1 GB.
- Define core-owned raw-audio retained reference shape that does not include stable unauthenticated URLs.
- Define guardrail semantics in core-owned terms: non-admin upload actors can have at most 3 accepted uploads per user per campaign; admin/billing-exempt actors are exempt; rejected/incomplete/invalid uploads do not count; accepted uploads count once the session reaches `Uploaded`, even if later deleted.
- Define SPIs for membership authorization, upload attempt/session persistence, object-storage multipart orchestration, media validation/probing, accepted-upload counting, Session Processing start request, observability, clock, and IDs.
- Ensure `Uploaded` can only be reached after membership allow, multipart completion, successful validation, durable raw-audio retention, and accepted-upload guardrail allowance.

**Non-goals:**
- Drizzle schema or migrations.
- R2 or Cloudflare bindings.
- SvelteKit remote functions.
- Upload UI.
- Processing implementation beyond an outbound start-processing SPI.

**Dependencies:**
- US-001 membership-controlled access is implemented.

**Implementation Notes:**
- Campaign Record owns retained raw audio references and the `Uploaded` session transition.
- Membership and Access remains the source of access decisions; Campaign Record must not query membership persistence directly.
- Session Processing owns processing jobs; Campaign Record should only expose a start-processing outbound SPI after an upload is accepted.
- Core types must not contain database rows, Cloudflare/R2 DTOs, SvelteKit events, HTTP request/response types, or provider payloads.

**Validation:**
- TDD core/application tests with fake SPIs:
  - invited table member can initiate and complete an accepted compressed upload;
  - non-member cannot initiate or complete upload;
  - `wav`, unsupported types, oversized files, and over-duration media are rejected;
  - incomplete or aborted multipart upload cannot create a usable session;
  - non-admin guardrail denies the fourth accepted upload per user per campaign;
  - admin/billing-exempt upload actor bypasses the guardrail;
  - rejected/incomplete/invalid uploads do not count toward the accepted-upload limit;
  - `Uploaded` is reached only after multipart completion, validation, and retained raw-audio reference persistence;
  - processing start SPI is called only after acceptance.

**Definition of Done:**
- Campaign Record has stable framework-free upload commands/results, policies, and SPIs for later adapters.
- Tests prove acceptance, rejection, guardrail, admin exemption, and processing-start conditions without infrastructure.

**Implementation Result (2026-06-07):**
- Added Campaign Record core upload commands/results for initiate, complete, abort, and read-state service API operations.
- Added upload lifecycle/value types for pending multipart upload, uploaded, rejected, aborted, and failed-validation states.
- Added core-owned SPIs for upload authorization, upload attempt persistence, multipart object storage, media validation, accepted-upload counting, Session Processing start, upload observability, clock, and IDs.
- Enforced compressed audio metadata constraints in core policy: `mp3`, `m4a/mp4 audio`, `webm`, and `ogg/opus`; `wav`/unknown formats rejected; max file size 1 GB; media validation enforces max 6 hours.
- Enforced non-admin accepted-upload guardrail at completion time: count is checked before multipart completion; admin/billing-exempt actors bypass it.
- Ensured `Uploaded` is reached only after authorization, pending attempt lookup, guardrail allowance, multipart completion, media validation, retained private raw-audio reference creation, accepted-state persistence, and processing-start dispatch.

**TDD Evidence (2026-06-07):**
- Red: `npm run test:unit -- src/lib/modules/campaign-record/core/upload.service.spec.ts` failed with 9 failing tests because `service.initiateSessionAudioUpload` did not exist.
- Green: after adding core contracts/service behavior, `npm run test:unit -- src/lib/modules/campaign-record/core/service.spec.ts src/lib/modules/campaign-record/core/upload.service.spec.ts` passed with 30 tests.
- Refactor: tightened upload observability into a separate SPI and restricted the Session Processing start SPI to uploaded states only; focused tests stayed green.

**Validation Evidence (2026-06-07):**
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/service.spec.ts src/lib/modules/campaign-record/core/upload.service.spec.ts` (30 tests).
- Passed: `npm run test:coverage` (42 tests; statements 87.78%, branches 78.06%, functions 81.52%, lines 87.78%).
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, `build`).
- Cleanup: generated `coverage/` was removed after validation.

**Implementation Review (2026-06-07):**
- Verdict: Pass.
- Scope: changes are limited to Campaign Record framework-free core contracts/service behavior and core tests; no Drizzle schema, R2 adapter, remote function, UI, or processing job implementation was started.
- Boundaries: core imports no SvelteKit, `$lib/server/**`, Drizzle, Cloudflare bindings, provider SDKs, or UI/shadcn modules; `npm run check:boundaries` passed.
- Risk: real R2 multipart signing and real media probing remain adapter-owned details for `US002-T003`; persistence and durable guardrail records remain `US002-T002`.

**Risks / Assumptions:**
- Media duration validation will be implemented behind an SPI; exact probing technology belongs to an adapter task.
- Admin/billing-exempt status is represented as an app-owned upload actor attribute or allowance input, not as a WorkOS-specific type.

### US002-T002 - Add Upload Persistence, Guardrail, and Operational Records

**Status:** Completed
**Linked User Story:** US-002
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Persistence adapter implementation
**Additional Concerns:** migration correctness, transactions, cost guardrail, observability redaction
**Context / Area:** `src/lib/server/modules/campaign-record/infra/**`, Drizzle migrations

**Goal:**
Persist upload attempts, retained raw-audio references, session upload state, accepted-upload guardrail counts, and redacted upload operational records for US-002.

**Scope:**
- Add explicit Campaign Record owned tables for upload attempts, retained raw-audio references or material metadata needed by upload, and upload operational records.
- Extend Campaign Record persistence adapters to satisfy the upload attempt/session/raw-audio and accepted-upload counting SPIs.
- Persist accepted upload counts so the non-admin per-user per-campaign guardrail is durable.
- Add redacted operational records for upload attempts, validation failures, accepted uploads, aborts, and guardrail denials.
- Ensure transitions to `Uploaded` and accepted-upload counting are transactionally consistent.
- Add fake persistence adapters for deterministic local tests where useful.

**Non-goals:**
- Real R2 integration.
- Queue worker implementation.
- Transcript or campaign-log persistence beyond preserving compatibility with existing US-001 material tables.
- Admin UI for cost visibility.

**Dependencies:**
- US002-T001.

**Implementation Notes:**
- Table ownership must remain explicit under Campaign Record.
- Operational records must not store raw audio content, transcript content, campaign-log content, object URLs, secrets, or provider payloads.
- Accepted uploads should count once the accepted upload state is recorded, even if later deleted by later stories.

**Validation:**
- Migration validation through the integration test path.
- Repository/integration tests:
  - persisted upload attempt lifecycle maps to core contracts;
  - accepted upload count is durable and scoped by person/campaign;
  - fourth non-admin accepted upload is denied through the core service using persisted count;
  - admin/billing-exempt actor is not denied by count;
  - rejected/incomplete/invalid attempts do not increment accepted count;
  - redacted upload operational records contain metadata/failure class only.

**Definition of Done:**
- US-002 core can run against persisted local records and fake adapters.
- Migration and repository tests prove guardrail and `Uploaded` persistence semantics.

**Implementation Result (2026-06-07):**
- Added Campaign Record owned Drizzle schema and migration `0003_us002_uploads.sql` for upload attempts, retained raw-audio references, accepted-upload counts, and upload operational records.
- Added `DrizzleSessionAudioUploadRepository` as a server-only driven adapter satisfying `SessionAudioUploadRepository` and `AcceptedUploadCounter`.
- Persisted pending, rejected, failed-validation, aborted, and uploaded lifecycle states and mapped them back to core-owned upload contracts.
- Made the accepted upload transition transactional across the uploaded attempt state, retained raw-audio reference, accepted-upload guardrail count, and accepted operational record.
- Recorded redacted operational records for upload attempt creation, validation failure, accepted upload, abort, and guardrail denial. Operational records store identifiers, state, file metadata, duration where relevant, and failure class/reason, not private storage keys, object URLs, raw audio content, transcript content, or campaign-log content.
- Kept storage, media probing, remote functions, UI, and processing queue behavior out of scope for later US-002 Tasks.

**TDD Evidence (2026-06-07):**
- Red: `npm run test:integration -- src/lib/server/modules/us002-upload-persistence.integration.spec.ts` failed because `$lib/server/modules/campaign-record/infra/repo-upload-drizzle` did not exist.
- Green: after adding the migration, schema, and Drizzle upload repository, `npm run test:integration -- src/lib/server/modules/us002-upload-persistence.integration.spec.ts` passed with 5 tests.
- Refactor: tightened fake media-validation typing and removed unused integration-test scaffolding after green; focused integration tests and full validation stayed green.

**Validation Evidence (2026-06-07):**
- Passed: `npm run test:integration -- src/lib/server/modules/us002-upload-persistence.integration.spec.ts` (5 tests).
- Passed: `npm run db:migrate:check` (US-001 persistence integration suite now also applies `0003_us002_uploads.sql`; 4 tests).
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, `build`).
- Coverage from `npm run validate`: statements/lines 87.78%, branches 78.06%, functions 81.52%.
- Cleanup: generated `coverage/` was removed after validation; no dev server or preview process was left running.

**Implementation Review (2026-06-07):**
- Verdict: Pass.
- Scope: changes are limited to Campaign Record persistence schema/migration, the server-only upload persistence adapter, migration test coverage, and integration tests for `US002-T002`; no object-storage adapter, media-probing adapter, SvelteKit remote function, UI, or queue worker work was started.
- Boundaries: core remains framework-free and does not import Drizzle or `$lib/server/**`; the new Drizzle adapter lives under `$lib/server/modules/campaign-record/infra/**`; `npm run check:boundaries` passed.
- Validation: pragmatic TDD was applied through adapter integration tests; migration, guardrail durability, admin exemption, rejected/non-counting attempts, accepted lifecycle persistence, processing-start compatibility, and operational-record redaction all have automated evidence.

**Risks / Assumptions:**
- Real local Postgres may not be available in every workspace; PGlite or equivalent deterministic Postgres-dialect checks may be used until local Postgres service is configured.

### US002-T003 - Add Private Multipart Object-Storage and Media-Validation Adapters

**Status:** Completed
**Linked User Story:** US-002
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Storage adapter implementation
**Additional Concerns:** fake/local provider fidelity, multipart completion/abort, media probing, private object references
**Context / Area:** `src/lib/server/modules/campaign-record/infra/**`, storage fakes, adapter contracts

**Goal:**
Provide driven adapters for multipart upload orchestration and media validation that let US-002 run locally with fake storage while preserving the R2/private-object production boundary.

**Scope:**
- Implement fake/local object-storage adapter for multipart initiation, part upload instructions, completion, abort, private retained-object references, and abandoned upload cleanup signals.
- Implement R2-shaped object-storage adapter behind the same core SPI when Cloudflare bindings are available, without making real R2 calls in default tests.
- Implement fake media-validation adapter that returns deterministic duration, content type, and size outcomes for accepted and rejected scenarios.
- Add adapter contracts for accepted compressed audio, `wav`/unsupported format rejection, oversized rejection, over-duration rejection, incomplete multipart completion failure, abort, and cleanup/expiry.
- Ensure object references returned to core/UI are private descriptors, not stable unauthenticated URLs.

**Non-goals:**
- Real browser chunk upload implementation.
- Real media probing library choice if not needed for deterministic local validation.
- Transcription or audio normalization.
- Public download URLs.

**Dependencies:**
- US002-T001.

**Implementation Notes:**
- Default local and CI paths must use fake/local adapters and require no Cloudflare credentials.
- If a real R2 adapter is added, it must be environment/binding gated and tested only through explicit opt-in checks.
- Abandoned multipart uploads need an adapter-visible cleanup signal even if scheduled cleanup is fully implemented later.

**Validation:**
- Fake adapter contract/integration tests:
  - initiate multipart returns bounded upload instructions;
  - complete succeeds only when required parts are present;
  - abort prevents completion;
  - private object reference is returned after completion;
  - accepted media validation returns duration/content type/size metadata;
  - unsupported, oversized, and over-duration media validation failures map to core rejection reasons;
  - cleanup signal is recorded for abandoned uploads.
- Import-boundary checks proving storage adapters do not leak into core.

**Definition of Done:**
- Core upload service can complete all accepted/rejected US-002 scenarios with deterministic fake storage and media validation.
- Production storage boundary is represented by an adapter seam suitable for R2.

**Implementation Result (2026-06-07):**
- Added `FakeLocalMultipartObjectStorageAdapter` for deterministic local multipart initiation, part upload recording, completion, abort, private retained-object references, and abandoned-upload cleanup signals.
- Added `FakeMediaValidationAdapter` for deterministic accepted metadata and media-failure mapping to core upload rejection reasons: `unsupported_format`, `file_too_large`, and `duration_too_long`.
- Added shared private raw-audio storage naming helpers so fake/local and R2-shaped adapters return consistent private descriptors.
- Added `R2MultipartObjectStorageAdapter` with app-owned upload tokens, an injected `R2BucketLike`, and an injected pending multipart upload state store. Default tests use fake bindings only and make no real R2 calls.
- Kept browser chunk upload UI, SvelteKit remote functions, real Cloudflare binding configuration, and real media probing out of scope for later Tasks.

**TDD Evidence (2026-06-07):**
- Red: `npm run test:integration -- src/lib/server/modules/us002-storage-media.integration.spec.ts` failed because `$lib/server/modules/campaign-record/infra/object-storage-fake` did not exist.
- Green: after adding fake/local storage, fake media validation, private naming helpers, and the R2-shaped adapter seam, `npm run test:integration -- src/lib/server/modules/us002-storage-media.integration.spec.ts` passed with 6 tests.
- Refactor: tightened the abort test to prove part uploads cannot continue after abort and removed an unused R2 adapter time hook after green; full validation stayed green.

**Validation Evidence (2026-06-07):**
- Passed: `npm run test:integration -- src/lib/server/modules/us002-storage-media.integration.spec.ts` (6 tests).
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, `build`).
- Coverage from `npm run validate`: statements/lines 87.78%, branches 78.06%, functions 81.52%.
- Cleanup: generated `coverage/` was removed after validation; no dev server or preview process was left running.

**Implementation Review (2026-06-07):**
- Verdict: Pass.
- Scope: changes are limited to Campaign Record server-side storage/media adapters, shared private object naming, and adapter contract tests; no remote function, route handler, upload UI, processing queue, real R2 call, or real media-probing implementation was started.
- Boundaries: core remains framework-free and does not import storage adapters, Cloudflare/R2 bindings, or `$lib/server/**`; new adapters live under `$lib/server/modules/campaign-record/infra/**`; `npm run check:boundaries` passed.
- Validation: fake/local multipart initiation, strict completion, abort, cleanup, private object descriptors, fake media metadata/failures, core service compatibility, and R2-shaped seam behavior all have automated integration evidence.

**Risks / Assumptions:**
- Exact real multipart upload URL/signing behavior can be refined when Cloudflare binding details are wired; core and UI should depend on app-owned upload instructions only.
- The R2-shaped adapter requires a durable pending multipart upload state store when wired for production; the current in-memory store is for deterministic local tests and fake bindings only.

### US002-T004 - Expose US-002 Remote Functions and Server Wiring

**Status:** Completed
**Linked User Story:** US-002
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** sveltekit
**Relevant Installed Skills:** svelte-5
**Additional Concerns:** adapter validation, fake/local auth, typed errors, no direct Drizzle/R2 calls in remote functions
**Context / Area:** `src/lib/modules/campaign-record/adapters/drivers/remote/**`, `src/lib/server/modules/campaign-record/wiring.ts`

**Goal:**
Expose internal app upload reads/commands through SvelteKit remote functions that translate UI input into Campaign Record core commands.

**Scope:**
- Add remote functions for initiating multipart upload, completing multipart upload, aborting multipart upload, and reading upload/session upload state.
- Validate transport input at the driver adapter boundary.
- Extract fake/local authenticated caller using the existing auth seam.
- Map typed core results to UI-safe response codes for accepted upload, invalid file, unsupported format, oversized file, over-duration media, incomplete multipart upload, guardrail denial, access denial, and not found.
- Wire fake/local persistence, storage, media validation, guardrail, processing-start, observability, clock, and ID adapters through server-only composition roots.
- Ensure remote functions are driver adapters only and do not implement upload policy or call Drizzle/R2 directly.

**Non-goals:**
- Public HTTP API.
- Third-party webhooks.
- Real WorkOS or real R2 production configuration beyond preserving adapter seams.
- Upload UI.

**Dependencies:**
- US002-T001.
- US002-T002.
- US002-T003.

**Implementation Notes:**
- Use remote `query` for reads and remote `command` or `form` for mutations depending on the SvelteKit fit.
- Keep `.remote.ts` files limited to remote exports; put testable handler factories in sibling adapter modules if needed.
- Error mapping belongs here, not in core.

**Validation:**
- Remote-function adapter integration tests:
  - invalid transport input rejected before core call;
  - non-member initiation/completion denied;
  - member accepted path returns upload instructions and final `Uploaded` state;
  - unsupported/oversized/over-duration/incomplete cases map to UI-safe codes;
  - guardrail denial maps to clear UI-safe code;
  - abort maps to aborted state and prevents completion;
  - no raw audio content or stable unauthenticated object URL appears in remote responses.
- `npm run check:boundaries`.

**Definition of Done:**
- UI has stable internal upload commands/reads for US-002.
- Upload behavior remains enforced by core service APIs and driven adapters, not remote-function logic.

**Implementation Result (2026-06-07):**
- Added testable Campaign Record upload remote handlers plus SvelteKit remote exports for `initiateSessionAudioUpload`, `completeSessionAudioUpload`, `abortSessionAudioUpload`, and `readSessionAudioUploadState`.
- Kept `.remote.ts` as a thin SvelteKit driver adapter: it uses remote `command` for mutations, remote `query` for state reads, extracts the fake/local caller through the existing auth seam, and calls server-only Campaign Record wiring.
- Added transport validation and UI-safe result mapping for accepted uploads, invalid input, unsupported format, oversized file, over-duration media, incomplete multipart upload, upload-limit denial, access denial, not found, aborted upload, and non-pending upload states.
- Added fake/local upload persistence, multipart storage, media validation, processing-start, clock, ID, and observability wiring for the US-002 service API.
- Extended the Membership and Access backed Campaign Record authorization adapter to authorize session upload attempts without querying membership persistence directly.
- Preserved raw-audio privacy at the remote boundary by omitting storage keys, object URLs, and raw audio content from UI-facing responses.

**TDD Evidence (2026-06-07):**
- Red: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-upload.integration.spec.ts` failed during collection because the fake session upload repository/wiring did not exist yet.
- Green: after adding remote handlers, SvelteKit remote exports, server wiring, and fake/local adapters, the focused integration command passed with 9 tests.
- Refactor: split testable remote translation into `session-upload.adapter.ts`, kept `session-upload.remote.ts` limited to SvelteKit remote exports, and tightened fake accepted-upload counter keys before final validation.

**Validation Evidence (2026-06-07):**
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-upload.integration.spec.ts` (9 tests).
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, `build`).
- Coverage in validation: 42 unit tests, statements/lines 87.78%, branches 78.06%, functions 81.52%.
- Integration validation in `npm run validate`: 5 files, 30 tests.

**Implementation Review (2026-06-07):**
- No business upload policy was added to remote functions; acceptance, rejection, guardrail, and lifecycle behavior remain in the Campaign Record core service API.
- Remote functions do not call Drizzle, R2, media validators, or persistence directly; those remain behind server-only wiring and driven adapters.
- Core modules still avoid SvelteKit, server-only imports, provider SDKs, database rows, and transport DTOs.
- The member-facing browser upload flow is intentionally not implemented here and remains the scope of `US002-T005`.

**Risks / Assumptions:**
- Remote function ergonomics for multipart/file flows may require a small app-owned upload instruction DTO rather than passing `File` objects through core.

### US002-T005 - Build Minimal Member-Facing Upload UI

**Status:** Completed
**Linked User Story:** US-002
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** sveltekit
**Relevant Installed Skills:** svelte-5, shadcn-svelte
**Additional Concerns:** accessibility, upload error states, responsive behavior, UI smoke validation
**Context / Area:** `src/routes/**`, `src/lib/components/campaign-record/**`

**Goal:**
Provide the smallest usable member-facing flow to start a session upload, show clear failures, and show an accepted `Uploaded` session state after completion.

**Scope:**
- Add upload affordance from the campaign/session area for invited table members.
- Add minimal upload form for one compressed audio file.
- Show accepted format, max duration, and max size constraints in compact UI copy.
- Call US-002 remote functions for initiate/complete/abort paths using fake/local upload instructions.
- Show clear failure states for unsupported format, oversized, over-duration, incomplete/aborted upload, access denial, and guardrail denial.
- Show an accepted upload as an `Uploaded` session/raw-audio retained state that remains visible after leaving and reopening the session page.

**Non-goals:**
- Rich resumable upload manager.
- Drag-and-drop polish beyond the minimal accessible control.
- Processing progress UI beyond the accepted `Uploaded` state.
- Transcript/campaign-log display changes beyond compatibility with existing session views.

**Dependencies:**
- US002-T004.

**Implementation Notes:**
- UI may show client-side hints, but core/remote functions must still enforce all rules.
- Do not place private raw-audio content, object URLs, or secrets in browser logs.
- Use shadcn-svelte only in presentation components/pages.

**Validation:**
- Component/UI checks where behavior is non-trivial:
  - constraints are presented accessibly;
  - clear failure state is rendered for each UI-safe upload error category;
  - accepted upload renders `Uploaded`/retained raw-audio state.
- Playwright smoke checks:
  - invited member can complete fake upload and revisit the uploaded session state;
  - unsupported upload shows clear failure;
  - non-member does not see or cannot use the upload path.
- `npm run validate:browser`.

**Definition of Done:**
- US-002 has a user-facing path that exercises remote functions and core upload acceptance/rejection behavior.
- The UI can be expanded later into richer upload progress without weakening core enforcement.

**Implementation Result (2026-06-07):**
- Added a minimal `SessionAudioUpload` presentation component to the member session page.
- The UI shows the accepted compressed formats, max duration, and max file size; lets members choose one audio file; starts a fake/local multipart upload; completes it through the US-002 remote functions; and exposes a cancel path through the abort remote function.
- Added an authorized local fake part-upload remote helper so the browser can exercise multipart completion against the same in-memory fake object-storage runtime used by the core service. This remains local/fake infrastructure and does not change core upload policy.
- Accepted uploads render an `Upload accepted` state with the retained raw-audio filename/size and a processing-continuity message.
- The accepted upload state is restored after leaving and reopening the session page by storing only the upload attempt id in browser storage and re-reading upload state through the remote query.
- Unsupported audio uploads show a clear `Unsupported audio format` failure.
- Non-members continue to receive the existing session-unavailable denial state and cannot see or use the upload panel.

**TDD Evidence (2026-06-07):**
- Red: `npm run test:e2e -- src/routes/campaign-session.e2e.ts` failed on the new US-002 Playwright tests because the session page had no `Session audio upload` heading or file input.
- Green: after adding the upload component, shared fake upload runtime, local fake part-upload remote helper, and page integration, `npm run test:e2e -- src/routes/campaign-session.e2e.ts` passed with 6 tests.
- Refactor: formatted the component and kept multipart simulation behind the remote/server wiring boundary; the UI stores only the upload attempt id and never stores upload tokens, object URLs, storage keys, or raw audio content.

**Validation Evidence (2026-06-07):**
- Passed: `npm run check`.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-upload.integration.spec.ts` (9 tests).
- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts` (6 tests).
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, `build`).
- Passed: `npm run validate:browser` (`test:component` with no component files found, then `test:e2e` with 6 tests).
- Coverage in validation: 42 unit tests, statements/lines 87.78%, branches 78.06%, functions 81.52%.

**Implementation Review (2026-06-07):**
- The UI only presents hints and states; upload acceptance, rejection, guardrails, and lifecycle transitions still run through the Campaign Record service API.
- Svelte/shadcn imports remain in presentation code; no UI imports were added to core, application services, persistence adapters, or server infrastructure.
- The local fake part-upload helper is authorized through the service API before it touches fake storage, and exists to keep browser tests deterministic until real direct-to-object-storage upload wiring is introduced.
- Private raw-audio storage keys, object URLs, and raw audio content are not rendered, logged, or persisted by the UI.

**Risks / Assumptions:**
- Browser-level multipart simulation should stay deterministic and cheap in Playwright; real provider upload testing remains opt-in.
- The revisit behavior stores an upload attempt id in browser storage for the fake/local flow; production durability remains owned by the persisted upload state and later real storage wiring.

### US002-T006 - Add US-002 Acceptance, Security, Observability, and Cleanup Validation

**Status:** Completed
**Linked User Story:** US-002
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Validation and security evidence
**Relevant Installed Skills:** review-and-retrospective
**Additional Concerns:** Playwright E2E, upload leakage, redaction, cost guardrail, cleanup, import boundaries
**Context / Area:** Tests, migration checks, fake storage cleanup, operational records

**Goal:**
Prove US-002 end to end and preserve security/operational evidence before moving to processing-status and transcript stories.

**Scope:**
- Add Playwright acceptance tests for accepted upload, rejected upload, leave/reopen retained `Uploaded` state, non-member denial, and guardrail denial.
- Add security tests proving raw audio is not exposed through stable unauthenticated URLs and invalid/incomplete uploads create no usable session record.
- Add redaction tests proving upload telemetry/operational records include IDs, status, file metadata, validation result, guardrail usage, and failure class only, not raw audio content or object URLs.
- Add cleanup tests for aborted or abandoned multipart uploads through fake storage cleanup signals.
- Run typecheck, lint, import-boundary checks, unit/application tests, coverage, integration tests, migration checks, component/UI checks, Playwright E2E tests, and build.
- Produce a short implementation review before US-002 is treated as complete.

**Non-goals:**
- Real R2 integration tests in default validation.
- Real WorkOS, Cloudflare, Mistral, PostHog, or provider calls.
- Performance/load testing for 1 GB uploads.

**Dependencies:**
- US002-T002.
- US002-T003.
- US002-T004.
- US002-T005.

**Implementation Notes:**
- Use fake/local providers by default.
- Real-provider checks, if later added, must be environment-gated and cost-limited.
- Keep Playwright focused on acceptance/security paths, not exhaustive upload-manager UI details.

**Validation:**
- Full local validation gates from ADR-014:
  - unit/application tests;
  - integration tests;
  - component/UI checks where relevant;
  - Playwright E2E acceptance tests;
  - typecheck, lint, import-boundary checks, build, and migration checks where schema changed.
- Security-focused checks for access denial, no stable public raw-audio URLs, and no usable sessions from invalid/incomplete uploads.
- Redaction checks for upload operational records and telemetry sinks.

**Definition of Done:**
- All US-002 acceptance criteria have automated evidence.
- Upload constraints, guardrail behavior, durable retention, cleanup, and no-leakage rules are validated.
- Validation output is fresh enough to support a completion claim for US-002 implementation.

**Implementation Result (2026-06-07):**
- Added Playwright evidence for the fourth non-admin accepted upload being denied by the upload guardrail.
- Added Playwright evidence that a canceled multipart upload does not create an accepted upload state after leaving and reopening the session page.
- Strengthened browser no-leak checks for accepted, rejected, guardrail, and canceled upload paths: no `private/raw-audio`, `storageKey`, `downloadUrl`, raw-audio links, or upload-token links appear in the rendered page.
- Added fake/local campaign memberships for isolated validation actors `person-guardrail` and `person-cancel` so guardrail and canceled-upload browser tests do not depend on other tests' server-side fake state.
- Strengthened Postgres operational-record tests to prove upload operational records include IDs, state, file metadata, duration where relevant, and failure class/reason, while private storage keys remain only in retained raw-audio records and not in operational records.

**TDD / Validation Evidence (2026-06-07):**
- Red: `npm run test:e2e -- src/routes/campaign-session.e2e.ts` failed on the new guardrail and canceled-upload browser tests because the new fake validation actors could not see the upload path before fake memberships were seeded.
- Green: after adding those fake/local memberships, `npm run test:e2e -- src/routes/campaign-session.e2e.ts` passed with 8 tests.
- Passed: `npm run test:integration -- src/lib/server/modules/us002-upload-persistence.integration.spec.ts` (5 tests).
- Passed: `npm run validate` (`check`, `lint`, `check:boundaries`, `test:coverage`, `test:integration`, `build`).
- Passed: `npm run validate:browser` (`test:component` with no component files found, then `test:e2e` with 8 tests).
- Coverage in validation: 42 unit tests, statements/lines 87.78%, branches 78.06%, functions 81.52%.

**Implementation / Validation Review (2026-06-07):**
- Traceability is complete for US-002 AC1 through accepted upload, retained raw-audio persistence, and revisit browser evidence.
- Traceability is complete for US-002 AC2 through unsupported upload, guardrail denial, incomplete/canceled upload no-usable-session behavior, durable rejected/failed/aborted persistence, and redacted operational-record checks.
- Traceability is complete for US-002 AC3 through accepted upload revisit behavior and processing-start SPI evidence from core/persistence tests.
- Hexagonal boundaries still hold: UI and remote functions remain driver adapters; core upload rules remain in Campaign Record core; Drizzle, fake storage, and fake membership stay server-side.
- Real R2, real WorkOS, real Mistral, and performance/load validation remain outside the default local task scope by accepted ADRs and task non-goals.

**Risks / Assumptions:**
- Later Session Processing tasks will consume accepted `Uploaded` sessions; US-002 should expose a stable start-processing signal but not implement processing jobs.

## Critical Path

1. US002-T001 defines the core upload policy, commands/results, SPIs, and guardrail semantics.
2. US002-T002 persists upload attempts, raw-audio retention state, accepted upload counts, and operational records.
3. US002-T003 proves multipart object storage and media validation behind fake/local adapters.
4. US002-T004 exposes internal upload commands/reads through SvelteKit remote functions.
5. US002-T005 gives members the visible upload path and accepted/rejected states.
6. US002-T006 proves US-002 with acceptance, security, cleanup, redaction, guardrail, migration, and boundary evidence.

## Deferred Work

- Processing status, queues, transcription, campaign-log generation, retries, and provider calls remain in later M001 User Stories.
- Rich resumable upload UX, progress percentages, bandwidth diagnostics, and performance/load testing are deferred.
- Real R2/provider validation remains opt-in and outside default local/CI validation.
- Admin cost-visibility UI remains outside US-002, though upload operational records and accepted-upload guardrail accounting must be captured.

## Risks / Assumptions / Open Questions

- US-002 is complete with no remaining blocking product questions.
- Exact real R2 multipart URL/signing mechanics can be refined inside the storage adapter without changing core upload contracts.
- Exact media probing implementation can remain adapter-owned; core only needs validated metadata and failure reasons.
- Upload guardrail admin exemption should use app-owned command input or allowance contracts, not WorkOS-specific types in core.

## Recommended Next Step

US-002 is complete. Historical next step was to start task breakdown for `US-003`; current lifecycle state and next action live in [STATE.md](../../STATE.md).
