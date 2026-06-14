# Tasks - US-016 Start a Correction Draft From the Latest Published Record

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-016 - Start a Correction Draft From the Latest Published Record](../../product/milestones/M001/user-stories/US-016-start-a-correction-draft-from-the-latest-published-record.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design: [US-016 Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-006](../../decisions/ADR-006-use-optimistic-concurrency-for-campaign-log-draft-saves.md), [ADR-007](../../decisions/ADR-007-snapshot-campaign-log-and-transcript-on-publication.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-017](../../decisions/ADR-017-adopt-shadcn-svelte-ui-foundation.md)

## Acceptance Criteria Map

- `AC1`: Given the latest published session record contains a mistake, when an invited table member starts a correction, then an editable draft is created from the latest published version.
- `AC2`: Given a correction draft is created, when an invited table member views the existing published version, then the published version remains unchanged.
- `AC3`: Given older published versions exist, when a correction draft is created from the latest version, then older published versions remain available.

## Review Status

- Task breakdown drafted on 2026-06-14.
- Task breakdown reviewed on 2026-06-14.
- Task breakdown verdict: pass.
- `US016-T001` implementation reviewed on 2026-06-14.
- `US016-T001` implementation verdict: pass.
- `US016-T002` implementation reviewed on 2026-06-14.
- `US016-T002` implementation verdict: pass.
- `US016-T003` implementation reviewed on 2026-06-14.
- `US016-T003` implementation verdict: pass.
- `US016-T004` implementation and product-surface review completed on 2026-06-14.
- `US016-T004` implementation verdict: pass after one source-conflict UI follow-up was fixed.
- `US016-T005` final acceptance/security/validation review completed on 2026-06-14.
- `US016-T005` final review verdict: pass.
- Recommended next step: create story design for `US-017 - Publish a Corrected Version and Preserve History`.

## Task Overview

| ID | Task | Primary Skill / Focus | Status | Depends On | Validation |
|---|---|---|---|---|---|
| US016-T001 | Define Campaign Record correction-draft contracts | tdd | Completed | US-015, DESIGN | Campaign Record core tests |
| US016-T002 | Persist correction drafts and source-version metadata | Database implementation focus | Completed | US016-T001 | Drizzle/fake repository, migration, and immutability integration tests |
| US016-T003 | Expose correction draft reads and start command through SvelteKit remote drivers | sveltekit | Completed | US016-T001, US016-T002 | Remote-driver and access-control integration tests |
| US016-T004 | Build member-facing correction draft start and editing UI | svelte-5 | Completed | US016-T003, DESIGN | Component and browser validation |
| US016-T005 | Add US-016 acceptance, security, and validation evidence | Validation and security evidence | Completed | US016-T004 | Focused acceptance, boundary, coverage, integration, browser, build, and scan gates |

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

Each implementation Task should finish with implementation review, task/state documentation updates, a commit, and cleanup of any required local runtime before advancing `docs/STATE.md` to the next Task.

## Release-Readiness Review

- US-016 remains independently valid with seeded published versions, seeded memberships, seeded correction draft state, and fake/local adapters.
- Correction draft creation is Campaign Record behavior and does not require real provider calls.
- The M001 real Voxtral/Mistral provider-readiness gap remains tracked in `docs/STATE.md` and is not closed by this Task set.

## Task Breakdown Review (2026-06-14)

**Verdict:** Pass.

**Scope reviewed:** US-016 acceptance-criteria traceability, reviewed story design, ADR-007 publication/correction snapshot boundaries, ADR-006/US-014 draft-save posture, Campaign Record ownership, Membership and Access authorization, UI confirmation and active correction-draft states, validation expectations, privacy/redaction posture, and release-readiness separation.

**Findings:** No blocking findings.

**Traceability:**

- `AC1` is covered by correction draft core contracts in `US016-T001`, durable copy/source metadata persistence in `US016-T002`, remote start exposure in `US016-T003`, member-facing confirmation/editor UI in `US016-T004`, and final acceptance validation in `US016-T005`.
- `AC2` is covered by service and persistence invariants that start correction drafts from published snapshots without mutating published rows, UI/browser validation that the latest official record remains visible and unchanged, and final evidence in `US016-T005`.
- `AC3` is covered by persistence validation that older published versions remain queryable/unchanged, UI version-history orientation in `US016-T004`, and final acceptance evidence in `US016-T005`.

**Boundary review:**

- Campaign Record owns correction draft readiness, start/resume behavior, source official version metadata, active correction draft state, and draft revision storage.
- Membership and Access remains the authorization source before exposing or mutating published content, correction draft content, source metadata, or transcript context.
- Session Processing is not changed by US-016; correction drafts copy already-published Campaign Record snapshots.
- ADR-007 is binding: correction drafts start from the latest published campaign-log snapshot, keep supporting transcript snapshot/reference context, exclude raw audio, and never mutate older published versions.
- ADR-006/US-014 remain binding after the correction draft exists: save commands still need base revision identity and stale-save rejection must preserve local unsaved text.
- Publishing corrected versions, compare/restore, start-from-old-version, branch/merge, comments/suggestions, deletion of published versions, public sharing, admin/provider diagnostics, and real-time collaboration remain out of scope.

**Validation review:**

- TDD is required for `US016-T001` because it changes framework-free Campaign Record application behavior, authorization, duplicate-start/source-version policy, and UI-safe result contracts.
- Persistence and fake/local parity validation is represented in `US016-T002`, including source latest-version validation, duplicate active correction draft behavior, immutable published rows, raw-audio exclusion, and copied published snapshot content.
- Access-controlled remote query/command validation is represented in `US016-T003`.
- Product-surface, accessibility, mobile, pending, success, active/resume, source-changed, unavailable, denied-state, and no-compare/no-publish-corrected validation is represented in `US016-T004`.
- Acceptance, no-real-provider, redaction, coverage, integration, browser, build, review, handoff, and lifecycle evidence is represented in `US016-T005`.

**Release-readiness review:**

- US-016 remains independently valid with seeded published versions, seeded memberships, seeded correction draft state, and fake/local adapters.
- The M001 real Voxtral/Mistral provider-readiness gap remains tracked in `docs/STATE.md` and is not closed by this task set.

**Residual risks / assumptions:**

- The implementation may reuse draft revision content for correction drafts, but source official version metadata must remain explicit and persisted so the UI cannot confuse ordinary draft work with correction draft work.
- If implementation discovers that active correction drafts require branch/merge semantics, pause and route to `product-direction` or `architecture-direction`; US-016 design explicitly excludes branch/merge UX.

## Tasks

### US016-T001 - Define Campaign Record Correction-Draft Contracts

**Status:** Completed
**Linked User Story:** US-016
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** tdd
**Additional Concerns:** authorization, published-version immutability, source-version confirmation, duplicate-start idempotency, privacy, redaction
**Context / Area:** `src/lib/modules/campaign-record/core/**`
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; US-016 starts Campaign Record correction draft work from stored published records and does not call real providers.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and cost-capped real-provider validation remain unproven.

**Goal:**
Add framework-free Campaign Record service contracts for reading correction-draft start state and starting or resuming an editable correction draft from the latest published session record.

**Scope:**

- Add core-owned correction draft query, command, result, view, domain, and repository SPI contracts.
- Model a correction draft as Campaign Record-owned draft work copied from a published campaign-log snapshot, with explicit source official version metadata.
- Expose service API operations needed by the UI to read correction-start readiness and confirm start from the latest official version.
- Authorize correction draft reads and starts for invited table members through Membership and Access before loading published content, correction draft content, source-version metadata, or transcript context.
- Require the start command to name the latest official record or version shown in confirmation so a newer official version returns a source-changed refresh/reconfirm result instead of starting from stale context.
- Copy from the latest published campaign-log snapshot only; do not use the current mutable draft campaign log, client-submitted campaign-log content, raw audio, provider payloads, or prompt content.
- Return or resume an existing active correction draft instead of creating duplicate active correction drafts for the same session/source version.
- Return UI-safe ready, active, started, source-version-changed, no-official-record, source-snapshot-unavailable, invalid-input, access-denied, and not-found outcomes.
- Include source official version number, source published record ID, source published timestamp, supporting transcript snapshot/reference ID, correction draft revision metadata, and draft/not-official state in authorized success views.
- Preserve existing latest official record views and published-version immutability at the service boundary.
- Keep correction draft start separate from publishing a corrected version, compare/restore, branch/merge, comments, suggestions, deletion of published versions, public sharing, provider diagnostics, admin controls, or real-time collaboration.
- Keep campaign-log content, transcript content, provider payloads, prompts, raw-audio storage keys, private URLs, source-version metadata, and correction draft content out of denied/error/operational results.

**Non-goals:**

- Drizzle schema/migration implementation.
- Remote-function transport.
- Member-facing UI.
- Publishing the corrected version, version compare/restore, starting from older versions, or mutating published versions.
- Session Processing, provider adapters, real Voxtral/Mistral calls, queue workers, or cost records.

**Dependencies:**

- Completed US-015 publication contracts and persisted published snapshot behavior.
- Existing US-013/US-014 draft revision save and stale-save behavior.
- US-016 story design.
- ADR-007 publication snapshot boundaries.
- Existing Campaign Record access-gated reads and Membership and Access policy.

**Implementation Notes:**

- Prefer a Campaign Record-owned correction draft repository SPI that can read start readiness, create an active correction draft from a published snapshot, and return the active correction draft with source metadata.
- The technical representation can reuse campaign-log draft revision content for editing, but source official version metadata must remain explicit so later saves and UI states can preserve the correction draft origin.
- Treat the source published record ID or latest version number as confirmation context, not as a content payload.
- If correction draft observability is added at the core boundary, log identifiers, source official version, actor, timestamp, and failure class only, not content.

**Validation:**

- TDD core/application tests for:
  - invited member reads correction-start readiness for the latest official version and no active correction draft;
  - invited member starts a correction draft after confirming the latest official version;
  - correction draft content is copied from the latest published campaign-log snapshot, not from the current mutable draft campaign log or client input;
  - success includes correction draft revision metadata, source official version metadata, and supporting transcript snapshot/reference context;
  - latest official record and older published versions remain unchanged after correction draft start;
  - existing active correction draft is resumed or returned without creating a duplicate;
  - newer official version before confirmation returns source-version-changed without creating a correction draft;
  - no official record and incomplete published snapshot/reference state return UI-safe unavailable results;
  - non-member/unauthenticated correction readiness and start denial do not load or reveal published content, correction draft content, source-version metadata, transcript content, or controls;
  - invalid source confirmation returns invalid-input without creating a correction draft.
- Run focused Campaign Record core tests and `npm run test:coverage` after framework-free core changes.

**Definition of Done:**

- Campaign Record exposes framework-free correction-start readiness and start/resume command contracts through its service API.
- Correction draft creation can only copy from the confirmed latest published campaign-log snapshot and retains source official version metadata.
- Core results are UI-safe and protect denied/not-found/unavailable/source-changed paths.
- Core remains free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser APIs.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- Reusing draft revision editing for correction drafts is acceptable only if source official version metadata remains visible and persisted.
- If correction drafts need a separate architectural lane beyond Campaign Record-owned draft state, pause and route to `architecture-direction` before inventing a parallel workflow.

**Implementation Notes (2026-06-14):**

- Added framework-free Campaign Record correction draft readiness and start/resume operations to the service API.
- Added core-owned correction draft command, query, result, view, domain, and repository SPI contracts.
- Modeled correction drafts as Campaign Record-owned draft work copied from a published session record version, with source official version metadata, supporting transcript snapshot/reference ID, and a `correction_started` draft revision origin.
- Correction draft readiness authorizes `published_session_record` access before loading official/correction metadata and returns ready-to-start, active, no-official, source-snapshot-unavailable, not-found, or denied outcomes.
- Correction draft start validates the source published record ID before repository calls, authorizes access before private lookups, attributes starts to the authenticated actor, generates the correction draft revision ID through the core ID port, and delegates source-version/duplicate handling to the correction draft repository SPI.
- Source-version-changed results return only latest official summary metadata, not campaign-log body content or copied correction draft content.
- Existing remote-driver test doubles were extended with throwing correction-draft stubs to satisfy the expanded `CampaignRecordServiceApi`; no US-016 remote transport behavior was implemented in this Task.
- The remote campaign-log draft revision metadata transport type now accepts `correction_started` as a draft revision origin for future UI/remote work.

**TDD / Validation Evidence (2026-06-14):**

- Red: `npm run test:unit -- src/lib/modules/campaign-record/core/session-record-correction-draft.service.spec.ts` failed 10 tests because `readSessionCorrectionDraftReadiness` and `startSessionCorrectionDraft` did not exist on the service API.
- Green: `npm run test:unit -- src/lib/modules/campaign-record/core/session-record-correction-draft.service.spec.ts` passed 1 file / 10 tests after adding core contracts and service orchestration.
- Refactor/tightening: focused rerun initially left one failing source-version-changed assertion because the result exposed latest official body content; the mapper was tightened to return summary metadata only, then the focused test passed.
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core` passed 12 files / 104 tests.
- Passed: `npm run check` reported 0 Svelte diagnostics.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-processing.integration.spec.ts` passed 2 files / 41 tests.
- Passed: `npm run check:boundaries` reported no dependency violations across 168 modules / 142 dependencies.
- Passed: `npm run test:coverage` passed 18 files / 140 tests with 87.87% statements, 78.74% branches, 86.25% functions, and 87.81% lines.
- Passed: `npm run lint` after formatting `src/lib/modules/campaign-record/core/service.ts` and `src/lib/modules/campaign-record/core/session-record-correction-draft.service.spec.ts`.
- Passed: `npm run validate` passed check, lint, import boundaries, skill validation, unit coverage, 21 integration files / 149 tests, and build.
- Passed: `git diff --check`.
- Passed: changed-code provider/privacy scan over `git diff -- src` found no `voxtral`, `mistral`, API key/secret, raw-audio storage key, private URL, provider payload, or prompt markers.

**Implementation Review (2026-06-14):**

- Verdict: pass.
- Scope matched `US016-T001`: framework-free Campaign Record correction draft contracts and service orchestration only; no Drizzle schema, persistence implementation, remote query/command behavior, member-facing UI, corrected-version publication, compare/restore, branch/merge, deletion, public sharing, provider diagnostics, queue, or real provider behavior was added.
- Hexagonal boundary passed: Campaign Record core remains free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser APIs.
- Authorization posture passed: readiness/start authorize `published_session_record` access before loading private official/correction material, and denied paths do not call the correction draft repository.
- Privacy posture passed: source-version-changed results expose only safe latest official summary metadata; denied, invalid, unavailable, and not-found paths do not expose campaign-log body, correction draft content, transcript content, provider payloads, prompts, raw-audio storage keys, or private URLs.
- T001 does not close correction draft persistence; `US016-T002` remains responsible for durable correction draft/source-version metadata, duplicate-start idempotency, immutable published rows, and fake/local plus Drizzle parity.
- T001 does not close the M001 real Voxtral/Mistral release-readiness gap.

### US016-T002 - Persist Correction Drafts And Source-Version Metadata

**Status:** Completed
**Linked User Story:** US-016
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Database implementation focus
**Relevant Installed Skills:** tdd
**Additional Concerns:** migration safety, transactionality, immutable published snapshots, fake/local parity, duplicate-start idempotency, redaction
**Context / Area:** `src/lib/server/modules/campaign-record/**`, relevant Drizzle schema/migrations, fake repositories, mapper tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; persistence proves correction draft storage over local/fake and Drizzle/PGlite paths, not real AI provider readiness.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral processing path remains unproven and tracked as a release-readiness gap.

**Goal:**
Persist active correction draft state and source official version metadata while copying editable draft content from immutable published campaign-log snapshots.

**Scope:**

- Add or extend Campaign Record-owned Drizzle/Postgres tables for active correction drafts, source published record/version metadata, supporting transcript snapshot/reference context, and the active correction draft revision linkage.
- Store correction draft campaign-log content using the existing structured draft revision shape where practical, while preserving explicit source official version metadata.
- Add repository implementation for the correction draft SPIs from `US016-T001`.
- Transactionally validate that the confirmed source is still the latest official version before creating the correction draft.
- Transactionally create at most one active correction draft for a session/source version, returning the existing active draft on duplicate starts.
- Ensure correction draft creation does not mutate `campaign_record_published_session_records` or published section/item snapshot rows.
- Ensure older published versions remain queryable and unchanged after correction draft creation and later correction draft saves.
- Ensure raw-audio references remain session-level materials and are not copied into correction draft or published-version rows.
- Extend fake/local repositories with the same behavior for component/browser validation.
- Add mapper and migration fixture updates as needed.

**Non-goals:**

- Remote-function transport.
- Member-facing UI.
- Publishing corrected versions.
- Compare/restore, branching, merge, deletion, comments, suggestions, public sharing, provider diagnostics, or real provider calls.

**Dependencies:**

- `US016-T001`.
- Existing US-013 draft revision persistence and latest pointer behavior.
- Existing US-015 published version and snapshot persistence.
- ADR-007.

**Implementation Notes:**

- Prefer one transaction for source latest-version validation, duplicate active correction draft detection, correction draft record insert, copied draft revision insert, latest pointer/update, and source metadata persistence.
- If the current published version reader returns only summary fields, add repository internals that read the structured published campaign-log snapshot rows needed to seed the correction draft.
- Keep compatibility with existing latest saved draft and latest official reads.
- Keep test fixture text out of operational logs and diagnostics.

**Validation:**

- Drizzle/PGlite integration tests for:
  - migration applies cleanly and owns explicit Campaign Record tables/constraints;
  - starting correction from latest official creates an active correction draft and copied draft revision;
  - copied correction draft content matches the published snapshot, not later mutable draft content;
  - source official record ID/version, published timestamp, actor where available, and supporting transcript snapshot/reference are persisted;
  - duplicate start returns or preserves one active correction draft and does not append duplicate revisions;
  - source latest-version change rejects stale confirmation without creating rows;
  - no official record and incomplete snapshot/reference return unavailable states;
  - published record rows, published section/item snapshot rows, older versions, transcript rows, and raw-audio references remain unchanged after correction start and later draft saves;
  - fake/local repository behavior matches Drizzle behavior for success, duplicate, stale-source, unavailable, and denied-safe paths.
- Run focused persistence integration tests, migration checks, `npm run check:boundaries`, and `npm run test:integration` for affected Campaign Record adapter areas.

**Definition of Done:**

- Correction draft source metadata and copied draft content persist durably with fake/local parity.
- Duplicate starts and stale-source starts are deterministic and do not create ambiguous draft state.
- Published versions remain immutable and older versions remain available.
- Raw audio, provider payloads, prompts, private URLs, and storage keys are not copied into correction draft rows or diagnostics.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- Existing revision latest-pointer behavior may need careful extension so a correction draft can become the editable draft without erasing historical published snapshots.
- If preserving both pre-correction latest draft work and correction draft work requires branch-like behavior, route to `product-direction` or `architecture-direction`; US-016 design explicitly excludes branch/merge UX.

**Implementation Notes (2026-06-14):**

- Added `0010_us016_correction_drafts.sql` and matching Drizzle schema changes for active correction draft source metadata, supporting transcript snapshot/reference context, and active copied draft revision linkage.
- Extended `campaign_record_campaign_log_draft_revisions` to persist the `correction_started` origin with a required actor.
- Implemented `SessionCorrectionDraftRepository` in the Drizzle Campaign Record repository and fake/local session material repository.
- Drizzle correction draft start is transactional across session existence, active correction draft detection, latest official source validation, structured published snapshot read, copied draft revision insert, current draft/latest pointer update, and correction draft metadata insert.
- Correction drafts copy from persisted published campaign-log snapshot rows and store editable content as normal draft revision rows; source official record ID, version number, published timestamp, publishing actor, supporting transcript snapshot/reference ID, starter, and start timestamp remain explicit in `campaign_record_session_correction_drafts`.
- Duplicate starts return the existing active correction draft without appending a second `correction_started` revision.
- Stale source confirmation returns `source_published_record_changed` with latest official summary metadata only and creates no correction rows.
- No official record and legacy/incomplete published snapshot state return UI-safe unavailable outcomes.
- The canonical migration check fixture now applies `0010_us016_correction_drafts.sql`.
- No remote driver, server wiring, UI, corrected-version publication, compare/restore, branch/merge, provider, queue, or real AI behavior was added in this Task.

**TDD / Validation Evidence (2026-06-14):**

- Red: `npm run test:integration -- src/lib/server/modules/us016-correction-draft-persistence.integration.spec.ts` failed 7 tests because `0010_us016_correction_drafts.sql` did not exist and fake/local repositories did not implement `SessionCorrectionDraftRepository`.
- Green: `npm run test:integration -- src/lib/server/modules/us016-correction-draft-persistence.integration.spec.ts` passed 1 file / 7 tests after adding the migration, schema, fake repository, and Drizzle repository behavior.
- Tightening: the focused persistence test was extended to save a later correction draft and reassert that latest official published material and published snapshot rows remain unchanged; the focused suite still passed 1 file / 7 tests.
- Passed: `npm run check` reported 0 Svelte diagnostics.
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/session-record-correction-draft.service.spec.ts` passed 1 file / 10 tests.
- Passed: `npm run check:boundaries` reported no dependency violations across 169 modules / 142 dependencies.
- Passed: `npm run lint` after formatting touched TypeScript files.
- Passed: `npm run test:integration -- src/lib/server/modules/us013-campaign-log-draft-revision-persistence.integration.spec.ts src/lib/server/modules/us015-publication-persistence.integration.spec.ts src/lib/server/modules/us016-correction-draft-persistence.integration.spec.ts` passed 3 files / 26 tests.
- Passed: `npm run db:migrate:check` passed 1 file / 4 tests and applies migrations through `0010_us016_correction_drafts.sql`.
- Passed: `npm run test:coverage` passed 18 unit files / 140 tests with 87.87% statements, 78.74% branches, 86.25% functions, and 87.81% lines.
- Passed: `npm run validate` passed check, lint, import boundaries, skill validation, coverage, 22 integration files / 156 tests, and production build.
- Passed: `git diff --check`.
- Passed: changed-source provider/secret scan over `git diff -- src` found no `voxtral`, `mistral`, API key/secret, raw-audio storage key, private URL, provider payload, or prompt markers.
- Passed: broader raw/private scan over changed Campaign Record server and migration files found only TypeScript `private readonly` false positives, not raw-audio storage, private URLs, prompts, or provider payloads.

**Implementation Review (2026-06-14):**

- Verdict: pass.
- Scope matched `US016-T002`: migration/schema, Drizzle/fake correction draft persistence, copied published snapshot behavior, duplicate-start idempotency, stale-source rejection, migration fixture alignment, and persistence integration evidence.
- Hexagonal boundary passed: Campaign Record core was not changed for persistence details; Drizzle and fake/local behavior stay in server infrastructure adapters.
- Published-version immutability passed: tests prove correction start and a later correction draft save do not mutate published records or published section snapshot rows.
- Privacy posture passed: correction start results and source-changed results do not expose raw-audio identifiers, provider payloads, prompts, private URLs, or stale mutable draft text.
- T002 did not close remote transport, member-facing UI, corrected-version publication, or final US-016 acceptance; remote transport is now closed by `US016-T003`, member-facing UI is now closed by `US016-T004`, and final evidence is now closed by `US016-T005`.
- T002 does not close the M001 real Voxtral/Mistral release-readiness gap.

### US016-T003 - Expose Correction Draft Reads And Start Command Through SvelteKit Remote Drivers

**Status:** Completed
**Linked User Story:** US-016
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** sveltekit
**Additional Concerns:** transport validation, access control, UI-safe mapping, redaction, server-only wiring
**Context / Area:** `src/lib/modules/campaign-record/adapters/drivers/remote/**`, `src/lib/server/modules/campaign-record/wiring.ts`
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; remote drivers expose Campaign Record correction draft behavior and do not call real providers.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral provider path remains unproven and tracked as a release-readiness gap.

**Goal:**
Expose correction draft readiness and start/resume behavior through SvelteKit remote driver adapters with UI-safe result mapping and server-only composition.

**Scope:**

- Add remote query/command functions for reading correction draft state and starting a correction draft.
- Validate transport input for campaign ID, session ID, and source published record/version confirmation before caller extraction where practical.
- Map fake/local authenticated callers through the existing auth seam.
- Delegate authorization, latest-official/source validation, duplicate handling, snapshot-copy policy, and persistence to Campaign Record core.
- Return UI-safe ready, active, started, access-denied, not-found, invalid-input, no-official-record, source-snapshot-unavailable, and source-version-changed outcomes.
- Include authorized correction draft content and source metadata only on success/active states.
- Wire fake/local and Drizzle correction draft repositories plus deterministic fake/local ID generation through server-only service composition.
- Preserve existing session material, draft revision, and publication remote behavior.

**Non-goals:**

- UI components.
- Core service behavior or persistence implementation beyond integration wiring.
- Publishing corrected versions.
- Provider calls, provider diagnostics, admin controls, or raw-audio URLs.

**Dependencies:**

- `US016-T001`.
- `US016-T002`.
- Existing session-materials remote driver patterns.

**Implementation Notes:**

- Keep remote functions under `$lib/modules/campaign-record/adapters/drivers/remote/*.remote.ts`.
- Remote functions may import server-only wiring only through the established driver adapter pattern.
- Denied, invalid, unavailable, and source-changed responses must not echo submitted content, published campaign-log content, correction draft content, transcript content, source private metadata beyond safe codes, provider payloads, prompts, raw-audio storage keys, or private URLs.

**Validation:**

- Remote integration tests for:
  - invited member reads correction-start readiness;
  - invited member starts correction from confirmed latest official version;
  - existing active correction draft is returned/resumed;
  - stale source official version returns source-version-changed without draft creation;
  - no official record, incomplete source snapshot/reference, invalid input, not found, non-member, and unauthenticated paths map to UI-safe results;
  - denied paths do not call private content readers beyond authorization and do not reveal published content, correction draft content, source metadata, transcript content, provider payloads, prompts, raw-audio storage keys, or private URLs;
  - existing publication and draft revision remote tests keep passing.
- Run focused remote integration tests, `npm run check`, `npm run lint`, `npm run check:boundaries`, and changed-code redaction/no-real-provider scans.

**Definition of Done:**

- SvelteKit remote drivers expose correction draft readiness and start/resume commands.
- Remote result shapes are UI-safe and contain correction draft content only on authorized success.
- Server-only wiring composes fake/local and Drizzle implementations without leaking concrete adapters into core or UI.
- Existing remote behavior for session materials, draft revisions, and publication remains compatible.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- Remote result naming should distinguish correction draft source-version conflicts from existing US-014 stale draft-save conflicts and US-015 source-draft-changed publication conflicts.

**Implementation Notes (2026-06-14):**

- Added SvelteKit remote driver support for correction draft readiness and start/resume through `session-materials.remote.ts` and `session-materials.adapter.ts`.
- Added transport validation for correction source published record input before caller extraction.
- Mapped Campaign Record core outcomes to UI-safe remote results: ready, active, started, access-denied, not-found, invalid-input, no-published-session-record, source-snapshot-unavailable, and source-published-record-changed.
- Authorized success responses include source official version metadata, supporting transcript snapshot/reference context, and correction draft revision content; denied, invalid, unavailable, and source-changed paths avoid echoing submitted source IDs or private material content.
- Wired `sessionCorrectionDrafts` through fake/local and Drizzle Campaign Record service composition.
- Updated the seeded fake published record to include full published-version source metadata so fake/local remote validation can exercise ready/start/active correction draft behavior.

**TDD / Validation Evidence (2026-06-14):**

- Red: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` failed 5 tests because correction draft remote exports and handler methods were not implemented.
- Green: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` passed 1 file / 35 tests after adding the remote query/command, mapping, wiring, and fake seed metadata.
- Tightening: the focused remote test briefly failed because ready-to-start responses included `correctionDraft: undefined`; the mapper was tightened to omit absent optional correction draft data, and the focused suite passed again.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-processing.integration.spec.ts src/lib/server/modules/us016-correction-draft-persistence.integration.spec.ts` passed 3 files / 52 tests.
- Passed: `npm run check` reported 0 Svelte diagnostics after fixing a branded version-number test fixture.
- Passed: `npm run lint` reported formatting and ESLint success.
- Passed: `npm run check:boundaries` reported no dependency violations across 169 modules / 142 dependencies.
- Passed: `npm run test:coverage` passed 18 unit files / 140 tests with 87.87% statements, 78.74% branches, 86.25% functions, and 87.81% lines.
- Passed: `npm run validate` passed check, lint, import boundaries, skill validation, coverage, 22 integration files / 160 tests, and production build.
- Passed: `git diff --check`.
- Passed: changed-production-code provider/secret scan over the touched adapter, remote, fake repository, and wiring files found no `voxtral`, `mistral`, API key/secret, storage key, private raw-audio URL, provider payload, or prompt markers.
- Intentional: changed-test redaction scan found only expected forbidden strings inside redaction assertions.

**Implementation Review (2026-06-14):**

- Verdict: pass.
- Scope matched `US016-T003`: SvelteKit remote driver exposure, UI-safe result mapping, input validation, fake/local and Drizzle server-only wiring, and adjacent compatibility validation.
- Hexagonal boundary passed: core behavior and persistence rules remain in Campaign Record core/SPIs and server infrastructure; remote drivers validate transport, extract caller context, delegate to core, and map results.
- Privacy posture passed: non-member and unauthenticated paths conceal published content, correction draft content, transcript content, submitted source IDs, raw-audio identifiers, provider payloads, prompts, private URLs, and storage keys.
- Existing session material, publication, processing, draft revision, and US-016 persistence behavior stayed compatible under focused, adjacent, and full validation.
- T003 does not close member-facing UI, final US-016 acceptance, corrected-version publication, or the M001 real Voxtral/Mistral release-readiness gap.

### US016-T004 - Build Member-Facing Correction Draft Start And Editing UI

**Status:** Completed
**Linked User Story:** US-016
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** shadcn-svelte
**Additional Concerns:** accessibility, mobile behavior, explicit confirmation, unsaved local state, privacy, no compare/restore/publish-corrected controls
**Context / Area:** `src/lib/components/campaign-record/**`, `src/routes/campaign-session.e2e.ts`, relevant route composition
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; UI consumes fake/local or seeded Campaign Record correction data and does not call real providers.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral provider path remains unproven and tracked as a release-readiness gap.

**Goal:**
Add the member-facing correction draft workflow to the session workspace so an invited table member can explicitly start or resume a correction draft from the latest official record and edit the copied campaign-log draft while published versions remain visibly stable.

**Scope:**

- Place the correction-start action near the latest official record surface, not inside raw audio, processing, or transcript tools.
- Show latest official version metadata, stable-history copy, source published record/version context, and supporting transcript snapshot/reference context before confirmation.
- Require explicit confirmation that the published version remains unchanged and the correction draft is not official.
- Show pending, success, active/resume, source-version-changed, no-official-record, source-snapshot-unavailable, access-denied, and not-found/unavailable states.
- Render the correction draft as editable draft campaign-log work with source official version metadata and draft/not-official framing.
- Reuse existing draft editor behavior where practical, including local unsaved state and save behavior, while making the correction draft source official version visible.
- Keep the latest official record visible and unchanged after correction draft creation and after correction draft edits.
- Show compact older-version orientation where available without compare, restore, branch, or start-from-old-version controls.
- Keep supporting transcript context as supporting material and do not imply transcript mutation.
- Ensure mobile single-column layout has no horizontal overflow, overlapping status text, or unreachable confirmation controls.

**Non-goals:**

- Publishing the corrected version.
- Compare/restore, diff viewers, branch/merge, comments, suggestions, approval workflows, deletion of published versions, public sharing, provider diagnostics, admin controls, or real-time collaboration.
- Changing raw-audio, processing, transcript correction, or speaker-label workflows except coexistence validation.

**Dependencies:**

- `US016-T003`.
- Reviewed US-016 story design.
- Existing `SessionDraftCampaignLog`, `SessionPublicationPanel`, and `SessionMaterials` component patterns.

**Implementation Notes:**

- Favor app-owned presentation components and shadcn-svelte primitives under existing import boundaries.
- Correction draft UI can compose the existing draft campaign-log editor if source metadata and active correction state remain explicit.
- Use stable dimensions and wrapping for version IDs, record IDs, source metadata, and alert/status text.
- Avoid nested cards and side-by-side compare layouts.

**Validation:**

- Component tests for:
  - correction-start readiness near latest official record;
  - explicit confirmation naming source official version and non-mutating behavior;
  - pending and success feedback;
  - active/resumed correction draft state with source official version metadata;
  - correction draft editor content copied from official snapshot;
  - latest official record remains visible and unchanged;
  - source-version-changed, no-official-record, source-snapshot-unavailable, denied, and invalid/unavailable states;
  - absence of publish-corrected-version, compare, restore, branch, merge, comment, suggestion, provider diagnostic, deletion, public-sharing, and real-time collaboration controls.
- Playwright E2E for:
  - invited member starts a correction draft from latest official version after confirmation;
  - copied correction draft is editable/saveable as draft work;
  - latest official version and older version history remain stable after correction draft start and save;
  - duplicate/reopen resumes active correction draft;
  - source latest-version conflict requires refresh/reconfirmation;
  - non-member direct link does not expose published content, correction draft content, source metadata, transcript content, or controls;
  - mobile no-horizontal-overflow and reachable confirmation/editor controls.
- Run focused component tests, focused route E2E, `npm run validate:browser` when browser surface is meaningful, and changed-code redaction/no-real-provider scans.

**Definition of Done:**

- Invited members can start or resume a correction draft from the latest official version through explicit confirmation.
- Correction draft content is editable draft work and visibly based on a source official version.
- Published versions remain visually stable and older versions remain available as orientation.
- UI states meet US-016 design, accessibility, mobile, and privacy requirements.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- The existing draft editor is dense and stateful; adding correction context must not make local unsaved edits or stale-save conflicts ambiguous.
- If the UI cannot distinguish normal latest saved draft work from correction draft work without product ambiguity, pause and route to `product-direction`.

**Implementation Notes (2026-06-14):**

- Added `SessionCorrectionDraftPanel` as an app-owned Campaign Record component for correction draft readiness, explicit source-version confirmation, active/resumed correction draft state, source-version conflict, unavailable states, and refresh controls.
- Reused `SessionDraftCampaignLog` for correction draft editing with configurable heading, source badge, initial draft revision, revision history, correction-specific copy, and `correction_started` revision history wording.
- Updated `SessionMaterials` to render the latest official record before the correction panel, wire correction readiness/start remotes, hide normal draft publication controls while an active correction draft is being edited, and keep draft transcript/raw-audio workflows separate.
- Source-version conflicts now remove stale start controls and leave only refresh/reconfirm guidance so members cannot continue from an outdated "latest" official version.
- Added component and Playwright coverage for explicit confirmation, copied correction draft editing, active correction draft save behavior, source-version conflict, source-snapshot-unavailable state, stable latest official record, no publish-corrected/compare/restore/branch/merge controls, and mobile no-horizontal-overflow.

**TDD / Validation Evidence (2026-06-14):**

- Red: `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` failed the new correction UI tests before the member-facing panel existed.
- Green: `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` passed 1 file / 13 tests after implementing the panel and editor reuse.
- Passed: `npm run test:e2e -- --grep "US-016"` passed 2 tests after adding stale-source conflict and correction draft edit coverage.
- Failed then fixed: full `npm run validate:browser` initially exposed US-012/US-013 locator regressions from split revision-label text; `SessionDraftCampaignLog` now renders the revision sentence through a helper, and `npm run test:e2e -- --grep "US-01[23]"` passed 3 tests.
- Passed after review follow-up: source-version conflict now hides stale start controls; focused component rerun passed 1 file / 13 tests and focused `US-016` Playwright rerun passed 2 tests.
- Passed: `npm run validate` passed check, lint, import boundaries across 170 modules / 142 dependencies, skill validation, 18 unit files / 140 tests with coverage, 22 integration files / 160 tests, and production build.
- Passed: `npm run validate:browser` passed 5 component files / 71 tests and 25 Playwright E2E tests.
- Passed: `git diff --check`.
- Passed: changed-code production UI scan found no `voxtral`, `mistral`, API key/secret, raw-audio storage key, private URL, provider payload, or prompt markers; changed test diff scan found no API key/secret, private URL, provider payload, or prompt markers.

**Implementation Review (2026-06-14):**

- Verdict: pass.
- Scope matched `US016-T004`: member-facing correction draft start/readiness/active UI, correction draft editor reuse, component/browser validation, and coexistence with existing session material surfaces.
- Product-surface finding fixed before handoff: after a source-version conflict, stale start controls remained visible even though the UI said to refresh. The panel now suppresses stale start controls and keeps only refresh/reconfirm guidance.
- Hexagonal/import boundary passed: UI changes stay in app-owned Svelte components and remote-driver types; no core, server-only, provider, Drizzle, or Cloudflare imports were added to components.
- Privacy posture passed: denied/unavailable/source-conflict UI paths expose no correction draft content, transcript content, raw-audio storage keys, private URLs, provider payloads, prompts, or real-provider details.
- Product-surface posture passed: correction start sits near the official record, confirmation names the source official version and non-mutating behavior, active correction drafts show source metadata and draft/not-official framing, and corrected-version publication/compare/restore/branch/merge remain out of scope.
- T004 does not close final US-016 acceptance evidence, corrected-version publication, or the M001 real Voxtral/Mistral release-readiness gap.

### US016-T005 - Add US-016 Acceptance, Security, And Validation Evidence

**Status:** Completed
**Linked User Story:** US-016
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Validation and security evidence
**Relevant Installed Skills:** review, handoff-writer
**Additional Concerns:** acceptance traceability, privacy, redaction, import boundaries, coverage, migration checks, browser validation, release-readiness gap visibility
**Context / Area:** `docs/work/M001-US-016/TASKS.md`, `docs/STATE.md`, relevant test suites and validation scripts
**Release-readiness Impact:** Tracks gap for later gate
**Real-path Evidence:** Not applicable for US-016 acceptance; this User Story is Campaign Record correction draft behavior. Real Voxtral/Mistral provider evidence remains required before M001 release readiness.
**Fake/local-only Remainder:** Real Voxtral/Mistral transcription, diarization, provider-limit-aware chunking/reconstruction, Mistral campaign-log generation, provider usage/cost records, and gated/cost-capped provider validation remain open outside US-016.

**Goal:**
Record final US-016 acceptance, security/privacy, validation, review, handoff, and lifecycle evidence after implementation Tasks pass.

**Scope:**

- Prove each US-016 acceptance criterion with focused unit/application, persistence, remote, component, and browser evidence.
- Prove correction draft creation does not mutate latest official record content, older published versions, transcript text, raw-audio references, or provider/processing records.
- Prove correction draft content is created from the latest published campaign-log snapshot, not the mutable draft campaign log or client-submitted content.
- Prove duplicate starts/resume behavior and stale latest-official/source-version conflict behavior.
- Prove non-member and unauthenticated paths conceal published content, correction draft content, source-version metadata, transcript content, provider payloads, raw-audio URLs, storage keys, private URLs, and correction controls.
- Prove no publish-corrected-version, compare, restore, branch, merge, comment, suggestion, provider diagnostic, deletion, public-sharing, or real-time collaboration controls were introduced.
- Run default validation gates expected by ADR-014 and AGENTS.md for the changed surface.
- Run final implementation/product-surface review and record findings or follow-ups.
- Update lifecycle docs and story/milestone status only after validation and review pass.

**Non-goals:**

- New product scope beyond US-016.
- Real-provider implementation or release-readiness closure.
- Publishing corrected versions, owned by US-017.

**Dependencies:**

- `US016-T001` through `US016-T004`.

**Implementation Notes:**

- Treat this as a final evidence and lifecycle Task, not a place to add unreviewed behavior.
- If a blocking behavior gap is found, route back to the owning implementation Task rather than papering over evidence.
- Preserve the M001 real-provider release-readiness gap in `docs/STATE.md`.

**Validation:**

- Focused core/application tests for correction draft contracts.
- Focused persistence integration tests for Drizzle/fake correction draft behavior and migration shape.
- Focused remote integration tests for correction draft reads/start command and denial redaction.
- Focused component tests for correction draft UI states.
- Focused Playwright E2E for the critical invited-member, stale-source, duplicate/resume, mobile, and non-member flows.
- `npm run check`.
- `npm run lint`.
- `npm run check:boundaries`.
- `npm run test:coverage`.
- Relevant `npm run test:integration` suites.
- `npm run validate`.
- `npm run validate:browser`.
- `git diff --check`.
- Changed-code scan for real-provider calls, secrets, provider payloads, prompts, raw-audio storage keys, private URLs, transcript content leakage, and campaign-log content leakage in diagnostics.

**Definition of Done:**

- All US-016 acceptance criteria have fresh validation evidence recorded.
- Security/privacy and redaction evidence is recorded for denied, unavailable, stale-source, duplicate/resume, and success paths.
- Product-surface evidence covers desktop/mobile and key states from the US-016 design.
- Implementation review and lifecycle handoff are recorded.
- `docs/STATE.md` advances only after review, validation evidence, docs, commit, and runtime/context cleanup.
- M001 real-provider release-readiness gap remains visible and unclosed unless a separate accepted provider-readiness workflow closes it.

**Risks / Assumptions:**

- Full `npm run validate:browser` can be expensive but is expected because US-016 changes a critical member-facing workflow.
- If existing validation fixtures cannot represent multiple published versions and active correction drafts cleanly, add focused fixtures under the owning implementation Task before final evidence.

**Final Evidence Notes (2026-06-14):**

- US-016 implementation tasks `US016-T001` through `US016-T004` were complete before T005; `US016-T005` completes final evidence and lifecycle closure.
- T005 added no production behavior; it consolidated final acceptance, security/privacy, validation, review, handoff, and lifecycle evidence.
- Corrected-version publication remains owned by `US-017`.
- M001 real Voxtral/Mistral provider readiness remains open and is not closed by US-016.

**Final Acceptance / Security Evidence (2026-06-14):**

- `AC1` passed: core, persistence, remote, component, and E2E evidence prove an invited member can start a correction draft copied from the latest published version after explicit source confirmation.
- `AC2` passed: persistence and browser evidence prove latest official published content remains unchanged after correction draft creation and correction draft edits.
- `AC3` passed: persistence evidence proves older published versions remain queryable/unchanged, and UI evidence keeps older official versions framed as stable rather than mutable.
- Privacy/redaction passed: denied, unavailable, stale-source, duplicate/resume, and success paths do not expose raw-audio storage keys, private URLs, provider payloads, prompts, transcript content, correction draft content, or submitted source content outside authorized UI.
- Scope passed: no publish-corrected-version, compare, restore, branch, merge, comment, suggestion, provider diagnostic, deletion, public-sharing, or real-time collaboration controls were introduced.

**Validation Evidence (2026-06-14):**

- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/session-record-correction-draft.service.spec.ts` passed 1 file / 10 tests.
- Passed: `npm run test:integration -- src/lib/server/modules/us016-correction-draft-persistence.integration.spec.ts` passed 1 file / 7 tests.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` passed 1 file / 35 tests.
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` passed 1 file / 13 tests.
- Passed: `npm run test:e2e -- --grep "US-016"` passed 2 tests.
- Passed: `npm run validate` passed check, lint, import boundaries across 170 modules / 142 dependencies, skill validation, 18 unit files / 140 tests with coverage, 22 integration files / 160 tests, and production build.
- Passed: `npm run validate:browser` passed 5 component files / 71 tests and 25 Playwright E2E tests.
- Passed: `git diff --check`.
- Passed: final US-016 production source scan over `e9c9ec1^..HEAD -- src` found no `voxtral`, `mistral`, API key/secret, raw-audio storage key, private URL, provider payload, or prompt markers.
- Passed: final US-016 test diff scan over `e9c9ec1^..HEAD` found no API key/secret, private URL, or provider payload markers; the only prompt marker was the expected literal `'prompt'` in a forbidden-marker/redaction assertion.
- Passed: no preview/dev server was listening on TCP port `56001` after validation.

**Final Review (2026-06-14):**

- Verdict: pass.
- Traceability passed from US-016 acceptance criteria through core contracts, persistence, remotes, UI, and final validation evidence.
- Release-readiness review passed for story scope: US-016 is Campaign Record correction draft behavior and can be independently validated with seeded/fake published records and correction drafts.
- Release-readiness gap remains open: real Voxtral/Mistral transcription, diarization, provider-limit-aware chunking/reconstruction, Mistral campaign-log generation, provider usage/cost records, and gated/cost-capped real-provider validation still need a later provider-readiness workflow before M001 release readiness can be claimed.
- Lifecycle next step: create `US-017` story design before task breakdown or implementation.
