# Tasks - US-005 Track Session Processing Status

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-005 - Track Session Processing Status](../../product/milestones/M001/user-stories/US-005-track-session-processing-status.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design: [US-005 Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-004](../../decisions/ADR-004-split-session-processing-from-campaign-record.md), [ADR-005](../../decisions/ADR-005-delete-unpublished-sessions-during-active-processing.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-012](../../decisions/ADR-012-adopt-local-first-development-with-fake-provider-adapters.md), [ADR-013](../../decisions/ADR-013-use-postgres-operational-records-and-posthog-telemetry.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md)

## Acceptance Criteria Map

- `AC1`: Given audio has been uploaded, when processing starts, then the session shows a `Transcribing` state.
- `AC2`: Given transcription succeeds and campaign-log generation starts, when an invited table member opens the session, then the session shows a `Generating Campaign Log` state.
- `AC3`: Given draft transcript and campaign log generation have succeeded, when an invited table member opens the session, then the session shows a `Ready for Review` state.
- `AC4`: Given transcription or campaign-log generation fails, when the failure is recorded, then the session enters a `Failed` state with the failed step identified.
- `AC5`: Given a session has a processing state, when an invited table member leaves and later reopens the session, then the latest durable state is visible.

## Review Status

- Task breakdown drafted on 2026-06-12.
- Task breakdown reviewed on 2026-06-12.
- Verdict: pass after correcting dependency and final-validation ownership wording.
- `US005-T001` completed on 2026-06-12.
- `US005-T002` completed on 2026-06-12.
- `US005-T003` completed on 2026-06-12.
- `US005-T004` completed on 2026-06-12.
- `US005-T004` implementation review passed on 2026-06-12.
- `US005-T005` completed on 2026-06-12.
- `US005-T005` implementation and product-surface review passed on 2026-06-12.
- `US005-T006` completed on 2026-06-12.
- US-005 is implemented.
- Recommended next step: run `product-direction` for `US-006`.

## Task Overview

| ID | Task | Primary Skill / Focus | Status | Depends On | Validation |
|---|---|---|---|---|---|
| US005-T001 | Define Session Processing status core contracts and lifecycle | tdd | Completed | US-004 | Session Processing core tests |
| US005-T002 | Persist durable processing status and redacted operational records | Database implementation focus | Completed | US005-T001 | Migration and repository integration tests |
| US005-T003 | Wire fake/local processing status transitions | Backend integration focus | Completed | US005-T001, US005-T002 | Server wiring and fake/local integration tests |
| US005-T004 | Expose processing status through Campaign Record reads | Backend integration focus | Completed | US005-T001, US005-T002, US005-T003 | Core, remote-driver, and integration tests |
| US005-T005 | Build member-facing processing status UI | svelte-5 | Completed | US005-T004, DESIGN.md | Component/browser validation |
| US005-T006 | Add US-005 acceptance, security, and validation evidence | Validation and security evidence | Completed | US005-T005 | Focused acceptance, boundary, coverage, integration, browser, build validation |

Unless explicitly marked not applicable, implementation task validation should include `npm run test:coverage` through the default `npm run validate` path when framework-free core/application code changes.

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

## Task Breakdown Review (2026-06-12)

**Verdict:** Pass.

**Scope reviewed:** US-005 story design readiness, acceptance-criteria traceability, bounded-context ownership, task sequencing, validation expectations, privacy/redaction posture, and lifecycle state alignment.

**Findings:** No blocking findings after correcting `US005-T004` dependencies and changing `US005-T006` from `review` to a validation/security evidence focus.

**Traceability:**
- `AC1` is covered by Session Processing status core contracts, persistence, fake/local processing start wiring, Campaign Record reads, UI status rendering, and final acceptance validation.
- `AC2` is covered by status transitions for transcription success and campaign-log generation start, persisted latest-status reads, Campaign Record exposure, UI rendering, and final acceptance validation.
- `AC3` is covered by ready-for-review status transitions, persisted latest-status reads, UI rendering, and final acceptance validation.
- `AC4` is covered by failed-step status contracts, persistence of failed step and redacted metadata, UI failed-state rendering, and final acceptance validation.
- `AC5` is covered by durable persistence, fresh service/repository reads, Campaign Record remote reads, and final acceptance validation.

**Boundary review:**
- Session Processing remains the owner of processing jobs, progress, and failure state.
- Campaign Record displays UI-safe status through explicit cross-context contracts and remains responsible for access-gated session surfaces.
- Membership and Access remains the source of access decisions.
- Real queues, real providers, transcript content production, campaign-log content production, retry execution, and cancellation UI remain deferred.

**Validation review:**
- TDD is required for `US005-T001` because it adds framework-free core behavior.
- Migration/repository integration validation is represented in `US005-T002`.
- Fake/local server wiring validation is represented in `US005-T003`.
- Access-controlled read and remote mapping validation is represented in `US005-T004`.
- Product-surface, accessibility, mobile, and denied-state validation is represented in `US005-T005`.
- Acceptance, no-real-provider, redaction, coverage, integration, browser, build, review, handoff, and cleanup evidence is represented in `US005-T006`.

**Residual risks / assumptions:**
- Real queue/provider callback orchestration can expand later; US-005 can use deterministic fake/local transitions for independent validation.
- Retry controls remain out of scope until US-008.
- Status freshness is latest durable read on open/reopen, not live streaming or percentage progress.

## Tasks

### US005-T001 - Define Session Processing Status Core Contracts And Lifecycle

**Status:** Completed
**Linked User Story:** US-005
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
**Primary Skill / Focus:** tdd
**Additional Concerns:** domain language, idempotency, failure-step clarity, redaction
**Context / Area:** `src/lib/modules/session-processing/core/**`

**Goal:**
Create framework-free Session Processing status contracts and use cases for durable processing state transitions and status inspection.

**Scope:**
- Define core-owned processing status states for `transcribing`, `generating_campaign_log`, `ready_for_review`, and `failed`.
- Define the failed-step vocabulary for transcription and campaign-log generation failures.
- Define service API/use-case operations for starting a processing job, marking transcription started/succeeded, marking campaign-log generation started/succeeded, recording a step failure, and inspecting latest session processing status.
- Define repository/clock/ID/observability SPIs needed by core without importing server infrastructure.
- Make state transitions idempotent enough that duplicate start/success/failure calls do not create contradictory current status.
- Represent "no processing status yet" distinctly from a failed or in-progress status.

**Non-goals:**
- Drizzle/Postgres schema or migrations.
- Real Cloudflare Queue worker behavior.
- Real provider calls or provider callbacks.
- Transcript draft or campaign-log draft persistence.
- Retry execution or retry UI.
- Processing cancellation or deletion handling beyond preserving state language compatible with ADR-005.

**Dependencies:**
- US-004 vocabulary-context processing start contracts and fake/local processing runtime.
- Session Processing context language and rules.
- Architecture direction that Session Processing owns jobs, progress, and failure state.

**Implementation Notes:**
- Core types must not import SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, shadcn-svelte, Tailwind UI helpers, Svelte components, routes, or browser code.
- Status labels are product lifecycle states, not provider progress percentages.
- Failure state should identify the product step, not provider internals.
- Do not store or expose raw audio content, transcript content, campaign-log content, prompts, or provider payloads in status views or observability calls.

**Validation:**
- TDD core/application tests proving:
  - processing start produces `transcribing`;
  - transcription success followed by campaign-log generation start produces `generating_campaign_log`;
  - campaign-log generation success produces `ready_for_review`;
  - transcription failure and campaign-log generation failure both produce `failed` with the failed step identified;
  - latest status can be inspected after transition calls;
  - duplicate transition calls are idempotent or safely rejected according to the chosen core policy.
- Run focused Session Processing core tests.
- Run `npm run test:coverage` after framework-free core behavior changes.

**Definition of Done:**
- Session Processing exposes stable framework-free status lifecycle contracts.
- Core tests prove every US-005 status and failed-step path.
- No framework, provider, persistence, UI, or server-only imports leak into core.

**Implementation Result (2026-06-12):**
- Added framework-free Session Processing status types for `transcribing`, `generating_campaign_log`, `ready_for_review`, and `failed`, with failed-step vocabulary for transcription and campaign-log generation.
- Added core-owned status commands, status inspection query, status result types, `ProcessingStatusRepository`, and `ClockPort` SPI contracts.
- Extended `createSessionProcessingServiceApi` with processing start, transcription start/success, campaign-log generation start/success, step failure recording, and latest-status inspection use cases.
- Kept status data limited to identifiers, product status, failed step, failure class/reason, and timestamps; no raw audio, transcript, campaign-log, prompt, provider payload, or storage URL fields were introduced.

**TDD Evidence (2026-06-12):**
- Red: `npm run test:unit -- src/lib/modules/session-processing/core/status.service.spec.ts` failed with 5 failing tests because `startProcessingJob` and `inspectProcessingStatus` were not yet implemented.
- Green: `npm run test:unit -- src/lib/modules/session-processing/core/status.service.spec.ts` passed after implementing the core status lifecycle.
- Refactor/validation: added explicit transcription-success and terminal-state idempotency coverage after green; `npm run test:unit -- src/lib/modules/session-processing/core/service.spec.ts src/lib/modules/session-processing/core/status.service.spec.ts` passed with 2 files and 10 tests.

**Validation Evidence (2026-06-12):**
- Passed: `npm run test:unit -- src/lib/modules/session-processing/core/service.spec.ts src/lib/modules/session-processing/core/status.service.spec.ts`.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 7 unit test files, 62 tests passed; all-files coverage 87.62% statements, 76.54% branches, 83.12% functions, 87.62% lines.
- Integration in final validation: 8 integration test files, 46 tests passed.

**Implementation Review (2026-06-12):**
- Verdict: pass.
- Scope stayed inside `src/lib/modules/session-processing/core/**` plus the core status spec.
- Core remained framework-free with no SvelteKit, Cloudflare, Drizzle, provider SDK, `$lib/server/**`, UI, or route imports.
- Product-surface/browser validation was not applicable because this task changed only framework-free core contracts and service behavior.

**Risks / Assumptions:**
- Full retry behavior remains owned by US-008; this task only makes failed-step status clear enough for later retry affordances.
- `Ready for Review` means Session Processing believes both draft outputs are produced; Campaign Record still owns persisted draft materials.

### US005-T002 - Persist Durable Processing Status And Redacted Operational Records

**Status:** Completed
**Linked User Story:** US-005
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
**Primary Skill / Focus:** Database implementation focus
**Additional Concerns:** persistence correctness, migration validation, redaction, operational diagnostics
**Context / Area:** `src/lib/server/modules/session-processing/**`, shared Drizzle schema/migrations

**Goal:**
Persist Session Processing status so the latest durable state is visible after a member leaves and later reopens the session.

**Scope:**
- Add Session Processing-owned Drizzle/Postgres tables and migration for processing jobs/status.
- Persist campaign ID, session ID, processing job ID, latest status, current/failed step, attempts or attempt references needed for status, and timestamps.
- Add redacted operational records for processing status changes with IDs, step, state, attempt, duration or timestamps where available, and failure class/reason when applicable.
- Implement Drizzle and fake/local repositories for the status SPI defined by `US005-T001`.
- Add mapper functions between database records and Session Processing core types.
- Validate deterministic latest-status reads by campaign/session.

**Non-goals:**
- Provider usage/cost tables beyond fields needed for status and redacted operational records.
- Chunk status, provider correlation IDs, cost details, and admin cost surfaces.
- Real queue consumers or provider adapters.
- Campaign Record draft transcript/campaign-log persistence.

**Dependencies:**
- `US005-T001`.
- Existing Drizzle schema/migration conventions.
- ADR-013 redacted operational-record baseline.

**Implementation Notes:**
- Table ownership must be explicit as Session Processing, even though the app uses one database.
- Operational records must not log raw audio content, transcript content, campaign-log content, prompts, provider responses, storage URLs, or vocabulary hint text.
- Migration tests should include table/column shape and repository behavior against local PGlite.
- Fake/local repository should support deterministic tests without external services.

**Validation:**
- Integration tests proving:
  - migration applies and creates explicit Session Processing-owned tables;
  - each status transition persists and can be read as latest state;
  - leaving/reopening behavior is represented by a fresh service/repository read;
  - failed status stores the failed step and redacted failure metadata;
  - operational records exclude sensitive content.
- Run migration/integration tests and `npm run check:boundaries`.

**Definition of Done:**
- Processing status survives repository/service re-creation.
- Drizzle and fake/local adapters satisfy the Session Processing status repository contract.
- Operational records are redacted and scoped to diagnostics.

**Implementation Result (2026-06-12):**
- Added Session Processing-owned Drizzle schema and SQL migration `0005_us005_processing_status.sql` for `session_processing_jobs` and `session_processing_operational_records`.
- Persisted latest status by campaign/session/job with current step, failed step, failure metadata, created timestamp, and updated timestamp.
- Added redacted operational records for status changes with identifiers, status, step, nullable attempt/duration fields, failure class/reason when applicable, and created timestamp.
- Added mapper functions between Session Processing core status types and database records.
- Added Drizzle and fake/local implementations of the `ProcessingStatusRepository` SPI.

**Pragmatic Test-First Evidence (2026-06-12):**
- Red: `npm run test:integration -- src/lib/server/modules/us005-processing-status-persistence.integration.spec.ts` failed before tests ran because the fake and Drizzle processing-status repositories did not exist.
- Green: `npm run test:integration -- src/lib/server/modules/us005-processing-status-persistence.integration.spec.ts` passed after implementing the migration, schema, mappers, and repositories.
- Review fix: tightened the status-table check constraint so non-failed current-status rows cannot retain failure metadata.

**Validation Evidence (2026-06-12):**
- Passed: `npm run test:integration -- src/lib/server/modules/us005-processing-status-persistence.integration.spec.ts` with 1 file and 3 tests.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 7 unit test files, 62 tests passed; all-files coverage 87.62% statements, 76.54% branches, 83.12% functions, 87.62% lines.
- Integration in final validation: 9 integration test files, 49 tests passed.

**Implementation Review (2026-06-12):**
- Verdict: pass after the status-table metadata invariant fix.
- Scope stayed inside Session Processing server infrastructure, the shared DB schema export, the US-005 migration, and the focused persistence integration spec.
- Core remained framework-free; Drizzle/PGlite imports are confined to server infrastructure and integration tests.
- Operational records were validated not to include raw-audio storage paths, download URLs, raw audio bytes, vocabulary hint text, transcript content, or campaign-log content.

**Risks / Assumptions:**
- Processing job tables may need extension in later stories for chunk plans, provider usage, retry scheduling, and abandoned-job cleanup.

### US005-T003 - Wire Fake/Local Processing Status Transitions

**Status:** Completed
**Linked User Story:** US-005
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
**Primary Skill / Focus:** Backend integration focus
**Additional Concerns:** local-first adapters, deterministic provider outcomes, no real providers, idempotent fake processing
**Context / Area:** `src/lib/server/modules/session-processing/**`, `src/lib/server/modules/campaign-record/wiring.ts`

**Goal:**
Update fake/local processing wiring so accepted uploads and deterministic processing outcomes drive durable Session Processing status transitions without real queues or providers.

**Scope:**
- Compose fake/local Session Processing runtime with the status service and status repository.
- When Campaign Record starts processing after accepted upload, record or transition to `transcribing`.
- Add fake/local controls or deterministic adapter paths that can transition to `generating_campaign_log`, `ready_for_review`, and failed states for transcription or campaign-log generation.
- Keep default local development and CI on fake/local adapters only.
- Preserve the US-004 fake provider request recording behavior.

**Non-goals:**
- Real Cloudflare Queues publisher/consumer.
- Real Voxtral or Mistral provider adapters.
- Provider callback routing.
- Durable transcript/campaign-log outcome persistence.
- Retry command implementation.

**Dependencies:**
- `US005-T001`.
- `US005-T002`.
- US-004 fake/local Session Processing runtime.

**Implementation Notes:**
- Concrete adapters and composition roots stay under `$lib/server/modules/**`.
- Fake/local status transitions may use test-only helper methods, but production-facing service APIs should remain core-owned and framework-free.
- Do not expose provider payloads or private material content through fake diagnostics.

**Validation:**
- Integration tests proving:
  - accepted upload through fake/local wiring records `transcribing`;
  - fake transcription success and campaign-log generation start records `generating_campaign_log`;
  - fake completion records `ready_for_review`;
  - fake transcription and campaign-log failures record `failed` with the correct failed step;
  - no real-provider imports or calls are required by default.
- Run focused US-005 server wiring integration tests and `npm run check:boundaries`.

**Definition of Done:**
- Fake/local runtime can deterministically produce all US-005 status states.
- Default local composition uses fake/local status persistence.
- Existing US-004 fake request recording remains compatible.

**Implementation Result (2026-06-12):**
- Composed fake/local Session Processing runtime with `FakeProcessingStatusRepository` by default.
- Updated the fake/local processing start port so accepted upload processing records `transcribing` before fake provider requests are recorded.
- Exposed deterministic fake/local status controls for campaign-log generation start, campaign-log generation success, transcription failure, and campaign-log generation failure.
- Preserved existing fake transcription and campaign-log request diagnostics from US-004, including vocabulary term counts without hint text.

**Pragmatic Test-First Evidence (2026-06-12):**
- Red: `npm run test:integration -- src/lib/server/modules/us005-processing-wiring.integration.spec.ts` failed with three tests because the fake/local runtime did not expose `service`, campaign-log status helpers, or failure helpers.
- Green: `npm run test:integration -- src/lib/server/modules/us005-processing-wiring.integration.spec.ts` passed after wiring fake/local status persistence and controls.

**Validation Evidence (2026-06-12):**
- Passed: `npm run test:integration -- src/lib/server/modules/us005-processing-wiring.integration.spec.ts` with 1 file and 3 tests.
- Passed: `npm run test:integration -- src/lib/server/modules/us004-processing-wiring.integration.spec.ts src/lib/server/modules/us005-processing-wiring.integration.spec.ts` with 2 files and 6 tests.
- Passed: no-real-provider scan `rg -n "mistral|voxtral|google|speech|@mistral|@google|openai|fetch\\(" src/lib/server/modules/session-processing src/lib/modules/session-processing || true` with no matches.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 7 unit test files, 62 tests passed; all-files coverage 87.62% statements, 76.54% branches, 83.12% functions, 87.62% lines.
- Integration in final validation: 10 integration test files, 52 tests passed.

**Implementation Review (2026-06-12):**
- Verdict: pass.
- Scope stayed inside Session Processing fake/local infrastructure and wiring plus the focused US-005 wiring integration spec.
- Existing US-004 fake request recording remained compatible.
- No real Voxtral, Mistral, Google, OpenAI, external fetch, queue, or provider adapter calls were introduced.

**Risks / Assumptions:**
- The fake runtime may move faster than real asynchronous processing; UI should still treat status as durable and asynchronous.

### US005-T004 - Expose Processing Status Through Campaign Record Reads

**Status:** Completed
**Linked User Story:** US-005
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
**Primary Skill / Focus:** Backend integration focus
**Additional Concerns:** cross-context boundary, access control, remote response redaction, stale state
**Context / Area:** `src/lib/modules/campaign-record/core/**`, `src/lib/modules/campaign-record/adapters/drivers/remote/**`, `src/lib/server/modules/campaign-record/**`

**Goal:**
Expose processing status to invited table members through existing Campaign Record session reads without leaking status to non-members.

**Scope:**
- Add a Campaign Record core-owned view shape for session processing status in session detail and visible session list responses.
- Add an outbound status reader SPI or explicit cross-context interface so Campaign Record can ask Session Processing for latest status by campaign/session.
- Compose server wiring so Campaign Record reads Session Processing status through the Session Processing service/API or adapter, not by direct table access from UI/remote drivers.
- Update remote adapters and transport mapping to include UI-safe processing status codes, labels, failed step, and timestamps where available.
- Ensure non-member direct links and listing paths do not reveal processing state.

**Non-goals:**
- UI rendering.
- Retry commands.
- Admin operational detail or provider diagnostics.
- Direct browser polling/live updates beyond normal remote reads.

**Dependencies:**
- `US005-T001`.
- `US005-T002`.
- `US005-T003` for fake/local wiring fixtures.
- Membership and Access authorization already implemented by US-001.

**Implementation Notes:**
- Campaign Record should display status but not own Session Processing lifecycle rules.
- Remote responses must not include provider correlation IDs, raw audio storage keys, transcript content, campaign-log content, prompts, provider payloads, or operational records.
- Access denial behavior should remain concealment-oriented for non-members.

**Validation:**
- Core/application or integration tests proving:
  - member session detail includes transcribing, generating, ready, and failed statuses;
  - visible session list can include compact status cues for member-visible sessions;
  - no status is returned for non-member direct links or non-member listings;
  - latest durable state is visible after fresh service/wiring reads.
- Remote-driver integration tests for UI-safe status mapping.
- Run `npm run check:boundaries`.

**Definition of Done:**
- Invited members can read latest processing status through Campaign Record session surfaces.
- Non-members cannot infer status through direct or listing paths.
- Cross-context dependency remains explicit and framework-safe.

**Implementation Result (2026-06-12):**
- Added Campaign Record-owned processing status view types for session detail and visible session list responses.
- Added a `SessionProcessingStatusReader` outbound SPI so Campaign Record asks for latest status by campaign/session without owning Session Processing lifecycle rules.
- Mapped status codes to UI-safe labels for `Transcribing`, `Generating Campaign Log`, `Ready for Review`, and `Failed`, including failed-step labels for transcription and campaign-log generation.
- Updated Campaign Record core reads so status lookup happens only after member authorization and visible-session filtering.
- Updated remote driver mapping to include UI-safe status, labels, failed step, failed-step label, and timestamp while excluding provider diagnostics and private material content.
- Added a server-only `SessionProcessingServiceStatusReader` adapter and wiring so Campaign Record reads status through the Session Processing service/API; fake/local upload wiring now shares the same Session Processing runtime for processing starts and status reads when it creates the runtime itself.

**Pragmatic Test-First Evidence (2026-06-12):**
- Red: `npm run test:unit -- src/lib/modules/campaign-record/core/service.spec.ts` failed with 6 failing status-view expectations before Campaign Record exposed `processingStatus`.
- Red: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` failed because the remote session response did not include `processingStatus`.
- Green: `npm run test:unit -- src/lib/modules/campaign-record/core/service.spec.ts` passed after adding the core status SPI, view mapping, access-gated lookups, and non-member no-lookup coverage.
- Green: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` passed after adding UI-safe remote status mapping.
- Integration hardening: added server wiring coverage proving latest durable Session Processing status is visible through fresh Campaign Record session detail and list reads.

**Validation Evidence (2026-06-12):**
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/service.spec.ts` with 1 file and 16 tests.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` with 1 file and 7 tests.
- Passed: `npm run test:integration -- src/lib/server/modules/us005-processing-wiring.integration.spec.ts` with 1 file and 4 tests.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 7 unit test files, 67 tests passed; all-files coverage 88.08% statements, 77.91% branches, 83.63% functions, 88.08% lines.
- Integration in final validation: 10 integration test files, 54 tests passed.

**Implementation Review (2026-06-12):**
- Verdict: pass.
- Scope stayed inside Campaign Record core/view/SPI contracts, Campaign Record remote mapping, server wiring, a server-only Session Processing status reader adapter, and focused tests.
- Campaign Record displays Session Processing status but does not own lifecycle transitions.
- Non-member direct and list paths do not perform status lookups or return status data.
- Dependency boundaries passed with the cross-context status reader confined to server-only infrastructure.

**Risks / Assumptions:**
- A later polling/live-update story may improve freshness; US-005 only requires latest durable state when the session is opened or reopened.

### US005-T005 - Build Member-Facing Processing Status UI

**Status:** Completed
**Linked User Story:** US-005
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** sveltekit, shadcn-svelte
**Additional Concerns:** accessibility, responsive behavior, product-surface quality, denied states
**Context / Area:** `src/lib/components/campaign-record/**`, `src/routes/campaigns/[campaignId]/**`

**Goal:**
Render durable processing status on the session workspace and compact status cues in the campaign session list, following `docs/work/M001-US-005/DESIGN.md`.

**Scope:**
- Add a product-level processing-status summary/panel for the session workspace.
- Add compact processing status cues to campaign session list items.
- Render `Transcribing`, `Generating Campaign Log`, `Ready for Review`, and `Failed` states with failed-step identification.
- Render no-status/no-upload state without making the session look broken.
- Preserve existing upload, raw audio, transcript, campaign-log, official-record, loading, and unavailable states.
- Ensure mobile layout shows status before material details and does not overlap or truncate critical meaning.

**Non-goals:**
- Retry controls.
- Live progress bars or percentage progress.
- Provider names, chunk details, operational diagnostics, or admin cost details.
- New navigation routes.

**Dependencies:**
- `US005-T004`.
- [US-005 Design](DESIGN.md).

**Implementation Notes:**
- Use existing route composition and app-owned product component patterns.
- UI may use established UI primitives in presentation layers only; core/server code must not import UI.
- Use clear text labels and do not rely on color alone.
- Failed state copy should identify the product step and avoid provider internals.

**Validation:**
- Component or browser tests proving:
  - session page displays each processing state;
  - failed states identify transcription versus campaign-log generation;
  - ready state frames materials as drafts ready for review, not official records;
  - non-member session direct link still shows unavailable state without status leakage;
  - mobile and desktop layouts render without overlap.
- Run relevant Svelte/SvelteKit checks, browser tests, and `npm run validate` when UI work is complete.

**Definition of Done:**
- Processing status is first-screen visible on the session workspace.
- Campaign session list gives compact orientation for processing state.
- Accessibility and responsive behavior are validated for meaningful states.

**Implementation Result (2026-06-12):**
- Added an app-owned Campaign Record `SessionProcessingStatus` component with full panel and compact list variants.
- Rendered the full processing-status panel immediately below the session heading and before upload/material sections.
- Rendered compact processing-status cues in the campaign session list next to official-record metadata.
- Covered no-processing, transcribing, generating-campaign-log, ready-for-review, failed transcription, and failed campaign-log generation copy without provider names, percentages, prompts, or operational diagnostics.
- Preserved existing route composition boundaries; route files continue to delegate presentation to product components.

**Pragmatic Test-First Evidence (2026-06-12):**
- Red: `npm run test:component -- src/lib/components/campaign-record/session-processing-status.svelte.spec.ts` failed because `session-processing-status.svelte` did not exist.
- Green: `npm run test:component -- src/lib/components/campaign-record/session-processing-status.svelte.spec.ts` passed after adding the component and status-state copy.
- Refactor fix: replaced dynamic Lucide component selection with explicit Svelte branches after Vitest browser mode exposed a runtime failure.

**Validation Evidence (2026-06-12):**
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-processing-status.svelte.spec.ts` with 1 file and 7 tests.
- Passed: `npm run test:e2e -- --grep "US-005"` with 2 Playwright tests covering member upload/reopen status and non-member concealment.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Passed: `npm run validate:browser`, including 1 component test file with 7 tests and 13 Playwright E2E tests.
- Coverage in final validation: 7 unit test files, 67 tests passed; all-files coverage 88.08% statements, 77.91% branches, 83.63% functions, 88.08% lines.
- Integration in final validation: 10 integration test files, 54 tests passed.
- Product-surface check: desktop and mobile screenshots from the local dev server showed the status panel first-screen visible, above upload/material details on mobile, with no visible overlap or truncation; temporary screenshot files were removed.

**Implementation Review (2026-06-12):**
- Verdict: pass.
- Scope stayed inside Campaign Record product components and browser/component tests.
- New UI imports remain in presentation components only; core, server, persistence, and provider layers were not touched.
- Non-member direct session links continue to show the unavailable state without processing status.
- Retry controls, live polling, provider diagnostics, and operational details remain out of scope.

**Risks / Assumptions:**
- Exact retry wording is provisional until US-008 designs retry behavior.

### US005-T006 - Add US-005 Acceptance, Security, And Validation Evidence

**Status:** Completed
**Linked User Story:** US-005
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
**Primary Skill / Focus:** Validation and security evidence
**Additional Concerns:** acceptance traceability, lifecycle consistency, redaction, no-provider-call evidence, cleanup
**Context / Area:** `docs/work/M001-US-005/TASKS.md`, focused unit/integration/browser specs, validation scripts

**Goal:**
Prove US-005 end to end and preserve validation evidence before moving to transcript-production stories.

**Scope:**
- Consolidate automated acceptance evidence for `Transcribing`, `Generating Campaign Log`, `Ready for Review`, failed transcription, failed campaign-log generation, and durable reopen visibility.
- Confirm non-member direct links and session listings do not expose processing status.
- Confirm no real provider, queue, or PostHog calls are made in default validation.
- Confirm operational/status records remain redacted.
- Run focused Session Processing core tests, persistence integration tests, remote-driver integration tests, browser/UI tests, import-boundary checks, coverage, and build.
- Update task docs, milestone task status, story status if implemented, `docs/STATE.md`, and handoff/current lifecycle pointers after review.

**Non-goals:**
- Real-provider benchmarks.
- Retry implementation.
- Transcript or campaign-log content generation.
- Processing cancellation/deletion behavior.

**Dependencies:**
- `US005-T001`.
- `US005-T002`.
- `US005-T003`.
- `US005-T004`.
- `US005-T005`.

**Implementation Notes:**
- TDD is not applicable if this task only aggregates validation and documentation; if it adds missing behavior tests, write those before production fixes.
- Keep generated coverage, test-results, screenshots, and temporary artifacts cleaned up or documented.

**Validation:**
- Run focused unit/application tests for Session Processing status behavior.
- Run focused integration tests for persistence, server wiring, and remote mapping.
- Run browser/component tests for status surfaces on desktop and mobile.
- Run `npm run validate` unless a narrower, documented validation path is justified by scope.
- Run import-boundary checks and no-real-provider scan.

**Definition of Done:**
- All US-005 acceptance criteria have automated evidence.
- Security/redaction evidence is recorded.
- Product-surface review evidence exists for mobile and desktop states.
- Lifecycle docs point to the next User Story or Task before implementation advances.

**TDD Applicability (2026-06-12):**
- Not applicable. This task aggregated final validation/security evidence and lifecycle documentation after the implementation tasks were complete; no new production behavior was added.

**Validation Evidence (2026-06-12):**
- Passed: `npm run test:unit -- src/lib/modules/session-processing/core/status.service.spec.ts src/lib/modules/campaign-record/core/service.spec.ts` with 2 files and 22 tests.
- Passed: `npm run test:integration -- src/lib/server/modules/us005-processing-status-persistence.integration.spec.ts src/lib/server/modules/us005-processing-wiring.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` with 3 files and 14 tests.
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-processing-status.svelte.spec.ts` with 1 file and 7 tests.
- Passed: `npm run test:e2e -- --grep "US-005"` with 2 Playwright tests.
- Passed: no-real-provider scan `rg -n "mistral|voxtral|google|speech|@mistral|@google|openai|fetch\\(" src/lib/server/modules/session-processing src/lib/modules/session-processing src/lib/server/modules/campaign-record src/lib/modules/campaign-record/adapters/drivers/remote || true` with no matches.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Passed: `npm run validate:browser`, including 1 component test file with 7 tests and 13 Playwright E2E tests.
- Coverage in final validation: 7 unit test files, 67 tests passed; all-files coverage 88.08% statements, 77.91% branches, 83.63% functions, 88.08% lines.
- Integration in final validation: 10 integration test files, 54 tests passed.

**Acceptance / Security Evidence (2026-06-12):**
- `Transcribing`, `Generating Campaign Log`, `Ready for Review`, failed transcription, and failed campaign-log generation states are covered by Session Processing core tests and Campaign Record component tests.
- Durable status visibility after fresh reads is covered by persistence, fake/local server wiring, Campaign Record remote mapping, and Playwright upload/reopen coverage.
- Non-member direct links and campaign listings do not expose processing status; Campaign Record core tests prove denied/list-filtered paths do not perform status lookups, remote-driver tests prove typed denials, and Playwright proves the unavailable state contains no processing status.
- Remote responses and UI surfaces expose UI-safe status, labels, failed step, failed-step label, and timestamp only; provider names, provider payloads, prompts, raw-audio storage keys, transcript content, campaign-log content, and operational records are not exposed.
- Session Processing operational-record validation remains redacted for status records and excludes raw audio content, transcript content, campaign-log content, prompts, provider responses, storage URLs, and vocabulary hint text.
- Product-surface evidence from `US005-T005` desktop/mobile screenshots showed first-screen status visibility, mobile ordering before upload/material sections, and no visible overlap or truncation; temporary screenshot files were removed.

**Final Review (2026-06-12):**
- Verdict: pass.
- US-005 acceptance criteria have automated evidence across core, persistence, wiring, remote driver, component, and browser layers.
- Boundary checks passed; no shadcn/Svelte/UI imports leaked into core, server infrastructure, persistence, or provider layers.
- No real provider, queue, PostHog, or external fetch path was introduced by default validation.
- Local dev server remains intentionally running at `http://localhost:56000/` for preview.

**Risks / Assumptions:**
- If processing-status implementation exposes unresolved queue/worker architecture questions, route to `architecture-direction` instead of silently choosing real queue behavior.

## Critical Path

1. `US005-T001` defines the durable status lifecycle in Session Processing core.
2. `US005-T002` persists that lifecycle and redacted status records.
3. `US005-T003` wires fake/local transitions so default validation can exercise status changes without real providers.
4. `US005-T004` exposes UI-safe status through Campaign Record reads and access controls.
5. `US005-T005` renders the status surfaces from the story design.
6. `US005-T006` consolidates acceptance, security, product-surface, and validation evidence.

## Deferred Work

- Real Cloudflare Queue worker implementation details beyond what is needed for durable fake/local status.
- Real Voxtral or Mistral provider callbacks.
- Draft transcript content production remains in US-006.
- Draft campaign-log content production remains in US-007.
- Retry command and retry UI remain in US-008.
- Full user-visible processing cancellation remains deferred.
- Admin cost visibility and provider usage dashboards remain later work.

## Open Questions / Risks

- None blocking for task breakdown.
- Non-blocking: retry affordance copy may change after US-008 story design.
- Assumption: US-005 may use seeded or fake/local transitions for independent validation; production-grade queue/provider orchestration can be expanded in later processing stories.
