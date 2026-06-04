# ADR-014: Define Default Validation Gates

**Status:** accepted
**Date:** 2026-06-04
**Related Milestone/User Stories:** M001
**Affected Contexts:** Campaign Record, Membership and Access, Session Processing

## Context

M001 has sensitive campaign materials, multipart upload flows, asynchronous processing, provider integrations, migration-sensitive persistence, and strict hexagonal import boundaries. Before implementation tasks are created, the project needs a shared validation baseline so every task can preserve a clear path to completion evidence.

The project also uses fake/local adapters by default and real providers only through explicit gates, so CI must validate core behavior without requiring WorkOS, Cloudflare, Mistral, PostHog, or other paid/external provider secrets.

## Decision

M001 uses the following default validation gates for local checks and CI:

- typecheck;
- lint;
- tests with fake/local adapters by default;
- import-boundary checks;
- migration check against Postgres when schema changes;
- build;
- real-provider tests disabled by default and gated by explicit environment flags plus cost caps.

Implementation tasks must preserve validation paths for:

- campaign-material authorization and denial;
- multipart upload completion and abort;
- processing retries and idempotent outcomes;
- stale-save rejection;
- publication snapshots;
- cost guardrails and admin cost records;
- telemetry/log redaction;
- import-boundary enforcement.

## Alternatives Considered

- Minimal gate with typecheck and tests only: cheaper to set up, but too weak for the accepted hexagonal, migration, and privacy constraints.
- Full deployment/e2e gate from the start: stronger signal, but premature before the first implementation tasks and likely to slow early iteration.
- Real-provider integration tests in default CI: closest to production, but expensive, flaky, and incompatible with the local-first/fake-adapter baseline.

## Rationale

The accepted gate gives useful coverage for M001's main failure modes without forcing a heavy release pipeline too early. It also makes task breakdown concrete: each task can name which parts of the validation gate it must satisfy and which fake-provider scenarios it must cover.

Real-provider checks remain valuable, but they should run only as explicit benchmarks or opt-in integration tests with cost controls.

## Consequences

### Positive

- Task completion can be evaluated with consistent evidence.
- CI can run without external provider secrets or provider spend.
- Import-boundary and migration failures are caught before they become architectural drift.
- Privacy-sensitive telemetry and logging behavior gets an explicit validation path.

### Negative / Risks

- Initial project setup needs more tooling than a minimal SvelteKit app.
- Fake-provider tests can still miss provider-specific behavior.
- Migration checks require Postgres availability in local development and CI.
- Build checks may need Cloudflare-specific configuration once deployment wiring exists.

## Reversibility

Individual commands and tools can change as the implementation stack matures. Weakening the gate by removing typecheck, lint, tests, import-boundary checks, migration checks, or build checks should require a later architecture decision.

## Validation

Task breakdown and implementation must include:

- concrete package scripts or CI jobs for each accepted gate;
- default CI that uses fake/local adapters and no provider secrets;
- explicit environment flags and cost caps for real-provider tests;
- migration validation against Postgres when schema changes;
- import-boundary checks that fail on core-to-infrastructure violations;
- redaction tests for logs and telemetry adapters.
