# US024-T004 Implementation Review

## Scope

`US024-T004` connects the accepted rolling-allowance ledger to the Session Processing worker and its durable provider-attempt repositories. Each transcription or campaign-log generation step attaches its queue attempt to one allowance attempt before provider dispatch, then reconciles observed provider usage, releases only known non-execution, or retains an unknown outcome without automatic paid retry.

The Task also makes transcript and campaign-log completion markers durable so a restarted worker can reconcile completed paid work without repeating the provider call. It does not change member or operator UI, migrate legacy upload history, perform object cleanup, change pricing, or call a paid provider. Those paths remain assigned to `US024-T005`/`T006`, `US025`, `US026`, and `US027`.

## Primary User Flow Evidence

- Actor and start state: an invited table member has one retained private recording and an atomic allowance reservation/queued job from `US024-T003`.
- Actions: the worker claims the job, attaches a durable internal provider-attempt identity, invokes controlled transcription and campaign-log providers, records provider usage metadata, and settles the allowance outcome.
- Promised terminal states: successful work completes exactly once; a paid failure is charged and may retry under a new reservation; known pre-dispatch non-execution releases capacity; an untraceable provider outcome is retained and parked rather than optimistically released or automatically retried.
- Durable side effects: queue attempts, transcript/campaign-log completion markers, provider-attempt rows, allowance attempts, reservations, usage rows, failure classes, and terminal queue state are asserted through the real repository and PostgreSQL boundary.

## TDD Evidence

1. Red: queue-worker tests showed no allowance accounting calls around provider work and retried an unknown outcome.
2. Green: the worker now prepares and settles both processing steps and refuses automatic paid retry for unknown/accounting-conflict outcomes.
3. Red: a stored transcript bypassed reconciliation after worker restart.
4. Green: transcript recovery reconciles the prior provider attempt before campaign-log work continues.
5. Red: a generated campaign log was invoked again after the worker crashed before queue completion.
6. Green: the durable campaign-log marker recovers accounting and completes without another provider call.
7. Red: deletion of already claimed work bypassed attempt settlement.
8. Green: abandonment releases an unmapped pre-dispatch reservation or reconciles/holds mapped provider work.
9. Refactor: internal status preparation now occurs before the accounting dispatch gate; provider attachment and abandonment arbitrate through conditional atomic updates so a reservation can never be both released and ready for dispatch.

## Validation Evidence

- Focused core orchestration: 11 queue-worker tests pass.
- Full unit suite: 30 files and 266 tests pass.
- Full integration suite: 42 files pass and two intentional suites are skipped; 274 tests pass and five environment-gated tests are skipped.
- Focused accounting matrix: eight default PGlite tests pass and one real-Postgres gate is skipped by default.
- Explicit isolated PostgreSQL 16 gate: all nine accounting tests pass, including the real-Postgres exact-once worker path.
- The matrix covers successful audio and non-audio usage, paid transcription failure/retry, paid campaign-log failure/retry without retranscription, known pre-dispatch release, unknown outcome retention, late provider reconciliation, lease-expiry recovery, durable generated-material recovery, claimed deletion, and concurrent dispatch/abandonment arbitration.
- Built-worker runtime smoke against isolated PostgreSQL completes one fake-provider job, stores one transcript segment and nine campaign-log sections, records one queue attempt and three metadata-only operational records, and writes a one-byte private raw-audio object. The smoke is activation-less compatibility evidence; the focused accounting matrix proves the allowance path.
- Coverage passes at 85.41% statements, 75.74% branches, 86.91% functions, and 85.34% lines.
- `npm run check`, `npm run lint`, `npm run check:boundaries`, `npm run build`, `npm run build:worker`, and `npm run container:local:config` pass. The lint gate includes zero UI-style debt, zero hardcoded presentation-copy debt, and 696 compatible Paraglide messages.
- `git diff --check` passes. No paid provider was invoked and no live-stack data was used for the isolated database/runtime evidence.

## Release-Risk Review

No unresolved Critical, High, or Medium implementation finding exists in the T004 scope.

- The provider-attempt key and processing step have a database uniqueness boundary. Reconciliation uses the existing allowance idempotency key and one usage identity, so duplicate settlement and restart recovery cannot create duplicate usage.
- Audio and campaign-log usage come from durable provider-attempt metadata. The ledger aggregates all matching provider records for the worker step and does not replace observed values with the reservation estimate.
- A provider-correlated failure records adapter-owned fallback usage only where provider dispatch is traceable. Missing required usage or missing correlation remains `outcome_unknown`; it is never optimistically released.
- Known local/pre-dispatch failure classes release the reservation without usage. Paid failures reconcile usage before retry, and a retry receives a distinct allowance attempt.
- Unknown outcomes remain reserved and make the queue failure durable without automatic paid retry. A later provider record can reconcile the old attempt exactly once before a deliberate new attempt is attached.
- Transcript and campaign-log completion markers are written under the active queue lease. Restart recovery reuses those markers and does not repeat an already durable provider result.
- Dispatch attachment and abandonment use conditional state transitions in one database transaction. Concurrency evidence proves there is no `ready` plus `released` split-brain result.
- Allowance policy and both reservation cost values are mandatory in the worker runtime. Local Compose and runtime helpers supply explicit defaults, while direct runtime creation fails closed when any value is absent.
- Persistence and logs contain identifiers, timing, provider correlation, usage, state, and failure classes only. Raw audio, transcript text, generated campaign content, provider bodies, credentials, and stable public material URLs are absent.

## Remaining Real-Path Gap

The worker, migrations, PostgreSQL repositories, private storage, provider-attempt repositories, and allowance ledger are real. Provider responses remain controlled fake outcomes for this Task. `US027-T001`/`T002` owns freshly authorized and capped Voxtral/Mistral evidence, including validation of real provider usage/correlation mapping. This planned substitution does not weaken the T004 worker-accounting verdict and does block any claim that paid-provider reconciliation is release-proven.

## Verdict

**Pass for US024-T004.** Audio and non-audio worker attempts now reach one durable privacy-safe accounting outcome across success, paid failure, retry, known non-execution, unknown result, crash recovery, duplicate settlement, and dispatch/abandonment races. Product-surface evidence is not applicable because this Task changes no visible interface.
