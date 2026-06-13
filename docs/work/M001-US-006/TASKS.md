# Tasks - US-006 Receive a Draft Transcript

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-006 - Receive a Draft Transcript](../../product/milestones/M001/user-stories/US-006-receive-a-draft-transcript.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design: [US-006 Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-004](../../decisions/ADR-004-split-session-processing-from-campaign-record.md), [ADR-009](../../decisions/ADR-009-use-mistral-only-ai-processing-for-m001.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-012](../../decisions/ADR-012-adopt-local-first-development-with-fake-provider-adapters.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-015](../../decisions/ADR-015-use-provider-limit-aware-audio-chunking.md)

## Acceptance Criteria Map

- `AC1`: Given a session has retained raw audio, when transcription succeeds, then a draft transcript is stored for that session.
- `AC2`: Given transcription returns speaker labels, when the draft transcript is stored, then labels are retained as best-effort names or placeholders.
- `AC3`: Given transcription succeeds without reliable speaker labels, when the draft transcript is stored, then transcript availability is not blocked.

## Review Status

- Task breakdown drafted on 2026-06-12.
- Task breakdown reviewed on 2026-06-12.
- Verdict: pass.
- `US006-T001` completed on 2026-06-12.
- `US006-T001` implementation review passed on 2026-06-12.
- `US006-T002` completed on 2026-06-12.
- `US006-T002` implementation review passed on 2026-06-12.
- `US006-T003` completed on 2026-06-12.
- `US006-T003` implementation review passed on 2026-06-12.
- `US006-T004` completed on 2026-06-12.
- `US006-T004` implementation review passed on 2026-06-12.
- `US006-T005` completed on 2026-06-12.
- `US006-T005` implementation review passed on 2026-06-12.
- `US006-T006` completed on 2026-06-12.
- `US006-T006` final implementation, validation, product-surface, and lifecycle review passed on 2026-06-12.
- Recommended next step: start story-level design for `US-007 - Receive a Draft Campaign Log`.

## Task Overview

| ID | Task | Primary Skill / Focus | Status | Depends On | Validation |
|---|---|---|---|---|---|
| US006-T001 | Define draft transcript outcome and material contracts | tdd | Completed | US-005, DESIGN.md | Session Processing and Campaign Record core tests |
| US006-T002 | Persist draft transcript materials | Database implementation focus | Completed | US006-T001 | Migration and repository integration tests |
| US006-T003 | Store transcript outcomes from fake/local processing | Backend integration focus | Completed | US006-T001, US006-T002 | Server wiring and fake/local integration tests |
| US006-T004 | Expose draft transcript through Campaign Record reads | Backend integration focus | Completed | US006-T001, US006-T002, US006-T003 | Core, remote-driver, and access-control integration tests |
| US006-T005 | Build member-facing draft transcript UI | svelte-5 | Completed | US006-T004, DESIGN.md | Component and browser validation |
| US006-T006 | Add US-006 acceptance, security, and validation evidence | Validation and security evidence | Completed | US006-T005 | Focused acceptance, boundary, coverage, integration, browser, and build validation |

Unless explicitly marked not applicable, implementation task validation should include `npm run test:coverage` through the default `npm run validate` path when framework-free core/application code changes.

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

## Task Breakdown Review (2026-06-12)

**Verdict:** Pass.

**Scope reviewed:** US-006 story design readiness, acceptance-criteria traceability, bounded-context ownership, task sequencing, validation expectations, and privacy/redaction posture.

**Findings:** No blocking findings.

**Traceability:**
- `AC1` is covered by transcript outcome contracts, Campaign Record transcript material persistence, fake/local processing storage, member-gated read exposure, UI rendering, and final acceptance validation.
- `AC2` is covered by speaker-label contracts, named and placeholder label persistence, fake/local outcomes, read mapping, UI states, and final validation.
- `AC3` is covered by missing-label outcome modeling, persistence of available unlabeled transcript segments, fake/local no-label outcome tests, read mapping, UI states, and final validation.

**Boundary review:**
- Session Processing remains the owner of provider orchestration and transcription outcome production.
- Campaign Record remains the owner of product-accessible transcript draft materials, member-gated reads, and session workspace display.
- Membership and Access remains the source of access decisions.
- Real provider adapters, provider callback routing, transcript search, transcript editing, speaker mapping, campaign-log draft generation, retry UI, and publication snapshots remain deferred.

**Validation review:**
- TDD is required for `US006-T001` because it changes framework-free core/application contracts.
- Migration/repository integration validation is represented in `US006-T002`.
- Fake/local cross-context wiring validation is represented in `US006-T003`.
- Access-controlled read and remote mapping validation is represented in `US006-T004`.
- Product-surface, accessibility, mobile, and denied-state validation is represented in `US006-T005`.
- Acceptance, no-real-provider, redaction, coverage, integration, browser, build, review, handoff, and lifecycle evidence is represented in `US006-T006`.

**Residual risks / assumptions:**
- Real Voxtral callback and chunk reconstruction details can map into the core transcript outcome later; US-006 can be validated through deterministic fake/local outcomes.
- Long transcript performance optimization is deferred unless US-006 browser validation exposes a concrete layout or performance issue.
- Search, correction, and speaker mapping controls remain out of scope for US-006.

## Tasks

### US006-T001 - Define Draft Transcript Outcome And Material Contracts

**Status:** Completed
**Linked User Story:** US-006
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** tdd
**Additional Concerns:** domain language, best-effort speaker labels, missing-label behavior, privacy
**Context / Area:** `src/lib/modules/session-processing/core/**`, `src/lib/modules/campaign-record/core/**`

**Goal:**
Create framework-free contracts for a successful transcription outcome and the Campaign Record draft transcript material shape.

**Scope:**
- Define a core-owned transcription outcome contract that can carry transcript text as ordered segments.
- Represent optional speaker labels as best-effort values, including named labels, placeholder labels such as `Speaker 1`, and no reliable label.
- Preserve transcript availability when speaker labels are missing or unreliable.
- Define Campaign Record draft transcript material/view types that can expose segment text, speaker label state, language, timestamps, source reference, and update metadata without provider payloads.
- Keep backward-compatible plain transcript content only where needed to support existing fixtures during the migration to segment rendering.
- Define service/API or SPI contracts needed for Campaign Record to store a draft transcript outcome without importing Session Processing infrastructure.

**Non-goals:**
- Drizzle/Postgres schema or migrations.
- Real Voxtral/Mistral provider adapters.
- Audio chunking implementation details.
- Transcript search, editing, speaker mapping, confidence display, or publication snapshots.
- UI rendering.

**Dependencies:**
- US-005 processing status contracts.
- US-006 story design and acceptance criteria.
- ADR-004 context ownership: Session Processing owns provider orchestration; Campaign Record owns product-accessible materials.

**Implementation Notes:**
- Core types must not import SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, shadcn-svelte, Tailwind UI helpers, Svelte components, routes, or browser code.
- Speaker labels are supporting context, not identity proof.
- Missing labels must be modeled as valid transcription output, not as an error state.
- Do not include raw audio content, provider payloads, prompts, stable public URLs, or private storage keys in transcript material views.

**Validation:**
- TDD core/application tests proving:
  - a successful transcription outcome with named speaker labels can be represented;
  - placeholder speaker labels can be represented and retained;
  - a successful transcription outcome without reliable speaker labels remains valid;
  - Campaign Record draft transcript material views preserve segment order and label state;
  - invalid empty transcript outcomes are rejected or handled according to explicit core policy;
  - core import boundaries remain framework-free.
- Run focused Session Processing and Campaign Record core tests.
- Run `npm run test:coverage` after framework-free core behavior changes.

**Definition of Done:**
- US-006 transcript outcome and material contracts are stable enough for persistence, fake/local processing, remote reads, and UI work.
- Tests prove named-label, placeholder-label, and missing-label paths.
- No framework, provider, persistence, UI, or server-only imports leak into core.

**Risks / Assumptions:**
- Exact real-provider diarization metadata can be adapted later as long as it maps into the core-owned best-effort speaker label model.

**Implementation Result (2026-06-12):**
- Added Session Processing draft transcript outcome contracts with normalized ordered segments, optional named or placeholder speaker labels, unavailable speaker-label state, language, source raw-audio reference, produced timestamp, and transcript draft reference.
- Updated the Session Processing transcription provider SPI and service result so a successful transcription step returns a core-owned draft transcript outcome.
- Added Campaign Record draft transcript material contracts with structured segment data, synthesized plain content for compatibility, best-effort/unavailable speaker-label state, and source/update metadata.
- Added a Campaign Record `storeDraftTranscript` service API and `DraftTranscriptMaterialWriter` SPI so later processing adapters can store draft transcript material through the owning context.
- Kept existing legacy content-only transcript materials readable by making structured segment data optional on read materials but required for write-side transcript storage.
- Updated fake/local transcription adapter compatibility without adding real provider imports or calls.

**TDD Evidence (2026-06-12):**
- Red: `npm run test:unit -- src/lib/modules/session-processing/core/transcript-outcome.spec.ts src/lib/modules/campaign-record/core/transcript-material.service.spec.ts` failed with 2 files and 6 failing tests because `draftTranscriptOutcome` and `draftTranscriptMaterial` did not exist.
- Green: the same focused command passed after adding the transcript contracts, factories, service result propagation, Campaign Record store command, and writer SPI.
- Refactor: tightened the Campaign Record write-side command to require structured segment-bearing transcripts while preserving legacy content-only read compatibility; focused core tests and typecheck remained green.

**Validation Evidence (2026-06-12):**
- Passed: `npm run test:unit -- src/lib/modules/session-processing/core/service.spec.ts src/lib/modules/session-processing/core/status.service.spec.ts src/lib/modules/session-processing/core/transcript-outcome.spec.ts src/lib/modules/campaign-record/core/service.spec.ts src/lib/modules/campaign-record/core/transcript-material.service.spec.ts` with 5 files and 32 tests.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 9 unit test files, 73 tests passed; all-files coverage 88.95% statements, 78.62% branches, 85.24% functions, 88.91% lines.
- Integration in final validation: 10 integration test files, 54 tests passed.

**Implementation Review (2026-06-12):**
- Verdict: pass.
- Scope stayed inside framework-free core contracts and the fake/local Session Processing adapter compatibility needed by the provider SPI change.
- Core remained free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**` imports in core, UI imports, and route/browser code.
- Persistence, migrations, remote read exposure, and UI rendering remain correctly deferred to later US-006 tasks.
- Product-surface/browser review was not applicable because this task changed framework-free contracts only.

### US006-T002 - Persist Draft Transcript Materials

**Status:** Completed
**Linked User Story:** US-006
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Database implementation focus
**Additional Concerns:** persistence correctness, migration validation, redaction, fixture compatibility
**Context / Area:** `src/lib/server/modules/campaign-record/**`, shared Drizzle schema/migrations

**Goal:**
Persist Campaign Record-owned draft transcript materials with segment text and best-effort speaker label state.

**Scope:**
- Add or migrate Campaign Record-owned persistence for draft transcript segments and speaker label state.
- Preserve the existing session material contract while supporting structured transcript segments.
- Implement Drizzle mapper/repository behavior for storing and reading transcript drafts.
- Update fake/local Campaign Record material repositories and seeded fixtures to support named labels, placeholder labels, and no-label transcripts.
- Keep transcript content out of operational logs and denial records.
- Add compatibility handling for existing simple transcript content fixtures where needed.

**Non-goals:**
- Session Processing provider orchestration.
- Real provider output storage outside the Campaign Record material model.
- Search indexes, edit revisions, speaker mapping persistence, or publication snapshots.
- UI rendering.

**Dependencies:**
- `US006-T001`.
- Existing Campaign Record Drizzle schema and migration conventions.
- ADR-010 and ADR-011 persistence and import-boundary constraints.

**Implementation Notes:**
- Campaign Record remains the owner of product-accessible transcript drafts.
- Drizzle/PGlite imports stay in server infrastructure and integration tests.
- Persistence must retain ordered transcript segments deterministically.
- Do not log transcript text, speaker names, raw provider payloads, raw-audio storage keys, prompts, or private URLs in operational records.

**Validation:**
- Integration tests proving:
  - migration applies and creates or alters the required transcript storage shape;
  - transcript drafts with named labels persist and read back in order;
  - transcript drafts with placeholder labels persist and read back in order;
  - transcript drafts without reliable labels persist and read back as available transcript material;
  - legacy/simple seeded transcript material still maps safely during the transition;
  - denial/operational records do not contain transcript text or speaker labels.
- Run migration/integration tests and `npm run check:boundaries`.

**Definition of Done:**
- Campaign Record can durably store and read draft transcript materials with segment-level label state.
- Fake/local and Drizzle repositories satisfy the Campaign Record core material contracts.
- Sensitive transcript content is not written to operational logs.

**Risks / Assumptions:**
- Future transcript correction stories may add revisioning; this task should avoid over-modeling edit history before US-010.

**Implementation Result (2026-06-12):**
- Added Campaign Record-owned migration `0006_us006_draft_transcripts.sql` with `campaign_record_draft_transcripts` and `campaign_record_draft_transcript_segments`.
- Added Drizzle schema for draft transcript metadata and ordered transcript segments with constraints for nonblank content, nonnegative ordered offsets, and named/placeholder speaker label integrity.
- Extended `DrizzleCampaignSessionMaterialRepository` to implement `DraftTranscriptMaterialWriter`, upserting the draft transcript material row, transcript metadata, and replacement segment set transactionally.
- Extended Campaign Record persistence mapping so structured transcript rows read back with ordered segments, source raw-audio reference, best-effort/unavailable speaker-label state, and legacy content-only transcript rows remain readable.
- Extended `FakeCampaignSessionMaterialRepository` to satisfy the same writer contract without a database.
- Updated integration-test migration fixtures to use the current shared schema chain through US-006.

**Pragmatic Test-First Evidence (2026-06-12):**
- Red: `npm run test:integration -- src/lib/server/modules/us006-draft-transcript-persistence.integration.spec.ts` failed with 4 failing tests because the US-006 migration and draft transcript writer implementations did not exist.
- Green: the same focused command passed after adding the migration, schema, Drizzle/fake writer behavior, and mapper support.
- Regression fix: full integration initially failed in older PGlite fixtures that used the Campaign Record material repository without the new migration; updating their migration chains fixed the failures.

**Validation Evidence (2026-06-12):**
- Passed: `npm run test:integration -- src/lib/server/modules/us006-draft-transcript-persistence.integration.spec.ts` with 1 file and 4 tests.
- Passed: `npm run test:integration` with 11 files and 58 tests.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 9 unit test files, 73 tests passed; all-files coverage 88.95% statements, 78.62% branches, 85.24% functions, 88.91% lines.

**Implementation Review (2026-06-12):**
- Verdict: pass.
- Scope stayed in Campaign Record persistence infrastructure, migration/test fixtures, and fake persistence adapter behavior.
- Core, remote adapters, routes, and UI were not changed.
- Transcript text and speaker labels are stored as Campaign Record material content, not operational records; existing upload/access/processing operational records remain redacted.
- Legacy simple transcript materials remain readable for compatibility until all fixtures and UI paths move to structured segments.

### US006-T003 - Store Transcript Outcomes From Fake/Local Processing

**Status:** Completed
**Linked User Story:** US-006
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Backend integration focus
**Additional Concerns:** cross-context integration, local-first adapters, idempotency, no real providers
**Context / Area:** `src/lib/server/modules/session-processing/**`, `src/lib/server/modules/campaign-record/**`

**Goal:**
Wire fake/local Session Processing so a successful transcription step stores a draft transcript material in Campaign Record.

**Scope:**
- Make fake/local transcription produce deterministic transcript outcomes for named-label, placeholder-label, and no-label cases.
- Add a server-only adapter that maps Session Processing transcription outcomes into the Campaign Record transcript storage contract.
- Ensure accepted upload processing stores a draft transcript before or while campaign-log generation proceeds.
- Preserve US-005 status transitions so transcript storage can coexist with `generating_campaign_log`.
- Make duplicate fake/local processing attempts idempotent or safely overwrite according to the accepted Campaign Record draft material policy.
- Keep default CI and local development on fake/local adapters only.

**Non-goals:**
- Real Cloudflare Queues consumers.
- Real Voxtral/Mistral provider adapters or callback routes.
- Search, editing, speaker mapping, confidence display, or retry UI.
- Campaign-log content generation beyond existing fake/local progression.

**Dependencies:**
- `US006-T001`.
- `US006-T002`.
- US-004 and US-005 fake/local Session Processing wiring.

**Implementation Notes:**
- Concrete cross-context adapters and composition roots stay under `$lib/server/modules/**`.
- Session Processing should pass outcome data through an explicit port/API boundary; it should not import Campaign Record server repositories directly from core.
- Fake/local diagnostic records may include identifiers, step, and label-mode metadata, but must not include transcript text or speaker names.
- No real provider imports or network calls should be introduced.

**Validation:**
- Integration tests proving:
  - completing an accepted upload through fake/local processing stores a draft transcript;
  - named labels, placeholder labels, and no reliable labels are all storable outcomes;
  - a transcript can be visible while processing status is still `generating_campaign_log`;
  - duplicate processing does not create contradictory draft transcript state;
  - diagnostics and operational records do not contain transcript text or speaker labels;
  - no real provider adapters are called by default.
- Run focused fake/local wiring integration tests and `npm run check:boundaries`.

**Definition of Done:**
- Fake/local processing creates durable Campaign Record draft transcript materials from successful transcription outcomes.
- US-005 processing status behavior remains intact.
- No real provider dependency is required for US-006 acceptance validation.

**Risks / Assumptions:**
- Real provider callback and chunk reconstruction details remain future implementation work behind the same core-owned outcome contract.

**Implementation Result (2026-06-12):**
- Extended fake/local Session Processing so the transcription provider can produce deterministic transcript outcomes for named-label, placeholder-label, and no-label cases.
- Added optional fake/local runtime wiring for a Campaign Record `DraftTranscriptMaterialWriter`; successful transcription outcomes are normalized through the Campaign Record draft transcript material factory and saved before campaign-log generation proceeds.
- Updated the default fake Campaign Record runtime to pass its material repository into fake/local Session Processing, so local accepted-upload flows retain the generated draft transcript material.
- Kept the cross-context mapping in server-only fake/local infrastructure and avoided Campaign Record server repository imports from Session Processing core.
- Preserved redacted fake/local diagnostics: diagnostic records carry identifiers and request metadata, not transcript text or speaker names.

**Pragmatic Test-First Evidence (2026-06-12):**
- Red: `npm run test:integration -- src/lib/server/modules/us006-processing-outcome-wiring.integration.spec.ts` failed because completing an accepted upload through fake/local processing left the session materials empty instead of storing a draft transcript.
- Green: the same focused command passed after wiring the fake/local processing start port to save the transcription outcome through the Campaign Record draft transcript writer.
- Review follow-up: implementation review found the first green path only proved placeholder labels; named-label, no-label, duplicate-processing, and upload-operational-record redaction checks were added as validation coverage, not claimed as initial TDD evidence.

**Validation Evidence (2026-06-12):**
- Passed: `npm run test:integration -- src/lib/server/modules/us006-processing-outcome-wiring.integration.spec.ts` with 1 file and 4 tests covering named-label, placeholder-label, no-label, generating-campaign-log coexistence, diagnostics/upload-operational redaction, and duplicate-safe overwrite behavior.
- Passed: `npm run test:integration -- src/lib/server/modules/us004-processing-wiring.integration.spec.ts src/lib/server/modules/us005-processing-wiring.integration.spec.ts src/lib/server/modules/us006-processing-outcome-wiring.integration.spec.ts` with 3 files and 11 tests.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 9 unit test files, 73 tests passed; all-files coverage 88.95% statements, 78.62% branches, 85.24% functions, 88.91% lines.
- Integration in final validation: 12 integration test files, 62 tests passed.

**Implementation Review (2026-06-12):**
- Verdict: pass.
- Scope stayed within fake/local server processing composition, Campaign Record fake composition, and a focused PGlite integration spec.
- Core modules, UI, route drivers, real provider adapters, queues, callbacks, and production provider configuration were not changed.
- Transcript text and speaker labels are stored only as Campaign Record draft transcript material content; fake diagnostics and upload operational records remain redacted.
- US-004 vocabulary-context wiring and US-005 processing-status wiring remained compatible.

### US006-T004 - Expose Draft Transcript Through Campaign Record Reads

**Status:** Completed
**Linked User Story:** US-006
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Backend integration focus
**Additional Concerns:** access control, remote contract mapping, privacy, compatibility
**Context / Area:** `src/lib/modules/campaign-record/**`, `src/lib/modules/campaign-record/adapters/drivers/remote/**`

**Goal:**
Expose UI-safe draft transcript materials through existing member-gated Campaign Record reads.

**Scope:**
- Extend Campaign Record session material views to return structured transcript segments and speaker label state.
- Extend remote driver result types and mapping for draft transcript materials.
- Preserve member-only access for session detail and material reads.
- Ensure non-member direct links, visible-session lists, and denied remote responses do not expose transcript text or speaker labels.
- Keep route-facing remote responses UI-safe and provider-agnostic.
- Preserve existing raw audio, campaign log, published record, upload, and processing-status response behavior.

**Non-goals:**
- Creating new public transcript URLs or unauthenticated access paths.
- Transcript search, editing, speaker mapping, or publication snapshots.
- UI rendering beyond response shapes consumed by later UI work.

**Dependencies:**
- `US006-T001`.
- `US006-T002`.
- `US006-T003`.

**Implementation Notes:**
- Remote functions remain driver adapters outside `$lib/server`.
- Core views and remote DTOs must not expose storage keys, provider payloads, prompts, raw audio content, or unauthenticated URLs.
- The existing simple transcript text path can be retained only as a compatibility field if needed by tests during the transition; new UI should consume segment data.

**Validation:**
- Core and remote-driver tests proving:
  - invited table members receive structured draft transcript segments with named labels;
  - placeholder labels are retained;
  - no reliable labels still produce an available transcript material;
  - non-members cannot receive transcript content or speaker labels through direct session reads;
  - session lists do not leak transcript content or speaker labels;
  - existing US-001 through US-005 read behavior remains compatible.
- Run focused Campaign Record core/remote integration tests and `npm run check:boundaries`.

**Definition of Done:**
- Member-gated Campaign Record reads expose draft transcript material needed by the UI.
- Denied paths leak no transcript text, speaker labels, provider payloads, or private references.
- Existing session material behavior remains compatible.

**Risks / Assumptions:**
- Later search/edit stories may add dedicated transcript routes or commands; US-006 should keep reads simple.

**Implementation Result (2026-06-12):**
- Extended Campaign Record session material views to expose structured draft transcript fields: source raw-audio reference id, speaker-label state, and ordered transcript segments with optional named or placeholder speaker labels.
- Replaced broad transcript object spreading in the Campaign Record service with an explicit UI-safe draft transcript view mapper.
- Extended the SvelteKit remote driver DTO and mapper to return structured draft transcript fields to member-authorized session detail reads.
- Kept visible session list responses free of transcript text and speaker labels.
- Updated fake/local Campaign Record seeded material fixtures to use structured transcript material so local and remote read paths exercise the US-006 contract.

**TDD Evidence (2026-06-12):**
- Red: `npm run test:unit -- src/lib/modules/campaign-record/core/service.spec.ts` failed 1 test because member session reads returned only content/language/update metadata, not structured transcript source, speaker-label state, or segments.
- Red: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` failed 1 test for the same missing structured transcript fields at the remote driver boundary.
- Green: the same focused unit and remote integration commands passed after adding explicit core/remote transcript view types and mappers plus structured fake fixtures.

**Validation Evidence (2026-06-12):**
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/service.spec.ts` with 1 file and 16 tests.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` with 1 file and 7 tests.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 9 unit test files, 73 tests passed; all-files coverage 89.24% statements, 77.48% branches, 85.40% functions, 89.18% lines.
- Integration in final validation: 12 integration test files, 62 tests passed.

**Implementation Review (2026-06-12):**
- Verdict: pass.
- Scope stayed inside Campaign Record core views/service mapping, remote-driver DTO mapping, fake fixtures, and focused tests.
- Member session detail reads expose structured transcript content only after existing session and material authorization checks.
- Non-member direct reads still map to typed denial, and visible-session list responses do not include transcript text or speaker labels.
- UI rendering, transcript editing/search, speaker mapping controls, provider callbacks, and publication snapshot behavior remain correctly deferred.

### US006-T005 - Build Member-Facing Draft Transcript UI

**Status:** Completed
**Linked User Story:** US-006
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** sveltekit, shadcn-svelte
**Additional Concerns:** product-surface quality, accessibility, responsive behavior, denied states
**Context / Area:** `src/lib/components/campaign-record/**`, `src/routes/**`

**Goal:**
Render draft transcript supporting material in the session workspace for invited table members.

**Scope:**
- Render a draft transcript section using the US-006 story design.
- Show segment text in order with named speaker labels when available.
- Show placeholder labels such as `Speaker 1` as valid best-effort output.
- Show unlabeled transcript segments without broken empty label columns when reliable labels are unavailable.
- Make transcript availability clear while campaign-log generation may still continue.
- Add empty/not-yet-available and failed-transcription states without speculative transcript content.
- Preserve non-member unavailable behavior without transcript snippets or speaker labels.
- Ensure mobile layout stacks transcript summary and segments without horizontal scrolling or overlap.

**Non-goals:**
- Transcript search.
- Transcript editing.
- Speaker label mapping or rename controls.
- Confidence meters, provider details, or chunk diagnostics.
- Publication controls.

**Dependencies:**
- `US006-T004`.
- [US-006 Design](DESIGN.md).
- Existing US-005 session workspace and processing-status UI.

**Implementation Notes:**
- Use Svelte 5 runes and existing app-owned component patterns.
- Use shadcn-svelte primitives only through app component boundaries; do not import UI primitives into core or server infrastructure.
- Do not use nested cards for the transcript body; keep the transcript readable as supporting material.
- Avoid fixed-width transcript tables on mobile.
- Keep display copy aligned with design language: `Draft transcript`, `best-effort`, and supporting material.

**Validation:**
- Component tests covering:
  - named speaker labels;
  - placeholder speaker labels;
  - no reliable labels;
  - not-yet-available/transcribing state;
  - failed transcription state;
  - transcript visible while processing status is `generating_campaign_log`.
- Playwright/browser validation proving:
  - a member can open a session and read a draft transcript;
  - mobile has no horizontal scrolling or overlap in transcript content;
  - non-member direct links do not expose transcript text or speaker labels.
- Run `npm run test:component`, focused E2E tests, and `npm run validate:browser`.

**Definition of Done:**
- The session workspace renders US-006 draft transcript states accessibly on desktop and mobile.
- Members can inspect produced transcript text and label state.
- Denied, loading, transcribing, failed, ready, named-label, placeholder-label, and no-label states are validated.

**Risks / Assumptions:**
- Long transcript virtualization is not required for US-006; if browser validation shows performance or layout problems, scope a later UI performance task rather than adding search/edit controls here.

**Implementation Result (2026-06-12):**
- Added an app-owned `SessionDraftTranscript` Svelte 5 component that renders draft transcript summary, label-state copy, segment text, named or placeholder speaker labels, no-label transcript layout, pending/transcribing state, failed-transcription state, and campaign-log-generation coexistence copy.
- Moved draft transcript rendering into the wider session material column so long transcript segments read as supporting material instead of a narrow sidebar item.
- Kept upload/raw-audio controls in the secondary column and reused existing shadcn-svelte card/badge primitives through app-owned components.
- Added browser coverage for visible transcript text, best-effort speaker label copy, placeholder speaker label visibility, mobile no-horizontal-overflow behavior, and non-member transcript/speaker-label concealment.
- Tightened one existing vocabulary-hints E2E heading locator to avoid a strict-mode ambiguity with the empty-state heading.

**TDD Applicability (2026-06-12):**
- Strict TDD was not claimed for this visual/presentation task. Component and browser tests were used as validation for visible states, accessibility-facing text, responsive behavior, and denied-path leakage after the presentation component was introduced.

**Validation Evidence (2026-06-12):**
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-draft-transcript.svelte.spec.ts` with 1 file and 6 tests.
- Passed: `npm run test:component` with 2 files and 13 tests.
- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts` with 13 tests.
- Failed then fixed: `npm run validate:browser` initially failed because an existing `Vocabulary hints` E2E heading locator also matched `No vocabulary hints yet`; using `exact: true` fixed the selector.
- Passed: `npm run validate:browser`, including component tests and all 13 Playwright E2E tests.
- Passed: local Playwright smoke check against `http://127.0.0.1:56000/campaigns/campaign-m001/sessions/session-001`, proving the draft transcript and `Speaker 1` are visible on mobile and `documentElement.scrollWidth <= clientWidth`.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Coverage in final validation: 9 unit test files, 73 tests passed; all-files coverage 89.24% statements, 77.48% branches, 85.40% functions, 89.18% lines.
- Integration in final validation: 12 integration test files, 62 tests passed.

**Implementation Review (2026-06-12):**
- Verdict: pass.
- Scope stayed inside app-owned Campaign Record presentation components and Playwright/component tests.
- Route files remain composition-only, and no shadcn-svelte/UI imports leaked into core, persistence, provider, or server-only modules.
- The transcript UI renders named labels, placeholder labels, unavailable labels, pending, failed, ready, and generating-campaign-log coexistence states without adding search, editing, speaker mapping, confidence, publication, or provider-detail controls.
- Non-member direct and listing paths remain covered for transcript text and speaker-label concealment.

### US006-T006 - Add US-006 Acceptance, Security, And Validation Evidence

**Status:** Completed
**Linked User Story:** US-006
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Validation and security evidence
**Additional Concerns:** lifecycle docs, redaction, no-real-provider validation, review, handoff
**Context / Area:** `docs/work/M001-US-006/**`, `docs/product/milestones/M001/**`, validation scripts and evidence

**Goal:**
Complete US-006 with fresh acceptance, security, boundary, product-surface, and lifecycle evidence.

**Scope:**
- Run focused validation for the full US-006 path from accepted upload/fake transcription outcome through member-visible transcript.
- Prove named speaker labels, placeholder speaker labels, and no reliable labels satisfy acceptance criteria.
- Prove non-member and unauthenticated paths do not expose transcript text or speaker labels.
- Run no-real-provider scans for default fake/local behavior.
- Run import-boundary, coverage, integration, browser, build, and full validation commands required by changed surfaces.
- Record TDD/pragmatic test-first evidence from prior tasks.
- Run implementation and product-surface review for completed work.
- Update `TASKS.md`, the US-006 User Story status, `M001.md`, and `docs/STATE.md` with final status and next action.
- Use `handoff-writer` after accepted validation and review evidence changes.

**Non-goals:**
- Implementing new production behavior.
- Adding real provider credentials, live provider tests, or production deployment changes.
- Implementing US-007 campaign-log draft generation, search, editing, speaker mapping, retry, or publication behavior.

**Dependencies:**
- `US006-T005`.

**Implementation Notes:**
- This task is evidence and lifecycle completion work; TDD is not applicable unless a defect is found that requires behavior changes.
- If any acceptance path fails, route back to the owning implementation task instead of marking US-006 complete.
- Keep validation evidence concise but concrete enough for a future session to trust the result.

**Validation:**
- Focused unit/application tests for transcript contracts and material views.
- Focused migration/repository integration tests.
- Focused fake/local processing integration tests.
- Focused remote-driver/access tests.
- Component tests and Playwright US-006 E2E tests.
- `npm run validate`.
- `npm run validate:browser`.
- No-real-provider scan across Session Processing and Campaign Record server/runtime areas.
- Product-surface screenshot or browser evidence for desktop and mobile transcript rendering.

**Definition of Done:**
- All US-006 acceptance criteria are validated with fresh evidence.
- Security/redaction and no-real-provider expectations are validated.
- Implementation and product-surface reviews pass or have accepted follow-up routing.
- Lifecycle docs identify the next story/workflow.

**Risks / Assumptions:**
- US-006 can complete with fake/local deterministic transcription outcomes; real Voxtral adapter validation remains gated and out of default CI until provider work is explicitly scoped.

**TDD Applicability (2026-06-12):**
- Not applicable. This task aggregated final validation/security evidence, review, and lifecycle documentation after the US-006 implementation tasks were complete; no new production behavior was added.

**Validation Evidence (2026-06-12):**
- Passed: `npm run test:unit -- src/lib/modules/session-processing/core/transcript-outcome.spec.ts src/lib/modules/campaign-record/core/transcript-material.service.spec.ts src/lib/modules/campaign-record/core/service.spec.ts` with 3 files and 22 tests.
- Passed: `npm run test:integration -- src/lib/server/modules/us006-draft-transcript-persistence.integration.spec.ts src/lib/server/modules/us006-processing-outcome-wiring.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` with 3 files and 15 tests.
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-draft-transcript.svelte.spec.ts` with 1 file and 6 tests.
- Passed: no-real-provider scan `rg -n "Mistral|Voxtral|Google Speech|@mistralai|@google|fetch\\(|XMLHttpRequest|axios|ky\\(" src/lib/modules/session-processing src/lib/server/modules/session-processing src/lib/server/modules/campaign-record src/lib/modules/campaign-record/adapters/drivers/remote src/lib/components/campaign-record src/routes` returned no matches.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Passed: `npm run validate:browser`, including 2 component test files with 13 tests and 13 Playwright E2E tests.
- Passed: focused local Playwright mobile smoke against `http://127.0.0.1:56000/campaigns/campaign-m001/sessions/session-001`, proving the draft transcript and `Speaker 1` are visible at 390px width and `documentElement.scrollWidth <= clientWidth`.
- Coverage in final validation: 9 unit test files, 73 tests passed; all-files coverage 89.24% statements, 77.48% branches, 85.40% functions, 89.18% lines.
- Integration in final validation: 12 integration test files, 62 tests passed.

**Acceptance / Security Evidence (2026-06-12):**
- `AC1` is covered by Session Processing transcript outcome contracts, Campaign Record draft transcript storage contracts, Drizzle/fake persistence, fake/local processing outcome wiring, member-gated reads, and member-facing transcript rendering.
- `AC2` is covered by named-label and placeholder-label tests in core, persistence, fake/local processing wiring, remote mapping, component rendering, E2E/member route coverage, and the focused mobile smoke check for `Speaker 1`.
- `AC3` is covered by no-label outcome tests in Session Processing and Campaign Record core, persistence, fake/local processing wiring, and the transcript UI state that renders available transcript content without broken speaker-label columns.
- Non-member direct links and campaign listings do not expose transcript text or speaker labels; Campaign Record core tests, remote-driver tests, and Playwright coverage validate the denial/list concealment paths.
- Remote responses and UI surfaces expose only UI-safe transcript fields: segment text, optional named or placeholder labels, label-state copy, language/update metadata, and source raw-audio reference id. They do not expose storage keys, provider payloads, prompts, unauthenticated URLs, raw audio content, provider credentials, or operational records.
- Fake/local diagnostics and upload/processing operational records remain redacted and do not include transcript text or speaker labels.
- Default validation remains fake/local only; real Voxtral/Mistral provider validation stays gated and out of scope for US-006.

**Final Review (2026-06-12):**
- Verdict: pass.
- US-006 acceptance criteria have automated evidence across framework-free core contracts, Campaign Record persistence, fake/local processing wiring, remote-driver access mapping, app-owned UI components, and browser journeys.
- Boundary checks passed; Session Processing core, Campaign Record core, server infrastructure, remote drivers, and UI components remain in their expected layers.
- Product-surface evidence covers desktop E2E member visibility, mobile transcript rendering without horizontal overflow, named/placeholder/unavailable speaker-label states, transcribing/failed states, and campaign-log-generation coexistence copy.
- No real provider, queue, PostHog, or external fetch path was introduced by default validation.
- Local dev server remains intentionally running at `http://localhost:56000/` for preview.

## Critical Path

1. `US006-T001` defined transcript outcome and material contracts for ordered segments and best-effort speaker labels.
2. `US006-T002` persisted Campaign Record-owned draft transcript materials.
3. `US006-T003` wired fake/local processing to store transcript outcomes without real providers.
4. `US006-T004` exposed structured draft transcript materials through member-gated Campaign Record reads.
5. `US006-T005` rendered the member-facing draft transcript surface.
6. `US006-T006` consolidated acceptance, security, product-surface, validation, review, and lifecycle evidence.

## Deferred Work

- Real Voxtral callback, provider-result chunk reconstruction, queue worker delivery, and provider-gated validation.
- Draft campaign-log generation from the transcript, owned by `US-007`.
- Transcript search, transcript correction, speaker mapping, retry controls, publication snapshots, and official record versioning.

## Open Questions / Risks

- None blocking for moving to `US-007`.
- Assumption: deterministic fake/local transcript outcomes remain sufficient for US-006 default validation until real provider adapter work is explicitly scoped.
