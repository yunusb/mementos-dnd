# Tasks - US-015 Publish an Official Session Record Version

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-015 - Publish an Official Session Record Version](../../product/milestones/M001/user-stories/US-015-publish-an-official-session-record-version.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design: [US-015 Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-006](../../decisions/ADR-006-use-optimistic-concurrency-for-campaign-log-draft-saves.md), [ADR-007](../../decisions/ADR-007-snapshot-campaign-log-and-transcript-on-publication.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-017](../../decisions/ADR-017-adopt-shadcn-svelte-ui-foundation.md)

## Acceptance Criteria Map

- `AC1`: Given a saved draft campaign log exists, when an invited table member confirms publication through a confirmation that identifies the official table-visible record, then a published session record version is created.
- `AC2`: Given a published session record version is created, when the campaign is viewed, then that version becomes the latest official session record.
- `AC3`: Given a session record is published, when the table views it, then the published version number is visible.
- `AC4`: Given Alice has unsaved edits while Bob publishes, when Bob confirms publication, then the published version snapshots the latest saved draft and Alice's unsaved edits remain unpublished in her editor.
- `AC5`: Given any invited table member confirms publication, when the session has a saved draft, then publication is allowed.

## Review Status

- Task breakdown drafted on 2026-06-14.
- Task breakdown reviewed on 2026-06-14.
- Task breakdown verdict: pass.
- `US015-T001` implementation reviewed on 2026-06-14.
- `US015-T001` implementation verdict: pass.
- `US015-T002` implementation reviewed on 2026-06-14.
- `US015-T002` implementation verdict: pass.
- `US015-T003` implementation reviewed on 2026-06-14.
- `US015-T003` implementation verdict: pass.
- `US015-T004` implementation and product-surface review completed on 2026-06-14.
- `US015-T004` implementation verdict: pass.
- `US015-T005` final acceptance/security validation and lifecycle review completed on 2026-06-14.
- `US015-T005` implementation verdict: pass.
- US-015 status: implemented.
- Recommended next step: route to `product-direction` for `US-016 - Start a Correction Draft From the Latest Published Record` story design before task breakdown.

## Task Overview

| ID         | Task                                                             | Primary Skill / Focus            | Status  | Depends On              | Validation                                                                          |
| ---------- | ---------------------------------------------------------------- | -------------------------------- | ------- | ----------------------- | ----------------------------------------------------------------------------------- |
| US015-T001 | Define Campaign Record publication contracts                     | tdd                              | Completed | US-013, US-014, DESIGN  | Campaign Record core tests                                                          |
| US015-T002 | Persist published versions and snapshot boundaries               | Database implementation focus    | Completed | US015-T001              | Drizzle/fake repository, migration, and snapshot stability integration tests         |
| US015-T003 | Expose publication through SvelteKit remote drivers              | sveltekit                        | Completed | US015-T001, US015-T002  | Remote-driver and access-control integration tests                                  |
| US015-T004 | Build member-facing publication confirmation and official record UI | svelte-5                         | Completed | US015-T003, DESIGN      | Component and browser validation                                                    |
| US015-T005 | Add US-015 acceptance, security, and validation evidence          | Validation and security evidence | Completed | US015-T004              | Focused acceptance, boundary, coverage, integration, browser, build, and scan gates |

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

Each implementation Task should finish with implementation review, task/state documentation updates, a commit, and cleanup of any required local runtime before advancing `docs/STATE.md` to the next Task.

## Release-Readiness Review

- US-015 remains independently valid with seeded latest saved draft revisions, seeded supporting transcript state, seeded membership, and fake/local adapters.
- Publication is Campaign Record behavior and does not require real provider calls.
- The M001 real Voxtral/Mistral provider-readiness gap remains tracked in `docs/STATE.md` and is not closed by this Task set.

## Task Breakdown Review (2026-06-14)

**Verdict:** Pass.

**Scope reviewed:** US-015 acceptance-criteria traceability, reviewed story design, ADR-007 publication snapshot boundaries, ADR-006/US-014 stale-save posture, Campaign Record ownership, Membership and Access authorization, UI confirmation state, validation expectations, privacy/redaction posture, and release-readiness separation.

**Findings:** No blocking findings.

**Traceability:**

- `AC1` is covered by publication core contracts in `US015-T001`, durable publish/snapshot persistence in `US015-T002`, remote confirmation exposure in `US015-T003`, member-facing confirmation UI in `US015-T004`, and final acceptance validation in `US015-T005`.
- `AC2` is covered by latest official record read/update behavior in `US015-T001`/`US015-T002`, remote mapping in `US015-T003`, UI/browser validation in `US015-T004`, and final evidence in `US015-T005`.
- `AC3` is covered by version-number contracts, persistence, remote responses, latest official record UI, and browser validation.
- `AC4` is covered by the publish command's source draft revision requirement, no client campaign-log payload, latest saved draft snapshotting, and multi-member browser validation.
- `AC5` is covered by Campaign Record publication authorization through Membership and Access and remote/browser tests for multiple invited members.

**Boundary review:**

- Campaign Record owns publication readiness, official-version creation, published version history, source draft revision validation, and snapshot state.
- Membership and Access remains the authorization source before exposing or mutating draft, transcript, publication, or official-record material.
- Session Processing is not changed by US-015; publication snapshots already-produced Campaign Record materials.
- ADR-007 is binding: publication snapshots the latest saved campaign-log draft revision and stable supporting transcript state, excludes raw audio, and never mutates older published versions.
- ADR-006/US-014 remain binding: local unsaved text and stale draft-save conflicts cannot become publication inputs or last-write-wins behavior.
- Correction drafts, compare/restore, approval workflows, comments/suggestions, deletion of published versions, public sharing, admin controls, provider diagnostics, and real provider calls remain out of scope.

**Validation review:**

- TDD is required for `US015-T001` because it changes framework-free Campaign Record application behavior, authorization, source-revision concurrency, snapshot preconditions, and UI-safe result contracts.
- Persistence and fake/local parity validation is represented in `US015-T002`, including version allocation, source revision checking, snapshot stability, raw-audio exclusion, and immutable older versions.
- Access-controlled remote command/query validation is represented in `US015-T003`.
- Product-surface, accessibility, mobile, pending, success, unavailable, source-changed, denied-state, and no-approval/no-merge/no-correction validation is represented in `US015-T004`.
- Acceptance, no-real-provider, redaction, coverage, integration, browser, build, review, handoff, and lifecycle evidence is represented in `US015-T005`.

**Release-readiness review:**

- US-015 remains independently valid with seeded latest saved draft revisions, seeded supporting transcript state, and fake/local adapters.
- The M001 real Voxtral/Mistral provider-readiness gap remains tracked in `docs/STATE.md` and is not closed by this task set.

**Residual risks / assumptions:**

- Existing published-record persistence is summary-oriented. `US015-T002` must preserve current latest official reads while adding durable snapshot data required by ADR-007.
- If supporting transcript snapshot/reference semantics prove insufficiently specified by ADR-007 during implementation, pause and route to `architecture-direction` before inventing a persistence shortcut.

## Tasks

### US015-T001 - Define Campaign Record Publication Contracts

**Status:** Completed
**Linked User Story:** US-015
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
**Primary Skill / Focus:** tdd
**Additional Concerns:** authorization, publication source confirmation, snapshot boundaries, idempotency/concurrency, privacy, redaction
**Context / Area:** `src/lib/modules/campaign-record/core/**`
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; US-015 publishes Campaign Record draft material and does not call real providers.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and cost-capped real-provider validation remain unproven.

**Goal:**
Add framework-free Campaign Record service contracts for reading publication readiness and publishing the confirmed latest saved campaign-log draft as an immutable official session record version.

**Scope:**

- Add core-owned publication command/query/result/view types.
- Expose service API operations needed by the UI to read publication readiness and confirm publication.
- Authorize publication for invited table members through Membership and Access before loading private draft, transcript, or official-record content.
- Require the publish command to name the source saved draft revision shown in confirmation so a changed latest draft returns a refresh/reconfirm result instead of silently publishing a different draft.
- Publish from the latest saved draft revision only; do not accept campaign-log content from the client command.
- Require stable supporting transcript snapshot/reference state before publication, per ADR-007.
- Return UI-safe success, access-denied, not-found, draft-unavailable, transcript-unavailable, source-draft-changed, and invalid-input outcomes.
- Return a published record view with visible version number, publication metadata, source draft revision ID, and official campaign-log content only after authorized success.
- Keep existing published versions immutable and model publication as creating a new version, not mutating a previous version.
- Keep raw audio out of the published-version snapshot.
- Keep campaign-log content, transcript content, provider payloads, prompts, raw-audio storage keys, private URLs, and local unsaved editor text out of denied/error/operational results.

**Non-goals:**

- Drizzle schema/migration implementation.
- Remote-function transport.
- UI confirmation controls.
- Correction drafts from published records, approvals, comments, suggestions, compare/restore, branch/merge, deletion of published versions, public sharing, provider diagnostics, admin controls, or real provider calls.

**Dependencies:**

- Completed US-013 latest saved draft revision contracts.
- Completed US-014 stale-save protection.
- US-015 story design.
- ADR-007 publication snapshot boundaries.
- Existing Campaign Record access-gated reads and Membership and Access policy.

**Implementation Notes:**

- Prefer a Campaign Record-owned publication repository SPI that can atomically allocate the next version and store the snapshot in later adapter Tasks.
- Reuse core-owned `campaign_log.v1` draft campaign-log contracts for the source snapshot.
- Treat the source draft revision ID as a confirmation token, not a content payload.
- If publication observability is added at the core boundary, log identifiers, source revision, version number, actor, timestamp, and failure class only, not content.

**Validation:**

- TDD core/application tests for:
  - invited member reads publication readiness with latest saved draft metadata, latest official version metadata, next version number, and supporting transcript availability;
  - invited member publishes after confirming the latest saved draft revision;
  - success returns visible official version number and publication metadata;
  - another invited member can publish when a saved draft exists;
  - command contains no campaign-log payload and does not publish local unsaved editor text;
  - changed latest draft revision returns a source-draft-changed result without publishing;
  - missing draft, missing session, and missing supporting transcript return UI-safe outcomes;
  - non-member/unauthenticated publication denial does not load or reveal private draft, transcript, revision, or official-record content;
  - existing published versions remain stable after a new version is created;
  - raw audio is not part of publication output.
- Run focused Campaign Record core tests and `npm run test:coverage` after framework-free core changes.

**Definition of Done:**

- Campaign Record exposes framework-free publication readiness and publish confirmation contracts through its service API.
- Publication can only snapshot the confirmed latest saved draft revision and stable supporting transcript state.
- Core results are UI-safe and protect denied/not-found/unavailable/source-changed paths.
- Core remains free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser APIs.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- Existing published-record domain shape is summary-oriented. T001 may need to introduce a richer official record view while keeping compatibility with current latest-published reads.
- If supporting transcript snapshot/reference semantics need a new architecture decision beyond ADR-007, pause and route to `architecture-direction`.

**Implementation Notes (2026-06-14):**

- Added Campaign Record core publication readiness and publish confirmation operations to the service API.
- Added core-owned publication command, query, result, view, domain, ID, and repository SPI contracts.
- Publication readiness exposes latest saved draft metadata, latest official summary, next version number, and a supporting transcript snapshot/reference ID.
- Publish confirmation accepts only the source saved draft revision ID, not campaign-log content, and passes record ID, actor, and timestamp to the publication repository.
- Core maps source-draft-changed, missing session, missing draft, missing supporting transcript, invalid source, and access-denied paths to UI-safe results.
- Published version views include visible version number, official record metadata, body, publishing actor, source draft revision ID, and supporting transcript snapshot/reference ID.
- Affected remote integration test service doubles were extended with throwing publication stubs to keep existing tests scoped after the service API grew.

**TDD / Validation Evidence (2026-06-14):**

- Red: `npm run test:unit -- src/lib/modules/campaign-record/core/session-record-publication.service.spec.ts` failed 5 tests because `readSessionPublicationReadiness` and `publishSessionRecord` did not exist on the service API.
- Green: `npm run test:unit -- src/lib/modules/campaign-record/core/session-record-publication.service.spec.ts` passed 9 tests after implementation and added validation coverage.
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core` passed 11 files / 94 tests.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-processing.integration.spec.ts` passed 2 files / 35 tests.
- Passed: `npm run check` reported 0 Svelte diagnostics.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries` reported no dependency violations across 165 modules / 139 dependencies.
- Passed: `npm run test:coverage` passed 17 files / 130 tests with 87.94% statements, 78.84% branches, 86.27% functions, and 87.87% lines.
- Passed: `git diff --check`.
- Passed: changed-code provider/redaction scan over `git diff -- src` found no `voxtral`, `mistral`, API key/secret, private raw-audio, provider payload, prompt, or storage-key markers.

**Implementation Review (2026-06-14):**

- Verdict: pass.
- Scope matched `US015-T001`: framework-free Campaign Record contracts only; no Drizzle schema, remote driver, UI, provider, approval, correction, deletion, or public-sharing behavior was added.
- Hexagonal boundary passed: Campaign Record core remains free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser APIs.
- T001 did not close publication persistence; `US015-T002` now provides durable immutable snapshots, transactional version allocation, latest official record updates, raw-audio exclusion from stored snapshots, and fake/local plus Drizzle parity.
- T001 does not close the M001 real Voxtral/Mistral release-readiness gap.

### US015-T002 - Persist Published Versions And Snapshot Boundaries

**Status:** Completed
**Linked User Story:** US-015
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4
**Primary Skill / Focus:** Database implementation focus
**Relevant Installed Skills:** tdd
**Additional Concerns:** migration safety, transactionality, version allocation, immutable snapshots, fake/local parity, redaction
**Context / Area:** `src/lib/server/modules/campaign-record/**`, relevant Drizzle schema/migrations, fake repositories, mapper tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; publication persistence is local Campaign Record storage.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral processing path remains unproven and tracked as a release-readiness gap.

**Goal:**
Persist published session record versions with immutable campaign-log and supporting transcript snapshot/reference data, and provide fake/local parity for publication behavior.

**Scope:**

- Add or extend Drizzle/Postgres tables for published session record versions to store version number, publication metadata, source draft revision ID, immutable campaign-log snapshot, and stable supporting transcript snapshot/reference.
- Preserve compatibility with existing latest published record reads and seeded fixtures.
- Add repository implementation for publication readiness and publish confirmation SPIs from `US015-T001`.
- Allocate the next version number atomically per campaign/session.
- Ensure a changed source draft revision cannot be published under the old confirmation context.
- Ensure older published versions remain unchanged after later draft edits, transcript corrections, speaker-label changes, or subsequent publications.
- Ensure raw-audio references remain session-level materials and are not duplicated into published-version snapshots.
- Extend fake/local repositories with the same behavior for component/browser validation.
- Add mapper and migration fixture updates as needed.

**Non-goals:**

- Remote-function transport.
- UI publication controls.
- Real provider calls.
- Rich compare/restore/version-history UI.
- Correction drafts from published records.

**Dependencies:**

- `US015-T001`.
- Existing US-013 draft revision persistence and latest pointer behavior.
- Existing draft transcript persistence.
- Existing latest published record seed/read behavior.
- ADR-007.

**Implementation Notes:**

- Prefer transactional publication in the repository adapter so version allocation, source revision validation, and snapshot insert succeed or fail together.
- If the existing published-record table cannot safely hold structured snapshots, add owned tables for published campaign-log sections/items and transcript snapshot/reference metadata rather than overloading summary fields.
- Keep test fixture text out of operational logs and diagnostics.

**Validation:**

- Pragmatic test-first Drizzle/PGlite and fake repository integration tests for:
  - first publication creates version 1;
  - subsequent publication creates version 2 and keeps version 1 immutable;
  - latest official reader returns the newest version after publication;
  - publication stores source draft revision ID and stable transcript snapshot/reference;
  - raw audio is not copied into the published version;
  - source draft changed during confirmation returns a conflict/refresh result without inserting a version;
  - missing draft or supporting transcript returns unavailable without inserting;
  - later draft revision saves, transcript corrections, and speaker-label mappings do not mutate prior published snapshots.
- Run focused persistence integration, migration checks, `npm run check`, `npm run lint`, and `npm run check:boundaries`.

**Definition of Done:**

- Published versions are durable, versioned, immutable snapshots.
- Latest official record reads reflect the newest published version.
- Fake/local and Drizzle adapters exhibit matching publication behavior.
- Migration/schema changes are validated.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- Existing published-record seed data may be summary-only. Migrations and mappers must preserve current tests while enabling structured official snapshots.

**Implementation Notes (2026-06-14):**

- Added `0009_us015_publication_snapshots.sql` and matching Drizzle schema changes for published-version metadata: publishing actor, source draft revision ID, supporting transcript snapshot/reference ID, `campaign_log.v1` metadata, official-state check, and uncertainties.
- Added Campaign Record-owned published section and section-item snapshot tables keyed by published record ID so official versions can store structured campaign-log snapshots without overloading summary fields.
- Implemented `SessionPublicationRepository` in the Drizzle adapter with transactional publication: session existence check, latest saved draft resolution, source draft revision validation, supporting transcript availability check, next version allocation, published record insert, structured snapshot row insert, and latest official material availability.
- Implemented matching fake/local publication readiness and publish behavior so later component/browser validation can use the same adapter semantics without real providers.
- Preserved existing latest official record reads by mapping them from the newest persisted published record version.
- Updated integration migration fixtures to include the US-015 migration wherever the latest Campaign Record schema is exercised by PGlite.
- Publication persistence stores a stable supporting transcript snapshot/reference ID and excludes raw-audio columns from published-version tables; raw audio remains a session-level material.

**TDD / Validation Evidence (2026-06-14):**

- Red: `npm run test:integration -- src/lib/server/modules/us015-publication-persistence.integration.spec.ts` failed 11 tests before implementation because the US-015 migration columns/tables and publication repository methods did not exist.
- Green: `npm run test:integration -- src/lib/server/modules/us015-publication-persistence.integration.spec.ts` passed 12 tests after implementation, including Drizzle and fake parity, source-draft-changed rejection, supporting transcript unavailability, latest official reads, immutable snapshot behavior after later edits, direct Drizzle metadata/section/item row inspection, and raw-audio column exclusion.
- Passed: `npm run test:integration` passed 21 files / 143 tests.
- Passed: `npm run check` reported 0 Svelte diagnostics.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries` reported no dependency violations across 166 modules / 139 dependencies.
- Passed: `npm run test:coverage` passed 17 files / 130 tests with 87.94% statements, 78.84% branches, 86.27% functions, and 87.87% lines.
- Passed: `git diff --check`.

**Implementation Review (2026-06-14):**

- Verdict: pass.
- Scope matched `US015-T002`: persistence, migration, Drizzle/fake adapter behavior, server wiring, and migration fixture updates only; no remote driver, UI, provider, approval, correction, deletion, or public-sharing behavior was added.
- Hexagonal boundary passed: publication policy remains in Campaign Record core contracts from `US015-T001`, while Drizzle/fake persistence stays in driven adapters and server-only wiring composes the repository SPI.
- Snapshot review passed: publication records store source draft revision, publishing metadata, stable supporting transcript snapshot/reference, structured section/item rows, and latest official summary compatibility while leaving prior published versions unchanged after later draft/transcript edits.
- Privacy review passed for this Task scope: published-version tables do not duplicate raw-audio columns, validation results do not expose provider payloads or storage keys, and real provider calls remain out of scope.
- `US015-T003` now exposes these behaviors through SvelteKit remote drivers and proves denied/error payload redaction at the transport boundary.
- This Task does not close the M001 real Voxtral/Mistral release-readiness gap.

### US015-T003 - Expose Publication Through SvelteKit Remote Drivers

**Status:** Completed
**Linked User Story:** US-015
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC5
**Primary Skill / Focus:** sveltekit
**Relevant Installed Skills:** tdd
**Additional Concerns:** access control, transport validation, server-only wiring, privacy/redaction, fake/local auth
**Context / Area:** `src/lib/modules/campaign-record/adapters/drivers/remote/**`, `src/lib/server/modules/campaign-record/wiring.ts`, remote integration tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; remote drivers expose Campaign Record publication behavior and do not call providers.
**Fake/local-only Remainder:** M001 real provider processing path remains unproven and tracked as a release-readiness gap.

**Goal:**
Expose publication readiness and publish confirmation through SvelteKit remote driver adapters while preserving Campaign Record core ownership and Membership and Access authorization.

**Scope:**

- Add remote query/command functions for publication readiness and publish confirmation.
- Validate transport inputs before caller extraction where possible.
- Map fake/local authenticated callers through the existing auth seam.
- Delegate authorization, source revision validation, transcript prerequisites, version allocation, and snapshot behavior to Campaign Record core/adapters.
- Return UI-safe success, access-denied, not-found, draft-unavailable, transcript-unavailable, source-draft-changed, invalid-input, and unavailable outcomes.
- Wire fake/local and Drizzle publication repositories through server-only service composition.
- Ensure denied and failure paths do not expose draft content, transcript content, official-record content, provider payloads, prompts, raw-audio URLs, storage keys, private URLs, or local unsaved editor text.

**Non-goals:**

- UI controls.
- Schema/migration work beyond what `US015-T002` provides.
- Publication of client-submitted campaign-log content.
- Real provider calls.
- Approval, compare/restore, correction-draft, deletion, or public-sharing remotes.

**Dependencies:**

- `US015-T001`.
- `US015-T002`.
- Existing session-material remote driver patterns.

**Implementation Notes:**

- Keep remote functions outside `$lib/server`, under the existing Campaign Record remote driver area.
- Route all server-only composition through `$lib/server/modules/campaign-record/wiring.ts`.
- Preserve import-boundary rules: remote drivers may call server wiring, core must not import remote/server modules.

**Validation:**

- Remote integration tests for:
  - invited member reads publication readiness and confirms publication;
  - any invited member can publish;
  - non-member/unauthenticated publish and readiness paths are concealed and redacted;
  - invalid campaign/session/source revision input is rejected before sensitive reads;
  - changed source revision maps to a refresh/reconfirm result without publishing;
  - missing draft or transcript returns UI-safe unavailable results;
  - success updates latest official record response with version number.
- Run focused remote integration, `npm run check`, `npm run lint`, and `npm run check:boundaries`.

**Definition of Done:**

- SvelteKit remote drivers expose publication readiness and confirmation without owning business policy.
- Server-only wiring composes fake/local and Drizzle publication adapters.
- Remote denial and failure payloads remain redacted.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- Remote result shapes may need to include enough metadata for confirmation while avoiding official/draft content exposure on denied paths.

**Implementation Notes (2026-06-14):**

- Added `readSessionPublicationReadiness` as a SvelteKit remote `query` and `publishSessionRecord` as a remote `command` in the existing Campaign Record session-materials remote driver.
- Extended `createCampaignRecordRemoteHandlers` with publication input parsing, caller extraction, service delegation, and UI-safe result mapping.
- Publication readiness remote responses include campaign/session IDs, latest saved draft revision metadata, latest official record summary, next version number, and supporting transcript snapshot/reference ID.
- Publish remote responses accept only `sourceDraftRevisionId` as the confirmation token and return the new official published version with visible version number, body, publishing actor, source draft revision ID, and supporting transcript snapshot/reference ID.
- Denied, invalid-input, missing-session, draft-unavailable, supporting-transcript-unavailable, and source-draft-changed paths map to typed UI-safe codes without echoing draft, transcript, submitted source IDs on denial, provider payloads, prompts, raw-audio URLs, storage keys, or private URLs.
- Existing server-only Campaign Record wiring from `US015-T002` composes the fake/local and Drizzle publication repositories through the service API; the remote driver owns only transport validation and mapping.

**TDD / Validation Evidence (2026-06-14):**

- Red: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` failed 6 tests because publication remote exports and handler methods did not exist.
- Green: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` passed 31 tests after implementation, including export shape, invalid source input before caller extraction, member readiness and cross-member publish success, latest official read update, non-member and unauthenticated denial redaction, source-draft-changed mapping, and unavailable prerequisite mapping.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-processing.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-upload.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/vocabulary-hints.integration.spec.ts` passed 4 files / 58 tests.
- Passed: `npm run test:integration` passed 21 files / 149 tests.
- Passed: `npm run check` reported 0 Svelte diagnostics.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries` reported no dependency violations across 166 modules / 139 dependencies.
- Passed: `npm run test:coverage` passed 17 files / 130 tests with 87.94% statements, 78.84% branches, 86.27% functions, and 87.87% lines.
- Passed: `git diff --check`.
- Passed: production remote diff provider/redaction scan found no Voxtral, Mistral, API key/secret, provider payload, prompt, storage key, private URL, private raw-audio, or raw-audio reference markers.

**Implementation Review (2026-06-14):**

- Verdict: pass.
- Scope matched `US015-T003`: SvelteKit remote driver exports, transport validation, caller extraction, service delegation, result mapping, and focused remote integration tests only; no UI, schema, provider, approval, correction, deletion, or public-sharing behavior was added.
- Boundary review passed: remote functions remain under the Campaign Record driver adapter area and call the core service API through server-only wiring; core remains free of SvelteKit, `$app/server`, `$lib/server/**`, Drizzle, providers, and UI imports.
- Privacy review passed for this Task scope: invalid input is rejected before caller extraction where possible, denial/source-changed/unavailable paths do not echo private draft/transcript content or submitted source IDs on denial, and production remote code contains no provider or raw-audio/private-storage markers.
- `US015-T004` now covers the member-facing confirmation and official-record UI, including mobile and browser coverage for unsaved-local-edit exclusion.
- This Task does not close the M001 real Voxtral/Mistral release-readiness gap.

### US015-T004 - Build Member-Facing Publication Confirmation And Official Record UI

**Status:** Completed
**Linked User Story:** US-015
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** sveltekit, shadcn-svelte
**Additional Concerns:** accessibility, mobile behavior, local unsaved state, confirmation clarity, privacy, no approval/merge scope
**Context / Area:** `src/lib/components/campaign-record/**`, session workspace route composition, route/browser tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; UI validation uses seeded/fake publication data and existing local remote wiring.
**Fake/local-only Remainder:** M001 real provider processing path remains unproven and tracked as a release-readiness gap.

**Goal:**
Add the member-facing publication surface that lets an invited member confirm publishing the latest saved draft and then see the resulting latest official version.

**Scope:**

- Show a publication area near the latest saved draft context when publication readiness is available.
- Make clear which latest saved draft revision will be published and what official version number will be created.
- Show when unsaved local editor text is not included and direct the member to save first if they want those edits published.
- Provide an explicit confirmation that identifies the official table-visible record, source draft revision, next version number, supporting transcript snapshot/reference posture, raw-audio exclusion, and unsaved-local-edit exclusion.
- Show pending, success, unavailable, source-changed/refresh, validation, and denied states.
- Update the latest official record surface after successful publication, including visible version number and publication metadata.
- Keep existing draft editing, stale conflict, transcript support, and raw-audio surfaces separate.
- Keep mobile layout single-column with reachable confirmation actions and no horizontal overflow.
- Ensure no approval, DM-only gate, compare, restore, branch, merge, comment, suggestion, provider diagnostic, correction-draft, deletion, public-sharing, or real-time collaboration controls are introduced.

**Non-goals:**

- Rich version-history browsing beyond latest/compact orientation needed for US-015.
- Correction draft creation from a published record.
- Compare/restore, approvals, comments, suggestions, public sharing, deletion of published versions, admin controls, provider diagnostics, or real provider calls.

**Dependencies:**

- `US015-T003`.
- US-015 story design.
- Existing US-013 campaign-log draft editor and US-014 stale conflict behavior.

**Implementation Notes:**

- Keep route/page components as composition surfaces; publication behavior should remain in app-owned Campaign Record presentation components.
- Use Svelte 5 state patterns for confirmation, pending, success, refresh, and unavailable states.
- Avoid autosave or implicit publication.
- Do not log campaign-log or transcript content from client error handling.

**Validation:**

- Component tests for:
  - publication readiness copy and source latest draft metadata;
  - confirmation copy identifies official record, version number, source draft, transcript snapshot/reference posture, raw-audio exclusion, and unsaved-edit exclusion;
  - publish pending and success states;
  - source-changed/refresh and unavailable states;
  - unsaved local text remains local and is not represented as published;
  - latest official record section updates with visible version number;
  - no approval, DM-only gate, compare, restore, branch, merge, comment, suggestion, provider diagnostic, correction-draft, deletion, public-sharing, or real-time collaboration controls.
- Browser/E2E validation proving:
  - an invited member publishes after confirmation and another invited member sees the latest official version and version number;
  - Alice's unsaved local edits remain unpublished while Bob publishes the latest saved draft;
  - any invited member can publish when a saved draft exists;
  - previous official version content remains stable after a later publication;
  - non-member direct paths hide draft, transcript, revision, publication, and official-record content;
  - mobile viewport has no horizontal overflow and reachable confirmation actions.
- Run focused component/browser checks plus `npm run validate:browser`.

**Definition of Done:**

- Publication is visible, deliberate, and safe for invited members.
- Published versions show a visible version number and become the latest official record after success.
- Unsaved local editor text remains unpublished unless saved first.
- Published/official record content remains separate and stable.
- The UI remains accessible, mobile-safe, and aligned with `docs/work/M001-US-015/DESIGN.md`.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- Confirmation presentation can be modal, inline disclosure, or a dedicated confirmation route as long as it stays explicit, accessible, and aligned with the reviewed design.

**Implementation Notes (2026-06-14):**

- Added an app-owned `SessionPublicationPanel` that reads publication readiness, shows the next official version number, latest saved draft revision, latest official version metadata, supporting transcript snapshot/reference posture, raw-audio exclusion, and unsaved-local-edit exclusion.
- Implemented explicit inline confirmation for publishing the latest saved draft, with pending, success, source-draft-changed refresh, and prerequisite-unavailable states.
- Updated the session workspace to compose publication near the latest saved draft campaign-log editor, refresh publication readiness after draft saves, and replace the latest official record surface after successful publication.
- Kept publication input limited to campaign id, session id, and source saved draft revision id. Campaign-log editor text is never sent by the publish UI command.
- Added route E2E coverage where one invited member keeps local unsaved editor text while another invited member saves a draft, publishes on mobile after confirmation, and sees official version 3 persist after reload without publishing the first member's local text.

**TDD / Validation Evidence (2026-06-14):**

- Red: `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` failed the new publication UI cases before implementation because the publication panel and publication remote props did not exist.
- Red/regression: `npx playwright test src/routes/campaign-session.e2e.ts -g "US-015"` initially failed after successful publication because the automatic readiness refresh cleared the publication success feedback before it remained visible; fixed by preserving success feedback through the post-publish refresh.
- Green: `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` passed 9 tests after implementation and selector/type fixes.
- Green: `npx playwright test src/routes/campaign-session.e2e.ts -g "US-015"` passed 1 focused route scenario after the success-feedback fix.
- Passed: `npm run check` reported 0 Svelte diagnostics.
- Passed: `npm run validate` passed Svelte diagnostics, formatting/lint, import-boundaries, skill validation, unit coverage, 21 integration files / 149 tests, and production build.
- Passed: `npm run validate:browser` passed 5 component files / 67 tests and 23 Playwright route tests.
- Passed: `git diff --check`.
- Passed: changed-code provider/private-material scan over touched component and route diffs found no Voxtral/Mistral calls, API keys/secrets, private raw-audio storage keys, download URLs, provider payloads, prompts, or private URL markers.

**Implementation Review (2026-06-14):**

- Verdict: pass.
- Scope matched `US015-T004`: member-facing publication confirmation and latest official record UI only; no core contracts, persistence schema, provider calls, approval workflow, compare/restore, deletion, public sharing, correction-draft, or real-time collaboration behavior was added.
- Boundary review passed: route code remains composition-oriented, publication behavior lives in app-owned Campaign Record components, Svelte components import only UI primitives and remote driver types/functions, and core/server-only layers remain untouched.
- Product-surface review passed: the UI keeps campaign-log draft review primary, places publication next to latest saved draft context, makes the source draft/version/transcript/raw-audio/unsaved-edit boundaries explicit, preserves local unsaved text, updates the latest official record with visible version number, and passes mobile no-horizontal-overflow browser coverage.
- Validation review passed with focused component and route E2E evidence plus full `npm run validate` and `npm run validate:browser`.
- T004 does not close the M001 real Voxtral/Mistral provider release-readiness gap.

### US015-T005 - Add US-015 Acceptance, Security, And Validation Evidence

**Status:** Completed
**Linked User Story:** US-015
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
**Primary Skill / Focus:** Validation and security evidence
**Relevant Installed Skills:** review, handoff-writer
**Additional Concerns:** acceptance evidence, privacy/redaction, product-surface review, lifecycle state, release-readiness tracking
**Context / Area:** `docs/work/M001-US-015/TASKS.md`, `docs/STATE.md`, focused validation artifacts
**Release-readiness Impact:** Tracks gap for later gate
**Real-path Evidence:** Not applicable to US-015 final validation unless a later accepted task explicitly adds real-provider testing. This task must keep the M001 real-provider readiness gap visible.
**Fake/local-only Remainder:** Real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and gated/cost-capped real-provider validation remain unproven until planned by a later release-readiness workflow.

**Goal:**
Record final US-015 acceptance, security/privacy, product-surface, validation, review, and lifecycle evidence.

**Scope:**

- Prove `AC1`: publication creates a published session record version only after explicit confirmation that identifies the official table-visible record.
- Prove `AC2`: after publication, the new version is the latest official session record.
- Prove `AC3`: the table sees a visible published version number.
- Prove `AC4`: local unsaved edits remain unpublished when another member publishes, and publication snapshots the latest saved draft.
- Prove `AC5`: any invited table member can publish when a saved draft exists.
- Prove older published versions remain stable after later publications or draft/transcript edits.
- Prove raw audio is not part of the published-version snapshot.
- Prove non-member/unauthenticated paths do not expose draft content, transcript content, revision metadata, publication metadata, official-record content, provider payloads, prompts, storage keys, private URLs, or local unsaved editor text.
- Prove US-015 does not add approval, DM-only gate, compare, restore, branch, merge, comment, suggestion, provider diagnostic, correction-draft, deletion, public-sharing, or real-time collaboration controls.
- Run focused core, persistence, remote, component, and browser validation added by `US015-T001` through `US015-T004`.
- Run import-boundary, coverage, integration, browser, and build validation expected by changed surfaces.
- Perform implementation and product-surface review.
- Update lifecycle docs and commit after review/validation pass.

**Non-goals:**

- New product scope.
- New architecture decisions.
- Real-provider tests.
- Correction draft validation beyond proving publication creates stable versions for later correction stories.
- Rich compare/restore/version-history workflows beyond US-015 latest-version visibility and stability.

**Dependencies:**

- `US015-T004`.
- All relevant validation evidence from `US015-T001` through `US015-T004`.

**Implementation Notes:**

- Include no-real-provider evidence for touched lines and changed modules because publication snapshots provider-produced campaign-log and transcript material.
- Keep validation notes concise and evidence-based.
- Do not advance to `US-016` until review, handoff/state update, commit, and runtime/context cleanup are complete.

**Validation:**

- Focused tests from `US015-T001` through `US015-T004`.
- `npm run check`.
- `npm run lint`.
- `npm run check:boundaries`.
- `npm run test:coverage`.
- `npm run test:integration`.
- `npm run validate:browser`.
- `npm run validate`.
- Changed-code no-real-provider and redaction scans for provider calls, API keys, auth headers, prompts, raw provider payloads, raw-audio URLs, storage keys, transcript content, campaign-log content, publication content, and logs/diagnostics.

**Definition of Done:**

- US-015 acceptance criteria are backed by fresh automated validation evidence.
- Security/privacy evidence proves denied and failure paths do not leak private campaign materials.
- Product-surface review confirms publication matches US-015 design and preserves campaign-log primacy, latest official record stability, visible version number, unsaved-local-edit exclusion, mobile safety, and no-approval/no-merge/no-correction scope.
- Lifecycle state, task evidence, milestone/story status as appropriate, and handoff notes are updated.
- M001 real-provider release-readiness gap remains visible and unclosed unless a separate accepted real-provider readiness task has actually provided gated provider evidence.

**Risks / Assumptions:**

- Full `npm run validate` and `npm run validate:browser` may be slower after new publication persistence and E2E coverage. Do not replace them with only focused checks for final story evidence unless a blocking infrastructure issue is documented.

**Final Acceptance Evidence (2026-06-14):**

- `AC1` passed. Publication is created only after explicit confirmation through the `publishSessionRecord` core command, remote driver, component confirmation, and focused route E2E. The confirmation identifies the official table-visible record, source saved draft revision, next version number, supporting transcript snapshot/reference posture, raw-audio exclusion, and unsaved-local-edit exclusion.
- `AC2` passed. Persistence, remote, component, and route E2E validation prove that a successful publication becomes the latest official session record.
- `AC3` passed. Component and Playwright validation show visible official version numbers (`Official v3`) after publication and after reload.
- `AC4` passed. Component validation proves the publish command does not send local campaign-log text, and Playwright proves Alice's unsaved local editor text remains unpublished while another invited member publishes the latest saved draft.
- `AC5` passed. Core/remote validation covers invited-member publication, and Playwright proves `person-guardrail` can publish after saving a draft.
- Older published version stability, source-draft change handling, supporting-transcript prerequisites, raw-audio exclusion, and snapshot boundaries are covered by `US015-T001` through `US015-T004` core, persistence, remote, component, and route validation.

**Security / Privacy Evidence (2026-06-14):**

- Non-member direct and listing browser paths continue to hide draft campaign-log content, transcript content, revision metadata, publication controls, latest official content, and private material details.
- Remote-driver integration covers unauthenticated/non-member denial redaction and source-draft-changed/unavailable mapping without exposing private draft/transcript content, raw-audio URLs, storage keys, provider payloads, prompts, or submitted source IDs on denied paths.
- Changed-code provider/private-material scan over the T004 commit found no Voxtral/Mistral calls, API keys/secrets, private raw-audio storage keys, download URLs, provider payloads, prompts, or private URL markers.
- US-015 did not introduce approval, DM-only gate, compare, restore, branch, merge, comment, suggestion, provider diagnostic, correction-draft, deletion, public-sharing, or real-time collaboration controls.

**Validation Evidence (2026-06-14):**

- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/session-record-publication.service.spec.ts` passed 1 file / 9 tests.
- Passed: `npm run test:integration -- src/lib/server/modules/us015-publication-persistence.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` passed 2 files / 43 tests.
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` passed 1 file / 9 tests.
- Passed: `npx playwright test src/routes/campaign-session.e2e.ts -g "US-015"` passed 1 route scenario.
- Passed: `npm run validate` passed Svelte diagnostics, formatting/lint, import-boundaries, skill validation, unit coverage, 21 integration files / 149 tests, and production build.
- Passed: `npm run validate:browser` passed 5 component files / 67 tests and 23 Playwright route tests.
- Passed: `git diff --check`.
- Passed: T004 commit provider/private-material scan.

**Final Review (2026-06-14):**

- Verdict: pass.
- Traceability from US-015 acceptance criteria to core contracts, durable snapshot persistence, SvelteKit remote drivers, member-facing UI, and browser validation is complete.
- Boundary review passed: Campaign Record owns publication behavior and snapshots; Membership and Access remains the authorization source; Session Processing remains unchanged for US-015.
- Product-surface review passed: publication remains a deliberate additive version action near the latest saved draft, keeps campaign-log primacy, preserves local unsaved edits, separates latest official record content, and stays mobile-safe.
- Validation review passed with focused and full validation evidence.
- Runtime cleanup passed: Playwright preview servers and validation commands exited; no required local dev server or watch process remains running.
- US-015 does not close the M001 real Voxtral/Mistral provider release-readiness gap.

**Lifecycle Evidence (2026-06-14):**

- US-015 is implemented.
- `docs/product/milestones/M001/user-stories/US-015-publish-an-official-session-record-version.md` and the M001 User Story index now mark US-015 as implemented.
- The next independent story is `US-016 - Start a Correction Draft From the Latest Published Record`; it has no story-level design or task breakdown yet, so the next workflow is `product-direction`.
- M001 release readiness still has the explicit real Voxtral/Mistral Session Processing gap; US-015 did not close or claim that gap.
