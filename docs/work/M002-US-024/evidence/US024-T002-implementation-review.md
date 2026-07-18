# US024-T002 Implementation Review

## Scope

`US024-T002` adds the first real Postgres consistency boundary for the Session Processing allowance model. It owns additive policy, lock-scope, reservation, durable attempt, and reconciled usage records; Drizzle persistence; fixed lock ordering; database idempotency constraints; restart-safe transitions; and server wiring to the accepted framework-free core API.

The task does not compose Campaign Record retained audio into the processing queue, dispatch a provider, remove the lifetime upload rule, or add member/operator UI. Those paths remain assigned to `US024-T003`/`T004`, `US026-T001`, and the dependent presentation Tasks.

## TDD Evidence

1. Red: the focused integration suite failed because `repo-allowance-drizzle` and migration `0020_us024_processing_allowance.sql` did not exist.
2. Green: the additive schema, repository, policy record, atomic reservation plus durable attempt write, and persistence wiring passed the focused PGlite suite.
3. Refactor: transaction-local reads were changed from parallel to sequential after real Postgres exposed a node-postgres deprecation warning; concurrency remains between independent transactions while each checked-out client now executes a supported query sequence.
4. Green on real Postgres: two independent pools raced first for one user's remaining audio and then across two users for one deployment budget. Each race committed exactly one reservation and one durable attempt.

## Validation Evidence

- Focused default persistence suite: seven passing PGlite tests and one intentionally gated real-Postgres test.
- Explicit real-Postgres gate: eight tests passing against an isolated `postgres:16-alpine` database, including independent-connection user and deployment races.
- Full integration suite: 39 files passing, two intentionally skipped; 253 tests passing and three intentionally skipped.
- Migration validation: the full `0001`–`0020` chain applies from an empty database in the focused suite; the repository migration check passes.
- `npm run check`: zero diagnostics.
- `npm run lint`: passed, including formatting, ESLint, localization, copy, and UI-style guards.
- `npm run check:boundaries`: no dependency violations.
- `npm run build`: production build passed.

## Review Findings

No unresolved Critical, High, or Medium finding.

- The adapter always acquires the deployment currency row before the authenticated-user/currency row. Scope-row insertion also serializes the first callers when no lock row exists yet.
- The authoritative core decision, reservation mutation, and durable `session_processing_allowance_attempts` write commit in one database transaction. A forced attempt-key conflict proves that the reservation rolls back with the failed durable-work write.
- Separate real Postgres connections prove that concurrent work cannot oversubscribe either the per-user audio allowance or deployment monetary ceiling.
- Unique reservation, attempt, usage, and idempotency indexes protect duplicate reserve/reconcile paths independently of process memory. Restart tests prove reserve, reconcile, release, and unknown state recovery through new repository/service instances.
- Active and outcome-unknown reservations remain committed in both scopes. Reconciled usage records actual failed/successful attempt units; known pre-dispatch non-execution releases idempotently.
- Policy quantities are operational records rather than hardcoded repository values. Audio seconds, window seconds, and monetary minor units are persisted as integers with non-negative database checks.
- Allowance tables contain metadata-only identifiers, units, state, timing, and audit reason fields. They contain no raw-audio reference or bytes, transcript, campaign-log content, accepted-upload counter, provider payload, or stable public material URL.
- Session Processing owns every new table and adapter. The core remains free of Drizzle/SvelteKit imports, and no Campaign Record table is read or written by the allowance transaction.

One Low validation caveat remains: the real-Postgres race is environment-gated so the default integration suite stays self-contained. It was run explicitly for this review; future release evidence must continue to invoke that gate rather than treating the PGlite race alone as sufficient.

## Remaining Real-Path Gap

The atomic durable attempt is an accounting/work authorization record and intentionally carries no private raw-audio payload. `US024-T003` must compose a successful reservation with the existing durable processing queue and retained private-audio lifecycle without reopening the allowance race. `US024-T004` must reconcile actual worker/provider outcomes. No UI or paid provider path is claimed here.

## Verdict

**Pass for US024-T002.** The additive Postgres ledger is concurrency-safe under the tested user and deployment races, durable records are idempotent and content-free, and the remaining queue/provider composition is explicitly assigned to later accepted Tasks. Product-surface evidence is not applicable because this task changes no visible interface.
