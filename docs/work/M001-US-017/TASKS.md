# Tasks - US-017 Publish a Corrected Version and Preserve History

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-017 - Publish a Corrected Version and Preserve History](../../product/milestones/M001/user-stories/US-017-publish-a-corrected-version-and-preserve-history.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design: [US-017 Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-006](../../decisions/ADR-006-use-optimistic-concurrency-for-campaign-log-draft-saves.md), [ADR-007](../../decisions/ADR-007-snapshot-campaign-log-and-transcript-on-publication.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-017](../../decisions/ADR-017-adopt-shadcn-svelte-ui-foundation.md)

## Acceptance Criteria Map

- `AC1`: Given a correction draft exists, when an invited table member publishes it using the same confirmation and permission rules as US-015, then a new published version becomes the latest official version.
- `AC2`: Given a new corrected version is published, when an invited table member opens version history, then older published versions remain available with version numbers and a current / older distinction.
- `AC3`: Given an older published version exists, when a correction is published, then that older version is not mutated in place.

## Review Status

- Task breakdown drafted on 2026-06-14.
- Task breakdown reviewed on 2026-06-14.
- Task breakdown verdict: pass after tightening version-history availability to include authorized older snapshot readability.
- `US017-T001` implementation reviewed on 2026-06-14.
- `US017-T001` implementation verdict: pass.
- `US017-T002` implementation reviewed on 2026-06-14.
- `US017-T002` implementation verdict: pass.
- `US017-T003` implementation reviewed on 2026-06-14.
- `US017-T003` implementation verdict: pass.
- `US017-T004` implementation reviewed on 2026-06-14.
- `US017-T004` implementation verdict: pass.
- `US017-T005` validation/security evidence reviewed on 2026-06-14.
- `US017-T005` review verdict: pass.
- US-017 is implemented.
- Recommended next step: create story design for `US-018 - Delete an Unpublished Session Draft and Artifacts`.

## Task Overview

| ID | Task | Primary Skill / Focus | Status | Depends On | Validation |
|---|---|---|---|---|---|
| US017-T001 | Define Campaign Record corrected-publication contracts | tdd | Completed | US-015, US-016, DESIGN | Campaign Record core tests |
| US017-T002 | Persist corrected-publication source metadata and history behavior | Database implementation focus | Completed | US017-T001 | Drizzle/fake repository, migration, and history immutability integration tests |
| US017-T003 | Expose corrected publication and version history through SvelteKit remote drivers | sveltekit | Completed | US017-T001, US017-T002 | Remote-driver and access-control integration tests |
| US017-T004 | Build member-facing corrected-publication and version-history UI | svelte-5 | Completed | US017-T003, DESIGN | Component and browser validation |
| US017-T005 | Add US-017 acceptance, security, and validation evidence | Validation and security evidence | Completed | US017-T004 | Focused acceptance, boundary, coverage, integration, browser, build, and scan gates |

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

Each implementation Task should finish with implementation review, task/state documentation updates, a commit, and cleanup of any required local runtime before advancing `docs/STATE.md` to the next Task.

## Release-Readiness Review

- US-017 remains independently valid with seeded active correction drafts, seeded published versions, seeded memberships, and fake/local adapters.
- Corrected publication is Campaign Record behavior and does not require real provider calls.
- The root `.env` now contains `MISTRAL_API_KEY`, but US-017 default validation must not call real Voxtral/Mistral providers.
- The M001 real Voxtral/Mistral provider-readiness gap remains tracked in `docs/STATE.md` and is not closed by this Task set.

## Task Breakdown Review (2026-06-14)

**Verdict:** Pass.

**Scope reviewed:** US-017 acceptance-criteria traceability, reviewed story design, ADR-007 publication snapshot boundaries, ADR-006/US-014 stale-save posture, Campaign Record ownership, Membership and Access authorization, corrected-publication confirmation state, version-history availability, validation expectations, privacy/redaction posture, and release-readiness separation.

**Findings:** No blocking findings after the Task set was tightened to make older published versions not only listed but also readable through authorized version-history behavior, without adding compare/restore.

**Traceability:**

- `AC1` is covered by corrected-publication core contracts in `US017-T001`, durable corrected-version/source metadata persistence in `US017-T002`, remote confirmation exposure in `US017-T003`, member-facing corrected publication UI in `US017-T004`, and final acceptance validation in `US017-T005`.
- `AC2` is covered by version-history contracts in `US017-T001`, persisted history reads in `US017-T002`, remote history exposure in `US017-T003`, compact current/older UI and older snapshot readability in `US017-T004`, and final evidence in `US017-T005`.
- `AC3` is covered by service and persistence invariants that append a new corrected version without mutating older published rows or section/item snapshots, UI/browser validation that older versions remain readable and unchanged, and final evidence in `US017-T005`.

**Boundary review:**

- Campaign Record owns corrected-publication readiness, official-version creation, version history, source correction draft validation, source official version metadata, and active correction draft lifecycle.
- Membership and Access remains the authorization source before exposing or mutating published content, correction draft content, source metadata, or transcript context.
- Session Processing is not changed by US-017; corrected publication snapshots already-produced Campaign Record material.
- ADR-007 is binding: corrected publication snapshots the saved correction draft campaign-log content and stable supporting transcript snapshot/reference, excludes raw audio, and never mutates older published versions.
- ADR-006/US-014 remain binding: local unsaved text and stale draft-save conflicts cannot become corrected-publication inputs or last-write-wins behavior.
- Starting correction drafts, compare/restore, branch/merge, comments/suggestions, approval workflows, deletion of published versions, public sharing, admin/provider diagnostics, and real-time collaboration remain out of scope.

**Validation review:**

- TDD is required for `US017-T001` because it changes framework-free Campaign Record application behavior, authorization, source-revision/source-official concurrency, active correction draft policy, version-history contracts, and UI-safe result contracts.
- Persistence and fake/local parity validation is represented in `US017-T002`, including corrected-source metadata, version allocation, active correction draft cleanup/closure, older snapshot immutability, and history reads.
- Access-controlled remote query/command validation is represented in `US017-T003`.
- Product-surface, accessibility, mobile, pending, success, stale correction draft, stale official source, unavailable, denied-state, older snapshot readability, and no-compare/no-restore validation is represented in `US017-T004`.
- Acceptance, no-real-provider, redaction, coverage, integration, browser, build, review, handoff, and lifecycle evidence is represented in `US017-T005`.

**Release-readiness review:**

- US-017 remains independently valid with seeded active correction drafts, seeded published versions, seeded memberships, and fake/local adapters.
- The M001 real Voxtral/Mistral provider-readiness gap remains tracked in `docs/STATE.md` and is not closed by this Task set.

**Residual risks / assumptions:**

- The implementation may reuse ordinary publication internals only if corrected-publication source metadata remains explicit and the UI cannot confuse ordinary draft publication with corrected publication.
- If implementation discovers that version history requires compare/restore or branch semantics, pause and route to `product-direction` or `architecture-direction`.

## Tasks

### US017-T001 - Define Campaign Record Corrected-Publication Contracts

**Status:** Completed
**Linked User Story:** US-017
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** tdd
**Additional Concerns:** authorization, corrected-publication source confirmation, active correction draft lifecycle, version-history contract, idempotency/concurrency, privacy, redaction
**Context / Area:** `src/lib/modules/campaign-record/core/**`
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; US-017 publishes Campaign Record correction draft material and does not call real providers.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and cost-capped real-provider validation remain unproven.

**Goal:**
Add framework-free Campaign Record service contracts for reading corrected-publication readiness, publishing the active correction draft as the next official version, and reading a UI-safe official version-history orientation.

**Scope:**

- Add core-owned corrected-publication query, command, result, view, domain, and repository SPI contracts.
- Model corrected publication as a new official published version created from the latest saved active correction draft revision.
- Require the command to name the correction draft revision and source official version shown in confirmation.
- Return UI-safe ready, active-source-changed, correction-draft-changed, no-active-correction-draft, source-snapshot-unavailable, invalid-input, access-denied, not-found, and published outcomes.
- Return the newly published corrected version with visible version number, publication metadata, source correction draft revision ID, source official version metadata, supporting transcript snapshot/reference ID, and official campaign-log content only after authorized success.
- Define a version-history view with current/latest and older published versions, version numbers, publication metadata, correction source relationship when the version was created from a correction draft, and an authorized way to read an older official snapshot without compare/restore.
- Authorize corrected-publication readiness, publish, and version-history reads for invited table members before loading official content, correction draft content, source-version metadata, or transcript context.
- Preserve US-015 publication rules: explicit confirmation, any invited member can publish, no client-submitted campaign-log content, and no local unsaved editor text in the command.
- Preserve ADR-007: snapshot the saved correction draft campaign-log content and supporting transcript snapshot/reference, not raw audio.
- Keep older published versions immutable and model correction as append-only version creation.
- Keep campaign-log content, correction draft content, transcript content, provider payloads, prompts, raw-audio storage keys, private URLs, and source-version metadata out of denied/error/operational results.

**Non-goals:**

- Drizzle schema/migration implementation.
- Remote-function transport.
- Member-facing UI.
- Starting correction drafts, ordinary draft publication changes not needed for US-017, compare/restore, branch/merge, comments, suggestions, approvals, deletion of published versions, public sharing, provider diagnostics, admin controls, or real provider calls.

**Dependencies:**

- Completed US-015 publication contracts and published snapshot behavior.
- Completed US-016 correction draft contracts.
- Existing US-013/US-014 draft revision save and stale-save behavior.
- US-017 story design.
- ADR-007 publication snapshot boundaries.
- Existing Campaign Record access-gated reads and Membership and Access policy.

**Implementation Notes:**

- Prefer a Campaign Record-owned corrected-publication repository SPI instead of overloading the ordinary publication command with ambiguous modes.
- The implementation may reuse published version views from US-015, but corrected versions need explicit correction-source metadata so the UI can distinguish current, older, and corrected-by relationships.
- Treat correction draft revision ID and source published record ID as confirmation context, not content payloads.
- If corrected-publication observability is added at the core boundary, log identifiers, source correction draft revision, source official version, new version number, actor, timestamp, and failure class only, not content.

**Validation:**

- TDD core/application tests for:
  - invited member reads corrected-publication readiness for an active correction draft with source official version metadata and next version number;
  - invited member publishes after confirming the active correction draft revision and source official version;
  - success returns the corrected version as the latest official version with source correction/source official metadata;
  - older official versions remain available, readable, and unchanged in the version-history view;
  - command contains no campaign-log payload and does not publish local unsaved editor text;
  - changed latest saved correction draft returns correction-draft-changed without publishing;
  - newer official version before confirmation returns source-official-changed without publishing;
  - missing active correction draft, missing session, and unavailable supporting snapshot/reference return UI-safe outcomes;
  - non-member/unauthenticated corrected-publication readiness, publish, and history reads do not load or reveal private content or source metadata;
  - invalid source confirmation returns invalid-input without creating a published version.
- Run focused Campaign Record core tests and `npm run test:coverage` after framework-free core changes.

**Definition of Done:**

- Campaign Record exposes framework-free corrected-publication readiness, publish, and version-history contracts through its service API.
- Corrected publication can only snapshot the confirmed latest saved active correction draft revision and stable supporting transcript state.
- Core results are UI-safe and protect denied/not-found/unavailable/source-changed paths.
- Core remains free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser APIs.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- Reusing ordinary publication internals is acceptable only if corrected-publication mode cannot accidentally publish ordinary draft work or hide correction-source metadata.
- If version-history behavior requires compare/restore, branch/merge, or start-from-old-version decisions, pause and route to `product-direction` or `architecture-direction`.

**Implementation Notes (2026-06-14):**

- Added Campaign Record core corrected-publication readiness, corrected publish, and version-history operations to the service API.
- Added core-owned corrected-publication command, query, result, view, domain, and repository SPI contracts.
- Modeled corrected published versions as official published snapshots with explicit correction-source metadata: source correction draft revision and source official record summary.
- Corrected-publication readiness exposes the active correction draft, latest official record, next version number, and supporting transcript snapshot/reference ID.
- Corrected publish accepts only confirmation identifiers, not campaign-log content: source correction draft revision ID and source published record ID.
- Version history exposes current and older official snapshots with readable official content for authorized members, current/older distinction, and correction-source relationship when applicable.
- Corrected-publication readiness, publish, and version-history reads authorize `published_session_record` access before loading private material or source metadata.
- Denied paths do not call the corrected-publication repository and do not expose official content, correction draft content, source metadata, transcript content, raw-audio references, provider payloads, prompts, storage keys, or private URLs.
- Existing remote integration test service doubles now include throwing corrected-publication method stubs so unrelated remote tests stay scoped after the service API expanded.

**TDD / Validation Evidence (2026-06-14):**

- Red: `npm run test:unit -- src/lib/modules/campaign-record/core/session-record-corrected-publication.service.spec.ts` failed 5 tests because `readSessionCorrectedPublicationReadiness`, `publishCorrectedSessionRecord`, and `readSessionRecordVersionHistory` did not exist on the service API.
- Green: `npm run test:unit -- src/lib/modules/campaign-record/core/session-record-corrected-publication.service.spec.ts` passed 1 file / 5 tests after adding core contracts and service orchestration.
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core` passed 13 files / 109 tests.
- Passed: `npm run check` reported 0 Svelte diagnostics.
- Passed: `npm run lint` after formatting touched core/test files.
- Passed: `npm run check:boundaries` reported no dependency violations across 171 modules / 145 dependencies.
- Passed: `npm run test:coverage` passed 19 files / 145 tests with 86.65% statements, 77.79% branches, 85.63% functions, and 86.59% lines.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-processing.integration.spec.ts` passed 2 files / 45 tests.
- Passed: `npm run validate` passed check, lint, import boundaries, skill validation, unit coverage, 22 integration files / 160 tests, and build.
- Passed: `git diff --check`.
- Passed: changed-code provider/privacy scan over `git diff -- src` found no `voxtral`, `mistral`, API key/secret, private URL, storage-key, provider-payload, or prompt markers.

**Implementation Review (2026-06-14):**

- Verdict: pass.
- Scope matched `US017-T001`: framework-free Campaign Record corrected-publication contracts and service orchestration were added; no Drizzle schema, persistence implementation, remote function behavior, member-facing UI, compare/restore, branch/merge, deletion, public sharing, provider diagnostics, queue, or real provider behavior was added.
- Hexagonal boundary passed: Campaign Record core remains free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser APIs.
- Authorization posture passed: corrected-publication readiness, publish, and version-history reads authorize `published_session_record` access before repository calls.
- Privacy posture passed: denied paths do not call repositories, stale-source results expose only UI-safe summary/revision metadata, and changed-code provider/privacy scans found no sensitive logging or provider usage.
- T001 does not close corrected-publication persistence, active correction draft closure, remote exposure, or UI; `US017-T002` through `US017-T004` remain responsible for those.
- T001 does not close the M001 real Voxtral/Mistral release-readiness gap.

### US017-T002 - Persist Corrected-Publication Source Metadata And History Behavior

**Status:** Completed
**Linked User Story:** US-017
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Database implementation focus
**Relevant Installed Skills:** tdd
**Additional Concerns:** migration safety, transactionality, version allocation, immutable snapshots, active correction draft cleanup, fake/local parity, redaction
**Context / Area:** `src/lib/server/modules/campaign-record/**`, `src/lib/server/db/migrations/**`, fake repositories, mapper tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; persistence stores Campaign Record snapshots and correction-source metadata without provider calls.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and cost-capped real-provider validation remain unproven.

**Goal:**
Persist corrected published versions with explicit correction-source metadata, preserve older version snapshots, and make active correction draft publication atomic for Drizzle/Postgres and fake/local adapters.

**Scope:**

- Add the minimal migration/schema changes needed to record whether a published version was created from a correction draft and, when applicable, its source correction draft revision and source official version metadata.
- Implement the corrected-publication repository SPI for Drizzle/Postgres and fake/local adapters.
- Atomically validate the active correction draft, latest saved correction draft revision, source official version, supporting transcript snapshot/reference, next version number, published snapshot rows, correction-source metadata, and active correction draft cleanup/closure.
- Ensure a corrected publication creates a new latest official version and never mutates older published version rows or section/item snapshot rows.
- Support authorized history reads for current and older official snapshots without enabling compare/restore or mutation.
- Keep ordinary US-015 publication behavior compatible.
- Add or adjust seeded fixtures/helpers needed for active correction draft and multi-version history validation.
- Keep denied/error and operational records redacted; do not persist raw audio keys, provider payloads, prompts, or private URLs in corrected-publication metadata.

**Non-goals:**

- Core service policy beyond SPI shape.
- Remote-function transport.
- Member-facing UI.
- Compare/restore, deletion, branch/merge, public sharing, provider calls, queues, or cost records.

**Dependencies:**

- US017-T001 corrected-publication contracts.
- Existing US-015 published snapshot persistence.
- Existing US-016 active correction draft persistence.
- Existing migration chain through `0010_us016_correction_drafts.sql`.

**Implementation Notes:**

- Prefer additive schema changes in a new migration over rewriting existing migrations.
- If an active correction draft row is removed or marked no longer active after corrected publication, the published corrected version must retain enough source metadata to prove history was preserved.
- Validate fake/local and Drizzle behavior with equivalent tests.
- If a database constraint or transaction shape conflicts with the existing single active correction draft row, keep the change narrow and document the lifecycle explicitly in tests.

**Validation:**

- Persistence/integration tests for:
  - corrected publication stores a new published version with correction-source metadata;
  - version number allocation appends after the current latest official version;
  - older published record rows and structured section/item snapshots remain unchanged;
  - version-history query returns current/latest and older versions with version numbers, correction-source relationship, and readable official snapshot content for the selected/listed version shape chosen by the service contract;
  - publishing a stale correction draft revision or stale source official version returns a safe conflict without inserting rows;
  - corrected publication clears or closes the active correction draft so it is no longer an unpublished candidate after success;
  - ordinary publication still works and does not require correction-source metadata;
  - fake/local repository matches Drizzle behavior for corrected publication and history reads;
  - migration chain applies cleanly.
- Run focused persistence integration tests, adjacent US-015/US-016 integration tests, `npm run check:boundaries`, and `npm run test:coverage` where framework-free behavior is touched.

**Definition of Done:**

- Drizzle/Postgres and fake/local repositories implement corrected publication and version-history behavior.
- Corrected versions are append-only official snapshots with explicit correction-source metadata.
- Active correction drafts are no longer exposed as unpublished correction candidates after successful corrected publication.
- Older published versions remain available and immutable after correction publication.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- Existing published-record metadata is summary-oriented; the migration must preserve current reads while adding correction-source traceability.
- If implementation needs historical inactive correction drafts beyond source metadata retained on the published version, pause and route to `architecture-direction`.

**Implementation Notes (2026-06-14):**

- Added additive migration `0011_us017_corrected_publications.sql` with nullable corrected-publication source metadata on `campaign_record_published_session_records`.
- Added Drizzle schema fields and constraints for `correction_source_draft_revision_id` and `correction_source_published_record_id`, including an all-null/all-present pair check, source-record foreign key, and source lookup index.
- Implemented Drizzle `SessionCorrectedPublicationRepository` behavior for corrected-publication readiness, corrected publish, and version-history reads.
- Corrected publish now runs transactionally across session lookup, active correction draft lookup, latest saved correction draft revision validation, latest official source validation, corrected published record insert, structured section/item snapshot inserts, published material marker, and active correction draft closure.
- Corrected published records store the saved correction draft revision as the published `sourceDraftRevisionId` and store explicit correction-source metadata linking back to the source official record.
- Version-history reads return current/latest and older official snapshots in descending version order, preserving correction-source relationships when a version came from a correction draft.
- Implemented matching fake/local corrected-publication behavior and adjusted fake revision ordering so saved/member revisions outrank generated fallbacks when timestamps tie.
- Wired fake/local and Drizzle Campaign Record service factories to provide `sessionCorrectedPublications`.
- Updated existing integration migration helpers that already apply the publication migration so their PGlite schemas include the new US-017 publication columns.

**TDD / Validation Evidence (2026-06-14):**

- Red: `npm run test:integration -- src/lib/server/modules/us017-corrected-publication-persistence.integration.spec.ts` failed 5 tests because `0011_us017_corrected_publications.sql` was missing and fake/local repositories did not implement `publishCorrectedSessionRecord`.
- Green: `npm run test:integration -- src/lib/server/modules/us017-corrected-publication-persistence.integration.spec.ts` passed 1 file / 5 tests after migration, Drizzle repository, fake repository, and wiring changes.
- Passed: `npm run test:integration -- src/lib/server/modules/us015-publication-persistence.integration.spec.ts src/lib/server/modules/us016-correction-draft-persistence.integration.spec.ts src/lib/server/modules/us017-corrected-publication-persistence.integration.spec.ts` passed 3 files / 24 tests after migration-chain alignment.
- Passed: `npm run check` reported 0 Svelte diagnostics.
- Passed: `npm run lint` reported all matched files use Prettier style and no ESLint errors.
- Passed: `npm run check:boundaries` reported no dependency violations across 172 modules / 145 dependencies.
- Passed: `npm run validate` passed check, lint, import boundaries, skill validation, unit coverage, 23 integration files / 165 tests, and build.
- Passed: unit coverage in `npm run validate` remained at 86.65% statements, 77.79% branches, 85.63% functions, and 86.59% lines.
- Passed: `git diff --check`.
- Passed: changed-code provider/privacy scan over `git diff -- src` found no `voxtral`, `mistral`, API key/secret, private URL, storage-key, provider-payload, or prompt markers.

**Implementation Review (2026-06-14):**

- Verdict: pass.
- Scope matched `US017-T002`: persistence/fake-local corrected-publication behavior, migration/schema changes, server service wiring, and migration-chain test alignment were added; no remote functions, member-facing UI, compare/restore, branch/merge, deletion, public sharing, provider calls, queues, or cost records were added.
- Hexagonal boundary passed: changes stay in Campaign Record infrastructure, server wiring, migrations, and integration tests; core was not changed by T002.
- Persistence posture passed: corrected publication is append-only for published records, older published rows and section/item snapshots remain unchanged, version allocation appends after the latest official version, and successful corrected publication removes the active correction draft row.
- Compatibility posture passed: ordinary US-015 publication remains compatible with null correction-source metadata and adjacent US-015/US-016 persistence tests pass.
- Privacy posture passed: corrected-publication metadata stores IDs and official-version relationships only, does not persist raw-audio keys/provider payloads/prompts/private URLs, and changed-code provider/privacy scan was clean.
- T002 does not close remote exposure or member-facing UI; `US017-T003` and `US017-T004` remain responsible for those.
- T002 does not close the M001 real Voxtral/Mistral release-readiness gap.

### US017-T003 - Expose Corrected Publication And Version History Through SvelteKit Remote Drivers

**Status:** Completed
**Linked User Story:** US-017
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** sveltekit
**Relevant Installed Skills:** tdd
**Additional Concerns:** access control, transport validation, UI-safe mapping, server-only wiring, privacy, redaction
**Context / Area:** `src/lib/modules/campaign-record/adapters/drivers/remote/**`, `src/lib/server/modules/campaign-record/wiring.ts`, remote integration tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; remote drivers call Campaign Record services and do not call real providers.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and cost-capped real-provider validation remain unproven.

**Goal:**
Expose corrected-publication readiness, publish confirmation, and version-history reads through SvelteKit remote driver adapters with server-only wiring for fake/local and Drizzle repositories.

**Scope:**

- Add remote query/command exports and adapter handlers for corrected-publication readiness, corrected publish, and version-history reads, including authorized older official snapshot reads.
- Validate transport input before caller extraction where possible, including campaign ID, session ID, correction draft revision ID, and source official record ID.
- Map fake/local authenticated callers through the existing auth seam.
- Delegate all authorization, stale-source policy, correction draft policy, and persistence to Campaign Record core/services.
- Return UI-safe success, conflict, unavailable, invalid-input, access-denied, not-found, and history payloads.
- Wire fake/local and Drizzle corrected-publication repositories through server-only service composition.
- Keep denied, invalid, stale, and unavailable paths from echoing submitted IDs when they would reveal private source metadata, campaign-log content, correction draft content, transcript content, provider payloads, prompts, raw-audio storage keys, or private URLs.

**Non-goals:**

- New product behavior beyond the accepted service contracts.
- Member-facing UI.
- Provider integration, queues, cost records, compare/restore, deletion, public sharing, approvals, comments, or suggestions.

**Dependencies:**

- US017-T001 corrected-publication service contracts.
- US017-T002 Drizzle/fake corrected-publication repository behavior.
- Existing SvelteKit remote driver conventions from US-015 and US-016.

**Implementation Notes:**

- Prefer extending `session-materials.remote.ts` and `session-materials.adapter.ts` because corrected publication is a Campaign Record session-material command/read flow.
- Keep remote functions outside `$lib/server` and import server-only wiring only through established driver adapter patterns.
- Use existing remote response mappers where they are type-safe; create corrected-publication mappers only for source metadata that ordinary publication does not expose.

**Validation:**

- Remote integration tests for:
  - exported remote functions have the correct query/command shapes;
  - invalid input is rejected before caller extraction where possible;
  - invited member reads corrected-publication readiness, version history, and an older official snapshot through fake/local wiring;
  - invited member publishes a correction through remote command and receives the new latest official version;
  - stale correction draft and stale latest official contexts map to UI-safe conflict codes;
  - no active correction draft and unavailable snapshot/reference map to UI-safe unavailable codes;
  - non-member and unauthenticated readiness, publish, and history reads deny without private content or source metadata leakage;
  - Drizzle wiring composes the corrected-publication repository without importing server-only modules into core/remote client code.
- Run focused remote integration tests, adjacent US-015/US-016 remote tests, `npm run check`, `npm run lint`, `npm run check:boundaries`, and changed-code redaction/no-real-provider scans.

**Definition of Done:**

- Corrected-publication and version-history remote functions are exported and wired.
- Remote responses preserve Campaign Record authorization and UI-safe result semantics.
- Remote driver boundaries preserve ADR-010/ADR-011.
- Denied/stale/unavailable paths do not leak private materials or provider details.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- Reusing ordinary publication remote names or payloads could confuse correction and normal draft publication. The adapter contract must make corrected publication explicit.

**Implementation Notes (2026-06-14):**

- Added SvelteKit remote query exports for corrected-publication readiness and session record version history.
- Added a SvelteKit remote command export for publishing a corrected session record.
- Extended the Campaign Record session-materials remote handler contract with corrected-publication readiness, corrected publish, and version-history methods.
- Added explicit remote payloads for corrected published versions, correction-source metadata, corrected-publication readiness, and version-history entries with current/older state.
- Added transport parsing for corrected publication confirmation identifiers: source correction draft revision ID and source published record ID.
- Delegated authorization, active correction draft policy, stale correction draft/source official record checks, snapshot availability, and persistence to Campaign Record core/services.
- Mapped core outcomes to UI-safe remote results for invalid input, access denied, not found, no active correction draft, source snapshot unavailable, source correction draft changed, and source published record changed.
- Kept server-only wiring unchanged because T001/T002 already composed the corrected-publication service methods; T003 only exposed them through the existing remote driver adapter.

**TDD / Validation Evidence (2026-06-14):**

- Red: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` failed 5 tests because corrected-publication remote exports and handler methods did not exist.
- Green: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` passed 1 file / 39 tests after adding remote exports, handler methods, input parsing, and result mappers.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-processing.integration.spec.ts src/lib/server/modules/us017-corrected-publication-persistence.integration.spec.ts` passed 3 files / 54 tests.
- Passed: `npm run check` reported 0 Svelte diagnostics.
- Passed: `npm run lint` reported all matched files use Prettier style and no ESLint errors.
- Passed: `npm run check:boundaries` reported no dependency violations across 172 modules / 145 dependencies.
- Passed: `npm run validate` passed check, lint, import boundaries, skill validation, unit coverage, 23 integration files / 169 tests, and build.
- Passed: unit coverage in `npm run validate` remained at 86.65% statements, 77.79% branches, 85.63% functions, and 86.59% lines.
- Passed: `git diff --check`.
- Passed with note: changed-code provider/privacy scan over `git diff -- src` matched only test sentinel strings and redaction assertions in the integration spec.
- Passed: changed-production-code provider/privacy scan over `session-materials.adapter.ts` and `session-materials.remote.ts` found no `voxtral`, `mistral`, API key/secret, private URL, storage-key, provider-payload, or prompt markers.
- Passed: `.env` remains ignored (`git status --ignored --short .env` shows `!! .env`).

**Implementation Review (2026-06-14):**

- Verdict: pass.
- Scope matched `US017-T003`: SvelteKit remote driver exports, handler methods, transport validation, UI-safe result mapping, and remote integration tests were added; no core policy, Drizzle schema, persistence behavior, member-facing UI, compare/restore, branch/merge, deletion, public sharing, provider calls, queues, or cost records were added.
- Hexagonal boundary passed: remote functions remain driving adapters outside `$lib/server`; server-only wiring remains in `$lib/server`; Campaign Record core was not changed by T003.
- Authorization and privacy posture passed: the adapter delegates all authorization to Campaign Record core/services, denies non-members without official/correction/transcript content or submitted confirmation IDs, and changed-production-code provider/privacy scan was clean.
- TDD posture passed for this adapter task: red evidence captured missing remote exports/handler methods before implementation and green evidence passed after the narrow production change.
- T003 does not close member-facing UI or final acceptance evidence; `US017-T004` and `US017-T005` remain responsible for those.
- T003 does not close the M001 real Voxtral/Mistral release-readiness gap.

### US017-T004 - Build Member-Facing Corrected-Publication And Version-History UI

**Status:** Completed
**Linked User Story:** US-017
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** sveltekit, shadcn-svelte
**Additional Concerns:** accessibility, mobile responsive behavior, privacy-safe states, no-overlap/no-overflow, product-surface review
**Context / Area:** `src/lib/components/campaign-record/**`, `src/routes/campaigns/[campaignId]/sessions/[sessionId]/**`, `src/routes/campaign-session.e2e.ts`
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; UI exercises Campaign Record fake/local or seeded data and does not call real providers.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and cost-capped real-provider validation remain unproven.

**Goal:**
Add the member-facing corrected-publication surface near the active correction draft and show compact version-history orientation proving older official versions remain available and unchanged.

**Scope:**

- Add a correction-specific publication panel or correction mode near the active correction draft; reuse existing publication confirmation behavior where practical, but keep corrected publication visually and textually distinct from ordinary draft publication.
- Show source official version metadata, source correction draft revision, latest official version, next corrected version number, supporting transcript snapshot/reference posture, raw-audio exclusion, and unsaved-local-edit exclusion before confirmation.
- Require explicit confirmation before publishing the corrected version.
- Show pending, success, stale correction draft, stale latest official, no active correction draft, unavailable snapshot/reference, denied, and unauthenticated states.
- After success, update the latest official record surface to the new corrected version and show older versions in compact version-history orientation with current/older distinction and a way to read the older official snapshot without compare/restore.
- Keep the correction draft from being framed as an active unpublished candidate after successful corrected publication.
- Preserve local unsaved correction edits as unpublished unless saved before corrected publication.
- Avoid compare/restore, branch/merge, comments, suggestions, approval workflow, deletion controls, public-sharing controls, provider/debug panels, or real-time collaboration UI.
- Preserve mobile single-column readability, wrapped version/source identifiers, reachable confirmation controls, and no horizontal overflow or text overlap.

**Non-goals:**

- Core/persistence/remote behavior outside what the UI consumes.
- New visual direction beyond `docs/work/M001-US-017/DESIGN.md`.
- Compare/restore, deletion, public sharing, approvals, comments, suggestions, branch/merge, or provider diagnostics.

**Dependencies:**

- US017-T003 remote corrected-publication and history functions.
- Existing US-015 publication panel and US-016 correction draft panel patterns.
- US-017 story design.

**Implementation Notes:**

- Prefer app-owned components under `src/lib/components/campaign-record/**`; route files should remain composition-only.
- Use shadcn-svelte primitives and existing app UI conventions.
- Keep version history compact and secondary under or near the official record/correction workflow for US-017; do not build a full compare/restore screen.
- Use accessible status/alert text for pending, success, conflict, unavailable, and denied states.

**Validation:**

- Component tests for:
  - corrected-publication readiness panel content and confirmation metadata;
  - publish pending/success state and latest official update;
  - stale correction draft and stale latest official conflicts;
  - no active correction draft and unavailable snapshot/reference states;
  - unsaved local correction edits excluded until saved;
  - denied/unauthenticated concealment;
  - version-history current/older distinction, older snapshot readability, and no compare/restore/delete controls.
- Playwright E2E for:
  - invited member publishes active correction draft as next official version;
  - older published versions remain visible, readable, and unchanged;
  - another member's publication or correction draft save forces refresh/reconfirmation;
  - mobile no-horizontal-overflow and reachable confirmation controls;
  - non-member cannot see corrected-publication controls, source metadata, or private content.
- Run `npm run validate:browser`, focused component/E2E tests, `npm run check`, `npm run lint`, and changed-code privacy/no-real-provider scans.

**Definition of Done:**

- Invited members can publish a saved active correction draft through explicit corrected-version confirmation.
- Latest official record updates to the corrected version and version history identifies current and older versions.
- Older versions remain available and visually historical, not overwritten.
- UI matches US-017 design, accessibility, and mobile constraints.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- The UI may reuse ordinary publication components internally, but visible labels and confirmation text must make corrected publication explicit.
- If version history selection becomes more than orientation, pause and route to `product-direction`; US-017 excludes compare/restore.

**Implementation Notes (2026-06-14):**

- Added `SessionCorrectedPublicationPanel` as an app-owned corrected-publication surface near the active correction draft.
- Added `SessionRecordVersionHistory` as a compact current/older official record history panel below the official session record.
- Wired corrected-publication readiness, publish, and version-history remote functions into `SessionMaterials`.
- Corrected-publication UI shows next official version number, source correction draft revision, source official version, supporting transcript snapshot/reference, raw-audio exclusion, and unsaved-local-edit exclusion before confirmation.
- Corrected publication requires explicit confirmation and shows success, stale correction draft, stale latest official, no-active/unavailable, denied, loading, and refresh states.
- Saving correction draft work now passes the saved revision back through the correction draft panel so corrected publication uses the latest saved correction revision, not stale local readiness.
- Successful corrected publication updates the visible official record, preserves an immediate optimistic current/older version-history orientation while the remote history query refreshes, and avoids route remounts that can erase the success state.
- Version-history queries include a UI-only `requestKey` so client-side query identity changes on refresh; the remote adapter still validates only campaign/session input.
- Existing US-016 browser assertions were aligned with US-017: once corrected publication exists, a saved correction draft now exposes a publish-corrected-version affordance while compare/restore remain absent.

**TDD / Validation Evidence (2026-06-14):**

- Red: `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` failed 4 focused component tests because the corrected-publication and version-history UI did not exist.
- Red/regression: focused US-017 Playwright initially failed after publish because the success state was refreshed away; later full `npm run validate:browser` exposed sequential stale-save and version-history query-cache/remount issues.
- Green: `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` passed 1 file / 18 tests after adding corrected-publication UI, version history, save-to-publish revision propagation, and optimistic history behavior.
- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts -g "US-017 member-facing corrected publication UI"` passed 1 Playwright test.
- Passed: `npm run check` reported 0 Svelte diagnostics.
- Passed: `npm run lint` reported formatting and ESLint success.
- Passed: `npm run check:boundaries` reported no dependency violations across 174 modules / 145 dependencies.
- Passed: `npm run validate` passed check, lint, import boundaries, skill validation, unit coverage, 23 integration files / 169 tests, and build. Coverage remained 86.65% statements, 77.79% branches, 85.63% functions, and 86.59% lines.
- Passed: `npm run validate:browser` passed 5 component files / 76 tests and 26 Playwright tests.
- Passed: `git diff --check`.

**Implementation Review (2026-06-14):**

- Verdict: pass.
- Scope matched `US017-T004`: app-owned member-facing corrected-publication and version-history UI plus focused component/E2E tests were added; no core, Drizzle, server wiring, provider, queue, billing, compare/restore, branch/merge, deletion, public sharing, comments, approvals, or real-provider behavior was added.
- Boundary posture passed: Svelte components import UI primitives and remote-driver types/functions only; Campaign Record core and server-only modules were not touched.
- Product-surface posture passed: corrected publication is visibly distinct from ordinary publication, requires explicit confirmation, identifies source correction draft and source official version, excludes raw audio and unsaved local edits, and keeps version history compact without mutation controls.
- Privacy posture passed: UI surfaces only member-authorized remote data and does not add provider diagnostics, raw-audio URLs, storage keys, private URLs, prompts, or transcript/campaign-log logging.
- Validation posture passed with fresh component, focused browser, full browser, and full non-browser validation evidence.
- T004 does not close final US-017 acceptance/security evidence; `US017-T005` remains responsible for final traceability, scans, lifecycle status, and story completion.
- T004 does not close the M001 real Voxtral/Mistral release-readiness gap.

### US017-T005 - Add US-017 Acceptance, Security, And Validation Evidence

**Status:** Completed
**Linked User Story:** US-017
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Validation and security evidence
**Additional Concerns:** final acceptance traceability, privacy, redaction, import boundaries, coverage, migration checks, browser validation, lifecycle handoff
**Context / Area:** `docs/work/M001-US-017/TASKS.md`, focused tests/checks across Campaign Record core, adapters, persistence, UI, and route E2E
**Release-readiness Impact:** Tracks gap for later gate
**Real-path Evidence:** Not applicable for US-017 final acceptance; real-provider validation remains a separate M001 release-readiness gate because US-017 is Campaign Record publication behavior.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and cost-capped real-provider validation remain unproven.

**Goal:**
Record final US-017 acceptance, security/privacy, validation, product-surface, and lifecycle evidence after implementation.

**Scope:**

- Trace US-017 acceptance criteria to focused core, persistence, remote, component, and E2E validation evidence.
- Prove invited-member corrected publication creates a new latest official version from the active correction draft.
- Prove older official versions remain available, readable, and unchanged.
- Prove stale correction draft and stale latest official contexts require refresh/reconfirmation.
- Prove local unsaved correction edits remain unpublished unless saved first.
- Prove denied/unauthenticated paths do not expose official content, correction draft content, transcript content, source metadata, provider payloads, raw-audio URLs, storage keys, private URLs, or corrected-publication controls.
- Prove no compare/restore, branch/merge, comments, suggestions, approval, deletion, public-sharing, provider diagnostic, or real-time collaboration controls were introduced.
- Record migration, import-boundary, no-real-provider, redaction, browser, build, and coverage evidence.
- Run implementation/product-surface review and update handoff/state after review passes.

**Non-goals:**

- New behavior beyond completing US-017.
- Real Voxtral/Mistral provider implementation or real-provider calls.
- Closing the broader M001 MVP release-readiness gap.

**Dependencies:**

- US017-T001 through US017-T004 complete.
- Implementation reviews for behavior tasks complete or findings resolved.

**Implementation Notes:**

- Use current repo validation commands and record exact pass/fail evidence.
- The no-real-provider scan should cover changed production code and verify no new provider imports, API keys, prompts, raw-audio storage keys, private URLs, or provider payload logging were added.
- If any validation fails, fix or record the failure before claiming US-017 implementation complete.

**Validation:**

- Focused Campaign Record core tests for corrected-publication contracts.
- Focused Drizzle/fake persistence integration tests and migration checks.
- Focused remote integration tests.
- Focused component tests.
- Focused Playwright route E2E tests.
- `npm run check`
- `npm run lint`
- `npm run check:boundaries`
- `npm run test:coverage`
- relevant integration test command(s)
- `npm run validate`
- `npm run validate:browser`
- `git diff --check`
- changed-code no-real-provider/redaction scan.

**Definition of Done:**

- US-017 acceptance criteria are fully evidenced in this task doc.
- Review passes with no blocking findings.
- Story status and milestone task status are updated.
- `docs/STATE.md` advances to the next correct lifecycle focus.
- Changes are committed before starting US-018.
- Runtime/watch processes and temporary artifacts are stopped or documented.
- M001 real-provider release-readiness gap remains visible for the later MVP release gate.

**Risks / Assumptions:**

- Passing US-017 validates Campaign Record corrected-publication behavior only. It does not prove that real Voxtral/Mistral processing can produce the draft materials that may later be corrected.

**Validation Evidence (2026-06-14):**

- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/session-record-corrected-publication.service.spec.ts` passed 1 file / 5 tests.
- Passed: `npm run test:integration -- src/lib/server/modules/us017-corrected-publication-persistence.integration.spec.ts` passed 1 file / 5 tests and revalidated the US-017 migration path.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` passed 1 file / 39 tests.
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` passed 1 file / 18 tests.
- Passed: `npm run test:e2e -- src/routes/campaign-session.e2e.ts -g "US-017 member-facing corrected publication UI"` passed 1 Playwright test.
- Passed: `npm run check` reported 0 Svelte diagnostics.
- Passed: `npm run lint` reported all matched files use Prettier style and no ESLint errors.
- Passed: `npm run check:boundaries` reported no dependency violations across 174 modules / 145 dependencies.
- Passed: `npm run test:coverage` passed 19 files / 145 tests with 86.65% statements, 77.79% branches, 85.63% functions, and 86.59% lines.
- Passed: `npm run validate` passed check, lint, import boundaries, skill validation, unit coverage, 23 integration files / 169 tests, and build.
- Passed: `npm run validate:browser` passed 5 component files / 76 tests and 26 Playwright tests.
- Passed: `git diff --check`.
- Passed: US-017 added-production-line provider/private-material scan over `git diff -U0 571a1b3..HEAD -- src ":(exclude)*.spec.ts" ":(exclude)*.e2e.ts"` found no `voxtral`, `mistral`, API key, secret, private URL, `storageKey`, download URL, provider payload, prompt, console/logger, or raw-audio storage-key markers added by US-017 production changes.
- Not applicable: real Voxtral/Mistral provider validation for this story, because US-017 publishes already-owned Campaign Record correction draft material. The broader M001 real-provider release-readiness gap remains open.

**Acceptance Traceability:**

- `AC1` passed through core service tests, persistence integration, remote integration, component validation, and focused Playwright evidence that an invited member publishes the saved active correction draft as the next latest official version through explicit corrected-publication confirmation.
- `AC2` passed through core/history contracts, persistence integration, remote integration, component validation, and focused Playwright evidence that version history shows the corrected current official version and older official versions with visible version numbers/current-vs-older orientation.
- `AC3` passed through persistence tests that append corrected versions without mutating older published rows/snapshots, plus focused Playwright evidence that older official history remains readable after corrected publication.

**Security / Privacy Evidence:**

- Denied and unauthenticated posture is covered by Campaign Record core authorization before repository access, remote-driver denial mapping, existing non-member route coverage, and the full route E2E suite.
- Stale correction draft and stale latest official source contexts require refresh/reconfirmation; stale results expose only UI-safe revision/source metadata and do not echo submitted correction content.
- Local unsaved correction edits remain browser-local until saved; corrected publication commands use the latest saved correction draft revision ID and source official version shown in confirmation, not client-submitted campaign-log content.
- Raw audio is excluded from corrected publication snapshot boundaries. US-017 production additions do not add raw-audio URLs, storage keys, private URLs, provider payloads, prompts, provider imports, or logging of transcript/campaign-log content.
- No compare/restore, branch/merge, comments, suggestions, approval, deletion, public-sharing, provider diagnostic, or real-time collaboration controls were added.

**Review Report (2026-06-14):**

- Review target: US-017 completed Task set and T005 validation/security evidence.
- Review mode: mixed validation, product surface, security/privacy, and lifecycle drift.
- Source intent: US-017 story, reviewed `DESIGN.md`, reviewed task breakdown, ADR-006, ADR-007, ADR-010, ADR-011, ADR-014, ADR-017, `AGENTS.md`, and `docs/STATE.md`.
- Verdict: pass.
- Findings: no blocking findings.
- Traceability: AC1, AC2, and AC3 are fully evidenced by focused core, persistence, remote, component, E2E, browser, validation, and scan results listed above.
- Missing evidence: none for US-017 final acceptance. Real Voxtral/Mistral provider validation is not applicable to US-017 and remains a separate M001 release-readiness gate.
- Risks / assumptions: US-017 proves Campaign Record corrected-publication behavior only; it does not prove real Session Processing can produce the draft materials that enter the review/correction flow.
- Recommended next skill: `product-direction` for `US-018` story design.

**Handoff / Lifecycle Evidence (2026-06-14):**

- US-017 story and milestone status are updated to implemented.
- `docs/STATE.md` advances from US-017 implementation evidence to US-018 story design.
- No runtime/watch processes remain required; Playwright-managed web servers exited after validation.
- M001 real Voxtral/Mistral provider-readiness gap remains visible in `docs/STATE.md`.
