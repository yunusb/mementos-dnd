# Tasks - US-008 Retry a Failed Processing Step

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-008 - Retry a Failed Processing Step](../../product/milestones/M001/user-stories/US-008-retry-a-failed-processing-step.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design: [US-008 Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-004](../../decisions/ADR-004-split-session-processing-from-campaign-record.md), [ADR-005](../../decisions/ADR-005-delete-unpublished-sessions-during-active-processing.md), [ADR-009](../../decisions/ADR-009-use-mistral-processing-and-mvp-cost-guardrails.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-012](../../decisions/ADR-012-adopt-local-first-development-with-fake-provider-adapters.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-015](../../decisions/ADR-015-use-provider-limit-aware-audio-chunking.md), [ADR-016](../../decisions/ADR-016-use-mistral-small-4-for-campaign-log-generation.md)

## Acceptance Criteria Map

- `AC1`: Given transcription fails after raw audio was retained, when an invited table member retries the failed step, then retry uses the retained raw audio and does not require re-upload.
- `AC2`: Given campaign-log generation fails after a transcript exists, when an invited table member retries the failed step, then retry uses the existing transcript and does not rerun successful transcription.
- `AC3`: Given a retry succeeds, when an invited table member opens the session, then the session continues from the retried step's successful result.
- `AC4`: Given a retry fails again, when an invited table member opens the session, then the failed step remains visible and retry remains available if the failure is retryable.

## Review Status

- Task breakdown drafted on 2026-06-13.
- Task breakdown reviewed on 2026-06-13.
- Verdict: pass.
- `US008-T001` completed on 2026-06-13.
- `US008-T001` implementation review passed on 2026-06-13.
- `US008-T002` completed on 2026-06-13.
- `US008-T002` implementation review passed on 2026-06-13.
- `US008-T003` completed on 2026-06-13.
- `US008-T003` implementation review passed on 2026-06-13.
- `US008-T004` completed on 2026-06-13.
- `US008-T004` implementation review passed on 2026-06-13.
- `US008-T005` completed on 2026-06-13.
- `US008-T005` implementation and product-surface review passed on 2026-06-13.
- `US008-T006` completed on 2026-06-13.
- `US008-T006` validation, implementation, product-surface, security, and lifecycle review passed on 2026-06-13.
- US-008 is implemented.
- Recommended next step: start `US-008A` story-level design with `product-direction`.

## Task Overview

| ID | Task | Primary Skill / Focus | Status | Depends On | Validation |
|---|---|---|---|---|---|
| US008-T001 | Define Session Processing retry lifecycle behavior | tdd | Completed | US-005, US-006, US-007, DESIGN.md | Session Processing core tests |
| US008-T002 | Add Campaign Record member retry command contracts | tdd | Completed | US008-T001 | Campaign Record core access and orchestration tests |
| US008-T003 | Wire fake/local retry processing outcomes | Backend integration focus | Completed | US008-T001, US008-T002 | Server wiring and fake/local integration tests |
| US008-T004 | Expose retry through SvelteKit remote command | sveltekit | Completed | US008-T002, US008-T003 | Remote-driver and access-control integration tests |
| US008-T005 | Build member-facing retry UI | svelte-5 | Completed | US008-T004, DESIGN.md | Component and browser validation |
| US008-T006 | Add US-008 acceptance, security, and validation evidence | Validation and security evidence | Completed | US008-T005 | Focused acceptance, boundary, coverage, integration, browser, and build validation |

Unless explicitly marked not applicable, implementation task validation should include `npm run test:coverage` through the default `npm run validate` path when framework-free core/application code changes.

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

## Task Breakdown Review

**Verdict:** Pass.

**Scope reviewed:** US-008 story design readiness, acceptance-criteria traceability, bounded-context ownership, retry lifecycle sequencing, validation expectations, and privacy/redaction posture.

**Findings:** No blocking findings.

**Traceability:**
- `AC1` is covered by Session Processing retry lifecycle behavior, Campaign Record member retry command prerequisites, fake/local retry wiring, remote command exposure, retry UI copy, and final acceptance validation proving retained raw audio is reused without re-upload.
- `AC2` is covered by Campaign Record prerequisite checks, fake/local campaign-log retry wiring, remote command validation, retry UI copy, and final acceptance validation proving the existing transcript is reused without rerunning successful transcription.
- `AC3` is covered by fake/local retry success wiring, persisted transcript/campaign-log outcomes, session read/remote refresh behavior, member-facing UI validation, and final acceptance validation.
- `AC4` is covered by Session Processing repeated-failure behavior, fake/local retry failure wiring, failed-step read exposure, retry UI validation, and final acceptance validation proving retry remains available when retryable.

**Boundary review:**
- Session Processing owns retry lifecycle, provider attempt kind, failed-step transitions, repeated failure, and provider-boundary behavior.
- Campaign Record owns member authorization, session/material prerequisites, UI-safe retry command contracts, and product-facing reads.
- Membership and Access remains the source of campaign material access decisions.
- Real provider execution, queue scheduling, cancellation, provider selection, admin cost dashboards, transcript correction, campaign-log editing, revision saving, stale-save handling, publication, and retry-attempt history remain deferred unless explicitly scoped later.

**Validation review:**
- TDD is required for `US008-T001` and `US008-T002` because they change framework-free core/application behavior and authorization/prerequisite rules.
- Fake/local cross-context retry validation is represented in `US008-T003`.
- Access-controlled remote command validation is represented in `US008-T004`.
- Product-surface, accessibility, duplicate-submit, mobile, and denied-state validation is represented in `US008-T005`.
- Acceptance, no-real-provider, redaction, coverage, integration, browser, build, review, handoff, and lifecycle evidence is represented in `US008-T006`.

**Residual risks / assumptions:**
- US-008 can complete with deterministic fake/local retry outcomes; real provider retry validation remains gated provider work.
- The current processing status model is assumed sufficient for US-008. If durable retry-attempt history becomes required for correctness, implementation should route back to architecture-direction before adding a new persistence model.
- The broader open question about whether retry uses latest vocabulary hints, original processing-start snapshot, or retry-start snapshot remains non-blocking for this story and should not be resolved silently during implementation.

## Tasks

### US008-T001 - Define Session Processing Retry Lifecycle Behavior

**Status:** Completed
**Linked User Story:** US-008
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4
**Primary Skill / Focus:** tdd
**Additional Concerns:** idempotency, failed-step state transitions, retry attempt semantics, provider boundary, redaction
**Context / Area:** `src/lib/modules/session-processing/core/**`

**Goal:**
Define framework-free Session Processing behavior for retrying the latest failed processing step and returning the processing job to the correct active product step.

**Scope:**
- Model retry eligibility for failed transcription and failed campaign-log generation.
- Allow retry from `failed` to the relevant active status: transcription retry returns to `transcribing`; campaign-log retry returns to `generating_campaign_log`.
- Preserve `attemptKind: retry` for provider requests.
- Preserve repeated-failure behavior so a retry failure can leave the same failed step visible and retryable when appropriate.
- Keep retry idempotent enough that duplicate retry requests do not create duplicate visible outcomes.
- Keep provider payloads, prompts, transcript content, campaign-log content, and private audio content out of core status/failure data.

**Non-goals:**
- Real provider retry policies.
- Queue scheduling or worker infrastructure details.
- User-facing retry controls.
- New admin/cost dashboards.
- Cancellation or abandoned-job deletion behavior.

**Dependencies:**
- Completed US-005 durable processing status behavior.
- Completed US-006 transcript outcome behavior.
- Completed US-007 campaign-log outcome behavior.

**Implementation Notes:**
- Reuse the existing Session Processing service API and retry-shaped provider request concepts where possible.
- If implementation discovers a durable retry-attempt history is required beyond the current story, route back to architecture-direction before adding a new persistence model.

**Validation:**
- TDD unit tests proving retry eligibility and status transitions for failed transcription and failed campaign-log generation.
- TDD unit tests proving active, ready, missing, or mismatched states do not retry incorrectly.
- Tests proving retry provider requests are marked as retry attempts.
- Tests proving repeated failure can leave the same failed step visible.

**Definition of Done:**
- Session Processing core exposes retry behavior that can be called by a driver or collaborating context.
- Retry from transcription uses raw-audio processing input and moves the product state toward transcription.
- Retry from campaign-log generation uses transcript processing input and moves the product state toward campaign-log generation.
- Duplicate or invalid retry attempts produce safe, typed outcomes.
- Core remains free of SvelteKit, Cloudflare, Drizzle, provider SDKs, UI imports, and server-only infrastructure.

**Risks / Assumptions:**
- The current status model is expected to be sufficient for US-008. If attempt history becomes necessary for correctness, it should be handled as an explicit architecture/persistence decision.

**Implementation Result (2026-06-13):**
- Added framework-free Session Processing retry eligibility so `retryProcessingStep` only runs when the latest status is `failed` for the same failed step.
- Added a typed `retry_not_allowed` result for missing, active, ready, duplicate, or mismatched failed-step retry requests.
- Retrying failed transcription now moves the durable processing status back to `transcribing` before sending a retry-shaped transcription provider request that uses the supplied retained raw-audio reference.
- Retrying failed campaign-log generation now moves the durable processing status back to `generating_campaign_log` before sending a retry-shaped campaign-log provider request that uses the supplied transcript reference and does not call transcription.
- Repeated retry failure remains representable by recording a new failure after the retry has returned the job to an active state.
- Updated the adjacent vocabulary-context retry test to set up failed-step status first, preserving the existing `attemptKind: retry` vocabulary contract under the new lifecycle precondition.

**TDD Evidence (2026-06-13):**
- Red: `npm run test:unit -- src/lib/modules/session-processing/core/status.service.spec.ts` failed with 4 failing retry lifecycle tests because retry did not move failed status back to an active step, invalid retry requests still called the provider, and repeated retry failure kept the previous failure reason.
- Green: the same focused command passed after adding retry eligibility, active-step status transitions, and typed `retry_not_allowed` results.
- Refactor/adjacent: `npm run test:unit -- src/lib/modules/session-processing/core/service.spec.ts src/lib/modules/session-processing/core/status.service.spec.ts` initially failed because the older retry vocabulary-context test had no failed status setup; updating that test to establish the valid retry precondition restored the focused core suite.

**Validation Evidence (2026-06-13):**
- Passed: `npm run test:unit -- src/lib/modules/session-processing/core/service.spec.ts src/lib/modules/session-processing/core/status.service.spec.ts` with 2 files and 14 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries`.
- Passed: `npm run test:coverage` with 11 unit test files and 86 tests; all-files coverage 88.62% statements, 80.17% branches, 87.61% functions, 88.57% lines.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Integration in final validation: 14 integration test files and 73 tests passed.

**Implementation Review (2026-06-13):**
- Verdict: pass.
- Scope stayed inside Session Processing framework-free core service/result contracts and focused core tests for `US008-T001`.
- Core remained free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser code.
- No product-surface review was required because this task changed framework-free lifecycle behavior only.
- No durable retry-attempt history was introduced; the existing status model remained sufficient for this task.

### US008-T002 - Add Campaign Record Member Retry Command Contracts

**Status:** Completed
**Linked User Story:** US-008
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4
**Primary Skill / Focus:** tdd
**Additional Concerns:** authorization, material prerequisites, cross-context orchestration, redaction
**Context / Area:** `src/lib/modules/campaign-record/core/**`

**Goal:**
Add a Campaign Record service command that lets an invited table member retry the failed processing step for a session without exposing Session Processing internals to the UI.

**Scope:**
- Add core-owned command/result types for retrying a failed processing step.
- Authorize retry through existing campaign/session membership rules.
- Inspect current processing status and ensure only retryable failed steps can be retried.
- For failed transcription, locate the retained raw audio needed for retry and require no re-upload.
- For failed campaign-log generation, locate the existing draft transcript needed for retry and avoid rerunning successful transcription.
- Call a Campaign Record-owned retry SPI/port into Session Processing.
- Return UI-safe outcomes for accepted retry, not retryable, access denied, invalid input, and session not found.

**Non-goals:**
- Remote-function transport.
- Svelte UI controls.
- Provider calls or provider selection.
- Adding new campaign-log or transcript edit/revision behavior.
- Publishing or official record behavior.

**Dependencies:**
- `US008-T001`.
- Existing Campaign Record access-gated session material reads.
- Existing retained raw audio, draft transcript, and processing-status views.

**Implementation Notes:**
- Keep Campaign Record as the user-facing command owner and Session Processing as the processing job/retry owner.
- Keep response types free of transcript/campaign-log content unless that content is already part of a member-authorized session read.

**Validation:**
- TDD core tests for member retry of failed transcription using retained raw audio.
- TDD core tests for member retry of failed campaign-log generation using the existing transcript.
- TDD core tests for non-member denial, missing raw audio, missing transcript, non-failed state, mismatched failed step, and not-found outcomes.
- Tests proving denied and invalid outcomes do not include private material content.

**Definition of Done:**
- Campaign Record exposes a framework-free retry command through its service API.
- Retry commands are default-deny for non-members and invalid sessions.
- Retry uses the correct prerequisite material for each failed step.
- The service calls Session Processing through an SPI and does not import concrete server wiring, providers, queues, or UI.

**Risks / Assumptions:**
- Existing material readers expose enough retained raw audio and transcript metadata to prepare retry requests. If not, implementation should add minimal core-owned lookup support rather than leaking persistence rows.

**Implementation Result (2026-06-13):**
- Added a Campaign Record `retryFailedProcessingStep` service command with typed success, access-denied, not-found, invalid-input, and not-retryable outcomes.
- Authorized retry through the existing session-read membership rule before looking up private retry prerequisites.
- Required the latest processing status to be `failed` for the requested failed step before retry can proceed.
- Added a Campaign Record-owned `SessionProcessingRetryPort` SPI plus minimal prerequisite readers for retained raw audio and draft transcript processing references, because existing material reads did not expose every private processing input needed for retry.
- Failed transcription retry requests now use retained raw-audio processing input and return no raw-audio content in the command result.
- Failed campaign-log generation retry requests now use an existing draft transcript processing reference and return no transcript or campaign-log content in the command result.
- Invalid, non-member, missing-material, non-failed, and mismatched-step paths do not call the retry SPI and do not include private material content.
- The command currently uses the existing current campaign vocabulary-context helper when preparing retry requests; the broader snapshot-vs-latest vocabulary question remains open and is not settled by this task.

**TDD Evidence (2026-06-13):**
- Red: `npm run test:unit -- src/lib/modules/campaign-record/core/retry-processing.service.spec.ts` failed with 8 failing tests because `retryFailedProcessingStep` and the retry SPI/result contracts did not exist.
- Green: the same focused command passed after adding the command, result types, prerequisite readers, retry SPI, and service orchestration.
- Refactor/typing: `npm run check` initially failed because the retry command type was not discriminated for step narrowing and a fake access helper had an incorrect visible-session return type; converting the command to a discriminated union and correcting the fake restored typecheck.
- Contract gap found during review: added an invalid failed-step guard and test; the focused retry spec passed with 9 tests.

**Validation Evidence (2026-06-13):**
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/retry-processing.service.spec.ts` with 1 file and 9 tests.
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/service.spec.ts src/lib/modules/campaign-record/core/upload.service.spec.ts src/lib/modules/campaign-record/core/vocabulary-hints.service.spec.ts src/lib/modules/campaign-record/core/transcript-material.service.spec.ts src/lib/modules/campaign-record/core/campaign-log-material.service.spec.ts src/lib/modules/campaign-record/core/retry-processing.service.spec.ts` with 6 files and 59 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries`.
- Passed: `npm run test:coverage` with 12 unit test files and 95 tests; all-files coverage 88.3% statements, 78.83% branches, 86.8% functions, 88.25% lines.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Integration in final validation: 14 integration test files and 73 tests passed.

**Implementation Review (2026-06-13):**
- Verdict: pass.
- Scope stayed inside Campaign Record framework-free core command/result/API/SPI/service contracts plus focused core tests for `US008-T002`.
- Core remained free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser code.
- Access-denied and invalid/not-retryable results avoid failed-step prerequisite content, raw-audio storage keys, transcript text, campaign-log content, prompts, provider payloads, and private URLs.
- Fake/local and persistence wiring for the new retry/prerequisite SPIs remains correctly deferred to `US008-T003`.

### US008-T003 - Wire Fake/Local Retry Processing Outcomes

**Status:** Completed
**Linked User Story:** US-008
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4
**Primary Skill / Focus:** Backend integration focus
**Additional Concerns:** fake/local adapters, server wiring, idempotency, no-real-provider validation, redacted diagnostics
**Context / Area:** `src/lib/server/modules/session-processing/**`, `src/lib/server/modules/campaign-record/**`, adjacent integration tests

**Goal:**
Wire Campaign Record retry commands to deterministic fake/local Session Processing behavior so US-008 can be validated without real providers.

**Scope:**
- Add server-only retry composition from Campaign Record to Session Processing.
- Support deterministic fake/local retry success for transcription and campaign-log generation.
- Support deterministic fake/local retry failure for transcription and campaign-log generation.
- Store successful retry outcomes using existing draft transcript and draft campaign-log material writers.
- Keep repeated failure visible as failed and retryable.
- Keep diagnostics and operational records redacted: identifiers, step, attempt kind, duration/failure class are acceptable; raw audio, transcript text, campaign-log content, prompts, and provider responses are not.

**Non-goals:**
- Real Mistral/Voxtral adapter work.
- Cloudflare Queue scheduling.
- Admin cost dashboards.
- Provider benchmark updates.

**Dependencies:**
- `US008-T001`.
- `US008-T002`.
- Existing fake/local processing and outcome-storage wiring from US-006 and US-007.

**Implementation Notes:**
- Prefer extending the existing fake/local processing runtime over adding a second test-only processing path.
- Real providers remain opt-in and out of default local/CI validation.

**Validation:**
- Integration tests for retrying failed transcription from retained raw audio and continuing to later processing output.
- Integration tests for retrying failed campaign-log generation from the existing draft transcript without rerunning transcription.
- Integration tests for repeated retry failure preserving failed-step visibility and retryability.
- No-real-provider scan across Session Processing and Campaign Record server/runtime areas.
- Redaction assertions for diagnostics and operational records touched by retry.

**Definition of Done:**
- Fake/local retry execution can drive both successful and failed retry paths.
- Successful retry outcomes are persisted through the owning Campaign Record material writers.
- No default validation path requires real provider credentials or network provider calls.
- Import boundaries remain intact.

**Risks / Assumptions:**
- The fake/local runtime can model retry outcomes deterministically without introducing environment flags beyond existing fake controls.

**Implementation Result (2026-06-13):**
- Added a fake/local Session Processing retry port that composes through the existing Session Processing service API, uses `attemptKind: retry`, and shares stored transcript processing references with the fake/local start port.
- Added deterministic fake/local controls for initial failed transcription or campaign-log generation states and retry-time failures, so success and repeated-failure paths can be validated without real providers.
- Successful transcription retry now reads retained raw audio, stores a new draft transcript, continues into campaign-log generation, stores the draft campaign log, and reaches `ready_for_review`.
- Successful campaign-log retry now uses the existing draft transcript processing reference, does not rerun transcription, stores the draft campaign log, and reaches `ready_for_review`.
- Repeated retry failure records the same failed step again after the retry-active transition so the failed step remains visible and retryable.
- Campaign Record fake and Drizzle wiring now compose retained raw-audio readers, draft transcript processing-reference readers, and Session Processing retry ports.
- Fake and Drizzle upload repositories can return the latest retained raw-audio reference for retry without exposing private storage details through command results.
- Campaign Record retry transcription can use retained raw audio even when the member-facing session materials do not include a raw-audio material row.

**Pragmatic Test-First Evidence (2026-06-13):**
- Red: `npm run test:integration -- src/lib/server/modules/us008-retry-processing-wiring.integration.spec.ts` failed with 3 failing retry wiring scenarios because fake/local retry helper/composition was incomplete (`ReferenceError: sessionKey is not defined`).
- Green: the same focused command passed with 1 file and 3 tests after adding the shared fake/local retry helpers, retry port, retained raw-audio readers, and Campaign Record wiring.
- Adjacent green: `npm run test:integration -- src/lib/server/modules/us004-processing-wiring.integration.spec.ts src/lib/server/modules/us006-processing-outcome-wiring.integration.spec.ts src/lib/server/modules/us007-processing-outcome-wiring.integration.spec.ts src/lib/server/modules/us008-retry-processing-wiring.integration.spec.ts` passed with 4 files and 14 tests.
- Refactor/typing: `npm run check` initially found a fake upload retained-audio typing gap and an integration-test uploaded-state narrowing gap; tightening those and formatting restored typecheck and lint.

**Validation Evidence (2026-06-13):**
- Passed: `npm run test:integration -- src/lib/server/modules/us008-retry-processing-wiring.integration.spec.ts` with 1 file and 3 tests.
- Passed: adjacent processing wiring integration command with 4 files and 14 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries` with no dependency violations across 151 modules and 118 dependencies.
- Passed: `npm run test:coverage` with 12 unit test files and 95 tests; all-files coverage 88.42% statements, 79.03% branches, 86.8% functions, 88.37% lines.
- Passed: `npm run validate`, including check, lint, boundaries, coverage, all integration tests, build, and Cloudflare adapter output.
- Integration in final validation: 15 integration test files and 76 tests passed.
- No-real-provider scan: `rg -n "Mistral|Voxtral|fetch\(|openai|mistral|voxtral" src/lib/server/modules/session-processing src/lib/server/modules/campaign-record src/lib/server/modules/us008-retry-processing-wiring.integration.spec.ts` returned no matches.

**Implementation Review (2026-06-13):**
- Verdict: pass.
- Scope stayed inside server-only fake/local Session Processing composition, Campaign Record service wiring, retained raw-audio repository reads, a focused US-008 retry wiring integration spec, and one minimal Campaign Record core prerequisite fallback.
- The changed paths keep concrete server/runtime wiring outside framework-free cores; core retry behavior remains covered by `US008-T001` and `US008-T002`.
- Diagnostics and retry command results remain redacted: no transcript text, campaign-log content, raw-audio storage keys, prompts, provider payloads, or private URLs are returned.
- Real provider retry, queue scheduling, retry-attempt history, and vocabulary snapshot policy remain deferred as planned.

### US008-T004 - Expose Retry Through SvelteKit Remote Command

**Status:** Completed
**Linked User Story:** US-008
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4
**Primary Skill / Focus:** sveltekit
**Additional Concerns:** remote input validation, access-control mapping, UI-safe response shape, redaction
**Context / Area:** `src/lib/modules/campaign-record/adapters/drivers/remote/**`, `src/lib/server/modules/campaign-record/wiring.ts`

**Goal:**
Expose the Campaign Record retry command to the member-facing app through a SvelteKit remote command with UI-safe responses.

**Scope:**
- Add a remote command for retrying the failed processing step for a campaign session.
- Validate transport input and authenticated fake/local caller.
- Map core outcomes to UI-safe remote results.
- Preserve typed access denial and invalid/not-retryable outcomes.
- Ensure non-member retry attempts do not reveal failed step, retryability, transcript text, campaign-log content, raw-audio details, provider details, or private material metadata.

**Non-goals:**
- UI controls.
- Real provider invocation.
- Adding public HTTP APIs outside the accepted SvelteKit remote-function driver pattern.
- Changing existing session read response content except where retry state needs a UI-safe flag/copy.

**Dependencies:**
- `US008-T002`.
- `US008-T003`.

**Implementation Notes:**
- Follow existing Campaign Record remote driver patterns for input validation, fake/local caller extraction, and UI-safe error codes.
- Remote response should be sufficient for UI state refresh but should not duplicate private session material content.

**Validation:**
- Integration tests for member retry command success.
- Integration tests for non-member denial without private material leakage.
- Integration tests for invalid input, not found, non-failed, missing prerequisite material, and repeated failure retryability outcomes.
- Import-boundary checks.

**Definition of Done:**
- The app has a typed remote retry command for member-facing retry interactions.
- Access-denied and invalid responses are safe for UI display.
- Existing session read/list remote behavior remains compatible.

**Risks / Assumptions:**
- SvelteKit remote command semantics remain the accepted driver pattern for member-facing mutations in this app.

**Implementation Result (2026-06-13):**
- Added a Campaign Record processing remote driver adapter with a `retryFailedProcessingStep` command handler.
- Added a SvelteKit `command('unchecked', ...)` remote entrypoint for retry, following the existing remote-function driver pattern and current SvelteKit remote command API.
- The adapter validates transport input before caller extraction and only accepts the two failed-step values: `transcription` and `campaign_log_generation`.
- The adapter maps fake/local authenticated callers to core `AuthenticatedPerson` values and delegates all retry policy, access control, and prerequisite checks to Campaign Record core.
- Remote results are UI-safe: success returns only the retried step; access denied preserves concealment metadata; not-found, invalid-input, and not-retryable results are typed without private raw-audio, transcript, campaign-log, provider, prompt, or storage details.

**Pragmatic Test-First Evidence (2026-06-13):**
- Red: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-processing.integration.spec.ts` failed because `session-processing.adapter` and `session-processing.remote` did not exist.
- Green: the same focused command passed with 1 file and 10 tests after adding the remote adapter and command.
- Adjacent green: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-upload.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/vocabulary-hints.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-processing.integration.spec.ts` passed with 4 files and 34 tests.

**Validation Evidence (2026-06-13):**
- Passed: focused T004 remote-driver integration command with 1 file and 10 tests.
- Passed: adjacent Campaign Record remote integration command with 4 files and 34 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries` with no dependency violations across 154 modules and 121 dependencies.
- Passed: `npm run test:coverage` with 12 unit test files and 95 tests; all-files coverage 88.42% statements, 79.03% branches, 86.8% functions, 88.37% lines.
- Passed: `npm run validate`, including check, lint, boundaries, coverage, all integration tests, build, and Cloudflare adapter output.
- Integration in final validation: 16 integration test files and 86 tests passed.
- No-real-provider scan: `rg -n "Mistral|Voxtral|fetch\(|openai|mistral|voxtral" src/lib/modules/campaign-record/adapters/drivers/remote/session-processing.* src/lib/server/modules/session-processing src/lib/server/modules/campaign-record` returned no matches.

**Implementation Review (2026-06-13):**
- Verdict: pass.
- Scope stayed inside Campaign Record remote driver files and focused remote integration tests for `US008-T004`.
- Business rules remain in Campaign Record core; the remote adapter only validates transport input, extracts caller context, delegates, and maps UI-safe outcomes.
- No frontend product-surface review was required because this task exposed the command only; UI controls are still planned for `US008-T005`.
- The remote response shape avoids transcript text, campaign-log content, raw-audio storage keys, prompts, provider payloads, and private URLs.

### US008-T005 - Build Member-Facing Retry UI

**Status:** Completed
**Linked User Story:** US-008
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** sveltekit, shadcn-svelte
**Additional Concerns:** accessibility, responsive behavior, product-surface validation, duplicate submission, denied states
**Context / Area:** `src/lib/components/campaign-record/**`, `src/routes/**`

**Goal:**
Render retry controls and retry-aware failed/active states in the session workspace for invited table members.

**Scope:**
- Update processing-status UI so failed transcription and failed campaign-log generation have step-specific recovery copy.
- Add a step-specific retry action near the processing status summary.
- Show transcription retry copy that retained raw audio will be reused and no re-upload is needed.
- Show campaign-log retry copy that the existing transcript will be reused and transcription will not rerun.
- Disable or replace retry controls while retry submission is pending or active.
- Preserve draft transcript visibility after campaign-log failure.
- Preserve no-transcript/no-campaign-log generated content after transcription failure.
- Ensure mobile layout keeps the failed step and retry action reachable without horizontal overflow.

**Non-goals:**
- Cancellation controls.
- Provider/debug details.
- Retry-attempt history.
- Transcript correction, campaign-log editing, saving revisions, stale-save behavior, publication, or admin cost views.

**Dependencies:**
- `US008-T004`.
- [US-008 Design](DESIGN.md).

**Implementation Notes:**
- Follow the US-008 story design first-screen contract and state matrix.
- Use existing app-owned presentation components and established Svelte 5 patterns.
- Keep shadcn-svelte primitives in UI/presentation components only.

**Validation:**
- Component tests for failed transcription retryable UI, failed campaign-log retryable UI, pending retry submission, retry-active states, repeated failure, and compact list cues.
- Playwright E2E tests for member retry transcription success, member retry campaign-log success, repeated retry failure, non-member no retry controls/content, and mobile no horizontal overflow.
- Accessibility assertions for specific retry button names and status text where practical.
- `npm run validate:browser` after implementation.

**Definition of Done:**
- Invited table members can see and trigger the appropriate retry action from the failed session state.
- Retry UI copy matches the story design and avoids provider internals.
- Non-members and unauthenticated users cannot see retry controls or private processing/material details.
- UI states are usable on desktop and mobile.

**Risks / Assumptions:**
- The UI can refresh session state after retry through existing route/remote-function patterns without introducing a live progress channel.

**Implementation Result (2026-06-13):**
- Extended the session processing status panel with step-specific retry copy, retry buttons, pending submission state, active retry context, repeated-failure feedback, unavailable retry feedback, and UI-safe success/error messages.
- Wired the session workspace to call the `retryFailedProcessingStep` SvelteKit remote command and refresh the `openCampaignSession` remote query after accepted retry commands.
- Updated failed draft transcript and failed draft campaign-log copy to point members back to the processing status retry action instead of describing retry as future work.
- Preserved transcript visibility after campaign-log failure and kept retry controls near the processing status summary.
- Added fake/local browser-validation support where uploaded filenames containing `fail-transcription` or `fail-campaign-log` produce deterministic initial fake processing failures; default fake/local processing success remains unchanged.
- Added dedicated fake/local campaign members for retry browser scenarios so the accepted-upload guardrail tests do not interfere with retry validation.

**Pragmatic Test-First Evidence (2026-06-13):**
- Red: `npm run test:component -- src/lib/components/campaign-record/session-processing-status.svelte.spec.ts src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts src/lib/components/campaign-record/session-draft-transcript.svelte.spec.ts` failed with 9 expected failures because the old UI still used planned-retry copy and had no retry action, pending state, active retry context, or repeated-failure feedback.
- Green: the same focused component command passed with 3 files and 23 tests after adding retry-aware status, transcript, and campaign-log copy.
- Red: `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` failed with 2 expected failures because the session workspace had no retry command dispatch.
- Green: the same workspace component command passed with 1 file and 2 tests after adding injectable retry command wiring and session refresh behavior.
- Refactor/selector tightening: Playwright initially reached the intended states but failed on strict text matches for `Failed` and `Ready for Review`; exact-label selectors restored a stable browser suite.

**Validation Evidence (2026-06-13):**
- Passed: focused component command for processing status, draft campaign log, draft transcript, and session materials with 4 files and 25 tests.
- Passed: `npm run test:integration -- src/lib/server/modules/us008-retry-processing-wiring.integration.spec.ts` with 1 file and 3 tests.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-processing.integration.spec.ts` with 1 file and 10 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries` with no dependency violations across 155 modules and 122 dependencies.
- Passed: no-real-provider scan across touched Session Processing, Campaign Record server/remote/UI, and browser-test paths returned no matches for real provider calls or provider SDK names.
- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts` with 16 Playwright tests, including US-008 retry transcription success, retry campaign-log success with mobile no-horizontal-overflow check, and non-member retry concealment.
- Passed: `npm run validate`, including typecheck, lint, boundaries, unit coverage, all integration tests, and build. Coverage summary: 88.42% statements, 79.03% branches, 86.8% functions, 88.37% lines; integration summary: 16 files and 86 tests passed.
- Passed: `npm run validate:browser`, including all component-browser tests with 4 files and 25 tests plus all Playwright tests with 16 tests.

**Implementation Review (2026-06-13):**
- Verdict: pass.
- Scope stayed inside member-facing Campaign Record UI, the session route refresh seam, fake/local browser-validation controls, and focused component/Playwright tests.
- UI copy follows the US-008 first-screen contract: failed transcription names retained raw audio and no re-upload; failed campaign-log generation names existing transcript reuse and no transcription rerun; provider internals remain hidden.
- Non-member browser paths continue to conceal processing status, retry controls, raw audio, transcript, campaign-log, and retry details.
- Product-surface validation covers desktop retry success, mobile campaign-log failure/retry with no horizontal overflow, pending/active/repeated-failure component states, compact failed-step cues, and supporting transcript visibility after campaign-log failure.
- No cancellation, retry-attempt history, provider selection, transcript editing, campaign-log editing, publication, real provider calls, or queue/provider changes were introduced.

### US008-T006 - Add US-008 Acceptance, Security, And Validation Evidence

**Status:** Completed
**Linked User Story:** US-008
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4
**Primary Skill / Focus:** Validation and security evidence
**Additional Concerns:** lifecycle docs, no-real-provider validation, redaction, review, handoff
**Context / Area:** `docs/work/M001-US-008/**`, `docs/product/milestones/M001/**`, validation scripts and evidence

**Goal:**
Complete US-008 with fresh acceptance, security, boundary, product-surface, and lifecycle evidence.

**Scope:**
- Run focused validation for retrying failed transcription from retained raw audio without re-upload.
- Run focused validation for retrying failed campaign-log generation from an existing transcript without rerunning transcription.
- Prove retry success continues to the normal generated-material path.
- Prove repeated retry failure leaves the failed step visible and retry available when retryable.
- Prove non-member and unauthenticated paths do not expose failed-step, retryability, transcript, campaign-log, raw-audio, or provider details.
- Run no-real-provider scans for default fake/local behavior.
- Run import-boundary, coverage, integration, browser, build, and full validation commands required by changed surfaces.
- Record TDD/pragmatic test-first evidence from prior tasks.
- Run implementation and product-surface review for completed work.
- Update `TASKS.md`, the US-008 User Story status, `M001.md`, and `docs/STATE.md` with final status and next action.
- Use `handoff-writer` after accepted validation and review evidence changes.

**Non-goals:**
- Implementing new production behavior.
- Adding real provider credentials, live provider tests, or production deployment changes.
- Implementing cancellation, provider selection, queue administration, admin cost dashboards, transcript correction, campaign-log editing, revision saving, stale-save handling, publication, or retry-attempt history beyond what the accepted story requires.

**Dependencies:**
- `US008-T005`.

**Implementation Notes:**
- This task is evidence and lifecycle completion work; TDD is not applicable unless a defect is found that requires behavior changes.
- If any acceptance path fails, route back to the owning implementation task instead of marking US-008 complete.
- Keep validation evidence concise but concrete enough for a future session to trust the result.

**Validation:**
- Focused Session Processing core retry tests.
- Focused Campaign Record core command/access tests.
- Focused fake/local retry integration tests.
- Focused remote-driver/access tests.
- Component tests and Playwright US-008 E2E tests.
- `npm run validate`.
- `npm run validate:browser`.
- No-real-provider scan across Session Processing and Campaign Record server/runtime areas.
- Product-surface browser evidence for desktop and mobile retry rendering.

**Definition of Done:**
- All US-008 acceptance criteria are validated with fresh evidence.
- Security/redaction and no-real-provider expectations are validated.
- Implementation and product-surface reviews pass or have accepted follow-up routing.
- Lifecycle docs identify the next story/workflow.

**Risks / Assumptions:**
- US-008 can complete with deterministic fake/local retry outcomes; real provider retry validation remains gated and out of default CI until provider work is explicitly scoped.

**Implementation Result (2026-06-13):**
- Completed US-008 evidence and lifecycle closure without new production behavior changes.
- Verified acceptance coverage across Session Processing retry lifecycle, Campaign Record member retry command/access rules, fake/local retry wiring, SvelteKit remote command mapping, member-facing retry UI, and non-member denial paths.
- Marked `US-008` implemented in the User Story and milestone index.
- Updated canonical lifecycle state so the next work is `US-008A - Align Visual Experience With Product Direction`.

**TDD / Test-First Evidence (2026-06-13):**
- Not applicable for `US008-T006`; this task recorded validation, review, and lifecycle evidence only.
- TDD/pragmatic test-first evidence for behavior and UI implementation lives in `US008-T001` through `US008-T005`.

**Validation Evidence (2026-06-13):**
- Passed: `npm run test:unit -- src/lib/modules/session-processing/core/service.spec.ts src/lib/modules/session-processing/core/status.service.spec.ts` with 2 files and 14 tests, covering retry lifecycle and provider retry request behavior.
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/retry-processing.service.spec.ts` with 1 file and 9 tests, covering member retry authorization, prerequisites, and safe outcomes.
- Passed: `npm run test:integration -- src/lib/server/modules/us008-retry-processing-wiring.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-processing.integration.spec.ts` with 2 files and 13 tests, covering fake/local retry composition and remote command/access mapping.
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-processing-status.svelte.spec.ts src/lib/components/campaign-record/session-materials.svelte.spec.ts src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts src/lib/components/campaign-record/session-draft-transcript.svelte.spec.ts` with 4 files and 25 tests.
- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts` with 16 Playwright tests, including US-008 retry transcription, retry campaign-log generation, mobile no-horizontal-overflow coverage, and non-member retry concealment.
- Passed: no-real-provider scan across Session Processing, Campaign Record server/remote/UI, and browser-test paths returned no matches for provider SDK names or direct `fetch(` calls in the scanned default fake/local retry paths.
- Passed: `npm run validate`, including typecheck, lint, import boundaries, unit coverage, all integration tests, and build. Coverage summary: 88.42% statements, 79.03% branches, 86.8% functions, 88.37% lines. Integration summary: 16 files and 86 tests passed.
- Passed: `npm run validate:browser`, including all component-browser tests with 4 files and 25 tests plus all Playwright tests with 16 tests.

**Acceptance Evidence (2026-06-13):**
- `AC1`: Covered by Session Processing retry lifecycle tests, Campaign Record core retry prerequisite tests, fake/local wiring integration, component retry copy, and Playwright retry transcription without re-upload.
- `AC2`: Covered by Campaign Record draft-transcript prerequisite tests, fake/local campaign-log retry integration, remote-driver validation, component transcript-preservation tests, and Playwright campaign-log retry from an existing transcript.
- `AC3`: Covered by fake/local retry success integration, remote session refresh behavior, component success/active-state coverage, and Playwright ready-for-review continuation after accepted retry.
- `AC4`: Covered by Session Processing repeated-failure lifecycle tests, fake/local repeated failure support, component repeated-failure feedback, and retryable failed-step UI coverage.

**Final Review (2026-06-13):**
- Verdict: pass.
- Review mode: mixed implementation, validation, product surface, security/redaction, and lifecycle drift.
- Findings: no blocking findings.
- Traceability is complete from `US-008` acceptance criteria through core, adapter, remote, UI, and browser evidence.
- Security and privacy posture passed: non-member paths conceal processing status, retry controls, raw-audio details, transcript text, campaign-log content, failed-step retryability, provider payloads, prompts, stack traces, and private URLs.
- Import-boundary and architecture posture passed: core behavior remains framework-free, remote functions stay at driver boundaries, and fake/local provider behavior remains deterministic with real providers gated out of default validation.
- Product-surface posture passed: member-facing retry states explain failed step, retained raw-audio or transcript reuse, no re-upload/no transcription rerun, pending/active retry state, repeated failure, desktop journey, mobile no-horizontal-overflow, and denied-state concealment.

**Handoff Update (2026-06-13):**
- Source event: `US008-T006` validation and lifecycle closure.
- Docs updated: `docs/work/M001-US-008/TASKS.md`, `docs/product/milestones/M001/user-stories/US-008-retry-a-failed-processing-step.md`, `docs/product/milestones/M001/M001.md`, and `docs/STATE.md`.
- Current state: US-008 is implemented; US-008A is the next active User Story.
- Validation status: Passed.
- Open questions / risks: real-provider retry validation remains gated and out of scope; retry vocabulary snapshot timing remains a non-blocking processing-context question.
- Next action: create `docs/work/M001-US-008A/DESIGN.md` with `product-direction`, then review and break down implementation/validation tasks.
- Recommended next skill: `product-direction`.
