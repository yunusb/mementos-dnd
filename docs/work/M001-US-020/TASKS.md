# Tasks - US-020 Prove Local Real-Provider Session Processing

## Source

- Milestone: [M001](../../product/milestones/M001/M001.md)
- User Story: [US-020 - Prove Local Real-Provider Session Processing](../../product/milestones/M001/user-stories/US-020-prove-local-real-provider-session-processing.md)
- Product Direction: [Product Direction](../../PRODUCT_DIRECTION.md); [Design](../../DESIGN.md); story design is not applicable because US-020 reuses existing member-facing upload, processing status, draft transcript, draft campaign-log, retry, review, and publication surfaces.
- Architecture Direction: [Architecture Direction](../../ARCHITECTURE_DIRECTION.md)
- ADRs: [ADR-001](../../decisions/ADR-001-split-membership-and-access-from-campaign-record.md), [ADR-003](../../decisions/ADR-003-constrain-long-session-audio-uploads.md), [ADR-004](../../decisions/ADR-004-split-session-processing-from-campaign-record.md), [ADR-008](../../decisions/ADR-008-adopt-cloudflare-first-sveltekit-stack-for-m001.md), [ADR-009](../../decisions/ADR-009-use-mistral-processing-and-mvp-cost-guardrails.md), [ADR-010](../../decisions/ADR-010-use-hexagonal-modules-with-drizzle-postgres.md), [ADR-011](../../decisions/ADR-011-enforce-hexagonal-import-boundaries.md), [ADR-012](../../decisions/ADR-012-adopt-local-first-development-with-fake-provider-adapters.md), [ADR-014](../../decisions/ADR-014-define-default-validation-gates.md), [ADR-015](../../decisions/ADR-015-use-provider-limit-aware-audio-chunking.md), [ADR-016](../../decisions/ADR-016-use-mistral-small-4-for-campaign-log-generation.md), [ADR-018](../../decisions/ADR-018-adopt-container-first-local-real-provider-path.md), [ADR-019](../../decisions/ADR-019-adopt-better-auth-for-m001-identity.md)
- US-020 real-provider validation contract: [REAL_PROVIDER_VALIDATION_CONTRACT.md](REAL_PROVIDER_VALIDATION_CONTRACT.md)

## Acceptance Criteria Map

- `AC1`: Given an invited table member has an accepted M001 recording in the local Docker/OCI real-provider environment, when processing is started, then the app and Session Processing worker move the session through processing without relying on fake transcription or fake campaign-log generation.
- `AC2`: Given the recording must be split for provider limits, when the worker processes the recording, then `ffmpeg` chunking or remuxing and transcript reconstruction produce globally ordered transcript segments with deterministic non-overlap behavior.
- `AC3`: Given real provider processing succeeds, when an invited table member opens the session, then the draft transcript and structured `campaign_log.v1` campaign log are available as reviewable draft materials through the existing member-gated campaign workspace.
- `AC4`: Given campaign-log generation succeeds, when the generated draft is inspected, then it contains the accepted MVP sections from M001: recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- `AC5`: Given real-provider mode is enabled, when Better Auth and Mistral connector gates are inspected, then real connector execution is explicit, secrets are not committed, Mistral cost caps are enforced, and default local/CI validation still runs without paid providers or external secrets.
- `AC6`: Given processing completes, retries, or fails, when operational records are inspected, then they include provider, model, processed audio minutes, token counts where available, estimated cost, retry count, status, failure class, provider correlation ID, and timestamps without raw audio, transcript content, prompts, provider responses, campaign-log content, private URLs, or secrets.
- `AC7`: Given a non-member or unauthenticated caller attempts to access materials produced by the real-provider run, when they use normal navigation, direct links, or listing paths, then raw audio, transcript, campaign log, and processing details remain denied or absent.
- `AC8`: Given the local real-provider path is accepted, when M001 release-readiness evidence is recorded, then it clearly states the validated local container target and does not claim Hetzner or Cloudflare deployment readiness.

## Review Status

- Task breakdown drafted on 2026-06-17.
- Task breakdown reviewed on 2026-06-17.
- Task breakdown verdict: pass.
- Initial recommended next step: start `US020-T001`; current lifecycle next action lives in [STATE.md](../../STATE.md).

## Task Overview

| ID          | Task                                                              | Primary Skill / Focus               | Status   | Depends On                    | Validation                                                               |
| ----------- | ----------------------------------------------------------------- | ----------------------------------- | -------- | ----------------------------- | ------------------------------------------------------------------------ |
| US020-T001  | Establish fixture, benchmark, privacy, and cost gates             | Validation and privacy focus        | Complete | -                             | Fixture handling record, benchmark threshold, cost caps, no-content scan |
| US020-T002  | Add target-mode configuration and real-provider safety gates      | Backend/operations focus            | Complete | US020-T001                    | Config tests, fail-closed checks, no-default-provider validation         |
| US020-T003  | Package local Docker/OCI runtime and private storage adapter      | Operations/DevOps focus             | Complete | US020-T002                    | Container build/config checks, `ffmpeg` smoke, fake-mode smoke           |
| US020-T004  | Add Postgres-backed processing queue and worker orchestration     | tdd                                 | Complete | US020-T002                    | Queue claim/retry/idempotency integration tests                          |
| US020-T005  | Implement `ffmpeg` chunking and deterministic reconstruction      | tdd                                 | Complete | US020-T003, US020-T004        | Chunk plan, overlap, retry, redaction, and reconstruction tests          |
| US020-T006  | Add real Voxtral transcription and diarization adapter            | Backend integration focus           | Complete | US020-T002, US020-T005        | Adapter contract tests and gated real-provider benchmark                 |
| US020-T007  | Add real Mistral Small 4 campaign-log generation adapter          | Backend integration focus           | Complete | US020-T002, US020-T006        | Schema validation, retry/repair, usage/cost, gated real-provider test    |
| US020-T008  | Validate Better Auth connector path for local real-provider       | Backend/SvelteKit integration focus | Complete | US020-T002, US020-T003        | Gated auth connector validation and fake-auth regression                 |
| US020-T009  | Prove local container worker queue and material-storage path      | Backend integration focus           | Complete | US020-T003 through US020-T008 | Worker/Postgres/private-storage runtime evidence, no paid provider proof |
| US020-T009A | Prove real-provider processing stores draft materials locally     | Backend integration focus           | Complete | US020-T009                    | Gated real-provider run, redacted cost/usage/material-storage evidence   |
| US020-T009B | Verify Better Auth member-gated reads for real-provider materials | Backend/SvelteKit integration focus | Complete | US020-T009A, US020-T008       | Member/non-member route or browser evidence without content leakage      |
| US020-T010  | Remediate npm audit findings without breaking the app             | Dependency/security maintenance     | Complete | US020-T003                    | Audit triage, safe upgrades, full validation, residual-risk record       |
| US020-T011  | Add US-020 acceptance, security, and release-readiness evidence   | Validation and security evidence    | Complete | US020-T009B, US020-T010       | Focused validation, full default validation, release-readiness record    |

Unless explicitly marked not applicable, behavior implementation should follow TDD. Record failing-test evidence before production changes, green evidence after implementation, refactor notes when relevant, and final validation.

Each implementation Task should finish with implementation review, task/state documentation updates, a commit, and cleanup of any required local runtime before advancing `docs/STATE.md` to the next Task.

For US-020, a port/SPI, fake adapter, PGlite-only test, mocked provider, or idle container entrypoint is not enough to close a real-path claim. Each Task must state whether it proves the executable local-container path, proves only a lower-level contract/foundation, or leaves a named release-readiness gap for a later Task.

## Release Evidence Ledger

| Capability                        | Story Evidence                                                                           | Release Evidence                                                                                                                                               | Status                    | Remaining Gap                                                                                                | Owner Task  |
| --------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------ | ----------- |
| Local worker queue/runtime        | Accepted processing can leave fake synchronous execution and use the worker path         | App/worker/Postgres/private-storage containers prove worker polling and material-storage writes against the real database runtime                              | Release-proven            | None for the local container runtime foundation                                                              | US020-T009  |
| Real provider material production | Real Voxtral/Mistral outputs can become draft transcript and `campaign_log.v1` materials | Approved bounded fixture/sample runs through `ffmpeg`, Voxtral, Mistral Small 4, material storage, and redacted usage/cost records in local real-provider mode | Release-proven            | Full-recording quality remains a follow-up risk outside the accepted bounded-fixture proof                   | US020-T009A |
| Member-gated real-material reads  | Invited member can open real-provider-produced draft materials and denied callers cannot | Better Auth-aware local route or browser checks prove member, non-member, unauthenticated, direct-link, and listing behavior without content leakage           | Release-proven            | None if T009B passes; otherwise release readiness remains blocked                                            | US020-T009B |
| Dependency audit posture          | Known dependency risk is triaged before US-020 acceptance                                | Safe audit remediation or explicit residual-risk record is validated without breaking app/runtime checks                                                       | Release-proven            | Residual Drizzle Kit-chain risk accepted for local MVP release-readiness with next review triggers           | US020-T010  |
| Final US-020 evidence             | AC1-AC8 are mapped to recorded validation                                                | Final task summarizes earlier evidence, default no-provider validation, redaction checks, and local-only target statement                                      | Release-proven            | Hetzner and Cloudflare remain deferred cloud-target gates                                                    | US020-T011  |

## Release-Readiness Review

- US-020 is the first M001 story whose acceptance cannot be satisfied by fake/local providers, seeded drafts, mocked provider payloads, or no-real-provider scans.
- Default local development and CI must remain fake/local and no-real-provider. Real Better Auth, Mistral, and real-session fixture handling must be opt-in, environment-gated, cost-capped where paid providers are involved, and excluded from default validation when they require secrets or external services.
- The user-provided Google Drive recording is a candidate real-session fixture only. It must be treated as sensitive campaign material and must not be downloaded, transcribed, summarized, committed, or logged outside explicit US-020 gated validation.
- Real-session fixture authorization should be requested once up front as a scoped pre-authorization envelope before the first private fixture command, then reused for local download/probing/chunking/provider checks inside that envelope. Repeated prompts are only required when the validation scope, provider, cost cap, fixture size, cloud handling, or evidence policy changes.
- Local real-provider acceptance proves local Docker/OCI release-readiness only. It must not claim Hetzner deployment readiness, Cloudflare deployment readiness, production backups, production TLS, production object storage, or final cloud target selection.
- Redis and Google Speech-to-Text remain out of scope.
- If real-provider quality, duration limits, diarization, cost, or schema reliability fails the accepted benchmark threshold, M001 release readiness remains blocked until a fallback or deferral is recorded.

## Process Retrospective - Real-Fixture Authorization (2026-06-18)

**Work reviewed:** US-020 real-provider validation flow after a generated-audio Voxtral smoke passed locally.

**Intended outcome:** Keep private campaign material safe while enabling practical local end-to-end validation with real providers.

**Actual outcome:** The privacy gate correctly blocked private fixture use without consent evidence, but it was written as a per-action stop condition. Codex therefore asked too late, at the exact download/chunking step, instead of requesting one scoped authorization before starting the real-fixture validation session.

**What worked:**

- Default fake/local validation and explicit real-provider gates prevented accidental paid or private fixture execution.
- Synthetic/generated-audio provider validation could proceed without private campaign material.
- The contract already separated committed evidence from local private artifacts.

**What did not work:**

- The workflow did not define a reusable authorization envelope for the real-session fixture.
- The process made a simple local `ffmpeg` plus Mistral validation feel like ceremony instead of a scoped safety preflight.
- The existence of a Drive pointer and `MISTRAL_API_KEY` was intentionally not treated as permission, but the next required user prompt was not asked early enough.

**Lessons learned:**

- For real-session validation, ask for explicit access/authority/table-consent and handling authorization at the start of the validation session.
- Once that scoped authorization is recorded locally, proceed without repeated prompts as long as commands stay within the approved fixture, provider, cost, duration, storage, and evidence envelope.
- Stop and ask again only when expanding the scope.

**Follow-up actions:**

- Updated [REAL_PROVIDER_VALIDATION_CONTRACT.md](REAL_PROVIDER_VALIDATION_CONTRACT.md) with the pre-authorization workflow.
- Updated the real-fixture implementation notes so provider work starts by recording the scoped envelope.
- Preserve the release-readiness gap until `US020-T009`, `US020-T009A`, and `US020-T009B` prove the local container runtime, real-provider material production, and member-gated read path.

## Task Breakdown Review (2026-06-17)

**Verdict:** Pass.

**Scope reviewed:** US-020 acceptance-criteria traceability, ADR-018 local container real-provider architecture, fixture privacy handling, default no-provider validation preservation, cost caps, redaction posture, Better Auth connector validation posture, Postgres queue/worker sequencing, Mistral/Voxtral provider integration, `ffmpeg` chunking/reconstruction, and Hetzner/Cloudflare deployment deferral.

**Findings:** No blocking findings.

**Traceability:**

- `AC1` is covered by target-mode gates in `US020-T002`, local app/worker/container runtime in `US020-T003`, Postgres queue orchestration in `US020-T004`, real Voxtral and Mistral adapters in `US020-T006` and `US020-T007`, local worker runtime proof in `US020-T009`, and real-provider material production in `US020-T009A`.
- `AC2` is covered by `ffmpeg` chunking/reconstruction in `US020-T005`, real Voxtral normalization in `US020-T006`, and real-provider material production in `US020-T009A`.
- `AC3` is covered by provider adapters and Campaign Record draft material storage through `US020-T006`, `US020-T007`, `US020-T009`, `US020-T009A`, and member-gated reads in `US020-T009B`.
- `AC4` is covered by structured `campaign_log.v1` validation in `US020-T007` and generated-material evidence in `US020-T009A` and `US020-T011`.
- `AC5` is covered by fixture/cost gates in `US020-T001`, target-mode gates in `US020-T002`, local runtime in `US020-T003`, Better Auth connector validation in `US020-T008`, dependency audit remediation in `US020-T010`, and final default no-provider validation in `US020-T011`.
- `AC6` is covered by operational records in `US020-T004`, chunk/usage metadata in `US020-T005`, provider usage/cost records in `US020-T006` and `US020-T007`, and final redaction evidence in `US020-T011`.
- `AC7` is covered by Better Auth and access-control validation in `US020-T008`, member/non-member checks in `US020-T009B`, and final acceptance evidence in `US020-T011`.
- `AC8` is covered by release-readiness evidence, dependency audit posture, and cloud-target deferral in `US020-T009`, `US020-T009A`, `US020-T009B`, `US020-T010`, and `US020-T011`.

**Boundary review:**

- Campaign Record remains the owner of retained raw-audio references, draft transcript/campaign-log materials, member-gated reads, and publication surfaces.
- Session Processing remains the owner of jobs, queueing, worker orchestration, chunking, provider calls, retries, usage/cost records, and outcome emission.
- Membership and Access remains the authorization source for campaign-scoped material access.
- Better Auth, Mistral, `ffmpeg`, object storage, queue, and Postgres adapters stay under server-only infrastructure and must not leak into context core.

**Validation review:**

- Default validation remains fake/local and no-real-provider.
- Real-provider checks are explicitly gated, cost-capped, and excluded from default CI.
- The candidate Drive recording remains sensitive and may not be downloaded, transcribed, summarized, committed, or logged outside explicit gated validation.
- The final Task requires `npm run validate`, relevant focused tests, boundary checks, redaction/no-provider checks, and privacy-safe real-provider evidence.

**Residual risks / assumptions:**

- `US020-T001` must confirm fixture access/consent, handling rules, metadata collection, benchmark threshold, and cost caps before any real audio or paid provider execution.
- If real provider behavior or quality fails thresholds, M001 release readiness remains blocked.
- Hetzner and Cloudflare deployment readiness remain later gates.

## Tasks

### US020-T001 - Establish Fixture, Benchmark, Privacy, And Cost Gates

**Status:** Complete
**Linked User Story:** US-020
**Acceptance Criteria Covered:** AC5, AC6, AC8
**Primary Skill / Focus:** Validation and privacy focus
**Additional Concerns:** consent, fixture handling, benchmark quality, cost caps, no-content logging, release-readiness evidence
**Context / Area:** `docs/work/M001-US-020/**`, real-provider validation scripts/config docs if added
**Release-readiness Impact:** Tracks gap for later Task
**Real-path Evidence:** Defines the approved fixture, quality threshold, and cost cap that later real-provider Tasks must satisfy.
**Fake/local-only Remainder:** No real provider path is proven by this Task.

**Goal:**
Create the privacy-safe validation contract for US-020 before any real-session fixture or paid provider is used.

**Scope:**

- Confirm access, consent, and allowed handling for the user-provided Google Drive recording.
- Record whether the full recording, a bounded excerpt, or additional representative samples will be used.
- Record duration, format, and size metadata only when it can be collected without exposing transcript or private campaign content.
- Define benchmark thresholds for transcription accuracy, diarization usefulness, chunk-boundary reconstruction, campaign-log section quality, grounding, schema validity, and uncertainty handling.
- Define maximum real-provider spend for transcription minutes and summary tokens.
- Define environment flags that must be present before real Better Auth, Mistral, and real fixture execution can run.
- Define redaction rules for local logs, operational records, test output, and task evidence.

**Non-goals:**

- Downloading or processing the recording before explicit gated validation.
- Implementing provider adapters.
- Choosing Hetzner or Cloudflare.
- Changing US-020 acceptance criteria.

**Dependencies:**

- User approval/confirmation for fixture handling and cost cap if not already explicit.
- ADR-014 validation gates and ADR-018 real-provider gating.

**Implementation Notes:**

- If access, consent, or cost cap cannot be confirmed, mark US-020 blocked before real-provider execution.
- Treat the Drive URL as sensitive. Do not add transcript excerpts, campaign details, raw provider responses, or content-derived summaries to docs.

**Validation:**

- Manual validation that the fixture handling and benchmark contract exists before any provider call.
- `git diff --check`.
- If scripts/config are added, run focused unit/config tests proving real-provider execution is disabled by default and requires explicit flags.

**Definition of Done:**

- Fixture handling, benchmark threshold, cost cap, redaction rules, and real-provider environment flags are recorded.
- Task evidence contains no raw audio, transcript content, generated campaign-log content, prompts, provider responses, secrets, or private URLs beyond the user-provided fixture pointer.
- Later real-provider Tasks have clear pass/fail thresholds.

**Risks / Assumptions:**

- A real session recording may contain private table material. If consent or permitted use is unclear, real-provider validation must pause.

**Implementation Evidence (2026-06-17):**

- Added [REAL_PROVIDER_VALIDATION_CONTRACT.md](REAL_PROVIDER_VALIDATION_CONTRACT.md) before any real fixture download, provider call, transcription, diarization, summarization, auth connector validation, or campaign-log generation.
- Recorded the candidate Drive recording as a pointer only. The contract requires local uncommitted preflight confirmation for access, authority/table consent, allowed handling, cost cap acknowledgement, and cleanup rules before any real fixture execution.
- Recorded approved fixture forms: bounded real-session excerpt, full user-provided recording, additional representative owned samples, and synthetic/public-domain safe audio. The full recording is required if US-020 claims the provided long-session recording works end to end; excerpt and synthetic samples are supporting evidence only unless the lifecycle records a remaining gap.
- Recorded non-content metadata rules for duration, byte size, container/codec, sample rate/channels, chunk counts, provider/model names, statuses, failure class, processed minutes, token counts, estimated cost, retry count, timestamps, and redacted provider-correlation-id presence.
- Recorded real-provider budget gates: EUR 2.00 preflight excerpt cap, EUR 10.00 full acceptance cap, EUR 12.00 cumulative US-020 cap before renewed approval, 30-minute preflight cap, 360-minute full-recording cap, 12,000 summary-output-token cap, and one provider retry per failed step or chunk.
- Recorded required execution gate semantics for local real-provider target mode, real fixture consent/handling, Mistral/Voxtral, Mistral campaign-log generation, auth connector validation when in scope, local worker/Postgres queue, private storage, and redaction.
- Recorded pass/fail benchmark thresholds for transcript structure, deterministic chunk reconstruction, transcription usefulness, French/English DnD vocabulary, diarization usefulness, `campaign_log.v1` schema validity, campaign-log grounding, uncertainty handling, member/non-member access, operational records, and cost.
- Recorded redaction rules and evidence format that allow only metadata and aggregate counts in committed task evidence. Raw audio, transcript text, campaign-log content, prompts, provider payloads, private URLs, Drive tokens, storage keys, secrets, and content-derived summaries remain forbidden.
- TDD not applicable: this Task introduced a validation/privacy contract only and no behavior implementation, runtime config parser, adapter, script, provider client, schema, or executable gate.
- Focused validation:
  - `git check-ignore -v test-results/us020-private/example.md`: passed; `test-results/` is ignored for local-only sensitive preflight artifacts until a dedicated ignored runtime path is accepted.
  - `git diff --name-only -- src`: no source-code changes.
  - Private URL / credential-pattern scan against `REAL_PROVIDER_VALIDATION_CONTRACT.md`: no matches.
  - `git diff --check`: passed.
- No Google Drive access, fixture download, real-provider call, transcription, diarization, summarization, auth connector call, or cloud deployment action was run.

**Implementation Review (2026-06-17):**

- Review target: `US020-T001` implementation and validation evidence.
- Review mode: mixed implementation, validation, privacy, and lifecycle drift.
- Source intent: US-020 acceptance criteria AC5, AC6, and AC8; ADR-014 default validation gates; ADR-018 local real-provider gating; US-020 task breakdown; and the newly added validation contract.
- Verdict: pass.
- Findings: no blocking findings.
- Traceability:
  - Fixture handling is recorded through explicit candidate-fixture pointer handling, consent/access preflight, approved fixture forms, allowed metadata, and stop conditions.
  - Benchmark thresholds are recorded for transcription, diarization, reconstruction, campaign-log schema/grounding, uncertainty handling, member/non-member access, operational records, and cost.
  - Cost caps are recorded for excerpt, full acceptance, cumulative spend, audio minutes, summary output, and retries.
  - Real-provider execution gate semantics are recorded for local target mode, fixture consent, Mistral/Voxtral, Mistral campaign-log generation, auth connector validation when in scope, local worker/Postgres queue, private storage, and redaction.
  - Redaction rules forbid committing raw audio, transcript text, campaign-log content, prompts, provider payloads, private URLs, tokens, storage keys, secrets, and content-derived summaries.
- Validation status:
  - Passed: ignored-path proof for `test-results/us020-private/`.
  - Passed: no `src` file changes.
  - Passed: private URL / credential-pattern scan against the new contract.
  - Passed: `git diff --check`.
  - Not applicable: TDD, coverage, browser validation, migration checks, and provider tests because this Task is a documentation/privacy contract with no executable behavior, UI, schema, or provider adapter.
- Risks / assumptions:
  - Real fixture execution is still blocked until a later local preflight confirms access, consent/authority, current provider pricing, cost estimate, and executable gates.
  - A dedicated ignored runtime path for sensitive validation artifacts remains a later implementation concern; `test-results/us020-private/` is the current ignored fallback.
- Recommended next step: start `US020-T002 - Add Target-Mode Configuration And Real-Provider Safety Gates`.

**Handoff / Lifecycle Evidence (2026-06-17):**

- Source event: implementation and review of `US020-T001`.
- Docs updated: this task file, [REAL_PROVIDER_VALIDATION_CONTRACT.md](REAL_PROVIDER_VALIDATION_CONTRACT.md), US-020 story status, M001 task index, and [STATE.md](../../STATE.md).
- Current state: `US020-T001` is complete and reviewed; `US020-T002` is the active Task.
- Validation status: passed focused ignored-path proof, no-source-change check, private URL / credential-pattern scan, and `git diff --check`.
- Open risk: real fixture execution remains blocked until local preflight confirms access, consent/authority, current provider pricing, cost estimate, and executable gates.
- Runtime cleanup: no dev server, watcher, fixture download, provider call, or temporary media artifact was started by this Task.
- Recommended next skill: `workflow-router`, then implementation for `US020-T002`.

### US020-T002 - Add Target-Mode Configuration And Real-Provider Safety Gates

**Status:** Complete
**Linked User Story:** US-020
**Acceptance Criteria Covered:** AC1, AC5, AC6
**Primary Skill / Focus:** Backend/operations focus
**Additional Concerns:** environment modes, secrets, cost caps, no-default-provider behavior, import boundaries
**Context / Area:** `src/lib/server/**`, environment/config modules, validation scripts, test setup
**Release-readiness Impact:** Proves real path only as a safety precondition
**Real-path Evidence:** Config can enter local real-provider mode only with explicit flags, secrets, and cost caps where paid providers are involved.
**Fake/local-only Remainder:** Provider behavior, queue execution, and end-to-end processing remain unproven.

**Goal:**
Make fake/default, local real-provider, and Hetzner deployment-placeholder configuration explicit enough that real providers cannot run by accident. Cloudflare remains deferred outside the current executable configuration until a later deployment-target task.

**Scope:**

- Add a typed runtime target/mode configuration boundary for default fake/local and local real-provider mode.
- Add explicit environment gates for Better Auth, Voxtral, Mistral Small 4, private storage adapter selection, Postgres queue execution, and real-session fixture validation.
- Add required cost-cap configuration for real-provider transcription minutes and summary tokens.
- Fail closed when real-provider flags, secrets, or cost caps are missing or inconsistent.
- Preserve default local/CI behavior with fake/local adapters and no paid providers.
- Keep provider SDK types and environment parsing out of context core.

**Non-goals:**

- Implementing the provider adapters themselves.
- Running real provider calls.
- Production secrets management for Hetzner or Cloudflare.

**Dependencies:**

- US020-T001 fixture/cost-cap decision.
- ADR-012 and ADR-018.

**Implementation Notes:**

- Prefer an explicit mode such as `fake_local` vs `local_real_provider` rather than inferring real-provider behavior from the presence of secrets.
- Add tests for missing cap, missing secret, wrong mode, and default fake/local startup.

**Validation:**

- Unit/config tests for allowed and rejected mode combinations.
- No-real-provider startup test or scan proving default validation does not instantiate real Better Auth or Mistral clients.
- `npm run check`, `npm run lint`, `npm run check:boundaries`, and `git diff --check`.

**Definition of Done:**

- Real-provider execution requires explicit mode, explicit provider flags, explicit cost caps where paid providers are involved, and required secrets.
- Default `npm run validate` remains no-real-provider.
- Core modules do not import environment readers, provider SDKs, or concrete adapters.

**Risks / Assumptions:**

- Environment-mode drift can create expensive accidental calls. Fail-closed tests are required before adapter work starts.

**Implementation Evidence (2026-06-17):**

- TDD red evidence:
  - Added `src/lib/server/runtime-target-config.spec.ts` first.
  - `npm run test:unit -- src/lib/server/runtime-target-config.spec.ts` failed as expected because `./runtime-target-config` did not exist.
- Green implementation:
  - Added `src/lib/server/runtime-target-config.ts` as a server-owned runtime target configuration boundary.
  - Supported explicit target modes are now `fake_local`, `local_real_provider`, and `hetzner`.
  - Default `fake_local` mode keeps fake/local auth, transcription, summary generation, queue, and storage. Presence of `MISTRAL_API_KEY` or Better Auth secret names is reported only as ignored secret presence and does not enable real providers.
  - Real Mistral Voxtral and Mistral summary gates require `APP_TARGET_MODE=local_real_provider`, explicit provider flags, required secret presence, model selection, audio/token caps, and spend caps. The parser returns `apiKeyPresent: true`, never the secret value.
  - Real fixture execution requires explicit consent and handling acknowledgement, fixture id, private local fixture path, audio-minute cap, spend cap, worker enabled, Postgres queue, private local or S3-compatible storage, Mistral Voxtral and summary gates, and disabled content logging.
  - Real Better Auth execution requires `APP_TARGET_MODE=local_real_provider`, `ENABLE_REAL_BETTER_AUTH=true`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and `BETTER_AUTH_DATABASE_ADAPTER=drizzle_postgres`; returned config contains presence booleans and sanitized selections only.
  - `hetzner` is recognized as a deployment-target placeholder, but real execution flags fail closed there until later deployment-readiness work implements that target. Cloudflare target-mode and R2 storage values now fail closed as unsupported current executable plumbing.
  - Updated [REAL_PROVIDER_VALIDATION_CONTRACT.md](REAL_PROVIDER_VALIDATION_CONTRACT.md) with the concrete runtime variables defined by this Task.
- Focused validation:
  - `npm run test:unit -- src/lib/server/runtime-target-config.spec.ts`: 1 file / 8 tests passed.
  - `npx prettier --check src/lib/server/runtime-target-config.ts src/lib/server/runtime-target-config.spec.ts`: passed.
  - `npm run check`: passed with 0 Svelte diagnostics.
  - `npm run lint`: passed.
  - `npm run check:boundaries`: passed with 181 modules / 150 dependencies and no dependency violations.
  - No-real-provider scan over `src/lib/server/runtime-target-config.ts` and its focused spec found no provider SDK imports, Better Auth/Mistral clients, `fetch`, Mistral API URLs, direct `process.env`, or SvelteKit `$env` imports.
  - `git diff --check`: passed.
- Full default validation:
  - `npm run validate`: passed; includes `check`, `lint`, `check:boundaries`, `validate:skills`, unit coverage, integration tests, and production build.
  - Coverage from `npm run validate`: statements 86.52%, branches 77.6%, functions 85.51%, lines 86.46%.
  - Unit coverage portion passed 21 files / 165 tests. Integration validation passed 25 files / 190 tests.
- No Google Drive access, fixture download, real-provider call, transcription, diarization, summarization, Better Auth call, worker start, queue execution, storage adapter execution, or cloud deployment action was run.

**Auth Provider Revision (2026-06-17):**

- ADR-019 replaces WorkOS/AuthKit with Better Auth for M001 authenticated identity.
- Updated `src/lib/server/runtime-target-config.ts` and its focused spec so the auth gate is `ENABLE_REAL_BETTER_AUTH`, with required `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and `BETTER_AUTH_DATABASE_ADAPTER=drizzle_postgres`.
- Better Auth values still fail closed outside `APP_TARGET_MODE=local_real_provider`, secret presence alone still does not enable real auth, and returned config exposes only sanitized presence/selection metadata.
- Focused validation after revision: `npm run test:unit -- src/lib/server/runtime-target-config.spec.ts` passed 1 file / 8 tests.
- Review after revision: pass. No blocking findings. The diff keeps Better Auth out of context core, updates import-boundary package bans, preserves fake/local default behavior, and keeps real connector execution for later gated Tasks.
- Full validation after revision: `npm run validate` passed, including typecheck, lint, import boundaries, skill validation, unit coverage, integration tests, and production build. `git diff --check` passed. A source/config scan found no `@workos-inc`, `ENABLE_REAL_WORKOS`, `WORKOS_`, or `workos_authkit` identifiers.
- Not run after revision: real Better Auth connector execution, real fixture processing, Mistral provider calls, worker/queue/storage execution, and cloud deployment. These remain later US-020 Tasks.

**Implementation Review (2026-06-17):**

- Review target: `US020-T002` implementation and validation evidence.
- Review mode: mixed implementation, validation, security/privacy, and lifecycle drift.
- Source intent: US-020 AC1, AC5, and AC6; ADR-012 fake/local default posture; ADR-014 default validation gates; ADR-018 local real-provider gating; ADR-019 Better Auth identity direction; and the US-020 real-provider validation contract.
- Verdict: pass.
- Findings: no blocking findings.
- Traceability:
  - Runtime target modes are explicit through `fake_local`, `local_real_provider`, and `hetzner`.
  - Default fake/local mode does not instantiate or select real providers when secrets are present.
  - Real Mistral, Better Auth, real fixture, worker, queue, storage, and redaction gates fail closed unless explicit mode, flags, required secret presence, and caps are provided.
  - Returned config records only secret presence booleans and sanitized runtime selections, not secret values.
  - Deployment target modes remain non-executable placeholders or deferred architecture targets, so this Task does not claim Hetzner or Cloudflare deployment readiness.
- Validation review:
  - Passed: TDD red/green evidence for the focused config boundary.
  - Passed: focused unit/config tests covering fake defaults, secret-presence safety, local-real-provider Mistral gates, Better Auth gates, real fixture gates, worker/queue/storage gates, and cloud target placeholders.
  - Passed: `npm run validate`, including typecheck, lint, import boundaries, skill validation, unit coverage, integration tests, and build.
  - Passed: no-real-provider scan over changed production config and focused spec.
  - Not run: real provider, real fixture, Better Auth connector, worker, queue, storage, or cloud deployment execution. These remain later US-020 Tasks.
- Residual risks / assumptions:
  - Later adapter/runtime wiring must call this boundary before constructing real Better Auth or Mistral clients.
  - Local container runtime, private storage, worker, Postgres queue, `ffmpeg`, provider adapters, and end-to-end fixture proof remain planned in later Tasks.
- Recommended next step: start `US020-T003 - Package Local Docker/OCI Runtime And Private Storage Adapter`.

**Handoff / Lifecycle Evidence (2026-06-17):**

- Source event: implementation and review of `US020-T002`.
- Docs updated: this task file, [REAL_PROVIDER_VALIDATION_CONTRACT.md](REAL_PROVIDER_VALIDATION_CONTRACT.md), M001 task index, US-020 story status, and [STATE.md](../../STATE.md).
- Current state: `US020-T002` is complete and reviewed; `US020-T003` is the active Task.
- Validation status: passed focused TDD/unit config tests, no-real-provider scan, `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate`, and `git diff --check`.
- Open risk: later adapter/runtime wiring must use `parseRuntimeTargetConfig` before constructing real Better Auth or Mistral clients.
- Runtime cleanup: no dev server, watcher, fixture download, provider call, worker, queue consumer, storage adapter, or temporary media artifact was started by this Task.
- Recommended next skill: `workflow-router`, then implementation for `US020-T003`.

### US020-T003 - Package Local Docker/OCI Runtime And Private Storage Adapter

**Status:** Complete
**Linked User Story:** US-020
**Acceptance Criteria Covered:** AC1, AC5
**Primary Skill / Focus:** Operations/DevOps focus
**Additional Concerns:** container runtime, worker process, `ffmpeg`, private storage, local secrets, cleanup
**Context / Area:** Docker/OCI files, local compose files, app/worker entrypoints, `src/lib/server/modules/campaign-record/infra/**`, local runtime docs
**Release-readiness Impact:** Proves real path as local runtime foundation
**Real-path Evidence:** Local containers can run app, worker, Postgres, private storage, and `ffmpeg` without cloud services.
**Fake/local-only Remainder:** Real Mistral processing and Better Auth connector behavior remain unproven.

**Goal:**
Create the local Docker/OCI runtime shape required by ADR-018.

**Scope:**

- Add app container packaging.
- Add Session Processing worker container packaging with `ffmpeg` available.
- Add local Postgres container wiring with durable local volume conventions.
- Add private raw-audio storage adapter for local real-provider validation, using local filesystem or local S3-compatible storage behind the existing object-storage SPI.
- Add optional reverse-proxy placeholder only if needed for local auth callback validation.
- Document local secret handling without committing secrets or fixture content.
- Ensure containers can run in fake/default mode before real-provider mode is enabled.

**Non-goals:**

- Deploying to Hetzner or Cloudflare.
- Production TLS, production backups, or production object storage.
- Running the real-session fixture.

**Dependencies:**

- US020-T002 target-mode gates.

**Implementation Notes:**

- The same app/worker image shape should remain portable to a later VPS deployment.
- Private local storage must not expose stable unauthenticated URLs.
- Temporary chunk files and fixture files must have documented cleanup behavior.

**Validation:**

- Container build/config check.
- Smoke test that `ffmpeg` is available in the worker container.
- Fake/local container smoke: app, worker, Postgres, and private storage start without real provider secrets.
- `npm run build` where container packaging affects build.
- `git diff --check`.

**Definition of Done:**

- Local container composition runs in fake/default mode.
- Worker container owns `ffmpeg` execution capability.
- Private storage remains behind Campaign Record storage SPI.
- No secrets, raw audio, transcripts, or generated campaign logs are committed.

**Risks / Assumptions:**

- Docker runtime choices may expose platform-specific issues on developer machines. Keep the first path minimal and documented.

**Implementation Evidence (2026-06-17):**

- TDD red evidence:
  - Added `src/lib/server/modules/us020-private-local-storage.integration.spec.ts` before the private local storage implementation.
  - `npm run test:integration -- src/lib/server/modules/us020-private-local-storage.integration.spec.ts` failed as expected because `$lib/server/modules/campaign-record/infra/object-storage-private-local` did not exist.
- Green implementation:
  - Added `src/lib/server/modules/campaign-record/infra/object-storage-private-local.ts` as a private filesystem-backed multipart object-storage adapter behind the Campaign Record object-storage SPI.
  - Added runtime selection for `CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER=private_local` plus required `CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT` in Campaign Record server wiring, while keeping `fake_local` as the default.
  - Updated the session-upload remote wiring to depend on a local multipart part uploader instead of the fake object-storage concrete adapter.
  - Added `@sveltejs/adapter-node` support for local container builds. A later cleanup made the Node adapter the only current executable adapter and removed Cloudflare/Wrangler build, preview, and generated-type plumbing.
  - Added `Dockerfile` targets for `app` and `worker`; the worker target installs `ffmpeg` and runs `scripts/local-session-processing-worker.mjs`.
  - Added `compose.local.yml` with app, worker, `postgres:17-alpine`, durable named volumes, private-storage volume mounting, and fake/default environment values.
  - Added `.dockerignore`, `.gitignore` coverage for local runtime state, package scripts for local container build/config/ffmpeg smoke, and [LOCAL_CONTAINER_RUNTIME.md](LOCAL_CONTAINER_RUNTIME.md) documenting runtime shape, commands, secret handling, cleanup, and current limits.
- Focused validation:
  - `npm run test:integration -- src/lib/server/modules/us020-private-local-storage.integration.spec.ts`: passed, 1 file / 3 tests.
  - `npm run check`: passed with 0 Svelte diagnostics.
  - `npm run lint`: passed.
  - `npm run check:boundaries`: passed with 183 modules / 152 dependencies and no dependency violations.
  - `npm run build:local-container`: passed using `@sveltejs/adapter-node`.
  - `npm run container:local:config`: passed and resolved app, worker, Postgres, and private-storage volume configuration without real-provider secrets.
  - `npm run container:local:build`: passed for `app` and `worker` targets.
  - `npm run container:local:ffmpeg`: passed; worker image reported `ffmpeg version 5.1.9-0+deb12u1`.
  - Fake/default compose smoke passed: Postgres became healthy, app served `http://localhost:56000/`, worker started in fake/default mode, logged only sanitized runtime selections, and containers/volumes were cleaned up afterward.
  - Targeted source/runtime changed-file scan found no real fixture id, inline provider secret assignments, private-key marker, password-bearing Postgres URL, raw audio, transcript content, generated campaign-log content, or provider payload. Lifecycle docs still retain the existing user-provided fixture pointer recorded by `US020-T001`.
  - `git diff --check`: passed.
- Full default validation:
  - `npm run validate`: passed after final Dockerfile changes; includes `check`, `lint`, `check:boundaries`, `validate:skills`, unit coverage, integration tests, and default production build.
  - Coverage from `npm run validate`: statements 86.52%, branches 77.6%, functions 85.51%, lines 86.46%.
  - Unit coverage portion passed 21 files / 165 tests. Integration validation passed 26 files / 193 tests.
- No Google Drive access, fixture download, real-provider call, transcription, diarization, summarization, Better Auth connector call, Postgres queue consumption, chunking, real-session execution, Hetzner deployment, or Cloudflare deployment action was run.

**Implementation Review (2026-06-17):**

- Review target: `US020-T003` implementation diff and validation evidence.
- Review mode: mixed implementation, validation, privacy/security, and lifecycle drift.
- Source intent: US-020 AC1 and AC5; ADR-012 fake/local default posture; ADR-014 validation gates; ADR-018 container-first local real-provider runtime; ADR-019 Better Auth identity direction; and the `US020-T003` task definition.
- Verdict: pass.
- Findings: no blocking findings.
- Traceability:
  - Local container runtime now has app and worker image targets plus compose wiring for app, worker, Postgres, and private storage.
  - Worker container owns `ffmpeg` capability and has a sanitized idle entrypoint until Postgres queue polling is implemented in `US020-T004`.
  - Private raw-audio storage is behind the Campaign Record object-storage SPI and does not expose stable unauthenticated URLs.
  - Fake/default compose startup works without Better Auth, Mistral, Voxtral, Hetzner, Cloudflare, or S3-compatible secrets.
  - Docker/local runtime documentation records secret handling, cleanup, and the current limits.
- Validation review:
  - Passed: TDD red/green evidence for the private local storage adapter and runtime selection.
  - Passed: focused integration, typecheck, lint, import-boundary, Node build, compose config, container build, worker `ffmpeg` smoke, fake/default compose smoke, source/runtime changed-file scan, `git diff --check`, and full `npm run validate`.
  - Not applicable: product-surface/browser screenshots because this Task made no UI changes.
  - Not run by scope: real provider calls, Better Auth connector execution, real fixture processing, Postgres queue consumption, chunking/reconstruction, and cloud deployment.
- Residual risks / assumptions:
  - `US020-T004` must replace the worker's idle placeholder with durable Postgres queue claim/retry/idempotency behavior before local real-provider processing can run.
  - `US020-T005` through `US020-T009B` still own chunking, provider adapters, Better Auth connector validation, local runtime, real-provider material production, and member-gated read proof.
- Recommended next step: start `US020-T004 - Add Postgres-Backed Processing Queue And Worker Orchestration`.

**Handoff / Lifecycle Evidence (2026-06-17):**

- Source event: implementation and review of `US020-T003`.
- Docs updated: this task file, [LOCAL_CONTAINER_RUNTIME.md](LOCAL_CONTAINER_RUNTIME.md), and [STATE.md](../../STATE.md).
- Current state: `US020-T003` is complete and reviewed; `US020-T004` is the active Task.
- Validation status: passed focused private-storage integration, `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run build:local-container`, `npm run container:local:config`, `npm run container:local:build`, `npm run container:local:ffmpeg`, fake/default compose smoke, source/runtime changed-file scan, `git diff --check`, and full `npm run validate`.
- Open risk: local real-provider processing is still not release-ready until the Postgres queue, `ffmpeg` chunking/reconstruction, Mistral/Voxtral adapters, Better Auth connector validation, and gated end-to-end fixture proof are implemented and validated in later US-020 Tasks.
- Runtime cleanup: no dev server, watcher, compose container, compose volume, real fixture file, provider call, or temporary media artifact remains running or committed from this Task.
- Commit status: include this handoff in the `US020-T003` implementation commit before starting `US020-T004`.
- Recommended next skill: `workflow-router`, then `tdd` for `US020-T004`.

**Local Port Follow-Up (2026-06-17):**

- Local project-owned ports should stay in the `56000` range.
- `npm run dev` explicitly uses Vite on `56000`; `npm run preview` uses the SvelteKit Node adapter build on `56001`; Playwright uses that Node preview by default.
- Local container app host publishing now defaults to `56003` through `MEMENTOS_APP_PORT`, while the app still listens on `56000` inside the container.
- Local Postgres host publishing now defaults to `56032` through `MEMENTOS_POSTGRES_PORT`, while the container still listens on `5432`.
- [LOCAL_CONTAINER_RUNTIME.md](LOCAL_CONTAINER_RUNTIME.md) records the port allocation.
- Review finding: executable defaults still reflected the older Cloudflare-first posture after ADR-018 moved the first target to local Docker/OCI. The accepted fix is Node/local as the only current executable adapter; Cloudflare is future deployment-target architecture only.
- Node adapter cleanup: `BODY_SIZE_LIMIT` now uses `Infinity` in local Node preview and container runtime paths. A validation run against `BODY_SIZE_LIMIT=0` failed under current adapter-node because it now means a zero-byte request body limit.
- Validation passed for the earlier port cleanup: `npm run check`, `npm run lint`, `npm run build`, `npm run build:local-container`, `npm run container:local:config`, `npm run validate:browser`, `npm run validate`, `npm run container:local:build`, and `git diff --check`.

**Cloudflare Plumbing Cleanup (2026-06-17):**

- Removed current executable Cloudflare/Wrangler/R2 plumbing: `@sveltejs/adapter-cloudflare`, `wrangler`, `wrangler.jsonc`, `worker-configuration.d.ts`, Cloudflare build/preview/type scripts, SvelteKit adapter switching through `SVELTEKIT_ADAPTER`, Cloudflare `App.Platform` ambient typing, runtime `cloudflare` target mode, runtime `r2` storage adapter selection, and the R2-shaped multipart storage adapter seam.
- Kept Cloudflare as future deployment-target architecture in ADR/direction docs; current local-container-first implementation does not carry runnable Cloudflare tooling.
- TDD not applicable: this was a mechanical cleanup of current deployment tooling, ambient types, provider-specific storage seam, runtime config choices, and lifecycle docs. The fail-closed runtime behavior is covered by focused unit tests.
- Focused validation:
  - `npm run test:unit -- src/lib/server/runtime-target-config.spec.ts`: passed, 1 file / 9 tests.
  - `npm run test:integration -- src/lib/server/modules/us002-storage-media.integration.spec.ts`: passed, 1 file / 5 tests.
  - `npm audit --audit-level=low --json`: ran and exited with audit findings as expected; current baseline is 10 findings, 6 low and 4 moderate, with 0 high and 0 critical. `US020-T010` remains responsible for triage/remediation.
  - Runnable Cloudflare plumbing scan over package/config/source/current US-020 docs: passed. Remaining relevant hits are an ESLint import-boundary ban for `wrangler`, this cleanup evidence, and Drizzle's optional `@cloudflare/workers-types` peer metadata in `package-lock.json`.
  - `git diff --check`: passed.
- Full/default validation:
  - `npm run validate`: passed, including `check`, `lint`, `check:boundaries`, `validate:skills`, unit coverage, integration tests, and production build. Unit coverage passed 21 files / 166 tests; integration validation passed 26 files / 192 tests.
  - `npm run validate:browser`: passed, including 5 component files / 87 tests and 31 Playwright tests.
  - `npm run build:local-container`: passed with the Node adapter.
  - `npm run container:local:config`: passed and resolved app `56003`, Postgres `56032`, worker, and private-storage configuration.
  - `npm run container:local:build`: passed for `app` and `worker` images.
  - `npm run container:local:ffmpeg`: passed; worker reported `ffmpeg version 5.1.9-0+deb12u1`.
  - `docker compose -f compose.local.yml down -v`: passed after the smoke run and removed the created local compose network and volumes.

### US020-T004 - Add Postgres-Backed Processing Queue And Worker Orchestration

**Status:** Implemented
**Linked User Story:** US-020
**Acceptance Criteria Covered:** AC1, AC5, AC6
**Primary Skill / Focus:** tdd
**Additional Concerns:** durable queue, concurrency, retry, idempotency, abandoned jobs, operational records
**Context / Area:** `src/lib/modules/session-processing/core/**`, `src/lib/server/modules/session-processing/**`, `src/lib/server/db/migrations/**`, worker entrypoint
**Release-readiness Impact:** Proves durable queue foundation, not full end-to-end local worker runtime readiness
**Real-path Evidence:** Session Processing server modules can enqueue and consume durable Drizzle/Postgres queue rows through the queue start port, queue repository, and worker orchestration; current automated proof uses PGlite integration rather than the standalone container worker process.
**Fake/local-only Remainder:** Standalone container worker polling against the real database/provider runtime, real provider adapters, and end-to-end fixture processing remain unproven.

**Goal:**
Replace the fake synchronous processing foundation for local real-provider mode with durable Postgres-backed queue contracts and worker orchestration, while keeping standalone container-worker polling as a named release-readiness gap until real provider/runtime wiring exists.

**Scope:**

- Define queue job, attempt, lease/claim, retry scheduling, idempotency, abandoned-job, and cleanup contracts.
- Add Drizzle/Postgres persistence for processing queue state and attempt metadata.
- Add worker orchestration that claims jobs with row locking or equivalent safe Postgres behavior.
- Preserve fake/local processing adapters for default tests and UI fixtures.
- Record redacted operational facts for enqueue, claim, attempt, retry, failure, completion, abandonment, and late outcomes.
- Ensure active-processing deletion/abandonment from US-019 remains terminal and late outcomes remain no-ops.

**Non-goals:**

- Redis.
- Cloudflare Queues adapter.
- Real provider calls.
- Admin queue dashboard.

**Dependencies:**

- US020-T002 target-mode gates.
- Existing US-005 and US-019 Session Processing persistence.

**Implementation Notes:**

- Do not put queue mechanics in Campaign Record core.
- Queue rows should be Session Processing-owned operational records.
- Idempotent outcome handling must survive worker restarts and duplicate attempts.

**Validation:**

- TDD/application tests for enqueue, claim, lock contention, retry schedule, max attempts, idempotent completion, abandonment, and late outcomes.
- Drizzle/PGlite integration tests for migration, row locking behavior where practical, attempt persistence, and redacted operational records.
- Worker integration test using fake providers to prove durable queue orchestration without real provider calls.
- `npm run check`, `npm run lint`, `npm run check:boundaries`, focused integration, `npm run test:coverage`, and `git diff --check`.

**Definition of Done:**

- Session Processing server modules can enqueue and consume processing work through the Drizzle/Postgres queue contract; PGlite integration proves migration, repository, and worker orchestration behavior.
- Default fake/local validation still passes without queue workers or real providers.
- Operational records are redacted and contain queue/attempt metadata needed for diagnostics.
- Standalone container-worker polling against a real Postgres runtime is either validated or explicitly recorded as a later US-020 release-readiness gate before this Task is treated as supporting US-020 acceptance evidence.

**Risks / Assumptions:**

- Postgres queue behavior must be simple enough for M001. If throughput or locking needs exceed this design, pause and route to `architecture-direction` before adding Redis or another queue.
- The standalone container worker script still idles in fake/default mode; this Task proves the Session Processing queue contracts, Drizzle/PGlite persistence, enqueue start port, and worker orchestration in server modules. Later real-provider/runtime Tasks must connect the container worker entrypoint to the real provider adapters before claiming end-to-end real-session release readiness.

**Implementation Evidence (2026-06-17):**

- TDD red evidence:
  - Added `src/lib/modules/session-processing/core/queue.service.spec.ts` before the queue worker implementation. `npm run test:unit -- src/lib/modules/session-processing/core/queue.service.spec.ts` failed because `./queue` did not exist.
  - Added `src/lib/server/modules/us020-processing-queue.integration.spec.ts` before the Drizzle queue repository. `npm run test:integration -- src/lib/server/modules/us020-processing-queue.integration.spec.ts` failed because `repo-processing-queue-drizzle` did not exist.
  - Added an accepted-upload queue start-port integration case before implementation. The focused integration command failed because `session-processing-queue-start-port` did not exist.
  - Added a stale expired-claim integration case before the conditional lease fix. The focused integration command failed because a stale claim could complete a reclaimed job.
  - Added a campaign-log thrown-provider-failure core case before the worker fix. The focused unit command failed because the failure was classified as `transcription` instead of `campaign_log_generation`.
- Green implementation:
  - Added Session Processing core queue SPI contracts for enqueue, claim, retry, failure, completion, abandonment, leases, and attempts.
  - Added `createSessionProcessingQueueWorker` to claim durable work, run transcription and campaign-log generation through existing Session Processing service APIs, preserve stored transcript references for campaign-log retries, schedule retries, fail closed at max attempts, and abandon terminal jobs without provider execution.
  - Added Drizzle schema and migration `0015_us020_processing_queue.sql` for `session_processing_queue_jobs` and `session_processing_queue_attempts`.
  - Added `DrizzleProcessingQueueRepository` with queued/leased/completed/failed/abandoned states, attempt metadata, lease expiry reclaiming, retry scheduling, conditional active-lease updates, stale-outcome no-ops, idempotent enqueue, and redacted attempt rows.
  - Added `SessionProcessingQueueStartPort` to translate Campaign Record accepted-upload processing starts into `startProcessingJob` plus durable queue enqueue.
  - Updated the fake/default worker entrypoint message so it no longer points to US020-T004 as future work.
- Focused validation:
  - `npm run test:unit -- src/lib/modules/session-processing/core/queue.service.spec.ts`: passed, 1 file / 5 tests.
  - `npm run test:integration -- src/lib/server/modules/us020-processing-queue.integration.spec.ts`: passed, 1 file / 5 tests.
  - `npm run check`: passed with 0 Svelte diagnostics.
  - `npm run lint`: passed.
  - `npm run check:boundaries`: passed with 187 modules / 156 dependencies and no dependency violations.
  - `npm run worker:local:smoke`: passed; worker reported `ffmpeg` availability and sanitized fake/default runtime config only.
  - `git diff --check`: passed.
- Broader validation:
  - `npm run test:coverage`: passed, 22 unit files / 171 tests; coverage statements 86.71%, branches 77.88%, functions 85.55%, lines 86.65%.
  - `npm run test:integration`: passed, 27 integration files / 197 tests.
  - `npm run build`: passed with the Node adapter.
- Not run by scope: real provider calls, fixture download/transcription/summarization, Better Auth connector execution, real local Postgres container worker consumption, Hetzner deployment, and Cloudflare deployment.

**Documentation Correction (2026-06-18):**

- Lifecycle check found the original `Real-path Evidence` and Definition of Done wording could be read as full standalone worker-container Postgres consumption.
- Corrected this Task to distinguish implemented server-module queue foundation from the remaining standalone container-worker runtime gap.
- The gap remains owned by later US-020 real-runtime evidence, especially `US020-T009`, after chunking, provider adapters, and auth/runtime gates exist.

**Implementation Review (2026-06-17):**

- Review target: `US020-T004` implementation diff and validation evidence.
- Review mode: mixed implementation, validation, privacy/security, and lifecycle continuity.
- Source intent: US-020 AC1, AC5, AC6; ADR-018 local Docker/OCI target; ADR-019 Better Auth direction; and the `US020-T004` task definition.
- Verdict: pass with follow-ups.
- Findings: no blocking code, boundary, or privacy findings.
- Traceability:
  - Queue contracts live in Session Processing core SPI and remain framework-free.
  - Drizzle/PGlite queue persistence is Session Processing-owned server infrastructure.
  - Campaign Record starts processing through an explicit start port; queue mechanics do not enter Campaign Record core.
  - Attempt records and diagnostics store identifiers, states, attempts, timings, and failure classes/reasons, not raw audio bytes, transcript text, generated campaign-log content, provider payloads, prompts, or private URLs.
- Validation review:
  - Passed: TDD red/green evidence, focused core and PGlite integration tests, typecheck, lint, import-boundary checks, unit coverage, full integration, production build, worker smoke, and diff whitespace.
  - Not applicable: product-surface/browser screenshots because this Task made no UI changes.
  - Not run by scope: real provider calls, real fixture processing, cloud deployment, and full container worker polling against real Postgres.
- Residual risks / assumptions:
  - PGlite integration remains the current repository proof for Drizzle/Postgres queue behavior.
  - The standalone worker container entrypoint is still fake/default idle. Later US-020 provider/runtime Tasks must wire the container process to the real provider adapters and database runtime before end-to-end real-session release-readiness can be claimed.
- Recommended next step: start `US020-T005 - Implement ffmpeg Chunking And Deterministic Reconstruction`.

**Handoff / Lifecycle Evidence (2026-06-17):**

- Source event: implementation and review of `US020-T004`.
- Docs updated: this task file, [LOCAL_CONTAINER_RUNTIME.md](LOCAL_CONTAINER_RUNTIME.md), and [STATE.md](../../STATE.md).
- Current state: `US020-T004` is implemented and reviewed with follow-up risk recorded; `US020-T005` is the active Task.
- Validation status: passed focused queue unit/integration, `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run worker:local:smoke`, `npm run test:coverage`, `npm run test:integration`, `npm run build`, and `git diff --check`.
- Open risk: local real-provider release readiness still requires `ffmpeg` chunking/reconstruction, real Voxtral/Mistral adapters, Better Auth connector validation, real-session fixture proof, audit remediation, and container worker runtime wiring to the real providers/database.
- Runtime cleanup: no dev server, watcher, compose container, real fixture file, provider call, or temporary media artifact remains running or committed from this Task.
- Commit status: include this handoff in the `US020-T004` implementation commit before starting `US020-T005`.
- Recommended next skill: `workflow-router`, then `tdd` for `US020-T005`.

### US020-T005 - Implement `ffmpeg` Chunking And Deterministic Reconstruction

**Status:** Implemented
**Linked User Story:** US-020
**Acceptance Criteria Covered:** AC2, AC6
**Primary Skill / Focus:** tdd
**Additional Concerns:** provider limits, temporary files, reconstruction, retry, redaction, cost aggregation
**Context / Area:** `src/lib/modules/session-processing/core/**`, `src/lib/server/modules/session-processing/infra/**`, worker container/runtime
**Release-readiness Impact:** Proves real path for long-audio handling
**Real-path Evidence:** Worker can chunk/remux real audio with `ffmpeg` and reconstruct provider outputs with global timestamps.
**Fake/local-only Remainder:** Real Voxtral output quality remains unproven until US020-T006/T009.

**Goal:**
Support recordings that exceed provider request limits using provider-capability-driven chunking and deterministic transcript reconstruction.

**Scope:**

- Add core chunk-plan and reconstruction contracts independent of provider payloads.
- Resolve chunk duration, overlap, safety margin, and concurrency from provider capability/configuration.
- Add `ffmpeg` process adapter for local worker chunk/remux behavior, preferring remux/segment without re-encoding when possible.
- Store chunk metadata, attempts, global start/end offsets, overlap windows, provider correlation IDs, status, failure classes, and usage/cost metadata.
- Implement deterministic non-overlap core-window reconstruction.
- Handle duplicate callbacks, out-of-order chunk completion, retry of failed chunks, abandoned jobs, and ambiguous speaker-label continuity.
- Clean up temporary files and keep chunk artifacts private processing artifacts.

**Non-goals:**

- User-facing partial transcript display.
- Manual speaker mapping UI changes.
- Real Voxtral API adapter.
- Cloudflare Container implementation.

**Dependencies:**

- US020-T003 worker container with `ffmpeg`.
- US020-T004 durable queue and chunk/attempt persistence foundation.

**Implementation Notes:**

- Core should know provider-independent chunk concepts, not `ffmpeg` command strings or provider payloads.
- Transcript segments passed to Campaign Record must use global timestamps.
- Never log chunk audio, transcript text, provider responses, or prompts.

**Validation:**

- TDD tests for chunk-policy resolution, single-request path, multi-chunk path, overlap core windows, duplicate/out-of-order chunks, failed chunk retry, abandoned job, speaker-label ambiguity, and cost aggregation.
- Integration test proving `ffmpeg` adapter can segment/remux a tiny safe fixture without committing real campaign audio.
- Redaction tests for logs/diagnostics.
- `npm run check`, `npm run lint`, `npm run check:boundaries`, focused integration, `npm run test:coverage`, and `git diff --check`.

**Definition of Done:**

- Provider-limit-aware chunking is configuration-driven.
- Reconstruction is deterministic and test-covered.
- Temporary files and private chunk artifacts are cleaned up or tracked for cleanup.
- No raw audio, transcript content, or provider responses are logged.

**Risks / Assumptions:**

- Real provider timestamp/diarization behavior may differ from fake outputs. US020-T006/T009 must validate the real output shape.

**Implementation Evidence (2026-06-18):**

- TDD red evidence:
  - Added `src/lib/modules/session-processing/core/chunking.spec.ts` before the core implementation. `npx vitest --project unit --run src/lib/modules/session-processing/core/chunking.spec.ts` failed because `./chunking` did not exist.
  - Added `src/lib/server/modules/us020-ffmpeg-audio-chunker.integration.spec.ts` before the `ffmpeg` adapter. The focused integration command failed because `ffmpeg-audio-chunker` did not exist.
  - Added `src/lib/server/modules/us020-audio-chunks-persistence.integration.spec.ts` before the chunk repository. The focused integration command failed because `repo-audio-chunks-drizzle` did not exist.
- Green implementation:
  - Added provider-independent Session Processing core chunk contracts in `src/lib/modules/session-processing/core/chunking.ts` for provider capability/configuration resolution, single-request plans, overlapping multi-chunk plans, deterministic core-window reconstruction, duplicate/out-of-order outcome selection, failed-chunk retry decisions, abandoned-job handling, ambiguous placeholder speaker continuity, usage/cost aggregation, and redacted operational metadata.
  - Added `AudioChunkRepository` SPI contracts in Session Processing core for saving chunk plans and recording/listing chunk attempts without provider payloads.
  - Added Drizzle schema and migration `0016_us020_audio_chunks.sql` for `session_processing_audio_chunks` and `session_processing_audio_chunk_attempts`, including offsets, overlap windows, artifact tracking, provider correlation IDs, statuses, failure classes/reasons, and usage/cost fields.
  - Added `DrizzleAudioChunkRepository` for chunk-plan persistence, attempt persistence, latest chunk summary updates, usage/cost mapping, and redacted content posture.
  - Added server-only `FfmpegAudioChunker` driven adapter that uses `execFile`, writes private chunk artifacts from an `AudioChunkPlan`, prefers stream copy/remux, falls back to audio re-encoding when stream copy fails, and exposes artifact cleanup.
- Focused validation:
  - `npx vitest --project unit --run src/lib/modules/session-processing/core/chunking.spec.ts`: passed, 1 file / 11 tests.
  - `npx vitest --project integration --run src/lib/server/modules/us020-ffmpeg-audio-chunker.integration.spec.ts src/lib/server/modules/us020-audio-chunks-persistence.integration.spec.ts`: passed, 2 files / 3 tests.
  - `npm run check`: passed with 0 Svelte diagnostics.
  - `npm run lint`: passed.
  - `npm run check:boundaries`: passed with 193 modules / 163 dependencies and no dependency violations.
  - `git diff --check`: passed.
- Broader validation:
  - `npm run test:coverage`: passed, 23 unit files / 182 tests; coverage statements 86.69%, branches 76.95%, functions 86.94%, lines 86.61%.
  - `npm run test:integration`: passed, 29 integration files / 200 tests.
  - `npm run build`: passed with the Node adapter.
- Privacy / provider posture:
  - No real Mistral/Voxtral call, Better Auth connector call, Google Drive access, real-session fixture download, transcription, diarization, summarization, cloud deployment, dev server, watch process, compose container, or retained temporary media artifact was run or left behind.
  - The `ffmpeg` integration test generates a tiny synthetic audio fixture at runtime, chunks it into a temp directory, and removes the artifacts.
  - Redaction tests assert raw audio keys, transcript text, provider responses, and actual provider correlation IDs are not emitted by operational diagnostics.

**Implementation Review (2026-06-18):**

- Review target: `US020-T005` implementation diff and validation evidence.
- Review mode: mixed implementation, validation, privacy/security, and lifecycle continuity.
- Source intent: US-020 AC2 and AC6, ADR-015 provider-limit-aware audio chunking, ADR-018 local container-first real-provider path, and this Task's definition of done.
- Verdict: pass with follow-ups.
- Findings: no blocking code, boundary, privacy, or validation findings.
- Traceability:
  - Core policy and reconstruction remain provider-independent and do not import server, Drizzle, `ffmpeg`, Mistral, SvelteKit, or UI code.
  - `ffmpeg` execution stays in server-only infrastructure and is proven against a generated local fixture.
  - Chunk metadata and attempts are Session Processing-owned operational records, not Campaign Record materials.
  - Diagnostics expose IDs, offsets, statuses, attempt counts, failure class, and usage/cost summaries while omitting raw audio content, transcript content, provider responses, private URLs, and exact provider correlation values.
- Missing evidence by scope:
  - Real Voxtral timestamp/diarization output shape remains unvalidated until `US020-T006` and `US020-T009`.
  - End-to-end local container worker polling with real providers and real Postgres remains a later release-readiness gate, especially `US020-T009`.
  - The real-session Google Drive recording remains untouched.
- Recommended next step: start `US020-T006 - Add Real Voxtral Transcription And Diarization Adapter`.

**Handoff / Lifecycle Evidence (2026-06-18):**

- Source event: implementation and review of `US020-T005`.
- Docs updated: this task file and [STATE.md](../../STATE.md).
- Current state: `US020-T005` is implemented and reviewed; `US020-T006` is the active Task.
- Validation status: passed focused chunking unit tests, focused `ffmpeg` and chunk-persistence integration tests, `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run test:coverage`, `npm run test:integration`, `npm run build`, and `git diff --check`.
- Open risk: local real-provider release readiness still requires real Voxtral/Mistral adapters, Better Auth connector validation, real-session fixture proof, audit remediation, and standalone container-worker runtime wiring to real providers/database.
- Runtime cleanup: no dev server, watcher, compose container, real fixture file, provider call, or temporary media artifact remains running or committed from this Task.
- Commit status: include this handoff in the `US020-T005` implementation commit before starting `US020-T006`.
- Recommended next skill: `workflow-router`, then backend integration focus for `US020-T006`.

### US020-T006 - Add Real Voxtral Transcription And Diarization Adapter

**Status:** Implemented
**Linked User Story:** US-020
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC5, AC6
**Primary Skill / Focus:** Backend integration focus
**Additional Concerns:** Mistral API, provider limits, diarization, usage/cost, retries, redaction
**Context / Area:** `src/lib/server/modules/session-processing/infra/**`, Session Processing provider SPI implementations
**Release-readiness Impact:** Proves real path for transcription
**Real-path Evidence:** Opt-in, cost-capped Voxtral call produces normalized draft transcript segments and usage/cost records.
**Fake/local-only Remainder:** Campaign-log generation and full end-to-end acceptance remain unproven until later Tasks.

**Goal:**
Implement the real Mistral Voxtral transcription/diarization driven adapter behind Session Processing SPIs.

**Scope:**

- Add Mistral/Voxtral client adapter selected only in local real-provider mode.
- Map provider capability/limits into chunk policy configuration.
- Normalize provider output into core-owned draft transcript segments with global timestamps and best-effort speaker labels.
- Record provider, model, request/correlation ID, processed minutes, retry count, estimated cost, status, and failure class.
- Enforce cost caps before submitting requests.
- Handle provider failure, retryable failure, schema/shape mismatch, duplicate responses, and abandoned jobs.
- Keep raw provider payloads, transcript content, audio content, and private URLs out of logs and telemetry.

**Non-goals:**

- Google Speech-to-Text.
- Campaign-log generation.
- Production provider monitoring dashboard.

**Dependencies:**

- US020-T002 target-mode gates.
- US020-T005 chunking/reconstruction contracts.

**Implementation Notes:**

- Provider SDK or HTTP client code must stay under server-only infrastructure.
- Core API/SPI types remain provider-independent.
- If official provider limits or pricing differ from ADR assumptions, record the implementation note and pause for architecture direction only if the difference changes the accepted architecture.

**Validation:**

- Adapter contract tests with mocked provider responses that do not contain private campaign content.
- Redaction tests proving provider payloads and transcript text are not logged.
- Cost-cap tests for blocked over-cap requests.
- Opt-in real-provider benchmark using the approved fixture/sample set with explicit environment flags and cost caps.
- `npm run check`, `npm run lint`, `npm run check:boundaries`, focused integration, and `git diff --check`.

**Definition of Done:**

- Voxtral adapter can produce normalized draft transcript outcomes in local real-provider mode.
- Provider usage/cost records are persisted and redacted.
- Default local/CI validation cannot call Voxtral.
- Real-provider benchmark evidence is recorded without private content.

**Risks / Assumptions:**

- Voxtral limits, pricing, diarization output, and timestamps may have changed. Verify against current provider behavior during gated validation.

**Implementation Evidence (2026-06-18):**

- Provider documentation check:
  - Checked current official Mistral audio transcription docs and OpenAPI shape before implementation. The adapter targets `POST /v1/audio/transcriptions` with multipart audio, `model`, `language`, `diarize=true`, `timestamp_granularities=segment`, and provider-safe `context_bias`.
  - Checked current official Voxtral Mini Transcribe 2 docs for batch transcription, diarization, long-audio support up to 3 hours, and current listed price. The runtime config now requires an explicit `MISTRAL_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR` instead of hard-coding provider pricing.
- TDD red evidence:
  - Added `src/lib/server/modules/us020-mistral-voxtral-transcription.integration.spec.ts` before the adapter. `npm run test:integration -- src/lib/server/modules/us020-mistral-voxtral-transcription.integration.spec.ts src/lib/server/modules/us020-audio-chunks-persistence.integration.spec.ts` failed because the Mistral/Voxtral adapter module and provider-metadata migration did not exist.
  - Added provider/model expectations to `src/lib/server/modules/us020-audio-chunks-persistence.integration.spec.ts` before persistence changes. The same focused integration command failed because `0017_us020_audio_chunk_provider_metadata.sql` did not exist.
  - Added `src/lib/server/modules/us020-transcription-provider-wiring.integration.spec.ts` before runtime-selection wiring. Focused validation failed until the explicit local real-provider factory and private-storage path checks were added.
- Green implementation:
  - Added server-only `MistralVoxtralTranscriptionAdapter` under Session Processing infrastructure. It uses `fetch` and multipart `FormData`, sends local private audio files, requests diarization and segment timestamps, filters `context_bias` to provider-accepted token shape, maps provider segments into core-owned `DraftTranscriptSegment` values, and reconstructs global timestamps through the T005 chunking contract.
  - Added provider-limit-aware planning in the adapter with the official 3-hour default capability and overrideable chunk policy configuration for tests and future provider changes.
  - Added cost-cap enforcement before file resolution or provider submission. Requests require known audio duration, audio-minute cap, explicit price-per-minute estimate, and spend cap.
  - Added per-chunk operational records for completed and failed attempts with provider name, model, request/correlation ID, processed audio seconds, token counts where available, estimated cost, status, failure class, and timestamps.
  - Added a client-generated `X-Request-ID` fallback so operational records still have a request/correlation ID when the provider response omits one.
  - Added schema migration `0017_us020_audio_chunk_provider_metadata.sql` plus Drizzle schema/repository mapping for `provider_name` and `provider_model` on chunk summaries and chunk attempts.
  - Added explicit runtime-selection wiring: fake/local remains selected by default even when secrets exist; Mistral/Voxtral is selected only when parsed runtime config enables local real-provider transcription. Private raw-audio and chunk workspace paths must resolve under the configured private local storage root.
  - Added skipped-by-default gated real-provider benchmark `src/lib/server/modules/us020-mistral-voxtral-real-provider.gated.integration.spec.ts` using generated safe local speech, not campaign audio.
- Focused validation:
  - `npm run test:integration -- src/lib/server/modules/us020-mistral-voxtral-transcription.integration.spec.ts`: passed, 1 file / 4 tests.
  - `npm run test:integration -- src/lib/server/modules/us020-audio-chunks-persistence.integration.spec.ts src/lib/server/modules/us020-transcription-provider-wiring.integration.spec.ts`: passed as part of the focused 3-file run, 3 files / 9 tests.
  - `npm run test:unit -- src/lib/server/runtime-target-config.spec.ts`: passed, 1 file / 9 tests.
  - Gated real-provider benchmark, with generated safe speech and no campaign material: `APP_TARGET_MODE=local_real_provider ENABLE_REAL_MISTRAL_VOXTRAL=true US020_RUN_REAL_VOXTRAL_TRANSCRIPTION_BENCHMARK=true US020_CONTENT_LOGGING_DISABLED=true MISTRAL_VOXTRAL_MODEL=voxtral-mini-2602 MISTRAL_TRANSCRIPTION_AUDIO_MINUTE_CAP=1 MISTRAL_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR=0.003 MISTRAL_TRANSCRIPTION_SPEND_CAP_EUR=0.02 npm run test:integration -- src/lib/server/modules/us020-mistral-voxtral-real-provider.gated.integration.spec.ts`: passed, 1 file / 1 test.
  - Default gated benchmark posture: `npm run test:integration -- src/lib/server/modules/us020-mistral-voxtral-real-provider.gated.integration.spec.ts`: passed with 1 skipped test when the explicit benchmark gate is absent.
- Broader validation:
  - `npm run validate`: passed after final code changes. This included `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run validate:skills`, `npm run test:coverage`, `npm run test:integration`, and `npm run build`.
  - Final coverage evidence from `npm run validate`: 23 unit files / 182 tests; statements 86.69%, branches 76.95%, functions 86.94%, lines 86.61%.
  - Final integration evidence from `npm run validate`: 31 integration files passed and 1 gated real-provider file skipped by default; 207 tests passed and 1 gated benchmark test skipped.
  - `git diff --check`: passed.
- Privacy / provider posture:
  - The user-provided Google Drive recording was not downloaded, accessed, transcribed, summarized, committed, or logged.
  - The only live paid-provider call was the gated generated-speech benchmark under a 1-minute audio cap and EUR 0.02 spend cap.
  - Adapter tests assert operational records do not contain transcript text, raw provider text, private local file paths, or API keys.
  - Runtime config returns only sanitized provider mode/model/cap metadata and never returns secret values.

**Implementation Review (2026-06-18):**

- Review target: `US020-T006` implementation diff, validation evidence, gated provider benchmark posture, and lifecycle continuity.
- Review mode: mixed implementation, validation, privacy/security, and release-readiness.
- Source intent: US-020 AC1, AC2, AC3, AC5, AC6; ADR-015 provider-limit-aware chunking; ADR-018 local container-first real-provider path; T006 definition of done.
- Verdict: pass with follow-ups.
- Findings: no blocking findings.
- Traceability:
  - AC1 is partially advanced: local real-provider transcription can now be selected and executed through the Session Processing provider SPI, but full worker/container processing without fake generation remains a later T007/T009 gate.
  - AC2 is advanced: real Voxtral output is normalized through the T005 chunking/reconstruction contract with global timestamps.
  - AC3 is partially advanced: the adapter returns core draft transcript outcomes, but full storage and member-facing availability in the local real-provider worker path remains T009.
  - AC5 is advanced: real Voxtral execution requires explicit local real-provider gates, secret presence alone is ignored, price/cost caps are explicit, and default validation skips paid providers.
  - AC6 is advanced: chunk operational records persist provider, model, status, usage/cost facts, failure class, timestamps, and request/correlation IDs without provider payloads or transcript content.
- Missing evidence by scope:
  - Real Mistral Small 4 campaign-log generation remains unimplemented until `US020-T007`.
  - Standalone worker-container polling with real provider wiring and end-to-end Campaign Record material storage remains unproven until `US020-T009`.
  - At T006 implementation-review time, the user-provided real-session Drive recording remained untouched. This was later superseded only for the bounded 2026-06-18 Voxtral excerpt smoke recorded below; full fixture and local real-provider release proof remain split across `US020-T009`, `US020-T009A`, and `US020-T009B`.
- Recommended next step: start `US020-T007 - Add Real Mistral Small 4 Campaign-Log Generation Adapter`.

**Handoff / Lifecycle Evidence (2026-06-18):**

- Source event: implementation and review of `US020-T006`.
- Docs updated: this task file, [REAL_PROVIDER_VALIDATION_CONTRACT.md](REAL_PROVIDER_VALIDATION_CONTRACT.md), and [STATE.md](../../STATE.md).
- State at T006 handoff: `US020-T006` is implemented and reviewed; `US020-T007` was the next Task at that handoff.
- Validation status: passed focused mocked-provider adapter tests, focused persistence/wiring/runtime-config tests, the gated generated-speech real-provider benchmark, default skipped-gate benchmark posture, full `npm run validate`, and `git diff --check`.
- Open risk: local real-provider release readiness still requires real campaign-log generation, Better Auth connector validation, the full local container worker path, real-session fixture proof, audit remediation, and final US-020 acceptance evidence.
- Runtime cleanup: no dev server, watcher, compose container, Google Drive fixture file, committed media artifact, or long-running provider process remains running from this Task. The generated benchmark audio lived in a temp directory and was removed.
- Commit status: include this handoff in the `US020-T006` implementation commit before starting `US020-T007`.
- Recommended next skill: `workflow-router`, then backend integration focus / `tdd` for `US020-T007`.

**Post-Implementation Authorized Real-Fixture Smoke (2026-06-18):**

- Source event: the user updated Drive access rights and confirmed the scoped pre-authorization envelope for local US-020 validation.
- Local-only preflight note was recorded under ignored `test-results/us020-private/` before private fixture execution. No private URL, transcript text, generated campaign-log content, prompts, provider payloads, secrets, or Drive tokens were committed.
- Current official Mistral pricing/limit check was performed before the provider call: Voxtral Mini Transcribe 2 price recorded as USD 0.003/minute and long-audio support recorded as up to 3 hours. The 30-minute preflight cap remains well under EUR 2 using a conservative USD-to-EUR bound.
- Candidate fixture download succeeded locally with `HTTP 200`, `audio/mp4`, and 585,585,946 bytes under the ignored private path.
- Metadata-only probe: AAC audio, 44.1 kHz stereo, 18,201.472268 seconds, 585,585,946 bytes.
- Bounded excerpt created locally with `ffmpeg`: 120 seconds, AAC audio, 16 kHz mono, 741,440 bytes.
- Gated real-fixture Voxtral smoke used explicit local real-provider, fixture consent/handling, cost cap, worker/queue/storage, and redaction gates. The temporary test first hit Vitest's default 5-second timeout, then passed with a 120-second timeout.
- Metadata-only result: 2 planned chunks, 2 completed chunk attempts, 48 transcript segments, provider model `voxtral-mini-2602`, 2.083333 processed audio minutes including overlap, estimated transcription cost EUR 0.00625, provider correlation id present, content logging false.
- Temporary chunk artifacts were cleaned up by the adapter. The full downloaded recording, bounded excerpt, preflight note, and metadata-only result remain local ignored artifacts for immediate US-020 validation continuity.
- This proves real Drive access, local private media handling, bounded `ffmpeg` excerpting, forced chunking, real Voxtral transcription, chunk reconstruction, provider correlation metadata, and cost-capped execution for a 2-minute excerpt. It does not prove full-recording quality, Mistral Small 4 campaign-log generation, Campaign Record material storage, Better Auth, standalone worker-container polling, member/non-member reads, or full US-020 end-to-end release readiness.

### US020-T007 - Add Real Mistral Small 4 Campaign-Log Generation Adapter

**Status:** Complete
**Linked User Story:** US-020
**Acceptance Criteria Covered:** AC1, AC3, AC4, AC5, AC6
**Primary Skill / Focus:** Backend integration focus
**Relevant Installed Skills:** tdd
**Additional Concerns:** structured outputs, schema validation, grounding, repair/retry, usage/cost, redaction
**Context / Area:** `src/lib/modules/session-processing/core/**`, `src/lib/server/modules/session-processing/infra/**`
**Release-readiness Impact:** Proves real path for draft campaign-log generation
**Real-path Evidence:** Opt-in, cost-capped Mistral Small 4 call returns valid `campaign_log.v1` and usage/cost records.
**Fake/local-only Remainder:** Full end-to-end fixture run remains unproven until US020-T009.

**Goal:**
Implement the real Mistral Small 4 structured campaign-log generation adapter behind the Summary System boundary.

**Scope:**

- Add Mistral Small 4 adapter using custom structured outputs and the core-owned `campaign_log.v1` contract.
- Validate all accepted MVP sections: recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- Preserve source references, confidence, and uncertainties where available.
- Add bounded repair/regeneration behavior for invalid structured output.
- Record model ID, token counts where available, retry count, estimated cost, status, provider correlation ID, and failure class.
- Enforce token/cost caps before submitting requests.
- Keep prompts, raw provider responses, transcript content, and campaign-log content out of logs and telemetry.

**Non-goals:**

- Switching default model to Mistral Large.
- New editing or review UI.
- Persisting staged summary artifacts as campaign materials.

**Dependencies:**

- US020-T002 target-mode gates.
- US020-T006 normalized transcript output.
- Existing `campaign_log.v1` outcome and Campaign Record draft material contracts.

**Implementation Notes:**

- Model ID remains configuration.
- If Small 4 fails schema fidelity or quality thresholds, record the failure and leave release readiness blocked rather than silently changing models.

**Validation:**

- TDD/contract tests for schema validation, missing section rejection, empty section handling, uncertainty/low-confidence handling, source-reference preservation, repair/retry limit, duplicate outcome idempotency, and cost metadata.
- Redaction tests for prompts, raw responses, transcript content, and campaign-log content.
- Opt-in real-provider benchmark using approved transcript/fixture input and cost caps.
- `npm run check`, `npm run lint`, `npm run check:boundaries`, focused integration, `npm run test:coverage`, and `git diff --check`.

**Definition of Done:**

- Real Mistral Small 4 adapter can produce a valid structured draft campaign log in local real-provider mode.
- Invalid output fails safely or retries within bounds.
- Usage/cost records are persisted and redacted.
- Default local/CI validation cannot call Mistral.

**Risks / Assumptions:**

- A long transcript may approach context limits. If staged summarization is needed, keep staged artifacts private processing artifacts and validate final `campaign_log.v1`.

**Implementation Evidence (2026-06-18):**

- Added a server-only Mistral Small 4 campaign-log generation adapter under Session Processing infrastructure. The adapter uses Mistral chat completions with custom structured outputs, validates the result through the core-owned `campaign_log.v1` draft outcome contract, repairs one invalid structured response, enforces estimated token spend caps before provider submission, and records redacted provider attempt metadata.
- Added core SPI contracts and Drizzle/PGlite persistence for campaign-log generation attempts: provider/model/correlation id, status, failure class/reason, token usage, estimated cost, timestamps, and idempotent attempt upsert behavior.
- Extended local real-provider runtime configuration with explicit summary input/output token price variables: `MISTRAL_SUMMARY_INPUT_PRICE_PER_MILLION_TOKENS_EUR` and `MISTRAL_SUMMARY_OUTPUT_PRICE_PER_MILLION_TOKENS_EUR`.
- Added runtime wiring that selects fake/local campaign-log generation by default and selects the real Mistral Small adapter only when the explicit local real-provider summary config is enabled and a transcript reader plus attempt repository are injected.
- Added an opt-in gated real-provider benchmark, disabled by default, that reads the ignored private transcript export from the bounded real Drive excerpt and writes metadata-only evidence under `test-results/us020-private/logs/real-drive-mistral-small-smoke.json`.
- Updated [REAL_PROVIDER_VALIDATION_CONTRACT.md](REAL_PROVIDER_VALIDATION_CONTRACT.md) so the concrete Mistral campaign-log gate includes explicit input/output token pricing variables.
- TDD evidence:
  - Red: focused integration initially failed on missing `mistral-small-campaign-log-generation` and campaign-log attempt repository modules.
  - Red: runtime config tests initially failed because summary input/output token price gates were missing.
  - Green: focused adapter, persistence, runtime config, and wiring tests pass after implementation.
- Real-provider smoke evidence, metadata only:
  - Fixture id: `us020-real-excerpt-001`.
  - Fixture form: bounded real-session excerpt transcript.
  - Duration: 120 seconds.
  - Transcript segments: 48.
  - Provider models: `voxtral-mini-2602` transcription source, `mistral-small-2603` summary.
  - Attempts: 1 completed, 0 failed.
  - Token usage: 1594 input tokens, 3159 output tokens.
  - Estimated rounded cost: 1 EUR cent.
  - Schema valid: yes.
  - Section counts: recap present; key events 2; NPCs 2; locations 1; quest updates 0; loot/rewards 0; character moments 2; unresolved questions 1; next-session hooks 4; uncertainties 2.
- No transcript text, generated campaign-log content, prompts, provider payloads, private URLs, or secrets were committed. The transcript export and real-provider smoke evidence remain ignored under `test-results/`.
- Release-readiness gap: T007 proves real campaign-log generation from the bounded transcript export through the adapter boundary. It does not prove local container worker/material storage, full-recording quality, Better Auth member/non-member reads, or final US-020 release readiness; these remain owned by `US020-T009`, `US020-T009A`, `US020-T009B`, and `US020-T011`.

**Validation (2026-06-18):**

- Passed: official Mistral docs checked on 2026-06-18 for `mistral-small-2603` model context/pricing and `response_format.type=json_schema` support before real-provider execution.
- Passed: `npm run test:unit -- src/lib/server/runtime-target-config.spec.ts` - 1 file / 9 tests.
- Passed: focused default integration with real benchmark skipped: `npm run test:integration -- src/lib/server/modules/us020-mistral-small-real-provider.gated.integration.spec.ts src/lib/server/modules/us020-mistral-small-campaign-log.integration.spec.ts src/lib/server/modules/us020-campaign-log-generation-attempt-persistence.integration.spec.ts src/lib/server/modules/us020-transcription-provider-wiring.integration.spec.ts` - 3 passed / 1 skipped files, 11 passed / 1 skipped tests.
- Passed: gated real Mistral Small smoke: `APP_TARGET_MODE=local_real_provider ENABLE_REAL_MISTRAL_SUMMARY=true US020_RUN_REAL_MISTRAL_SUMMARY_BENCHMARK=true US020_CONTENT_LOGGING_DISABLED=true MISTRAL_SUMMARY_MODEL=mistral-small-2603 MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP=4000 MISTRAL_SUMMARY_INPUT_PRICE_PER_MILLION_TOKENS_EUR=0.15 MISTRAL_SUMMARY_OUTPUT_PRICE_PER_MILLION_TOKENS_EUR=0.6 MISTRAL_SUMMARY_SPEND_CAP_EUR=0.05 npm run test:integration -- src/lib/server/modules/us020-mistral-small-real-provider.gated.integration.spec.ts` - 1 file / 1 test.
- Passed: `npm run validate` - includes typecheck, lint, import boundaries, skill validation, coverage, full integration, and build.
- Passed: `git diff --check`.
- Passed: ignored-artifact check confirmed `test-results/` remains ignored.

**Implementation Review (2026-06-18):**

- Review target: `US020-T007` implementation diff, validation evidence, gated provider benchmark posture, lifecycle continuity, and release-readiness gaps.
- Review mode: mixed implementation, validation, and lifecycle drift.
- Source intent: US-020 AC1, AC3, AC4, AC5, AC6; ADR-016 Mistral Small 4 structured campaign-log generation; ADR-018 local container-first real-provider path; `US020-T007` task definition; and the US-020 real-provider validation contract.
- Verdict: pass.
- Findings: no blocking findings after adding duplicate attempt idempotency coverage.
- Traceability:
  - AC1 is partially advanced: real campaign-log generation can now be selected and executed through the Session Processing provider SPI, but full local worker/container execution remains a later gate.
  - AC3 is partially advanced: a real provider can produce a draft campaign-log outcome from a real transcript export, but Campaign Record material storage through the full worker path remains for `US020-T009`.
  - AC4 is advanced: generated output validates through the core-owned `campaign_log.v1` contract and contains every accepted section, including explicit empty sections.
  - AC5 is advanced: default validation skips real Mistral; real execution requires target mode, explicit summary gate, API key, model, token cap, token pricing, spend cap, and the opt-in benchmark flag.
  - AC6 is advanced: campaign-log generation attempts persist provider/model/correlation id, status, failure class, token usage, estimated cost, and timestamps without private content.
- Validation status:
  - Passed: focused adapter, persistence, wiring, runtime config, real-provider benchmark, full default validation, `git diff --check`, and ignored-artifact checks.
  - Not applicable: component, Playwright, and product-surface validation, because T007 adds no UI.
- Risks / assumptions:
  - Full-recording context-size and output-quality thresholds are still unproven.
  - Better Auth connector validation, standalone worker-container polling, Campaign Record material storage from the real worker, member/non-member access checks, dependency audit posture, and final US-020 acceptance remain later gates.
- Recommended next step: start `US020-T008 - Validate Better Auth Connector Path For Local Real-Provider`.

**Handoff / Lifecycle Evidence (2026-06-18):**

- Source event: implementation and review of `US020-T007`.
- Docs updated: this task file, [REAL_PROVIDER_VALIDATION_CONTRACT.md](REAL_PROVIDER_VALIDATION_CONTRACT.md), M001 task index, US-020 story status, and [STATE.md](../../STATE.md).
- Current state: `US020-T007` is implemented and reviewed; `US020-T008` is the active Task.
- Validation status: passed full `npm run validate`, focused integration, gated real Mistral Small smoke, real-provider docs/pricing check, `git diff --check`, and ignored-artifact check.
- Open risk: local real-provider release readiness still requires Better Auth connector validation, full local worker/material storage, member/non-member reads, full-recording or accepted representative quality evidence, npm audit remediation, and final US-020 acceptance evidence.
- Runtime cleanup: no dev server, preview server, watcher, or worker process remains running. The private transcript export and metadata-only Mistral smoke evidence remain ignored under `test-results/` for immediate validation continuity.
- Commit status: include this handoff in the `US020-T007` implementation commit before starting `US020-T008`.
- Recommended next skill: `workflow-router`, then backend/SvelteKit integration focus for `US020-T008`.

### US020-T008 - Validate Better Auth Connector Path For Local Real-Provider

**Status:** Complete
**Linked User Story:** US-020
**Acceptance Criteria Covered:** AC5, AC7
**Primary Skill / Focus:** Backend/SvelteKit integration focus
**Additional Concerns:** authentication, authorization, access denial, local callback handling, fake-auth regression
**Context / Area:** `src/lib/server/auth/**`, SvelteKit server hooks/routes if needed, Membership and Access wiring, remote-driver caller extraction
**Release-readiness Impact:** Proves real connector path where applicable
**Real-path Evidence:** Local real-provider mode can use or explicitly validate Better Auth identity without weakening Membership and Access authorization.
**Fake/local-only Remainder:** Provider processing and end-to-end fixture run remain unproven.

**Goal:**
Validate the deployable identity connector path for local real-provider mode while preserving fake/local auth as the default validation path.

**Scope:**

- Add or complete Better Auth server-only connector wiring needed for local real-provider validation.
- Add Better Auth Drizzle/Postgres schema or migration handling required by the accepted adapter path.
- Ensure authenticated subject identity maps into existing Membership and Access decisions.
- Preserve fake/local caller mapping for default local tests, seeded fixtures, and CI.
- Add explicit failure/denial behavior when Better Auth is enabled but unavailable or misconfigured.
- Ensure non-member and unauthenticated denial paths do not reveal raw audio, transcript, campaign log, processing details, provider IDs, storage keys, or private URLs.

**Non-goals:**

- New invitation-management workflows.
- Fine-grained roles beyond campaign membership.
- Production OAuth/TLS deployment hardening beyond local validation needs.

**Dependencies:**

- US020-T002 target-mode gates.
- US020-T003 local container runtime if local callback validation requires it.

**Implementation Notes:**

- Better Auth packages/types must stay in server-only infrastructure or SvelteKit driver adapters.
- Membership and Access remains the owner of campaign membership decisions.

**Validation:**

- Integration tests for fake/default auth regression.
- Gated Better Auth connector validation when environment flags and secrets are present.
- Access-control tests for non-member and unauthenticated direct links/listing paths using real-provider-produced materials where practical.
- `npm run check`, `npm run lint`, `npm run check:boundaries`, focused remote/auth integration, migration validation when auth schema changes, and `git diff --check`.

**Definition of Done:**

- Local real-provider mode has a documented and validated Better Auth path or an explicit accepted note explaining why fake auth remains the local validation adapter while deployable Better Auth wiring is separately validated.
- Default CI remains fake/local and does not require Better Auth real-session secrets.
- Access denials remain private and redacted.

**Risks / Assumptions:**

- Local cookie, origin URL, reverse-proxy, or optional social-provider callback requirements may need runtime changes. If that changes deployment architecture, pause and route to `architecture-direction`.

**TDD Evidence (2026-06-18):**

- Red: Added `src/lib/server/auth/us020-better-auth.integration.spec.ts` first and ran `npm run test:integration -- src/lib/server/auth/us020-better-auth.integration.spec.ts`; it failed because `$lib/server/auth/better-auth-server` did not exist.
- Green: Added the server-only Better Auth schema, migration, auth factory/session reader, runtime caller boundary, and remote-driver caller extraction changes; the focused integration spec then passed 1 file / 5 tests.
- Refactor: Prettier formatting only after green.

**Implementation Notes (2026-06-18):**

- Added runtime dependencies `better-auth` and `@better-auth/drizzle-adapter`.
- Added Better Auth Drizzle/Postgres schema and migration `0019_us020_better_auth_identity.sql` for `user`, `session`, `account`, and `verification`.
- Added `src/lib/server/auth/better-auth-server.ts` as a server-only Better Auth factory using the Drizzle adapter, explicit `baseURL`, secret, `/api/auth` base path, email/password enabled for local validation, and generated string IDs.
- Added `src/lib/server/auth/runtime.ts` as the remote-driver caller boundary:
  - fake/local mode still uses the existing fake local extractor, including seeded headers/cookies/local caller mapping;
  - real Better Auth mode uses a populated local or injected Better Auth session reader;
  - real Better Auth mode fails closed when enabled but the session reader/session is unavailable, and does not fall back to fake headers.
- Updated Campaign Record remote drivers for session materials, upload, retry, and vocabulary hints to use the runtime auth boundary instead of importing fake auth directly.
- Verified that a real Better Auth sign-up/session through the local Drizzle/PGlite adapter maps to the existing `personId` caller contract and then participates in Membership and Access decisions.
- Verified unauthenticated denial through the remote handlers does not expose seeded raw-audio references, transcript content, or campaign-log content.
- Release-readiness gap: T008 validates the Better Auth connector path at the server-only Drizzle adapter/runtime boundary. The full local container path still needs the app's `DATABASE_URL`/Postgres bootstrap, Better Auth SvelteKit handler/session population, real worker/material storage, and member/non-member route evidence in `US020-T009`; T008 does not claim complete containerized auth runtime readiness.

**Validation (2026-06-18):**

- Passed: `npm run test:integration -- src/lib/server/auth/us020-better-auth.integration.spec.ts` - 1 file / 5 tests.
- Passed: `npm run test:integration -- src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-upload.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-processing.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/vocabulary-hints.integration.spec.ts` - 4 files / 72 tests.
- Passed: `npm run test:unit -- src/lib/server/runtime-target-config.spec.ts` - 1 file / 9 tests.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries`.
- Passed: `npm run build`.
- Passed: `git diff --check`.
- Failed by expected existing audit gate: `npm audit --audit-level=low --json` still reports 11 findings: 7 low and 4 moderate. Remediation remains owned by planned `US020-T010`.
- Not applicable: component, Playwright, and product-surface checks; T008 adds no UI.

**Implementation Review (2026-06-18):**

- Review target: `US020-T008` implementation diff, validation evidence, auth boundary, lifecycle continuity, and release-readiness gap.
- Review mode: mixed implementation, validation, security/privacy, and lifecycle drift.
- Source intent: US-020 AC5 and AC7; ADR-019 Better Auth identity; ADR-018 local container-first target; ADR-010/ADR-011 hexagonal import boundaries; `US020-T008` task definition.
- Verdict: pass with follow-ups.
- Findings: no blocking findings.
- Traceability:
  - AC5 is advanced: Better Auth execution is explicit through `ENABLE_REAL_BETTER_AUTH`, default fake/local auth is preserved when the gate is absent, secrets are not returned by runtime config, and the local Drizzle connector path is validated without external paid providers.
  - AC7 is advanced: unauthenticated real-auth mode fails closed and denied remote reads do not leak private material identifiers or content in the tested path.
- Missing evidence:
  - Actual local container Better Auth request handling with a real Postgres `DATABASE_URL` connection and SvelteKit handler/session population is not proven in T008; it remains a named `US020-T009B` release-readiness gap.
  - Browser route evidence for member/non-member reads using real-provider-produced materials remains for `US020-T009B`.
- Recommended next step: start `US020-T009 - Prove Local Container Worker Queue And Material-Storage Path`.

**Handoff / Lifecycle Evidence (2026-06-18):**

- Source event: implementation and review of `US020-T008`.
- Docs updated: this task file and [STATE.md](../../STATE.md).
- Current state: `US020-T008` is implemented and reviewed; `US020-T009` is the active Task.
- Validation status: passed focused Better Auth integration, adjacent remote integration regressions, runtime config regression, typecheck, lint, import-boundary checks, build, and `git diff --check`; npm audit still fails with known findings for `US020-T010`.
- Open risk: local real-provider release readiness still requires the narrowed `US020-T009` container worker queue/material-storage path, `US020-T009A` real-provider material production, `US020-T009B` Better Auth member/non-member route evidence, dependency audit remediation, and final US-020 acceptance evidence.
- Runtime cleanup: no dev server, preview server, watcher, compose service, worker process, provider run, or private fixture command was started by T008.
- Commit status: include this handoff in the `US020-T008` implementation commit before starting `US020-T009`.
- Recommended next skill: `workflow-router`, then backend integration focus for `US020-T009`.

### US020-T009 - Prove Local Container Worker Queue And Material-Storage Path

**Implementation Status:** Complete
**Linked User Story:** US-020
**Acceptance Criteria Covered:** AC1, AC3, AC5, AC6, AC8
**Primary Skill / Focus:** Backend integration focus
**Additional Concerns:** worker runtime, private storage, redacted operational records, release-readiness evidence
**Context / Area:** local app/worker/Postgres/private-storage runtime, Session Processing queue/worker, Campaign Record material writers
**Release-readiness Impact:** Proves real path as local runtime foundation
**Evidence Status:** Release-advanced
**Story Evidence:** Advances AC1, AC3, AC5, AC6, and AC8 by proving accepted processing can leave in-process fake execution and use the local worker runtime foundation.
**Release Evidence:** Local app, worker, Postgres queue, and private-storage containers prove worker polling plus draft-material storage against the real database/runtime path without paid provider proof.
**Remaining Release Gap:** Real Voxtral/Mistral material production remains in US020-T009A; Better Auth member/non-member reads remain in US020-T009B; Hetzner and Cloudflare remain deferred cloud-target gates.
**Release-risk Review:** Touches database, queue, worker runtime, and storage; split from provider execution and access reads into US020-T009A and US020-T009B.
**Real-path Evidence:** Local containers run app, worker, Postgres, and private storage; the standalone worker process polls the durable queue through the real database runtime and stores draft material metadata/content through server-only material writers with redacted operational records.
**Fake/local-only Remainder:** Provider execution may use controlled/fake provider output for this runtime proof only; real providers, member-gated reads, and cloud deployment remain unproven here.

**Goal:**
Prove the local container worker runtime can consume durable processing jobs and store Campaign Record draft materials without relying on in-process/PGlite-only execution.

**Scope:**

- Start local Docker/OCI app, worker, Postgres, and private storage with explicit local target configuration.
- Wire or verify the standalone worker container process polls the durable Postgres queue through the real database runtime, not only through in-process/PGlite integration.
- Store draft transcript and draft campaign-log materials through Campaign Record material writers from the worker runtime path.
- Verify operational records include identifiers, statuses, attempts, timestamps, and redacted failure/usage placeholders without private content.
- Record exact target as local container only; do not claim Hetzner or Cloudflare readiness.

**Non-goals:**

- Publishing private fixture content.
- Running uncapped provider calls.
- Proving real Voxtral/Mistral quality or cost.
- Proving Better Auth route/session/browser access.
- Production deployment.
- Recording transcript excerpts or generated campaign-log content in docs.

**Dependencies:**

- US020-T003 through US020-T008.
- Approved fixture handling and cost cap from US020-T001.

**Implementation Notes:**

- Evidence should use identifiers, timestamps, counts, statuses, durations, cost estimates, and validation outcomes, not content.
- This Task may use a controlled provider-output fixture to prove worker/runtime/material storage. It must not claim real-provider processing quality.

**Validation:**

- Local container app/worker/Postgres/private-storage run proving worker queue polling against the real database runtime.
- Focused integration or runtime smoke proving draft transcript and draft campaign-log storage from the worker path.
- Operational record inspection using redacted metadata only.
- `npm run validate` in default fake/no-provider mode after local runtime validation.
- `git diff --check`.

**Definition of Done:**

- Local container worker queue polling and material storage are evidenced without PGlite-only or in-process-only proof.
- Evidence is privacy-safe and does not include transcript or campaign-log content.
- Default validation still passes without real providers.
- Remaining release gaps are explicitly owned by US020-T009A and US020-T009B.

**Risks / Assumptions:**

- Local container process wiring may expose configuration or lifecycle assumptions not visible in PGlite integration.

**Implementation Evidence (2026-06-19):**

- Added a node-postgres Drizzle connector and migration-ledger helper for the local Postgres runtime path in `src/lib/server/db/postgres.ts`; widened the shared Drizzle database type from PGlite-only to the common Drizzle Postgres database type.
- Added server-only material-storage provider wrappers so the queued worker path can store `DraftTranscriptOutcome` and `DraftCampaignLogOutcome` through Campaign Record `DraftTranscriptMaterialWriter` and `DraftCampaignLogMaterialWriter` adapters without moving Campaign Record concepts into Session Processing core.
- Added a bundled Session Processing worker entrypoint at `src/lib/server/modules/session-processing/worker-entry.ts` with `ffmpeg` preflight, sanitized runtime-config logging, required Postgres queue/private-storage/content-redaction assertions, migration application, `runOnce`/polling modes, and a `--smoke-runtime` seed/check mode that reports metadata counts only.
- Added `vite.worker.config.ts` and changed `build:local-container` to build both the SvelteKit Node app and `build-worker/worker-entry.js`; `build-worker/` is ignored as generated output.
- Updated the worker Docker target to copy the bundled worker and SQL migrations, then run `node build-worker/worker-entry.js`; removed the optional Dockerfile frontend directive after Docker stalled resolving it.
- Updated `compose.local.yml` so the local app and worker use `APP_TARGET_MODE=local_real_provider`, `SESSION_PROCESSING_QUEUE_ADAPTER=postgres`, private local storage, and redacted content logging while leaving real provider gates absent.
- Updated Campaign Record upload runtime wiring so `SESSION_PROCESSING_QUEUE_ADAPTER=postgres` composes Drizzle Campaign Record persistence, Drizzle Session Processing status/queue repositories, and `SessionProcessingQueueStartPort`; fake/local remains the default when the queue adapter is not `postgres`.
- Added the direct runtime `pg` dependency and `@types/pg`.

**TDD / Test-First Evidence (2026-06-19):**

- Red: `npx vitest --project integration --run src/lib/server/modules/us020-worker-material-storage.integration.spec.ts` failed because `$lib/server/modules/session-processing/infra/material-storage-providers` did not exist.
- Green: after adding the material-storage provider wrappers, the same focused integration command passed with 1 test.
- Broader validation then exercised the app/worker runtime composition, import boundaries, full integration suite, coverage thresholds, and build.

**Validation Evidence (2026-06-19):**

- Passed: `npx vitest --project integration --run src/lib/server/modules/us020-worker-material-storage.integration.spec.ts`.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries`.
- Passed: `npm run test:integration` with 35 files passed, 2 skipped, 221 tests passed, 2 skipped.
- Passed: `npm run validate`; included typecheck, lint, import-boundaries, skill validation, CDLC validation, unit coverage, integration, and SvelteKit build.
- Passed: `npm run build:local-container`; emitted `build-worker/worker-entry.js`.
- Passed: `npm run worker:local:smoke`; worker bundle reported sanitized fake-local config only.
- Passed: `npm run container:local:config`; compose rendered app/worker/Postgres/private-storage local target with Postgres queue and no real provider gates.
- Passed: local real-Postgres worker runtime smoke using ignored private storage under `test-results/us020-private/private-storage`: first run applied 19 migrations through `0019_us020_better_auth_identity.sql`, claimed one queued job, completed it, stored 1 draft transcript segment and 9 draft campaign-log sections, recorded metadata-only operational evidence, and wrote a 1-byte private raw-audio object. A second run after rebuilding the worker bundle applied 0 migrations and again completed one queued job with metadata-only evidence.
- Passed: Docker base image existence and platform check confirmed `node:24-bookworm-slim` exists for `linux/arm64/v8`; the earlier local stall was Docker Desktop credential-helper resolution on the MacBook Pro M4, not a missing ARM64 image.
- Passed: with a temporary Docker config that bypassed the credential helper, `docker compose -f compose.local.yml build app worker` resolved `node:24-bookworm-slim`, pulled ARM64 layers, ran `npm run build:local-container` inside the build, and exported the app and worker images.
- Passed: with the same temporary Docker config, `docker compose -f compose.local.yml up -d postgres app` started a healthy Postgres container and the app container on the local compose target.
- Passed: `docker compose -f compose.local.yml run --rm worker node build-worker/worker-entry.js --smoke-runtime`; the worker container preflighted `ffmpeg`, logged sanitized config, claimed and completed one queued job, stored 1 draft transcript segment and 9 draft campaign-log sections, recorded 1 queue attempt and 9 metadata-only operational records, wrote a 1-byte private raw-audio object, and reported `contentLoggingDisabled: true`.
- Passed: `git diff --check`.
- Runtime cleanup: `docker compose -f compose.local.yml down` stopped and removed the app/Postgres containers and network. Docker volumes were left intact rather than deleting possible local data. Sensitive smoke artifacts are under ignored `test-results/`.

**Implementation Review (2026-06-19):**

- Review target: `US020-T009` implementation diff and validation evidence.
- Review mode: mixed implementation, validation, and release evidence.
- Verdict: pass.
- Findings: no blocking findings after the app/worker image build and in-container worker smoke passed.
- Traceability:
  - AC1 is advanced by Postgres queue app wiring, standalone worker entrypoint, worker run-once/polling composition, local real-Postgres worker smoke, and in-container worker smoke without paid provider gates.
  - AC3 is advanced by worker-path draft transcript and `campaign_log.v1` material storage through Campaign Record Drizzle writers.
  - AC5 is preserved by explicit local target config and absent real-provider gates in default/local smoke validation.
  - AC6 is advanced by queue attempts, processing status operational records, and metadata-only smoke evidence.
  - AC8 is preserved by recording this as local-only runtime foundation evidence and not claiming Hetzner or Cloudflare readiness.
- Missing evidence: none for `US020-T009`; real Voxtral/Mistral material production remains intentionally owned by `US020-T009A`, and Better Auth member/non-member reads remain intentionally owned by `US020-T009B`.
- Risk / assumption: the local Docker Desktop credential helper can stall base-image metadata resolution on this MacBook Pro M4; using a temporary Docker config bypassed the helper and proved the ARM64 image/build path. If the stall recurs for normal developer commands, fix the workstation Docker credential configuration separately.
- Recommended next step: commit the `US020-T009` implementation and lifecycle updates, then start `US020-T009A - Prove Real-Provider Processing Stores Draft Materials Locally`.

**Handoff / Lifecycle Evidence (2026-06-19):**

- Source event: implementation, validation, and review of `US020-T009`.
- Docs updated: this task file and [STATE.md](../../STATE.md).
- Current state: `US020-T009` is implemented, reviewed, and complete for the local container worker queue/material-storage path. It proves app/worker/Postgres/private-storage local container runtime with Postgres queue polling, Campaign Record draft material storage, and metadata-only operational records, without paid provider execution.
- Validation status: passed focused integration, full integration, default `npm run validate`, local-container app/worker bundle build, local worker smoke, compose config, local real-Postgres worker runtime smoke, Docker app/worker image build, in-container worker smoke, and `git diff --check`.
- Open risk: normal Docker Desktop credential-helper resolution stalled on this workstation, but a temporary Docker config proved the `node:24-bookworm-slim` ARM64 image and compose build/run path. This is a local Docker configuration issue, not a missing image or application release blocker.
- Runtime cleanup: no dev server, preview server, watcher, worker poller, or compose container remains running; Docker volumes and ignored local smoke artifacts remain.
- Commit status: implementation changes are included in the `US020-T009A` task commit before starting `US020-T009B`.
- Recommended next skill: `workflow-router`, then backend integration focus for `US020-T009A`.

### US020-T009A - Prove Real-Provider Processing Stores Draft Materials Locally

**Implementation Status:** Complete
**Linked User Story:** US-020
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5, AC6, AC8
**Primary Skill / Focus:** Backend integration focus
**Additional Concerns:** real provider gates, privacy, cost cap, fixture handling, redacted operational records
**Context / Area:** local real-provider worker, `ffmpeg`, Voxtral, Mistral Small 4, Session Processing providers, Campaign Record material storage
**Release-readiness Impact:** Proves real path
**Evidence Status:** Release-advanced
**Story Evidence:** Advances AC1 through AC6 and AC8 by proving real provider output becomes reviewable draft materials in the local container target.
**Release Evidence:** Approved bounded fixture/sample runs through local worker, `ffmpeg` chunking/remuxing where needed, Voxtral transcription/diarization, transcript reconstruction, Mistral Small 4 `campaign_log.v1` generation, draft material storage, and redacted usage/cost records.
**Remaining Release Gap:** Better Auth member/non-member reads for real-provider-produced materials remain in US020-T009B; full-recording quality remains blocked unless explicitly run inside the approved envelope.
**Release-risk Review:** Touches provider, chunking, worker runtime, storage, cost, and privacy; split from container queue foundation and access-control reads to keep the proof bounded.
**Real-path Evidence:** Environment-gated and cost-capped local real-provider run stores draft transcript and structured campaign-log materials and records provider/model/minutes/tokens/cost/correlation/status metadata without content.
**Fake/local-only Remainder:** Member-gated route/browser reads, full-recording quality if not run, Hetzner, and Cloudflare remain unproven.

**Goal:**
Prove real Voxtral/Mistral processing can produce stored Campaign Record draft materials in the local container target.

**Scope:**

- Use only the approved fixture/sample set from US020-T001.
- Before expanding beyond the scoped pre-authorization envelope in [REAL_PROVIDER_VALIDATION_CONTRACT.md](REAL_PROVIDER_VALIDATION_CONTRACT.md), ask again.
- Process the accepted recording/sample through local worker, `ffmpeg` chunking/remuxing where required, Voxtral transcription/diarization, transcript reconstruction, Mistral Small 4 campaign-log generation, and Campaign Record draft material storage.
- Verify generated campaign log has all accepted MVP sections and appropriate uncertainties/low-confidence notes where evidence is weak.
- Verify operational records include provider/model/processed minutes/tokens/cost/retry/status/failure/correlation/timestamp metadata without private content.

**Non-goals:**

- Publishing private fixture content.
- Running uncapped provider calls.
- Verifying member/non-member browser or route reads.
- Production deployment.
- Recording transcript excerpts or generated campaign-log content in docs.

**Dependencies:**

- US020-T009.
- Approved fixture handling and cost cap from US020-T001.

**Implementation Notes:**

- Evidence should use identifiers, timestamps, counts, statuses, durations, cost estimates, and validation outcomes, not content.
- If the full real session is too costly or sensitive, use the approved excerpt/sample strategy and explicitly record what remains unproven.

**Validation:**

- Gated real-provider acceptance run with environment flags and cost caps.
- Operational record inspection using redacted metadata only.
- `npm run validate` in default fake/no-provider mode after real-provider validation.
- `git diff --check`.

**Definition of Done:**

- Real provider output is stored as draft transcript and `campaign_log.v1` materials in the local target.
- Evidence is privacy-safe and cost-capped.
- Default validation still passes without real providers.
- Remaining access-control and browser/route proof is owned by US020-T009B.

**Risks / Assumptions:**

- Real provider quality may be insufficient. If so, record failure against benchmark thresholds and keep M001 release readiness blocked.

**Implementation Evidence (2026-06-19):**

- Added `src/lib/server/modules/session-processing/worker-runtime.ts` so the local container worker composition is importable and shared by tests plus the CLI entrypoint.
- Added `src/lib/server/modules/session-processing/infra/campaign-record-transcript-reader.ts`, a server-only adapter that reads Campaign Record draft transcript segments from Drizzle/Postgres and supplies the real Mistral Small campaign-log provider with ordered transcript input after real Voxtral storage.
- Updated `src/lib/server/modules/session-processing/worker-entry.ts` with `--real-fixture-runtime`, which requires real fixture, Voxtral, Mistral summary, Postgres queue, private storage, and redaction gates; copies the approved bounded fixture into private storage; enqueues one processing job; runs the worker once; and prints only metadata counts.
- Added `src/lib/server/modules/us020-worker-real-provider-wiring.integration.spec.ts` to prove real summary generation wiring composes with a Campaign Record transcript reader without calling providers.
- Verified current official Mistral pricing before execution: Voxtral Mini Transcribe 2 at USD 0.003 per audio minute and Mistral Small 4 at USD 0.1 input / USD 0.3 output per million tokens. The bounded 120-second excerpt stays below the accepted EUR 2 preflight cap.

**TDD / Test-First Evidence (2026-06-19):**

- Red: `npx vitest --project integration --run src/lib/server/modules/us020-worker-real-provider-wiring.integration.spec.ts` failed because `$lib/server/modules/session-processing/worker-runtime` did not exist.
- Green: after adding the shared worker runtime factory and Campaign Record transcript reader, the same focused integration command passed with 1 test.
- Broader focused validation: `npx vitest --project integration --run src/lib/server/modules/us020-worker-real-provider-wiring.integration.spec.ts src/lib/server/modules/us020-worker-material-storage.integration.spec.ts` passed with 2 tests.

**Real-Provider Runtime Evidence (2026-06-19):**

- Fixture: `us020-real-excerpt-001`, approved bounded excerpt, 120 seconds, AAC audio, 16 kHz mono, 741,440 bytes, under ignored local private storage.
- Command shape: rebuilt app/worker images with a temporary Docker config for the MacBook Pro M4 Docker credential-helper workaround, started local Compose Postgres/app, then ran the worker container with explicit real fixture, Voxtral, Mistral summary, cost-cap, private-storage, Postgres-queue, and redaction gates using `node build-worker/worker-entry.js --real-fixture-runtime`.
- Result: worker container completed one queued real-provider fixture job through `ffmpeg`, Voxtral transcription, Campaign Record draft transcript storage, Mistral Small 4 campaign-log generation, and Campaign Record draft campaign-log storage.
- Stored material metadata: 48 draft transcript segments and 9 draft campaign-log sections.
- Provider/runtime metadata: 1 audio chunk, 1 completed audio chunk attempt, 1 completed campaign-log attempt, 1 queue attempt, 3 processing operational records, transcription provider `mistral_voxtral`, summary provider `mistral`, summary model `mistral-small-2603`, content logging disabled, local-container target.
- Usage/cost metadata inspected from local Postgres: 119,000 processed audio milliseconds, transcription estimated cost minor units recorded as 1, summary input tokens 2,538, summary output tokens 2,194, summary estimated cost minor units recorded as 1, and provider correlation id presence recorded for both provider steps.
- Campaign-log schema metadata: `campaign_log.v1`, draft/non-official state, 9 accepted MVP sections present, 1 uncertainty recorded. Section item counts were `recap: 0`, `key_events: 3`, `npcs_encountered: 0`, `locations_visited: 1`, `quest_updates: 0`, `loot_rewards: 0`, `character_moments: 0`, `unresolved_questions: 2`, and `next_session_hooks: 2`; empty sections are acceptable for this bounded excerpt and remain reviewable draft material.
- Evidence safety: no raw audio, transcript text, generated campaign-log content, prompts, provider payloads, private URLs, storage keys, secrets, or full provider correlation ids were committed or included in task evidence.

**Validation Evidence (2026-06-19):**

- Passed: `npx vitest --project integration --run src/lib/server/modules/us020-worker-real-provider-wiring.integration.spec.ts`.
- Passed: `npx vitest --project integration --run src/lib/server/modules/us020-worker-real-provider-wiring.integration.spec.ts src/lib/server/modules/us020-worker-material-storage.integration.spec.ts`.
- Passed: gated local container real-provider run with explicit provider/fixture/cost/redaction gates and bounded private fixture.
- Passed: content-safe local Postgres metadata inspection for provider usage/cost/correlation, draft material counts, section counts, and schema/draft state.
- Passed: `npm run validate`; included typecheck, lint, import boundaries, skill validation, CDLC validation, unit coverage, full integration suite, and SvelteKit build.
- Passed: `npm run build:local-container`; emitted the worker bundle after the real-provider runtime changes.
- Passed: `git diff --check`.
- Runtime cleanup: no dev server, preview server, watcher, worker poller, or compose container remains running. Docker volumes and ignored local private fixture/runtime artifacts remain for immediate `US020-T009B` access-read validation.

**Implementation Review (2026-06-19):**

- Review target: `US020-T009A` implementation diff, provider-runtime evidence, and validation evidence.
- Review mode: mixed implementation, validation, and release evidence.
- Verdict: pass with remaining release gaps.
- Findings: no blocking findings for `US020-T009A`.
- Traceability:
  - AC1 is advanced by the local container worker processing one accepted bounded fixture job through the real provider path.
  - AC2 is advanced by `ffmpeg`/chunking runtime metadata with a completed real audio chunk attempt and globally stored transcript segments; this bounded excerpt does not claim full-recording chunk quality.
  - AC3 is advanced by real-provider-produced draft transcript and `campaign_log.v1` draft campaign-log materials stored through Campaign Record writers.
  - AC4 is advanced by `campaign_log.v1` schema validation and all 9 accepted MVP sections being present as reviewable draft sections.
  - AC5 is preserved by explicit real provider gates, secret presence not appearing in sanitized config, and default validation passing without provider gates.
  - AC6 is advanced by provider/model, processed audio duration, token, estimated cost, status, attempt, and correlation-id-presence metadata without private content.
  - AC8 is preserved by recording the target as local container only and not claiming Hetzner or Cloudflare readiness.
- Missing evidence: invited-member and denied-caller reads against the real-provider-produced materials remain intentionally owned by `US020-T009B`; full-recording quality remains unproven because this run used the approved bounded excerpt.
- Recommended next step: commit the `US020-T009A` implementation and lifecycle updates, then start `US020-T009B - Verify Better Auth Member-Gated Reads For Real-Provider Materials`.

**Handoff / Lifecycle Evidence (2026-06-19):**

- Source event: implementation, validation, and review of `US020-T009A`.
- Docs updated: this task file and [STATE.md](../../STATE.md).
- Current state: `US020-T009A` is implemented, reviewed, and complete for bounded local-container real-provider material production. It proves Voxtral and Mistral Small 4 output can be stored as Campaign Record draft transcript and structured campaign-log materials with redacted usage/cost metadata.
- Validation status: passed focused integration, gated real-provider local-container runtime, provider metadata inspection, default `npm run validate`, `npm run build:local-container`, and `git diff --check`.
- Open risk: full-recording quality remains unproven and should stay a release-readiness gap unless explicitly run inside a later approved envelope. Member/non-member application reads remain for `US020-T009B`.
- Runtime cleanup: no dev server, preview server, watcher, worker poller, or compose container remains running; Docker volumes and ignored local private artifacts remain for the next access-read gate.
- Commit status: implementation changes are uncommitted.
- Recommended next skill: `workflow-router`, then backend/SvelteKit integration focus for `US020-T009B`.

### US020-T009B - Verify Better Auth Member-Gated Reads For Real-Provider Materials

**Implementation Status:** Done
**Linked User Story:** US-020
**Acceptance Criteria Covered:** AC3, AC5, AC7, AC8
**Primary Skill / Focus:** Backend/SvelteKit integration focus
**Additional Concerns:** Better Auth, access control, route/browser validation, privacy, release-readiness evidence
**Context / Area:** Better Auth-aware SvelteKit routes/remotes, Campaign Record member reads, real-provider-produced materials
**Release-readiness Impact:** Proves real path
**Evidence Status:** Release-proven
**Story Evidence:** Proves invited table members can open reviewable draft materials and denied callers cannot access private materials.
**Release Evidence:** Better Auth-aware local route or browser checks read real-provider-produced draft transcript and campaign-log metadata/content for an invited member while unauthenticated and non-member navigation, direct links, and listing paths remain denied or absent.
**Remaining Release Gap:** None for local member-gated read access if this Task passes; Hetzner and Cloudflare remain deferred cloud-target gates.
**Release-risk Review:** Touches auth, browser/access-control, privacy, and stored materials; split from provider execution to avoid hiding access proof inside provider validation.
**Real-path Evidence:** Local Better Auth session handling reaches the existing Campaign Record/Membership and Access caller contract for real-provider-produced materials, with denied reads proven through route or browser evidence and no content leakage in output.
**Fake/local-only Remainder:** Cloud deployment and production operations remain unproven.

**Goal:**
Prove real-provider-produced materials remain available only through member-gated local application reads.

**Scope:**

- Use the material output from US020-T009A.
- Verify an invited member can open the session and see reviewable draft transcript and campaign-log materials.
- Verify non-member and unauthenticated access remains denied through navigation, direct links, and listing paths.
- Preserve privacy-safe evidence: no transcript excerpts, generated campaign-log content, private URLs, provider payloads, or secrets in committed docs or logs.

**Non-goals:**

- Re-running provider processing unless needed to create missing material evidence.
- Choosing or proving Hetzner or Cloudflare deployment.
- Publishing private fixture content.

**Dependencies:**

- US020-T009A.
- US020-T008.

**Implementation Notes:**

- Prefer route-level checks when browser automation would expose private content in screenshots or traces.
- Browser evidence, if used, must be metadata-safe and avoid committed screenshots containing private transcript or campaign-log text.

**Validation:**

- Focused browser or route E2E validation for invited-member access and non-member/unauthenticated denial using real-provider-produced materials, with no content leakage in test output.
- Redaction scan for test output and docs touched by the Task.
- `npm run validate` in default fake/no-provider mode.
- `git diff --check`.

**Definition of Done:**

- Invited-member read path and denied direct/listing paths are evidenced against real-provider-produced materials.
- Evidence is privacy-safe.
- Default validation still passes without real providers.

**Risks / Assumptions:**

- Browser tooling may need content-safe assertions rather than screenshots for private material views.

**TDD Evidence (2026-06-19):**

- Red: Added `src/lib/server/auth/us020-better-auth-route.integration.spec.ts` first and ran `npm run test:integration -- src/lib/server/auth/us020-better-auth-route.integration.spec.ts`; it failed because `./sveltekit-runtime` did not exist.
- Green: Added server-only Better Auth application/runtime wiring, SvelteKit `hooks.server.ts` local population, `/api/auth/[...path]` route handling, app-container migration availability, and compose Better Auth pass-through gates; the focused integration spec then passed 1 file / 1 test.
- Refactor: Replaced a throwaway type helper with `BetterAuthSvelteKitRuntime`, then reran the focused integration spec successfully.

**Implementation Notes (2026-06-19):**

- Added `src/lib/server/auth/application-runtime.ts` to create the explicit real Better Auth app runtime only when `ENABLE_REAL_BETTER_AUTH=true` and the runtime config accepts `local_real_provider` plus `drizzle_postgres`.
- Added `src/lib/server/auth/sveltekit-runtime.ts` as the SvelteKit boundary for populating `locals.authenticatedPersonId` and delegating `/api/auth` requests. Failures clear local caller state or return a generic auth-unavailable response rather than falling back to fake headers.
- Added `src/hooks.server.ts` so Better Auth sessions populate the existing `personId` caller contract before remote functions run.
- Added `src/routes/api/auth/[...path]/+server.ts` for the local Better Auth HTTP route used by sign-up/session cookies in the local container target.
- Updated `compose.local.yml` to pass Better Auth gate variables with real auth disabled by default, and to let the app container apply migrations from `/app/migrations`.
- Updated `Dockerfile` so the app image includes database migrations, matching the worker image's existing migration copy.
- The default fake/local path remains unchanged unless `ENABLE_REAL_BETTER_AUTH=true` is explicitly set.

**Validation (2026-06-19):**

- Passed: `npm run test:integration -- src/lib/server/auth/us020-better-auth-route.integration.spec.ts` - 1 file / 1 test.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: `npm run check:boundaries`.
- Passed: `npm run test:integration -- src/lib/server/auth/us020-better-auth-route.integration.spec.ts src/lib/server/auth/us020-better-auth.integration.spec.ts src/lib/modules/campaign-record/adapters/drivers/remote/session-materials.integration.spec.ts` - 3 files / 51 tests.
- Passed: metadata-only preserved-volume query confirmed `campaign-m001/session-us020-real-provider-excerpt` has 1 draft transcript, 48 transcript segments, 1 draft campaign log, and 9 campaign-log sections.
- Passed: `npm run build:local-container`.
- Passed: app image build with temporary empty `DOCKER_CONFIG` workaround for the known Docker Desktop credential-helper stall; the app image includes the Better Auth route and copied migrations.
- Passed: `npm run container:local:config`; real Better Auth is disabled by default in compose and requires explicit environment variables.
- Passed: local container route/browser smoke against preserved real-provider materials: `local-container-app` with `authProvider=better_auth` showed the fixture session link and draft transcript/campaign-log headings for an invited member, concealed direct and listing paths from a non-member, concealed direct and listing paths from an unauthenticated caller, captured no screenshots, and printed no private material content.
- Passed: app-log redaction scan found no transcript text, campaign-log content, raw-audio storage keys, Better Auth secret, Mistral secret, private raw-audio path, or provider/private-material patterns from the route smoke.
- Passed: temporary Better Auth users and the validation membership row created by the route smoke were removed from the local Postgres volume after validation.
- Passed: `npm run validate`.
- Passed: `npm run validate:browser`.
- Passed: `git diff --check`.
- Runtime cleanup: `docker compose -f compose.local.yml down` completed; no app, Postgres, worker, dev server, preview server, watcher, or provider process remains running.
- Not run: `npm audit --audit-level=low --json`; dependency audit remediation remains owned by `US020-T010`.

**Implementation Review (2026-06-19):**

- Review target: `US020-T009B` implementation diff, validation evidence, local container route smoke, redaction posture, lifecycle continuity, and release-readiness gap.
- Review mode: mixed implementation, validation, product-surface/access path, and release evidence.
- Source intent: US-020 AC3, AC5, AC7, and AC8; ADR-018 local container-first real-provider path; ADR-019 Better Auth identity; `US020-T009B` task definition; and the US-020 real-provider validation contract.
- Verdict: pass.
- Findings: no blocking findings.
- Traceability:
  - AC3 is advanced: an invited member opened the local container app with Better Auth and saw the real-provider-produced draft transcript and `campaign_log.v1` draft campaign-log materials through the existing workspace route.
  - AC5 is advanced: Better Auth route execution remains explicit behind `ENABLE_REAL_BETTER_AUTH`, while default compose/config and default validation stay fake/local and no-provider.
  - AC7 is advanced: non-member and unauthenticated direct route and listing route checks concealed the real-provider-produced materials without committed screenshots or content-bearing logs.
  - AC8 is preserved: evidence names only the local container target and does not claim Hetzner or Cloudflare readiness.
- Missing evidence: none for local member-gated read access. Dependency audit posture remains intentionally owned by `US020-T010`; final US-020 acceptance mapping remains owned by `US020-T011`.
- Risks / assumptions:
  - Full-recording quality remains unproven because T009A used the approved bounded excerpt; this remains visible for final evidence.
  - The Docker Desktop credential-helper stall is a local workstation issue; the temporary `DOCKER_CONFIG` workaround remains the proven path for image builds on this MacBook Pro M4.
- Recommended next step: start `US020-T010 - Remediate Npm Audit Findings Without Breaking The App`.

**Handoff / Lifecycle Evidence (2026-06-19):**

- Source event: implementation and review of `US020-T009B`.
- Docs updated: this task file, M001 task index, US-020 story status, and [STATE.md](../../STATE.md).
- Current state: `US020-T009B` is implemented and reviewed; `US020-T010` is the active Task.
- Validation status: passed focused TDD integration, adjacent auth/material remote integration, typecheck, lint, import-boundary checks, metadata-only real-material query, local container app Better Auth route/browser smoke, redaction scan, container config/build, full `npm run validate`, full `npm run validate:browser`, and `git diff --check`.
- Open risk: local real-provider release readiness still requires dependency audit remediation or residual-risk record in `US020-T010`, and final AC/security/release-readiness evidence in `US020-T011`. Full-recording quality remains unproven unless explicitly run inside a later approved envelope.
- Runtime cleanup: no local app/Postgres/worker compose service, dev server, preview server, watcher, provider process, auth test user, or temporary validation membership remains running or persisted. Docker volumes and ignored local private fixture/runtime artifacts remain for continuity.
- Commit status: satisfied by commit `a82745d` before `US020-T010` changes started.
- Recommended next skill: `workflow-router`, then dependency/security maintenance for `US020-T010`.

### US020-T010 - Remediate Npm Audit Findings Without Breaking The App

**Implementation Status:** Done
**Linked User Story:** US-020
**Acceptance Criteria Covered:** AC5, AC8
**Primary Skill / Focus:** Dependency/security maintenance
**Additional Concerns:** npm audit, dependency upgrades, lockfile hygiene, SvelteKit Node adapter, Drizzle Kit, browser validation, container runtime validation
**Context / Area:** `package.json`, `package-lock.json`, SvelteKit Node adapter dependency, Drizzle Kit, validation docs
**Release-readiness Impact:** Reduces known dependency security risk before final US-020 readiness evidence.
**Evidence Status:** Release-advanced
**Story Evidence:** Supports AC5 and AC8 by making dependency risk visible before local release-readiness evidence is accepted.
**Release Evidence:** Dependency audit posture is triaged and remediated where safe without breaking default validation or the local container runtime.
**Remaining Release Gap:** Any residual dependency risk must be documented with severity, rationale, and next review trigger before US020-T011 can accept US-020 evidence.
**Release-risk Review:** Touches dependency security and broad validation surfaces but does not prove provider, auth, queue, storage, or access behavior.
**Real-path Evidence:** Dependency audit posture is triaged and remediated where safe without breaking local/default validation or local container runtime.
**Fake/local-only Remainder:** This Task does not prove provider behavior or real-session processing.

**Goal:**
Remediate current `npm audit` findings when the fix is compatible with the app and local runtime; record justified residual findings when remediation would require unsafe downgrades, breaking changes, or upstream fixes.

**Scope:**

- Run and record `npm audit --audit-level=low --json` as the baseline.
- Triage findings by direct/transitive dependency, advisory, severity, fix availability, and runtime impact.
- Prefer non-breaking dependency updates and lockfile refreshes.
- Avoid `npm audit fix --force` or major downgrades unless review explicitly accepts the compatibility risk.
- Validate SvelteKit, the Node adapter, Drizzle Kit, and shadcn/bits-ui compatibility after any dependency change.
- Record residual risk when an audit finding cannot be remediated without breaking the app or accepted runtime direction.

**Non-goals:**

- Changing application architecture or providers.
- Downgrading core framework packages purely to satisfy npm's suggested fix when that would break the current app.
- Claiming production security sign-off beyond the audited npm dependency posture.

**Dependencies:**

- US020-T003 local Node adapter and container runtime dependencies.

**Implementation Notes:**

- The post-US020-T003 baseline audit reported 14 findings before the Cloudflare/Wrangler cleanup. After removing current Cloudflare plumbing, `npm uninstall` reported 10 findings: 6 low and 4 moderate.
- Remaining reported areas should be re-baselined by this Task with `npm audit --audit-level=low --json`.
- If npm suggests a downgrade or unrelated semver-major package change, treat that as a finding to triage, not an automatic fix.

**Validation:**

- `npm audit --audit-level=low --json`.
- Focused package-manager validation after changes.
- `npm run validate`.
- `npm run validate:browser` if SvelteKit, shadcn/bits-ui, browser, or Playwright-relevant dependencies change.
- `npm run build:local-container` and container config/build smoke if adapter, Node runtime, or container-affecting dependencies change.
- `git diff --check`.

**Definition of Done:**

- Audit findings are remediated where non-breaking fixes are available.
- Any remaining findings are documented with severity, package/advisory, why the safe fix is not currently acceptable, and the next review trigger.
- Default validation and local container validation still pass.
- No app downgrade or framework breakage is introduced only to satisfy an audit suggestion.

**Risks / Assumptions:**

- Some findings may require upstream package updates or npm audit database corrections. Do not destabilize the app for a forced fix without review.

**TDD Evidence (2026-06-19):**

- Not applicable: this Task changed dependency metadata and lockfile resolution only. It did not add or change application behavior, domain/application logic, provider adapters, runtime policies, Svelte components, schemas, or migrations.

**Implementation Evidence (2026-06-19):**

- Baseline `npm audit --audit-level=low --json` exited with findings as expected: 11 total findings, 7 low and 4 moderate, with 0 high and 0 critical.
- Baseline finding clusters:
  - SvelteKit/cookie path: `@sveltejs/kit`, `@sveltejs/adapter-node`, `better-auth`, `bits-ui`, `runed`, `svelte-toolbelt`, and `cookie` were reported through `cookie <0.7.0`.
  - `tsx` path: nested `esbuild@0.28.0` was reported for the low Windows dev-server arbitrary-file-read advisory.
  - Drizzle Kit path: `drizzle-kit@0.31.10` still includes `@esbuild-kit/esm-loader@2.6.5`, `@esbuild-kit/core-utils@3.3.2`, and nested `esbuild@0.18.20`, producing the remaining moderate esbuild dev-server advisory.
- Updated `package.json` and `package-lock.json` only:
  - raised the direct SvelteKit range to the already validated `^2.63.0` line;
  - added a narrow npm override so SvelteKit resolves `cookie@0.7.2`;
  - added a narrow npm override so `tsx` resolves `esbuild@0.28.1`.
- Explored but rejected unsafe or invalid remediations:
  - `@sveltejs/kit@2.66.0` and `@sveltejs/adapter-node@5.5.5` were attempted first, but `npm run validate:browser` failed because the Playwright web server could not start the built Node adapter app; Node exited 13 after an unsettled top-level await in the built server. The direct bump was reverted to the previously working SvelteKit 2.63 / adapter 5.5 path.
  - An npm override forcing `@esbuild-kit/core-utils` to `esbuild@0.25.12` was attempted but npm marked the tree invalid because it crosses `@esbuild-kit/core-utils`' declared `~0.18.20` dependency range. The invalid override was removed.
  - `npm audit fix --force` was not run. npm's only remaining offered fix is a semver-major downgrade to `drizzle-kit@0.18.1`, which would move away from the accepted current Drizzle Kit baseline and Better Auth peer expectation.
- Final package tree:
  - `@sveltejs/kit@2.63.0` with `cookie@0.7.2` overridden.
  - `@sveltejs/adapter-node@5.5.4`.
  - `tsx@4.22.4` with `esbuild@0.28.1`.
  - `drizzle-kit@0.31.10` remains, with residual `@esbuild-kit/esm-loader` / `@esbuild-kit/core-utils` / `esbuild@0.18.20` findings.
- Final `npm audit --audit-level=low --json` exits with 4 moderate residual findings, 0 low, 0 high, and 0 critical. The residual findings are `drizzle-kit`, `@esbuild-kit/esm-loader`, `@esbuild-kit/core-utils`, and nested `esbuild`.
- `npm run db:generate` successfully exercised Drizzle Kit after the dependency changes. Because the repo does not commit Drizzle Kit snapshot metadata, it generated a new full migration and `meta/` artifacts; those generated artifacts were removed and are not part of T010.

**Residual Risk Record (2026-06-19):**

- Residual finding: `esbuild` advisory `GHSA-67mh-4wv8-2f99`, moderate severity, through `@esbuild-kit/core-utils@3.3.2` and nested `esbuild@0.18.20`.
- Affected audit chain: `drizzle-kit@0.31.10` -> `@esbuild-kit/esm-loader@2.6.5` -> `@esbuild-kit/core-utils@3.3.2` -> `esbuild@0.18.20`.
- Why not remediated now: latest stable `drizzle-kit@0.31.10` still carries the deprecated `@esbuild-kit` loader chain, npm's offered fix is a semver-major downgrade to `drizzle-kit@0.18.1`, and a direct esbuild override across `@esbuild-kit/core-utils`' declared range produced an invalid npm tree.
- Runtime impact assessment: the residual package is a build/migration tool chain dependency and the underlying advisory concerns esbuild development-server exposure. The app does not run an esbuild dev server as part of the accepted local real-provider runtime. The finding still appears in npm audit and container `npm ci` output because `drizzle-kit` is present in the lock graph and also satisfies Better Auth's optional peer expectation.
- Next review trigger: revisit before final US-020 acceptance in `US020-T011`, whenever Drizzle Kit publishes a stable replacement that removes the `@esbuild-kit` chain, or before claiming production security sign-off beyond local release-readiness.

**Validation (2026-06-19):**

- Passed: `npm ls @sveltejs/kit @sveltejs/adapter-node cookie drizzle-kit esbuild tsx @esbuild-kit/core-utils @esbuild-kit/esm-loader bits-ui runed svelte-toolbelt --depth=6`; final tree is valid and shows `cookie@0.7.2` plus `tsx`/Vite `esbuild@0.28.1`.
- Passed with expected residual findings: `npm audit --audit-level=low --json`; 4 moderate, 0 low, 0 high, 0 critical.
- Passed with expected residual findings: `npm audit --omit=dev --audit-level=low --json`; same 4 moderate findings.
- Passed with expected residual findings: `npm audit --omit=dev --omit=peer --audit-level=low --json`; same 4 moderate findings.
- Passed: focused Better Auth integration after package changes: `npm run test:integration -- src/lib/server/auth/us020-better-auth-route.integration.spec.ts src/lib/server/auth/us020-better-auth.integration.spec.ts` - 2 files / 6 tests.
- Passed: `npm run db:generate`; generated Drizzle artifacts were removed because T010 has no schema change.
- Passed: final `npm run validate` - typecheck, lint, import boundaries, skill validation, CDLC validation, unit coverage, integration tests, and production build.
- Passed: final `npm run validate:browser` - component tests 5 files / 87 tests, Playwright E2E 31 tests.
- Failed during remediation exploration, then reverted: `npm run validate:browser` with `@sveltejs/kit@2.66.0` / `@sveltejs/adapter-node@5.5.5`; Playwright web server exited 13 with an unsettled top-level await in the built Node adapter server.
- Passed: `npm run build:local-container`.
- Passed: `npm run container:local:config`; real Better Auth remains disabled by default in compose and explicit gates remain visible.
- Failed during Docker workaround exploration, then retried safely: an empty temporary `DOCKER_CONFIG` hid the Compose CLI plugin and `docker compose` failed before build startup.
- Interrupted safely: normal `npm run container:local:build` stalled at Docker metadata resolution for `node:24-bookworm-slim`, matching the known Docker Desktop credential-helper issue.
- Passed: `npm run container:local:build` with a temporary Docker config that symlinked Compose/Buildx CLI plugins and Docker contexts while omitting `credsStore`; app and worker images built, `npm ci` ran in production and full dependency stages, and the worker image installed `ffmpeg`.
- Passed: `git diff --check`.
- Runtime cleanup: no dev server, preview server, watcher, compose service, provider process, or generated Drizzle migration artifact remains running or staged. The temporary Docker config was removed by shell trap.

**Implementation Review (2026-06-19):**

- Review target: `US020-T010` dependency audit remediation diff and validation evidence.
- Review mode: mixed implementation, validation, and release evidence.
- Source intent: US-020 AC5 and AC8; T010 Definition of Done; ADR-018 local container-first release path; ADR-019 Better Auth; and the US-020 task breakdown.
- Verdict: pass.
- Findings: no blocking findings.
- Traceability:
  - Audit findings are reduced from 11 to 4 by safe lockfile/package metadata changes.
  - Remaining findings are documented with severity, package chain, rationale, runtime impact, and next review trigger.
  - SvelteKit/Node adapter compatibility is preserved by reverting the failed 2.66 attempt and validating the final 2.63/5.5 path.
  - Default validation, browser validation, package-manager checks, and local container build/config checks pass.
  - T010 does not claim provider behavior, real-session processing, auth access, queue, storage, or final release readiness.
- Missing evidence: none for T010. Final US-020 AC/security/release-readiness mapping remains `US020-T011`.
- Risks / assumptions:
  - The 4 moderate Drizzle Kit audit findings remain and must be explicitly accepted or block final evidence in `US020-T011`.
  - Future SvelteKit updates should not move to 2.66.0 without investigating the Node adapter top-level-await web-server failure observed during T010.
- Recommended next step: start `US020-T011 - Add US-020 Acceptance, Security, And Release-Readiness Evidence`.

**Handoff / Lifecycle Evidence (2026-06-19):**

- Source event: implementation and review of `US020-T010`.
- Docs updated: this task file, M001 task index, US-020 story status, and [STATE.md](../../STATE.md).
- Current state: `US020-T010` is implemented and reviewed; `US020-T011` is the active Task.
- Validation status: passed package tree validation, final audit with documented residual findings, focused auth integration, Drizzle Kit execution check, full default validation, browser validation, local-container build/config, compose image build with credential-helper bypass, and `git diff --check`.
- Open risk: final US-020 evidence must explicitly accept or block on the 4 moderate residual Drizzle Kit audit findings; full-recording quality remains unproven unless explicitly run inside a later approved envelope.
- Runtime cleanup: no app/Postgres/worker compose service, dev server, preview server, watcher, provider process, generated Drizzle migration artifact, or temporary Docker config remains running or staged.
- Commit status: satisfied by the `US020-T010` audit remediation commit before `US020-T011` changes start.
- Recommended next skill: `workflow-router`, then validation/security evidence for `US020-T011`.

### US020-T011 - Add US-020 Acceptance, Security, And Release-Readiness Evidence

**Implementation Status:** Done
**Linked User Story:** US-020
**Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5, AC6, AC7, AC8
**Primary Skill / Focus:** Validation and security evidence
**Additional Concerns:** final acceptance, no-real-provider default validation, redaction, import boundaries, review, handoff, lifecycle state
**Context / Area:** `docs/work/M001-US-020/TASKS.md`, `docs/STATE.md`, `docs/product/milestones/M001/**`, validation commands
**Release-readiness Impact:** Summarizes evidence
**Evidence Status:** Release-proven
**Story Evidence:** Maps US-020 AC1-AC8 to the evidence recorded by US020-T001 through US020-T011.
**Release Evidence:** Summarizes earlier local real-provider runtime, provider, material-storage, Better Auth access, audit, default-validation, and redaction evidence; records blocker instead if any required proof fails.
**Remaining Release Gap:** None for the accepted local Docker/OCI bounded-fixture real-provider release-readiness path; full-recording quality remains a follow-up risk, and Hetzner/Cloudflare remain later gates.
**Release-risk Review:** Final evidence task aggregates existing proof only and must not introduce first proof of provider, auth, queue, storage, runtime, or access behavior.
**Real-path Evidence:** Final US-020 evidence summarizes the local real-provider validation outcome and remaining cloud deferrals.
**Fake/local-only Remainder:** None for the accepted local Docker/OCI bounded-fixture real-provider release-readiness path; Hetzner/Cloudflare remain later gates.

**Goal:**
Collect final US-020 acceptance evidence, run required default validation, complete review/handoff, and update lifecycle state.

**Scope:**

- Record AC-by-AC evidence from US020-T001 through US020-T010.
- Run default validation without real providers.
- Run focused real-provider validation only through explicit gates and cost caps.
- Run no-real-provider scans for default local/CI paths.
- Run redaction scans for logs/test output/docs.
- Run import-boundary checks and migration/build checks where touched.
- Record any benchmark failure, fallback need, or release-readiness blocker.
- Update US-020 story status, M001 task index, `docs/STATE.md`, and handoff after review.

**Non-goals:**

- Fixing failed real-provider quality by silently changing scope.
- Choosing final cloud target.
- Deploying to production.

**Dependencies:**

- US020-T009B.
- US020-T010.

**Implementation Notes:**

- If US020-T009A or US020-T009B fails quality/cost/provider-limit/access-control thresholds, or US020-T010 leaves unacceptable dependency risk, mark US-020 blocked or failed with evidence and route to `architecture-direction` or `milestone-planner` only if scope or architecture must change.
- Do not call post-hoc tests TDD.

**Validation:**

- `npm run validate`.
- `npm run validate:browser` if browser/member-gated route checks changed or are needed for final evidence.
- Focused unit/integration/provider-gated commands from earlier Tasks.
- `npm run check:boundaries`.
- `git diff --check`.
- Review pass before marking US-020 implemented.

**Definition of Done:**

- US-020 acceptance criteria are fully evidenced or the release-readiness blocker is explicit.
- Default local/CI validation remains fake/local and no-real-provider.
- Real-provider evidence is gated, cost-capped, and privacy-safe.
- Story, milestone, state, and handoff docs are updated.
- Local containers, dev servers, watch processes, provider runs, temporary fixture files, and chunk artifacts are stopped/cleaned up or documented.

**Risks / Assumptions:**

- This Task cannot turn failed quality/provider evidence into release readiness. Failed thresholds must remain visible.

**E2E MVP Coverage Review (2026-06-19):**

- Review target: default Playwright E2E coverage in [campaign-session.e2e.ts](../../../src/routes/campaign-session.e2e.ts) and gated real-provider browser coverage in [mvp-real-provider.e2e.ts](../../../src/routes/mvp-real-provider.e2e.ts) against M001 MVP success signals and US-020 final-evidence expectations.
- Review finding: existing E2E coverage was broad across the MVP surface, with browser tests for campaign/session navigation, member/non-member access, upload accept/reject/cancel/guardrail paths, processing status, retry, vocabulary hints, transcript search/correction, speaker mapping, campaign-log section review, draft save, stale-save conflict, publication, correction drafts, corrected publication/history, and unpublished/active-processing deletion. The weak point was coverage shape: upload/status and reviewable generated materials were proven in separate browser journeys, while the MVP happy path did not directly connect an accepted upload to visible generated draft transcript and structured campaign-log materials from a clean session.
- Added fake/local-only browser fixture support for an empty `session-mvp-e2e` plus isolated `person-mvp-e2e` membership, so the new browser test starts without preseeded transcript or campaign-log content and does not share the non-admin upload guardrail count with other tests.
- Added Playwright test `MVP happy path links accepted upload processing to reviewable generated materials`. It completes a fake/local upload, verifies the campaign list shows `Ready for Review`, opens the session, and checks member-visible draft transcript content, speaker label, edit affordance, `Draft, not official` campaign-log state, all accepted MVP campaign-log sections, recap content, next-session hook, and no private upload URL/storage leakage in the rendered page.
- Added gated real-provider E2E runner `npm run test:e2e:real-provider`. It is disabled by default and requires `US020_RUN_REAL_PROVIDER_E2E=true`, fixture consent/handling acknowledgements, `MISTRAL_API_KEY`, a private local fixture path, real Better Auth, real Voxtral, real Mistral Small 4, local Postgres queue/storage, explicit cost caps, and `US020_CONTENT_LOGGING_DISABLED=true`.
- Added MVP story-level E2E command `npm run test:e2e:mvp`. It always runs the default local Playwright E2E suite first and then runs the gated real-provider E2E; missing gates are a story-validation failure, not an acceptable skip. Routine `npm run test:e2e` remains local/no-provider to preserve the default CI/local safety baseline.
- Added MVP end-of-story validation command `npm run validate:mvp`, which runs full default validation, browser validation, and then the gated real-provider E2E every time.
- Added Playwright test `member-gates generated session materials in the browser`. It signs up real Better Auth users, grants campaign membership only to the invited member, verifies member-visible draft transcript and structured campaign-log sections produced by the real worker/provider path, and verifies non-member plus unauthenticated direct/listing paths conceal the fixture session and private material surface.
- Used a 30-second bounded excerpt derived from the user-provided Google Drive session recording as the small audio fixture. The fixture file stayed outside the repo under `/tmp`, was mounted read-only into the isolated worker container, and was not committed.
- TDD: fake/local E2E fixture support was validation-only and not TDD-applicable. Mistral Small adapter hardening was test-first: failing focused integration tests exposed missing `transcriptSegmentId` schema enforcement, generic validation failure detail, object-form provider content rejection, parser-category redaction gaps, and fenced/prefixed JSON rejection; each failure was fixed before broader validation.
- Scope note: the default MVP E2E remains fake/local and no-provider. The gated E2E is the repeatable local-container real-provider confidence check for a small bounded fixture; it does not prove full-recording quality or every possible long-session provider-output shape.

**Validation Evidence To Date (2026-06-19):**

- Passed: focused `npm run test:e2e -- --grep "MVP happy path"` - 1 Playwright test.
- Failed then fixed: full `npm run test:e2e` initially failed because the new clean session introduced a second `Ready for Review` label on the campaign list, exposing an older page-wide selector in the US-005 status test. The assertion is now scoped to the `Session 1` list item.
- Failed then fixed: a gated 120-second excerpt from the user-provided Drive recording reached real Voxtral and then failed Mistral Small campaign-log generation with redacted `invalid_structured_output` / provider parser metadata. The adapter now records redacted parser/field detail, accepts object-form structured content, and can extract the first JSON object from fenced or prefixed provider text without logging provider content.
- Passed: focused Mistral adapter integration after the red/green fixes: `npm run test:integration -- src/lib/server/modules/us020-mistral-small-campaign-log.integration.spec.ts` - 9 tests.
- Passed: gated local real-provider E2E with a 30-second Drive-derived excerpt: `US020_RUN_REAL_PROVIDER_E2E=true US020_REAL_PROVIDER_E2E_SKIP_BUILD=true US020_FIXTURE_LOCAL_PATH=/tmp/mementos-us020-real-provider-e2e-excerpt-30s.m4a US020_FIXTURE_CONSENT_CONFIRMED=true US020_FIXTURE_HANDLING_ACKNOWLEDGED=true npm run test:e2e:real-provider` - worker outcome `completed`, 8 draft transcript segments, 9 draft campaign-log sections, 1 audio chunk/attempt, 0.5 processed audio minutes, provider correlation IDs present for Voxtral and Mistral, summary model `mistral-small-2603`, summary usage 448 input tokens / 1580 output tokens, redacted operational records present, and 1 Playwright browser test passed. The isolated Compose project removed its containers, network, and volumes after the run.
- User correction accepted: for US-020 end-of-story E2E validation, the real-provider E2E is required every time. The local-only skip is acceptable only for routine default `npm run test:e2e`, not for `npm run test:e2e:mvp` or `npm run validate:mvp`.
- Passed: `npm run check`.
- Passed: `npm run lint`.
- Passed: default `npm run validate:browser` after adding the gated spec - 5 component test files / 87 tests, plus Playwright 32 passed / 1 skipped. The skipped test is the real-provider E2E gate when `US020_RUN_REAL_PROVIDER_E2E` is absent.
- Passed: full default `npm run validate` - typecheck, lint, boundaries, skill validation, CDLC validation, unit coverage 23 files / 182 tests, full integration 37 passed / 2 skipped files with 227 passed / 2 skipped tests, and production build.
- Passed: `npm run check:boundaries`.
- Passed: `git diff --check`.
- Passed: redaction cleanup removed the previously recorded stable private Drive URL from `docs/STATE.md` and the US-020 story file; current committed evidence keeps only provider/config variable names, redacted metadata, counts, and private-leak assertions.
- Passed: local artifact cleanup removed earlier generated `session-us020-real-provider-excerpt` raw-audio files from the default private-storage Docker volume and deleted only that generated session's rows plus related queue/job/chunk attempt rows from the default Postgres volume. Verification returned zero matching rows and no matching private-storage paths; the default volumes themselves were left intact.
- Passed after E2E cleanup hardening: `npm run check`, `npm run lint`, and `npx playwright test src/routes/mvp-real-provider.e2e.ts --pass-with-no-tests` - 1 skipped without real-provider gates.
- Failed then fixed: first `npm run test:e2e:mvp` validation attempt used an empty temporary `DOCKER_CONFIG` that hid the Docker Compose CLI plugin, so the real-provider phase failed before starting containers with `unknown flag: --project-name`. The rerun used a temporary Docker config with Compose plugin/context symlinks and no credential store.
- Passed after user correction: `US020_RUN_REAL_PROVIDER_E2E=true US020_REAL_PROVIDER_E2E_SKIP_BUILD=true US020_FIXTURE_LOCAL_PATH=/tmp/mementos-us020-real-provider-e2e-excerpt-30s.m4a US020_FIXTURE_CONSENT_CONFIRMED=true US020_FIXTURE_HANDLING_ACKNOWLEDGED=true npm run test:e2e:mvp` - local Playwright 32 passed / 1 skipped, then gated real-provider worker outcome `completed`, 8 draft transcript segments, 9 draft campaign-log sections, 0.5 processed audio minutes, provider correlation IDs present, summary model `mistral-small-2603`, summary usage 448 input tokens / 1945 output tokens, and real-provider Playwright 1 passed. The isolated Compose project removed its containers, network, and volumes after the run.
- User naming correction accepted: renamed the story-level command from the internal story-id form to `npm run test:e2e:mvp`, renamed the end-of-story validation command to `npm run validate:mvp`, and renamed the Playwright spec/suite output to `src/routes/mvp-real-provider.e2e.ts › MVP real-provider E2E › member-gates generated session materials in the browser`.
- Passed after naming cleanup: `US020_RUN_REAL_PROVIDER_E2E=true US020_REAL_PROVIDER_E2E_SKIP_BUILD=true US020_FIXTURE_LOCAL_PATH=/tmp/mementos-us020-real-provider-e2e-excerpt-30s.m4a US020_FIXTURE_CONSENT_CONFIRMED=true US020_FIXTURE_HANDLING_ACKNOWLEDGED=true npm run test:e2e:mvp` - local Playwright 32 passed / 1 skipped, then gated real-provider worker outcome `completed`, 8 draft transcript segments, 9 draft campaign-log sections, 0.5 processed audio minutes, provider correlation IDs present, summary model `mistral-small-2603`, summary usage 448 input tokens / 1580 output tokens, and real-provider Playwright 1 passed. The isolated Compose project removed its containers, network, and volumes after the run.
- Failed then fixed: first final `npm run validate:mvp` wrapper passed the project validation phases, built current app/worker images, completed the real-provider worker and browser checks, and removed the isolated Compose resources, but the surrounding zsh wrapper exited after cleanup because it used read-only variable name `status`. The command was rerun with corrected wrapper state handling.
- Passed: final end-of-story validation with explicit fixture/consent/cost gates, `US020_RUN_REAL_PROVIDER_E2E=true US020_REAL_PROVIDER_E2E_SKIP_BUILD=true US020_FIXTURE_LOCAL_PATH=/tmp/mementos-us020-real-provider-e2e-excerpt-30s.m4a US020_FIXTURE_CONSENT_CONFIRMED=true US020_FIXTURE_HANDLING_ACKNOWLEDGED=true npm run validate:mvp` - default `npm run validate` passed typecheck, lint, boundaries, skills, CDLC validation, unit coverage 23 files / 182 tests, integration 37 passed / 2 skipped files with 227 passed / 2 skipped tests, and build; `npm run validate:browser` passed 5 component files / 87 tests plus local Playwright 32 passed / 1 skipped; gated real-provider E2E passed with worker outcome `completed`, 8 draft transcript segments, 9 campaign-log sections, 1 chunk/attempt, 0.5 processed audio minutes, provider correlation IDs present, summary model `mistral-small-2603`, summary usage 448 input tokens / 1580 output tokens, redacted operational records present, and 1 Playwright browser test passed. The isolated Compose project removed its containers, network, and volumes after the run.

**Final Acceptance Evidence Map (2026-06-19):**

- `AC1` is evidenced by `US020-T002` target-mode gates, `US020-T003` local app/worker/Postgres/private-storage containers, `US020-T004` Postgres queue orchestration, `US020-T006` real Voxtral selection/execution, `US020-T007` real Mistral Small 4 selection/execution, `US020-T009` local worker queue/material-storage runtime, `US020-T009A` bounded real-provider material production, and the T011 `npm run test:e2e:mvp` real-provider phase with worker outcome `completed`. The accepted local path does not rely on fake transcription or fake campaign-log generation.
- `AC2` is evidenced by `US020-T005` provider-limit-aware `ffmpeg` chunk planning/reconstruction tests, `US020-T006` real Voxtral normalization and bounded forced-chunking smoke, `US020-T009A` persisted chunk/attempt metadata plus globally ordered transcript storage, and the T011 real-provider E2E operational evidence. The 30-second E2E fixture used one chunk; chunk splitting itself remains covered by the earlier forced-chunk and reconstruction evidence.
- `AC3` is evidenced by `US020-T009A` storing real-provider-produced draft transcript and `campaign_log.v1` materials in Campaign Record storage, `US020-T009B` Better Auth member-gated route/browser reads against those materials, and T011 browser checks that an invited member sees draft transcript and draft campaign-log surfaces from both fake/local MVP and gated real-provider paths.
- `AC4` is evidenced by `US020-T007` structured `campaign_log.v1` schema validation, `US020-T009A` real-provider material storage with 9 campaign-log sections, and T011 browser assertions for recap, key events, NPCs encountered, locations visited, quest updates, loot/rewards, character moments, unresolved questions, and next-session hooks.
- `AC5` is evidenced by `US020-T001` fixture/privacy/cost gates, `US020-T002` fail-closed runtime target config, `US020-T008` Better Auth Drizzle connector validation while preserving fake/local auth by default, `US020-T010` audit remediation/residual-risk record, and T011 commands: routine `npm run test:e2e` stays local/no-provider while `npm run test:e2e:mvp` and `npm run validate:mvp` require explicit real-provider fixture, consent, secret, and cost gates.
- `AC6` is evidenced by `US020-T004` queue/job/attempt records, `US020-T005` chunk metadata, `US020-T006` transcription usage/cost/correlation records, `US020-T007` campaign-log token/cost/correlation records, `US020-T009A` metadata-only real-provider inspection, and T011 redaction checks. Evidence records identifiers, statuses, attempts, processed minutes, token counts where available, estimated costs, failure classes, provider correlation ID presence, and timestamps without committing raw audio, transcript text, prompts, provider payloads, campaign-log content, private URLs, or secrets.
- `AC7` is evidenced by `US020-T008` fail-closed unauthenticated Better Auth behavior, `US020-T009B` member/non-member/unauthenticated local-container route/browser checks against real-provider materials, and the T011 `MVP real-provider E2E` browser test covering member visibility plus non-member and unauthenticated direct/listing concealment.
- `AC8` is evidenced by `US020-T009`, `US020-T009A`, `US020-T009B`, `US020-T010`, and this T011 evidence record naming only the local Docker/OCI container target. Hetzner deployment readiness, Cloudflare deployment readiness, production object storage, production backups, production TLS, and final cloud target selection remain deferred.

**Residual Audit-Risk Decision (2026-06-19):**

- Decision: accept the 4 moderate residual Drizzle Kit-chain audit findings for local MVP release-readiness.
- Rationale: the remaining advisory is in the Drizzle Kit development/migration tool chain through `@esbuild-kit/esm-loader`, `@esbuild-kit/core-utils`, and nested `esbuild@0.18.20`; the accepted local app/worker runtime and real-provider E2E path do not expose an esbuild development server. The only npm-proposed fix is a semver-major downgrade to `drizzle-kit@0.18.1`, which would regress the validated Drizzle path more than it reduces local MVP runtime risk.
- Next review trigger: revisit when Drizzle Kit publishes a stable update removing the `@esbuild-kit` chain, before production security sign-off beyond local release-readiness, or before changing migration/build execution exposure.

**Implementation Review (2026-06-19):**

- Review target: `US020-T011` implementation diff, validation evidence, AC1-AC8 traceability, release-evidence ledger, residual audit-risk decision, and runtime cleanup.
- Review mode: mixed implementation, validation, release evidence, security/privacy, and lifecycle drift.
- Source intent: US-020 acceptance criteria, ADR-014 default validation gates, ADR-018 local container-first real-provider path, ADR-019 Better Auth identity, release-evidence contract, and `US020-T011` Definition of Done.
- Verdict: pass with follow-ups.
- Findings:
  - Medium follow-up: full-recording quality remains unproven. Evidence: a 120-second excerpt reached Voxtral but exposed a redacted Mistral Small structured-output failure before adapter hardening, while the accepted `validate:mvp` path uses a 30-second bounded excerpt. Impact: longer real sessions may still expose summary-quality, schema-shape, cost, or provider-limit issues beyond this bounded local MVP proof. Recommendation: plan a later long-fixture/full-recording quality gate before broader beta or production claims. Owner skill: `workflow-router`, then `task-breakdown` or `architecture-direction` if the scope changes.
- Traceability: AC1 through AC8 are mapped in the final evidence map above. The evidence proves the accepted local Docker/OCI bounded-fixture path with real Better Auth, real Voxtral, real Mistral Small 4, Postgres queue/storage, private local storage, browser access checks, redacted operational records, and default no-provider validation.
- Missing evidence: none for `US020-T011` local bounded-fixture acceptance. Not run and not claimed: Hetzner deployment, Cloudflare deployment, production backups/TLS/object storage, final cloud-target selection, and full-recording quality.
- Residual risks / assumptions: the 4 moderate Drizzle Kit-chain audit findings are accepted for local MVP release-readiness with recorded review triggers; full-recording quality remains a follow-up risk; the private fixture and provider secrets remain local and uncommitted.
- Runtime cleanup: passed. The isolated real-provider Compose project removed app/Postgres containers, network, and volumes after validation; no required dev server, preview server, watcher, worker poller, or task container remains documented as running.
- Recommended next skill: `handoff-writer`.

**Handoff / Lifecycle Evidence (2026-06-19):**

- Source event: implementation, validation, and review of `US020-T011`.
- Docs updated: this task file, M001 milestone index, US-020 story status, and [STATE.md](../../STATE.md).
- Current state: `US020-T011` is implemented, reviewed, and complete. US-020 is implemented for the accepted local Docker/OCI bounded-fixture real-provider release-readiness path.
- Validation status: passed final `npm run validate:mvp` with explicit real-provider fixture, consent, handling, and cost gates; passed redaction/private-URL scans, local artifact cleanup checks, and runtime cleanup checks.
- Open risks: full-recording quality remains unproven and should be planned as a later quality gate before broader production claims; Hetzner and Cloudflare deployment readiness remain deferred; residual Drizzle Kit-chain audit findings remain accepted only for local MVP release-readiness.
- Commit status: include this handoff in the `US020-T011` implementation commit before starting any later Task.
- Recommended next skill: `workflow-router` to choose the next lifecycle step, likely M001 retrospective or post-US-020 release/deployment planning.
