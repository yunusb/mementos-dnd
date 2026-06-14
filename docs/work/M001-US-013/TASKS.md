# Tasks - US-013 Save Campaign Log Draft Revisions

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-013 - Save Campaign Log Draft Revisions](../../product/milestones/M001/user-stories/US-013-save-campaign-log-draft-revisions.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design: [US-013 Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-006](../../decisions/ADR-006-use-optimistic-concurrency-for-campaign-log-draft-saves.md), [ADR-007](../../decisions/ADR-007-snapshot-campaign-log-and-transcript-on-publication.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-017](../../decisions/ADR-017-adopt-shadcn-svelte-ui-foundation.md)

## Acceptance Criteria Map

- `AC1`: Given a draft campaign log exists, when an invited table member edits and saves it, then a new draft revision is recorded and becomes the latest saved draft.
- `AC2`: Given a latest saved draft exists, when another invited table member later opens the draft, then they see the latest saved draft.
- `AC3`: Given generated output is wrong or incomplete, when an invited table member edits and saves it, then the corrected saved draft is available for publication.

## Review Status

- Task breakdown drafted on 2026-06-14.
- Task breakdown reviewed on 2026-06-14.
- Verdict: pass.
- `US013-T001` completed on 2026-06-14.
- `US013-T002` completed on 2026-06-14.
- `US013-T003` completed on 2026-06-14.
- `US013-T004` completed on 2026-06-14.
- `US013-T005` completed on 2026-06-14.
- Recommended next step: start `US-014 - Prevent Silent Draft Overwrites` with `product-direction` to create story-level design before task breakdown.

## Task Overview

| ID         | Task                                                             | Primary Skill / Focus            | Status    | Depends On                | Validation                                                                         |
| ---------- | ---------------------------------------------------------------- | -------------------------------- | --------- | ------------------------- | ---------------------------------------------------------------------------------- |
| US013-T001 | Define Campaign Record draft revision contracts                  | tdd                              | Completed | US-007, US-012, DESIGN.md | Campaign Record core tests                                                         |
| US013-T002 | Persist campaign-log draft revisions and latest pointer          | Database implementation focus    | Completed | US013-T001                | Drizzle/fake repository and migration integration tests                            |
| US013-T003 | Expose draft revision read/save through SvelteKit remote drivers | sveltekit                        | Completed | US013-T001, US013-T002    | Remote-driver and access-control integration tests                                 |
| US013-T004 | Build member-facing campaign-log draft editor                    | svelte-5                         | Completed | US013-T003, DESIGN.md     | Component and browser validation                                                   |
| US013-T005 | Add US-013 acceptance, security, and validation evidence         | Validation and security evidence | Completed | US013-T004                | Focused acceptance, boundary, coverage, integration, browser, and build validation |

Unless explicitly marked not applicable, implementation task validation should include `npm run test:coverage` through the default `npm run validate` path when framework-free core/application code changes.

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

Each implementation Task should finish with implementation review, task/state documentation updates, a commit, and cleanup of any required local runtime before advancing `docs/STATE.md` to the next Task.

## Task Breakdown Review (2026-06-14)

**Verdict:** Pass.

**Scope reviewed:** US-013 story design readiness, acceptance-criteria traceability, bounded-context ownership, optimistic concurrency, persistence sequencing, UI state coverage, validation expectations, privacy/redaction posture, and release-readiness separation.

**Findings:** No blocking findings.

**Traceability:**

- `AC1` is covered by Campaign Record save-revision contracts, transactional persistence/fake adapters, remote command exposure, member-facing editor save behavior, and final acceptance validation.
- `AC2` is covered by latest-saved-draft read contracts, persistence/latest-pointer behavior, remote reads, multi-member browser validation, and final acceptance validation.
- `AC3` is covered by editable section payloads, saved corrected draft revision persistence, publication-ready latest-draft semantics, and final validation that publication controls remain out of scope while existing official records stay stable.

**Boundary review:**

- Campaign Record owns draft campaign-log revision history because it owns product-accessible draft campaign-log material and publication state.
- Membership and Access remains the source of campaign material authorization decisions before any draft campaign-log content, editor payload, revision metadata, or transcript support is exposed or changed.
- Session Processing is not changed by US-013; the story edits already-produced or seeded Campaign Record draft campaign-log material.
- ADR-006 is binding in US-013: saves must include a base draft revision and must not silently overwrite a newer saved draft. US-014 can deepen stale-conflict product behavior, but US-013 cannot implement last-write-wins or saves without revision identity.
- ADR-007 remains binding: saving a draft revision must not mutate existing published versions or imply official-record publication.
- Real providers, processing orchestration, publication, correction drafts from published records, compare/restore, branching, merge, comments, suggestions, approval workflows, and real-time collaboration remain deferred.

**Validation review:**

- TDD is required for `US013-T001` because it changes framework-free Campaign Record application behavior, authorization, input validation, optimistic concurrency result semantics, and UI-safe view contracts.
- Persistence and fake/local parity validation is represented in `US013-T002`, including atomic append/latest-pointer behavior and stale-base rejection.
- Access-controlled remote command/query validation is represented in `US013-T003`.
- Product-surface, accessibility, mobile, unsaved-local, save-pending, save-success, validation-error, stale-conflict preservation, denied-state, and no-publication-control validation is represented in `US013-T004`.
- Acceptance, no-real-provider, redaction, coverage, integration, browser, build, review, handoff, and lifecycle evidence is represented in `US013-T005`.

**Release-readiness review:**

- US-013 remains independently valid with seeded draft campaign logs, seeded draft revisions, and fake/local adapters.
- The M001 real Voxtral/Mistral provider-readiness gap remains tracked in `docs/STATE.md` and is not closed by this task set.

**Residual risks / assumptions:**

- Existing US-007 storage models one current structured draft campaign log. US-013 must introduce revision history without letting legacy current-draft storage become a silent overwrite path.
- Compact revision metadata is in scope only as orientation. Compare, restore, branch, merge, comments, suggestions, and approval workflows are not planned for US-013.
- US-014 remains responsible for richer stale-save conflict acceptance, but the lower-level no-overwrite invariant must be present anywhere US-013 saves a draft revision.

## Tasks

### US013-T001 - Define Campaign Record Draft Revision Contracts

**Status:** Completed
**Linked User Story:** US-013
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** tdd
**Additional Concerns:** authorization, optimistic concurrency, input validation, privacy, redaction, publication stability
**Context / Area:** `src/lib/modules/campaign-record/core/**`
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; US-013 edits existing Campaign Record draft campaign-log material and does not call real providers.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and cost-capped real-provider validation remain unproven.

**Goal:**
Add framework-free Campaign Record contracts for reading the latest saved campaign-log draft revision and saving a new draft revision from an invited member's edited campaign log.

**Scope:**

- Add core-owned draft revision identity, metadata, latest-draft view, save command, and save result types.
- Expose service API operations needed by the editor to read latest saved draft revision context and save a new draft revision.
- Authorize reads and saves through campaign material access before loading or changing campaign-log content.
- Require each save command to include the base draft revision the editor opened or last saved from.
- Validate edited `campaign_log.v1` sections using core-owned structured campaign-log contracts and reject invalid or blank required content with UI-safe results.
- Return UI-safe success, invalid-input, access-denied, not-found, draft-unavailable, and stale-conflict outcomes.
- Represent stale conflict without returning private campaign-log content in the conflict result; include only safe revision identifiers/metadata needed by the client to know a newer saved draft exists.
- Ensure success appends a new draft revision and makes it the latest saved draft through an SPI contract; core must not mutate a single current draft directly.
- Keep existing published record views stable at the service boundary; draft saves must not write publication state or official-record material.
- Keep campaign-log content, submitted edit text, transcript text, provider payloads, prompts, storage keys, and private URLs out of operational records and denial/error details.

**Non-goals:**

- Drizzle schema/migration implementation.
- Remote-function transport.
- UI/editor controls.
- Publication, official-version creation, correction drafts, compare/restore, branch/merge, comments, suggestions, approvals, live collaboration, provider diagnostics, admin controls, or real provider calls.

**Dependencies:**

- Completed US-007 structured draft campaign-log material contracts.
- Completed US-012 review surface and section hierarchy.
- US-013 story design.
- ADR-006 optimistic concurrency.
- ADR-007 publication snapshot boundaries.
- Existing Campaign Record access-gated session reads and Membership and Access policy.

**Implementation Notes:**

- Use a Campaign Record-owned draft revision repository SPI; do not import Drizzle, SvelteKit, `$lib/server/**`, provider SDKs, UI code, route code, or browser APIs into core.
- Treat the generated draft as an initial latest saved draft revision for editing purposes, whether materialized by a migration/adapter or synthesized by the revision reader.
- Prefer result names that make stale conflict explicit rather than generic failure.
- Add observability SPI shape for stale-save conflicts only if the implementation needs a core-owned event; if added, log IDs and failure class only, not content.

**Validation:**

- TDD core/application tests for:
  - invited member reads the latest saved draft revision with section content, draft/non-official state, base revision ID, and lightweight revision metadata;
  - invited member saves edited sections with the current base revision and receives a new latest revision view;
  - another invited member reading after save sees the saved revision as latest;
  - corrected saved draft content is represented as available for later publication without publishing;
  - save without a base revision or with invalid campaign-log content is rejected without saving;
  - stale base revision returns a conflict result and does not advance latest;
  - non-member access denial does not load or save private campaign-log content;
  - missing session or missing draft campaign log returns UI-safe not-found/unavailable outcomes;
  - draft save does not change latest published record summary at the service boundary when one exists.
- Run focused Campaign Record core tests and `npm run test:coverage` after framework-free core changes.

**Definition of Done:**

- Campaign Record exposes framework-free latest draft revision read and save command contracts through its service API.
- Core result types are UI-safe and protect denied/not-found/conflict paths.
- Core rejects saves without current base revision identity and never models last-write-wins.
- Core remains free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser code.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- The exact persisted revision table shape is deferred to `US013-T002`, but the core SPI must be precise enough to enforce append/latest-pointer semantics.
- If implementation discovers generated US-007 campaign logs cannot be safely treated as initial revisions, pause and route to `architecture-direction` before inventing a compatibility shortcut.

**Implementation Result (2026-06-14):**

- Added a framework-free Campaign Record `readLatestCampaignLogDraftRevision` query and `saveCampaignLogDraftRevision` command to the service API.
- Added core-owned `CampaignLogDraftRevisionId`, draft revision metadata, full draft revision domain entities, view/result shapes, and a draft revision repository SPI.
- Added default empty draft revision repository behavior to preserve safe defaults.
- Save commands now require a nonblank base draft revision ID, validate submitted `campaign_log.v1` structure through existing core normalization, authorize `draft_campaign_log` material access before private content lookup or save, and attribute saves to the authenticated actor.
- Successful saves delegate append/latest-pointer behavior to the new SPI and return the latest full draft revision plus metadata-only revision history.
- Stale save results return `stale_draft_revision` with latest revision metadata only; they do not echo the submitted local edit or latest campaign-log content.
- Missing session and missing draft campaign log map to UI-safe `not_found` and `draft_campaign_log_unavailable` results.
- Denied save/read paths do not load or save private campaign-log content and return existing concealed access-denied results.
- Existing remote integration test doubles were expanded with throwing `readLatestCampaignLogDraftRevision` and `saveCampaignLogDraftRevision` stubs only to satisfy the expanded `CampaignRecordServiceApi`; no remote driver behavior was implemented in this Task.

**TDD Evidence (2026-06-14):**

- Red: `npm run test:unit -- src/lib/modules/campaign-record/core/campaign-log-draft-revision.service.spec.ts` failed with 7 failing tests because `campaignLogDraftRevisionId` and draft revision service methods did not exist.
- Green: the same focused command passed with 1 file and 7 tests after adding the core value object, command/query/result/view contracts, draft revision SPI, and service orchestration.
- Refactor/review fix: implementation review found revision history was carrying full campaign-log content. The result contract and tests were tightened so `revisionHistory` is metadata-only while the latest `draftRevision` carries editable content.
- Typecheck cleanup: `npm run check` initially failed because four existing remote integration test doubles lacked the two new service API methods; adding throwing stubs restored typecheck.
- Validation cleanup: `npm run validate` initially failed because the focused spec accessed `revisionHistory` without narrowing the result union; adding the type guard restored the full validation gate.

**Validation Evidence (2026-06-14):**

- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/campaign-log-draft-revision.service.spec.ts` with 1 file and 7 tests.
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core` with 10 files and 85 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries` with no dependency violations across 163 modules and 136 dependencies.
- Passed: `npm run test:coverage` with 16 unit test files and 121 tests; all-files coverage 88.27% statements, 79.1% branches, 86.94% functions, 88.2% lines.
- Passed: `npm run test:integration` with 19 files and 119 tests.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:skills`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Passed: changed-code provider/secrets scan for Mistral, Voxtral, `fetch(`, API keys, bearer tokens, provider payloads, prompts, storage keys, private raw-audio references, console logging, and logger calls returned no matches.
- Not applicable: browser/component validation, migration checks, and real-provider validation for this Task because only framework-free Campaign Record core contracts and adjacent test doubles changed.

**Implementation Review (2026-06-14):**

- Verdict: pass.
- Findings: no blocking findings after the metadata-only revision-history correction.
- Scope stayed inside Campaign Record framework-free service API, command/query/result/view/domain/SPI contracts, focused core tests, and throwing stubs in existing remote integration test doubles.
- Core remains free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, browser APIs, and provider calls.
- ADR-006 is preserved at the contract layer: save commands require a base draft revision, stale saves return an explicit conflict result, and the core does not model last-write-wins.
- ADR-007 is preserved at the contract layer: draft saves do not write publication state or official-record material.
- Privacy review passed: denied, invalid, stale, not-found, and unavailable outcomes avoid raw audio details, transcript text, submitted campaign-log edits, latest campaign-log content, provider payloads, prompts, private URLs, and storage keys.
- Persistence adapter implementation, SvelteKit remote command exposure, member-facing UI, final acceptance/security validation, and real-provider readiness remain correctly deferred to later Tasks or the tracked M001 release-readiness gap.

### US013-T002 - Persist Campaign-Log Draft Revisions And Latest Pointer

**Status:** Completed
**Linked User Story:** US-013
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Database implementation focus
**Relevant Installed Skills:** tdd
**Additional Concerns:** persistence correctness, migration safety, transactionality, fake/local parity, optimistic concurrency, redaction
**Context / Area:** `src/lib/server/modules/campaign-record/**`, relevant Drizzle schema/migrations, fake repositories, mapper tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; persistence proves draft revision storage over local/fake and Drizzle/PGlite paths, not real AI provider readiness.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral processing path remains unproven and tracked as a release-readiness gap.

**Goal:**
Implement Campaign Record persistence for campaign-log draft revision history, including atomic append and latest-draft-pointer advancement guarded by the submitted base revision.

**Scope:**

- Add Drizzle/Postgres schema and migrations for draft campaign-log revisions and latest saved revision state, or an equivalent normalized shape that preserves revision history and latest lookup.
- Store structured `campaign_log.v1` sections, uncertainties, source references, language, source transcript reference, created/saved actor, saved timestamp, and revision origin metadata without storing provider internals.
- Preserve or migrate compatibility from the existing current structured draft campaign-log tables without losing seeded/generated draft material.
- Implement a Drizzle repository for latest revision reads, revision metadata reads, and atomic save-if-base-is-latest behavior.
- Implement matching fake/local repository behavior for deterministic unit, integration, and browser tests.
- Ensure stale-base saves reject atomically without writing a new revision or advancing latest.
- Ensure successful saves are scoped to campaign/session and do not mutate existing published session records.
- Add or extend mappers so existing member session reads surface the latest saved draft revision rather than stale generated/current rows once revisions exist.
- Keep campaign-log content and submitted edit text out of logs, operational records, thrown errors, and diagnostics.

**Non-goals:**

- UI or remote driver implementation.
- Publication snapshot tables or official-version creation.
- Compare, restore, branch, merge, suggestion, comment, approval, or live collaboration storage.
- Session Processing/provider adapter changes.
- Real-provider validation.

**Dependencies:**

- `US013-T001`.
- Existing US-007 draft campaign-log persistence and fake/local seeded material.
- Existing published-record persistence and latest published record readers.

**Implementation Notes:**

- Use transactionally safe append/latest-pointer updates. A compare-and-update or equivalent row-count check is expected for stale rejection.
- Prefer additive migration/adapter compatibility over destructive replacement of existing US-007 tables.
- If initial generated drafts are synthesized as revision `r1`, make the behavior deterministic and documented in tests.
- Include migration fixture updates and PGlite/local Postgres validation when schema changes.

**Validation:**

- Integration tests proving:
  - migration applies and creates the expected revision/latest storage shape;
  - Drizzle repository reads an initial seeded/generated draft as latest revision;
  - Drizzle repository saves a new revision and advances latest when base is current;
  - Drizzle repository rejects stale base atomically and leaves latest unchanged;
  - another member/session read sees latest saved revision after save;
  - existing published record rows remain unchanged after draft saves;
  - fake/local repository matches Drizzle behavior for success, latest read, missing draft, and stale conflict;
  - campaign/session scoping prevents cross-campaign or cross-session leakage;
  - campaign-log content, transcript text, provider payloads, prompts, private URLs, and storage keys are absent from diagnostics.
- Run focused persistence integration tests, migration checks, `npm run check:boundaries`, and relevant `npm run test:integration` coverage.

**Definition of Done:**

- Campaign Record has durable draft campaign-log revision history and latest-pointer persistence.
- Save-if-base-is-latest is atomic in Drizzle and deterministic in fake/local adapters.
- Existing generated/seeded draft campaign logs remain readable through the latest-draft revision path.
- Published records remain stable after draft revisions are saved.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- The existing current-draft campaign-log tables may need compatibility mapping during the transition to revision history. Migration must avoid data loss and avoid changing product-visible content outside US-013 behavior.

**Implementation Result (2026-06-14):**

- Added `0008_us013_campaign_log_draft_revisions.sql` with Campaign Record-owned draft revision, revision section, revision section item, and latest revision pointer tables.
- Added matching Drizzle schema definitions and select types for campaign-log draft revisions.
- Extended the Campaign Record draft revision SPI so core-generated revision IDs are supplied to persistence adapters.
- Implemented Drizzle `getLatestDraftCampaignLogRevision` and `saveDraftCampaignLogRevision` behavior on the Campaign Record session-material repository.
- Implemented fake/local draft revision repository behavior with deterministic generated initial revision IDs and matching stale-save semantics.
- Reused the existing current structured draft campaign-log tables as compatibility state, but made latest saved revisions authoritative for session material reads once a latest revision pointer exists.
- Materialized the generated/current draft as the initial `generated` revision before first member save so later current-draft compatibility writes cannot erase the original generated revision history.
- Successful saves append a `member_saved` revision, update current draft compatibility rows, advance the latest pointer, and leave latest published session records unchanged.
- Stale saves return metadata-only `stale_draft_revision` results and do not insert a revision, advance the latest pointer, update current draft rows, or echo submitted campaign-log text.

**TDD / Test-First Evidence (2026-06-14):**

- Red: `npm run test:integration -- src/lib/server/modules/us013-campaign-log-draft-revision-persistence.integration.spec.ts` failed 7 tests before implementation because migration `0008_us013_campaign_log_draft_revisions.sql` did not exist and Drizzle/fake repositories did not implement `getLatestDraftCampaignLogRevision` or `saveDraftCampaignLogRevision`.
- Green: the same focused command passed with 1 file and 7 tests after adding the migration, schema, Drizzle adapter, fake/local adapter, mapper support, and core revision ID handoff.
- Review fix: implementation review found existing session material reads could still surface stale current-draft compatibility rows when revision rows existed. The adapters were updated so latest saved draft revision content overlays the draft campaign-log material when a latest pointer/saved revision exists, and the focused integration spec now proves a stale compatibility write cannot hide the saved revision.
- Validation cleanup: the first full `npm run validate` rerun failed in integration because older PGlite fixtures applied migrations only through `0007` while the shared Drizzle session-material reader now references the `0008` latest-revision table. The affected integration fixture migration arrays were updated to apply `0008`, after which full integration and the full validation gate passed.

**Validation Evidence (2026-06-14):**

- Passed: `npm run test:integration -- src/lib/server/modules/us013-campaign-log-draft-revision-persistence.integration.spec.ts` with 1 file and 7 tests.
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/campaign-log-draft-revision.service.spec.ts` with 1 file and 7 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries` with no dependency violations across 164 modules and 136 dependencies.
- Passed: `npm run test:coverage` with 16 unit test files and 121 tests; all-files coverage 88.17% statements, 79.01% branches, 86.64% functions, 88.1% lines.
- Passed: `npm run test:integration` with 20 files and 126 tests.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:skills`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Passed: `git diff --check`.
- Passed: changed-code scan for Mistral, Voxtral, `fetch(`, API keys, secrets, bearer tokens, provider payloads, prompts, storage keys, private URLs, console logging, and logger calls found no relevant matches; only `campaign_log.v1` schema literals matched the broad `log.` pattern.
- Not applicable: browser/component validation and real-provider validation for this Task because only Campaign Record persistence/fake adapters, core SPI ID handoff, mapper support, schema, and migration changed.

**Implementation Review (2026-06-14):**

- Verdict: pass after the session-material latest-revision overlay fix.
- Findings: one blocking task-scope gap was found and fixed before handoff: session material reads could have remained tied to stale current-draft compatibility rows even though revision reads were correct.
- Scope stayed inside Campaign Record core SPI/service ID handoff, Campaign Record server persistence/fake adapters, mapper/schema/migration files, and focused integration/core tests.
- Hexagonal boundaries remain intact: core owns the revision ID handoff and service contract, while Drizzle/fake persistence stays in server infrastructure.
- ADR-006 is preserved in persistence: saves compare the submitted base revision to the latest revision inside the save transaction and stale saves do not write new revision or latest-pointer state.
- ADR-007 is preserved: draft revision saves do not mutate published session record rows.
- Privacy review passed: stale, unavailable, missing-session, and denied handling do not add logs or diagnostics containing campaign-log content, submitted edits, transcript text, provider payloads, prompts, private URLs, or storage keys.
- Residual release-readiness risk remains unchanged: this Task proves local/fake and Drizzle persistence only; real Voxtral/Mistral Session Processing remains tracked as an M001 release-readiness gap.

### US013-T003 - Expose Draft Revision Read/Save Through SvelteKit Remote Drivers

**Status:** Completed
**Linked User Story:** US-013
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** sveltekit
**Relevant Installed Skills:** tdd
**Additional Concerns:** transport validation, access control, UI-safe error mapping, server-only wiring, privacy
**Context / Area:** `src/lib/modules/campaign-record/adapters/drivers/remote/**`, `src/lib/server/modules/campaign-record/wiring.ts`, remote integration tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; remote drivers expose Campaign Record draft revision behavior and do not call real providers.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral processing path remains unproven and tracked as a release-readiness gap.

**Goal:**
Expose latest campaign-log draft revision reads and save-revision commands through SvelteKit remote driver adapters with UI-safe result mapping and server-only composition.

**Scope:**

- Add remote query/command functions for reading latest campaign-log draft revision context and saving a draft revision.
- Validate transport input for campaign ID, session ID, base revision ID, and structured edited campaign-log payload before calling the core service.
- Extract the fake/local authenticated caller through the existing auth seam and delegate authorization to Campaign Record core.
- Map core success, invalid-input, access-denied, not-found, draft-unavailable, and stale-conflict outcomes into UI-safe remote results.
- Wire fake/local and Drizzle revision repositories through server-only composition.
- Ensure denied, invalid, stale, not-found, and unavailable responses do not expose campaign-log content, transcript text, revision payloads, provider payloads, prompts, raw-audio storage keys, private URLs, or unrelated campaign/session details.
- Preserve route/page composition boundaries; route files should consume remote data but not own save policy.

**Non-goals:**

- UI/editor controls.
- Publication or publish confirmation remote commands.
- Compare/restore, branch/merge, comments, suggestions, approval, live collaboration, provider diagnostics, or real-provider calls.
- New authentication provider integration beyond existing fake/local seam.

**Dependencies:**

- `US013-T001`.
- `US013-T002`.
- Existing session-material remote driver patterns.
- Existing Campaign Record server wiring.

**Implementation Notes:**

- Prefer extending the session-materials remote driver area unless a separate draft-revisions driver is clearer and still follows the same module boundary.
- Keep remote transport schemas in adapter code, not core.
- Keep concrete repositories and service composition under `$lib/server/modules/campaign-record/**`.

**Validation:**

- Remote integration tests proving:
  - invited member reads latest draft revision context;
  - invited member saves edited campaign-log payload and receives the new latest revision metadata;
  - another member reads the saved latest revision through the remote path;
  - unsaved local text is not represented remotely before save;
  - invalid input is rejected before private content lookup where practical;
  - non-member denial conceals draft content, editor payload, revision metadata, transcript content, and official-record content;
  - stale base maps to a conflict result without overwriting latest or echoing submitted content;
  - latest published record response remains stable after draft save.
- Run focused remote integration tests, `npm run check`, `npm run lint`, `npm run check:boundaries`, and relevant `npm run test:integration`.

**Definition of Done:**

- SvelteKit remote drivers expose UI-safe read/save revision operations for invited members.
- Remote results preserve Campaign Record core semantics and redaction.
- Server-only wiring composes fake/local and Drizzle revision repositories without leaking infrastructure into core or route UI.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- Remote payload size should stay reasonable for structured campaign-log sections. If large-form editing needs chunked field submission, route to architecture/product direction before adding a new transport model.

**Implementation Result (2026-06-14):**

- Added SvelteKit remote query/command exports for latest campaign-log draft revision reads and save-revision commands.
- Extended the session-materials remote adapter with transport parsing for `campaign_log.v1` edit payloads, base revision IDs, source references, confidence values, uncertainty notes, and all accepted MVP campaign-log sections.
- Remote handlers now validate read/save input before caller extraction, map fake/local authenticated callers through the existing auth seam, and delegate authorization, stale-save policy, invalid draft handling, and persistence to Campaign Record core.
- Remote result mapping now returns UI-safe latest revision views, metadata-only revision history, stale-conflict metadata, access-denied, invalid-input, not-found, and draft-unavailable outcomes.
- Server-only Campaign Record wiring now composes fake/local and Drizzle draft revision repositories plus deterministic fake/local revision IDs for remote integration tests.
- Denied and stale paths do not echo submitted campaign-log edits, latest campaign-log content, transcript content, provider payloads, prompts, raw-audio storage keys, or private URLs.

**TDD Evidence (2026-06-14):**

- Red: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` failed with missing `readLatestCampaignLogDraftRevision` and `saveCampaignLogDraftRevision` remote exports/handler methods.
- Green: the same focused command passed with 1 file and 24 tests after adding the remote functions, adapter parsing/result mapping, server wiring, and fake/local read/save path.
- Refactor: campaign-log-specific remote failures were separated from the existing transcript failure union after `npm run check` exposed an accidental widening in `session-draft-transcript.svelte`.

**Validation Evidence (2026-06-14):**

- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` with 1 file and 24 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries` with no dependency violations across 164 modules and 136 dependencies.
- Passed: `npm run test:integration` with 20 files and 130 tests.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:skills`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`. Coverage stayed at 88.17% statements, 79.01% branches, 86.64% functions, and 88.1% lines; integration stayed at 20 files and 130 tests.
- Passed: `git diff --check`.
- Passed with expected redaction-list match only: changed-code scan for Mistral, Voxtral, `fetch(`, API keys, secrets, bearer tokens, provider payloads, prompts, storage keys, private URLs, console logging, logger calls, raw audio, transcript content, and campaign-log content. The only match was the test redaction keyword `prompt`.
- Not applicable: browser/component validation and real-provider validation for this Task because no member-facing editor UI or provider adapter changed.

**Implementation Review (2026-06-14):**

- Verdict: pass.
- Scope stayed inside the SvelteKit remote driver, focused remote integration tests, and server-only Campaign Record wiring.
- Hexagonal boundaries remain intact: remote functions validate/translate transport and call the Campaign Record service API; concrete fake/local and Drizzle repositories remain in server-only wiring; core does not import SvelteKit, Drizzle, providers, `$lib/server/**`, route code, or UI code.
- ADR-006 is preserved at the remote boundary: saves require a base revision and stale saves map to an explicit conflict result without overwriting latest.
- ADR-007 remains preserved: remote draft saves do not publish or mutate official session records.
- Privacy review passed for the changed surface: denied, invalid, stale, not-found, and unavailable remote paths avoid private campaign-log content, submitted edits, transcript content, provider payloads, prompts, private URLs, raw-audio storage keys, and unrelated campaign/session details.
- The M001 real Voxtral/Mistral provider-readiness gap remains unchanged and tracked outside this independent User Story work.

### US013-T004 - Build Member-Facing Campaign-Log Draft Editor

**Status:** Completed
**Linked User Story:** US-013
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** sveltekit, shadcn-svelte
**Additional Concerns:** accessibility, mobile behavior, unsaved local state, stale-conflict posture, privacy, no publication controls
**Context / Area:** `src/lib/components/campaign-record/**`, session workspace route composition, route/browser tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; UI validation uses seeded/fake draft campaign-log revision data and existing local read/save wiring.
**Fake/local-only Remainder:** M001 real provider processing path remains unproven and tracked as a release-readiness gap.

**Goal:**
Turn the US-012 draft campaign-log review surface into a member-facing editor where explicit save creates a new latest saved draft revision for the table.

**Scope:**

- Reuse the existing app-owned draft campaign-log section hierarchy as the editor surface.
- Render latest saved draft revision metadata, base revision context, draft/non-official framing, and compact saved-revision orientation.
- Provide editable controls for all accepted MVP sections in stable order, including explicit empty-section editing.
- Preserve source references, confidence, involved names, and uncertainty notes as read-only review support unless the core save payload intentionally edits them.
- Maintain local unsaved state until explicit save; unsaved changes must not be sent or represented as saved content before save.
- Provide save, discard-local-changes, save-pending, save-success, validation-error, unavailable, denied, and minimal stale-conflict states.
- On stale conflict, preserve local editor text and avoid overwrite language; richer rebase/reload acceptance remains for US-014.
- Ensure another invited member opening or reloading after save sees the latest saved draft revision.
- Keep transcript support below the campaign-log editor and keep latest official record visually separate and stable.
- Ensure no publish, approval, compare, restore, branch, merge, comment, suggestion, provider diagnostic, real-time collaboration, or official-version controls are introduced.
- Ensure mobile layout has no horizontal overflow, readable editor fields, reachable save/discard controls, and no overlapping status text.

**Non-goals:**

- Rich stale-save resolution workflow beyond safe conflict posture.
- Publication confirmation or official-version creation.
- Compare/restore, branch/merge, comments, suggestions, approvals, live cursors, provider diagnostics, admin controls, or real-provider calls.
- Transcript correction or speaker-label mapping changes except coexistence validation.

**Dependencies:**

- `US013-T003`.
- US-013 story design.
- Existing US-012 campaign-log review surface.
- Existing US-009/US-010/US-011 transcript support tools.

**Implementation Notes:**

- Keep route/page components as composition surfaces; editor behavior should live in app-owned campaign-record presentation components.
- Use Svelte 5 state patterns for local draft form state and save status.
- Use existing app-owned UI primitives and shadcn-svelte-backed controls where appropriate.
- Avoid autosave in M001; save must be explicit.
- Do not log edited campaign-log content from client or server error handling.

**Validation:**

- Component tests for:
  - latest saved draft revision metadata and draft/non-official framing;
  - all accepted MVP sections editable in stable order, including empty sections;
  - unsaved local state appears after edits and save is disabled/inactive before edits;
  - discard affects local unsaved edits only;
  - save pending prevents duplicate submits;
  - save success clears unsaved state and updates latest revision metadata;
  - validation error preserves local text;
  - stale conflict preserves local text and avoids overwrite/last-write-wins language;
  - source/reference metadata remains review support and no provider internals appear;
  - no publish/approval/compare/restore/branch/merge/comment/suggestion/provider diagnostic controls appear;
  - denied and unavailable states hide campaign-log content, editor text, revision metadata, transcript content, and official-record content.
- Browser/E2E validation proving:
  - invited member edits and saves a new campaign-log draft revision;
  - another invited member later sees the latest saved draft;
  - unsaved local edits are not visible to another member before save;
  - saving a draft revision does not mutate latest official record content;
  - non-member direct paths hide private campaign-log/editor/revision/transcript/official content;
  - mobile viewport has no horizontal overflow and reachable save/discard controls.
- Run focused component/browser checks plus `npm run validate:browser` when browser behavior is implemented.

**Definition of Done:**

- Invited members can edit campaign-log sections and explicitly save a new draft revision.
- Saved revision content becomes the latest saved draft for later invited-member reads.
- Unsaved edits remain local until save, and conflict/error states preserve local text.
- Published/official record content remains separate and stable.
- The UI remains accessible, mobile-safe, and aligned with `docs/work/M001-US-013/DESIGN.md`.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- The current draft campaign-log component may need careful decomposition to keep review, edit, and support metadata readable without turning the session workspace into a dense generic form.

**Implementation Result (2026-06-14):**

- Extended the app-owned `SessionDraftCampaignLog` surface from read-only review into an explicit latest-saved-draft editor when draft revision read/save remotes are provided.
- Added local editable form state for all accepted MVP campaign-log sections, including recap, populated item sections, and explicit empty-section notes.
- Added latest saved draft metadata, compact revision history orientation, save/discard controls, save-pending, save-success, validation-error, draft-unavailable, and stale-conflict feedback.
- Saves now submit the opened latest draft revision as the base revision, preserve source references, confidence, involved names, uncertainty notes, transcript reference metadata, language, and non-official draft state, and create a new saved revision only through the remote save command.
- Unsaved local edits remain local until explicit save; discard resets local text without calling the remote command.
- Stale conflicts preserve local editor text and avoid overwrite/last-write-wins language.
- The session workspace wires the editor to the completed latest-draft read/save remotes while keeping transcript support below the campaign-log editor and the latest official record visually separate.
- Existing session-material component tests now inject fake draft-revision remotes so component tests do not call SvelteKit remote query proxies outside the app runtime.
- No publish, approval, compare, restore, branch, merge, comment, suggestion, provider diagnostic, real-time collaboration, or real-provider controls were introduced.

**TDD / Regression Evidence (2026-06-14):**

- Red: focused component behavior was added before implementation for latest saved draft metadata, unsaved local edits, explicit save, discard, validation error, stale conflict, editable item sections, and explicit empty sections; the initial focused component run failed because the editor controls and revision state did not exist.
- Green: `npm run test:component -- src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts` passed with 1 file and 15 tests after adding the editor surface.
- Review red: implementation review found existing loot/reward items rendered as editable fields but did not update `lootRewards`. A new regression test failed with 1 failed test because the save button stayed disabled after editing an existing loot/reward item.
- Review green: the same focused command passed with 1 file and 16 tests after adding the missing `campaign-log-loot` item-update branch.
- Refactor/cleanup: full component validation initially failed because `SessionMaterials` tests mounted default SvelteKit remotes outside an app runtime; injecting fake draft-revision remotes in those component tests restored presentation-boundary validation without changing production defaults.

**Validation Evidence (2026-06-14):**

- Passed: `npm run test:component -- src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts` with 1 file and 16 tests.
- Passed: `npm run test:component` with 5 files and 60 tests.
- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts` with 21 tests, including the US-013 invited-member save/latest-draft multi-member flow and existing non-member concealment flows.
- Passed: `npm run validate:browser`, including all component tests and all Playwright E2E tests.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:skills`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Passed: `npm run check:boundaries` with no dependency violations across 164 modules and 136 dependencies.
- Passed: `npm run test:coverage` with 16 unit test files and 121 tests; coverage stayed at 88.17% statements, 79.01% branches, 86.64% functions, and 88.1% lines.
- Passed: `npm run test:integration` with 20 files and 130 tests.
- Passed: `git diff --check`.
- Passed with no matches: changed-code scan for Mistral, Voxtral, `fetch(`, API keys, secrets, bearer tokens, provider payloads, prompts, storage keys, private URLs, console logging, logger calls, raw audio, transcript content, and campaign-log content.
- Not applicable: migration checks and real-provider validation for this Task because only member-facing Svelte presentation, component tests, route E2E coverage, and existing remote wiring composition changed.

**Implementation / Product-Surface Review (2026-06-14):**

- Verdict: pass after the review-found existing loot/reward item editing bug was fixed and validated.
- Scope stayed inside app-owned Campaign Record presentation components, their component tests, the session workspace composition component, and the campaign-session Playwright route tests.
- Svelte/SvelteKit boundaries remain intact: UI components consume UI-safe remote response types and injected remote functions; they do not import server-only modules, Drizzle, provider SDKs, Campaign Record core, or infrastructure adapters.
- shadcn-svelte primitives remain in the presentation layer; no UI primitive imports leak into core/application/persistence/provider code.
- US-013 design intent is preserved: campaign log remains the primary material, the draft is clearly non-official, the transcript stays supporting material below, existing official record content remains stable, and revision saving is explicit sequential editing rather than autosave or real-time collaboration.
- Privacy review passed for the changed surface: non-member Playwright paths continue to hide private campaign-log review affordances, and changed UI/test code does not add provider calls, secrets, raw-audio URLs, storage keys, transcript-content logs, campaign-log-content logs, prompts, or provider diagnostics.
- The M001 real Voxtral/Mistral provider-readiness gap remains unchanged and tracked outside this independent User Story work.

### US013-T005 - Add US-013 Acceptance, Security, And Validation Evidence

**Status:** Completed
**Linked User Story:** US-013
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Validation and security evidence
**Relevant Installed Skills:** review, handoff-writer
**Additional Concerns:** acceptance evidence, privacy/redaction, product-surface review, lifecycle state, release-readiness tracking
**Context / Area:** `docs/work/M001-US-013/TASKS.md`, `docs/STATE.md`, focused validation artifacts
**Release-readiness Impact:** Tracks gap for later gate
**Real-path Evidence:** Not applicable to US-013 final validation unless a later accepted task explicitly adds real-provider testing. This task must keep the M001 real-provider readiness gap visible.
**Fake/local-only Remainder:** Real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and gated/cost-capped real-provider validation remain unproven until planned by a later release-readiness workflow.

**Goal:**
Record final US-013 acceptance, security/privacy, product-surface, validation, review, and lifecycle evidence.

**Scope:**

- Prove `AC1`: invited member edits and saves a draft campaign log, creating a new draft revision that becomes latest.
- Prove `AC2`: another invited member later sees the latest saved draft.
- Prove `AC3`: corrected saved draft content is available as the latest saved draft for later publication without publishing in US-013.
- Prove unsaved local edits are not visible to another member before save.
- Prove stale-base save attempts do not overwrite latest saved draft and preserve local editor text at the UI boundary.
- Prove saving a draft revision does not mutate transcript text, latest official record content, existing published versions, or raw-audio references.
- Prove non-member/unauthenticated paths do not expose campaign-log content, editor payload, revision metadata, transcript content, section details, source references, or official-record content.
- Prove US-013 does not add publish, approval, compare, restore, branch, merge, comment, suggestion, provider diagnostic, or real-time collaboration controls.
- Run focused core, persistence, remote, component, and browser validation added by `US013-T001` through `US013-T004`.
- Run import-boundary, coverage, integration, migration, browser, and build validation expected by changed surfaces.
- Perform implementation and product-surface review.
- Update lifecycle docs and commit after review/validation pass.

**Non-goals:**

- New product scope.
- New architecture decisions.
- Real-provider tests.
- Publication validation beyond proving draft saves do not mutate official records.
- Rich stale-save conflict workflow beyond the minimal no-overwrite/no-discard evidence needed by US-013 and ADR-006.

**Dependencies:**

- `US013-T004`.
- All relevant validation evidence from `US013-T001` through `US013-T004`.

**Implementation Notes:**

- Include no-real-provider evidence for touched lines and changed modules because this story sits near provider-produced campaign-log material.
- Include migration evidence if `US013-T002` adds schema.
- Keep validation notes concise and evidence-based.
- Do not advance to `US-014` until review, handoff/state update, commit, and runtime/context cleanup are complete.

**Validation:**

- Focused tests from `US013-T001` through `US013-T004`.
- `npm run check`.
- `npm run lint`.
- `npm run check:boundaries`.
- `npm run test:coverage`.
- `npm run test:integration`.
- Migration/PGlite checks relevant to new revision tables.
- `npm run validate:browser`.
- `npm run validate`.
- Changed-code no-real-provider and redaction scans for provider calls, API keys, auth headers, prompts, raw provider payloads, raw-audio URLs, storage keys, transcript content, and campaign-log content in logs/diagnostics.

**Definition of Done:**

- US-013 acceptance criteria are backed by fresh automated validation evidence.
- Security/privacy evidence proves denied and failure paths do not leak private campaign materials.
- Product-surface review confirms the editor matches US-013 design and preserves campaign-log primacy, transcript support, mobile safety, and no-publication scope.
- Lifecycle state, task evidence, milestone/story status as appropriate, and handoff notes are updated.
- M001 real-provider release-readiness gap remains visible and unclosed unless a separate accepted real-provider readiness task has actually provided gated provider evidence.

**Risks / Assumptions:**

- Full `npm run validate` and `npm run validate:browser` may be slower after new E2E and migration coverage. Do not replace them with only focused checks for final story evidence unless a blocking infrastructure issue is documented.

**Final Acceptance Evidence (2026-06-14):**

- `AC1` passed: focused core, persistence, remote, component, and Playwright coverage prove an invited member can edit and save a draft campaign log, producing a new latest saved draft revision.
- `AC2` passed: remote and Playwright coverage prove another invited member later reads the latest saved draft revision.
- `AC3` passed: component, remote, persistence, and Playwright coverage prove corrected saved draft content remains available as the latest saved draft for later publication without publishing in US-013.
- Unsaved-local behavior passed: component and Playwright coverage prove local edits are not sent or visible to another member before explicit save.
- Stale-save posture passed for US-013 scope: core, persistence, remote, and component tests prove stale saves do not advance latest, do not echo submitted campaign-log content, and preserve local editor text at the UI boundary. Richer stale-conflict product behavior remains in US-014.
- Publication boundary passed: persistence, remote, component, and Playwright coverage prove draft saves do not mutate the latest official record, existing published record content, transcript text, or raw-audio references.
- Scope guard passed: component and Playwright coverage prove US-013 did not add publish, approval, compare, restore, branch, merge, comment, suggestion, provider diagnostic, or real-time collaboration controls.

**Validation Evidence (2026-06-14):**

- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/campaign-log-draft-revision.service.spec.ts` with 1 file and 7 tests.
- Passed: `npm run test:integration -- src/lib/server/modules/us013-campaign-log-draft-revision-persistence.integration.spec.ts` with 1 file and 7 tests; this includes the US-013 PGlite migration/table-shape check.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` with 1 file and 24 tests.
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-draft-campaign-log.svelte.spec.ts` with 1 file and 16 tests.
- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts` with 21 tests.
- Passed: `npm run validate:browser`, including 5 component files with 60 tests and 21 Playwright tests.
- Passed: `npm run validate`, including `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:skills`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
- Passed: `npm run check:boundaries` with no dependency violations across 164 modules and 136 dependencies.
- Passed: `npm run test:coverage` with 16 unit test files and 121 tests; coverage stayed at 88.17% statements, 79.01% branches, 86.64% functions, and 88.1% lines.
- Passed: `npm run test:integration` with 20 files and 130 tests.
- Passed: `git diff --check b9f2152..HEAD`.
- Passed with expected test/redaction text only: story source-diff scan from `b9f2152..HEAD` for Mistral, Voxtral, `fetch(`, API keys, secrets, bearer tokens, provider payloads, prompts, storage keys, private URLs, console logging, logger calls, raw audio, transcript content, and campaign-log content. Matches were the redaction keyword `prompt` and test names asserting campaign-log content is not exposed.
- Not applicable: real-provider validation for US-013 because the story edits already-produced or seeded Campaign Record draft campaign-log material. The M001 real Voxtral/Mistral provider-readiness gap remains tracked and unclosed.

**Security / Privacy Review (2026-06-14):**

- Verdict: pass.
- Non-member and denied paths were covered at core, remote, and Playwright levels and do not expose campaign-log content, submitted editor payload, revision metadata, transcript content, source-reference details, official-record content, raw-audio URLs, storage keys, provider payloads, prompts, or private URLs.
- Stale-save paths return metadata-only latest-revision context and do not echo submitted local campaign-log text or latest campaign-log content.
- No new logging, console output, provider calls, storage-key exposure, raw-audio URL exposure, or provider diagnostic UI was added by US-013.
- Campaign Record, Membership and Access, and Session Processing boundaries remain intact: Session Processing is not changed by US-013, Membership and Access remains the authorization source, and Campaign Record owns draft revision storage/editing.

**Product-Surface Review (2026-06-14):**

- Verdict: pass.
- The campaign log remains the primary session memory artifact; the transcript remains supporting material below it.
- The editor clearly frames the material as a latest saved draft and not official.
- Explicit save/discard controls preserve local unsaved state and avoid autosave.
- Mobile Playwright coverage passed with no horizontal overflow.
- Official record content stays separate and stable after draft saves.
- Stale conflict copy avoids overwrite/last-write-wins language and preserves local text; richer conflict handling is correctly left for US-014.

**Lifecycle Handoff (2026-06-14):**

- US-013 is implemented with all five Tasks complete and committed through `US013-T004`; this final T005 commit records acceptance/security/product-surface evidence.
- M001 milestone and US-013 story status are updated to `implemented`.
- Next lifecycle action is `US-014 - Prevent Silent Draft Overwrites` story-level product direction/design before task breakdown.
- M001 real-provider release-readiness remains open: real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and gated/cost-capped real-provider validation are still not implemented and must be closed or explicitly deferred before claiming M001 release readiness.
