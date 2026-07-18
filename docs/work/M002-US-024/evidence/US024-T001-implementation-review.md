# US024-T001 Implementation Review

## Scope

`US024-T001` establishes the framework-free Session Processing allowance model and service boundary. It owns integer processed-audio and money units, operational policy input, rolling-window evaluation, user/deployment decisions, atomic reservation mutations, reconciliation, pre-dispatch release, unknown-outcome retention, per-attempt override scope, idempotency, and redacted availability output.

The task intentionally does not add database schema, Drizzle adapters, queue/worker wiring, provider calls, remote functions, or UI. `US024-T002` owns the first transactional Postgres implementation of the new SPI.

## TDD Evidence

1. Red: the focused unit suite failed because the allowance model/service modules did not exist.
2. Green: the minimal core model, service, transactional SPI callback, and fake serialized ledger passed rolling-window, reservation, reconciliation, release, unknown, override, and redaction behavior.
3. Red: a mismatched person could mark another scoped reservation as outcome-unknown.
4. Green: the transition now returns an idempotency conflict and leaves the original reservation active.
5. Red: campaign-log generation could reserve non-zero audio units.
6. Green: the core rejects audio units for non-audio work before any mutation.
7. Refactor: availability became a discriminated result union; command/query/result unions and the job/step/attempt idempotency helper expose the new contracts through the normal Session Processing core boundary.

## Validation Evidence

- Focused allowance suite: 19 passing tests.
- Full framework-free unit suite with coverage: 28 files and 246 tests passing.
- Coverage thresholds: 86.31% statements, 76.60% branches, 87.13% functions, and 86.24% lines across core modules; all configured thresholds pass.
- `npm run check`: zero diagnostics.
- `npm run lint`: passed, including formatting, ESLint, localization, copy, and style guards.
- `npm run check:boundaries`: no dependency violations across 313 modules and 268 dependencies.
- `npm run build`: passed. Existing optional OpenTelemetry and third-party circular-dependency warnings are unchanged.

## Review Findings

No unresolved Critical, High, or Medium finding.

- Rolling inclusion is cross-campaign by person and excludes usage at the exact 30-day boundary; the next included expiry is deterministic from the injected clock.
- Finalized audio plus active/unknown reservations constrain the user allowance. Released reservations do not.
- Finalized deployment cost plus active/unknown cost reservations constrain the hard monetary ceiling across users.
- The override carries operator identity and reason, bypasses only user audio, and is evaluated after the non-bypassable deployment ceiling.
- Audio-bearing failed attempts and retries reconcile independently and exactly once. Non-audio attempts reconcile cost with zero processed-audio units.
- Release reasons are limited to abandonment before dispatch or known provider non-execution. Unknown outcomes remain reserved until reconciliation.
- Duplicate reserve, reconcile, release, and unknown transitions are idempotent; changed commands under the same attempt key are rejected.
- The inspection result is aggregate and contains no campaign/session, provider, raw-audio, transcript, or campaign-log content.
- The core imports no SvelteKit, Drizzle, Better Auth, server infrastructure, UI library, or provider SDK.

## Remaining Real-Path Gap

The SPI contract requires the adapter to load user and deployment scopes, invoke the core decision, apply its mutation, and commit under one serialized consistency boundary. This task proves that contract with an in-memory serialized fixture only. `US024-T002` must implement and race-test the Postgres lock order, reservation plus durable job/attempt write, idempotency constraints, restart behavior, and privacy-safe persistence before any real-path claim.

## Verdict

**Pass for US024-T001.** The named core invariants are executable and the architecture boundary is ready for the planned Postgres adapter. Product-surface evidence is not applicable because this task changes no UI.
