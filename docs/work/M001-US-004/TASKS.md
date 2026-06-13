# Tasks - US-004 Use Vocabulary Hints During Processing

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-004 - Use Vocabulary Hints During Processing](../../product/milestones/M001/user-stories/US-004-use-vocabulary-hints-during-processing.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design not applicable because US-004 does not change user-facing surfaces.
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-004](../../decisions/ADR-004-split-session-processing-from-campaign-record.md), [ADR-009](../../decisions/ADR-009-use-mistral-processing-and-mvp-cost-guardrails.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-012](../../decisions/ADR-012-adopt-local-first-development-with-fake-provider-adapters.md), [ADR-013](../../decisions/ADR-013-use-postgres-operational-records-and-posthog-telemetry.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-015](../../decisions/ADR-015-use-provider-limit-aware-audio-chunking.md), [ADR-016](../../decisions/ADR-016-use-mistral-small-4-for-campaign-log-generation.md)

## Acceptance Criteria Map

- `AC1`: Saved campaign vocabulary hints can be supplied as preferred vocabulary context when transcription starts or retries.
- `AC2`: Saved campaign vocabulary hints can be supplied as preferred vocabulary context when campaign-log generation starts or retries.
- `AC3`: Processing can still proceed when no saved vocabulary hints exist.

## Review Status

- Task breakdown drafted on 2026-06-12.
- Task breakdown reviewed on 2026-06-12.
- Verdict: pass.
- `US004-T001` completed on 2026-06-12.
- `US004-T002` completed on 2026-06-12.
- `US004-T003` completed on 2026-06-12.
- `US004-T004` completed on 2026-06-12.
- Recommended next step: run `task-breakdown` for `US-005`.

## Task Overview

| ID | Task | Primary Skill / Focus | Status | Depends On | Validation |
|---|---|---|---|---|---|
| US004-T001 | Define Session Processing vocabulary-context contracts | tdd | Completed | US-003 | Core/application tests |
| US004-T002 | Supply saved hints when Campaign Record starts processing | tdd | Completed | US004-T001 | Campaign Record core tests |
| US004-T003 | Wire fake/local vocabulary-context processing requests | Backend integration focus | Completed | US004-T001, US004-T002 | Server wiring and adapter integration tests |
| US004-T004 | Add US-004 acceptance, boundary, and redaction validation | Validation and security evidence | Completed | US004-T003 | Coverage, integration, import-boundary, build validation |

Unless explicitly marked not applicable, implementation task validation should include `npm run test:coverage` through the default `npm run validate` path when framework-free core/application code changes.

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

## Task Breakdown Review (2026-06-12)

**Verdict:** Pass.

**Scope reviewed:** US-004 task sequencing, acceptance-criteria traceability, design-not-applicable gate, bounded-context ownership, validation expectations, privacy/redaction posture, and lifecycle state alignment.

**Findings:** No blocking findings after correcting future validation wording in `US004-T004`.

**Traceability:**
- `AC1` is covered by Session Processing vocabulary-context contracts, provider-facing fake transcription requests, Campaign Record hint resolution during processing start, fake/local wiring, and final acceptance validation.
- `AC2` is covered by the same vocabulary-context contract for campaign-log generation requests, fake/local request recording, and final acceptance validation.
- `AC3` is covered by explicit empty-context behavior in Session Processing, Campaign Record processing-start behavior for no-hints campaigns, fake/local integration tests, and final acceptance validation.

**Boundary review:**
- Campaign Record remains the owner of saved vocabulary hints and retained raw-audio references.
- Session Processing remains the owner of processing contracts and provider orchestration.
- Real queues, real providers, durable processing-job persistence, processing status UI, and retry UI stay deferred to later stories.
- Story design is explicitly not applicable because US-004 does not change user-facing surfaces.

**Validation review:**
- TDD is required for `US004-T001` and `US004-T002`.
- Integration validation is represented in `US004-T003`.
- Acceptance, import-boundary, no-real-provider, and redaction evidence are represented in `US004-T004`.

**Residual risks / assumptions:**
- Retry support is contract-level compatibility in US-004; full failed-step retry orchestration remains owned by later retry stories.
- Latest-hints versus snapshot timing remains non-blocking and should not be silently settled beyond accepted upload start behavior.

## Tasks

### US004-T001 - Define Session Processing Vocabulary-Context Contracts

**Status:** Completed
**Linked User Story:** US-004
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** tdd
**Additional Concerns:** bounded-context ownership, provider-boundary privacy, fake-provider compatibility
**Context / Area:** `src/lib/modules/session-processing/core/**`, Session Processing provider SPIs, cross-context start/retry request contracts

**Goal:**
Create framework-free Session Processing contracts for carrying preferred vocabulary context into transcription and campaign-log generation work.

**Scope:**
- Add a Session Processing core module if it does not already exist, following the accepted module layout.
- Define core-owned start/retry request shapes that can carry campaign ID, session ID, retained raw-audio reference metadata needed for processing, primary language expectations, and preferred vocabulary terms.
- Define provider-facing transcription and summary request SPIs that receive preferred vocabulary context without exposing provider SDK payloads in core.
- Add fake provider/request recorders for tests so transcription and campaign-log generation inputs can be inspected without real providers.
- Ensure empty vocabulary context is valid and does not block processing.
- Preserve retry compatibility by using the same vocabulary-context shape for start and retry request contracts, while leaving full failed-step retry orchestration to later retry stories.

**Non-goals:**
- Cloudflare Queues implementation.
- Durable processing-job persistence.
- Real Voxtral or Mistral provider adapters.
- Processing progress UI or retry UI.
- Transcript reconstruction, campaign-log schema validation, or provider quality measurement.
- Choosing latest-hints versus snapshot-at-start semantics beyond accepting vocabulary context on requests.

**Dependencies:**
- US-003 vocabulary hints exist as Campaign Record-owned saved campaign context.
- ADR-004 makes Session Processing the owner of processing jobs and provider orchestration.
- ADR-015 and ADR-016 define later chunking and campaign-log generation constraints.

**Implementation Notes:**
- Core types must not import SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, or UI code.
- Vocabulary terms are processing context, not a managed glossary.
- Preferred vocabulary improves provider context but must not imply guaranteed transcript or summary quality.
- Do not log vocabulary hint text in operational records; record counts or identifiers when diagnostics need visibility.

**Validation:**
- TDD core/application tests with fake SPIs proving:
  - transcription requests include supplied preferred vocabulary terms;
  - campaign-log generation requests include supplied preferred vocabulary terms;
  - empty preferred vocabulary is accepted for both steps;
  - retry-shaped requests can carry the same vocabulary context without full retry orchestration.
- Run focused unit tests for Session Processing core.
- Run `npm run test:coverage` after framework-free core behavior changes.

**Definition of Done:**
- Session Processing has stable framework-free contracts for preferred vocabulary context.
- Fake provider/request tests prove transcription and campaign-log generation can receive supplied hints and can proceed without hints.
- No provider, queue, Drizzle, SvelteKit, or UI imports leak into core.

**Risks / Assumptions:**
- The exact prompt/provider mapping belongs to later provider-adapter tasks; this task only creates the core vocabulary-context contract.
- Retry support in this task is contract-level compatibility, not a completed user-visible retry workflow.

**Implementation Result (2026-06-12):**
- Added a framework-free `Session Processing` core module with a service API for running transcription, running campaign-log generation, and retry-shaped processing steps.
- Added core-owned value objects, commands, result types, vocabulary-context entities, and provider SPIs for transcription and campaign-log generation.
- Provider requests now carry `attemptKind` plus a copied `vocabularyContext` containing primary language and preferred vocabulary terms.
- Empty preferred vocabulary is accepted for both transcription and campaign-log generation.
- Updated the module-layout smoke test so the current contexts expose framework-free service APIs for Campaign Record, Membership and Access, and Session Processing.

**TDD Evidence (2026-06-12):**
- Red: `npm run test:unit -- src/lib/modules/session-processing/core/service.spec.ts` failed because `./service` did not exist.
- Green: after adding the Session Processing core contracts/service, `npm run test:unit -- src/lib/modules/session-processing/core/service.spec.ts` passed with 4 tests.
- Refactor: added Session Processing to the module-layout smoke test and renamed the test from US-001-specific wording to current-context wording.

**Validation Evidence (2026-06-12):**
- Passed: `npm run test:unit -- src/lib/modules/session-processing/core/service.spec.ts` with 4 tests.
- Passed: `npm run test:unit -- src/lib/modules/module-layout.spec.ts` with 1 test.
- Passed: `npm run test:unit -- src/lib/modules/module-layout.spec.ts src/lib/modules/session-processing/core/service.spec.ts` with 5 tests.
- Passed: `npm run check:boundaries`.
- Passed: `npm run test:coverage` with 54 tests and coverage summary: 87.08% statements, 75.49% branches, 82.35% functions, 87.08% lines.
- Failed then fixed: `npm run validate` initially failed because the no-hints test helper omitted `primaryLanguage`.
- Failed then fixed: `npm run validate` then failed on Prettier formatting for new Session Processing files.
- Passed: `npm run validate` after the test helper and formatting fixes.

**Implementation Review (2026-06-12):**
- Verdict: Pass.
- Scope: changes stayed within Session Processing framework-free core contracts/service/tests, the shared module-layout smoke test, and lifecycle docs. No Campaign Record hint-resolution behavior, server wiring, provider adapter, queue, persistence, remote function, or UI behavior was implemented.
- Boundaries: core imports no SvelteKit, `$lib/server/**`, Drizzle, Cloudflare bindings, provider SDKs, shadcn, Tailwind UI helpers, Svelte components, routes, or browser UI code; `npm run check:boundaries` passed.
- TDD: strict TDD was applied for the observable Session Processing vocabulary-context behavior.
- Cleanup: generated validation artifacts are ignored by the repo; no dev server or watch process remains running.

### US004-T002 - Supply Saved Hints When Campaign Record Starts Processing

**Status:** Completed
**Linked User Story:** US-004
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** tdd
**Additional Concerns:** Campaign Record ownership, cross-context boundary, upload acceptance, optional hints
**Context / Area:** `src/lib/modules/campaign-record/core/**`, Campaign Record outbound Session Processing start SPI

**Goal:**
When a session audio upload is accepted, Campaign Record reads saved campaign vocabulary hints and supplies them as preferred vocabulary context to the Session Processing start boundary.

**Scope:**
- Extend the Campaign Record outbound processing-start SPI so it can carry a core-owned start-processing request with retained raw-audio data and preferred vocabulary context.
- Resolve saved campaign vocabulary hints from the existing Campaign Record vocabulary-hints repository during accepted upload completion.
- Map saved hint text into ordered preferred vocabulary terms for processing.
- Ensure processing start still occurs when the campaign has no vocabulary hints.
- Ensure processing start is not called for denied, invalid, rejected, aborted, failed-validation, or over-guardrail upload paths.
- Keep the vocabulary-hints list campaign-scoped and optional.

**Non-goals:**
- Changing vocabulary-hints CRUD behavior.
- Session-specific hints.
- Full glossary management.
- Queue worker implementation.
- Real provider prompt formatting.
- Processing status or retry UI.

**Dependencies:**
- US004-T001 vocabulary-context contracts.
- US-002 accepted-upload processing-start SPI.
- US-003 Campaign Record vocabulary-hints repository and fake/Drizzle adapters.

**Implementation Notes:**
- Campaign Record owns saved vocabulary hints and retained raw-audio references.
- Session Processing owns provider orchestration; Campaign Record should only supply context through the explicit processing-start boundary.
- If target-context service API types are introduced in US004-T001, keep the cross-context mapping explicit and framework-free.
- Do not leak provider payloads, prompts, transcript content, or campaign-log content into Campaign Record core.

**Validation:**
- TDD Campaign Record core tests proving:
  - accepted upload with saved hints calls the processing-start port with those hints;
  - accepted upload with no hints still calls the processing-start port with an empty context;
  - denied or invalid upload paths do not read private hints unnecessarily and do not call processing start;
  - existing upload acceptance, guardrail, media validation, and abort behavior remains green.
- Run focused Campaign Record unit tests.
- Run `npm run test:coverage` after framework-free core behavior changes.

**Definition of Done:**
- Accepted uploads supply saved campaign vocabulary hints to the processing-start boundary.
- No-hints campaigns still proceed to processing.
- Existing upload and vocabulary-hints behavior remains compatible.
- TDD evidence is recorded in this task doc during implementation.

**Risks / Assumptions:**
- The US-004 story accepts that a later product or architecture decision may choose latest hints, snapshot at processing start, or snapshot at retry start. This task should not silently settle that larger policy beyond what accepted upload start needs.

**Implementation Result (2026-06-12):**
- Extended the Campaign Record outbound `SessionProcessingStartPort` so accepted uploads are passed as a framework-free start request containing the uploaded raw-audio reference and `VocabularyContext`.
- Campaign Record now reads saved campaign-level vocabulary hints during accepted upload completion and maps hint text into ordered preferred vocabulary terms.
- Accepted uploads with no saved hints still start processing with French-first empty preferred vocabulary context.
- Denied and invalid upload paths do not read private vocabulary hints and do not call the processing-start boundary.
- Updated fake processing-start ports and existing upload integration fakes to record the new request shape.

**TDD Evidence (2026-06-12):**
- Red: `npm run test:unit -- src/lib/modules/campaign-record/core/upload.service.spec.ts` failed because accepted upload completion still called `startProcessing` with only the uploaded object and did not read saved vocabulary hints.
- Green: after adding the Campaign Record vocabulary-context mapping and start-request shape, `npm run test:unit -- src/lib/modules/campaign-record/core/upload.service.spec.ts` passed.
- Refactor/regression: added a denied/invalid-path regression proving private hints are not read when processing will not start.

**Validation Evidence (2026-06-12):**
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/upload.service.spec.ts` with 21 tests.
- Passed: `npm run check`.
- Passed: `npm run test:integration` with 7 files and 43 tests.
- Passed: `npm run check:boundaries`.
- Failed then fixed: `npm run validate` initially failed on an unused type import in `upload.service.spec.ts`.
- Passed: `npm run validate` after removing the unused import. The full path included typecheck, lint, import-boundary checks, coverage, integration tests, and build. Coverage summary: 87.5% statements, 75.98% branches, 83.33% functions, 87.5% lines.

**Implementation Review (2026-06-12):**
- Verdict: Pass.
- Scope: changes stayed within Campaign Record core upload behavior, the outbound Session Processing start SPI, fake/server wiring types, existing upload integration fakes, and lifecycle docs. No provider adapter, queue, persistence schema, remote function, UI, or retry orchestration behavior was added.
- Boundaries: Campaign Record owns saved vocabulary hints and passes framework-free context through the explicit Session Processing start boundary; no SvelteKit, Drizzle, Cloudflare, provider SDK, `$lib/server/**`, or UI imports were added to core.
- Privacy: denied and invalid paths avoid unnecessary private hint reads; no raw audio, transcript, campaign-log, prompt, or provider payload content is logged or exposed.
- Product surface: not applicable because `US004-T002` has no user-facing UI changes.

### US004-T003 - Wire Fake/Local Vocabulary-Context Processing Requests

**Status:** Completed
**Linked User Story:** US-004
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Backend integration focus
**Additional Concerns:** local-first adapters, server-only wiring, integration tests, redaction
**Context / Area:** `src/lib/server/modules/campaign-record/**`, `src/lib/server/modules/session-processing/**`, server wiring and fake/local adapters

**Goal:**
Wire fake/local processing adapters so integration tests and local development can prove saved vocabulary hints reach processing requests without real queues or providers.

**Scope:**
- Add fake/local Session Processing adapters or request recorders that capture preferred vocabulary context for transcription and campaign-log generation requests.
- Update Campaign Record server wiring so fake/local and Drizzle-backed services can compose the processing-start boundary with saved vocabulary hints.
- Add integration tests with persisted vocabulary hints proving accepted upload completion records a processing request containing the expected hints.
- Add integration tests proving an accepted upload with no hints still records a processing request.
- Keep real Cloudflare Queues, Voxtral, Mistral, and PostHog calls disabled by default.

**Non-goals:**
- Real provider adapters.
- Real queue publishing.
- Durable processing job tables unless already required by the fake/local seam.
- Browser UI changes.
- Admin cost UI.

**Dependencies:**
- US004-T001.
- US004-T002.
- Existing US-002 upload persistence/storage/media fakes.
- Existing US-003 vocabulary-hints fake and Drizzle repositories.

**Implementation Notes:**
- Concrete adapters and composition roots stay under `$lib/server/modules/**`.
- Fake/local adapters should record identifiers, step, language/context metadata, and vocabulary term count for diagnostics without logging private raw audio, transcript, campaign-log, prompt, or provider-response content.
- If test fixtures need hint text to assert provider input, keep that inspection inside test-only fake adapters and avoid operational logs of the text.

**Validation:**
- Integration tests proving:
  - persisted saved hints are included in the fake processing request after accepted upload completion;
  - no-hints campaigns still enqueue/record processing request context;
  - denied/non-member and rejected upload paths do not produce processing requests;
  - server wiring keeps concrete infrastructure server-only.
- Run focused integration tests for US-004 wiring.
- Run `npm run check:boundaries`.

**Definition of Done:**
- Fake/local processing request wiring can demonstrate vocabulary-context transfer end to end from saved Campaign Record hints to Session Processing boundary.
- Drizzle-backed Campaign Record composition remains compatible with the vocabulary-hints repository.
- Default local validation uses fake/local adapters only.

**Risks / Assumptions:**
- Durable processing-job persistence may be planned by US-005; this task should not preempt that story unless the minimal fake/local seam requires a small test-only recorder.

**Implementation Result (2026-06-12):**
- Added a server-only fake/local Session Processing runtime with transcription and campaign-log generation provider recorders.
- Added a fake/local Campaign Record processing-start adapter that maps accepted upload start requests into Session Processing transcription and campaign-log generation steps with the supplied vocabulary context.
- Updated default fake/local Campaign Record wiring so local upload completion uses the fake/local Session Processing runtime unless a test injects another processing-start port.
- Added Drizzle-backed integration coverage proving persisted campaign vocabulary hints reach fake transcription and campaign-log generation requests after accepted upload completion.
- Added integration coverage proving no-hints campaigns still record processing requests with empty context, and denied or rejected upload paths do not record processing requests.
- Fake/local diagnostic records include IDs, step, attempt kind, primary language, and preferred vocabulary term count, but not vocabulary hint text.

**TDD Evidence (2026-06-12):**
- Red: `npm run test:integration -- src/lib/server/modules/us004-processing-wiring.integration.spec.ts` failed because `$lib/server/modules/session-processing/wiring` did not exist.
- Green: after adding the fake/local Session Processing runtime and Campaign Record start adapter, the focused integration spec passed with 3 tests.
- Test correction: the first green attempt exposed missing fixture fields (`partCount`, then `uploadLimitExempt`) in the new integration spec; those were corrected to match existing upload contracts.

**Validation Evidence (2026-06-12):**
- Passed: `npm run test:integration -- src/lib/server/modules/us004-processing-wiring.integration.spec.ts` with 3 tests.
- Passed: `npm run check`.
- Passed: `npm run check:boundaries`.
- Passed: `npm run test:integration` with 8 files and 46 tests.
- Failed then fixed: `npm run validate` initially failed on Prettier formatting for the three new US-004 files.
- Passed: `npm run validate` after formatting. The full path included typecheck, lint, import-boundary checks, coverage, integration tests, and build. Coverage summary: 87.5% statements, 75.98% branches, 83.33% functions, 87.5% lines.

**Implementation Review (2026-06-12):**
- Verdict: Pass.
- Scope: changes stayed within server-only fake/local Session Processing wiring, Campaign Record fake/local composition, and US-004 integration tests. No real queue, real provider, durable processing-job persistence, remote function, schema, migration, browser UI, or retry UI behavior was added.
- Boundaries: Session Processing core remains framework-free; concrete fake adapters live under `$lib/server/modules/session-processing/**`; Campaign Record continues to cross the context boundary through the explicit processing-start port.
- Privacy: fake provider request arrays are test-only inspection surfaces; diagnostic records avoid vocabulary hint text, raw audio content, transcript content, campaign-log content, prompts, provider payloads, and provider responses.
- Product surface: not applicable because `US004-T003` has no user-facing UI changes.
- Residual risk: fake campaign-log generation uses a synthetic transcript reference immediately after fake transcription; durable processing orchestration and real sequencing remain deferred to later processing stories.

### US004-T004 - Add US-004 Acceptance, Boundary, and Redaction Validation

**Status:** Completed
**Linked User Story:** US-004
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Validation and security evidence
**Additional Concerns:** acceptance traceability, import boundaries, operational redaction, lifecycle handoff
**Context / Area:** `docs/work/M001-US-004/TASKS.md`, relevant unit/integration specs, validation scripts

**Goal:**
Prove US-004 acceptance criteria and preserve validation evidence before moving to processing-status stories.

**Scope:**
- Add or update focused acceptance-level tests covering saved-hints-to-transcription context, saved-hints-to-summary context, and no-hints processing continuation.
- Confirm provider-facing fake requests receive vocabulary context without exposing provider payloads or concrete SDK types to core.
- Confirm operational or diagnostic records do not log raw audio, transcript content, campaign-log content, prompts, provider responses, or vocabulary hint text outside test-only fake inspection.
- Run focused unit and integration tests introduced by US004-T001 through US004-T003.
- Run `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`, or `npm run validate` when equivalent.
- Record validation evidence, review outcome, handoff/state update, commit requirement, and cleanup status before advancing to US-005.

**Non-goals:**
- Playwright browser coverage unless implementation unexpectedly changes user-facing surfaces.
- Real provider benchmarks or paid provider calls.
- Processing status UI.
- Retry UI.
- Campaign-log quality scoring.

**Dependencies:**
- US004-T001.
- US004-T002.
- US004-T003.

**Implementation Notes:**
- TDD is not applicable for this final evidence task when it only aggregates validation and documentation; if it adds new behavior tests, write those failing tests before production fixes.
- Keep generated coverage, test-results, and temporary artifacts cleaned up or explicitly documented.

**Validation:**
- Run focused unit/application tests for Session Processing and Campaign Record vocabulary-context behavior.
- Run focused integration tests for fake/local wiring.
- Run `npm run validate` unless a narrower, documented validation path is justified by scope.
- Run import-boundary checks.
- Perform manual review of redaction and no-provider-call behavior.

**Definition of Done:**
- All US-004 acceptance criteria have automated evidence.
- Import boundaries and default fake/local provider gates are intact.
- Task doc records implementation result, TDD evidence where applicable, validation evidence, review outcome, and cleanup.
- `docs/STATE.md` and milestone task index are updated through handoff after review, before implementation advances to the next Task or User Story.

**Risks / Assumptions:**
- If implementation discovers that retry vocabulary context cannot be planned without US-008 retry orchestration, record the gap explicitly and keep US-004 acceptance limited to context compatibility rather than full retry execution.

**Implementation Result (2026-06-12):**
- No production code changes were needed for the final evidence task.
- Existing `US004-T001` unit tests provide automated evidence that preferred vocabulary context reaches transcription, campaign-log generation, empty-context processing, and retry-shaped processing requests.
- Existing `US004-T002` unit tests provide automated evidence that Campaign Record supplies saved hints only when accepted upload processing starts and avoids private hint reads for denied or invalid paths.
- Existing `US004-T003` integration tests provide automated evidence that persisted saved hints and empty contexts reach fake/local transcription and campaign-log generation requests without real providers.
- US-004 is complete; processing status, durable job persistence, transcript production, campaign-log production, and retry execution remain deferred to later M001 stories.

**TDD Evidence (2026-06-12):**
- Not applicable: `US004-T004` aggregated acceptance, boundary, redaction, no-provider, and validation evidence without adding production behavior.
- No additional behavior tests were required because the `US004-T001` through `US004-T003` automated tests already cover AC1, AC2, and AC3.

**Validation Evidence (2026-06-12):**
- Passed: `npm run test:unit -- src/lib/modules/session-processing/core/service.spec.ts src/lib/modules/campaign-record/core/upload.service.spec.ts` with 2 files and 25 tests.
- Passed: `npm run test:integration -- src/lib/server/modules/us004-processing-wiring.integration.spec.ts` with 3 tests.
- Passed: `npm run check:boundaries`.
- Manual only: no-real-provider scan `rg -n "@mistralai|cloudflare:|PostHog|posthog|Voxtral|Mistral|fetch\\(" src/lib/modules/session-processing src/lib/server/modules/session-processing src/lib/server/modules/us004-processing-wiring.integration.spec.ts` returned no matches.
- Passed: `npm run validate`. The full path included typecheck, lint, import-boundary checks, coverage, integration tests, and build. Coverage summary: 87.5% statements, 75.98% branches, 83.33% functions, 87.5% lines.

**Implementation Review (2026-06-12):**
- Verdict: Pass.
- Traceability: AC1 is covered by Session Processing transcription request tests, Campaign Record accepted-upload hint supply tests, and fake/local persisted-hint wiring tests. AC2 is covered by Session Processing campaign-log generation request tests and fake/local persisted-hint wiring tests. AC3 is covered by empty-context Session Processing tests and no-hints fake/local integration tests.
- Boundaries: `npm run check:boundaries` passed; provider-facing requests use core-owned SPIs and fake/local server adapters, not provider SDK payloads.
- Redaction/no-provider review: fake/local diagnostic records exclude vocabulary hint text and content-bearing materials; the provider scan found no real-provider imports or calls in the US-004 processing paths reviewed.
- Product surface: not applicable because US-004 added no user-facing UI changes.
- Cleanup: no dev server or watch process was started; generated build/coverage artifacts remain in ignored paths.

## Critical Path

1. `US004-T001` defines the vocabulary-context contract in Session Processing.
2. `US004-T002` supplies saved Campaign Record hints to that contract during accepted upload processing start.
3. `US004-T003` proves fake/local wiring and persisted hints work without real providers.
4. `US004-T004` consolidates acceptance, boundary, redaction, and validation evidence.

## Deferred Work

- Processing status surfaces and durable progress reporting remain in US-005.
- Draft transcript production remains in US-006.
- Draft campaign-log production remains in US-007.
- Failed-step retry behavior and user-facing retry paths remain in US-008.
- Transcript search, correction, speaker mapping, draft editing, publication, correction, and deletion remain later M001 stories.
- Real-provider benchmark and quality measurement remain provider-adapter or later validation work, not US-004 acceptance.

## Risks / Assumptions / Open Questions

- Non-blocking: A later product or architecture decision may choose latest hints, snapshot at processing start, or snapshot at retry start. US-004 only requires that saved hints can be supplied to processing.
- Assumption: Vocabulary hint text is sensitive campaign material. It may be sent to the configured processing provider as intended context, but should not be written into operational logs or analytics.
- Assumption: Full retry orchestration is owned by later retry stories; US-004 must keep the vocabulary-context shape compatible with retry requests.

## Recommended Next Step

Start `US004-T002` with TDD.
