# Tasks - US-010 Correct Draft Transcript Text

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-010 - Correct Draft Transcript Text](../../product/milestones/M001/user-stories/US-010-correct-draft-transcript-text.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design: [US-010 Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-004](../../decisions/ADR-004-split-session-processing-from-campaign-record.md), [ADR-007](../../decisions/ADR-007-snapshot-published-session-records.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-017](../../decisions/ADR-017-adopt-shadcn-svelte-ui-foundation.md)

## Acceptance Criteria Map

- `AC1`: Given a draft transcript exists, when an invited table member edits generated transcript text and saves, then the corrected text is saved as the current draft transcript.
- `AC2`: Given corrected transcript text has been saved, when an invited table member later opens the transcript, then the corrected text is visible.
- `AC3`: Given an invited table member starts editing transcript text but does not save, when another member opens the transcript, then the unsaved edit is not visible as saved transcript content.

## Review Status

- Task breakdown drafted on 2026-06-14.
- Task breakdown reviewed on 2026-06-14.
- Verdict: pass.
- `US010-T001` completed on 2026-06-14.
- `US010-T002` completed on 2026-06-14.
- `US010-T003` completed on 2026-06-14.
- `US010-T004` completed on 2026-06-14.
- `US010-T005` completed on 2026-06-14.
- US-010 is implemented.
- Recommended next step: start `US-011 - Map Speaker Labels` story design with `product-direction`.

## Task Overview

| ID | Task | Primary Skill / Focus | Status | Depends On | Validation |
|---|---|---|---|---|---|
| US010-T001 | Define Campaign Record transcript correction contracts | tdd | Completed | US-006, US-009, DESIGN.md | Campaign Record core tests |
| US010-T002 | Persist corrected draft transcript text | Database implementation focus | Completed | US010-T001 | Drizzle/fake repository integration tests |
| US010-T003 | Expose transcript correction through SvelteKit remote command | sveltekit | Completed | US010-T001, US010-T002 | Remote-driver and access-control integration tests |
| US010-T004 | Build member-facing transcript correction UI | svelte-5 | Completed | US010-T003, DESIGN.md | Component and browser validation |
| US010-T005 | Add US-010 acceptance, security, and validation evidence | Validation and security evidence | Completed | US010-T004 | Focused acceptance, boundary, coverage, integration, browser, and build validation |

Unless explicitly marked not applicable, implementation task validation should include `npm run test:coverage` through the default `npm run validate` path when framework-free core/application code changes.

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

## Task Breakdown Review (2026-06-14)

**Verdict:** Pass.

**Scope reviewed:** US-010 story design readiness, acceptance-criteria traceability, bounded-context ownership, task sequencing, validation expectations, privacy/redaction posture, and release-readiness separation.

**Findings:** No blocking findings.

**Traceability:**
- `AC1` is covered by Campaign Record correction command contracts, persistence/fake adapter updates, remote command exposure, member-facing edit UI, and final acceptance validation.
- `AC2` is covered by persistence/fake adapter updates, existing session read exposure, member-facing reopen/browser validation, and final acceptance validation.
- `AC3` is covered by UI-local unsaved edit behavior, remote/persistence semantics that save only explicit submitted corrections, multi-member/session browser validation, and final privacy validation.

**Boundary review:**
- Campaign Record owns transcript correction because it owns product-accessible draft transcript materials.
- Membership and Access remains the source of campaign material authorization decisions before transcript correction reads or writes private material.
- Session Processing is not changed by US-010 because correction operates on an already-produced Campaign Record draft transcript.
- Published versions remain stable according to ADR-007; US-010 must not mutate older published transcript snapshots or imply campaign-log regeneration.
- Real providers, processing orchestration, speaker mapping, campaign-log editing, revision history, stale-save detection, publication, deletion, admin/cost controls, and real-time collaboration remain deferred.

**Validation review:**
- TDD is required for `US010-T001` because it changes framework-free Campaign Record application behavior, authorization, input validation, and result semantics.
- Persistence and fake/local parity validation is represented in `US010-T002`.
- Access-controlled remote command validation is represented in `US010-T003`.
- Product-surface, accessibility, mobile, save-failure, unsaved-local, discard, search-coexistence, and denied-state validation is represented in `US010-T004`.
- Acceptance, no-real-provider, redaction, coverage, integration, browser, build, review, handoff, and lifecycle evidence is represented in `US010-T005`.

**Release-readiness review:**
- US-010 remains independently valid with seeded draft transcripts and fake/local adapters.
- The M001 real Voxtral/Mistral provider-readiness gap remains tracked in `docs/STATE.md` and is not closed by this task set.

**Residual risks / assumptions:**
- US-010 implements current-draft transcript correction, not transcript revision history or stale-save conflict detection. If implementation exposes a concrete simultaneous-save risk beyond the accepted story, route to `architecture-direction` or `product-direction` before inventing merge/conflict UX.
- The first implementation should preserve existing transcript segment order, speaker labels, offsets, source raw-audio reference, language, and material hierarchy unless a later accepted decision changes those rules.

## Tasks

### US010-T001 - Define Campaign Record Transcript Correction Contracts

**Status:** Completed
**Linked User Story:** US-010
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** tdd
**Additional Concerns:** authorization, input validation, privacy, redaction, transcript material invariants
**Context / Area:** `src/lib/modules/campaign-record/core/**`
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; US-010 edits existing Campaign Record draft transcript material and does not call real providers.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and cost-capped real-provider validation remain unproven.

**Goal:**
Add framework-free Campaign Record command contracts for saving corrected draft transcript text for one campaign session.

**Scope:**
- Add core-owned command/result/view types for transcript correction.
- Authorize correction through existing campaign/session material access rules before looking up or saving transcript content.
- Validate that a draft transcript exists before accepting corrections.
- Accept corrected transcript text in a shape that preserves ordered transcript segments and keeps speaker labels, offsets, language, source raw-audio reference, and material context stable.
- Reject empty or blank corrected transcript text/segments with UI-safe invalid-input results.
- Return UI-safe success, invalid-input, access-denied, not-found, and unavailable outcomes.
- Ensure unsaved edits are not represented in core state; only explicit save commands mutate the current saved draft transcript.
- Keep transcript content and corrected text out of operational records and denial/error details.

**Non-goals:**
- Persistence implementation.
- Remote-function transport.
- UI controls.
- Speaker-label mapping, transcript revision history, stale-save conflict detection, merge/restore UX, campaign-log editing, automatic campaign-log regeneration, publication, deletion, provider diagnostics, admin controls, or real provider calls.

**Dependencies:**
- Completed US-006 structured draft transcript material contracts.
- Completed US-009 transcript search/read surface.
- US-010 story design.
- Existing Campaign Record access-gated session reads and Membership and Access policy.

**Implementation Notes:**
- Use a Campaign Record-owned transcript correction SPI for loading and saving current draft transcript material; do not import Drizzle, SvelteKit, `$lib/server/**`, provider SDKs, UI code, or browser APIs into core.
- Preserve current-draft semantics. Do not introduce transcript revision history or optimistic concurrency unless routed through product/architecture direction.
- Consider whether the existing `DraftTranscriptMaterialWriter` can be reused safely for corrected transcript saves or whether a correction-specific SPI improves clarity.

**Validation:**
- TDD core/application tests for:
  - member saving corrected transcript text updates the current draft transcript result;
  - corrected transcript text is returned by subsequent authorized session read/search-facing core behavior, or by a correction result that can be persisted by later adapters;
  - unsaved edits are not represented unless a save command is called;
  - blank or invalid corrected text is rejected without saving;
  - non-member access denial does not load or save private transcript content;
  - missing session or missing draft transcript returns UI-safe not-found/unavailable outcomes;
  - speaker labels, segment order, offsets, language, and source raw-audio reference remain stable across correction.
- Run focused Campaign Record core tests and `npm run test:coverage` after framework-free core changes.

**Definition of Done:**
- Campaign Record exposes a framework-free transcript correction command through its service API.
- Core result types are UI-safe and protect denied/not-found paths.
- Core remains free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser code.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**
- Current-draft transcript correction is sufficient for US-010. If stale-save protection is required for transcript correction, pause implementation and route to product/architecture direction instead of silently inventing a conflict model.

**Implementation Result (2026-06-14):**
- Added a framework-free `correctDraftTranscriptText` Campaign Record service command with core-owned command, result, and SPI contracts.
- Added a correction-specific `DraftTranscriptCorrectionRepository` SPI that loads the current structured draft transcript and saves the corrected current draft transcript without importing persistence, SvelteKit, provider SDKs, UI code, or server-only wiring into core.
- The command accepts corrected segment text only, trims and rejects blank text, and returns a typed `invalid_transcript_correction` result before private transcript lookup for invalid submitted text.
- Authorized correction uses `draft_transcript` material access before loading current transcript content.
- Successful correction preserves segment order, offsets, speaker labels, speaker-label state, language, source raw-audio reference, and material context while updating synthesized transcript content and `updatedAt`.
- Missing session and missing draft transcript map to UI-safe `not_found` and `draft_transcript_unavailable` results.
- Denied correction returns the existing concealed access-denied result without loading or saving private transcript content or echoing corrected text.
- Updated two existing remote integration test doubles with throwing `correctDraftTranscriptText` stubs to satisfy the expanded `CampaignRecordServiceApi`; no remote correction behavior was implemented in this task.

**TDD Evidence (2026-06-14):**
- Red: `npm run test:unit -- src/lib/modules/campaign-record/core/transcript-correction.service.spec.ts` failed with 6 failing tests because `service.correctDraftTranscriptText` did not exist.
- Green: the same focused command passed with 1 file and 6 tests after adding the Campaign Record correction command contracts, result types, correction repository SPI, service orchestration, and default empty correction repository.
- Refactor/cleanup: `npm run check` initially failed because two existing remote integration fake `CampaignRecordServiceApi` objects lacked the new method. Adding throwing test-double stubs restored typecheck. Prettier formatted the new focused spec.

**Validation Evidence (2026-06-14):**
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/transcript-correction.service.spec.ts` with 1 file and 6 tests.
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core` with 8 files and 71 tests.
- Passed: `npm run check`.
- Passed: `npm run lint` after formatting touched files.
- Passed: `npm run check:boundaries`.
- Passed: `npm run test:coverage` with 14 unit test files and 107 tests; all-files coverage 88.82% statements, 79.29% branches, 86.61% functions, 88.76% lines.
- Passed: `npm run test:integration` with 17 files and 101 tests.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:skills`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Build in final validation passed with the Cloudflare adapter.

**Implementation Review (2026-06-14):**
- Verdict: pass.
- Scope stayed inside Campaign Record framework-free command/result/SPI/service contracts plus focused core tests for `US010-T001`.
- The only non-core code changes are throwing `correctDraftTranscriptText` stubs in existing remote integration test doubles, required by the expanded `CampaignRecordServiceApi` shape.
- Core remains free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser code.
- Denied, invalid, not-found, and unavailable outcomes avoid transcript text, corrected text, speaker labels, raw-audio details, provider payloads, prompts, and private URLs.
- Persistence adapter implementation, SvelteKit remote command exposure, member-facing UI, acceptance/security validation, and real-provider readiness remain correctly deferred to later Tasks or the tracked M001 release-readiness gap.

### US010-T002 - Persist Corrected Draft Transcript Text

**Status:** Completed
**Linked User Story:** US-010
**Acceptance Criteria Covered:** AC1, AC2
**Primary Skill / Focus:** Database implementation focus
**Relevant Installed Skills:** tdd
**Additional Concerns:** persistence correctness, fake/local parity, transactionality, redaction, no migration unless needed
**Context / Area:** `src/lib/server/modules/campaign-record/**`, relevant integration tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; persistence proves corrected transcript storage over local/fake and Drizzle/PGlite paths, not real AI provider readiness.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral processing path remains unproven and tracked as a release-readiness gap.

**Goal:**
Implement Campaign Record persistence adapters for saving corrected draft transcript text as the current draft transcript.

**Scope:**
- Implement the correction SPI or extend the existing draft transcript material persistence adapter to update current draft transcript text and segment text.
- Preserve transcript identity and context: campaign, session, language, speaker-label state, source raw-audio reference, segment order, offsets, and optional speaker labels.
- Update synthesized transcript content consistently with corrected segment text.
- Keep fake/local repository behavior aligned with Drizzle behavior.
- Ensure persistence writes are scoped to the requested campaign/session.
- Add no migration unless implementation proves existing transcript tables cannot safely represent corrected text.
- Keep transcript content out of operational logs and diagnostic failure details.

**Non-goals:**
- Transcript revision tables.
- Stale-save conflict tables.
- Full-text search indexes or search behavior changes beyond reading the corrected saved text.
- Session Processing or provider adapter changes.
- Campaign-log material mutation.

**Dependencies:**
- `US010-T001`.
- Existing US-006 draft transcript tables, fake repository, mapper behavior, and US-009 search reader behavior.

**Implementation Notes:**
- Prefer transactional replacement of the current draft transcript row/segments if that matches existing writer behavior.
- Focus integration tests on corrected text being visible through existing session material reads and search readers after save.
- If a schema change is required, include migration generation/checks and update this Task's validation evidence explicitly.

**Validation:**
- Integration tests proving:
  - Drizzle-backed save persists corrected transcript text and segments;
  - a later session read returns corrected text;
  - draft transcript search reads corrected saved text, not the old generated text;
  - fake/local save behavior matches Drizzle behavior;
  - missing session or missing draft transcript is handled safely;
  - writes are campaign/session scoped and cannot affect adjacent sessions;
  - speaker labels, placeholder labels, unavailable-label state, offsets, language, and source raw-audio reference are preserved;
  - no migration is required, or any required migration applies cleanly if implementation discovers one is needed.
- Run focused Campaign Record persistence integration tests, `npm run check`, and `npm run check:boundaries`.

**Definition of Done:**
- Server-only Campaign Record infrastructure can satisfy the transcript correction persistence contract.
- Fake/local and Drizzle-backed behavior are deterministic and aligned for member-facing validation.
- Corrected transcript text remains campaign material only, not operational log data.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**
- Existing draft transcript tables are expected to support current-draft correction without a migration. If that assumption fails, keep schema changes narrowly scoped and validate migrations.

**Implementation Result (2026-06-14):**
- Implemented `DraftTranscriptCorrectionRepository` for the fake/local and Drizzle Campaign Record session material repositories.
- Both repositories load the current structured draft transcript for correction, distinguish missing sessions from sessions without structured draft transcripts, and treat legacy segmentless draft transcripts as `draft_transcript_unavailable`.
- Corrected transcript saves delegate to the existing transactional draft transcript replacement path, updating the current draft transcript metadata and ordered segment rows without adding a migration.
- Later Campaign Record session reads return the corrected saved text, updated timestamp, preserved language, source raw-audio reference, speaker-label state, offsets, and speaker labels.
- Existing draft transcript search reads corrected saved text and no longer matches replaced generated text.
- Fake/local and Drizzle service wiring now pass the session material repository as `draftTranscriptCorrections` by default, while keeping override seams for tests.
- No Session Processing, provider, campaign-log, publication, revision-history, or stale-save conflict behavior was added.

**TDD / Pragmatic Integration Evidence (2026-06-14):**
- Red: `npm run test:integration -- src/lib/server/modules/us010-transcript-correction-persistence.integration.spec.ts` failed with 6 failing tests because fake and Drizzle repositories did not implement `getCurrentDraftTranscript`.
- Green: the same focused command passed with 1 file and 6 tests after adding fake/Drizzle correction repository methods, server wiring, and integration coverage for corrected read/search visibility.
- Refactor/cleanup: the first green attempt exposed an expectation mismatch around an explicitly preserved optional `sourceRawAudioReferenceId: undefined`; the test was aligned with the existing transcript shape. `npm run check` then exposed an incorrectly typed repository factory tuple in the new spec; the type was corrected. The fake adapter was cleaned up to construct a structured transcript without a type assertion.

**Validation Evidence (2026-06-14):**
- Passed: `npm run test:integration -- src/lib/server/modules/us010-transcript-correction-persistence.integration.spec.ts` with 1 file and 6 tests.
- Passed: `npm run test:integration -- src/lib/server/modules/us006-draft-transcript-persistence.integration.spec.ts src/lib/server/modules/us009-transcript-search-persistence.integration.spec.ts src/lib/server/modules/us010-transcript-correction-persistence.integration.spec.ts` with 3 files and 20 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries`.
- Passed: `npm run test:coverage` with 14 unit test files and 107 tests; all-files coverage 88.82% statements, 79.29% branches, 86.61% functions, 88.76% lines.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:skills`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Integration in final validation: 18 integration test files and 107 tests passed.
- Build in final validation passed with the Cloudflare adapter.

**Implementation Review (2026-06-14):**
- Verdict: pass.
- Scope stayed inside Campaign Record server-only persistence adapters, server wiring, and focused persistence integration tests for `US010-T002`.
- Core contracts from `US010-T001` were not expanded and remain framework-free.
- Existing draft transcript tables support current-draft correction; no migration was needed.
- Corrected transcript text remains Campaign Record material data and is not written to operational logs, diagnostics, provider payloads, prompts, private URLs, or unauthenticated surfaces.
- Persistence writes remain scoped by campaign and session, preserve transcript metadata and segment shape, and leave adjacent sessions unchanged.
- Remote command exposure, UI controls, final acceptance/security validation, and real-provider readiness remain correctly deferred to later Tasks or the tracked M001 release-readiness gap.

### US010-T003 - Expose Transcript Correction Through SvelteKit Remote Command

**Status:** Completed
**Linked User Story:** US-010
**Acceptance Criteria Covered:** AC1, AC3
**Primary Skill / Focus:** sveltekit
**Relevant Installed Skills:** tdd
**Additional Concerns:** transport validation, caller extraction, access control, result mapping, privacy, redaction
**Context / Area:** `src/lib/modules/campaign-record/adapters/drivers/remote/**`, `src/lib/server/modules/campaign-record/wiring.ts`, remote integration tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; remote command uses fake/local auth/service wiring in default validation.
**Fake/local-only Remainder:** M001 real provider processing path remains unproven and tracked as a release-readiness gap.

**Goal:**
Expose a SvelteKit remote command for invited members to save corrected draft transcript text.

**Scope:**
- Add a remote command or extend the existing session-materials remote driver with transcript correction.
- Validate campaign id, session id, and corrected transcript payload before service delegation where practical.
- Extract authenticated caller through the existing fake/local auth seam.
- Delegate authorization and correction policy to Campaign Record core.
- Map core results to UI-safe remote results for success, invalid input, access denied, session not found, draft transcript unavailable, and unavailable/failure outcomes.
- Wire fake/local and Drizzle-backed Campaign Record service factories to the correction persistence adapter.
- Avoid returning raw-audio storage keys, provider payloads, prompts, private URLs, unrelated campaign material, or denied-path transcript details.

**Non-goals:**
- UI editing controls.
- Campaign-log regeneration.
- Provider or queue calls.
- Public HTTP API.
- Real WorkOS/AuthKit integration beyond the existing local/fake seam.

**Dependencies:**
- `US010-T001`.
- `US010-T002`.
- Existing session-materials remote driver conventions.

**Implementation Notes:**
- Treat the remote command as a driver adapter: validate transport input, extract caller, call Campaign Record service API, map results.
- Keep `$app/server` and server-only wiring imports out of core.
- Ensure invalid transport input cannot leak or persist transcript content.

**Validation:**
- Integration tests proving:
  - remote command is exported with the expected remote function type;
  - valid invited-member correction returns success and delegates to the Campaign Record service API;
  - invalid input returns UI-safe invalid input without service mutation;
  - non-member returns access denied without transcript detail;
  - missing session and missing draft transcript map to UI-safe outcomes;
  - remote fake/local wiring persists corrected transcript text through the service composition;
  - denied and failed responses do not include transcript content beyond what an authorized successful save may return.
- Run focused remote integration tests, `npm run check`, `npm run lint`, and `npm run check:boundaries`.

**Definition of Done:**
- UI/presentation code can call a typed remote command to save corrected draft transcript text.
- Remote result mapping is UI-safe and preserves access-control boundaries.
- Server-only wiring composes the new correction path for fake/local and Drizzle-backed service factories.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**
- The remote driver should not become the place where transcript correction policy lives. If result mapping needs new product semantics, route back to product-direction.

**Implementation Result (2026-06-14):**
- Added a SvelteKit `command` remote export named `correctDraftTranscriptText` in the Campaign Record session-materials remote module.
- Extended the session-materials remote adapter with a typed `CorrectDraftTranscriptTextRemoteResult` success/failure contract.
- Transport validation rejects missing campaign/session ids, missing segment arrays, empty segment arrays, non-object segments, and blank corrected segment text before caller extraction.
- The remote handler extracts the fake/local caller through the existing auth seam, delegates authorization and correction policy to the Campaign Record core service API, and maps the core result to UI-safe remote codes.
- Member success returns the corrected transcript view and persists through the fake/local wiring from `US010-T002`; later remote transcript search sees corrected text and no longer matches replaced generated text.
- Non-member denial, missing session, invalid input, and missing draft transcript map to `ACCESS_DENIED`, `SESSION_NOT_FOUND`, `INVALID_INPUT`, and `DRAFT_TRANSCRIPT_UNAVAILABLE` without transcript/corrected-text leakage on denied or unavailable paths.
- No UI controls, campaign-log regeneration, provider calls, public HTTP API, or real WorkOS/AuthKit integration were added.

**TDD / Pragmatic Integration Evidence (2026-06-14):**
- Red: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` failed with 5 failing tests because `correctDraftTranscriptText` was not exported as a remote command and the remote handler did not expose a correction method.
- Green: the same focused command passed with 1 file and 16 tests after adding the SvelteKit command export, transport parser, service delegation, result mapping, and fake/local persistence-through-remote coverage.
- Refactor/cleanup: test wording was updated from query-only exports to reads/search/correction remote functions after adding the command.

**Validation Evidence (2026-06-14):**
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` with 1 file and 16 tests.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts src/lib/server/modules/us010-transcript-correction-persistence.integration.spec.ts` with 2 files and 22 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries`.
- Passed: `npm run test:coverage` with 14 unit test files and 107 tests; all-files coverage 88.82% statements, 79.29% branches, 86.61% functions, 88.76% lines.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:skills`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Integration in final validation: 18 integration test files and 111 tests passed.
- Build in final validation passed with the Cloudflare adapter.

**Implementation Review (2026-06-14):**
- Verdict: pass.
- Scope stayed inside the Campaign Record session-materials remote driver, SvelteKit remote export, and focused remote integration tests for `US010-T003`.
- Remote functions remain driver adapters: transport validation, caller extraction, core service delegation, and result mapping only.
- Core, persistence adapters, UI components, route files, Session Processing, providers, and database schema were not changed.
- Denied and unavailable responses avoid transcript text, corrected text, speaker labels, raw-audio storage keys, provider payloads, prompts, private URLs, and campaign-log content.
- Member-facing correction UI, browser/product-surface validation, final acceptance/security validation, and real-provider readiness remain correctly deferred to later Tasks or the tracked M001 release-readiness gap.

### US010-T004 - Build Member-Facing Transcript Correction UI

**Status:** Completed
**Linked User Story:** US-010
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** sveltekit, shadcn-svelte
**Additional Concerns:** accessibility, mobile behavior, local unsaved state, save failure, search coexistence, privacy
**Context / Area:** `src/lib/components/campaign-record/session-draft-transcript.svelte`, session workspace composition, route/browser tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; UI validation uses seeded/fake draft transcript data and local remote wiring.
**Fake/local-only Remainder:** M001 real provider processing path remains unproven and tracked as a release-readiness gap.

**Goal:**
Add member-facing transcript correction controls to the draft transcript supporting-material surface.

**Scope:**
- Add a correction affordance inside the draft transcript section for authorized members with a structured draft transcript.
- Provide an edit mode for transcript text while preserving visible speaker labels and segment context.
- Show clear local unsaved state.
- Save corrected text through the remote command.
- Provide cancel/discard behavior that returns to the last saved transcript text.
- Show pending, saved, invalid-input, access-denied/unavailable, and save-failure states.
- Preserve existing transcript search as a read/recovery tool without confusing saved vs unsaved text.
- Keep draft campaign log primary when present.
- Keep latest official record content visually stable and unaffected by transcript correction.
- Keep non-member/unavailable states free of transcript content and correction controls.
- Validate mobile layout with no horizontal overflow and reachable save/discard controls.

**Non-goals:**
- Speaker mapping, campaign-log editing, automatic regeneration, transcript revision history, stale-save conflict UX, real-time collaboration, live cursors, merge/restore UX, publication, deletion, provider diagnostics, admin controls, or global editor surfaces.

**Dependencies:**
- `US010-T003`.
- US-010 story design.
- Existing US-006 transcript component and US-009 transcript search UI.

**Implementation Notes:**
- Prefer extending the app-owned transcript component rather than adding correction markup directly in a route file.
- Use Svelte 5 runes for local edit state.
- Use existing shadcn-svelte/app-owned primitives for buttons, inputs/fields, alerts, badges, and status treatment.
- Preserve typed presentation props and route files as composition surfaces.
- Avoid logging transcript text or unsaved correction text in client diagnostics.

**Validation:**
- Component tests for:
  - read mode with correction affordance;
  - entering edit mode and showing unsaved state;
  - successful save updating visible saved transcript text;
  - cancel/discard preserving last saved transcript;
  - save pending and failure preserving local edited text;
  - non-member/unavailable states not rendering correction controls;
  - named-speaker, placeholder-speaker, and no-label transcript states.
- Browser/E2E validation proving:
  - invited member corrects and saves a seeded draft transcript;
  - later reopen shows corrected saved text;
  - another member/session does not see unsaved local edits;
  - transcript correction does not alter draft campaign-log or latest official record content/copy;
  - mobile viewport has no horizontal overflow and controls remain reachable.
- Run focused component/browser checks plus `npm run validate:browser` when browser behavior is implemented.

**Definition of Done:**
- Invited members can correct draft transcript text from the session workspace.
- Unsaved local edits are visibly local and are not exposed as saved content.
- Saved corrections are visible as current draft transcript text on reopen.
- The UI remains accessible, mobile-safe, and aligned with `docs/work/M001-US-010/DESIGN.md`.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**
- Editing segment-by-segment is expected to preserve transcript structure and search behavior. If implementation discovers that the current component shape makes this unsafe, keep the alternative scoped to transcript text correction and document the reason in implementation notes.

**Implementation Result (2026-06-14):**
- Extended the app-owned draft transcript surface with a correction affordance for authorized members with structured draft transcripts.
- Added a transcript-local edit mode that keeps speaker labels and segment context visible while editing segment text.
- Added local unsaved state, discard behavior, save pending state, save success confirmation, invalid/save failure messaging, and preserved edited text after failed saves.
- Wired the session workspace to the `correctDraftTranscriptText` remote command from `US010-T003`.
- Successful saves update the visible current draft transcript in the component and keep search available only for saved transcript text.
- Edit mode clears/suspends transcript search so unsaved text is not presented as searchable saved content.
- Added focus movement to the first transcript editor on edit start and to the saved status message after successful save.
- Route-level denied states now assert that non-members do not see transcript correction controls.
- No Campaign Record core, persistence, Session Processing, provider, campaign-log generation, publication, or database schema behavior changed in this Task.

**TDD / Pragmatic UI Evidence (2026-06-14):**
- Red: `npm run test:component -- src/lib/components/campaign-record/session-draft-transcript.svelte.spec.ts` failed with 4 failing tests because the `Correct transcript` control and edit/save/discard behavior did not exist.
- Green: the same focused command passed with 1 file and 16 tests after adding the transcript correction UI behavior.
- Refactor/cleanup: added workspace-level component coverage for command passthrough, route-level E2E coverage for saved/reopen/unsaved-local behavior, and focus assertions after review identified focus predictability as an accessibility gap.

**Validation Evidence (2026-06-14):**
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-draft-transcript.svelte.spec.ts src/lib/components/campaign-record/session-materials.svelte.spec.ts` with 2 files and 20 tests.
- Passed: `npm run test:e2e -- --grep "US-010"` with 1 Playwright route test.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:skills`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 14 unit test files and 107 tests passed; all-files coverage 88.82% statements, 79.29% branches, 86.61% functions, 88.76% lines.
- Integration in final validation: 18 integration test files and 111 tests passed.
- Build in final validation passed with the Cloudflare adapter.
- Passed: `npm run validate:browser`, including 5 component test files with 41 tests and 17 Playwright E2E tests.

**Implementation / Product-Surface Review (2026-06-14):**
- Verdict: pass.
- Scope stayed inside the app-owned transcript/session components, component tests, and route E2E coverage for `US010-T004`.
- The correction surface remains local to the draft transcript supporting-material section; the campaign log remains visually primary and no copy claims campaign-log regeneration or official-version mutation.
- Desktop and mobile route coverage confirms the correction affordance is visible to members, hidden from denied paths, does not introduce horizontal overflow, and preserves campaign-log-before-transcript hierarchy.
- Component and E2E checks cover edit mode, unsaved-local behavior, save success, discard, save failure preserving local text, search suspension while editing, saved-text search return after save, and focus movement after edit/save.
- UI code delegates authorization and save policy to the existing remote/core command path; no business rule moved into the component.
- The M001 real Voxtral/Mistral provider-readiness gap remains tracked and unclosed.

### US010-T005 - Add US-010 Acceptance, Security, And Validation Evidence

**Status:** Completed
**Linked User Story:** US-010
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Validation and security evidence
**Relevant Installed Skills:** review, handoff-writer
**Additional Concerns:** acceptance evidence, privacy/redaction, product-surface review, lifecycle state, release-readiness tracking
**Context / Area:** `docs/work/M001-US-010/TASKS.md`, `docs/STATE.md`, focused validation artifacts
**Release-readiness Impact:** Tracks gap for later gate
**Real-path Evidence:** Not applicable to US-010 final validation unless a later accepted task explicitly adds real-provider testing. This task must keep the M001 real-provider readiness gap visible.
**Fake/local-only Remainder:** Real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and gated/cost-capped real-provider validation remain unproven until planned by a later release-readiness workflow.

**Goal:**
Record final US-010 acceptance, security/privacy, product-surface, validation, review, and lifecycle evidence.

**Scope:**
- Prove `AC1`: member edits and saves generated transcript text as the current draft transcript.
- Prove `AC2`: corrected transcript text remains visible when the session is reopened.
- Prove `AC3`: another member/session does not see unsaved local edits.
- Prove non-member/unauthenticated paths do not expose transcript text, correction controls, saved status, correction errors, or unsaved text.
- Prove transcript correction does not mutate draft campaign-log content or older published versions.
- Prove no automatic campaign-log regeneration is implied or triggered by this story.
- Run focused core, persistence, remote, component, and browser validation added by previous Tasks.
- Run import-boundary, coverage, integration, browser, and build validation expected by changed surfaces.
- Perform implementation and product-surface review.
- Update lifecycle docs and commit after review/validation pass.

**Non-goals:**
- New product scope.
- New architecture decisions.
- Real-provider tests.
- Campaign-log regeneration validation.
- Transcript revision history or stale-save conflict validation beyond accepted US-010 behavior.

**Dependencies:**
- `US010-T004`.
- All implementation validation evidence from `US010-T001` through `US010-T004`.

**Implementation Notes:**
- Include no-real-provider evidence for touched lines if Session Processing/provider modules are nearby or if validation could be ambiguous.
- Keep validation notes concise and evidence-based.
- Do not advance to `US-011` until review, handoff/state update, commit, and runtime/context cleanup are complete.

**Validation:**
- Focused tests from all US-010 implementation tasks.
- `npm run check`.
- `npm run lint`.
- `npm run check:boundaries`.
- `npm run test:coverage`.
- `npm run test:integration`.
- `npm run validate:browser` when browser/component/E2E coverage is added.
- `npm run validate`.
- Product-surface review of desktop/mobile correction states, denied states, unsaved/pending/success/failure states, and no-overlap/no-horizontal-overflow evidence.
- Redaction review that transcript text and unsaved correction content are not written to operational logs.

**Definition of Done:**
- US-010 acceptance criteria have fresh validation evidence.
- Security/privacy and redaction expectations are recorded.
- Product-surface review has passed or has accepted follow-ups.
- Lifecycle state points to the next User Story or release-readiness gate without hiding the M001 real-provider gap.
- Review and handoff evidence are recorded.
- Commit exists for the completed task set.

**Risks / Assumptions:**
- Since US-010 uses seeded/fake draft transcript material for independent validation, the task set must not claim deployable MVP processing readiness.

**Final Acceptance Evidence (2026-06-14):**
- `AC1` passed: invited-member correction is proven by Campaign Record core command tests, persistence/remote integration tests, focused component tests, and the US-010 Playwright route test.
- `AC2` passed: corrected transcript text remains visible on later read/search through persistence integration coverage and is visible after route reopen in the US-010 Playwright test.
- `AC3` passed: unsaved local edits remain local in component coverage and in the US-010 Playwright test, where a second authenticated member context sees only the last saved transcript before save.
- Save/discard/failure behavior passed: component tests cover edit entry, save success, discard without remote mutation, and save failure preserving the edited text.
- Search coexistence passed: edit mode clears/suspends transcript search, and saved transcript text is visible/search-ready after save.

**Security / Privacy / Redaction Evidence (2026-06-14):**
- Non-member remote command denial is covered by `session-materials.integration.spec.ts`; denied and unavailable responses do not return transcript/corrected text.
- Non-member route denial is covered by `campaign-session.e2e.ts`; denied paths hide transcript text, speaker labels, transcript search, correction controls, campaign-log content, and official-record content.
- US-010 code range did not touch Session Processing provider modules: `git diff --name-only 7c43141..HEAD -- src/lib/modules/session-processing src/lib/server/modules/session-processing` returned no changed files.
- Added-line provider scan passed: `git diff 7c43141..HEAD -- src | rg -n "^\\+.*(MISTRAL|VOXTRAL|mistral|voxtral|fetch\\(|apiKey|Mistral|Voxtral)" || true` returned no matches.
- Added-line browser/log leak scan found only existing E2E redaction marker assertions for `storageKey` and `private/raw-audio`; no new `console`, browser storage, private URL, or download URL exposure was added.
- No real-provider tests were run or needed for US-010 because transcript correction edits existing Campaign Record draft transcript material. The M001 real Voxtral/Mistral provider-readiness gap remains open.

**Focused Validation Evidence (2026-06-14):**
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/transcript-correction.service.spec.ts` with 1 file and 6 tests.
- Passed: `npm run test:integration -- src/lib/server/modules/us010-transcript-correction-persistence.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` with 2 files and 22 tests.
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-draft-transcript.svelte.spec.ts src/lib/components/campaign-record/session-materials.svelte.spec.ts` with 2 files and 20 tests.
- Passed: `npm run test:e2e -- --grep "US-010"` with 1 Playwright route test.

**Full Validation Evidence (2026-06-14):**
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:skills`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 14 unit test files and 107 tests passed; all-files coverage 88.82% statements, 79.29% branches, 86.61% functions, 88.76% lines.
- Integration in final validation: 18 integration test files and 111 tests passed.
- Build in final validation passed with the Cloudflare adapter.
- Passed: `npm run validate:browser`, including 5 component test files with 41 tests and 17 Playwright E2E tests.

**Final Review / Handoff Evidence (2026-06-14):**
- Verdict: pass.
- Scope covers only US-010 transcript correction contracts, persistence, remote command exposure, member-facing UI, tests, and lifecycle docs.
- Campaign Record remains the owner of product-accessible transcript correction. Membership and Access remains the authorization source. Session Processing and provider orchestration remain unchanged.
- Transcript correction does not mutate campaign-log drafts, does not mutate published versions, does not imply automatic campaign-log regeneration, and does not introduce transcript revision history, stale-save conflict UX, real-time collaboration, speaker mapping, publication, deletion, provider diagnostics, or admin controls.
- UI/product-surface evidence covers desktop/mobile reachability, no horizontal overflow, edit/save/discard/failure states, keyboard-focus behavior, denied-state concealment, and campaign-log-first hierarchy.
- Runtime cleanup: no dev, preview, watch, or Playwright server sessions remain active after validation commands completed.
- US-010 is implemented. The next lifecycle step is `US-011 - Map Speaker Labels` story design with `product-direction`, not task implementation.
- The M001 real Voxtral/Mistral provider-readiness gap remains open and must be planned/closed before M001 release-readiness/final acceptance is claimed.
