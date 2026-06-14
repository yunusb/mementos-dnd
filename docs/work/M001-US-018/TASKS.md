# Tasks - US-018 Delete an Unpublished Session Draft and Artifacts

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-018 - Delete an Unpublished Session Draft and Artifacts](../../product/milestones/M001/user-stories/US-018-delete-an-unpublished-session-draft-and-artifacts.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design: [US-018 Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-005](../../decisions/ADR-005-delete-unpublished-sessions-during-active-processing.md), [ADR-007](../../decisions/ADR-007-snapshot-campaign-log-and-transcript-on-publication.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-017](../../decisions/ADR-017-adopt-shadcn-svelte-ui-foundation.md)

## Acceptance Criteria Map

- `AC1`: Given a session has not been published and is not actively processing, when an invited table member deletes the session draft, then the session draft and product-accessible raw audio, transcript, and generated campaign log are removed from the campaign workspace.
- `AC2`: Given a deleted unpublished draft had generated artifacts, when invited table members later open the campaign, then those artifacts are no longer available.
- `AC3`: Given a session record has already been published, when an invited table member needs deletion, then the unpublished-draft deletion flow does not delete the published record and M001 indicates that published-record deletion is deferred.

## Review Status

- Task breakdown drafted on 2026-06-14.
- Task breakdown reviewed on 2026-06-14.
- Task breakdown verdict: pass after tightening deletion scope away from correction-draft rows.
- US-018 is implemented.
- Recommended next step: create `US-019` story-level product/UX design before task breakdown or implementation.

## Task Overview

| ID         | Task                                                               | Primary Skill / Focus            | Status    | Depends On               | Validation                                                                          |
| ---------- | ------------------------------------------------------------------ | -------------------------------- | --------- | ------------------------ | ----------------------------------------------------------------------------------- |
| US018-T001 | Define Campaign Record unpublished-draft deletion contracts        | tdd                              | Completed | DESIGN, ADR-010, ADR-014 | Campaign Record core tests                                                          |
| US018-T002 | Persist product-accessible deletion and raw-audio cleanup intent   | Database implementation focus    | Completed | US018-T001               | Drizzle/fake repository, migration, and idempotency integration tests               |
| US018-T003 | Expose unpublished-draft deletion through SvelteKit remote drivers | sveltekit                        | Completed | US018-T001, US018-T002   | Remote-driver and access-control integration tests                                  |
| US018-T004 | Build member-facing unpublished-draft deletion UI                  | svelte-5                         | Completed | US018-T003, DESIGN       | Component and browser validation                                                    |
| US018-T005 | Add US-018 acceptance, security, and validation evidence           | Validation and security evidence | Completed | US018-T004               | Focused acceptance, boundary, coverage, integration, browser, build, and scan gates |

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

Each implementation Task should finish with implementation review, task/state documentation updates, a commit, and cleanup of any required local runtime before advancing `docs/STATE.md` to the next Task.

## Release-Readiness Review

- US-018 remains independently valid with seeded unpublished non-active sessions, seeded generated artifacts, seeded memberships, and fake/local adapters.
- Unpublished-draft deletion is Campaign Record product-accessible cleanup behavior and does not require real provider calls.
- Active-processing deletion remains a separate US-019 story with ADR-005 semantics.
- Physical raw-audio object cleanup should be requested or tracked by infrastructure where implemented, but US-018 must not claim physical erasure, provider cancellation, audit-retention removal, or legal-hold behavior.
- The root `.env` now contains `MISTRAL_API_KEY`, but US-018 default validation must not call real Voxtral/Mistral providers.
- The M001 real Voxtral/Mistral provider-readiness gap remains tracked in `docs/STATE.md` and is not closed by this Task set.

## Task Breakdown Review (2026-06-14)

**Verdict:** Pass.

**Scope reviewed:** US-018 acceptance-criteria traceability, reviewed story design, Campaign Record ownership, Membership and Access authorization, active-processing boundary with US-019/ADR-005, published-record deletion deferral, product-accessible artifact removal, validation expectations, privacy/redaction posture, and release-readiness separation.

**Findings:** No blocking findings after the Task set was tightened to avoid implying correction-draft deletion in a pre-publication unpublished-session story.

**Traceability:**

- `AC1` is covered by deletion contracts in `US018-T001`, product-accessible deletion persistence in `US018-T002`, remote command exposure in `US018-T003`, member-facing confirmation UI in `US018-T004`, and final acceptance validation in `US018-T005`.
- `AC2` is covered by persistence and remote validation that deleted draft artifacts are absent from direct session reads and campaign session lists, plus UI/browser validation in `US018-T004` and final evidence in `US018-T005`.
- `AC3` is covered by published-record guards in `US018-T001`, published-record persistence invariants in `US018-T002`, UI-safe published-deletion-deferred remote results in `US018-T003`, member-facing published deferral UI in `US018-T004`, and final evidence in `US018-T005`.

**Boundary review:**

- Campaign Record owns product-accessible unpublished session materials, deletion readiness, deletion command behavior, deletion/tombstone persistence, and deleted session visibility.
- Membership and Access remains the authorization source before exposing deletion eligibility or mutating campaign materials.
- Session Processing active job abandonment and provider cancellation remain out of US-018 and belong to US-019/ADR-005.
- ADR-007 remains binding: published records are stable snapshots and must not be deleted by the unpublished-draft deletion flow.
- Physical raw-audio cleanup request/intent may be implemented at the server-only infrastructure boundary, but the user-facing product promise remains product-accessible removal, not physical erasure.
- Public sharing, admin cleanup dashboards, audit-retention policy, legal hold, provider diagnostics, and real provider calls remain out of scope.

**Validation review:**

- TDD is required for `US018-T001` because it changes framework-free Campaign Record application behavior, authorization, deletion eligibility, stale-state policy, and UI-safe result contracts.
- Persistence and fake/local parity validation is represented in `US018-T002`, including migration safety, product-accessible material removal, published-record guard behavior, active-processing guard behavior, idempotency, and raw-audio cleanup intent where available.
- Access-controlled remote query/command validation is represented in `US018-T003`.
- Product-surface, accessibility, mobile, pending, success, deleted direct-link, published-deferred, active-processing-unavailable, denied-state, and redaction validation is represented in `US018-T004`.
- Acceptance, no-real-provider, redaction, coverage, integration, browser, build, review, handoff, and lifecycle evidence is represented in `US018-T005`.

**Release-readiness review:**

- US-018 remains independently valid with seeded unpublished non-active sessions, seeded generated artifacts, seeded memberships, and fake/local adapters.
- The M001 real Voxtral/Mistral provider-readiness gap remains tracked in `docs/STATE.md` and is not closed by this Task set.

**Residual risks / assumptions:**

- Persistence may need a tombstone rather than a pure hard delete to make direct-link and repeated-delete outcomes UI-safe; `US018-T002` owns that implementation choice and validation.
- If active-processing state cannot be distinguished safely with existing data, pause before implementation and route to `architecture-direction`; do not merge US-018 with US-019 implicitly.

## Tasks

### US018-T001 - Define Campaign Record Unpublished-Draft Deletion Contracts

**Status:** Completed
**Linked User Story:** US-018
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** tdd
**Additional Concerns:** authorization, deletion eligibility, active-processing guard, published-record guard, idempotency, privacy, redaction
**Context / Area:** `src/lib/modules/campaign-record/core/**`
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; US-018 deletes Campaign Record product-accessible material and does not call real providers.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and cost-capped real-provider validation remain unproven.

**Goal:**
Add framework-free Campaign Record service contracts for reading unpublished-draft deletion readiness and deleting an eligible unpublished, non-active session draft from the product-accessible campaign workspace.

**Scope:**

- Add core-owned unpublished-draft deletion query, command, result, view, domain, and repository SPI contracts.
- Model deletion eligibility as member-authorized, session exists, no published official record exists, and processing is not active.
- Define active-processing guard behavior without implementing US-019 active-processing deletion.
- Define published-record guard behavior that returns a UI-safe published-deletion-deferred/unavailable result and never deletes published session records.
- Define stale-context outcomes when the session becomes published, actively processing, already deleted, not found, or inaccessible before confirmation.
- Define success results that are UI-safe and contain only identifiers, deletion state, safe timestamps/actor metadata, and navigation orientation, not deleted material content.
- Define denied/not-found/deleted/unavailable results that do not reveal raw audio references, transcript text, campaign-log content, generated draft revisions, storage keys, private URLs, provider payloads, prompts, or deletion internals.
- Keep deletion of raw audio, draft transcript, generated campaign log, draft revisions, and correction drafts as product-accessible Campaign Record material removal, not physical erasure guarantees.
- Preserve architecture boundaries: Campaign Record owns product-accessible materials; Membership and Access owns authorization; Session Processing active job abandonment belongs to US-019.

**Non-goals:**

- Drizzle schema/migration implementation.
- SvelteKit remote transport.
- Member-facing UI.
- Published-record deletion.
- Active-processing deletion, processing-job abandonment, provider cancellation, late-callback handling, legal hold, audit retention policy, physical erasure guarantees, public sharing, admin cleanup console, or real provider calls.

**Dependencies:**

- US-018 story design.
- Existing Campaign Record session/material/published-record reads.
- Existing Session Processing status visibility through Campaign Record.
- Existing Membership and Access material authorization.
- ADR-005 active-processing deletion boundary.
- ADR-007 published-record immutability and raw-audio snapshot boundary.

**Implementation Notes:**

- Prefer a Campaign Record-owned deletion repository SPI that can read eligibility and perform product-accessible deletion atomically in persistence adapters.
- Treat confirmation inputs as identifiers and state/version context, not material content.
- If active-processing status is needed, use a Campaign Record-owned reader/port shape rather than importing Session Processing infrastructure into core.
- If deletion observability is added at the core boundary, log identifiers, actor, status, failure class, and material classes only, not content or storage keys.

**Validation:**

- TDD core/application tests for:
  - invited member reads deletion readiness for an unpublished, non-active session with a UI-safe product-accessible material class summary;
  - invited member deletes after confirmation and receives a UI-safe deleted result;
  - success requires no published official record and non-active processing state;
  - published sessions return published-deletion-deferred/unavailable and do not call the delete repository mutation;
  - active-processing sessions return active-processing-unavailable and do not use this flow;
  - stale confirmation where the session became published, actively processing, already deleted, not found, or inaccessible returns a safe outcome without leaking material content;
  - repeated deletion is harmless/idempotent and does not reveal deleted artifact details;
  - non-member/unauthenticated readiness and delete denial happen before loading private materials;
  - invalid input returns invalid-input without mutation.
- Run focused Campaign Record core tests and `npm run test:coverage` after framework-free core changes.

**Definition of Done:**

- Campaign Record exposes framework-free unpublished-draft deletion readiness and delete command contracts through its service API.
- Core deletion results are UI-safe and preserve denied/not-found/unavailable/stale privacy.
- Published records and active-processing sessions are explicitly guarded from this flow.
- Core remains free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser APIs.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- Deletion state may need a tombstone or soft-deleted status for direct links. If the existing persistence model cannot represent deleted direct-link behavior safely, T002 must add it rather than deleting all trace without a UI-safe not-found path.
- If active-processing deletion cannot be cleanly distinguished from non-active deletion with existing status data, pause and route to `architecture-direction` before merging US-018 and US-019 behavior.

**Implementation Notes (2026-06-14):**

- Added Campaign Record core unpublished-draft deletion readiness and delete operations to the service API.
- Added core-owned unpublished-draft deletion command, query, result, view, domain entity, material-class summary, and repository SPI contracts.
- Modeled deletion readiness as a member-authorized session-level read that returns only identifiers, the safe session title for confirmation, and product-accessible material classes.
- Modeled deletion command success as identifiers, deletion timestamp, and actor metadata only; delete requests carry no raw-audio reference, transcript text, campaign-log content, draft revision content, provider payload, storage key, or private URL.
- Added repository status outcomes for `published_record_exists`, `active_processing`, `already_deleted`, `session_not_found`, and `deletion_unavailable`, mapped to UI-safe result reasons.
- Published-record deletion remains explicitly deferred, and active-processing deletion remains out of this flow for US-019/ADR-005.
- Existing remote integration test doubles now include throwing unpublished-draft deletion method stubs so unrelated remote tests stay scoped after the service API expanded.

**TDD Evidence (2026-06-14):**

- Red: `npm run test:unit -- src/lib/modules/campaign-record/core/session-record-unpublished-deletion.service.spec.ts` failed 7 tests because `readUnpublishedSessionDeletionReadiness` and `deleteUnpublishedSessionDraft` did not exist.
- Green: the same focused command passed after the core service contracts and mapper behavior were implemented.
- Review follow-up: added delete-denial-before-mutation coverage; the focused command then passed with 8 tests.

**Validation Evidence (2026-06-14):**

- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/session-record-unpublished-deletion.service.spec.ts` (8 tests).
- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core` (14 files, 116 tests before the review follow-up).
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries`.
- Passed: `npm run test:coverage` through `npm run validate` (20 files, 153 tests; statements 86.48%, branches 77.62%, functions 85.59%, lines 86.41%).
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-processing.integration.spec.ts` (2 files, 49 tests).
- Passed: `npm run validate` (typecheck, lint, boundaries, skill validation, coverage, full integration, build).
- Passed: `git diff --check`.
- Passed: changed-code provider/private-material scan over Campaign Record core and touched remote integration specs; no `MISTRAL_API_KEY`, Voxtral/Mistral provider calls, storage keys, private raw-audio paths, or private transcript/campaign-log fixture content were introduced outside negative redaction assertions.

**Implementation Review (2026-06-14):**

- Verdict: pass after adding delete-denial-before-mutation coverage.
- Scope matches `US018-T001`: framework-free Campaign Record core contracts and service behavior plus remote test-double compatibility only.
- Hexagonal boundaries hold: no SvelteKit, Cloudflare, Drizzle, provider SDK, `$lib/server/**`, UI, route, or browser imports were added to Campaign Record core.
- Privacy posture holds: denied, not-found, stale, active-processing, published-deferred, and already-deleted results are reason-only and do not include deleted material content or storage/provider details.
- Release-readiness gap remains open: this Task does not call or validate real Voxtral/Mistral providers and does not close M001 provider readiness.

### US018-T002 - Persist Product-Accessible Deletion And Raw-Audio Cleanup Intent

**Status:** Completed
**Linked User Story:** US-018
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Database implementation focus
**Relevant Installed Skills:** tdd
**Additional Concerns:** migration safety, transactionality, idempotency, product-accessible material removal, raw-audio cleanup intent, redaction
**Context / Area:** `src/lib/server/modules/campaign-record/**`, `src/lib/server/db/migrations/**`, fake repositories, mapper tests
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; raw-audio physical cleanup request/intent can be validated with fake/local storage/cleanup adapters by default.
**Fake/local-only Remainder:** Real R2 cleanup behavior and real provider-side cleanup remain outside US-018 default validation unless later explicitly gated.

**Goal:**
Implement durable Drizzle/Postgres and fake/local behavior that removes eligible unpublished session drafts and generated artifacts from product-accessible campaign workspace reads while preserving published records and active-processing safeguards.

**Scope:**

- Add the minimal schema/migration changes needed to represent deleted unpublished session state, deletion metadata, or a safe tombstone if current hard-delete behavior is insufficient for direct-link privacy and idempotency.
- Implement fake/local and Drizzle repository behavior for deletion readiness and delete command contracts from T001.
- Delete or hide product-accessible raw audio material, draft transcript rows/segments, draft campaign log rows/sections/items, draft revision rows, upload-visible state, and session-list visibility for the unpublished session.
- Ensure published session records and published version snapshots block this flow and remain unchanged.
- Ensure active-processing sessions block this flow and are left for US-019.
- Make deletion transactional for product-accessible Campaign Record material removal.
- Record redacted deletion metadata and raw-audio cleanup intent/request where the existing infrastructure boundary supports it; do not expose raw-audio storage keys outside server-only infrastructure and do not let physical cleanup failure block product-accessible removal.
- Preserve idempotent repeated deletion behavior and safe direct-link not-found/deleted results.
- Update seeded fake/local fixtures as needed for eligible, generated-artifact, published, active-processing, already-deleted, and non-member validation states.

**Non-goals:**

- Remote driver implementation.
- Member-facing UI.
- Physical raw-audio erasure guarantee, provider cancellation, legal hold, audit retention policy, published-record deletion, active-processing deletion, or admin cleanup dashboards.
- Real R2, WorkOS, Cloudflare Queue, Voxtral, or Mistral calls.

**Dependencies:**

- US018-T001 contracts.
- Existing Campaign Record Drizzle schema/migrations and fake session material repository.
- Existing retained raw-audio/upload persistence.
- Existing processing status read path or seeded active-processing state.

**Implementation Notes:**

- Prefer additive migrations over rewriting existing migrations.
- Product-accessible removal must be strongly consistent from Campaign Record reads even if physical object cleanup is best-effort.
- If a hard-delete cascade is used, ensure direct-link reads and repeated delete attempts return UI-safe not-found/deleted results without leaking deleted artifact details.
- If a tombstone is used, store only identifiers and redacted deletion metadata needed for UI-safe responses and diagnostics.
- Raw-audio cleanup intent should carry server-only storage identifiers only inside infrastructure boundaries; client/remote/core results should use safe reference IDs or material classes only.

**Validation:**

- Focused integration tests for Drizzle and fake/local repositories:
  - migration chain applies cleanly;
  - eligible unpublished, non-active session with raw audio, transcript, campaign log, and draft revision state can be deleted;
  - direct member session reads and campaign session lists no longer expose deleted artifacts;
  - published sessions are not deleted and published version snapshots remain unchanged;
  - active-processing sessions are not deleted through US-018;
  - repeated deletion is idempotent and redacted;
  - non-member/denied paths do not expose deletion eligibility or deleted artifact details;
  - raw-audio cleanup intent/request is recorded or invoked in fake/local infrastructure without exposing storage keys to client-facing results.
- Run adjacent US-015/US-017 publication/history integration tests if persistence touches published-record tables.
- Run `npm run check:boundaries`, `npm run test:coverage`, relevant integration suites, migration checks, and changed-code redaction/no-real-provider scans.

**Definition of Done:**

- Drizzle/Postgres and fake/local adapters implement the T001 contracts with parity.
- Product-accessible deleted artifacts are absent from session reads, session lists, and direct links after deletion.
- Published records, active-processing sessions, and denied paths remain protected.
- Migration fixtures and local seeded data support US-018 validation states.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- Deleting session rows may cascade more than intended. Persistence tests must prove published records are preserved or that published sessions cannot enter the deletion transaction.
- Retained raw-audio cleanup intent may require a small server-only storage adapter addition; keep it best-effort and out of client-visible guarantees.

**Implementation Notes (2026-06-14):**

- Added additive migration `0012_us018_unpublished_session_deletions.sql` with Campaign Record unpublished-session deletion tombstones and server-only raw-audio cleanup intents.
- Added Drizzle schema exports for tombstones and cleanup intents, and updated PGlite migration chains across integration specs to apply the full current migration sequence through `0012`.
- Implemented fake/local and Drizzle `SessionUnpublishedDraftDeletionRepository` behavior on the existing Campaign Record material repositories.
- Deletion keeps the session row as a privacy-safe tombstone anchor, hides deleted sessions from session reads and campaign session lists, removes product-accessible raw-audio, draft transcript, draft campaign-log, and draft-revision rows/materials, and records raw-audio cleanup intent before removing retained raw-audio references.
- Published records block the flow and remain unchanged; active-processing sessions block the flow and remain for US-019.
- Repeated deletion returns a redacted already-deleted outcome, and deleted direct member reads/lists no longer expose removed artifacts.
- Accepted-upload guardrail rows are preserved as operational/guardrail facts; product-accessible retained raw-audio references and material rows are removed.
- Server wiring now passes the deletion repository into Campaign Record service composition for fake/local and Drizzle adapters.

**TDD / Test-First Evidence (2026-06-14):**

- Red: `npm run test:integration -- src/lib/server/modules/us018-unpublished-deletion-persistence.integration.spec.ts` failed because migration `0012_us018_unpublished_session_deletions.sql` did not exist and fake/local repository deletion methods were missing.
- Green: the same focused command passed after migration/schema/repository/wiring implementation and review fixes.

**Validation Evidence (2026-06-14):**

- Passed: `npm run test:integration -- src/lib/server/modules/us018-unpublished-deletion-persistence.integration.spec.ts` (1 file, 7 tests).
- Passed: `npm run test:integration -- src/lib/server/modules/us013-campaign-log-draft-revision-persistence.integration.spec.ts src/lib/server/modules/us015-publication-persistence.integration.spec.ts src/lib/server/modules/us016-correction-draft-persistence.integration.spec.ts src/lib/server/modules/us017-corrected-publication-persistence.integration.spec.ts src/lib/server/modules/us018-unpublished-deletion-persistence.integration.spec.ts` (5 files, 38 tests).
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries`.
- Passed: `npm run test:coverage` (20 files, 153 tests; statements 86.48%, branches 77.62%, functions 85.59%, lines 86.41%).
- Passed: `npm run test:integration` (24 files, 176 tests).
- Passed: `npm run validate` (typecheck, lint, boundaries, skill validation, coverage, full integration, build).
- Passed: `git diff --check`.
- Passed with expected matches only: changed-code provider/private-material scan found no Mistral/Voxtral provider calls; matches were server-only storage-key cleanup-intent handling and negative privacy assertions in tests.

**Implementation Review (2026-06-14):**

- Verdict: pass after two review fixes.
- Fix 1: moved Drizzle active-processing check after deleted/session/published guards so stale status data cannot reveal more than the deletion contract allows.
- Fix 2: preserved accepted-upload guardrail rows instead of deleting them during draft cleanup.
- Scope matches `US018-T002`: persistence, fake/local parity, migration fixtures, server wiring, and integration evidence only; no remote driver or UI was added.
- Hexagonal boundaries hold: Campaign Record core remains framework-free; Drizzle/fake behavior stays in driven adapters; SvelteKit remote/UI work remains for T003/T004.
- Release-readiness gap remains open: this Task does not call real Voxtral/Mistral providers, real R2 cleanup, provider cancellation, or physical erasure.

### US018-T003 - Expose Unpublished-Draft Deletion Through SvelteKit Remote Drivers

**Status:** Completed
**Linked User Story:** US-018
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** sveltekit
**Additional Concerns:** transport validation, access control, UI-safe mapping, server-only wiring, privacy, redaction
**Context / Area:** `src/lib/modules/campaign-record/adapters/drivers/remote/**`, `src/lib/server/modules/campaign-record/wiring.ts`
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable; remote driver delegates Campaign Record behavior and does not call real providers.
**Fake/local-only Remainder:** Real provider processing remains unproven by this Task.

**Goal:**
Expose unpublished-draft deletion readiness and delete command through SvelteKit remote driver adapters with UI-safe results and server-only service wiring.

**Scope:**

- Add remote query/command exports for reading unpublished-draft deletion readiness and confirming deletion.
- Validate campaign/session/confirmation input before caller extraction where possible.
- Map fake/local authenticated callers through the existing auth seam.
- Delegate authorization, eligibility, idempotency, published-record guard, active-processing guard, and persistence behavior to Campaign Record core/services.
- Map core results into UI-safe remote result types for ready, deleted, already-deleted/not-found, active-processing-unavailable, published-deletion-deferred, invalid-input, access-denied, and unavailable outcomes.
- Wire fake/local and Drizzle deletion repositories through server-only composition.
- Keep raw-audio storage keys, transcript content, campaign-log content, generated artifact content, provider payloads, prompts, private URLs, and deletion internals out of denied/error/stale remote responses.

**Non-goals:**

- New UI components.
- New product behavior beyond T001/T002 contracts.
- Published-record deletion, active-processing deletion, provider cancellation, raw-audio physical cleanup UI, admin cleanup UI, public sharing, or real provider calls.

**Dependencies:**

- US018-T001 contracts.
- US018-T002 repository/fake/local/server wiring support.
- Existing SvelteKit remote driver conventions for session materials.

**Implementation Notes:**

- Keep remote functions under `$lib/modules/campaign-record/adapters/drivers/remote/*.remote.ts`.
- Remote driver adapters may import server-only wiring only through existing SvelteKit remote driver patterns.
- Preserve existing session-material route data shape compatibility unless the UI needs an explicit deletion-readiness result.

**Validation:**

- Focused remote integration tests for:
  - invited member reads deletion readiness and confirms deletion for an unpublished non-active session;
  - deleted session artifacts are not returned by subsequent remote session/list reads;
  - published sessions return published-deletion-deferred/unavailable without mutation;
  - active-processing sessions return active-processing-unavailable without mutation;
  - already-deleted/not-found/repeated delete results are UI-safe;
  - non-member and unauthenticated direct remote calls do not expose material details, raw-audio references, transcript/campaign-log content, storage keys, private URLs, provider payloads, or deletion controls.
- Run focused remote tests, adjacent session-material/session-processing remote tests, `npm run check`, `npm run lint`, `npm run check:boundaries`, and changed-code redaction/no-real-provider scans.

**Definition of Done:**

- SvelteKit remote functions expose US-018 readiness/delete behavior through typed UI-safe results.
- Driver adapters validate transport input and delegate policy to Campaign Record core/services.
- Server-only wiring composes fake/local and Drizzle implementations without boundary violations.
- Denied/error/stale paths remain redacted.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- If deleting a session affects route navigation cache behavior, T004 must handle refresh/redirect ergonomics without adding route-specific business logic.

**Implementation Notes (2026-06-14):**

- Added SvelteKit remote `readUnpublishedSessionDeletionReadiness` query and `deleteUnpublishedSessionDraft` command exports.
- Added remote driver result types and UI-safe codes for ready, deleted, already-deleted, not-found, active-processing unavailable, published-record deletion deferred, invalid input, access denied, and unpublished deletion unavailable outcomes.
- Remote handlers validate campaign/session transport input before caller extraction, map fake/local authenticated callers through the existing auth seam, and delegate authorization, eligibility, idempotency, published-record guard, active-processing guard, and persistence to the Campaign Record service API.
- Successful readiness responses expose only campaign/session identifiers, safe session title, and product-accessible material classes; successful deletion responses expose only identifiers, actor, and timestamp.
- Denied/error/stale paths keep raw-audio storage keys, raw-audio reference IDs, transcript content, campaign-log content, provider payloads, prompts, private URLs, and deletion internals out of remote responses.
- No server wiring changes were needed in this Task because `US018-T002` already composed fake/local and Drizzle deletion repositories through `sessionUnpublishedDraftDeletions`; the remote driver uses the existing server-only `getCampaignRecordServiceApi` wiring.

**TDD Evidence (2026-06-14):**

- Red: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` failed 5 tests because the deletion readiness/delete remote exports and handler methods did not exist.
- Green: the same focused command passed after implementing the remote exports, handlers, and result mapping.
- Review follow-up: added published-session readiness deferral coverage; the same focused command passed with 42 tests.

**Validation Evidence (2026-06-14):**

- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` (42 tests).
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-processing.integration.spec.ts` (2 files, 52 tests).
- Passed: `npm run validate` (typecheck, lint, import boundaries, skill validation, coverage, full integration, build).
- Passed through `npm run validate`: `npm run test:coverage` (20 files, 153 tests; statements 86.48%, branches 77.62%, functions 85.59%, lines 86.41%).
- Passed through `npm run validate`: `npm run test:integration` (24 files, 179 tests).
- Passed: `git diff --check`.
- Passed: changed-production-code provider/private-material scan over touched remote production files; no Mistral/Voxtral provider calls, prompts, storage keys, private raw-audio paths, or private URLs were introduced. Test-only matches are fixtures and negative redaction assertions.

**Implementation Review (2026-06-14):**

- Verdict: pass after adding published-readiness deferral coverage.
- Scope matches `US018-T003`: remote query/command exposure, transport validation, caller mapping, service delegation, UI-safe mapping, and focused access-control integration tests only.
- Hexagonal boundaries hold: Campaign Record core and persistence were not changed; SvelteKit remote functions remain driver adapters and import server-only wiring only through the existing remote pattern.
- Privacy posture holds: deletion readiness/delete responses and denial paths stay metadata-only and do not expose deleted material content, raw-audio storage keys, private URLs, provider payloads, prompts, or physical cleanup internals.
- Release-readiness gap remains open: this Task uses fake/local and seeded data only, does not call real Voxtral/Mistral providers, and does not close M001 provider readiness.

### US018-T004 - Build Member-Facing Unpublished-Draft Deletion UI

**Status:** Completed
**Linked User Story:** US-018
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** sveltekit, shadcn-svelte
**Additional Concerns:** product surface, accessibility, mobile, confirmation, success navigation, denied/unavailable states, privacy
**Context / Area:** `src/lib/components/campaign-record/**`, `src/routes/**`
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable; UI consumes Campaign Record remotes and does not call real providers.
**Fake/local-only Remainder:** Real provider processing remains unproven by this Task.

**Goal:**
Add the member-facing unpublished-draft deletion surface that lets invited members delete eligible unpublished non-active session drafts after explicit confirmation and keeps deleted artifacts out of subsequent workspace views.

**Scope:**

- Render deletion readiness near unpublished session state in the session workspace without placing destructive controls inside raw-audio upload, transcript editing, or campaign-log content fields.
- Show deletion confirmation naming the session and removal scope: unpublished draft, product-accessible raw audio, draft transcript, generated campaign log, and generated draft revisions where present.
- Show pending, success, already-deleted/not-found, stale published, active-processing unavailable, published-record deferral, generic unavailable, denied, and invalid-input states.
- After success, move the member to a safe campaign/session-list orientation or show a deleted state without rendering removed private artifacts.
- Ensure campaign session list or direct-link behavior does not expose deleted unpublished draft artifacts after deletion.
- Keep published sessions stable and communicate published-record deletion deferral without adding destructive published-record controls.
- Keep active-processing deletion unavailable in this story and point to later flow only in product-safe language if needed.
- Avoid public-sharing, provider diagnostic, storage-browser, audit/legal, physical erasure, or provider-cancellation claims.

**Non-goals:**

- Core/persistence/remote behavior beyond consuming T003.
- Published-record deletion.
- Active-processing deletion.
- Admin cleanup console, provider cancellation UI, legal hold/audit retention UI, physical raw-audio erasure UI, public sharing, or real provider calls.

**Dependencies:**

- US018-T003 remote readiness/delete behavior.
- US-018 story design.
- Existing session workspace and session list components.

**Implementation Notes:**

- Use Svelte 5 runes and existing app-owned component patterns.
- Use shadcn-svelte primitives through existing app-owned UI boundaries.
- Keep destructive action styling restrained and text-specific.
- Ensure focus and feedback move to useful status after deletion success or unavailable/stale outcomes.
- Use feature-complete test doubles for remote delete/readiness behavior in component tests.

**Validation:**

- Component tests for eligible readiness, confirmation/cancel, success state, published-record deferral, active-processing unavailable, already-deleted/not-found, denied, unavailable, and no deleted artifact rendering after success.
- Playwright route E2E for:
  - invited member deletes an unpublished non-active session with generated artifacts;
  - campaign list and direct session link no longer expose deleted raw audio, transcript, or campaign-log content;
  - published session does not expose unpublished-draft deletion and keeps official record stable;
  - active-processing session does not use this flow;
  - non-member direct link does not expose deletion controls or private material;
  - mobile no-horizontal-overflow and reachable confirmation/cancel actions.
- Run `npm run validate:browser`, focused component/E2E tests, `npm run check`, `npm run lint`, and changed-code privacy/no-real-provider scans.

**Definition of Done:**

- Invited members can delete eligible unpublished non-active drafts from the session workspace after confirmation.
- Deleted artifacts are no longer rendered in workspace/list/direct-link surfaces.
- Published records and active-processing sessions are not deleted by this flow.
- Denied/unavailable/deleted/stale states are specific, accessible, and redacted.
- Mobile and desktop surfaces have no overlap or horizontal overflow.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- If the existing session route cannot safely remain on a deleted session after success, prefer redirecting or clearly navigating to campaign context rather than rendering stale private material.

**Implementation Notes (2026-06-14):**

- Added app-owned `SessionUnpublishedDeletionPanel` consuming the T003 deletion readiness query and delete command.
- Integrated the panel into `SessionMaterials` near processing state, before raw audio, draft transcript, draft campaign-log, publication, correction, and version-history surfaces.
- The panel covers eligible readiness, loading, refresh, confirmation/cancel, delete-pending, success, already-deleted, not-found, published-record deletion deferred, active-processing unavailable, generic unavailable, denied, and invalid-input states.
- Successful deletion or already-deleted/not-found outcomes hide the local session material/editor surfaces so removed raw audio, transcript, campaign log, draft revisions, upload controls, publication controls, and correction controls are not rendered from stale client state.
- The delete command sends only `campaignId` and `sessionId`; no transcript text, campaign-log content, raw-audio reference, storage key, provider payload, prompt, or private URL is submitted from the client.
- Added fake/local route fixtures for an unpublished non-active session with product-accessible raw audio, draft transcript, draft campaign log, and generated draft revision, plus an active-processing session for US-018 unavailable-state coverage.
- Existing US-001 route checks were scoped to the original published session after the fake/local campaign list gained additional seeded member-visible sessions.
- The UI does not claim physical erasure, provider cancellation, audit-retention removal, legal-hold behavior, admin cleanup, or real-provider readiness.

**TDD / Test-First Evidence (2026-06-14):**

- Red: `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` failed the new deletion UI scenarios because the member-facing panel, injected deletion remotes, and deleted-state material hiding did not exist.
- Green: the same focused component command passed after implementing the panel, session-material integration, deletion-result handling, and feature-complete remote test doubles.
- Regression follow-up: the active-processing fixture used a valid `transcribing` processing status after an initial test-fixture mismatch.

**Validation Evidence (2026-06-14):**

- Passed: `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` (26 tests).
- Passed: `npm run test:component` (5 files, 84 tests).
- Passed: `npm run test:e2e -- --grep "US-018"` (3 tests).
- Passed: `npm run test:e2e -- --grep "US-001"` (3 tests) after scoping the existing Session 1 assertion to avoid the new seeded sessions.
- Passed: `npm run test:e2e` (29 tests).
- Passed: `npm run check`.
- Passed: `npm run build`.
- Passed: `npm run validate` (typecheck, lint, import boundaries, skill validation, coverage, full integration, build).
- Passed through `npm run validate`: `npm run test:coverage` (20 files, 153 tests; statements 86.48%, branches 77.62%, functions 85.59%, lines 86.41%).
- Passed through `npm run validate`: `npm run test:integration` (24 files, 179 tests).
- Passed: `git diff --check`.
- Passed: changed-code provider/private-material scan over the deletion panel, session materials component, route E2E, fake repository, and wiring. Matches were expected server/test-only fixture paths and negative assertions; no client/UI leaks, provider calls, prompts, API keys, private URLs, or raw material content logging were introduced.

**Implementation / Product-Surface Review (2026-06-14):**

- Verdict: pass.
- Scope matches `US018-T004`: component/UI integration, fake/local browser fixtures, and component/route validation only.
- The UI delegates deletion policy to Campaign Record remotes and does not duplicate core business rules.
- Published sessions show published-record deletion deferral without destructive published-record controls; active-processing sessions show deletion unavailable and leave US-019 behavior out of scope.
- Deleted unpublished artifacts are hidden after success and are absent from the route-level member list/direct-link paths covered by Playwright.
- Denied and unavailable states remain redacted and do not expose deletion eligibility details, raw-audio references, storage keys, transcript content, campaign-log content, provider payloads, prompts, private URLs, or cleanup internals.
- Product surface uses accessible headings, status/alert roles, explicit destructive confirmation, cancel, success feedback, and mobile no-horizontal-overflow route coverage.
- Browser plugin-specific Node REPL control was unavailable in this environment; rendered browser evidence was collected through Playwright component and E2E validation instead.
- Release-readiness gap remains open: this Task uses fake/local and seeded data only, does not call real Voxtral/Mistral providers, and does not close M001 provider readiness.

### US018-T005 - Add US-018 Acceptance, Security, And Validation Evidence

**Status:** Completed
**Linked User Story:** US-018
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Validation and security evidence
**Additional Concerns:** final acceptance traceability, privacy, redaction, import boundaries, coverage, migration checks, browser validation, lifecycle handoff
**Context / Area:** `docs/work/M001-US-018/TASKS.md`, focused tests/checks across Campaign Record core, adapters, persistence, UI, and route E2E
**Release-readiness Impact:** Tracks gap for later gate
**Real-path Evidence:** Not applicable for US-018 final acceptance; real-provider validation remains a separate M001 release-readiness gate because US-018 is Campaign Record deletion behavior over already-owned materials.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and cost-capped real-provider validation remain unproven.

**Goal:**
Record final US-018 acceptance, security/privacy, validation, product-surface, and lifecycle evidence after implementation.

**Scope:**

- Trace US-018 acceptance criteria to focused core, persistence, remote, component, and E2E validation evidence.
- Prove invited-member deletion removes unpublished non-active session drafts and product-accessible raw audio, transcript, campaign log, and generated draft artifacts from campaign workspace reads.
- Prove deleted unpublished draft artifacts stay unavailable through campaign list and direct-link paths.
- Prove published records are not deleted and published-record deletion remains deferred.
- Prove active-processing deletion is not handled by US-018.
- Prove denied/unauthenticated paths do not expose deletion eligibility, private session materials, raw-audio references, transcript content, campaign-log content, storage keys, private URLs, provider payloads, or controls.
- Prove no physical erasure, provider cancellation, audit-retention, legal-hold, published-record deletion, public-sharing, provider diagnostic, or admin cleanup claims were introduced.
- Record migration, import-boundary, no-real-provider, redaction, browser, build, and coverage evidence.
- Run implementation/product-surface review and update handoff/state after review passes.

**Non-goals:**

- New behavior beyond completing US-018.
- Real Voxtral/Mistral provider implementation or real-provider calls.
- Closing the broader M001 MVP release-readiness gap.

**Dependencies:**

- US018-T001 through US018-T004 complete.
- Implementation reviews for behavior tasks complete or findings resolved.

**Implementation Notes:**

- Use current repo validation commands and record exact pass/fail evidence.
- The no-real-provider scan should cover changed production code and verify no new provider imports, API keys, prompts, raw-audio storage keys in client/remote/core results, private URLs, provider payloads, or content logging were added.
- If any validation fails, fix or record the failure before claiming US-018 implementation complete.

**Validation:**

- Focused Campaign Record core tests for deletion contracts.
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

- US-018 acceptance criteria are fully evidenced in this task doc.
- Review passes with no blocking findings.
- Story status and milestone task status are updated.
- `docs/STATE.md` advances to the next correct lifecycle focus.
- Changes are committed before starting US-019.
- Runtime/watch processes and temporary artifacts are stopped or documented.
- M001 real-provider release-readiness gap remains visible for the later MVP release gate.

**Risks / Assumptions:**

- Passing US-018 validates Campaign Record product-accessible deletion behavior only. It does not prove real Session Processing provider cleanup, physical raw-audio erasure, or real provider readiness.

**Validation Evidence (2026-06-14):**

- Passed: `npm run test:unit -- src/lib/modules/campaign-record/core/session-record-unpublished-deletion.service.spec.ts` passed 1 file / 8 tests.
- Passed: `npm run test:integration -- src/lib/server/modules/us018-unpublished-deletion-persistence.integration.spec.ts` passed 1 file / 7 tests and revalidated the US-018 migration/persistence path.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` passed 1 file / 42 tests.
- Passed: `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` passed 1 file / 26 tests.
- Passed: `npm run test:e2e -- --grep "US-018"` passed 3 Playwright tests.
- Passed: `npm run validate` passed typecheck, lint, import boundaries, skill validation, unit coverage, full integration, and build.
- Passed through `npm run validate`: `npm run check` reported 0 Svelte diagnostics.
- Passed through `npm run validate`: `npm run lint` reported all matched files use Prettier style and no ESLint errors.
- Passed through `npm run validate`: `npm run check:boundaries` reported no dependency violations across 177 modules / 148 dependencies.
- Passed through `npm run validate`: `npm run validate:skills` validated 12 skills and 33 referenced resources.
- Passed through `npm run validate`: `npm run test:coverage` passed 20 files / 153 tests with 86.48% statements, 77.62% branches, 85.59% functions, and 86.41% lines.
- Passed through `npm run validate`: `npm run test:integration` passed 24 files / 179 tests.
- Passed through `npm run validate`: `npm run build` completed the SvelteKit/Cloudflare build.
- Passed: `npm run validate:browser` passed 5 component files / 84 tests and 29 Playwright tests.
- Passed: `git diff --check`.
- Passed: US-018 production diff provider/private-material scan over `git diff -U0 8aee60b..HEAD -- src ":(exclude)*.spec.ts" ":(exclude)*.e2e.ts"` found expected `storageKey` additions only in server-only cleanup-intent, persistence/fake repository, and schema/migration code. It found no Voxtral/Mistral provider calls, `MISTRAL_API_KEY`, API-key handling, prompts, provider payloads, private URLs, download URLs, or client logging additions.
- Passed: US-018 client/UI diff scan over `git diff -U0 8aee60b..HEAD -- src/lib/components src/routes ":(exclude)*.spec.ts" ":(exclude)*.e2e.ts"` had no matches for provider/API-key/storage-key/private-URL/prompt/logging markers.
- Passed: focused touched client/E2E scan found only negative route assertions for `private/raw-audio`, `storageKey`, and `downloadUrl`; no client/UI code exposed those values.
- Not applicable: real Voxtral/Mistral provider validation for this story, because US-018 deletes already-owned Campaign Record materials. The broader M001 real-provider release-readiness gap remains open.

**Acceptance Traceability:**

- `AC1` passed through core service tests, persistence integration, remote integration, component validation, and focused Playwright evidence that an invited member deletes an unpublished non-active draft after explicit confirmation and product-accessible raw audio, transcript, generated campaign log, and generated draft revisions stop rendering in the campaign workspace.
- `AC2` passed through tombstone-aware persistence and remote behavior, component deleted-state material hiding, and focused Playwright evidence that campaign list and direct session routes no longer expose deleted unpublished draft artifacts after deletion.
- `AC3` passed through core/persistence/remote published-record guards, component published-deferral states, and focused Playwright evidence that published official records remain visible and destructive unpublished-draft controls are not shown for published sessions.

**Security / Privacy Evidence:**

- Campaign Record core authorizes deletion readiness and delete commands before loading private deletion eligibility or mutating material state.
- Remote driver results are UI-safe and do not include raw-audio storage keys, private URLs, transcript text, campaign-log content, provider payloads, prompts, or cleanup internals.
- Delete confirmation commands carry only `campaignId` and `sessionId` from the client. Actor, authorization, timestamps, stale-state checks, and persistence decisions remain server/core owned.
- Denied and unauthenticated paths are covered by remote integration tests, component denied/unavailable states, focused non-member route E2E, and the full Playwright route suite.
- Published records remain stable by contract and route evidence; published-record deletion remains deferred.
- Active-processing deletion remains unavailable in US-018 and is not silently handled by this flow. US-019/ADR-005 owns processing-job abandonment, local work stop, best-effort provider cancellation, and late-callback idempotency.
- Physical erasure, provider cancellation, audit-retention removal, legal-hold behavior, admin cleanup, public sharing, and provider diagnostics were not added as US-018 product claims.

**Review Report (2026-06-14):**

- Review target: US-018 completed Task set and T005 acceptance/security/validation evidence.
- Review mode: mixed validation, implementation, product surface, security/privacy, and lifecycle drift.
- Source intent: US-018 story, reviewed `DESIGN.md`, reviewed task breakdown, ADR-005, ADR-007, ADR-010, ADR-011, ADR-014, ADR-017, `AGENTS.md`, and `docs/STATE.md`.
- Verdict: pass.
- Findings: no blocking findings.
- Traceability: AC1, AC2, and AC3 are fully evidenced by focused core, persistence, remote, component, E2E, full validation, browser validation, and scan results listed above.
- Missing evidence: none for US-018 final acceptance. Real Voxtral/Mistral provider validation is not applicable to US-018 and remains a separate M001 release-readiness gate.
- Risks / assumptions: US-018 proves non-active Campaign Record unpublished-draft deletion only. Active-processing deletion remains US-019/ADR-005, and real Session Processing provider readiness remains a broader M001 release-readiness gap.
- Recommended next skill: `product-direction` for `US-019` story design.

**Handoff / Lifecycle Evidence (2026-06-14):**

- US-018 story and milestone status are updated to implemented.
- `docs/STATE.md` advances from US-018 final evidence to US-019 story-level product direction.
- No runtime/watch processes remain required; Playwright-managed web servers exited after validation.
- M001 real Voxtral/Mistral provider-readiness gap remains visible in `docs/STATE.md`.
