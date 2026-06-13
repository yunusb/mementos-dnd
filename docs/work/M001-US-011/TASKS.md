# Tasks - US-011 Map Speaker Labels

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-011 - Map Speaker Labels](../../product/milestones/M001/user-stories/US-011-map-speaker-labels.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design: [US-011 Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-004](../../decisions/ADR-004-split-session-processing-from-campaign-record.md), [ADR-007](../../decisions/ADR-007-snapshot-published-session-records.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-015](../../decisions/ADR-015-use-provider-limit-aware-audio-chunking.md), [ADR-017](../../decisions/ADR-017-adopt-shadcn-svelte-ui-foundation.md)

## Acceptance Criteria Map

- `AC1`: Given a draft transcript has best-effort speaker labels or placeholders, when an invited table member opens the transcript, then those labels are visible.
- `AC2`: Given a speaker label is wrong or unclear, when an invited table member maps or renames it and saves, then the corrected label is reflected when the transcript is reopened for that session.
- `AC3`: Given speaker labels remain uncertain, when the transcript is reviewed or published through later stories, then uncertain labels do not block the workflow.

## Review Status

- Task breakdown drafted on 2026-06-14.
- Task breakdown reviewed on 2026-06-14.
- Verdict: pass.
- `US011-T001` completed on 2026-06-14.
- `US011-T002` completed on 2026-06-14.
- `US011-T003` completed on 2026-06-14.
- `US011-T004` completed on 2026-06-14.
- `US011-T005` completed on 2026-06-14.
- US-011 is implemented.
- Recommended next step: start `US-012 - Review Draft Campaign Log Sections` story design with `product-direction`.

## Task Overview

| ID | Task | Primary Skill / Focus | Status | Depends On | Validation |
|---|---|---|---|---|---|
| US011-T001 | Define Campaign Record speaker-label mapping contracts | tdd | Completed | US-006, US-009, US-010, DESIGN.md | Campaign Record core tests |
| US011-T002 | Persist mapped draft transcript speaker labels | Database implementation focus | Completed | US011-T001 | Drizzle/fake repository integration tests |
| US011-T003 | Expose speaker-label mapping through SvelteKit remote command | sveltekit | Completed | US011-T001, US011-T002 | Remote-driver and access-control integration tests |
| US011-T004 | Build member-facing speaker-label mapping UI | svelte-5 | Completed | US011-T003, DESIGN.md | Component and browser validation |
| US011-T005 | Add US-011 acceptance, security, and validation evidence | Validation and security evidence | Completed | US011-T004 | Focused acceptance, boundary, coverage, integration, browser, and build validation |

Unless explicitly marked not applicable, implementation task validation should include `npm run test:coverage` through the default `npm run validate` path when framework-free core/application code changes.

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

Each implementation Task should finish with implementation review, task/state documentation updates, a commit, and cleanup of any required local runtime before advancing `docs/STATE.md` to the next Task.

## Task Breakdown Review (2026-06-14)

**Verdict:** Pass.

**Scope reviewed:** US-011 story design readiness, acceptance-criteria traceability, bounded-context ownership, task sequencing, validation expectations, privacy/redaction posture, UI coexistence with US-009/US-010 transcript tools, and release-readiness separation.

**Findings:** No blocking findings.

**Traceability:**
- `AC1` is covered by existing draft transcript read behavior, the member-facing transcript surface, label-visibility component coverage, and final acceptance validation.
- `AC2` is covered by Campaign Record label-mapping contracts, persistence/fake adapter updates, remote command exposure, member-facing save UI, reopen/browser validation, and final acceptance validation.
- `AC3` is covered by core semantics that keep uncertain labels non-blocking, UI no-reliable-label states, publication/version-stability checks where existing surfaces are available, and final validation that speaker mapping does not mutate campaign-log or official-record content.

**Boundary review:**
- Campaign Record owns current draft transcript labels because it owns product-accessible transcript materials.
- Membership and Access remains the source of authorization before reading or writing private transcript labels.
- Session Processing is not changed by US-011; mapping operates on already-produced or seeded Campaign Record draft transcript material.
- ADR-015 remains relevant because Session Processing may produce provisional speaker labels, but US-011 must not add diarization controls or provider behavior.
- ADR-007 remains binding: speaker-label changes affect the current draft transcript only and must not mutate older published versions.
- Real providers, processing orchestration, campaign-log regeneration, speaker identity profiles, voice samples, cross-session memory, revision history, stale-save conflict UX, publication, deletion, admin/cost controls, and real-time collaboration remain deferred.

**Validation review:**
- TDD is required for `US011-T001` because it changes framework-free Campaign Record application behavior, authorization, input validation, and result semantics.
- Persistence and fake/local parity validation is represented in `US011-T002`.
- Access-controlled remote command validation is represented in `US011-T003`.
- Product-surface, accessibility, mobile, save-failure, unsaved-local, discard, search/correction coexistence, and denied-state validation is represented in `US011-T004`.
- Acceptance, no-real-provider, redaction, coverage, integration, browser, build, review, handoff, and lifecycle evidence is represented in `US011-T005`.

**Release-readiness review:**
- US-011 remains independently valid with seeded draft transcripts and fake/local adapters.
- The M001 real Voxtral/Mistral provider-readiness gap remains tracked in `docs/STATE.md` and is not closed by this task set.

**Residual risks / assumptions:**
- US-011 maps distinct current-session saved speaker labels, not stable people identities. If implementation discovers that current transcript labels cannot be safely addressed for mapping, route to `architecture-direction` or `product-direction` before inventing a global speaker model.
- Simultaneous label-save conflict behavior remains outside US-011 unless implementation proves current-draft persistence would silently lose accepted work in a way that violates the story.

## Tasks

### US011-T001 - Define Campaign Record Speaker-Label Mapping Contracts

**Status:** Completed
**Linked User Story:** US-011
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** tdd
**Additional Concerns:** authorization, input validation, privacy, redaction, transcript material invariants
**Context / Area:** `src/lib/modules/campaign-record/core/**`
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; US-011 edits existing Campaign Record draft transcript material and does not call real providers.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and cost-capped real-provider validation remain unproven.

**Goal:**
Add framework-free Campaign Record command contracts for mapping or renaming draft transcript speaker labels for one campaign session.

**Scope:**
- Add core-owned command/result/view types for speaker-label mapping.
- Authorize mapping through existing campaign/session material access rules before looking up or saving transcript labels.
- Validate that a structured draft transcript exists and has mappable speaker labels before accepting mappings.
- Accept mappings from current saved speaker labels to submitted display names for the current session.
- Allow multiple generated labels to map to the same submitted display name when the table recognizes they refer to the same person.
- Reject blank, missing, malformed, or unsupported label submissions with UI-safe invalid-input results.
- Return UI-safe success, invalid-input, access-denied, not-found, and unavailable outcomes.
- Preserve transcript text, segment order, offsets, language, source raw-audio reference, speaker-label state where applicable, and material context.
- Ensure unsaved label edits are not represented in core state; only explicit save commands mutate current saved labels.
- Keep transcript text, speaker labels, submitted label values, and denied-path details out of operational records and diagnostic results.

**Non-goals:**
- Persistence implementation.
- Remote-function transport.
- UI controls.
- Transcript text correction, campaign-log editing, automatic campaign-log regeneration, transcript revision history, stale-save conflict detection, merge/restore UX, voice samples, automated player recognition, global speaker profiles, cross-session speaker memory, publication, deletion, provider diagnostics, admin controls, or real provider calls.

**Dependencies:**
- Completed US-006 structured draft transcript material contracts.
- Completed US-009 transcript search/read surface.
- Completed US-010 transcript correction surface.
- US-011 story design.
- Existing Campaign Record access-gated session reads and Membership and Access policy.

**Implementation Notes:**
- Use a Campaign Record-owned speaker-label mapping SPI for loading and saving current draft transcript labels; do not import Drizzle, SvelteKit, `$lib/server/**`, provider SDKs, UI code, or browser APIs into core.
- Use existing structured transcript speaker labels as the M001 mapping source. If implementation discovers the current label shape cannot identify labels safely enough for AC2, pause and route to `architecture-direction` or `product-direction` rather than inventing a global speaker model.
- Preserve current-draft semantics. Do not introduce transcript revision history or optimistic concurrency unless routed through product/architecture direction.

**Validation:**
- TDD core/application tests for:
  - member saving a placeholder-to-name mapping updates the current draft transcript labels;
  - member renaming an existing named label updates matching transcript segments;
  - multiple current labels can map to the same displayed name;
  - saved label mappings preserve transcript text, segment order, offsets, language, source raw-audio reference, and material context;
  - no reliable speaker labels returns a UI-safe unavailable result without blocking transcript review;
  - blank, missing, malformed, or unsupported labels are rejected without saving;
  - non-member access denial does not load or save private transcript labels;
  - missing session or missing draft transcript returns UI-safe not-found/unavailable outcomes;
  - uncertain or unchanged labels remain valid and non-blocking.
- Run focused Campaign Record core tests and `npm run test:coverage` after framework-free core changes.

**Definition of Done:**
- Campaign Record exposes a framework-free speaker-label mapping command through its service API.
- Core result types are UI-safe and protect denied/not-found paths.
- Core remains free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser code.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**
- Current-session label mapping is sufficient for US-011. If stable cross-session speaker identity or simultaneous-save conflict behavior becomes necessary, pause and route to product/architecture direction instead of silently expanding scope.

**Implementation Result (2026-06-14):**
- Added a framework-free `mapDraftTranscriptSpeakerLabels` Campaign Record service command with core-owned command, result, and SPI contracts.
- Added a speaker-label-specific `DraftTranscriptSpeakerLabelMappingRepository` SPI that loads the current structured draft transcript and saves mapped current draft transcript labels without importing persistence, SvelteKit, provider SDKs, UI code, or server-only wiring into core.
- The command validates non-empty, well-formed, nonblank, non-duplicate mapping submissions before authorization or private transcript lookup.
- Authorized mapping uses `draft_transcript` material access before loading current transcript labels.
- Successful mapping matches current saved label descriptors by `kind` and `label`, updates all matching transcript segments, allows multiple current labels to map to the same displayed name, preserves transcript content/text, segment order, offsets, language, source raw-audio reference, and speaker-label state, and updates `updatedAt`.
- Draft transcripts without reliable speaker labels return the UI-safe `draft_transcript_unavailable` result and do not block later transcript review/publication workflows.
- Missing session and missing draft transcript map to UI-safe `not_found` and `draft_transcript_unavailable` results.
- Denied mapping returns the concealed access-denied result without loading or saving private transcript labels or echoing submitted label values.
- Updated three existing remote integration test doubles with throwing `mapDraftTranscriptSpeakerLabels` stubs to satisfy the expanded `CampaignRecordServiceApi`; no remote mapping behavior was implemented in this task.

**TDD Evidence (2026-06-14):**
- Red: `npm run test:unit -- src/lib/modules/campaign-record/core/transcript-speaker-label-mapping.service.spec.ts` failed with 7 failing tests because `service.mapDraftTranscriptSpeakerLabels` did not exist.
- Green: the same focused command passed with 1 file and 7 tests after adding the Campaign Record speaker-label mapping command, result types, mapping repository SPI, service orchestration, and default empty mapping repository.
- Refactor/cleanup: `npm run check` initially failed because one helper needed TypeScript narrowing and three existing remote integration fake `CampaignRecordServiceApi` objects lacked the new method. Adding scoped narrowing and throwing test-double stubs restored typecheck. Prettier formatted the new focused spec.

**Validation Evidence (2026-06-14):**
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/transcript-speaker-label-mapping.service.spec.ts` with 1 file and 7 tests.
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core` with 9 files and 78 tests.
- Passed: `npm run check`.
- Passed: `npm run lint` after formatting touched files.
- Passed: `npm run check:boundaries` with no dependency violations across 161 modules and 132 dependencies.
- Passed: `npm run test:coverage` with 15 unit test files and 114 tests; all-files coverage 88.62% statements, 79.15% branches, 86.9% functions, 88.54% lines.
- Passed: `npm run test:integration` with 18 files and 111 tests.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:skills`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Build in final validation passed with the Cloudflare adapter.

**Implementation Review (2026-06-14):**
- Verdict: pass.
- Scope stayed inside Campaign Record framework-free command/result/SPI/service contracts plus focused core tests for `US011-T001`.
- The only non-core code changes are throwing `mapDraftTranscriptSpeakerLabels` stubs in existing remote integration test doubles, required by the expanded `CampaignRecordServiceApi` shape.
- Core remains free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser code.
- Denied, invalid, not-found, and unavailable outcomes avoid transcript text, submitted label values, raw-audio details, provider payloads, prompts, and private URLs.
- Persistence adapter implementation, SvelteKit remote command exposure, member-facing UI, acceptance/security validation, and real-provider readiness remain correctly deferred to later Tasks or the tracked M001 release-readiness gap.

### US011-T002 - Persist Mapped Draft Transcript Speaker Labels

**Status:** Completed
**Linked User Story:** US-011
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Database implementation focus
**Relevant Installed Skills:** tdd
**Additional Concerns:** persistence correctness, fake/local parity, transactionality, redaction, no migration unless needed
**Context / Area:** `src/lib/server/modules/campaign-record/**`, relevant integration tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; persistence proves corrected label storage over local/fake and Drizzle/PGlite paths, not real AI provider readiness.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral processing path remains unproven and tracked as a release-readiness gap.

**Goal:**
Implement Campaign Record persistence adapters for saving mapped speaker labels as part of the current draft transcript.

**Scope:**
- Implement the speaker-label mapping SPI or extend existing draft transcript material persistence to update current draft transcript segment labels.
- Preserve transcript identity and context: campaign, session, content text, language, source raw-audio reference, segment order, offsets, and material context.
- Ensure all segments with a mapped current label receive the corrected label.
- Support multiple current labels mapping to the same submitted display name.
- Keep fake/local repository behavior aligned with Drizzle behavior.
- Ensure persistence writes are scoped to the requested campaign/session.
- Add no migration unless implementation proves existing transcript tables cannot safely represent mapped labels.
- Keep transcript content and unsaved/submitted label values out of operational logs and diagnostic failure details.

**Non-goals:**
- Speaker identity tables.
- Global speaker profiles.
- Voice samples or recognition data.
- Transcript revision tables.
- Stale-save conflict tables.
- Full-text search indexes or search behavior changes beyond reading corrected saved labels.
- Session Processing or provider adapter changes.
- Campaign-log material mutation.

**Dependencies:**
- `US011-T001`.
- Existing US-006 draft transcript tables, fake repository, mapper behavior, and US-009/US-010 transcript read/search/correction behavior.

**Implementation Notes:**
- Prefer transactional replacement of the current draft transcript row/segments if that matches existing writer behavior.
- Focus integration tests on corrected labels being visible through existing session material reads and search result context after save.
- If a schema change is required, include migration generation/checks and update this Task's validation evidence explicitly.

**Validation:**
- Integration tests proving:
  - Drizzle-backed save persists mapped speaker labels and preserves transcript text;
  - a later session read returns mapped labels;
  - draft transcript search result context reads mapped labels, not old labels;
  - fake/local save behavior matches Drizzle behavior;
  - missing session, missing draft transcript, and no-reliable-label transcripts are handled safely;
  - writes are campaign/session scoped and cannot affect adjacent sessions;
  - multiple generated labels can map to the same displayed name;
  - transcript text, offsets, language, source raw-audio reference, and material context are preserved;
  - no migration is required, or any required migration applies cleanly if implementation discovers one is needed.
- Run focused Campaign Record persistence integration tests, `npm run check`, and `npm run check:boundaries`.

**Definition of Done:**
- Server-only Campaign Record infrastructure can satisfy the speaker-label mapping persistence contract.
- Fake/local and Drizzle-backed behavior are deterministic and aligned for member-facing validation.
- Speaker labels remain campaign material only, not operational log data.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**
- Existing draft transcript tables are expected to support current-draft label mapping without a migration. If that assumption fails, keep schema changes narrowly scoped and validate migrations.

**Implementation Result (2026-06-14):**
- Fake/local and Drizzle Campaign Record material repositories now implement `DraftTranscriptSpeakerLabelMappingRepository`.
- Both adapters satisfy `getCurrentDraftTranscript` through the existing structured draft transcript lookup and satisfy `saveMappedDraftTranscriptSpeakerLabels` by reusing the existing current draft transcript material replacement path.
- Drizzle-backed saves remain transactional through `saveDraftTranscriptMaterial`, replacing the current transcript row and segment rows for the requested campaign/session only.
- Fake/local saves use the same current-session material replacement behavior as transcript storage and correction.
- Fake/local and Drizzle Campaign Record service wiring now default `draftTranscriptSpeakerLabels` to the same material repository used for transcript reads/search/correction.
- No schema or migration change was required because existing draft transcript segment rows already persist `speakerLabelKind` and `speakerLabel`.

**TDD / Test-First Evidence (2026-06-14):**
- Red: `npm run test:integration -- src/lib/server/modules/us011-speaker-label-mapping-persistence.integration.spec.ts` failed with 2 failing adapter cases because `speakerLabels.saveMappedDraftTranscriptSpeakerLabels` was not a function.
- Green: the same focused command passed with 1 file and 4 tests after adding the fake/Drizzle adapter method implementations and server wiring defaults.
- Refactor/cleanup: no schema refactor was needed; the existing transactional transcript material writer remained the single persistence path for current draft transcript replacement.

**Validation Evidence (2026-06-14):**
- Passed: `npm run test:integration -- src/lib/server/modules/us011-speaker-label-mapping-persistence.integration.spec.ts` with 1 file and 4 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries` with no dependency violations across 162 modules and 132 dependencies.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:skills`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Full validation integration passed with 19 files and 115 tests.
- Coverage in full validation passed with 15 unit test files and 114 tests; all-files coverage 88.62% statements, 79.15% branches, 86.9% functions, 88.54% lines.
- Build in final validation passed with the Cloudflare adapter.

**Implementation Review (2026-06-14):**
- Verdict: pass.
- Scope stayed inside server-only Campaign Record fake/Drizzle material repositories, server-only wiring, and focused integration tests for `US011-T002`.
- The adapters reuse existing current draft transcript material persistence rather than introducing speaker identity tables, profile data, revision tables, search indexes, provider calls, or migrations.
- Fake/local and Drizzle behavior are covered by the same integration cases for saved label visibility through read/search, multiple current labels mapping to one displayed name, adjacent-session scoping, unavailable-label handling, segmentless transcripts, and missing sessions.
- Import-boundary validation passed; core remains free of infrastructure imports and server-only adapters remain outside core.
- Session Processing/provider readiness remains correctly deferred to the tracked M001 release-readiness gap.

### US011-T003 - Expose Speaker-Label Mapping Through SvelteKit Remote Command

**Status:** Completed
**Linked User Story:** US-011
**Acceptance Criteria Covered:** AC2, AC3
**Primary Skill / Focus:** sveltekit
**Relevant Installed Skills:** tdd
**Additional Concerns:** transport validation, access-control mapping, UI-safe errors, redaction
**Context / Area:** `src/lib/modules/campaign-record/adapters/drivers/remote/**`, `src/lib/server/modules/campaign-record/wiring.ts`, remote integration tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; remote command exposes Campaign Record label mapping and does not call real providers.
**Fake/local-only Remainder:** M001 real provider processing path remains unproven and tracked as a release-readiness gap.

**Goal:**
Expose speaker-label mapping through a SvelteKit remote command for UI/presentation code.

**Scope:**
- Add a typed remote command/result for mapping draft transcript speaker labels.
- Validate transport input before caller extraction or service mutation.
- Extract authenticated caller through the existing fake/local auth seam.
- Delegate authorization and label-mapping policy to Campaign Record core.
- Map core success/failure results into UI-safe remote result codes.
- Wire fake/local and Drizzle service composition through existing server-only Campaign Record wiring.
- Keep denied, invalid, missing, and unavailable responses free of transcript text, speaker labels, submitted label values, raw-audio storage keys, provider payloads, prompts, private URLs, and campaign-log content.

**Non-goals:**
- UI controls.
- Public unauthenticated HTTP API.
- Provider calls.
- Real WorkOS/AuthKit integration beyond the existing local/fake seam.

**Dependencies:**
- `US011-T001`.
- `US011-T002`.
- Existing session-materials remote driver conventions.

**Implementation Notes:**
- Treat the remote command as a driver adapter: validate transport input, extract caller, call Campaign Record service API, map results.
- Keep `$app/server` and server-only wiring imports out of core.
- Ensure invalid transport input cannot leak or persist transcript content or label values.

**Validation:**
- Integration tests proving:
  - remote command is exported with the expected remote function type;
  - valid invited-member label mapping returns success and delegates to the Campaign Record service API;
  - invalid input returns UI-safe invalid input without service mutation;
  - non-member returns access denied without transcript or label detail;
  - missing session, missing draft transcript, and no-reliable-label transcript map to UI-safe outcomes;
  - remote fake/local wiring persists mapped labels through the service composition;
  - denied and failed responses do not include transcript content, submitted labels, or private material details.
- Run focused remote integration tests, `npm run check`, `npm run lint`, and `npm run check:boundaries`.

**Definition of Done:**
- UI/presentation code can call a typed remote command to save mapped draft transcript speaker labels.
- Remote result mapping is UI-safe and preserves access-control boundaries.
- Server-only wiring composes the new mapping path for fake/local and Drizzle-backed service factories.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**
- The remote driver should not become the place where speaker-label policy lives. If result mapping needs new product semantics, route back to product-direction.

**Implementation Result (2026-06-14):**
- Added a typed `mapDraftTranscriptSpeakerLabels` remote command export from the Campaign Record session-materials remote module.
- Extended the session-materials remote adapter with `RemoteDraftTranscriptSpeakerLabelMapping`, `MapDraftTranscriptSpeakerLabelsRemoteResult`, and a `mapDraftTranscriptSpeakerLabels` handler.
- The handler validates campaign ID, session ID, current label descriptors, and mapped labels before caller extraction or service mutation.
- The handler extracts the fake/local authenticated caller through the existing caller seam, delegates authorization and mapping policy to Campaign Record core, and maps core success/failure results to UI-safe remote codes.
- Success responses return the mapped draft transcript through the existing transcript mapper.
- Invalid input maps to `INVALID_INPUT`; access denial maps to concealed `ACCESS_DENIED`; missing sessions map to `SESSION_NOT_FOUND`; missing/no-reliable draft transcripts map to `DRAFT_TRANSCRIPT_UNAVAILABLE`.
- Fake/local remote validation proves saved mapped labels persist through the default service wiring and are visible through transcript search.

**TDD / Test-First Evidence (2026-06-14):**
- Red: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` failed with 5 failing tests because the remote command export and handler method did not exist.
- Green: the same focused command passed with 1 file and 20 tests after adding transport parsing, handler delegation, result mapping, and the SvelteKit remote command export.
- Refactor/cleanup: no route or UI refactor was needed; the existing session-materials remote adapter remained the driver boundary.

**Validation Evidence (2026-06-14):**
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` with 1 file and 20 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries` with no dependency violations across 162 modules and 132 dependencies.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:skills`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Full validation integration passed with 19 files and 119 tests.
- Coverage in full validation passed with 15 unit test files and 114 tests; all-files coverage 88.62% statements, 79.15% branches, 86.9% functions, 88.54% lines.
- Build in final validation passed with the Cloudflare adapter.

**Implementation Review (2026-06-14):**
- Verdict: pass.
- Scope stayed inside the Campaign Record SvelteKit remote driver adapter, remote export, and focused remote integration tests for `US011-T003`.
- Remote functions remain driver adapters: transport validation, caller extraction, core service delegation, and result mapping only.
- Invalid input is rejected before caller extraction. Denied and unavailable responses avoid transcript text, submitted labels, raw-audio storage keys, provider payloads, prompts, private URLs, campaign-log content, and published-record detail.
- Core, server-only infrastructure, persistence, UI components, provider behavior, and release-readiness work remain correctly outside this Task.

### US011-T004 - Build Member-Facing Speaker-Label Mapping UI

**Status:** Completed
**Linked User Story:** US-011
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** sveltekit, shadcn-svelte
**Additional Concerns:** accessibility, mobile behavior, local unsaved state, save failure, search/correction coexistence, privacy
**Context / Area:** `src/lib/components/campaign-record/session-draft-transcript.svelte`, session workspace composition, route/browser tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; UI validation uses seeded/fake draft transcript data and local remote wiring.
**Fake/local-only Remainder:** M001 real provider processing path remains unproven and tracked as a release-readiness gap.

**Goal:**
Add member-facing speaker-label mapping controls to the draft transcript supporting-material surface.

**Scope:**
- Add a mapping affordance inside the draft transcript section for authorized members with mappable speaker labels.
- Provide a compact mapping mode for distinct current speaker labels while preserving transcript text context.
- Show clear local unsaved state.
- Save mapped labels through the remote command.
- Provide cancel/discard behavior that returns to the last saved speaker labels.
- Show pending, saved, validation, access-denied/unavailable, and save-failure states.
- Preserve transcript search and transcript text correction as separate tools without confusing saved vs unsaved labels.
- Keep draft campaign log primary when present.
- Keep latest official record content visually stable and unaffected by speaker-label mapping.
- Keep non-member/unavailable states free of transcript content, speaker labels, and mapping controls.
- Validate mobile layout with no horizontal overflow and reachable save/discard controls.

**Non-goals:**
- Transcript text editing beyond existing US-010 behavior.
- Campaign-log editing, automatic regeneration, transcript revision history, stale-save conflict UX, real-time collaboration, live cursors, merge/restore UX, voice samples, automated player recognition, global speaker profiles, publication, deletion, provider diagnostics, admin controls, or global editor surfaces.

**Dependencies:**
- `US011-T003`.
- US-011 story design.
- Existing US-006 transcript component, US-009 transcript search UI, and US-010 transcript correction UI.

**Implementation Notes:**
- Prefer extending the app-owned transcript component rather than adding mapping markup directly in a route file.
- Use Svelte 5 runes for local edit state.
- Use existing shadcn-svelte/app-owned primitives for buttons, inputs/fields, alerts, badges, and status treatment.
- Preserve typed presentation props and route files as composition surfaces.
- Avoid logging transcript text, speaker labels, or unsaved label values in client diagnostics.

**Validation:**
- Component tests for:
  - read mode with mapping affordance for named and placeholder labels;
  - no-reliable-label transcript state not rendering mapping controls;
  - entering mapping mode and showing unsaved state;
  - successful save updating visible saved speaker labels;
  - cancel/discard preserving last saved labels;
  - validation, save pending, and failure preserving local label edits;
  - multiple generated labels mapping to the same displayed name;
  - transcript search and correction controls not confusing saved vs unsaved label state;
  - non-member/unavailable states not rendering mapping controls.
- Browser/E2E validation proving:
  - invited member maps and saves seeded draft transcript speaker labels;
  - later reopen shows mapped saved labels;
  - another member/session does not see unsaved local label edits;
  - speaker-label mapping does not alter transcript text, draft campaign-log content, or latest official record content/copy;
  - mobile viewport has no horizontal overflow and controls remain reachable.
- Run focused component/browser checks plus `npm run validate:browser` when browser behavior is implemented.

**Definition of Done:**
- Invited members can map draft transcript speaker labels from the session workspace.
- Unsaved local label edits are visibly local and are not exposed as saved content.
- Saved labels are visible as current draft transcript labels on reopen.
- The UI remains accessible, mobile-safe, and aligned with `docs/work/M001-US-011/DESIGN.md`.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**
- Editing labels by distinct current saved label is expected to preserve transcript structure and search behavior. If implementation discovers that this is unsafe, keep the alternative scoped to current-session label mapping and document the reason before implementation expands.

**Implementation Result (2026-06-14):**
- Extended the app-owned draft transcript surface with a member-facing speaker-label mapping panel for structured transcripts with mappable current labels.
- Mapping mode derives distinct current saved speaker labels in transcript order, initializes local draft label values, focuses the first field, and keeps unsaved label changes local until explicit save.
- Saves call the `mapDraftTranscriptSpeakerLabels` remote command through the typed `SessionMaterials` composition surface and update the visible current draft transcript from the remote success result.
- Discard restores the last saved labels without calling the remote command.
- The UI covers saved, pending, blank-validation, access-denied, unavailable/save-failure, and success states while preserving local edits after failed saves.
- Search and transcript text correction remain separate tools: search and correction controls are hidden while speaker-label mapping is active, and they return after save.
- Draft campaign-log content and latest official record content remain visually stable and unaffected by speaker-label mapping.
- Non-member concealment remains handled by the existing session access path; unavailable/no-reliable-label transcript states do not render mapping controls.
- Mobile browser validation covers the mapping flow at `390x844` with no horizontal overflow and reachable save controls.

**TDD / Component-First Evidence (2026-06-14):**
- Red: `npm run test:component -- src/lib/components/campaign-record/session-draft-transcript.svelte.spec.ts` failed with 5 new failing tests because the `Map speaker labels` affordance and mapping mode did not exist.
- Green: the focused component spec passed after adding the mapping UI, remote prop, local state, save/discard handling, and parent wiring.
- Follow-up review found a missing evidence slice for blank validation, pending save, and access-denied save states; additional component tests were added and the focused component spec passed with 24 tests.
- Refactor/cleanup: `npm run check` caught incorrect typed access-denied literals in the new component test; aligning them to `not_campaign_member` and `conceal_resource` restored typecheck. Prettier formatted the touched spec.

**Validation Evidence (2026-06-14):**
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-draft-transcript.svelte.spec.ts` with 1 file and 24 tests.
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` with 1 file and 5 tests.
- Passed: `npm run test:component` with 5 files and 50 tests.
- Passed: `npm run test:e2e -- --grep "US-011"` with 1 Playwright test.
- Passed: `npm run test:e2e` with 18 Playwright tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:skills`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Full validation import-boundary check passed with no dependency violations across 162 modules and 132 dependencies.
- Coverage in full validation passed with 15 unit test files and 114 tests; all-files coverage 88.62% statements, 79.15% branches, 86.9% functions, 88.54% lines.
- Full integration validation passed with 19 files and 119 tests.
- Build in final validation passed with the Cloudflare adapter.

**Implementation / Product-Surface Review (2026-06-14):**
- Verdict: pass.
- Scope stayed inside the app-owned Campaign Record transcript/session components, component specs, and route E2E coverage for `US011-T004`.
- Route files remain composition surfaces; the mapping behavior is owned by the draft transcript component and typed parent props.
- UI state is accessible by labeled inputs, explicit status/error text, disabled pending controls, focus movement to first editor and saved status, and browser-validated mobile no-horizontal-overflow.
- The mapping UI does not log or expose transcript text, speaker labels, submitted label values, raw-audio storage keys, provider payloads, prompts, private URLs, campaign-log content, or published-record detail through diagnostics.
- T004 does not close the M001 real Voxtral/Mistral provider-readiness gap; that remains tracked for release readiness.

### US011-T005 - Add US-011 Acceptance, Security, And Validation Evidence

**Status:** Completed
**Linked User Story:** US-011
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Validation and security evidence
**Relevant Installed Skills:** review, handoff-writer
**Additional Concerns:** acceptance evidence, privacy/redaction, product-surface review, lifecycle state, release-readiness tracking
**Context / Area:** `docs/work/M001-US-011/TASKS.md`, `docs/STATE.md`, focused validation artifacts
**Release-readiness Impact:** Tracks gap for later gate
**Real-path Evidence:** Not applicable to US-011 final validation unless a later accepted task explicitly adds real-provider testing. This task must keep the M001 real-provider readiness gap visible.
**Fake/local-only Remainder:** Real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and gated/cost-capped real-provider validation remain unproven until planned by a later release-readiness workflow.

**Goal:**
Record final US-011 acceptance, security/privacy, product-surface, validation, review, and lifecycle evidence.

**Scope:**
- Prove `AC1`: draft transcripts with best-effort or placeholder speaker labels display those labels to invited members.
- Prove `AC2`: an invited member maps or renames a label and the corrected label is visible when the transcript is reopened.
- Prove `AC3`: uncertain or unmapped labels do not block transcript review or later publication workflows.
- Prove non-member/unauthenticated paths do not expose transcript text, speaker labels, mapping controls, saved status, mapping errors, or unsaved labels.
- Prove speaker-label mapping does not mutate transcript text, draft campaign-log content, or older published versions.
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
- Voice recognition, global speaker profiles, transcript revision history, or stale-save conflict validation beyond accepted US-011 behavior.

**Dependencies:**
- `US011-T004`.
- All implementation validation evidence from `US011-T001` through `US011-T004`.

**Implementation Notes:**
- Include no-real-provider evidence for touched lines if Session Processing/provider modules are nearby or if validation could be ambiguous.
- Keep validation notes concise and evidence-based.
- Do not advance to `US-012` until review, handoff/state update, commit, and runtime/context cleanup are complete.

**Validation:**
- Focused tests from all US-011 implementation tasks.
- `npm run check`.
- `npm run lint`.
- `npm run check:boundaries`.
- `npm run test:coverage`.
- `npm run test:integration`.
- `npm run validate:browser` when browser/component/E2E coverage is added.
- `npm run validate`.
- Product-surface review of desktop/mobile mapping states, denied states, unsaved/pending/success/failure states, and no-overlap/no-horizontal-overflow evidence.
- Redaction review that transcript text, speaker labels, and unsaved label values are not written to operational logs.

**Definition of Done:**
- US-011 acceptance criteria have fresh validation evidence.
- Security/privacy and redaction expectations are recorded.
- Product-surface review has passed or has accepted follow-ups.
- Lifecycle state points to the next User Story or release-readiness gate without hiding the M001 real-provider gap.
- Review and handoff evidence are recorded.
- Commit exists for the completed task set.

**Risks / Assumptions:**
- Since US-011 uses seeded/fake draft transcript material for independent validation, the task set must not claim deployable MVP processing readiness.

**Final Acceptance Evidence (2026-06-14):**
- `AC1` passed: invited-member label visibility is proven by existing structured draft transcript read behavior, component coverage for named and placeholder labels, and the session route E2E checks showing `Speaker 1` to a member.
- `AC2` passed: member label mapping save is proven by Campaign Record core tests, fake/Drizzle persistence integration, SvelteKit remote integration, component save-success coverage, parent composition coverage, and the US-011 Playwright route test showing the mapped label after session reopen.
- `AC3` passed: uncertain or unavailable labels remain non-blocking. Core returns UI-safe unavailable outcomes without blocking review, component coverage keeps unavailable-label transcripts readable without mapping controls, and browser validation proves mapping does not mutate draft campaign-log or official-record content.
- Save/discard/failure behavior passed: component tests cover mapping entry, saved status, discard without remote mutation, blank validation without remote mutation, pending disabled state, access-denied error, unavailable save failure, and failed-save local edit preservation.
- Search/correction coexistence passed: component and browser coverage prove search and transcript correction controls are hidden while mapping is active and return after save; transcript text remains visible context.

**Security / Privacy / Redaction Evidence (2026-06-14):**
- Non-member remote command denial is covered by `session-materials.integration.spec.ts`; denied and unavailable responses do not return transcript text, speaker labels, submitted labels, campaign-log content, official-record content, raw-audio storage keys, provider payloads, prompts, or private URLs.
- Non-member route denial is covered by `campaign-session.e2e.ts`; denied paths hide transcript text, speaker labels, transcript search, correction controls, mapping controls, campaign-log content, and official-record content.
- US-011 code range did not touch Session Processing provider modules: `git diff --name-only 291cc6f^..526e654 -- src/lib/modules/session-processing src/lib/server/modules/session-processing` returned no changed files.
- Added-line provider scan passed: `git diff 291cc6f^..526e654 -- src | rg -n "^\\+.*(MISTRAL|VOXTRAL|mistral|voxtral|fetch\\(|apiKey|Mistral|Voxtral)"` returned no matches.
- Added-line browser/log leak scan found only new redaction assertion helper entries for `storageKey` and `private/raw-audio`; no new `console`, browser storage, private URL, or download URL exposure was added.
- No real-provider tests were run or needed for US-011 because speaker-label mapping edits existing Campaign Record draft transcript material. The M001 real Voxtral/Mistral provider-readiness gap remains open.

**Focused Validation Evidence (2026-06-14):**
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/transcript-speaker-label-mapping.service.spec.ts` with 1 file and 7 tests.
- Passed: `npm run test:integration -- src/lib/server/modules/us011-speaker-label-mapping-persistence.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` with 2 files and 24 tests.
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-draft-transcript.svelte.spec.ts` with 1 file and 24 tests.
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` with 1 file and 5 tests.
- Passed: `npm run test:e2e -- --grep "US-011"` with 1 Playwright route test.

**Full Validation Evidence (2026-06-14):**
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:skills`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 15 unit test files and 114 tests passed; all-files coverage 88.62% statements, 79.15% branches, 86.9% functions, 88.54% lines.
- Integration in final validation: 19 integration test files and 119 tests passed.
- Build in final validation passed with the Cloudflare adapter.
- Passed: `npm run validate:browser`, including 5 component test files with 50 tests and 18 Playwright E2E tests.

**Final Review / Handoff Evidence (2026-06-14):**
- Verdict: pass.
- Scope covers only US-011 speaker-label mapping contracts, persistence, remote command exposure, member-facing UI, tests, and lifecycle docs.
- Campaign Record remains the owner of product-accessible draft transcript speaker-label mapping. Membership and Access remains the authorization source. Session Processing and provider orchestration remain unchanged.
- Speaker-label mapping does not mutate transcript text, draft campaign logs, published versions, raw audio, or processing status; it does not imply automatic campaign-log regeneration.
- The task set does not introduce voice recognition, voice samples, global speaker profiles, cross-session memory, transcript revision history, stale-save conflict UX, real-time collaboration, publication, deletion, provider diagnostics, or admin controls.
- UI/product-surface evidence covers desktop/mobile reachability, no horizontal overflow, mapping/save/discard/validation/pending/access-denied/unavailable/failure/success states, keyboard-focus behavior, denied-state concealment, search/correction coexistence, and campaign-log-first hierarchy.
- Runtime cleanup: no dev, preview, watch, or Playwright server sessions remain active after validation commands completed.
- US-011 is implemented. The next lifecycle step is `US-012 - Review Draft Campaign Log Sections` story design with `product-direction`, not task implementation.
- The M001 real Voxtral/Mistral provider-readiness gap remains open and must be planned/closed before M001 release-readiness/final acceptance is claimed.
