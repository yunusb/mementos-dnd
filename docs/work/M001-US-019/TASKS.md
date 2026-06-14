# Tasks - US-019 Delete an Unpublished Draft During Active Processing

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-019 - Delete an Unpublished Draft During Active Processing](../../product/milestones/M001/user-stories/US-019-delete-an-unpublished-draft-during-active-processing.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design: [US-019 Design](DESIGN.md)
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-004](../../decisions/ADR-004-split-session-processing-from-campaign-record.md), [ADR-005](../../decisions/ADR-005-delete-unpublished-sessions-during-active-processing.md), [ADR-007](../../decisions/ADR-007-snapshot-campaign-log-and-transcript-on-publication.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-017](../../decisions/ADR-017-adopt-shadcn-svelte-ui-foundation.md)

## Acceptance Criteria Map

- `AC1`: Given an unpublished session draft is in `Transcribing` or `Generating Campaign Log`, when an invited table member deletes the draft, then product-accessible session materials are removed from the campaign workspace.
- `AC2`: Given deletion is requested while processing is active, when deletion completes, then later processing results do not expose or recreate the deleted draft artifacts in the campaign workspace.
- `AC3`: Given invited table members later open the campaign, when the active-processing deletion has completed, then the deleted session draft and its generated artifacts are no longer available.

## Review Status

- Task breakdown drafted on 2026-06-14.
- Task breakdown reviewed on 2026-06-14.
- Task breakdown verdict: pass.
- Recommended next step: start `US019-T001`.

## Task Overview

| ID         | Task                                                               | Primary Skill / Focus              | Status  | Depends On               | Validation                                                                 |
| ---------- | ------------------------------------------------------------------ | ---------------------------------- | ------- | ------------------------ | -------------------------------------------------------------------------- |
| US019-T001 | Define active-processing deletion and abandonment contracts        | tdd                                | Complete | DESIGN, ADR-005, ADR-010 | Campaign Record and Session Processing core tests                          |
| US019-T002 | Persist active-processing deletion and abandoned processing state  | Database implementation focus      | Complete | US019-T001               | Drizzle/fake persistence, migration, idempotency, and late-guard tests     |
| US019-T003 | Wire fake/local abandonment, cleanup, and late-outcome no-ops      | Backend integration focus          | Complete | US019-T001, US019-T002   | Fake/local wiring integration and processing outcome tests                 |
| US019-T004 | Expose active-processing deletion through SvelteKit remote drivers | sveltekit                          | Complete | US019-T001, US019-T003   | Remote-driver and access-control integration tests                         |
| US019-T005 | Build member-facing active-processing deletion UI                  | svelte-5                           | Complete | US019-T004, DESIGN       | Component and browser validation                                           |
| US019-T006 | Add US-019 acceptance, security, and validation evidence           | Validation and security evidence   | Complete | US019-T005               | Focused acceptance, late-result, boundary, browser, build, and scan gates  |

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

Each implementation Task should finish with implementation review, task/state documentation updates, a commit, and cleanup of any required local runtime before advancing `docs/STATE.md` to the next Task.

## Release-Readiness Review

- US-019 remains independently valid with seeded unpublished active-processing sessions, fake/local processing jobs, fake provider outcomes, and fake late-callback delivery.
- US-019 must prove product-level deletion, processing abandonment, local work stop behavior where modeled, and late-result no-op behavior through fake/local and persistence-backed validation.
- Provider cancellation is best-effort when supported and must not become a regular member-facing guarantee.
- Physical raw-audio object cleanup should be requested or tracked by infrastructure where implemented, but US-019 must not claim physical erasure, provider cancellation success, audit-retention removal, or legal-hold behavior.
- The root `.env` contains `MISTRAL_API_KEY`, but US-019 default validation must not call real Voxtral/Mistral providers.
- The M001 real Voxtral/Mistral provider-readiness gap remains open after this Task set unless a later dedicated provider-readiness gate proves real transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost records, and cost-capped real-provider validation. Because US-019 is the last planned M001 User Story, route to architecture/task planning for that release-readiness gate after US-019 before claiming MVP release readiness.

## Task Breakdown Review (2026-06-14)

**Verdict:** Pass.

**Scope reviewed:** US-019 acceptance-criteria traceability, reviewed story design, ADR-005 active-processing deletion semantics, Campaign Record and Session Processing ownership, Membership and Access authorization, late-result no-op behavior, published-record deletion deferral, product-accessible artifact removal, validation expectations, privacy/redaction posture, and M001 release-readiness separation.

**Findings:** No blocking findings.

**Traceability:**

- `AC1` is covered by active-processing deletion contracts in `US019-T001`, product-accessible deletion/abandoned-state persistence in `US019-T002`, fake/local orchestration in `US019-T003`, remote command exposure in `US019-T004`, member-facing confirmation UI in `US019-T005`, and final acceptance validation in `US019-T006`.
- `AC2` is covered by late-outcome contracts in `US019-T001`, late-guard persistence in `US019-T002`, fake/local late callback no-op validation in `US019-T003`, remote re-read validation in `US019-T004`, route E2E validation in `US019-T005`, and final evidence in `US019-T006`.
- `AC3` is covered by tombstone/list/direct-link behavior in `US019-T002`, fake/local and remote session/list reads in `US019-T003` and `US019-T004`, browser validation in `US019-T005`, and final evidence in `US019-T006`.

**Boundary review:**

- Campaign Record owns product-accessible deletion, tombstones, cleanup intent, and member-visible session/material visibility.
- Session Processing owns active job abandonment, local work stop behavior where modeled, provider-cancellation attempts when supported, and late callback/outcome no-op behavior.
- Membership and Access remains the authorization source before exposing deletion eligibility or processing details.
- ADR-007 remains binding: published records are stable snapshots and must not be deleted by this active-processing deletion flow.
- Provider cancellation, physical raw-audio cleanup, audit retention, legal hold, admin cleanup, and real-provider diagnostics remain outside the member-facing product promise.

**Validation review:**

- TDD is required for `US019-T001` because it changes framework-free Campaign Record and Session Processing application behavior, authorization, deletion eligibility, abandoned-job policy, and late-outcome contracts.
- Persistence, migration, idempotency, redacted operational facts, and fake/local parity are represented in `US019-T002`.
- Cross-context wiring, fake/local processing abandonment, late callback no-ops, and no-real-provider validation are represented in `US019-T003`.
- Access-controlled remote query/command validation is represented in `US019-T004`.
- Product-surface, accessibility, mobile, pending, success, direct-link deleted, published-deferred, denied-state, and redaction validation is represented in `US019-T005`.
- Acceptance, no-real-provider, redaction, coverage, integration, browser, build, review, handoff, and lifecycle evidence is represented in `US019-T006`.

**Release-readiness review:**

- US-019 remains independently valid with seeded active-processing sessions and fake/local late outcomes.
- Because US-019 is the last planned M001 User Story, the broader real Voxtral/Mistral provider-readiness gap must be routed to a dedicated release-readiness planning gate after US-019 before MVP release-readiness is claimed.

**Residual risks / assumptions:**

- Processing outcome paths may be spread across Session Processing and Campaign Record writers; implementation review must verify every transcript/campaign-log outcome path checks abandoned/deleted state before writing product-accessible artifacts.
- If abandoned-job persistence or provider-cancellation recording requires a new decision beyond ADR-005, pause and route to `architecture-direction`.

## Tasks

### US019-T001 - Define Active-Processing Deletion And Abandonment Contracts

**Status:** Complete
**Linked User Story:** US-019
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** tdd
**Additional Concerns:** cross-context contracts, authorization, idempotency, late-result guard, privacy, redaction
**Context / Area:** `src/lib/modules/campaign-record/core/**`, `src/lib/modules/session-processing/core/**`
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; it defines core contracts and does not call real providers.
**Fake/local-only Remainder:** Real Voxtral/Mistral provider cancellation, late callback delivery, processing usage/cost records, and real-provider validation remain unproven.

**Goal:**
Add framework-free contracts for deleting an unpublished draft during active processing, coordinating Campaign Record product-accessible removal with Session Processing abandoned-job semantics and late-outcome protection.

**Scope:**

- Extend or add Campaign Record deletion readiness/delete behavior for active `transcribing` and `generating_campaign_log` states.
- Define a Campaign Record-owned outbound SPI for requesting Session Processing abandonment after product-accessible deletion is accepted.
- Define Session Processing core abandonment command/result contracts for active jobs.
- Define abandoned-job state and late-outcome handling contracts so transcription and campaign-log outcomes for abandoned/deleted sessions become idempotent no-ops.
- Preserve Membership and Access authorization before loading private deletion eligibility or mutating materials.
- Preserve published-record guard behavior and stale confirmation outcomes.
- Return UI-safe results that expose only identifiers, active step, safe timestamps/actor metadata, and high-level outcome reasons.
- Keep raw-audio references, transcript text, campaign-log content, provider payloads, prompts, storage keys, private URLs, provider correlation IDs, and cancellation internals out of core results.

**Non-goals:**

- Drizzle schema/migration implementation.
- SvelteKit remote transport.
- Member-facing UI.
- Real provider cancellation or real queue callbacks.
- General processing cancellation UX, published-record deletion, physical erasure guarantees, legal hold, audit retention policy, public sharing, or admin cleanup dashboards.

**Dependencies:**

- US-019 story design.
- ADR-005 active-processing deletion semantics.
- Existing US-018 unpublished non-active deletion contracts and persistence behavior.
- Existing Session Processing status and outcome contracts.

**Implementation Notes:**

- Prefer explicit Session Processing abandonment contracts rather than treating active-processing deletion as an unavailable variant of US-018.
- Late outcome handling should be modeled in Session Processing and Campaign Record outcome handlers, not in UI code.
- If existing processing statuses cannot represent abandoned jobs safely, T002 must add persistence for it rather than overloading failed/deleted states.
- Keep cross-context calls through explicit service API/SPIs; do not import Session Processing infrastructure into Campaign Record core.

**Validation:**

- TDD core/application tests for:
  - invited member reads deletion readiness for `transcribing` active-processing unpublished draft;
  - invited member reads deletion readiness for `generating_campaign_log` active-processing unpublished draft with existing draft transcript support;
  - delete command removes product-accessible material and requests processing abandonment for active jobs;
  - delete command returns UI-safe results without private content or provider details;
  - published sessions still return published-record deletion deferred and do not abandon processing;
  - stale outcomes for already-deleted, not-found, no-longer-active, inaccessible, and invalid input remain safe;
  - late transcription and campaign-log outcomes for an abandoned/deleted session are no-ops at the contract level;
  - non-member/unauthenticated readiness and delete denial happen before private eligibility or processing details are loaded.
- Run focused Campaign Record and Session Processing core tests plus `npm run test:coverage` after framework-free core changes.

**Definition of Done:**

- Campaign Record and Session Processing expose framework-free active-processing deletion/abandonment contracts.
- Core results are UI-safe and preserve denied/not-found/unavailable/stale privacy.
- Active-processing deletion is distinct from general processing cancellation.
- Core remains free of SvelteKit, Cloudflare bindings, Drizzle, provider SDKs, `$lib/server/**`, UI imports, route code, and browser APIs.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- Existing US-018 deletion contracts may need careful extension so non-active deletion remains unchanged and active-processing deletion gains abandonment behavior only when processing is active.
- If abandoned-job semantics require a new technical decision beyond ADR-005, pause and route to `architecture-direction` before implementation.

**Implementation Evidence (2026-06-14):**

- TDD red evidence:
  - `npm run test:unit -- src/lib/modules/campaign-record/core/session-record-unpublished-deletion.service.spec.ts src/lib/modules/session-processing/core/status.service.spec.ts` initially failed as expected: `SessionProcessingServiceApi` had no `abandonProcessingJob` method, and Campaign Record deletion readiness did not expose UI-safe `activeProcessing.activeStep`.
- Green implementation:
  - Campaign Record core now accepts active-processing deletion records with internal `jobId` plus `activeStep`, requests abandonment through a Campaign Record-owned `SessionProcessingAbandonmentPort`, and maps readiness/deletion results to UI-safe `activeStep` only.
  - Session Processing core now has an explicit `abandonProcessingJob` command with required `activeStep`, records `abandoned` as a terminal status, and treats late transcription/campaign-log transitions and failures as no-ops by returning the abandoned status without another save.
  - The existing US-018 `active_processing` unavailable status remains available for legacy/non-migrated repository paths until T002/T003 wire the active deletion repository behavior.
  - Drizzle abandoned-status persistence is intentionally guarded in the mapper and remains for `US019-T002`; no schema/migration claim is made in T001.
- Additional validation coverage:
  - Campaign Record tests cover invited-member active deletion readiness for `transcription` and `campaign_log_generation`, deletion abandonment request metadata, redacted UI-safe results, published-record deferral, active-processing legacy unavailable behavior, already-deleted safety, access denial before private eligibility lookup, and invalid input before mutation.
  - Session Processing tests cover abandoned transcription jobs, abandoned campaign-log generation jobs, terminal late transition behavior, required active step, and save-count no-op evidence after late outcomes.
- Final validation:
  - `npm run test:unit -- src/lib/modules/campaign-record/core/session-record-unpublished-deletion.service.spec.ts src/lib/modules/session-processing/core/status.service.spec.ts`: 2 files / 22 tests passed.
  - `npm run test:coverage`: 20 unit files / 157 tests passed; statements 86.52%, branches 77.6%, functions 85.51%, lines 86.46%.
  - `npm run check`: passed with 0 Svelte diagnostics.
  - `npm run lint`: passed.
  - `npm run check:boundaries`: passed with 177 modules / 148 dependencies and no dependency violations.
  - `git diff --check`: passed.
- Implementation review:
  - Review mode: implementation + validation.
  - Verdict: pass after tightening `AbandonProcessingJobCommand.activeStep` from optional to required and removing command-only `activeStep` from persisted status objects.
  - No real Voxtral/Mistral provider calls were added or run; the M001 real-provider release-readiness gap remains open.

### US019-T002 - Persist Active-Processing Deletion And Abandoned Processing State

**Status:** Complete
**Linked User Story:** US-019
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Database implementation focus
**Relevant Installed Skills:** tdd
**Additional Concerns:** migration safety, transactionality, idempotency, late-result guard, raw-audio cleanup intent, redaction
**Context / Area:** `src/lib/server/modules/campaign-record/**`, `src/lib/server/modules/session-processing/**`, `src/lib/server/db/migrations/**`, fake repositories
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; persistence and fake/local processing state can be validated without real providers.
**Fake/local-only Remainder:** Real queue/provider callback delivery, real provider cancellation, and real provider usage/cost records remain unproven.

**Goal:**
Persist active-processing deletion and Session Processing abandoned-job state so product-accessible campaign materials disappear immediately and late processing outcomes cannot recreate deleted artifacts.

**Scope:**

- Add minimal schema/migration changes needed for abandoned processing job state, abandoned timestamps/actor metadata where appropriate, ignored-late-outcome records or counters where needed, and cleanup intent metadata.
- Reuse US-018 tombstone/product-accessible cleanup behavior for active-processing sessions while preserving active-processing-specific abandonment state.
- Implement fake/local and Drizzle behavior for active-processing deletion and abandoned-job contracts from T001.
- Ensure deletion is idempotent and transactional for product-accessible Campaign Record material removal.
- Ensure active jobs can transition to abandoned from `transcribing` and `generating_campaign_log`.
- Ensure late transcript/campaign-log outcome persistence attempts for abandoned/deleted sessions are no-ops and do not recreate Campaign Record materials.
- Record redacted operational facts needed for diagnostics: identifiers, active step, actor, abandoned state, local stop outcome where modeled, cancellation attempt/result where modeled, ignored late outcome count, and failure classes.
- Keep raw-audio storage keys and provider correlation IDs server-only; do not expose them in core/remote/UI results.

**Non-goals:**

- Remote driver implementation.
- Member-facing UI.
- Real R2/Queue/Voxtral/Mistral provider calls.
- User-visible cancellation workflow, admin cleanup console, physical raw-audio erasure guarantee, legal hold, audit retention policy, public sharing, or published-record deletion.

**Dependencies:**

- US019-T001 contracts.
- Existing US-018 deletion tombstone and cleanup-intent persistence.
- Existing Session Processing job/status persistence.

**Implementation Notes:**

- Prefer additive migrations over rewriting existing migrations.
- Product-accessible removal must remain strongly consistent even if physical cleanup and provider cancellation are eventually consistent.
- Abandoned processing state should be distinct from failed state so user-facing recovery and operational diagnostics do not conflate deletion with failure.
- Every processing outcome writer that can store transcript or campaign-log material must check abandoned/deleted state before writing.

**Validation:**

- Focused integration tests for Drizzle and fake/local repositories:
  - migration chain applies cleanly;
  - active `transcribing` session deletion removes product-accessible materials and records abandoned state;
  - active `generating_campaign_log` session deletion removes existing draft transcript/supporting material and records abandoned state;
  - repeated deletion is idempotent and safe;
  - late transcription outcome after deletion does not recreate transcript material or ready state;
  - late campaign-log outcome after deletion does not recreate campaign-log material or ready state;
  - published sessions block this flow and remain unchanged;
  - non-member/unauthenticated paths do not load private materials or processing details;
  - raw-audio cleanup intent and operational records are server-only/redacted.
- Run focused persistence integration, migration checks, adjacent Session Processing outcome integration, `npm run check`, `npm run lint`, `npm run check:boundaries`, and `git diff --check`.

**Definition of Done:**

- Active-processing deletion and abandoned processing state persist in Drizzle/Postgres and fake/local adapters.
- Late outcome writers cannot recreate deleted Campaign Record artifacts.
- Published records and non-active US-018 deletion behavior remain stable.
- Operational records are redacted and do not log private content.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- Processing outcome paths may be spread across multiple writers; review must flag any path that can still write Campaign Record artifacts after abandonment.

**Implementation Evidence (2026-06-14):**

- Test-first/red evidence:
  - `npm run test:integration -- src/lib/server/modules/us005-processing-status-persistence.integration.spec.ts src/lib/server/modules/us018-unpublished-deletion-persistence.integration.spec.ts` initially failed because the US-019 abandoned-state migration did not exist, fake operational records did not store abandonment metadata, and active-processing deletion repositories still returned `active_processing_deletion_unavailable`.
  - A later focused red check proved late draft transcript/campaign-log writer calls could recreate stored draft rows after deletion; this drove explicit fake and Drizzle writer no-op guards for deleted sessions.
- Green implementation:
  - Added `0013_us019_abandoned_processing_state.sql` for the `abandoned` Session Processing status enum and `0014_us019_abandoned_processing_columns.sql` for abandoned step/time/actor columns plus an updated status consistency constraint.
  - Updated every PGlite migration-chain fixture that previously stopped at US-018 to apply the new US-019 migrations.
  - Drizzle and fake `ProcessingStatusRepository` adapters now persist and reload `abandoned` status with `abandonedStep`, `abandonedAt`, and `abandonedBy`, and write redacted operational records with the active step and actor metadata.
  - Campaign Record fake and Drizzle deletion repositories now allow active-processing deletion only when the processing status snapshot carries a job id, return the internal abandonment reference to the core service, and preserve the legacy unavailable result when active status lacks a job reference.
  - Campaign Record draft transcript and draft campaign-log writers now no-op after an unpublished session tombstone, so late processing outcomes cannot recreate stored product-accessible draft rows.
- Final validation:
  - `npm run test:integration -- src/lib/server/modules/us005-processing-status-persistence.integration.spec.ts src/lib/server/modules/us018-unpublished-deletion-persistence.integration.spec.ts`: 2 files / 16 tests passed.
  - `npm run test:integration`: 24 files / 185 tests passed.
  - `npm run check`: passed with 0 Svelte diagnostics.
  - `npm run lint`: passed.
  - `npm run check:boundaries`: passed with 177 modules / 148 dependencies and no dependency violations.
  - `git diff --check`: passed.
  - `npm run validate`: passed; includes check, lint, boundaries, skill validation, 20 unit files / 157 coverage tests, 24 integration files / 185 tests, and production build.
  - Coverage from `npm run validate`: statements 86.52%, branches 77.6%, functions 85.51%, lines 86.46%.
  - Changed-production-code scan over `src` excluding specs found no Mistral/Voxtral/API-key/provider payload/prompt/private URL/raw-audio/transcript/campaign-log content leakage matches.
- Implementation review:
  - Review mode: implementation + validation.
  - Verdict: pass.
  - T002 does not wire real providers, real queues, or provider cancellation; fake/local and Drizzle persistence paths are validated, and the M001 real Voxtral/Mistral release-readiness gap remains open.

### US019-T003 - Wire Fake/Local Abandonment, Cleanup, And Late-Outcome No-Ops

**Status:** Complete
**Linked User Story:** US-019
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Backend integration focus
**Additional Concerns:** fake/local parity, processing orchestration, late callbacks, idempotency, observability, no-real-provider calls
**Context / Area:** `src/lib/server/modules/**/wiring.ts`, fake/local Session Processing runtime and provider adapters
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; fake/local wiring proves orchestration without real providers.
**Fake/local-only Remainder:** Real Cloudflare Queue delivery, real Voxtral/Mistral provider callbacks, and real provider cancellation remain unproven.

**Goal:**
Compose Campaign Record active-processing deletion with Session Processing fake/local abandonment so default validation proves product deletion, abandoned jobs, stopped local work where modeled, and ignored late outcomes.

**Scope:**

- Wire Campaign Record active-processing delete behavior to Session Processing abandonment through server-only composition.
- Add fake/local controls or fixtures for `transcribing` and `generating_campaign_log` active sessions that can be deleted.
- Add fake/local late transcription and campaign-log outcome delivery after deletion, and prove they become no-ops.
- Add fake/local provider-cancellation capability/result simulation only as server-side diagnostics when useful; do not expose it to regular member UI.
- Ensure diagnostics/logging record identifiers, state, attempts, durations, cancellation attempt/result where modeled, and ignored-late-outcome count without raw audio, transcript, campaign-log content, prompts, or provider payloads.
- Preserve existing upload, retry, ready-for-review, publication, correction, and US-018 non-active deletion flows.

**Non-goals:**

- Real Queue/R2/Voxtral/Mistral calls.
- Provider SDK integration.
- Member-facing UI.
- Published-record deletion or general processing cancellation UX.

**Dependencies:**

- US019-T001 contracts.
- US019-T002 persistence and abandoned-state behavior.
- Existing fake/local processing runtime and US-018 deletion wiring.

**Implementation Notes:**

- Fake/local late-outcome controls should be deterministic and test-only or local-only.
- Keep composition in `$lib/server/**` wiring and infra; context cores should depend only on service APIs/SPIs.
- If fake/local provider diagnostics already exist, extend them rather than adding a parallel diagnostics format.

**Validation:**

- Focused fake/local integration tests for:
  - active `transcribing` deletion calls processing abandonment and removes product-accessible materials;
  - active `generating_campaign_log` deletion calls processing abandonment and removes product-accessible materials;
  - late fake transcription outcome after deletion is ignored and logged redacted;
  - late fake campaign-log outcome after deletion is ignored and logged redacted;
  - provider-cancellation unsupported/supported fake states do not change product deletion success;
  - adjacent upload/retry/outcome flows still pass.
- Run focused wiring integration, adjacent Session Processing integration, `npm run check`, `npm run lint`, `npm run check:boundaries`, and changed-code no-real-provider/redaction scans.

**Definition of Done:**

- Fake/local runtime can exercise all US-019 acceptance paths without real providers.
- Late outcomes after active-processing deletion cannot recreate deleted Campaign Record artifacts.
- Diagnostics remain redacted.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- Fake/local controls must not create test-only product behavior that production adapters cannot later mirror through the same core contracts.

**Implementation Evidence (2026-06-14):**

- Test-first/red evidence:
  - `npm run test:integration -- src/lib/server/modules/us019-active-processing-deletion-wiring.integration.spec.ts` initially failed as expected because the server-only `SessionProcessingServiceAbandonmentPort` did not exist.
- Green implementation:
  - Added a server-only Campaign Record abandonment adapter that maps Campaign Record active-processing deletion requests into `SessionProcessingServiceApi.abandonProcessingJob`.
  - Fake/local Campaign Record wiring now composes active-processing deletion with Session Processing abandonment by default, and the seeded active-processing deletion fixture carries a job id while deferring to real fake/local status once a job exists.
  - Fake/local Session Processing runtime now exposes deterministic late transcription and campaign-log outcome controls that re-run provider-shaped results, check abandoned status before writing Campaign Record materials, keep the status abandoned, and record redacted `late_outcome_ignored` diagnostics with ignored-outcome counts.
  - Fake/local abandonment diagnostics record identifiers, active step, actor, timestamp, and unsupported provider-cancellation result without exposing raw audio storage keys, transcript text, campaign-log content, prompts, or provider payloads.
- Validation:
  - `npm run test:integration -- src/lib/server/modules/us019-active-processing-deletion-wiring.integration.spec.ts`: 1 file / 2 tests passed.
  - `npm run test:integration -- src/lib/server/modules/us004-processing-wiring.integration.spec.ts src/lib/server/modules/us008-retry-processing-wiring.integration.spec.ts src/lib/server/modules/us018-unpublished-deletion-persistence.integration.spec.ts src/lib/server/modules/us019-active-processing-deletion-wiring.integration.spec.ts`: 4 files / 19 tests passed.
  - `npm run validate`: passed; includes check, lint, boundaries, skill validation, 20 unit files / 157 coverage tests, 25 integration files / 187 tests, and production build.
  - Coverage from `npm run validate`: statements 86.52%, branches 77.6%, functions 85.51%, lines 86.46%.
  - After implementation-review cleanup, reran `npm run test:integration -- src/lib/server/modules/us019-active-processing-deletion-wiring.integration.spec.ts`, `npm run check`, `npm run lint`, `npm run check:boundaries`, and `git diff --check`; all passed.
  - Changed-production-code scan found no Mistral/Voxtral/API-key/provider payload/prompt/private URL matches.
- Implementation review:
  - Review mode: implementation + validation + lifecycle gap.
  - Verdict: pass after replacing a fake/local diagnostics type import in the Campaign Record abandonment adapter with a local structural diagnostics sink.
  - No real Voxtral/Mistral provider calls were added or run; the M001 real-provider release-readiness gap remains open.

### US019-T004 - Expose Active-Processing Deletion Through SvelteKit Remote Drivers

**Status:** Complete
**Linked User Story:** US-019
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** sveltekit
**Relevant Installed Skills:** svelte-5
**Additional Concerns:** transport validation, access control, redaction, stale-state mapping, import boundaries
**Context / Area:** `src/lib/modules/campaign-record/adapters/drivers/remote/**`, `src/lib/server/modules/**/wiring.ts`
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable to this Task; remote drivers expose core behavior and do not call real providers.
**Fake/local-only Remainder:** Real provider/queue delivery remains unproven.

**Goal:**
Expose active-processing deletion readiness and delete confirmation through UI-safe SvelteKit remote drivers that delegate policy and orchestration to Campaign Record and Session Processing services.

**Scope:**

- Extend existing US-018 deletion remotes or add active-processing-specific remote result codes only where needed for clear UI states.
- Validate transport input before caller extraction where possible.
- Map fake/local authenticated callers through existing auth seams.
- Delegate authorization, active-processing eligibility, product-accessible cleanup, abandonment, idempotency, and stale-state policy to services.
- Return UI-safe outcomes for ready, deleted, already-deleted, not-found, published-deferred, not-active/unavailable, abandonment-unavailable if needed, invalid-input, and access-denied states.
- Ensure remote responses do not expose raw-audio storage keys, transcript text, campaign-log content, provider payloads, prompts, job IDs, provider correlation IDs, private URLs, cancellation internals, or cleanup internals.

**Non-goals:**

- Core/persistence behavior beyond consuming T001-T003.
- Member-facing UI.
- Real provider calls, queues, published-record deletion, physical erasure, admin cleanup, or general processing cancellation.

**Dependencies:**

- US019-T001 contracts.
- US019-T003 server-only fake/local wiring.

**Implementation Notes:**

- Reuse the existing session-material remote driver pattern where possible so route/UI code has one deletion surface with state-specific results.
- Keep remote functions outside `$lib/server` and import server-only wiring only through existing SvelteKit remote driver patterns.
- Preserve existing US-018 non-active deletion remote behavior.

**Validation:**

- Focused remote integration tests for:
  - invited member reads active-processing deletion readiness and confirms deletion for `transcribing`;
  - invited member reads active-processing deletion readiness and confirms deletion for `generating_campaign_log`;
  - late outcomes after remote deletion do not reappear through remote session/list reads;
  - published sessions return published-deletion-deferred/unavailable without mutation;
  - already-deleted/not-found/repeated delete results are UI-safe;
  - non-member and unauthenticated direct remote calls do not expose processing status, material details, raw-audio references, transcript/campaign-log content, storage keys, private URLs, provider payloads, job IDs, or deletion controls.
- Run focused remote tests, adjacent session-material/session-processing remote tests, `npm run check`, `npm run lint`, `npm run check:boundaries`, and changed-code redaction/no-real-provider scans.

**Definition of Done:**

- SvelteKit remote functions expose US-019 active-processing deletion behavior through typed UI-safe results.
- Driver adapters validate transport input and delegate policy to core/services.
- Server-only wiring composes fake/local and Drizzle implementations without boundary violations.
- Denied/error/stale paths remain redacted.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- If the existing US-018 remote result shape cannot represent active-processing deletion clearly, extend it in a backward-compatible way rather than adding route-specific business logic.

**Implementation Evidence (2026-06-14):**

- Test-first/red evidence:
  - `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` initially failed as expected because active-processing deletion readiness/deletion remote payloads omitted `activeProcessing.activeStep` and `abandonedProcessing.activeStep`.
- Green implementation:
  - Extended the existing US-018 unpublished deletion remote DTOs with optional UI-safe active-processing references that expose only `activeStep`.
  - Existing SvelteKit remote query/command exports continue to serve as the deletion readiness/delete surface; no separate route-specific business logic was added.
  - Remote tests now cover invited-member active `transcribing` and `generating_campaign_log` deletion readiness/delete success, repeated deleted reads, late material writes after remote deletion staying hidden from remote session/list reads, and job-id redaction.
- Validation:
  - `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts`: 1 file / 45 tests passed.
  - `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-processing.integration.spec.ts src/lib/server/modules/us019-active-processing-deletion-wiring.integration.spec.ts`: 3 files / 57 tests passed.
  - `npm run check`: passed with 0 Svelte diagnostics.
  - `npm run lint`: passed.
  - `npm run check:boundaries`: passed with 179 modules / 149 dependencies and no dependency violations.
  - `git diff --check`: passed.
  - Changed-production-code scan over touched remote production files found no Mistral/Voxtral/API-key/provider payload/prompt/private URL/storage-key/job-id leakage matches.
  - `npm run validate`: passed; includes check, lint, boundaries, skill validation, 20 unit files / 157 coverage tests, 25 integration files / 190 tests, and production build.
  - Coverage from `npm run validate`: statements 86.52%, branches 77.6%, functions 85.51%, lines 86.46%.
- Implementation review:
  - Review mode: implementation + validation + lifecycle gap.
  - Verdict: pass.
  - No real Voxtral/Mistral provider calls were added or run; the M001 real-provider release-readiness gap remains open.

### US019-T005 - Build Member-Facing Active-Processing Deletion UI

**Status:** Complete
**Linked User Story:** US-019
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** svelte-5
**Relevant Installed Skills:** sveltekit, shadcn-svelte
**Additional Concerns:** product surface, accessibility, mobile, confirmation, success navigation, denied/unavailable states, privacy
**Context / Area:** `src/lib/components/campaign-record/**`, `src/routes/**`
**Release-readiness Impact:** Uses fake/local only
**Real-path Evidence:** Not applicable; UI consumes Campaign Record remotes and does not call real providers.
**Fake/local-only Remainder:** Real provider processing remains unproven by this Task.

**Goal:**
Add the member-facing active-processing deletion surface that lets invited members delete unpublished drafts while transcription or campaign-log generation is active after explicit confirmation, and keeps deleted artifacts and late results out of workspace views.

**Scope:**

- Render active-processing deletion readiness near processing status and unpublished draft context.
- Show confirmation naming the session, active step, removal scope, and late-result protection.
- Use member-facing language such as "Delete in-progress draft"; avoid provider cancellation, job IDs, provider payloads, or diagnostics in regular member copy.
- Show pending, success, already-deleted/not-found, stale published, no-longer-active/unavailable, denied, invalid-input, and mobile states.
- After success, move the member to safe campaign/session-list orientation or show a deleted state without rendering removed private artifacts or processing status.
- Ensure campaign session list or direct-link behavior does not expose deleted active-processing draft artifacts after deletion.
- Keep published sessions stable and communicate published-record deletion deferral without destructive published-record controls.
- Avoid public-sharing, provider diagnostic, storage-browser, audit/legal, physical erasure, guaranteed cancellation, or admin cleanup claims.

**Non-goals:**

- Core/persistence/remote behavior beyond consuming T004.
- Published-record deletion.
- General processing cancellation UX.
- Admin cleanup console, provider cancellation UI, legal hold/audit retention UI, physical raw-audio erasure UI, public sharing, or real provider calls.

**Dependencies:**

- US019-T004 remote readiness/delete behavior.
- US-019 story design.
- Existing session workspace, processing status, deletion, and session list components.

**Implementation Notes:**

- Use Svelte 5 runes and existing app-owned component patterns.
- Use shadcn-svelte primitives through existing app-owned UI boundaries.
- Prefer extending the existing US-018 deletion panel if it keeps copy/states clear; split only if active-processing behavior becomes harder to understand.
- Ensure focus and feedback move to useful status after deletion success or unavailable/stale outcomes.
- Use feature-complete test doubles for active-processing remote delete/readiness behavior in component tests.

**Validation:**

- Component tests for active `transcribing`, active `generating_campaign_log`, confirmation/cancel, pending, success state, late-result hidden state where representable, published-record deferral, already-deleted/not-found, denied, unavailable, and no deleted artifact rendering after success.
- Playwright route E2E for:
  - invited member deletes a `transcribing` unpublished draft;
  - invited member deletes a `generating_campaign_log` unpublished draft with existing draft transcript support;
  - late fake outcomes after deletion do not expose deleted raw audio, transcript, or campaign-log content through campaign list or direct link;
  - published session does not expose active-processing deletion and keeps official record stable;
  - non-member direct link does not expose deletion controls, processing state, job details, or private material;
  - mobile no-horizontal-overflow and reachable confirmation/cancel actions.
- Run `npm run validate:browser`, focused component/E2E tests, `npm run check`, `npm run lint`, and changed-code privacy/no-real-provider scans.

**Definition of Done:**

- Invited members can delete eligible active-processing unpublished drafts from the session workspace after confirmation.
- Deleted artifacts and processing state are no longer rendered in workspace/list/direct-link surfaces.
- Late fake outcomes do not recreate visible artifacts.
- Published records are not deleted by this flow.
- Denied/unavailable/deleted/stale states are specific, accessible, and redacted.
- Mobile and desktop surfaces have no overlap or horizontal overflow.
- M001 real-provider release-readiness gap remains tracked and unclosed by this Task.

**Risks / Assumptions:**

- If UI copy implies guaranteed provider cancellation, revise before implementation review; the product promise is workspace removal and late-result protection.

**Implementation Evidence (2026-06-14):**

- TDD/product-surface red evidence:
  - `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts` initially failed as expected because active-processing deletion readiness still rendered the old non-active "Delete unpublished draft" surface instead of the new "Delete in-progress draft" confirmation.
  - `npm run test:e2e -- src/routes/campaign-session.e2e.ts -g "US-019"` initially passed the transcribing route case and failed the generating-campaign-log route case because the fake app did not yet seed a `generating_campaign_log` active-deletion session.
- Green implementation:
  - The existing unpublished-draft deletion panel now renders active-processing deletion copy, action labels, active-step confirmation, pending status text, success text, late-result protection copy, and background-cleanup caveat without exposing provider, job, storage, or prompt details.
  - `SessionMaterials` hides removed raw audio, draft transcript, draft campaign log, and generated draft revision surfaces after active-processing deletion success.
  - Fake/local Campaign Record seeding now includes both `session-processing-delete` (`transcribing`) and `session-processing-campaign-log-delete` (`generating_campaign_log`) for browser validation; the synthetic job IDs remain server-only and route tests assert they are not rendered.
  - Route E2E now covers invited-member deletion for both active steps, mobile no-horizontal-overflow, campaign-list removal, direct-link deleted/unavailable state, published-record deferral, and non-member redaction of controls, active-step labels, job details, and private material.
- Focused validation:
  - `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts`: 1 file / 29 tests passed.
  - `npm run test:e2e -- src/routes/campaign-session.e2e.ts -g "US-018|US-019"`: 5 tests passed.
  - `npm run test:integration -- src/lib/server/modules/us019-active-processing-deletion-wiring.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts`: 2 files / 47 tests passed.
  - `npm run check`: passed with 0 Svelte diagnostics.
  - `npm run lint`: passed.
  - `npm run check:boundaries`: passed with 179 modules / 149 dependencies and no dependency violations.
  - `git diff --check`: passed.
- Full validation:
  - `npm run validate`: passed; includes check, lint, boundaries, skill validation, 20 unit files / 157 coverage tests, 25 integration files / 190 tests, and production build.
  - Coverage from `npm run validate`: statements 86.52%, branches 77.6%, functions 85.51%, lines 86.46%.
  - `npm run validate:browser`: passed; 5 component files / 87 tests and 31 Playwright E2E tests.
- Privacy/no-real-provider scan:
  - Changed production UI scan found no Mistral/Voxtral/API-key/provider/prompt/private-URL/storage-key/job-id strings.
  - Changed server fake/wiring scan found no real-provider/API-key/prompt/provider-payload additions; fake job IDs and fake raw-audio storage keys remain server-only test fixtures.
  - Component and route tests assert provider/job/private raw-audio/storage/download strings are not rendered.
- Implementation/product-surface review:
  - Review mode: implementation + validation + product surface + lifecycle gap.
  - Verdict: pass after adding explicit pending-state copy and title-cased processing-label redaction assertions.
  - No real Voxtral/Mistral provider calls were added or run; the M001 real-provider release-readiness gap remains open.

### US019-T006 - Add US-019 Acceptance, Security, And Validation Evidence

**Status:** Complete
**Linked User Story:** US-019
**Acceptance Criteria Covered:** AC1, AC2, AC3
**Primary Skill / Focus:** Validation and security evidence
**Additional Concerns:** final acceptance traceability, privacy, redaction, import boundaries, coverage, migration checks, browser validation, lifecycle handoff, release-readiness gap
**Context / Area:** `docs/work/M001-US-019/TASKS.md`, focused tests/checks across Campaign Record, Session Processing, persistence, remotes, UI, and route E2E
**Release-readiness Impact:** Tracks gap for later gate
**Real-path Evidence:** Not applicable for US-019 final acceptance by default; real-provider validation remains a separate M001 release-readiness gate because default validation uses fake/local processing jobs and late outcomes.
**Fake/local-only Remainder:** M001 real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, real provider cancellation behavior, queue/callback delivery, usage/cost records, and cost-capped real-provider validation remain unproven.

**Goal:**
Record final US-019 acceptance, security/privacy, validation, product-surface, late-result, and lifecycle evidence after implementation.

**Scope:**

- Trace US-019 acceptance criteria to focused core, persistence, wiring, remote, component, and E2E validation evidence.
- Prove invited-member deletion removes active-processing unpublished session drafts and product-accessible raw audio, transcript, campaign log, and generated draft artifacts from campaign workspace reads.
- Prove Session Processing records abandoned state and late transcription/campaign-log outcomes do not recreate deleted artifacts.
- Prove deleted active-processing draft artifacts stay unavailable through campaign list and direct-link paths.
- Prove published records are not deleted and published-record deletion remains deferred.
- Prove denied/unauthenticated paths do not expose deletion eligibility, processing state, private session materials, raw-audio references, transcript content, campaign-log content, storage keys, private URLs, provider payloads, job IDs, provider correlation IDs, or controls.
- Prove no physical erasure, guaranteed provider cancellation, audit-retention, legal-hold, published-record deletion, public-sharing, provider diagnostic, admin cleanup, or general cancellation claims were introduced.
- Record migration, import-boundary, no-real-provider, redaction, late-outcome, browser, build, and coverage evidence.
- Run implementation/product-surface review and update handoff/state after review passes.

**Non-goals:**

- New behavior beyond completing US-019.
- Real Voxtral/Mistral provider implementation or real-provider calls.
- Closing the broader M001 MVP release-readiness gap.

**Dependencies:**

- US019-T001 through US019-T005 complete.
- Implementation reviews for behavior tasks complete or findings resolved.

**Implementation Notes:**

- Use current repo validation commands and record exact pass/fail evidence.
- The no-real-provider scan should cover changed production code and verify no new provider imports, API keys, prompts, raw-audio storage keys in client/remote/core results, private URLs, provider payloads, job IDs, provider correlation IDs, or content logging were added.
- Because US-019 is the last planned M001 User Story, explicitly route to a real Voxtral/Mistral provider-readiness planning gate after US-019 before claiming MVP release readiness.
- If any validation fails, fix or record the failure before claiming US-019 implementation complete.

**Validation:**

- Focused Campaign Record and Session Processing core tests for active-processing deletion/abandonment contracts.
- Focused Drizzle/fake persistence integration tests and migration checks.
- Focused fake/local wiring and late-outcome integration tests.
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

- US-019 acceptance criteria are fully evidenced in this task doc.
- Review passes with no blocking findings.
- Story status and milestone task status are updated.
- `docs/STATE.md` advances to the next correct lifecycle focus.
- Changes are committed before any post-US-019 release-readiness work starts.
- Runtime/watch processes and temporary artifacts are stopped or documented.
- M001 real-provider release-readiness gap remains visible and is routed to a named planning gate before MVP release-readiness is claimed.

**Risks / Assumptions:**

- Passing US-019 validates fake/local active-processing deletion and late-outcome behavior by default. It does not prove real Voxtral/Mistral provider cancellation or callback behavior.

**Final Acceptance Evidence (2026-06-14):**

- Acceptance traceability:
  - `AC1` is evidenced by T001 core active-processing deletion contracts, T002 persistence/product-accessible cleanup, T003 fake/local abandonment wiring, T004 remote exposure, and T005 component/E2E deletion journeys for both `transcribing` and `generating_campaign_log`.
  - `AC2` is evidenced by T001 abandoned/late-transition no-op contracts, T002 no-op late writer behavior after deletion, T003 fake/local late transcription and campaign-log outcome controls, T004 remote reads staying deleted after late writes, and T005 route/list/direct-link checks that deleted active drafts do not reappear.
  - `AC3` is evidenced by T002 tombstone-aware reads/lists, T004 remote list/direct-link redaction, and T005 Playwright list/direct-link deleted states for invited members plus non-member concealment.
- Fresh focused validation:
  - `npm run test:unit -- src/lib/modules/campaign-record/core/session-record-unpublished-deletion.service.spec.ts src/lib/modules/session-processing/core/status.service.spec.ts`: 2 files / 22 tests passed.
  - `npm run test:integration -- src/lib/server/modules/us005-processing-status-persistence.integration.spec.ts src/lib/server/modules/us018-unpublished-deletion-persistence.integration.spec.ts src/lib/server/modules/us019-active-processing-deletion-wiring.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts`: 4 files / 63 tests passed.
  - `npm run test:component -- src/lib/components/campaign-record/session-materials.svelte.spec.ts`: 1 file / 29 tests passed.
  - `npm run test:e2e -- src/routes/campaign-session.e2e.ts -g "US-018|US-019"`: 5 tests passed.
- Full validation:
  - `npm run validate`: passed; includes check, lint, boundaries, skill validation, 20 unit files / 157 coverage tests, 25 integration files / 190 tests, and production build.
  - Coverage from `npm run validate`: statements 86.52%, branches 77.6%, functions 85.51%, lines 86.46%.
  - `npm run validate:browser`: passed; 5 component files / 87 tests and 31 Playwright E2E tests.
  - `git diff --check`: passed.
- Security/privacy and redaction:
  - Denied and deleted route/component tests assert no provider/job/private raw-audio/storage/download details are rendered.
  - Focused scan over US-019 UI/remote/core exposure surfaces found no real provider calls, Mistral/Voxtral API-key usage, provider imports, prompts, private URLs, or provider payload exposure.
  - Job IDs and storage keys remain core/server-only implementation details or fake/local server fixtures; core/remote/UI tests assert they are not returned in UI-safe results or rendered to members.
  - No raw audio content, transcript content, campaign-log content, provider payloads, prompts, provider correlation IDs, private URLs, or guaranteed provider-cancellation/physical-erasure claims were introduced.
- Product-surface review:
  - The active-processing delete action sits near processing status and draft context, names the active step in confirmation, announces pending/success states, leaves published records stable, and keeps mobile route checks free of horizontal overflow.
  - Review mode: final acceptance + validation + security/privacy + product surface + lifecycle gap.
  - Verdict: pass.
- Release-readiness gap:
  - US-019 is implemented and independently valid with fake/local processing and seeded active-processing states.
  - M001 is still not deployable-release-ready because real Voxtral/Mistral transcription, diarization, chunking/reconstruction, campaign-log generation, usage/cost recording, queue/callback behavior, and cost-capped real-provider validation remain unimplemented/unproven.
  - Next lifecycle step after committing T006: run `task-breakdown` for a dedicated M001 real-provider release-readiness gate before claiming MVP release readiness.
